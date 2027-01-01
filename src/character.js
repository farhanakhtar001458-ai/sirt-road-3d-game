import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const CHARACTER_CONFIG = {
  boy: {
    label: 'Boy',
    labelHi: 'लड़का',
    targetHeight: 1.72,
    candidates: [
      './character/boy/boy.glb',
      './character/boy.glb',
      './character/boy/model.glb',
      './character/boy/boy.gltf',
      './character/boy.gltf',
    ],
  },
  girl: {
    label: 'Girl',
    labelHi: 'लड़की',
    targetHeight: 1.64,
    candidates: [
      './character/girl/girl.glb',
      './character/girl.glb',
      './character/girl/model.glb',
      './character/girl/girl.gltf',
      './character/girl.gltf',
    ],
  },
};

function makeDropShadow() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(0,0,0,0.42)');
  g.addColorStop(0.45, 'rgba(0,0,0,0.16)');
  g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const shadowGeo = new THREE.PlaneGeometry(0.76, 0.76);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.015;
  shadowDisc.renderOrder = 3;
  return { shadowDisc, shadowMat };
}

// Built-in articulated college student characters (Boy & Girl)
// Used automatically until custom .glb / .gltf models are placed in character/boy/ or character/girl/
export function createProceduralCharacter(gender = 'boy') {
  const isGirl = gender === 'girl';
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: isGirl ? 0xdda87e : 0xd69e72, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1715, roughness: 0.85 });
  const topMat = new THREE.MeshStandardMaterial({ color: isGirl ? 0x0f766e : 0x1d4e89, roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: isGirl ? 0xfbbf24 : 0xf59e0b, roughness: 0.6 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: isGirl ? 0xfef3c7 : 0xe2e8f0, roughness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: isGirl ? 0x273043 : 0x1e293b, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const soleMat = new THREE.MeshStandardMaterial({ color: isGirl ? 0x0f766e : 0x334155, roughness: 0.85 });
  const bagMat = new THREE.MeshStandardMaterial({ color: isGirl ? 0xbe123c : 0x374151, roughness: 0.78 });
  const bagAccent = new THREE.MeshStandardMaterial({ color: isGirl ? 0xfde68a : 0xef4444, roughness: 0.65 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

  const { shadowDisc, shadowMat } = makeDropShadow();
  root.add(shadowDisc);

  const body = new THREE.Group();
  root.add(body);
  if (isGirl) body.scale.set(0.95, 0.95, 0.95);

  const hips = new THREE.Mesh(
    new THREE.BoxGeometry(isGirl ? 0.36 : 0.34, 0.16, 0.22),
    pantsMat
  );
  hips.position.y = 0.86;
  hips.castShadow = true;
  body.add(hips);

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(isGirl ? 0.36 : 0.40, 0.50, isGirl ? 0.23 : 0.25),
    topMat
  );
  torso.position.y = 1.18;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  const zip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, isGirl ? 0.24 : 0.26), accentMat);
  zip.position.set(0, 1.18, 0.01);
  body.add(zip);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.135, 0.09, 10), sleeveMat);
  collar.position.y = 1.44;
  body.add(collar);

  // Subtle jacket/kurti flare for girl silhouette
  if (isGirl) {
    const hem = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.25), topMat);
    hem.position.y = 0.92;
    hem.castShadow = true;
    body.add(hem);
  }

  // College backpack (mounted on back, -Z)
  const bag = new THREE.Mesh(new THREE.BoxGeometry(isGirl ? 0.29 : 0.32, 0.40, 0.15), bagMat);
  bag.position.set(0, 1.18, -0.19);
  bag.castShadow = true;
  body.add(bag);
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(isGirl ? 0.22 : 0.26, 0.16, 0.055), bagAccent);
  pocket.position.set(0, 1.07, -0.275);
  body.add(pocket);
  for (const sx of [-0.11, 0.11]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.04), bagMat);
    strap.position.set(sx, 1.24, isGirl ? 0.118 : 0.13);
    body.add(strap);
  }

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.48;
  body.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.072, 0.1, 8), skinMat);
  neck.position.y = 0.02;
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(isGirl ? 0.245 : 0.26, 0.265, 0.245), skinMat);
  head.position.y = 0.17;
  head.castShadow = true;
  headPivot.add(head);

  // Hairstyle
  let ponytailPivot = null;
  if (isGirl) {
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.11, 0.27), hairMat);
    hairTop.position.set(0, 0.29, -0.01);
    hairTop.castShadow = true;
    headPivot.add(hairTop);

    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.26, 0.10), hairMat);
    hairBack.position.set(0, 0.16, -0.095);
    headPivot.add(hairBack);

    // Side-swept bangs
    for (const sx of [-0.115, 0.115]) {
      const sideLock = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.12), hairMat);
      sideLock.position.set(sx, 0.16, 0.055);
      headPivot.add(sideLock);
    }

    // Swaying ponytail with bright hair tie
    ponytailPivot = new THREE.Group();
    ponytailPivot.position.set(0, 0.22, -0.15);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.016, 6, 10), accentMat);
    band.position.set(0, 0, 0);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.29, 0.08), hairMat);
    tail.position.set(0, -0.13, -0.04);
    tail.rotation.x = 0.22;
    tail.castShadow = true;
    ponytailPivot.add(band, tail);
    headPivot.add(ponytailPivot);
  } else {
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.28), hairMat);
    hairTop.position.set(0, 0.29, -0.01);
    hairTop.castShadow = true;
    headPivot.add(hairTop);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.275, 0.2, 0.08), hairMat);
    hairBack.position.set(0, 0.19, -0.105);
    headPivot.add(hairBack);
    const quiff = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.1), hairMat);
    quiff.position.set(0, 0.33, 0.1);
    quiff.rotation.x = -0.2;
    headPivot.add(quiff);
  }

  // Crisp eyes & eyebrows facing +Z
  for (const sx of [-0.058, 0.058]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 0.02), eyeMat);
    eye.position.set(sx, 0.175, 0.123);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.014, 0.02), hairMat);
    brow.position.set(sx, 0.21, 0.124);
    headPivot.add(eye, brow);
  }

  // Arms
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (isGirl ? 0.235 : 0.26), 1.38, 0);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.28, 0.108), sleeveMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.25, 0.095), sleeveMat);
    fore.position.y = -0.125;
    fore.castShadow = true;
    elbow.add(fore);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.088, 0.084), skinMat);
    hand.position.y = -0.27;
    elbow.add(hand);

    body.add(shoulder);
    return { shoulder, elbow };
  }
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.10, 0.80, 0);

    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.15), pantsMat);
    thigh.position.y = -0.19;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.38;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.13), pantsMat);
    shin.position.y = -0.17;
    shin.castShadow = true;
    knee.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.085, 0.235), shoeMat);
    shoe.position.set(0, -0.37, 0.045);
    shoe.castShadow = true;
    knee.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.03, 0.244), soleMat);
    sole.position.set(0, -0.405, 0.045);
    knee.add(sole);

    body.add(hip);
    return { hip, knee };
  }
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  let animPhase = 0;

  function updateAnimation(dt, speed, isGrounded, verticalVel, airHeight) {
    shadowDisc.position.y = 0.03 - airHeight;
    const sScale = Math.max(0.45, 1 - airHeight * 0.18);
    shadowDisc.scale.set(sScale, sScale, 1);
    shadowMat.opacity = Math.max(0.08, 0.28 - airHeight * 0.07);

    if (!isGrounded) {
      body.position.y = THREE.MathUtils.lerp(body.position.y, 0.0, dt * 10);
      body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, verticalVel > 0 ? 0.12 : -0.06, dt * 8);
      leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, -0.45, dt * 10);
      rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, 0.32, dt * 10);
      leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, 0.55, dt * 10);
      rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, 0.42, dt * 10);
      leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, -0.65, dt * 10);
      rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -0.65, dt * 10);
      leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, -0.35, dt * 10);
      rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, 0.35, dt * 10);
      if (ponytailPivot) ponytailPivot.rotation.x = THREE.MathUtils.lerp(ponytailPivot.rotation.x, 0.55, dt * 10);
      return;
    }

    if (speed > 0.25) {
      const sprintFactor = Math.min(1, (speed - 3.5) / 4.5);
      const freq = 8.2 + sprintFactor * 4.8;
      animPhase += dt * freq;
      const swing = 0.52 + sprintFactor * 0.34;
      const s = Math.sin(animPhase);
      const c = Math.cos(animPhase);

      body.position.y = Math.abs(c) * (0.045 + sprintFactor * 0.035);
      body.rotation.x = 0.06 + sprintFactor * 0.12;
      body.rotation.y = s * 0.06;

      leftLeg.hip.rotation.x = s * swing;
      rightLeg.hip.rotation.x = -s * swing;
      leftLeg.knee.rotation.x = Math.max(0, -c * (0.55 + sprintFactor * 0.35));
      rightLeg.knee.rotation.x = Math.max(0, c * (0.55 + sprintFactor * 0.35));

      leftArm.shoulder.rotation.x = -s * swing * 0.85;
      rightArm.shoulder.rotation.x = s * swing * 0.85;
      leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, -0.06, dt * 10);
      rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, 0.06, dt * 10);
      leftArm.elbow.rotation.x = -0.35 - Math.max(0, s) * 0.35 - sprintFactor * 0.5;
      rightArm.elbow.rotation.x = -0.35 - Math.max(0, -s) * 0.35 - sprintFactor * 0.5;
      headPivot.rotation.y = -s * 0.05;
      if (ponytailPivot) {
        ponytailPivot.rotation.x = 0.25 + Math.abs(c) * 0.35 + sprintFactor * 0.25;
        ponytailPivot.rotation.z = s * 0.22;
      }
    } else {
      animPhase += dt * 2.1;
      body.position.y = Math.sin(animPhase) * 0.012;
      body.rotation.x = THREE.MathUtils.lerp(body.rotation.x, 0, dt * 8);
      body.rotation.y = THREE.MathUtils.lerp(body.rotation.y, 0, dt * 8);
      leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, 0, dt * 10);
      rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, 0, dt * 10);
      leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, 0, dt * 10);
      rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, 0, dt * 10);
      leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, 0, dt * 10);
      rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, 0, dt * 10);
      leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, -0.05 + Math.sin(animPhase) * 0.015, dt * 8);
      rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, 0.05 - Math.sin(animPhase) * 0.015, dt * 8);
      leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, -0.1, dt * 10);
      rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -0.1, dt * 10);
      headPivot.rotation.y = Math.sin(animPhase * 0.45) * 0.08;
      if (ponytailPivot) {
        ponytailPivot.rotation.x = THREE.MathUtils.lerp(ponytailPivot.rotation.x, 0.08, dt * 8);
        ponytailPivot.rotation.z = Math.sin(animPhase * 0.8) * 0.05;
      }
    }
  }

  return {
    root,
    isCustom: false,
    gender,
    sourceLabel: `Built-in ${isGirl ? 'Girl' : 'Boy'}`,
    hasAnimations: true,
    setFlip180() {},
    updateAnimation,
    dispose() {},
  };
}

// Wrap a loaded GLTF scene into the exact same character controller interface
function buildCustomWrapper(gltf, gender, sourceLabel) {
  const cfg = CHARACTER_CONFIG[gender] || CHARACTER_CONFIG.boy;
  const root = new THREE.Group();
  const { shadowDisc, shadowMat } = makeDropShadow();
  root.add(shadowDisc);

  const holder = new THREE.Group();
  const model = gltf.scene;

  model.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (obj.isSkinnedMesh) obj.frustumCulled = false;
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
          if ('envMapIntensity' in m) m.envMapIntensity = 0.72;
        });
      }
    }
  });

  // Auto-normalize scale to realistic student height & ground feet cleanly at y = 0
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const h = size.y > 0.001 ? size.y : 1.0;
  const scale = cfg.targetHeight / h;
  model.scale.setScalar(scale);

  model.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(model);
  const center2 = new THREE.Vector3();
  box2.getCenter(center2);
  model.position.set(-center2.x, -box2.min.y, -center2.z);

  holder.add(model);
  root.add(holder);

  // Set up AnimationMixer with fuzzy clip matching (Mixamo, Mesh2Motion, Blender, Ready Player Me, Tripo, Meshy)
  const clips = gltf.animations || [];
  let mixer = null;
  const actions = {};
  let activeKey = null;

  if (clips.length > 0) {
    mixer = new THREE.AnimationMixer(model);
    const findClip = (patterns) =>
      clips.find((c) => patterns.some((re) => re.test(c.name))) || null;

    const idleClip = findClip([/idle/i, /stand/i, /breath/i]) || clips[0];
    const walkClip = findClip([/walk/i, /jog/i, /stride/i, /move/i]);
    const runClip = findClip([/run/i, /sprint/i, /dash/i]);
    const jumpClip = findClip([/jump/i, /hop/i, /air/i, /leap/i]);

    if (idleClip) actions.idle = mixer.clipAction(idleClip);
    if (walkClip) actions.walk = mixer.clipAction(walkClip);
    if (runClip) actions.run = mixer.clipAction(runClip);
    if (jumpClip) {
      actions.jump = mixer.clipAction(jumpClip);
      actions.jump.setLoop(THREE.LoopRepeat, Infinity);
    }

    if (actions.idle) {
      actions.idle.play();
      activeKey = 'idle';
    }
    sourceLabel = `${sourceLabel} · ${clips.length} anims`;
  }

  let bobPhase = 0;

  function switchAction(nextKey, speedScale = 1) {
    if (!mixer || !actions[nextKey]) return false;
    if (activeKey === nextKey) {
      actions[nextKey].timeScale = speedScale;
      return true;
    }
    const prev = activeKey ? actions[activeKey] : null;
    const next = actions[nextKey];
    next.reset().setEffectiveTimeScale(speedScale).setEffectiveWeight(1).play();
    if (prev) prev.crossFadeTo(next, 0.18, false);
    activeKey = nextKey;
    return true;
  }

  function updateAnimation(dt, speed, isGrounded, verticalVel, airHeight) {
    shadowDisc.position.y = 0.03 - airHeight;
    const sScale = Math.max(0.45, 1 - airHeight * 0.18);
    shadowDisc.scale.set(sScale, sScale, 1);
    shadowMat.opacity = Math.max(0.08, 0.28 - airHeight * 0.07);

    if (mixer) {
      mixer.update(dt);
      if (!isGrounded && actions.jump) {
        switchAction('jump', 1.0);
      } else if (speed > 6.6 && actions.run) {
        switchAction('run', Math.min(1.35, Math.max(0.9, speed / 9.2)));
      } else if (speed > 0.35 && (actions.walk || actions.run)) {
        if (actions.walk) switchAction('walk', Math.min(1.4, Math.max(0.75, speed / 4.8)));
        else switchAction('run', 0.65);
      } else if (actions.idle) {
        switchAction('idle', 1.0);
      }
      // If clip set only had idle/static, still give subtle movement feedback
      if (speed > 0.35 && !actions.walk && !actions.run) {
        bobPhase += dt * (speed > 6.8 ? 13 : 9);
        holder.position.y = Math.abs(Math.sin(bobPhase)) * 0.06;
        holder.rotation.x = 0.08;
      } else {
        holder.position.y = THREE.MathUtils.lerp(holder.position.y, 0, dt * 10);
        holder.rotation.x = THREE.MathUtils.lerp(holder.rotation.x, 0, dt * 10);
      }
    } else {
      // Static .glb/.gltf fallback procedural walk/sprint bob & lean
      if (!isGrounded) {
        holder.position.y = 0;
        holder.rotation.x = verticalVel > 0 ? 0.12 : -0.06;
      } else if (speed > 0.25) {
        const sprint = speed > 6.8;
        bobPhase += dt * (sprint ? 13.0 : 9.2);
        holder.position.y = Math.abs(Math.sin(bobPhase)) * (sprint ? 0.085 : 0.05);
        holder.rotation.x = sprint ? 0.14 : 0.07;
        holder.rotation.z = Math.cos(bobPhase) * 0.03;
      } else {
        bobPhase += dt * 2.0;
        holder.position.y = Math.sin(bobPhase) * 0.008;
        holder.rotation.x = THREE.MathUtils.lerp(holder.rotation.x, 0, dt * 8);
        holder.rotation.z = THREE.MathUtils.lerp(holder.rotation.z, 0, dt * 8);
      }
    }
  }

  return {
    root,
    isCustom: true,
    gender,
    sourceLabel,
    hasAnimations: clips.length > 0,
    setFlip180(flipped) {
      holder.rotation.y = flipped ? Math.PI : 0;
    },
    updateAnimation,
    dispose() {
      if (mixer) mixer.stopAllAction();
      model.traverse((obj) => {
        if (obj.isMesh) {
          obj.geometry?.dispose?.();
        }
      });
    },
  };
}

// Keep backwards compatibility for any direct caller
export function createPlayerCharacter() {
  return createProceduralCharacter('boy');
}

const loader = new GLTFLoader();

// Try auto-loading custom GitHub model from character/<gender>/... (silent fallback on 404 or file://)
export async function tryLoadRepoCharacter(gender) {
  const cfg = CHARACTER_CONFIG[gender];
  if (!cfg || location.protocol === 'file:' || location.protocol === 'data:') return null;

  for (const url of cfg.candidates) {
    try {
      const resp = await fetch(url, { method: 'GET' });
      if (!resp.ok) continue;
      const ctype = (resp.headers.get('content-type') || '').toLowerCase();
      if (ctype.includes('text/html')) continue; // SPA 404 page
      const buf = await resp.arrayBuffer();
      if (buf.byteLength < 64) continue;
      const gltf = await new Promise((resolve, reject) => {
        const basePath = url.substring(0, url.lastIndexOf('/') + 1);
        loader.parse(buf, basePath, resolve, reject);
      });
      const fileName = url.split('/').pop();
      return buildCustomWrapper(gltf, gender, `Custom: ${fileName}`);
    } catch {
      // Try next candidate path silently
    }
  }
  return null;
}

// Load a user-selected local .glb / .gltf file right from the browser picker
export async function loadCharacterFromFile(file, gender) {
  const buf = await file.arrayBuffer();
  const gltf = await new Promise((resolve, reject) => {
    loader.parse(buf, '', resolve, reject);
  });
  return buildCustomWrapper(gltf, gender, `Uploaded: ${file.name}`);
}
