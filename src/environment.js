import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { sampleSmoothFrame, MAIN_ROAD_LENGTH } from './layout.js';

// ---------- Procedural HDRI Environment Lighting (PMREM) ----------
// Builds a real HDR environment cubemap from a procedural sky + moon/sun + city-glow horizon
// so cars, wet roads, glass windows, metal gates, and characters pick up authentic reflections
// with zero external CDN requests.
export function createHDRIEnvironmentManager(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const cache = new Map();

  function buildForMode(mode, p) {
    if (cache.has(mode)) return cache.get(mode);

    const envScene = new THREE.Scene();
    const isNight = mode === 'night';
    const isGolden = mode === 'golden';

    // Gradient sky sphere
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uTop: { value: new THREE.Color(p.top) },
        uHorizon: { value: new THREE.Color(p.horizon) },
        uGround: { value: new THREE.Color(isNight ? 0x101520 : p.hemiGround) },
        uCityGlow: { value: new THREE.Color(isNight ? 0x8f5222 : isGolden ? 0xff9b4a : p.horizon) },
        uGlowStrength: { value: isNight ? 0.55 : isGolden ? 0.7 : 0.15 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        uniform vec3 uCityGlow;
        uniform float uGlowStrength;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          vec3 col;
          if (d.y >= 0.0) {
            col = mix(uHorizon, uTop, pow(d.y, 0.55));
          } else {
            col = mix(uHorizon * 0.55, uGround, pow(-d.y, 0.5));
          }
          // Warm city light-pollution / horizon scatter band
          float band = exp(-abs(d.y - 0.04) * 7.5);
          col += uCityGlow * band * uGlowStrength;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat));

    // Bright key orb (Moon or Sun) for crisp HDR specular highlights
    const keyDir = new THREE.Vector3(...p.sunOffset).normalize();
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(isNight ? 3.2 : 4.2, 12, 12),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(p.sunColor).multiplyScalar(isNight ? 4.2 : 8.5),
      })
    );
    orb.position.copy(keyDir).multiplyScalar(36);
    envScene.add(orb);

    // At night, add warm amber virtual streetlamp bounce cards around the horizon
    if (isNight) {
      const lampColors = [0xffa94d, 0xffc078, 0xffe0a3, 0x74b9ff];
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const c = lampColors[i % lampColors.length];
        const intensity = i % 4 === 3 ? 1.8 : 3.2;
        const card = new THREE.Mesh(
          new THREE.PlaneGeometry(5.5, 2.2),
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(c).multiplyScalar(intensity),
            side: THREE.DoubleSide,
          })
        );
        card.position.set(Math.cos(ang) * 28, 3.8 + (i % 3) * 1.8, Math.sin(ang) * 28);
        card.lookAt(0, 2, 0);
        envScene.add(card);
      }
      // Overhead soft cool moonlight zenith card for crisp hair/shoulder rim reflections
      const zenithCard = new THREE.Mesh(
        new THREE.CircleGeometry(14, 16),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(0x3b6ea5).multiplyScalar(1.35),
          side: THREE.DoubleSide,
        })
      );
      zenithCard.position.set(0, 34, 0);
      zenithCard.rotation.x = Math.PI / 2;
      envScene.add(zenithCard);
    }

    const rt = pmrem.fromScene(envScene, 0.035);
    skyMat.dispose();
    cache.set(mode, rt.texture);
    return rt.texture;
  }

  return {
    getEnvMap: buildForMode,
    dispose() {
      cache.forEach((tex) => tex.dispose?.());
      pmrem.dispose();
    },
  };
}

// ---------- Soft Additive Glow Sprite Texture ----------
export function createGlowSpriteTexture(innerHex = '#ffe2a6', midHex = '#ff9f43') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0.0, '#ffffff');
  g.addColorStop(0.18, innerHex);
  g.addColorStop(0.45, midHex + '88');
  g.addColorStop(0.75, midHex + '22');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------- Planar Reflection Wet Monsoon Puddles (Real THREE.Reflector) ----------
// Uses a single shared planar Reflector across carefully placed organic puddle patches on SIRT Rd
// so the glowing archway, streetlamps, trees, moon, dhaba, and player reflect upside-down in real time!
export function createPlanarReflectionPuddles(scene) {
  // Build organic puddle shapes along the SIRT Rd carriageway (offset slightly from center)
  // including a hero foreground puddle right between Spawn and the SAGE GROUP (SIRT) archway!
  const puddleDefs = [
    { s: 2.2, off: -0.15, rx: 3.4, rz: 4.9 },
    { s: 12.8, off: 0.75, rx: 2.7, rz: 4.4 },
    { s: 26.5, off: -0.55, rx: 2.7, rz: 4.3 },
    { s: 44.0, off: 0.3, rx: 3.1, rz: 4.8 },
    { s: 58.0, off: -0.65, rx: 2.6, rz: 4.2 },
    { s: 78.0, off: 0.85, rx: 2.6, rz: 4.1 },
    { s: 102.0, off: -0.7, rx: 2.7, rz: 4.2 },
    { s: 128.0, off: 0.6, rx: 2.8, rz: 4.4 },
    { s: 160.0, off: -0.5, rx: 2.6, rz: 4.1 },
    { s: 192.0, off: 0.7, rx: 2.9, rz: 4.5 },
    { s: 222.0, off: -0.4, rx: 2.7, rz: 4.2 },
  ];

  // Merge all puddle ovals into ONE shared BufferGeometry on the XZ plane (y = 0)
  // so Three.js only performs ONE planar reflection render pass per frame!
  const positions = [];
  const uvs = [];
  const indices = [];
  const segs = 24;

  for (const pd of puddleDefs) {
    if (pd.s > MAIN_ROAD_LENGTH - 6) continue;
    const f = sampleSmoothFrame(pd.s, pd.off);
    const centerIdx = positions.length / 3;
    // Reflector lies in local XY plane (rotated -PI/2 around X to sit flat on world XZ)
    // Local (lx, ly, 0) rotated -PI/2 X => world (lx, 0, -ly), local +Z => world +Y
    const cx = f.x;
    const cz = f.z;
    positions.push(cx, -cz, 0);
    uvs.push(0.5, 0.5);

    const cosY = Math.cos(f.yaw);
    const sinY = Math.sin(f.yaw);
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      // Organic slightly wobbly puddle perimeter
      const wob = 0.86 + 0.14 * Math.sin(a * 3.0 + pd.s) + 0.08 * Math.cos(a * 5.0 + pd.off * 4.0);
      const px = Math.cos(a) * pd.rx * wob;
      const pz = Math.sin(a) * pd.rz * wob;
      const wx = cx + px * cosY + pz * sinY;
      const wz = cz - px * sinY + pz * cosY;
      positions.push(wx, -wz, 0);
      uvs.push(0.5 + Math.cos(a) * 0.5 * wob, 0.5 + Math.sin(a) * 0.5 * wob);
      if (i > 0) {
        // CCW in local XY so normal points +Z local => +Y world UP (prevents back-face culling!)
        indices.push(centerIdx, centerIdx + i + 1, centerIdx + i);
      }
    }
  }

  const puddleGeo = new THREE.BufferGeometry();
  puddleGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  puddleGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  puddleGeo.setIndex(indices);
  puddleGeo.computeVertexNormals();

  const puddleShader = {
    name: 'WetPuddleReflectorShader',
    uniforms: {
      color: { value: new THREE.Color(0xc8dcf5) },
      tDiffuse: { value: null },
      textureMatrix: { value: new THREE.Matrix4() },
      uTime: { value: 0 },
      uStrength: { value: 0.88 },
      uRainRipples: { value: 0.78 },
    },
    vertexShader: `
      uniform mat4 textureMatrix;
      varying vec4 vReflUv;
      varying vec2 vLocalUv;
      varying vec3 vWorldPos;
      void main() {
        vReflUv = textureMatrix * vec4(position, 1.0);
        vLocalUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 color;
      uniform sampler2D tDiffuse;
      uniform float uTime;
      uniform float uStrength;
      uniform float uRainRipples;
      varying vec4 vReflUv;
      varying vec2 vLocalUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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
      float fbm(vec2 p) {
        return noise(p) * 0.55 + noise(p * 2.1 + 1.7) * 0.30 + noise(p * 4.3 + 5.2) * 0.15;
      }
      // Subtle animated raindrop ring ripples across puddles
      vec2 rippleOffset(vec2 wp, float t) {
        vec2 cell = floor(wp * 0.85);
        vec2 local = fract(wp * 0.85) - 0.5;
        float h = hash(cell);
        float life = fract(t * 0.68 + h);
        float d = length(local - (vec2(hash(cell + 1.3), hash(cell + 2.7)) - 0.5) * 0.45);
        float ring = sin((d - life * 0.46) * 42.0) * exp(-abs(d - life * 0.46) * 18.0) * (1.0 - life);
        return normalize(local + 0.0001) * ring * 0.012 * uRainRipples;
      }

      void main() {
        // Feathered irregular edge alpha (zero hard mirror borders!)
        vec2 centered = (vLocalUv - 0.5) * 2.0;
        float rad = length(centered);
        float edgeNoise = fbm(vWorldPos.xz * 0.72) * 0.36;
        float puddleMask = 1.0 - smoothstep(0.46, 0.96, rad + edgeNoise - 0.16);
        if (puddleMask < 0.02) discard;

        // Subtle wind + rain ripple UV distortion
        vec2 wp = vWorldPos.xz;
        float n1x = sin(wp.x * 2.6 + uTime * 1.6) * cos(wp.y * 2.1 - uTime * 1.3);
        float n1y = cos(wp.x * 2.2 - uTime * 1.2) * sin(wp.y * 2.8 + uTime * 1.5);
        float n2x = noise(wp * 3.8 + vec2(uTime * 0.4, -uTime * 0.3)) - 0.5;
        float n2y = noise(wp * 3.8 + vec2(-uTime * 0.35, uTime * 0.42) + 7.1) - 0.5;
        vec2 ripple = vec2(n1x * 0.004 + n2x * 0.006, n1y * 0.004 + n2y * 0.006) + rippleOffset(wp, uTime);

        vec4 ruv = vReflUv;
        ruv.xy += ripple * ruv.w;
        vec3 refl = texture2DProj(tDiffuse, ruv).rgb;

        // Schlick Fresnel so grazing angles reflect vividly while straight-down stays damp & translucent
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = clamp(V.y, 0.0, 1.0);
        float fresnel = 0.32 + 0.68 * pow(1.0 - ndotv, 2.2);

        // Darken wet concrete edge slightly, blend crisp mirror reflection over damp pool
        vec3 wetBase = vec3(0.015, 0.024, 0.042);
        vec3 col = mix(wetBase, refl * color * 1.15, fresnel);
        float alpha = puddleMask * clamp(fresnel * uStrength + 0.14, 0.0, 0.90);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  };

  const reflector = new Reflector(puddleGeo, {
    clipBias: 0.004,
    textureWidth: 512,
    textureHeight: 512,
    color: 0xffffff,
    shader: puddleShader,
    multisample: 0,
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.y = 0.058; // Crisp 6mm above concrete slab (0.052) with zero z-fighting!
  reflector.material.transparent = true;
  reflector.material.depthWrite = false;
  reflector.renderOrder = 2;
  scene.add(reflector);

  // Exclude puddles themselves from being clipped oddly & allow dynamic strength per lighting preset
  function setMode(mode) {
    const u = reflector.material.uniforms;
    if (mode === 'night') {
      u.uStrength.value = 0.92;
      u.uRainRipples.value = 0.85;
      u.color.value.setHex(0x9fb8d9);
    } else if (mode === 'overcast') {
      u.uStrength.value = 0.68;
      u.uRainRipples.value = 0.9;
      u.color.value.setHex(0xcbd5e1);
    } else if (mode === 'golden') {
      u.uStrength.value = 0.62;
      u.uRainRipples.value = 0.45;
      u.color.value.setHex(0xffd7a8);
    } else {
      u.uStrength.value = 0.42;
      u.uRainRipples.value = 0.35;
      u.color.value.setHex(0xcde2f5);
    }
  }

  return {
    mesh: reflector,
    setMode,
    update(time) {
      reflector.material.uniforms.uTime.value = time;
    },
  };
}

// ---------- Multi-Layer Atmospheric Particle System ----------
// 1) Warm glowing fireflies / moths fluttering around streetlamps at night
// 2) Floating moonlight mist & dust motes across the road corridor
// 3) Subtle monsoon rain drizzle streaks matching the reflective wet puddles!
export function createParticleSystem(scene, lampPositions = []) {
  const group = new THREE.Group();
  scene.add(group);

  const glowTex = createGlowSpriteTexture('#fff4b8', '#f59e0b');
  const mistTex = createGlowSpriteTexture('#dbeafe', '#93c5fd');

  // Layer 1: Fireflies & lamp moths (clustered around streetlamps + roadside trees)
  const ffCount = Math.max(90, lampPositions.length * 9);
  const ffPos = new Float32Array(ffCount * 3);
  const ffBase = [];
  for (let i = 0; i < ffCount; i++) {
    let bx, by, bz;
    if (lampPositions.length > 0 && i < ffCount * 0.72) {
      const lp = lampPositions[i % lampPositions.length];
      bx = lp.x + (Math.random() - 0.5) * 3.2;
      by = lp.y - 0.4 + (Math.random() - 0.5) * 1.4;
      bz = lp.z + (Math.random() - 0.5) * 3.2;
    } else {
      const s = Math.random() * 240;
      const off = (Math.random() - 0.5) * 18;
      const f = sampleSmoothFrame(s, off);
      bx = f.x;
      by = 1.0 + Math.random() * 3.8;
      bz = f.z;
    }
    ffPos[i * 3] = bx;
    ffPos[i * 3 + 1] = by;
    ffPos[i * 3 + 2] = bz;
    ffBase.push({ bx, by, bz, phase: Math.random() * Math.PI * 2, spd: 0.7 + Math.random() * 1.3, rad: 0.45 + Math.random() * 0.9 });
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const ffMat = new THREE.PointsMaterial({
    map: glowTex,
    color: 0xffdd78,
    size: 0.34,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  group.add(fireflies);

  // Layer 2: Drifting atmospheric mist / pollen motes following player bubble
  const moteCount = 260;
  const motePos = new Float32Array(moteCount * 3);
  const moteVel = [];
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 44;
    motePos[i * 3 + 1] = 0.4 + Math.random() * 8.5;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    moteVel.push({
      vx: (Math.random() - 0.5) * 0.45,
      vy: 0.08 + Math.random() * 0.14,
      vz: (Math.random() - 0.5) * 0.45,
    });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    map: mistTex,
    color: 0xbfd8f5,
    size: 0.22,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  // Layer 3: Gentle monsoon rain drizzle streaks centered around the player
  const rainCount = 420;
  const rainPos = new Float32Array(rainCount * 6);
  const rainData = [];
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 48;
    const ry = Math.random() * 18;
    const rz = (Math.random() - 0.5) * 48;
    const len = 0.55 + Math.random() * 0.45;
    const spd = 13 + Math.random() * 5;
    rainData.push({ rx, ry, rz, len, spd });
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0x9ec5fe,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  group.add(rain);

  function setMode(mode) {
    if (mode === 'night') {
      ffMat.opacity = 0.92;
      ffMat.size = 0.36;
      moteMat.opacity = 0.44;
      moteMat.color.setHex(0xb8d4f5);
      rainMat.opacity = 0.24;
      rainMat.color.setHex(0x9ec5fe);
    } else if (mode === 'overcast') {
      ffMat.opacity = 0.0;
      moteMat.opacity = 0.28;
      moteMat.color.setHex(0xdce3e8);
      rainMat.opacity = 0.30;
      rainMat.color.setHex(0xcbd5e1);
    } else if (mode === 'golden') {
      ffMat.opacity = 0.48;
      ffMat.size = 0.28;
      moteMat.opacity = 0.36;
      moteMat.color.setHex(0xffd6a5);
      rainMat.opacity = 0.0;
    } else {
      ffMat.opacity = 0.0;
      moteMat.opacity = 0.22;
      moteMat.color.setHex(0xfff7ed);
      rainMat.opacity = 0.0;
    }
  }

  function update(dt, time, px, pz) {
    // Animate fireflies fluttering gently
    if (ffMat.opacity > 0.01) {
      const arr = ffGeo.attributes.position.array;
      for (let i = 0; i < ffCount; i++) {
        const b = ffBase[i];
        const t = time * b.spd + b.phase;
        arr[i * 3] = b.bx + Math.sin(t) * b.rad;
        arr[i * 3 + 1] = b.by + Math.cos(t * 1.4) * (b.rad * 0.45);
        arr[i * 3 + 2] = b.bz + Math.cos(t * 0.85) * b.rad;
      }
      ffGeo.attributes.position.needsUpdate = true;
    }

    // Keep motes wrapped inside a 44×44 bubble centered on player
    if (moteMat.opacity > 0.01) {
      const arr = moteGeo.attributes.position.array;
      motes.position.set(px, 0, pz);
      for (let i = 0; i < moteCount; i++) {
        const v = moteVel[i];
        let x = arr[i * 3] + v.vx * dt;
        let y = arr[i * 3 + 1] + v.vy * dt;
        let z = arr[i * 3 + 2] + v.vz * dt;
        if (x > 22) x -= 44; else if (x < -22) x += 44;
        if (z > 22) z -= 44; else if (z < -22) z += 44;
        if (y > 9.0) y = 0.4;
        arr[i * 3] = x;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = z;
      }
      moteGeo.attributes.position.needsUpdate = true;
    }

    // Animate monsoon drizzle streaks wrapped around player
    if (rainMat.opacity > 0.01) {
      const arr = rainGeo.attributes.position.array;
      rain.position.set(px, 0, pz);
      const windX = 1.6;
      for (let i = 0; i < rainCount; i++) {
        const d = rainData[i];
        d.ry -= d.spd * dt;
        d.rx += windX * dt;
        if (d.ry < 0) {
          d.ry = 16 + Math.random() * 4;
          d.rx = (Math.random() - 0.5) * 48;
          d.rz = (Math.random() - 0.5) * 48;
        }
        const k = i * 6;
        arr[k] = d.rx;
        arr[k + 1] = d.ry;
        arr[k + 2] = d.rz;
        arr[k + 3] = d.rx - 0.08;
        arr[k + 4] = d.ry + d.len;
        arr[k + 5] = d.rz;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
  }

  return { group, setMode, update };
}

// ---------- Cinematic Color Grading ShaderPass (runs after OutputPass in sRGB space) ----------
export const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uContrast: { value: 1.09 },
    uSaturation: { value: 1.14 },
    uShadowTint: { value: new THREE.Vector3(0.91, 0.97, 1.09) },   // Cool teal/indigo shadows
    uHighlightTint: { value: new THREE.Vector3(1.07, 1.01, 0.93) }, // Warm amber highlights
    uVignette: { value: 0.30 },
    uGrain: { value: 0.016 },
    uTime: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uTime;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = clamp(tex.rgb, 0.0, 1.0);

      // Split-tone cool shadows vs warm highlights based on perceptual luminance
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 tinted = col * mix(uShadowTint, uHighlightTint, smoothstep(0.08, 0.85, luma));

      // Saturation adjustment
      float l2 = dot(tinted, vec3(0.2126, 0.7152, 0.0722));
      vec3 sat = mix(vec3(l2), tinted, uSaturation);

      // Gentle S-curve contrast in perceptual sRGB space
      vec3 graded = (sat - 0.5) * uContrast + 0.5;
      graded = clamp(graded, 0.0, 1.0);

      // Subtle cinematic vignette
      vec2 vc = vUv - 0.5;
      float vig = 1.0 - dot(vc, vc) * uVignette * 1.45;
      graded *= clamp(vig, 0.42, 1.0);

      // Fine film grain to prevent gradient banding in deep indigo night sky
      float g = (hash(vUv * 1024.0 + fract(uTime) * 31.7) - 0.5) * uGrain;
      graded = clamp(graded + vec3(g), 0.0, 1.0);

      gl_FragColor = vec4(graded, tex.a);
    }
  `,
};
