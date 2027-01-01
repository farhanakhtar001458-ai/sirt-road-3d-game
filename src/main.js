import * as THREE from 'three';
import {
  MAIN_ROAD_POINTS,
  MAIN_ROAD_LENGTH,
  EAST_BRANCH,
  WEST_BRANCH,
  RED_CIRCLE_BOUNDS,
  LANDMARKS,
  HIGHWAY,
  highwayCenterZ,
  sampleSmoothFrame,
  worldToGps,
  findNearestLandmark,
  getLandmarkWorldPos,
} from './layout.js';
import { buildWorld } from './world.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  CHARACTER_CONFIG,
  createProceduralCharacter,
  tryLoadRepoCharacter,
  loadCharacterFromFile,
} from './character.js';
import {
  createHDRIEnvironmentManager,
  createPlanarReflectionPuddles,
  createParticleSystem,
  ColorGradingShader,
} from './environment.js';

// ---------- Renderer & Scene Setup ----------
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // Supports shadow.radius cleanly in Three.js r188+
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0c1526, 0.0044);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.15, 720);

// ---------- Procedural Sky Dome Shader (Day / Golden / Monsoon / Starry Moonlit Night) ----------
const skyUniforms = {
  uTopColor: { value: new THREE.Color(0x060b1c) },
  uHorizonColor: { value: new THREE.Color(0x162944) },
  uSunDir: { value: new THREE.Vector3(-34, 42, -62).normalize() },
  uSunColor: { value: new THREE.Color(0xbfd8ff) },
  uTime: { value: 0 },
  uCloudOpacity: { value: 0.34 },
  uIsNight: { value: 1.0 },
  uStarOpacity: { value: 0.95 },
  uCityGlowColor: { value: new THREE.Color(0x8f4e1c) },
  uCityGlowStrength: { value: 0.38 },
};
const skyGeo = new THREE.SphereGeometry(520, 32, 20);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: skyUniforms,
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 uTopColor;
    uniform vec3 uHorizonColor;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform float uTime;
    uniform float uCloudOpacity;
    uniform float uIsNight;
    uniform float uStarOpacity;
    uniform vec3 uCityGlowColor;
    uniform float uCityGlowStrength;
    varying vec3 vWorldPos;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }
    float hash3(vec3 p) {
      return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
    }
    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }
    float starLayer(vec3 dir, float scale, float threshold, float time) {
      vec3 p = dir * scale;
      vec3 id = floor(p);
      vec3 f = fract(p) - 0.5;
      float r = hash3(id);
      if (r < threshold) return 0.0;
      float d = length(f - (vec3(hash3(id + 1.7), hash3(id + 3.1), hash3(id + 5.9)) - 0.5) * 0.55);
      float twinkle = 0.65 + 0.35 * sin(time * (1.2 + r * 2.8) + r * 62.8);
      return smoothstep(0.16, 0.02, d) * twinkle;
    }

    void main() {
      vec3 dir = normalize(vWorldPos);
      float h = clamp(dir.y, 0.0, 1.0);
      vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.58));

      // Warm Bhopal city light-pollution scatter band near the night horizon
      if (uCityGlowStrength > 0.01) {
        float band = exp(-max(dir.y, 0.0) * 6.5) * smoothstep(-0.18, 0.04, dir.y);
        col += uCityGlowColor * band * uCityGlowStrength;
      }

      // Twinkling stars on night sky (faded near horizon & moon)
      float sunAmt = max(dot(dir, uSunDir), 0.0);
      float stars = 0.0;
      if (uStarOpacity > 0.01 && dir.y > 0.02) {
        stars = starLayer(dir, 55.0, 0.968, uTime) * 1.15
              + starLayer(dir, 110.0, 0.982, uTime * 0.8 + 4.0) * 0.85;
        stars *= smoothstep(0.02, 0.24, dir.y) * (1.0 - smoothstep(0.95, 0.995, sunAmt)) * uStarOpacity;
      }

      // Sun or Moon glow + disc with subtle craters at night
      float haloPow = mix(12.0, 26.0, uIsNight);
      col += uSunColor * pow(sunAmt, haloPow) * mix(0.25, 0.42, uIsNight);
      col += uSunColor * pow(sunAmt, 140.0) * mix(0.0, 0.55, uIsNight);
      float disc = smoothstep(mix(0.996, 0.9978, uIsNight), mix(0.999, 0.9988, uIsNight), sunAmt);
      if (uIsNight > 0.5) {
        float crater = 0.86 + 0.14 * noise(dir.xy * 85.0 + 3.1);
        col = mix(col, vec3(0.94, 0.97, 1.0) * crater * 1.35, disc);
      } else {
        col += uSunColor * disc * 0.9;
      }

      // Soft drifting clouds (moonlit indigo at night, sunlit by day)
      float cloudMask = 0.0;
      if (dir.y > 0.03) {
        vec2 uv = dir.xz / (dir.y + 0.18) * 1.4 + vec2(uTime * 0.008, uTime * 0.004);
        float c = noise(uv) * 0.6 + noise(uv * 2.1 + 3.2) * 0.3 + noise(uv * 4.3) * 0.1;
        cloudMask = smoothstep(0.46, 0.80, c) * smoothstep(0.03, 0.22, dir.y);
        vec3 cloudCol = uIsNight > 0.5
          ? mix(vec3(0.08, 0.12, 0.22), uSunColor * 0.45, pow(sunAmt, 3.0) * 0.85)
          : mix(vec3(0.96, 0.97, 0.98), uSunColor, 0.18);
        col = mix(col, cloudCol, cloudMask * uCloudOpacity);
      }

      // Stars shine through gaps in the clouds
      col += vec3(0.88, 0.94, 1.0) * stars * (1.0 - cloudMask * uCloudOpacity * 1.4);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
const skyDome = new THREE.Mesh(skyGeo, skyMat);
scene.add(skyDome);

// ---------- Lighting Setup, Soft Shadows & HDRI Presets ----------
const hdriMgr = createHDRIEnvironmentManager(renderer);

const hemiLight = new THREE.HemisphereLight(0x243b5e, 0x241d17, 0.72);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xbfd8ff, 1.15);
sunLight.position.set(-34, 42, -62);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 8;
sunLight.shadow.camera.far = 220;
const shadowBound = 42;
sunLight.shadow.camera.left = -shadowBound;
sunLight.shadow.camera.right = shadowBound;
sunLight.shadow.camera.top = shadowBound;
sunLight.shadow.camera.bottom = -shadowBound;
sunLight.shadow.bias = -0.00035;
sunLight.shadow.normalBias = 0.035;
sunLight.shadow.radius = 4.2; // Smooth soft penumbra shadows
scene.add(sunLight);
scene.add(sunLight.target);

const LIGHTING_PRESETS = {
  night: {
    label: 'Night',
    top: 0x060b1c,
    horizon: 0x162944,
    fog: 0x0c1526,
    fogDensity: 0.0044,
    sunColor: 0xbfd8ff,
    sunIntensity: 1.15,
    sunOffset: [-34, 42, -62],
    hemiSky: 0x2c4770,
    hemiGround: 0x2c231b,
    hemiIntensity: 0.86,
    cloudOpacity: 0.34,
    starOpacity: 0.95,
    isNight: 1.0,
    cityGlow: 0x8f4e1c,
    cityGlowStrength: 0.38,
    exposure: 1.15,
    bloom: { strength: 0.28, radius: 0.44, threshold: 1.22 },
    grade: {
      contrast: 1.08,
      saturation: 1.15,
      shadowTint: [0.91, 0.97, 1.09],
      highlightTint: [1.07, 1.01, 0.93],
      vignette: 0.26,
      grain: 0.015,
    },
  },
  day: {
    label: 'Day',
    top: 0x4f84be,
    horizon: 0xd7e3ed,
    fog: 0xd2dee8,
    fogDensity: 0.0028,
    sunColor: 0xfff3d8,
    sunIntensity: 2.1,
    sunOffset: [58, 92, 42],
    hemiSky: 0xdbe8f5,
    hemiGround: 0x766e56,
    hemiIntensity: 1.0,
    cloudOpacity: 0.36,
    starOpacity: 0.0,
    isNight: 0.0,
    cityGlow: 0x000000,
    cityGlowStrength: 0.0,
    exposure: 1.04,
    bloom: { strength: 0.08, radius: 0.35, threshold: 1.15 },
    grade: {
      contrast: 1.04,
      saturation: 1.06,
      shadowTint: [0.98, 1.0, 1.02],
      highlightTint: [1.03, 1.01, 0.97],
      vignette: 0.14,
      grain: 0.005,
    },
  },
  golden: {
    label: 'Golden',
    top: 0x3b4d7c,
    horizon: 0xf4b67c,
    fog: 0xe6be93,
    fogDensity: 0.0033,
    sunColor: 0xffb366,
    sunIntensity: 2.25,
    sunOffset: [-95, 32, -25],
    hemiSky: 0xf3cba3,
    hemiGround: 0x5c4a38,
    hemiIntensity: 0.88,
    cloudOpacity: 0.45,
    starOpacity: 0.12,
    isNight: 0.0,
    cityGlow: 0xff8c42,
    cityGlowStrength: 0.25,
    exposure: 1.02,
    bloom: { strength: 0.22, radius: 0.45, threshold: 0.96 },
    grade: {
      contrast: 1.08,
      saturation: 1.14,
      shadowTint: [0.94, 0.95, 1.05],
      highlightTint: [1.09, 1.0, 0.90],
      vignette: 0.24,
      grain: 0.009,
    },
  },
  overcast: {
    label: 'Real Jul',
    top: 0x9aa8b4,
    horizon: 0xd4dbe0,
    fog: 0xcfd6dc,
    fogDensity: 0.0034,
    sunColor: 0xf0f4f8,
    sunIntensity: 1.15,
    sunOffset: [20, 100, 15],
    hemiSky: 0xdde3e8,
    hemiGround: 0x6f6956,
    hemiIntensity: 1.25,
    cloudOpacity: 0.72,
    starOpacity: 0.0,
    isNight: 0.0,
    cityGlow: 0x000000,
    cityGlowStrength: 0.0,
    exposure: 1.0,
    bloom: { strength: 0.10, radius: 0.35, threshold: 1.08 },
    grade: {
      contrast: 1.06,
      saturation: 0.96,
      shadowTint: [0.96, 0.99, 1.04],
      highlightTint: [1.01, 1.01, 1.0],
      vignette: 0.20,
      grain: 0.008,
    },
  },
};

// ---------- Post-Processing Pipeline (Selective Bloom -> ACES Output -> sRGB Color Grading) ----------
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.34,
  0.48,
  0.88
);
composer.addPass(bloomPass);

const outputPass = new OutputPass();
composer.addPass(outputPass);

const gradePass = new ShaderPass(ColorGradingShader);
composer.addPass(gradePass);

// ---------- Build World, Planar Reflections, Particles & Character ----------
const world = buildWorld(scene);
const puddles = createPlanarReflectionPuddles(scene);
const particles = createParticleSystem(scene, world.lampPositions);

let currentLighting = 'night';
function applyLighting(mode) {
  const p = LIGHTING_PRESETS[mode] || LIGHTING_PRESETS.night;
  currentLighting = mode;

  skyUniforms.uTopColor.value.setHex(p.top);
  skyUniforms.uHorizonColor.value.setHex(p.horizon);
  skyUniforms.uSunColor.value.setHex(p.sunColor);
  skyUniforms.uCloudOpacity.value = p.cloudOpacity;
  skyUniforms.uStarOpacity.value = p.starOpacity;
  skyUniforms.uIsNight.value = p.isNight;
  skyUniforms.uCityGlowColor.value.setHex(p.cityGlow);
  skyUniforms.uCityGlowStrength.value = p.cityGlowStrength;
  const sunDir = new THREE.Vector3(...p.sunOffset).normalize();
  skyUniforms.uSunDir.value.copy(sunDir);

  scene.fog.color.setHex(p.fog);
  scene.fog.density = p.fogDensity;
  scene.environment = hdriMgr.getEnvMap(mode, p);

  sunLight.color.setHex(p.sunColor);
  sunLight.intensity = p.sunIntensity;
  hemiLight.color.setHex(p.hemiSky);
  hemiLight.groundColor.setHex(p.hemiGround);
  hemiLight.intensity = p.hemiIntensity;
  renderer.toneMappingExposure = p.exposure;

  bloomPass.strength = p.bloom.strength;
  bloomPass.radius = p.bloom.radius;
  bloomPass.threshold = p.bloom.threshold;

  const gu = gradePass.uniforms;
  gu.uContrast.value = p.grade.contrast;
  gu.uSaturation.value = p.grade.saturation;
  gu.uShadowTint.value.set(...p.grade.shadowTint);
  gu.uHighlightTint.value.set(...p.grade.highlightTint);
  gu.uVignette.value = p.grade.vignette;
  gu.uGrain.value = p.grade.grain;

  world.setLightingMode(mode);
  puddles.setMode(mode);
  particles.setMode(mode);

  document.querySelectorAll('[data-light]').forEach((btn) => {
    btn.classList.toggle('active-pill', btn.dataset.light === mode);
  });
}

let player = createProceduralCharacter('boy');
scene.add(player.root);

// Spawn player right at the south entrance of SIRT Rd facing NNE directly toward the SAGE GROUP archway!
const spawnFrame = sampleSmoothFrame(0, 0);
const state = {
  x: spawnFrame.cx - spawnFrame.tx * 2.2,
  y: 0.05,
  z: spawnFrame.cz - spawnFrame.tz * 2.2,
  vy: 0,
  grounded: true,
  speed: 0,
  facingYaw: Math.atan2(spawnFrame.tx, spawnFrame.tz),
  camYaw: Math.atan2(-spawnFrame.tx, -spawnFrame.tz),
  camPitch: 0.22,
  camDist: 7.4,
  camMode: 'third', // 'third' | 'fpv' | 'map'
  selectedGender: 'boy',
  started: false,
};
player.root.position.set(state.x, state.y, state.z);
player.root.rotation.y = state.facingYaw;

const charSlots = {
  boy: { instance: player, flipped: false, custom: false },
  girl: { instance: createProceduralCharacter('girl'), flipped: false, custom: false },
};

const statusBoyEl = document.getElementById('status-boy');
const statusGirlEl = document.getElementById('status-girl');
const hudCharLabel = document.getElementById('hud-char-label');
const startScreen = document.getElementById('start-screen');

function updateCardUI(gender) {
  const slot = charSlots[gender];
  const stEl = gender === 'boy' ? statusBoyEl : statusGirlEl;
  const flipBtn = document.getElementById(`flip-${gender}`);
  if (stEl) stEl.textContent = slot.instance.sourceLabel;
  if (flipBtn) {
    flipBtn.hidden = !slot.instance.isCustom;
    flipBtn.classList.toggle('active', slot.flipped);
  }
  if (gender === state.selectedGender && hudCharLabel) {
    hudCharLabel.textContent = slot.instance.isCustom
      ? `${CHARACTER_CONFIG[gender].label} (${slot.instance.sourceLabel})`
      : CHARACTER_CONFIG[gender].label;
  }
}

function setActiveGender(gender) {
  if (!charSlots[gender]) return;
  state.selectedGender = gender;
  scene.remove(player.root);
  player = charSlots[gender].instance;
  player.setFlip180(charSlots[gender].flipped);
  player.root.position.set(state.x, state.y, state.z);
  player.root.rotation.y = state.facingYaw;
  player.root.visible = state.camMode !== 'fpv' || !state.started;
  scene.add(player.root);

  document.querySelectorAll('.char-card').forEach((card) => {
    const active = card.dataset.gender === gender;
    card.classList.toggle('selected', active);
    card.setAttribute('aria-checked', String(active));
  });
  updateCardUI(gender);
}

function replaceCharacterSlot(gender, newInstance) {
  const old = charSlots[gender].instance;
  const wasActive = state.selectedGender === gender;
  if (wasActive) scene.remove(old.root);
  old.dispose?.();
  charSlots[gender].instance = newInstance;
  charSlots[gender].custom = newInstance.isCustom;
  charSlots[gender].flipped = false;
  if (wasActive) {
    setActiveGender(gender);
  } else {
    updateCardUI(gender);
  }
}

// Start screen card clicks & keyboard selection
document.querySelectorAll('.char-card').forEach((card) => {
  card.addEventListener('click', (e) => {
    if (e.target.closest('.upload-label') || e.target.closest('.flip-btn')) return;
    setActiveGender(card.dataset.gender);
  });
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActiveGender(card.dataset.gender);
    }
  });
});

// Local .glb/.gltf preview upload for Boy and Girl
for (const gender of ['boy', 'girl']) {
  const input = document.getElementById(`upload-${gender}`);
  input?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const stEl = gender === 'boy' ? statusBoyEl : statusGirlEl;
    if (stEl) stEl.textContent = `Loading ${file.name}...`;
    try {
      const custom = await loadCharacterFromFile(file, gender);
      replaceCharacterSlot(gender, custom);
      setActiveGender(gender);
    } catch (err) {
      console.error('Custom model load failed:', err);
      if (stEl) stEl.textContent = `Error loading ${file.name} (use .glb)`;
    }
    input.value = '';
  });

  document.getElementById(`flip-${gender}`)?.addEventListener('click', (e) => {
    e.stopPropagation();
    charSlots[gender].flipped = !charSlots[gender].flipped;
    charSlots[gender].instance.setFlip180(charSlots[gender].flipped);
    updateCardUI(gender);
  });
}

// Start / Switch screen buttons
document.getElementById('btn-play')?.addEventListener('click', () => {
  state.started = true;
  document.body.classList.remove('in-start');
  startScreen?.classList.add('hidden');
  state.camYaw = state.facingYaw + Math.PI;
  state.camPitch = 0.22;
  state.camDist = 7.4;
  player.root.visible = state.camMode !== 'fpv';
});
document.getElementById('btn-open-select')?.addEventListener('click', () => {
  state.started = false;
  document.body.classList.add('in-start');
  startScreen?.classList.remove('hidden');
  player.root.visible = true;
});

// Silently probe GitHub repo character/boy/ & character/girl/ folders in parallel for custom .glb/.gltf models
Promise.all(
  ['boy', 'girl'].map(async (gender) => {
    const loaded = await tryLoadRepoCharacter(gender);
    if (loaded) replaceCharacterSlot(gender, loaded);
  })
);

updateCardUI('boy');
updateCardUI('girl');

// Subtle footstep dust puffs
const dustPool = [];
const dustGeo = new THREE.SphereGeometry(0.14, 6, 5);
const dustMatBase = new THREE.MeshBasicMaterial({ color: 0xc8bfa8, transparent: true, opacity: 0.55 });
function spawnDust(x, z) {
  const m = new THREE.Mesh(dustGeo, dustMatBase.clone());
  m.position.set(x + (Math.random() - 0.5) * 0.25, 0.14, z + (Math.random() - 0.5) * 0.25);
  scene.add(m);
  dustPool.push({ m, age: 0, vy: 0.45 + Math.random() * 0.35 });
}
let dustTimer = 0;

// ---------- Camera Modes ----------
function setCameraMode(mode) {
  state.camMode = mode;
  player.root.visible = mode !== 'fpv';
  if (mode === 'third') {
    state.camDist = 7.4;
    state.camPitch = 0.22;
  } else if (mode === 'map') {
    state.camPitch = 1.05;
    state.camDist = 48;
  } else if (mode === 'fpv') {
    state.camPitch = 0.02;
  }
  document.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.classList.toggle('active-pill', btn.dataset.cam === mode);
  });
}

function teleportTo(x, z, lookYaw = null) {
  const res = world.colliders.resolve(x, z, 0.45);
  state.x = res.x;
  state.z = res.z;
  state.y = 0.05;
  state.vy = 0;
  state.grounded = true;
  if (lookYaw !== null) {
    state.facingYaw = lookYaw;
    state.camYaw = lookYaw + Math.PI;
  }
  player.root.position.set(state.x, state.y, state.z);
  player.root.rotation.y = state.facingYaw;
  updateHUD(true);
}

// ---------- Input Handling (Keyboard, Mouse Drag, Wheel, Touch) ----------
const keys = new Set();
window.addEventListener('keydown', (e) => {
  const k = e.code;
  if (!state.started) {
    if (k === 'ArrowLeft') setActiveGender('boy');
    if (k === 'ArrowRight') setActiveGender('girl');
    return;
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k)) e.preventDefault();
  keys.add(k);
  if (k === 'KeyV') {
    const order = ['third', 'fpv', 'map'];
    setCameraMode(order[(order.indexOf(state.camMode) + 1) % order.length]);
  }
  if (k === 'KeyT') {
    const order = ['night', 'day', 'golden', 'overcast'];
    applyLighting(order[(order.indexOf(currentLighting) + 1) % order.length]);
  }
  if (k === 'Space' && state.grounded) {
    state.vy = 6.9;
    state.grounded = false;
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

let isDragging = false;
let lastPointerX = 0;
let lastPointerY = 0;
canvas.addEventListener('pointerdown', (e) => {
  isDragging = true;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  canvas.setPointerCapture?.(e.pointerId);
});
window.addEventListener('pointermove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - lastPointerX;
  const dy = e.clientY - lastPointerY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  state.camYaw -= dx * 0.0055;
  state.camPitch = THREE.MathUtils.clamp(
    state.camPitch + dy * 0.0045,
    state.camMode === 'fpv' ? -0.45 : state.camMode === 'map' ? 0.55 : -0.05,
    state.camMode === 'fpv' ? 0.55 : state.camMode === 'map' ? 1.42 : 0.92
  );
});
window.addEventListener('pointerup', () => { isDragging = false; });
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (state.camMode === 'fpv') return;
  const minD = state.camMode === 'map' ? 18 : 3.2;
  const maxD = state.camMode === 'map' ? 95 : 18.0;
  state.camDist = THREE.MathUtils.clamp(state.camDist + e.deltaY * 0.015, minD, maxD);
}, { passive: false });

// Virtual touch joystick state
const joy = { active: false, dx: 0, dy: 0, sprint: false };
const joyBase = document.getElementById('joy-base');
const joyKnob = document.getElementById('joy-knob');
if (joyBase && joyKnob) {
  const handleJoy = (cx, cy) => {
    const r = joyBase.getBoundingClientRect();
    const ox = cx - (r.left + r.width / 2);
    const oy = cy - (r.top + r.height / 2);
    const maxR = r.width * 0.38;
    const dist = Math.hypot(ox, oy);
    const scale = dist > maxR ? maxR / dist : 1;
    const kx = ox * scale;
    const ky = oy * scale;
    joyKnob.style.transform = `translate(${kx}px, ${ky}px)`;
    joy.dx = kx / maxR;
    joy.dy = ky / maxR;
  };
  joyBase.addEventListener('pointerdown', (e) => {
    joy.active = true;
    joyBase.setPointerCapture?.(e.pointerId);
    handleJoy(e.clientX, e.clientY);
  });
  joyBase.addEventListener('pointermove', (e) => {
    if (joy.active) handleJoy(e.clientX, e.clientY);
  });
  const resetJoy = () => {
    joy.active = false;
    joy.dx = 0;
    joy.dy = 0;
    joyKnob.style.transform = 'translate(0px, 0px)';
  };
  joyBase.addEventListener('pointerup', resetJoy);
  joyBase.addEventListener('pointercancel', resetJoy);
}
document.getElementById('btn-jump')?.addEventListener('pointerdown', () => {
  if (state.grounded) {
    state.vy = 6.9;
    state.grounded = false;
  }
});
document.getElementById('btn-sprint')?.addEventListener('pointerdown', () => { joy.sprint = !joy.sprint; });

// UI buttons
document.querySelectorAll('[data-cam]').forEach((btn) => {
  btn.addEventListener('click', () => setCameraMode(btn.dataset.cam));
});
document.querySelectorAll('[data-light]').forEach((btn) => {
  btn.addEventListener('click', () => applyLighting(btn.dataset.light));
});

// Quick landmark chips
const lmBar = document.getElementById('landmark-bar');
if (lmBar) {
  LANDMARKS.forEach((lm) => {
    const b = document.createElement('button');
    b.className = 'lm-chip';
    b.textContent = lm.short;
    b.title = lm.desc;
    b.addEventListener('click', () => {
      const p = getLandmarkWorldPos(lm);
      teleportTo(p.x, p.z, p.yaw);
    });
    lmBar.appendChild(b);
  });
}

// ---------- Interactive Satellite-Styled Minimap ----------
const miniCanvas = document.getElementById('minimap-canvas');
const miniCtx = miniCanvas ? miniCanvas.getContext('2d') : null;
const mapBounds = { minX: -55, maxX: 165, minZ: -305, maxZ: 55 };

function worldToMini(wx, wz) {
  const cw = miniCanvas.width;
  const ch = miniCanvas.height;
  const sx = cw / (mapBounds.maxX - mapBounds.minX);
  const sz = ch / (mapBounds.maxZ - mapBounds.minZ);
  const scale = Math.min(sx, sz);
  const ox = (cw - (mapBounds.maxX - mapBounds.minX) * scale) * 0.5;
  const oz = (ch - (mapBounds.maxZ - mapBounds.minZ) * scale) * 0.5;
  return {
    x: ox + (wx - mapBounds.minX) * scale,
    y: oz + (wz - mapBounds.minZ) * scale,
  };
}
function miniToWorld(mx, my) {
  const cw = miniCanvas.width;
  const ch = miniCanvas.height;
  const sx = cw / (mapBounds.maxX - mapBounds.minX);
  const sz = ch / (mapBounds.maxZ - mapBounds.minZ);
  const scale = Math.min(sx, sz);
  const ox = (cw - (mapBounds.maxX - mapBounds.minX) * scale) * 0.5;
  const oz = (ch - (mapBounds.maxZ - mapBounds.minZ) * scale) * 0.5;
  return {
    x: mapBounds.minX + (mx - ox) / scale,
    z: mapBounds.minZ + (my - oz) / scale,
  };
}

// Click on minimap to teleport near that spot!
miniCanvas?.addEventListener('click', (e) => {
  const r = miniCanvas.getBoundingClientRect();
  const mx = ((e.clientX - r.left) / r.width) * miniCanvas.width;
  const my = ((e.clientY - r.top) / r.height) * miniCanvas.height;
  const wp = miniToWorld(mx, my);
  teleportTo(wp.x, wp.z);
});

function drawMinimap() {
  if (!miniCtx || !miniCanvas) return;
  const ctx = miniCtx;
  const w = miniCanvas.width;
  const h = miniCanvas.height;
  ctx.clearRect(0, 0, w, h);

  // Dark satellite-inspired backdrop
  ctx.fillStyle = '#1b281c';
  ctx.fillRect(0, 0, w, h);

  // Wooded green patch left of SIRT Rd
  ctx.fillStyle = 'rgba(34, 92, 42, 0.72)';
  ctx.beginPath();
  const g1 = worldToMini(20, -60);
  const g2 = worldToMini(88, -172);
  const g3 = worldToMini(112, -162);
  const g4 = worldToMini(44, -46);
  ctx.moveTo(g1.x, g1.y);
  ctx.lineTo(g2.x, g2.y);
  ctx.lineTo(g3.x, g3.y);
  ctx.lineTo(g4.x, g4.y);
  ctx.closePath();
  ctx.fill();

  // Ayodhya Bypass highway
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 8;
  ctx.beginPath();
  const hwA = worldToMini(-80, highwayCenterZ(-80));
  const hwB = worldToMini(190, highwayCenterZ(190));
  ctx.moveTo(hwA.x, hwA.y);
  ctx.lineTo(hwB.x, hwB.y);
  ctx.stroke();

  // Eastward red-paver branch & Tanisha westward branch
  ctx.strokeStyle = '#c26b5c';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  const ebA = worldToMini(EAST_BRANCH.start.x, EAST_BRANCH.start.z);
  const ebB = worldToMini(EAST_BRANCH.end.x, EAST_BRANCH.end.z);
  ctx.moveTo(ebA.x, ebA.y);
  ctx.lineTo(ebB.x, ebB.y);
  ctx.stroke();

  ctx.strokeStyle = '#cbd5e1';
  ctx.beginPath();
  const wbA = worldToMini(WEST_BRANCH.start.x, WEST_BRANCH.start.z);
  const wbB = worldToMini(WEST_BRANCH.end.x, WEST_BRANCH.end.z);
  ctx.moveTo(wbA.x, wbA.y);
  ctx.lineTo(wbB.x, wbB.y);
  ctx.stroke();

  // Main SIRT Rd & Hare Krishna Marg (Street View blue tint)
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  MAIN_ROAD_POINTS.forEach((pt, idx) => {
    const mp = worldToMini(pt.x, pt.z);
    if (idx === 0) ctx.moveTo(mp.x, mp.y);
    else ctx.lineTo(mp.x, mp.y);
  });
  ctx.stroke();

  // Red-circled target outline matching the user's screenshot!
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  RED_CIRCLE_BOUNDS.forEach((pt, i) => {
    const mp = worldToMini(pt.x, pt.z);
    if (i === 0) ctx.moveTo(mp.x, mp.y);
    else ctx.lineTo(mp.x, mp.y);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);

  // Landmarks dots
  for (const lm of LANDMARKS) {
    const p = getLandmarkWorldPos(lm);
    const mp = worldToMini(p.x, p.z);
    ctx.fillStyle = lm.color;
    ctx.beginPath();
    ctx.arc(mp.x, mp.y, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player dot + look direction cone (world +Z maps to canvas +Y)
  const pm = worldToMini(state.x, state.z);
  const lookAngle = Math.atan2(Math.cos(state.facingYaw), Math.sin(state.facingYaw));
  ctx.fillStyle = 'rgba(59, 130, 246, 0.35)';
  ctx.beginPath();
  ctx.moveTo(pm.x, pm.y);
  ctx.arc(pm.x, pm.y, 12, lookAngle - 0.52, lookAngle + 0.52);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#3b82f6';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(pm.x, pm.y, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

const zoneEl = document.getElementById('hud-zone');
const gpsEl = document.getElementById('hud-gps');
let lastHudTick = 0;
function updateHUD(force = false) {
  const now = performance.now();
  if (!force && now - lastHudTick < 120) return;
  lastHudTick = now;
  const lm = findNearestLandmark(state.x, state.z);
  if (zoneEl) zoneEl.textContent = lm.label;
  if (gpsEl) {
    const gps = worldToGps(state.x, state.z);
    gpsEl.textContent = `${gps.lat.toFixed(6)}° N, ${gps.lng.toFixed(6)}° E`;
  }
  drawMinimap();
}

// ---------- Resize & Visibility Pause ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.resolution.set(window.innerWidth, window.innerHeight);
});

let paused = false;
document.addEventListener('visibilitychange', () => {
  paused = document.hidden;
  if (!paused) lastTime = performance.now();
});

// ---------- Main Simulation Loop ----------
applyLighting('night');
setCameraMode('third');
updateHUD(true);

let lastTime = performance.now();
let elapsed = 0;

function tick(now) {
  requestAnimationFrame(tick);
  if (paused) return;

  const dt = Math.min(0.05, (now - lastTime) * 0.001);
  lastTime = now;
  elapsed += dt;
  skyUniforms.uTime.value = elapsed;

  if (state.started) {
    // Keyboard camera yaw orbit
    if (keys.has('KeyQ')) state.camYaw += dt * 1.9;
    if (keys.has('KeyE')) state.camYaw -= dt * 1.9;

    // Gather camera-relative movement intent
    let moveF = 0;
    let moveR = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) moveF += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) moveF -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) moveR += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) moveR -= 1;
    if (joy.active) {
      moveR += joy.dx;
      moveF -= joy.dy;
    }

    const inputLen = Math.hypot(moveF, moveR);
    const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight') || joy.sprint;
    const maxSpeed = sprinting ? 10.5 : 5.2;

    if (inputLen > 0.05) {
      const nf = moveF / Math.max(1, inputLen);
      const nr = moveR / Math.max(1, inputLen);
      const fwdX = -Math.sin(state.camYaw);
      const fwdZ = -Math.cos(state.camYaw);
      const rgtX = Math.cos(state.camYaw);
      const rgtZ = -Math.sin(state.camYaw);

      const wx = fwdX * nf + rgtX * nr;
      const wz = fwdZ * nf + rgtZ * nr;
      const targetSpeed = maxSpeed * Math.min(1, inputLen);
      state.speed = THREE.MathUtils.lerp(state.speed, targetSpeed, dt * 10);

      // Sub-step collision resolution so sprinting can never tunnel through a thin wall
      const steps = 3;
      const stepX = (wx * state.speed * dt) / steps;
      const stepZ = (wz * state.speed * dt) / steps;
      for (let k = 0; k < steps; k++) {
        const res = world.colliders.resolve(state.x + stepX, state.z + stepZ, 0.42);
        state.x = res.x;
        state.z = res.z;
      }

      const targetYaw = Math.atan2(wx, wz);
      let diff = targetYaw - state.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.facingYaw += diff * Math.min(1, dt * 11);

      if (state.grounded && sprinting) {
        dustTimer += dt;
        if (dustTimer > 0.14) {
          dustTimer = 0;
          spawnDust(state.x, state.z);
        }
      }
    } else {
      state.speed = THREE.MathUtils.lerp(state.speed, 0, dt * 12);
    }

    // Gravity & jumping
    if (!state.grounded || state.vy > 0) {
      state.vy -= 18.5 * dt;
      state.y += state.vy * dt;
      if (state.y <= 0.05) {
        state.y = 0.05;
        state.vy = 0;
        state.grounded = true;
      }
    }
  } else {
    state.speed = 0;
  }

  // Update player mesh & animation (on start screen, turn front-facing with gentle sway!)
  player.root.position.set(state.x, state.y, state.z);
  player.root.rotation.y = state.started
    ? state.facingYaw
    : state.facingYaw + Math.PI + Math.sin(elapsed * 0.55) * 0.42;
  player.updateAnimation(dt, state.speed, state.grounded, state.vy, state.y - 0.05);

  // Update dust puffs
  for (let i = dustPool.length - 1; i >= 0; i--) {
    const d = dustPool[i];
    d.age += dt;
    d.m.position.y += d.vy * dt;
    d.m.scale.setScalar(1 + d.age * 2.4);
    d.m.material.opacity = Math.max(0, 0.5 - d.age * 1.1);
    if (d.age > 0.48) {
      scene.remove(d.m);
      d.m.material.dispose();
      dustPool.splice(i, 1);
    }
  }

  // Keep directional shadow frustum centered around player
  const pPreset = LIGHTING_PRESETS[currentLighting];
  sunLight.position.set(
    state.x + pPreset.sunOffset[0],
    pPreset.sunOffset[1],
    state.z + pPreset.sunOffset[2]
  );
  sunLight.target.position.set(state.x, 0, state.z);
  sunLight.target.updateMatrixWorld();

  // Keep sky dome centered on camera
  skyDome.position.copy(camera.position);

  // Camera framing
  if (!state.started) {
    // Character-select showcase: sits south of player looking NNE right through player & SAGE archway!
    const showcaseYaw = state.facingYaw + Math.PI;
    const dist = 4.6;
    const cx = state.x + Math.sin(showcaseYaw) * dist;
    const cz = state.z + Math.cos(showcaseYaw) * dist;
    const targetY = state.y + 0.92;
    camera.position.lerp(new THREE.Vector3(cx, state.y + 1.65, cz), Math.min(1, dt * 6));
    camera.lookAt(state.x, targetY, state.z);
  } else if (state.camMode === 'fpv') {
    const eyeY = state.y + 1.62;
    camera.position.set(state.x, eyeY, state.z);
    const lookX = state.x - Math.sin(state.camYaw) * Math.cos(state.camPitch) * 10;
    const lookY = eyeY + Math.sin(state.camPitch) * 10;
    const lookZ = state.z - Math.cos(state.camYaw) * Math.cos(state.camPitch) * 10;
    camera.lookAt(lookX, lookY, lookZ);
  } else {
    const targetY = state.y + (state.camMode === 'map' ? 0.5 : 1.55);
    const horizDist = Math.cos(state.camPitch) * state.camDist;
    const vertDist = Math.sin(state.camPitch) * state.camDist;
    let desiredX = state.x + Math.sin(state.camYaw) * horizDist;
    let desiredZ = state.z + Math.cos(state.camYaw) * horizDist;
    let desiredY = Math.max(0.85, targetY + vertDist);

    let occluded = false;
    if (state.camMode === 'third') {
      const hitFrac = world.colliders.raycastFraction(state.x, state.z, desiredX, desiredZ, 0.18);
      if (hitFrac < 0.99) {
        occluded = true;
        const minFrac = Math.min(hitFrac, Math.max(0.08, hitFrac - 0.05));
        const safeDist = Math.max(0.1, horizDist * minFrac);
        desiredX = state.x + Math.sin(state.camYaw) * safeDist;
        desiredZ = state.z + Math.cos(state.camYaw) * safeDist;
        desiredY = Math.max(targetY + 0.85 + (1 - minFrac) * 1.4, targetY + vertDist * Math.max(0.35, minFrac));
      }
    }

    if (occluded) {
      camera.position.set(desiredX, desiredY, desiredZ);
    } else {
      camera.position.lerp(new THREE.Vector3(desiredX, desiredY, desiredZ), Math.min(1, dt * 12));
    }
    camera.lookAt(state.x, targetY, state.z);
  }

  // Animate world foliage, highway traffic, reflective puddles & atmospheric particles
  world.update(dt, elapsed);
  puddles.update(elapsed);
  particles.update(dt, elapsed, state.x, state.z);
  gradePass.uniforms.uTime.value = elapsed;

  composer.render();
  updateHUD(false);
}

requestAnimationFrame(tick);

// Verification/debug handle
window.__sirtDebug = {
  teleportTo,
  setCameraMode,
  setLighting: applyLighting,
  setCameraAngles(yaw, pitch, dist) {
    state.camYaw = yaw;
    state.camPitch = pitch;
    if (dist !== undefined) state.camDist = dist;
  },
  getState: () => ({
    ...state,
    lighting: currentLighting,
    landmark: findNearestLandmark(state.x, state.z).label,
    gps: worldToGps(state.x, state.z),
  }),
  getLandmarks: () => LANDMARKS.map((l) => ({ ...l, ...getLandmarkWorldPos(l) })),
};
