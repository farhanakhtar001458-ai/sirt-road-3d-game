import * as THREE from 'three';
import {
  MAIN_ROAD_LENGTH,
  HIGHWAY,
  HIGHWAY_ANGLE,
  highwayCenterZ,
  EAST_BRANCH,
  WEST_BRANCH,
  sampleSmoothFrame,
  ColliderWorld,
} from './layout.js';
import {
  createConcreteRoadTexture,
  createAsphaltTexture,
  createRedPaverTexture,
  createGroundTexture,
  createDirtVergeTexture,
  createWhitewashedWallTexture,
  createCorrugatedMetalTexture,
  createWireMeshTexture,
  createFacadePBR,
  createSurfacePBRMaps,
  createShutterTexture,
  createGateTexture,
  buildAllSigns,
} from './textures.js';
import {
  createEucalyptusTree,
  createNeemTree,
  createPalmTree,
  createBushCluster,
  createUtilityPole,
  createSaggingWire,
  createHighTensionPylon,
  createScooter,
  createMotorcycle,
  createCar,
  createMiniTruck,
  createAutoRickshaw,
  createJerseyBarrier,
  createDualStreetlight,
  createRoadStreetLamp,
  getSharedNightMaterials,
  createWaterTank,
  createSignPost,
  createRoadsideStall,
  createPlasticChair,
} from './props.js';
import { createGlowSpriteTexture } from './environment.js';

export function buildWorld(scene) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const colliders = new ColliderWorld();
  const signs = buildAllSigns();
  const animatedTrees = [];
  const highwayTraffic = [];

  // Registries for Night/Day PBR transitions
  const windowEmissiveMats = [];
  const signEmissiveMats = [];
  const roadPBRMats = [];
  const lampHalos = [];
  const localLights = [];
  const lampPositions = [];
  const lampGlowTex = createGlowSpriteTexture('#ffe2a8', '#ff9f43');

  // Shared core textures & paired PBR maps
  const groundTex = createGroundTexture();
  const concreteTex = createConcreteRoadTexture();
  const asphaltTex = createAsphaltTexture();
  const redPaverTex = createRedPaverTexture();
  const dirtTex = createDirtVergeTexture();
  const wallTexA = createWhitewashedWallTexture(501, '#e2dac9', 0.55);
  const wallTexB = createWhitewashedWallTexture(502, '#d8d0bf', 0.7);
  const rustedTex = createCorrugatedMetalTexture(true);
  const silverTex = createCorrugatedMetalTexture(false);
  const meshTex = createWireMeshTexture();
  const shutterTex = createShutterTexture();
  const blueGateTex = createGateTexture('#1d5fa7', false);
  const darkGateTex = createGateTexture('#272b30', true);
  const brownGateTex = createGateTexture('#3c2419', true);

  const concretePBR = createSurfacePBRMaps('concrete', 901);
  const asphaltPBR = createSurfacePBRMaps('asphalt', 902);
  const paverPBR = createSurfacePBRMaps('paver', 903);
  const wallPBR = createSurfacePBRMaps('wall', 904);

  const wallMatA = new THREE.MeshStandardMaterial({ map: wallTexA, roughnessMap: wallPBR.roughnessMap, bumpMap: wallPBR.bumpMap, bumpScale: 0.035, roughness: 0.92, envMapIntensity: 0.85 });
  const wallMatB = new THREE.MeshStandardMaterial({ map: wallTexB, roughnessMap: wallPBR.roughnessMap, bumpMap: wallPBR.bumpMap, bumpScale: 0.035, roughness: 0.94, envMapIntensity: 0.85 });
  const rustedMat = new THREE.MeshStandardMaterial({ map: rustedTex, bumpMap: wallPBR.bumpMap, bumpScale: 0.05, roughness: 0.78, metalness: 0.42, side: THREE.DoubleSide, envMapIntensity: 1.05 });
  const silverMat = new THREE.MeshPhysicalMaterial({ map: silverTex, roughness: 0.34, metalness: 0.82, clearcoat: 0.25, side: THREE.DoubleSide, envMapIntensity: 1.35 });
  const meshMat = new THREE.MeshStandardMaterial({ map: meshTex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6 });
  const shutterMat = new THREE.MeshStandardMaterial({ map: shutterTex, bumpMap: wallPBR.bumpMap, bumpScale: 0.04, roughness: 0.55, metalness: 0.55, envMapIntensity: 1.1 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughnessMap: wallPBR.roughnessMap, bumpMap: wallPBR.bumpMap, bumpScale: 0.025, roughness: 0.86 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x3f4750, roughness: 0.55, metalness: 0.35 });
  const signBackMat = new THREE.MeshStandardMaterial({ color: 0x7b858e, roughness: 0.45, metalness: 0.55, envMapIntensity: 1.2 });
  const rubbleMat = new THREE.MeshStandardMaterial({ color: 0x9c968c, roughness: 0.95 });

  // ---------- Helper Functions ----------
  function addSignBoard(parent, tex, w, h, x, y, z, rotY, thickness = 0.08) {
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xfff1d6),
      emissiveIntensity: 0.0,
      roughness: 0.48,
      metalness: 0.08,
      envMapIntensity: 0.9,
    });
    signEmissiveMats.push(faceMat);
    const matArr = [
      darkTrimMat, darkTrimMat, darkTrimMat, darkTrimMat,
      faceMat,
      signBackMat, // Clean galvanized metallic grey back face instead of harsh black box!
    ];
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, thickness), matArr);
    board.position.set(x, y, z);
    board.rotation.y = rotY;
    board.castShadow = true;
    parent.add(board);
    return board;
  }

  function addDecalSign(tex, w, h, s, offset, y, faceEast = true) {
    const f = sampleSmoothFrame(s, offset);
    const rotY = faceEast ? Math.atan2(f.rx, f.rz) : Math.atan2(-f.rx, -f.rz);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color(0xffe8c2),
      emissiveIntensity: 0.0,
      roughness: 0.72,
    });
    signEmissiveMats.push(mat);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    plane.position.set(f.x, y, f.z);
    plane.rotation.y = rotY;
    worldGroup.add(plane);
    return plane;
  }

  function addBuilding({
    x, z, w, d, h, rotY = 0,
    wallColor = '#e5dcc9', trimColor = '#5e6b73', winColor = '#28455c',
    floors = 3, cols = 4, balcony = false, ac = false,
    roofTankCount = 1, seed = 10, collide = true,
  }) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const facPBR = createFacadePBR({
      wall: wallColor, trim: trimColor, windowColor: winColor,
      floors, cols, balcony, ac, seed,
    });
    const facMat = new THREE.MeshStandardMaterial({
      map: facPBR.map,
      emissiveMap: facPBR.emissiveMap,
      emissive: new THREE.Color(0xffe0b0),
      emissiveIntensity: 0.0,
      roughnessMap: facPBR.roughnessMap,
      roughness: 0.92,
      metalness: 0.12,
      envMapIntensity: 1.15,
    });
    windowEmissiveMats.push(facMat);
    const solidMat = new THREE.MeshStandardMaterial({ color: wallColor, roughnessMap: wallPBR.roughnessMap, bumpMap: wallPBR.bumpMap, bumpScale: 0.03, roughness: 0.9 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b867e, roughness: 0.95 });

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      [facMat, facMat, roofMat, roofMat, facMat, solidMat]
    );
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const paraH = 0.85;
    const paraMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.88 });
    const pN = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, paraH, 0.25), paraMat);
    pN.position.set(0, h + paraH * 0.5, -d * 0.5);
    const pS = pN.clone();
    pS.position.z = d * 0.5;
    const pE = new THREE.Mesh(new THREE.BoxGeometry(0.25, paraH, d + 0.25), paraMat);
    pE.position.set(w * 0.5, h + paraH * 0.5, 0);
    const pW = pE.clone();
    pW.position.x = -w * 0.5;
    g.add(pN, pS, pE, pW);

    for (let t = 0; t < roofTankCount; t++) {
      const tank = createWaterTank(t % 2 === 0 ? 0xf1f5f9 : 0x111827);
      tank.position.set((t - (roofTankCount - 1) * 0.5) * 1.9, h, -d * 0.18 + (t % 2) * 1.4);
      g.add(tank);
    }

    worldGroup.add(g);
    if (collide) colliders.addBox(x, z, w, d, rotY);
    return g;
  }

  // Build ONE seamless continuous mitered ribbon BufferGeometry (ZERO seams, creases, or discs!)
  function buildContinuousRibbon(sStart, sEnd, step, halfWidthFn, y, tex, repeatLen = 8.5, pbrType = null) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const samples = Math.max(2, Math.ceil((sEnd - sStart) / step));

    for (let i = 0; i <= samples; i++) {
      const s = sStart + ((sEnd - sStart) * i) / samples;
      const f = sampleSmoothFrame(s, 0);
      const hw = typeof halfWidthFn === 'function' ? halfWidthFn(s) : halfWidthFn;
      const lx = f.cx - f.rx * hw;
      const lz = f.cz - f.rz * hw;
      const rx = f.cx + f.rx * hw;
      const rz = f.cz + f.rz * hw;
      const v = (s - sStart) / repeatLen;
      positions.push(lx, y, lz, rx, y, rz);
      uvs.push(0, v, 1, v);
      if (i < samples) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const matTex = tex.clone();
    matTex.needsUpdate = true;
    matTex.wrapS = THREE.RepeatWrapping;
    matTex.wrapT = THREE.RepeatWrapping;
    const matOpts = { map: matTex, roughness: 0.92 };
    if (pbrType === 'concrete') {
      matOpts.roughnessMap = concretePBR.roughnessMap;
      matOpts.bumpMap = concretePBR.bumpMap;
      matOpts.bumpScale = 0.04;
      matOpts.envMapIntensity = 1.1;
    }
    const rMat = new THREE.MeshStandardMaterial(matOpts);
    if (pbrType === 'concrete') roadPBRMats.push(rMat);
    const mesh = new THREE.Mesh(geo, rMat);
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
    return mesh;
  }

  function buildRoadQuad(ax, az, bx, bz, width, tex, y = 0.04, repeatScale = 9) {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    const cx = (ax + bx) * 0.5;
    const cz = (az + bz) * 0.5;
    const ang = Math.atan2(dx, dz);
    const matTex = tex.clone();
    matTex.needsUpdate = true;
    matTex.wrapS = THREE.RepeatWrapping;
    matTex.wrapT = THREE.RepeatWrapping;
    matTex.repeat.set(1, Math.max(1, len / repeatScale));
    const qMat = new THREE.MeshStandardMaterial({
      map: matTex,
      roughnessMap: paverPBR.roughnessMap,
      bumpMap: paverPBR.bumpMap,
      bumpScale: 0.035,
      roughness: 0.88,
      envMapIntensity: 1.0,
    });
    roadPBRMats.push(qMat);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, len), qMat);
    const g = new THREE.Group();
    g.position.set(cx, y, cz);
    g.rotation.y = ang;
    mesh.rotation.set(-Math.PI / 2, 0, 0);
    mesh.receiveShadow = true;
    g.add(mesh);
    worldGroup.add(g);
    return g;
  }

  function addWallRun(sStart, sEnd, offset, height, thickness, material, collide = true) {
    const steps = Math.max(1, Math.ceil((sEnd - sStart) / 14));
    for (let i = 0; i < steps; i++) {
      const a = sampleSmoothFrame(sStart + ((sEnd - sStart) * i) / steps, offset);
      const b = sampleSmoothFrame(sStart + ((sEnd - sStart) * (i + 1)) / steps, offset);
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz) + 0.14;
      const cx = (a.x + b.x) * 0.5;
      const cz = (a.z + b.z) * 0.5;
      const rotY = Math.atan2(dx, dz);

      const m = material.clone();
      if (m.map) {
        m.map = m.map.clone();
        m.map.needsUpdate = true;
        m.map.wrapS = THREE.RepeatWrapping;
        m.map.wrapT = THREE.RepeatWrapping;
        m.map.repeat.set(Math.max(1, len / 6.5), 1);
      }
      const wall = new THREE.Mesh(new THREE.BoxGeometry(thickness, height, len), m);
      wall.position.set(cx, height * 0.5, cz);
      wall.rotation.y = rotY;
      wall.castShadow = true;
      wall.receiveShadow = true;
      worldGroup.add(wall);

      if (collide) colliders.addBox(cx, cz, thickness + 0.15, len, rotY);
    }
  }

  function addTree(obj, x, z, scale = 1, collideR = 0.45) {
    obj.position.set(x, 0, z);
    obj.scale.setScalar(scale);
    worldGroup.add(obj);
    animatedTrees.push({ obj, phase: x * 0.13 + z * 0.17 });
    if (collideR > 0) colliders.addCircle(x, z, collideR);
  }

  // ---------- 1. Vast Bhopal Ground Plane ----------
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(950, 950),
    new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.98 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(50, 0, -120);
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // ---------- 2. Ayodhya Bypass Road (4-lane Divided Highway + Service Rd) ----------
  const hwLen = HIGHWAY.maxX - HIGHWAY.minX;
  const hwMidX = (HIGHWAY.minX + HIGHWAY.maxX) * 0.5;
  const hwGroup = new THREE.Group();
  hwGroup.position.set(hwMidX, 0, highwayCenterZ(hwMidX));
  hwGroup.rotation.y = -HIGHWAY_ANGLE;
  worldGroup.add(hwGroup);

  const hwAspTex = asphaltTex.clone();
  hwAspTex.needsUpdate = true;
  hwAspTex.repeat.set(1, 24);
  const hwAspTex2 = hwAspTex.clone();
  hwAspTex2.needsUpdate = true;

  const hwShoulderTex = dirtTex.clone();
  hwShoulderTex.needsUpdate = true;
  hwShoulderTex.repeat.set(4, 26);
  const shoulderMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(hwLen, 44),
    new THREE.MeshStandardMaterial({ map: hwShoulderTex, roughness: 0.96 })
  );
  shoulderMesh.rotation.x = -Math.PI / 2;
  shoulderMesh.position.set(0, 0.015, 2.5);
  shoulderMesh.receiveShadow = true;
  hwGroup.add(shoulderMesh);

  for (const lz of [-6.0, 6.0]) {
    const laneMat = new THREE.MeshStandardMaterial({
      map: lz < 0 ? hwAspTex : hwAspTex2,
      roughnessMap: asphaltPBR.roughnessMap,
      bumpMap: asphaltPBR.bumpMap,
      bumpScale: 0.045,
      roughness: 0.85,
      envMapIntensity: 1.15,
    });
    roadPBRMats.push(laneMat);
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(9.2, hwLen), laneMat);
    lane.rotation.x = -Math.PI / 2;
    lane.rotation.z = Math.PI / 2;
    lane.position.set(0, 0.038, lz);
    lane.receiveShadow = true;
    hwGroup.add(lane);
  }
  const medianStrip = new THREE.Mesh(
    new THREE.BoxGeometry(hwLen, 0.28, 2.1),
    new THREE.MeshStandardMaterial({ color: 0x9b9588, roughness: 0.95 })
  );
  medianStrip.position.set(0, 0.14, 0);
  medianStrip.receiveShadow = true;
  hwGroup.add(medianStrip);

  const srvTex = asphaltTex.clone();
  srvTex.needsUpdate = true;
  srvTex.repeat.set(1, 18);
  const srvMat = new THREE.MeshStandardMaterial({
    map: srvTex,
    roughnessMap: asphaltPBR.roughnessMap,
    bumpMap: asphaltPBR.bumpMap,
    bumpScale: 0.04,
    roughness: 0.88,
    envMapIntensity: 1.05,
  });
  roadPBRMats.push(srvMat);
  const srvRoad = new THREE.Mesh(new THREE.PlaneGeometry(5.6, hwLen), srvMat);
  srvRoad.rotation.x = -Math.PI / 2;
  srvRoad.rotation.z = Math.PI / 2;
  srvRoad.position.set(0, 0.032, 18.0);
  srvRoad.receiveShadow = true;
  hwGroup.add(srvRoad);

  // Jersey Barriers with clean gap for SIRT Rd entrance
  for (let lx = -120; lx <= 120; lx += 4.2) {
    const wx = hwMidX + lx * Math.cos(HIGHWAY_ANGLE);
    const wz = highwayCenterZ(hwMidX) + lx * Math.sin(HIGHWAY_ANGLE);
    if (wx > -12 && wx < 12) continue;
    const isPainted = Math.abs(wx) < 55;
    const jb = createJerseyBarrier(isPainted);
    jb.position.set(lx, 0.28, 0);
    hwGroup.add(jb);
    if (Math.abs(wx) < 95) {
      colliders.addBox(wx, wz, 2.2, 0.65, -HIGHWAY_ANGLE);
    }
  }

  for (let lx = -110; lx <= 130; lx += 28) {
    const sl = createDualStreetlight(9.4);
    sl.position.set(lx, 0.28, 0);
    hwGroup.add(sl);
    for (const dir of [-1, 1]) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampGlowTex, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
      sp.scale.set(4.2, 4.2, 1);
      sp.position.set(lx, 9.65, dir * 1.8);
      hwGroup.add(sp);
      lampHalos.push(sp);
    }
  }

  for (let i = 0; i < 14; i++) {
    const bx = -10 + i * 3.8 + Math.sin(i * 3.1) * 1.4;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (i % 3) * 0.22, 0), rubbleMat);
    rock.scale.set(1.2, 0.72, 0.95);
    rock.position.set(bx - hwMidX, 0.28, 12.6 + (i % 2) * 1.1);
    rock.castShadow = true;
    hwGroup.add(rock);
  }

  const spPost = createSignPost(signs.speed30Sign, signs.noUTurnSign);
  spPost.position.set(-2.5, 0, highwayCenterZ(-2.5) + 12.2);
  worldGroup.add(spPost);

  for (const st of [
    { x: -16, tarp: 0x15803d, rot: 0.2 },
    { x: -4, tarp: 0x1d4ed8, rot: -0.1 },
    { x: 10, tarp: 0x16a34a, rot: 0.15 },
    { x: 22, tarp: 0x2563eb, rot: -0.05 },
  ]) {
    const sObj = createRoadsideStall(st.tarp);
    const sz = highwayCenterZ(st.x) + 23.2;
    sObj.position.set(st.x, 0, sz);
    sObj.rotation.y = Math.PI - HIGHWAY_ANGLE + st.rot;
    worldGroup.add(sObj);
    colliders.addBox(st.x, sz, 3.0, 2.0, -HIGHWAY_ANGLE);
  }

  for (let tx = -80; tx <= 125; tx += 8.0) {
    const tz = highwayCenterZ(tx) + 26.8 + Math.sin(tx * 0.2) * 2.2;
    addTree(createEucalyptusTree(11.5 + (Math.abs(tx) % 4) * 1.2, tx * 0.37), tx, tz, 1.0, 0.35);
  }

  // Sharma & Vishnu Fast Food (SE behind eucalyptus trees)
  const svX = 24;
  const svZ = highwayCenterZ(svX) + 37;
  addBuilding({
    x: svX, z: svZ, w: 22, d: 14, h: 8.5, rotY: -HIGHWAY_ANGLE,
    wallColor: '#f6eedc', trimColor: '#b91c1c', winColor: '#3b2f2f',
    floors: 2, cols: 4, roofTankCount: 2, seed: 88,
  });
  addSignBoard(
    worldGroup, signs.sharmaVishnuSign, 11, 3.4,
    svX - Math.sin(-HIGHWAY_ANGLE) * 7.2, 6.2, svZ - Math.cos(-HIGHWAY_ANGLE) * 7.2,
    Math.PI - HIGHWAY_ANGLE
  );

  // Hotel Awadh Palace (prominent multi-story dark-grey & white modern building on east side)
  const apX = 78;
  const apZ = highwayCenterZ(apX) - 24;
  addBuilding({
    x: apX, z: apZ, w: 26, d: 18, h: 17.5, rotY: -HIGHWAY_ANGLE,
    wallColor: '#d9dde2', trimColor: '#374151', winColor: '#1e3a5f',
    floors: 5, cols: 5, balcony: true, ac: true, roofTankCount: 3, seed: 77,
  });
  addSignBoard(
    worldGroup, signs.awadhPalaceSign, 12, 3.8,
    apX - Math.sin(HIGHWAY_ANGLE) * 9.3, 14.5, apZ + Math.cos(HIGHWAY_ANGLE) * 9.3,
    -HIGHWAY_ANGLE
  );

  // Enrich NW & west bypass corner (fills empty left foreground seen in spawn view!)
  [
    [-16, -15.5, '#ede4d3', '#0369a1', 2, 14, 11],
    [-33, -17.0, '#f2d5d0', '#9f4f4c', 3, 14, 12],
    [-50, -17.5, '#e8e2d0', '#5c5346', 2, 13, 11],
    [-67, -18.0, '#e5e7eb', '#4b5563', 3, 14, 12],
    [-22, -32, '#f1e5c8', '#78350f', 3, 16, 12],
    [-42, -35, '#dce3e8', '#334155', 3, 16, 12],
  ].forEach(([bx, dz, wc, tc, fl, w, d], idx) => {
    const bz = highwayCenterZ(bx) + dz;
    addBuilding({
      x: bx, z: bz, w, d, h: fl * 3.4, rotY: -HIGHWAY_ANGLE,
      wallColor: wc, trimColor: tc, floors: fl, cols: 3, balcony: true, seed: 300 + idx,
    });
  });
  // Lush eucalyptus & neem trees flanking both west & east corners of entrance!
  [
    [-13.5, -1.5, 11.5], [-21, -4.5, 12.2], [-29, -3.5, 10.8],
    [18, -3.5, 12.0], [28, -5.5, 11.5], [40, -12, 12.8], [52, -16, 11.2],
  ].forEach(([tx, tz, h], idx) => {
    addTree(
      idx % 2 === 0 ? createEucalyptusTree(h, 40 + idx) : createNeemTree(1.05, 50 + idx),
      tx, tz, 1.0, 0.38
    );
  });

  // Low brick retaining wall with black iron poles on NW corner (solid collider!)
  const nwWall = new THREE.Mesh(
    new THREE.BoxGeometry(12, 1.05, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xb47b60, roughness: 0.92 })
  );
  nwWall.position.set(-15.5, 0.52, 0.8);
  nwWall.rotation.y = -HIGHWAY_ANGLE;
  worldGroup.add(nwWall);
  colliders.addBox(-15.5, 0.8, 12, 0.45, -HIGHWAY_ANGLE);

  // Parked white hatchback & vendor folding table at NW entrance corner (off road)
  const nwCar = createCar(0xf1f5f9, false);
  nwCar.position.set(-12.5, 0, 2.2);
  nwCar.rotation.y = Math.PI * 0.42;
  worldGroup.add(nwCar);
  colliders.addBox(-12.5, 2.2, 1.85, 3.85, Math.PI * 0.42);
  const vTable = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.78, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x785a3c, roughness: 0.9 })
  );
  vTable.position.set(-10.2, 0.39, -1.2);
  worldGroup.add(vTable);
  colliders.addBox(-10.2, -1.2, 1.5, 0.95, 0);

  // Yellow road-roller prop on west shoulder
  const roller = new THREE.Group();
  const rBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.8, 3.8),
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.55 })
  );
  rBody.position.y = 1.4;
  rBody.castShadow = true;
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.85, 2.35, 14),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.6 })
  );
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, 0.85, 2.0);
  roller.add(rBody, drum);
  roller.position.set(-48, 0, highwayCenterZ(-48) + 14.5);
  roller.rotation.y = Math.PI / 2 - HIGHWAY_ANGLE;
  worldGroup.add(roller);
  colliders.addBox(-48, highwayCenterZ(-48) + 14.5, 2.4, 4.6, Math.PI / 2 - HIGHWAY_ANGLE);

  // Ambient moving vehicles along Ayodhya Bypass Rd
  for (let i = 0; i < 6; i++) {
    const eastbound = i % 2 === 0;
    const isAuto = i === 1 || i === 4;
    const veh = isAuto
      ? createAutoRickshaw()
      : createCar([0xf8fafc, 0x334155, 0xdc2626, 0x2563eb][i % 4], i === 3);
    const lx = -110 + i * 42;
    veh.position.set(lx, 0.045, eastbound ? 6.2 : -6.2);
    veh.rotation.y = eastbound ? Math.PI / 2 : -Math.PI / 2;
    hwGroup.add(veh);
    highwayTraffic.push({
      mesh: veh,
      dir: eastbound ? 1 : -1,
      speed: isAuto ? 8.5 : 14 + (i % 3) * 3,
      lx,
    });
  }

  // ---------- 3. Continuous Mitered SIRT Rd & Hare Krishna Marg Ribbons ----------
  // Dusty dirt verge ribbon (flares smoothly at south mouth into Ayodhya Bypass)
  buildContinuousRibbon(
    0, MAIN_ROAD_LENGTH, 3.0,
    (s) => (s < 10 ? 6.2 + (10 - s) * 0.42 : 6.2),
    0.028, dirtTex, 9.0
  );
  // Smooth concrete carriageway ribbon (ZERO octagonal discs, ZERO seams, ZERO bend creases!)
  buildContinuousRibbon(
    0, MAIN_ROAD_LENGTH, 2.5,
    (s) => (s < 10 ? 3.8 + (10 - s) * 0.34 : 3.8),
    0.052, concreteTex, 8.5
  );
  // Smooth flared apron meeting the north edge of Ayodhya Bypass asphalt cleanly
  const f0 = sampleSmoothFrame(0);
  const apronShape = new THREE.Shape();
  apronShape.moveTo(-7.2, 0);
  apronShape.lineTo(7.2, 0);
  apronShape.lineTo(9.8, -5.8);
  apronShape.lineTo(-9.8, -5.8);
  apronShape.closePath();
  const apronGeo = new THREE.ShapeGeometry(apronShape);
  apronGeo.rotateX(-Math.PI / 2);
  const apronMatTex = concreteTex.clone();
  apronMatTex.needsUpdate = true;
  apronMatTex.repeat.set(0.14, 0.14);
  const apronMesh = new THREE.Mesh(
    apronGeo,
    new THREE.MeshStandardMaterial({ map: apronMatTex, roughness: 0.92 })
  );
  apronMesh.position.set(f0.cx, 0.049, f0.cz);
  apronMesh.rotation.y = Math.atan2(f0.tx, f0.tz) + Math.PI;
  apronMesh.receiveShadow = true;
  worldGroup.add(apronMesh);

  // Flush circular manhole covers on east lane of SIRT Rd
  const manholeMat = new THREE.MeshStandardMaterial({ color: 0x45433f, roughness: 0.85, metalness: 0.35 });
  for (let s = 26; s < 250; s += 32) {
    const f = sampleSmoothFrame(s, 1.9);
    const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 14), manholeMat);
    mh.position.set(f.x, 0.059, f.z);
    worldGroup.add(mh);
  }

  // Branch 1: Eastward red interlocking-paver driveway starting at EAST edge of main road (no z-fighting!)
  const ebStart = { x: EAST_BRANCH.start.x + 0.8, z: EAST_BRANCH.start.z + 0.25 };
  buildRoadQuad(ebStart.x, ebStart.z, EAST_BRANCH.end.x, EAST_BRANCH.end.z, EAST_BRANCH.width, redPaverTex, 0.047, 5.5);

  // Branch 2: Westward Tanisha Estate colony side road starting at WEST edge of main road
  const wbStart = { x: WEST_BRANCH.start.x - 0.8, z: WEST_BRANCH.start.z - 0.2 };
  buildRoadQuad(wbStart.x, wbStart.z, WEST_BRANCH.end.x, WEST_BRANCH.end.z, WEST_BRANCH.width, concreteTex, 0.047, 7.5);

  // ---------- 4. SAGE GROUP (SIRT) South Entrance Archway (s = 8.5m, completely unobstructed!) ----------
  {
    const af = sampleSmoothFrame(8.5);
    const arch = new THREE.Group();
    arch.position.set(af.cx, 0, af.cz);
    arch.rotation.y = Math.atan2(-af.tx, -af.tz);

    const beamMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d2, roughness: 0.86 });
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 6.2, 1.3), pillarMat);
    leftPillar.position.set(-5.0, 3.1, 0);
    leftPillar.castShadow = true;
    const rightPillar = leftPillar.clone();
    rightPillar.position.x = 5.0;
    arch.add(leftPillar, rightPillar);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.45, 1.45), beamMat);
    beam.position.set(0, 6.05, 0);
    beam.castShadow = true;
    arch.add(beam);
    addSignBoard(arch, signs.sirtArchBeam, 10.4, 1.32, 0, 6.05, 0.76, 0, 0.06);
    addSignBoard(arch, signs.sirtArchBeam, 10.4, 1.32, 0, 6.05, -0.76, Math.PI, 0.06);

    addSignBoard(arch, signs.sirtPillarLeft, 1.3, 4.4, -5.0, 2.75, 0.68, 0, 0.05);
    addSignBoard(arch, signs.sirtPillarRight, 1.3, 4.4, 5.0, 2.75, 0.68, 0, 0.05);

    worldGroup.add(arch);
    colliders.addBox(af.cx - af.rx * 5.0, af.cz - af.rz * 5.0, 1.6, 1.6, arch.rotation.y);
    colliders.addBox(af.cx + af.rx * 5.0, af.cz + af.rz * 5.0, 1.6, 1.6, arch.rotation.y);
  }

  // ---------- 5. Lower Commercial Stretch (s = 13m – 65m) ----------
  {
    const df = sampleSmoothFrame(15, -4.9);
    const drain = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.14, 7.5),
      new THREE.MeshStandardMaterial({ color: 0x7a766d, roughness: 0.95 })
    );
    drain.position.set(df.x, 0.07, df.z);
    drain.rotation.y = df.yaw;
    worldGroup.add(drain);

    // Yuvraj Dhaba — upgraded with full back wall, side walls, bamboo counter, and clean angled thatch roof!
    const yf = sampleSmoothFrame(23, -8.5);
    const dhaba = new THREE.Group();
    dhaba.position.set(yf.x, 0, yf.z);
    dhaba.rotation.y = Math.atan2(yf.rx, yf.rz);

    const wallBack = new THREE.Mesh(
      new THREE.BoxGeometry(10.4, 3.1, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xcfc2a4, roughness: 0.95 })
    );
    wallBack.position.set(0, 1.55, -2.5);
    wallBack.castShadow = true;
    const wallSideL = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 3.1, 5.2),
      new THREE.MeshStandardMaterial({ color: 0xc4b494, roughness: 0.95 })
    );
    wallSideL.position.set(-5.05, 1.55, 0);
    const wallSideR = wallSideL.clone();
    wallSideR.position.x = 5.05;
    const thatch = new THREE.Mesh(
      new THREE.BoxGeometry(11.0, 0.42, 6.2),
      new THREE.MeshStandardMaterial({ color: 0x8d703b, roughness: 0.98 })
    );
    thatch.position.set(0, 3.32, 0.2);
    thatch.rotation.x = 0.16;
    thatch.castShadow = true;
    const caneWall = new THREE.Mesh(
      new THREE.BoxGeometry(10.0, 1.2, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x7c5f34, roughness: 0.96 })
    );
    caneWall.position.set(0, 0.6, 2.5);
    const counterTop = new THREE.Mesh(
      new THREE.BoxGeometry(10.1, 0.1, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x5d4428, roughness: 0.9 })
    );
    counterTop.position.set(0, 1.22, 2.5);
    dhaba.add(wallBack, wallSideL, wallSideR, thatch, caneWall, counterTop);
    for (const px of [-4.7, -1.6, 1.6, 4.7]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 3.3, 6),
        new THREE.MeshStandardMaterial({ color: 0x5c4428, roughness: 0.95 })
      );
      post.position.set(px, 1.65, 2.55);
      dhaba.add(post);
    }
    addSignBoard(dhaba, signs.yuvrajDhaba, 4.3, 1.32, -2.0, 3.72, 2.95, 0);
    addSignBoard(dhaba, signs.kwalityWalls, 1.35, 1.35, 1.1, 2.38, 2.78, 0);
    addSignBoard(dhaba, signs.arogyaClinic, 3.8, 1.0, 3.2, 3.72, 2.95, 0);
    worldGroup.add(dhaba);
    colliders.addBox(yf.x, yf.z, 10.4, 5.4, dhaba.rotation.y);

    // Move 3 grey flagpoles just south of Yuvraj Dhaba (s = 13.5..16.5) so nothing crosses the sign!
    for (let i = 0; i < 3; i++) {
      const fp = sampleSmoothFrame(13.8 + i * 1.3, -5.3);
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.055, 5.5, 6),
        new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.45, metalness: 0.6 })
      );
      pole.position.set(fp.x, 2.75, fp.z);
      worldGroup.add(pole);
    }

    // Shubham Marriage Garden building
    const sf = sampleSmoothFrame(43, -10.8);
    const smgRot = Math.atan2(sf.rx, sf.rz);
    buildRoadQuad(
      sampleSmoothFrame(32, -5.8).x, sampleSmoothFrame(32, -5.8).z,
      sampleSmoothFrame(54, -5.8).x, sampleSmoothFrame(54, -5.8).z,
      4.4, redPaverTex, 0.042, 4.5
    );
    const smg = addBuilding({
      x: sf.x, z: sf.z, w: 22, d: 9.2, h: 7.4, rotY: smgRot,
      wallColor: '#ebe6db', trimColor: '#0284c7', winColor: '#1e3a5f',
      floors: 2, cols: 5, roofTankCount: 2, seed: 51,
    });
    addSignBoard(smg, signs.shubhamBanner, 18.5, 2.1, 0, 7.6, 4.85, 0);
    const bay1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.9, 0.15), shutterMat);
    bay1.position.set(0, 1.45, 4.65);
    const bay2 = bay1.clone();
    bay2.position.x = -6.0;
    const bay3 = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.9, 0.15),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.6 })
    );
    bay3.position.set(6.0, 1.45, 4.65);
    smg.add(bay1, bay2, bay3);
    addSignBoard(smg, signs.virashaSign, 5.2, 1.3, 0, 3.6, 4.78, 0);
    addSignBoard(smg, signs.gajananRasoi, 5.2, 1.3, -6.2, 3.6, 4.78, 0);
    for (let c = 0; c < 3; c++) {
      const ch = createPlasticChair(0xdc2626);
      ch.position.set(-5.2 - c * 1.1, 0, 5.4);
      ch.rotation.y = 0.25 - c * 0.2;
      smg.add(ch);
    }

    // Blue Tata Ace mini-truck parked cleanly on road shoulder (no clipping into blue doorway!)
    const truckF = sampleSmoothFrame(49.8, -4.45);
    const truck = createMiniTruck();
    truck.position.set(truckF.x, 0.052, truckF.z);
    truck.rotation.y = truckF.yaw;
    worldGroup.add(truck);
    colliders.addBox(truckF.x, truckF.z, 1.7, 3.7, truckF.yaw);

    const mBike = createMotorcycle(0x1f2937);
    const mbF = sampleSmoothFrame(43.5, -5.2);
    mBike.position.set(mbF.x, 0.05, mbF.z);
    mBike.rotation.y = mbF.yaw + 0.3;
    worldGroup.add(mBike);
    colliders.addCircle(mbF.x, mbF.z, 0.7);

    addWallRun(55.5, 62.5, -6.2, 2.2, 0.32, wallMatA);
    addDecalSign(signs.smgWallPaint, 4.6, 1.8, 59.0, -5.98, 1.15, true);
  }

  // EAST SIDE (s = 12m – 108m): Tin kiosk, continuous rusted corrugated fence, bushes hugging road verge
  {
    const kiosk = createRoadsideStall(0x64748b);
    const kf = sampleSmoothFrame(12.0, 6.8);
    kiosk.position.set(kf.x, 0, kf.z);
    kiosk.rotation.y = Math.atan2(-kf.rx, -kf.rz);
    worldGroup.add(kiosk);
    colliders.addBox(kf.x, kf.z, 3.0, 2.0, kiosk.rotation.y);

    addWallRun(15, 72, 5.8, 2.35, 0.14, rustedMat);
    addWallRun(72, 82, 5.8, 2.35, 0.14, silverMat);
    addWallRun(82, 108, 5.8, 2.35, 0.14, rustedMat);

    // Keep bushes hugging the road verge cleanly OUTSIDE the fence (offset 4.75, scale 0.6)
    for (let s = 20; s < 108; s += 11) {
      const bf = sampleSmoothFrame(s, 4.75);
      addTree(createBushCluster(0.58 + (s % 2) * 0.1, s), bf.x, bf.z, 1, 0);
    }
  }

  // ---------- 6. Mid-Section (s = 63m – 198m) ----------
  addWallRun(63, 76, -5.9, 1.85, 0.3, wallMatA);
  {
    const gf = sampleSmoothFrame(78.5, -5.9);
    const gate = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.15, 4.8),
      new THREE.MeshStandardMaterial({ map: blueGateTex, roughness: 0.55, metalness: 0.35 })
    );
    gate.position.set(gf.x, 1.08, gf.z);
    gate.rotation.y = gf.yaw;
    gate.castShadow = true;
    worldGroup.add(gate);
    colliders.addBox(gf.x, gf.z, 0.35, 4.9, gf.yaw);
  }
  addWallRun(81, 134, -5.9, 1.9, 0.3, wallMatB);
  addWallRun(139, 198, -5.9, 1.9, 0.3, wallMatA);
  {
    const dgf = sampleSmoothFrame(166, -5.85);
    const dGate = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.0, 3.0),
      new THREE.MeshStandardMaterial({ map: darkGateTex, roughness: 0.5, metalness: 0.5 })
    );
    dGate.position.set(dgf.x, 1.0, dgf.z);
    dGate.rotation.y = dgf.yaw;
    worldGroup.add(dGate);
  }

  addDecalSign(signs.snjWallAd, 3.8, 1.48, 97, -5.7, 1.0, true);
  addDecalSign(signs.marvelHospitalAd, 3.8, 1.48, 108, -5.7, 1.0, true);
  addDecalSign(signs.licAndMppscAd, 4.1, 1.44, 146, -5.7, 1.0, true);
  addDecalSign(signs.firstChoiceAd, 3.9, 1.38, 156, -5.7, 1.0, true);
  addDecalSign(signs.podarAd, 4.0, 1.62, 189, -5.7, 1.05, true);

  // Tall roadside billboard: SAGE INTERNATIONAL SCHOOL — cleanly behind wall gap (offset -7.6m!)
  {
    const bbF = sampleSmoothFrame(136.5, -7.6);
    const bbGroup = new THREE.Group();
    bbGroup.position.set(bbF.x, 0, bbF.z);
    bbGroup.rotation.y = Math.atan2(bbF.rx, bbF.rz);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.6, metalness: 0.7 });
    for (const sx of [-2.4, 2.4]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 6.2, 6), legMat);
      leg.position.set(sx, 3.1, 0);
      leg.castShadow = true;
      bbGroup.add(leg);
    }
    addSignBoard(bbGroup, signs.sageSchoolBillboard, 6.4, 3.2, 0, 5.1, 0.12, 0, 0.12);
    worldGroup.add(bbGroup);
  }

  // Dense Green Wooded Patch behind west wall
  for (let s = 68; s <= 198; s += 8.2) {
    for (let depth = -10.5; depth >= -25; depth -= 8.0) {
      if (s < 90 && depth < -14) continue;
      if (s > 130 && s < 143 && depth > -14) continue; // clear view behind SAGE billboard
      const tf = sampleSmoothFrame(s + Math.sin(depth) * 2.5, depth + Math.cos(s) * 1.4);
      const pick = (s + Math.abs(depth)) % 3;
      if (pick < 1.8) {
        addTree(createNeemTree(0.95 + (s % 4) * 0.14, s * 0.21 + depth), tf.x, tf.z, 1, 0.45);
      } else {
        addTree(createEucalyptusTree(12 + (s % 3) * 1.5, s * 0.31), tf.x, tf.z, 1, 0.35);
      }
    }
  }

  // Grounded blue tarpaulin shelter with 4 bamboo support poles down to y=0!
  {
    const tarpF = sampleSmoothFrame(104, -10.8);
    const tarpG = new THREE.Group();
    tarpG.position.set(tarpF.x, 0, tarpF.z);
    tarpG.rotation.y = tarpF.yaw;
    const poleM = new THREE.MeshStandardMaterial({ color: 0x6b4e2e, roughness: 0.95 });
    for (const [px, pz, ph] of [[-1.6, -1.3, 1.9], [1.6, -1.3, 2.3], [-1.6, 1.3, 1.9], [1.6, 1.3, 2.3]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, ph, 5), poleM);
      p.position.set(px, ph * 0.5, pz);
      tarpG.add(p);
    }
    const blueTarp = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.08, 3.0),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.78 })
    );
    blueTarp.position.set(0, 2.1, 0);
    blueTarp.rotation.z = 0.12;
    blueTarp.castShadow = true;
    tarpG.add(blueTarp);
    worldGroup.add(tarpG);
  }

  // Kakda residential houses behind west wall
  [
    [66, -20, '#efe8ce', '#2563eb', 3],
    [82, -21, '#dcded9', '#475569', 3],
    [98, -28, '#f0e2be', '#b45309', 2],
  ].forEach(([s, off, wc, tc, fl], idx) => {
    const hf = sampleSmoothFrame(s, off);
    addBuilding({
      x: hf.x, z: hf.z, w: 12, d: 11, h: fl * 3.2,
      rotY: Math.atan2(hf.rx, hf.rz),
      wallColor: wc, trimColor: tc, floors: fl, cols: 3, balcony: true, seed: 400 + idx,
    });
    const pf = sampleSmoothFrame(s - 3, off + 7.5);
    addTree(createPalmTree(11 + idx, idx * 2.1), pf.x, pf.z, 1, 0.3);
  });

  // East side buildings & Shri Balaji gate
  {
    const wf = sampleSmoothFrame(76, 28);
    addBuilding({
      x: wf.x, z: wf.z, w: 18, d: 12, h: 13.5, rotY: Math.atan2(-wf.rx, -wf.rz),
      wallColor: '#eceef0', trimColor: '#374151', winColor: '#1e3a5f',
      floors: 4, cols: 4, balcony: true, roofTankCount: 2, seed: 601,
    });
    for (let t = 0; t < 2; t++) {
      const tf = sampleSmoothFrame(62 + t * 9, 18);
      const tent = new THREE.Mesh(
        new THREE.ConeGeometry(4.2, 2.2, 4),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 })
      );
      tent.position.set(tf.x, 2.8, tf.z);
      tent.rotation.y = Math.PI / 4 + tf.yaw;
      worldGroup.add(tent);
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(3.0, 3.0, 1.8, 4),
        new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.9 })
      );
      base.position.set(tf.x, 0.9, tf.z);
      base.rotation.y = tent.rotation.y;
      worldGroup.add(base);
    }

    const a1 = sampleSmoothFrame(116, 17);
    addBuilding({
      x: a1.x, z: a1.z, w: 16, d: 13, h: 13.6, rotY: Math.atan2(-a1.rx, -a1.rz),
      wallColor: '#d4d8dd', trimColor: '#4b5563', winColor: '#1f3f5b',
      floors: 4, cols: 4, balcony: true, ac: true, roofTankCount: 3, seed: 611,
    });
    const a2 = sampleSmoothFrame(136, 18);
    addBuilding({
      x: a2.x, z: a2.z, w: 16, d: 13, h: 13.6, rotY: Math.atan2(-a2.rx, -a2.rz),
      wallColor: '#dfb54c', trimColor: '#52525b', winColor: '#1f3f5b',
      floors: 4, cols: 4, balcony: true, ac: true, roofTankCount: 2, seed: 612,
    });

    for (let s = 112; s <= 156; s += 8.0) {
      const tf = sampleSmoothFrame(s, 7.6);
      addTree(createBushCluster(0.85, s + 2), tf.x, tf.z, 1, 0);
      if (s % 16 === 0) addTree(createNeemTree(0.92, s), tf.x + tf.rx * 3.0, tf.z + tf.rz * 3.0, 1, 0.4);
    }
    for (let r = 0; r < 6; r++) {
      const rf = sampleSmoothFrame(126 + r * 2.2, 4.9 + (r % 2) * 0.6);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.7), rubbleMat);
      slab.position.set(rf.x, 0.14, rf.z);
      slab.rotation.set(0.1, r * 0.8, 0.08);
      worldGroup.add(slab);
    }

    const bgf = sampleSmoothFrame(165, 8.2);
    const bgRot = Math.atan2(-bgf.rx, -bgf.rz);
    const balaji = new THREE.Group();
    balaji.position.set(bgf.x, 0, bgf.z);
    balaji.rotation.y = bgRot;
    for (const sx of [-2.9, 2.9]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.6, 0.85), pillarMat);
      pil.position.set(sx, 1.8, 0);
      pil.castShadow = true;
      balaji.add(pil);
    }
    const gDoor = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 2.7, 0.18),
      new THREE.MeshStandardMaterial({ map: brownGateTex, roughness: 0.5, metalness: 0.45 })
    );
    gDoor.position.set(0, 1.35, 0);
    gDoor.castShadow = true;
    balaji.add(gDoor);
    addSignBoard(balaji, signs.shriBalajiGate, 6.4, 1.1, 0, 3.85, 0.15, 0);
    worldGroup.add(balaji);
    colliders.addBox(bgf.x, bgf.z, 6.6, 1.0, bgRot);
  }

  // ---------- 7. Upper Y-Fork (12 SIRT Rd) & Tanisha Estate (ZERO overlaps!) ----------
  {
    const tgF = sampleSmoothFrame(198, 5.2);
    const tg = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.95, 0.22),
      new THREE.MeshStandardMaterial({ map: signs.thinkGasStone, roughness: 0.7 })
    );
    tg.position.set(tgF.x, 0.48, tgF.z);
    tg.rotation.y = Math.atan2(-tgF.rx, -tgF.rz);
    worldGroup.add(tg);

    const omF = sampleSmoothFrame(204, 6.2);
    const omG = new THREE.Group();
    omG.position.set(omF.x, 0, omF.z);
    omG.rotation.y = Math.atan2(-omF.rx, -omF.rz);
    const omPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), darkTrimMat);
    omPost.position.y = 1.3;
    omG.add(omPost);
    addSignBoard(omG, signs.omSign, 1.5, 1.5, 0, 2.2, 0.08, 0);
    worldGroup.add(omG);

    const ct1 = sampleSmoothFrame(193, 9.2);
    addTree(createNeemTree(0.88, 701), ct1.x, ct1.z, 1, 0.4);
    const ct2 = sampleSmoothFrame(208, 10.6);
    addTree(createNeemTree(0.82, 702), ct2.x, ct2.z, 1, 0.4);

    // 4-story blue-trimmed apartment positioned cleanly NORTH of the eastward red-paver branch (zero overlap!)
    addBuilding({
      x: EAST_BRANCH.start.x + 22, z: EAST_BRANCH.start.z - 12.5,
      w: 16, d: 12, h: 14.2, rotY: -0.28,
      wallColor: '#e6e8ec', trimColor: '#2563eb', winColor: '#1d4ed8',
      floors: 4, cols: 4, balcony: true, ac: true, roofTankCount: 3, seed: 710,
    });
    // Mustard-yellow apartment wing cleanly spaced east of the blue apartment (no clipping!)
    addBuilding({
      x: EAST_BRANCH.start.x + 41, z: EAST_BRANCH.start.z - 6.8,
      w: 13, d: 12, h: 13.8, rotY: -0.28,
      wallColor: '#dfba4b', trimColor: '#374151', winColor: '#1e3a5f',
      floors: 4, cols: 3, balcony: true, ac: true, roofTankCount: 2, seed: 711,
    });
    // Residential end gate/wall closing off the eastward red-paver branch cleanly (with collider!)
    const ebEndWall = new THREE.Mesh(new THREE.BoxGeometry(10, 2.8, 0.4), wallMatA);
    ebEndWall.position.set(EAST_BRANCH.end.x, 1.4, EAST_BRANCH.end.z);
    ebEndWall.rotation.y = Math.PI * 0.5 - 0.31;
    worldGroup.add(ebEndWall);
    colliders.addBox(EAST_BRANCH.end.x, EAST_BRANCH.end.z, 10, 0.55, ebEndWall.rotation.y);
    addTree(createPalmTree(11, 719), EAST_BRANCH.end.x + 3.5, EAST_BRANCH.end.z - 3, 1, 0.35);

    // Tall red-and-white vertical "KAKDA'S" floral sign at south corner of eastward red-paver branch
    const kf = { x: EAST_BRANCH.start.x + 3.2, z: EAST_BRANCH.start.z + 5.2 };
    const kPost = new THREE.Group();
    kPost.position.set(kf.x, 0, kf.z);
    kPost.rotation.y = -Math.PI * 0.45;
    const kp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.6, 0.16), darkTrimMat);
    kp.position.y = 2.3;
    kPost.add(kp);
    addSignBoard(kPost, signs.kakdasVertical, 1.35, 3.6, 0, 3.0, 0.12, 0);
    worldGroup.add(kPost);
    colliders.addCircle(kf.x, kf.z, 0.45);

    // Dark-grey slat gate & white SUV cleanly parked on stilt apron NORTH of red-paver branch
    const slGate = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 2.2, 0.18),
      new THREE.MeshStandardMaterial({ map: darkGateTex, roughness: 0.45, metalness: 0.5 })
    );
    slGate.position.set(EAST_BRANCH.start.x + 11.5, 1.1, EAST_BRANCH.start.z - 5.2);
    slGate.rotation.y = -0.28;
    worldGroup.add(slGate);
    colliders.addBox(slGate.position.x, slGate.position.z, 4.9, 0.35, -0.28);

    const aptCar = createCar(0xf8fafc, true);
    aptCar.position.set(EAST_BRANCH.start.x + 18, 0.04, EAST_BRANCH.start.z - 5.2);
    aptCar.rotation.y = 1.25;
    worldGroup.add(aptCar);
    colliders.addBox(aptCar.position.x, aptCar.position.z, 2.0, 4.4, 1.25);
  }

  // WEST SIDE at P9: "TANISHA ESTATE" Archway + Upgraded Guard Booth (solid colliders!)
  {
    const tf = sampleSmoothFrame(232, -7.2);
    const tArch = new THREE.Group();
    tArch.position.set(tf.x, 0, tf.z);
    const tRot = Math.atan2(tf.rx, tf.rz);
    tArch.rotation.y = tRot;
    const tCos = Math.cos(tRot);
    const tSin = Math.sin(tRot);
    const tLocalToWorld = (lx, lz) => ({
      x: tf.x + lx * tCos + lz * tSin,
      z: tf.z - lx * tSin + lz * tCos,
    });

    const redColMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
    const blueColMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 });
    for (const sx of [-4.2, 4.2]) {
      const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 3.0, 12), redColMat);
      c1.position.set(sx, 1.5, 0);
      c1.castShadow = true;
      const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 2.6, 12), blueColMat);
      c2.position.set(sx, 4.3, 0);
      tArch.add(c1, c2);
      const cw = tLocalToWorld(sx, 0);
      colliders.addCircle(cw.x, cw.z, 0.55);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(10.0, 1.35, 1.05), pillarMat);
    beam.position.set(0, 5.7, 0);
    beam.castShadow = true;
    tArch.add(beam);
    addSignBoard(tArch, signs.tanishaArch, 9.2, 1.15, 0, 5.7, 0.56, 0, 0.05);
    addSignBoard(tArch, signs.tanishaArch, 9.2, 1.15, 0, 5.7, -0.56, Math.PI, 0.05);

    // Upgraded yellow square guard booth — positioned neatly clear of column at x = -6.0 (with collider!)
    const boothG = new THREE.Group();
    boothG.position.set(-6.0, 0, -1.6);
    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 2.55, 2.15),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.78 })
    );
    booth.position.y = 1.275;
    booth.castShadow = true;
    const roofSlab = new THREE.Mesh(
      new THREE.BoxGeometry(2.75, 0.18, 2.75),
      new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.8 })
    );
    roofSlab.position.y = 2.64;
    roofSlab.castShadow = true;
    const bWin = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.8, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.5 })
    );
    bWin.position.set(0, 1.35, 1.09);
    const bDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.9, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.8 })
    );
    bDoor.position.set(1.09, 0.95, 0.1);
    boothG.add(booth, roofSlab, bWin, bDoor);
    addSignBoard(boothG, signs.tanishaBooth, 2.0, 0.85, 0, 2.15, 1.12, 0, 0.05);
    tArch.add(boothG);
    const bw = tLocalToWorld(-6.0, -1.6);
    colliders.addBox(bw.x, bw.z, 2.35, 2.35, tRot);

    const rGate = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.8, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6, metalness: 0.35 })
    );
    rGate.position.set(-1.8, 0.9, -2.5);
    tArch.add(rGate);
    const rw = tLocalToWorld(-1.8, -2.5);
    colliders.addBox(rw.x, rw.z, 3.3, 0.3, tRot);
    worldGroup.add(tArch);

    // Mint-green building positioned cleanly NORTH of the westward branch road (zero overlap!)
    addBuilding({
      x: WEST_BRANCH.start.x - 24, z: WEST_BRANCH.start.z - 16.5,
      w: 13, d: 10, h: 9.8, rotY: tRot,
      wallColor: '#cce8dc', trimColor: '#15803d', floors: 3, cols: 3, balcony: true, seed: 730,
    });
    // End wall + trees closing the westward Tanisha Estate branch road cleanly (with collider!)
    const wbEndWall = new THREE.Mesh(new THREE.BoxGeometry(10, 2.6, 0.4), wallMatB);
    wbEndWall.position.set(WEST_BRANCH.end.x, 1.3, WEST_BRANCH.end.z);
    wbEndWall.rotation.y = Math.PI * 0.5 - 0.27;
    worldGroup.add(wbEndWall);
    colliders.addBox(WEST_BRANCH.end.x, WEST_BRANCH.end.z, 10, 0.55, wbEndWall.rotation.y);
    addTree(createNeemTree(0.95, 735), WEST_BRANCH.end.x - 3.5, WEST_BRANCH.end.z + 2.5, 1, 0.4);
  }

  // ---------- 8. Hare Krishna Marg (s = 240m – 305m) ----------
  {
    addWallRun(238, 268, 5.2, 0.75, 0.3, wallMatB);
    addWallRun(238, 268, 5.2, 2.3, 0.08, meshMat, false);
    for (let s = 240; s <= 268; s += 5.0) {
      const pf = sampleSmoothFrame(s, 5.2);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.1), darkTrimMat);
      post.position.set(pf.x, 1.2, pf.z);
      worldGroup.add(post);
      addTree(createPalmTree(10.5 + (s % 3), s), pf.x + pf.rx * 5.8, pf.z + pf.rz * 5.8, 1, 0.3);
    }

    addWallRun(269, 305, 5.3, 1.85, 0.34, wallMatB);
    addDecalSign(signs.sirtWallStencil, 8.8, 1.78, 286, 5.08, 0.92, false);
    addDecalSign(signs.sirtWallStencil, 8.8, 1.78, 297, 5.08, 0.92, false);
    for (let s = 266; s <= 306; s += 6.5) {
      const ef = sampleSmoothFrame(s, 9.2);
      addTree(createEucalyptusTree(13.5 + (s % 4) * 1.1, s * 0.43), ef.x, ef.z, 1, 0.35);
    }
  }

  {
    const row1 = sampleSmoothFrame(247, -11.4);
    addBuilding({
      x: row1.x, z: row1.z, w: 12, d: 10, h: 9.8, rotY: Math.atan2(row1.rx, row1.rz),
      wallColor: '#f0cfd0', trimColor: '#9f4f4c', floors: 3, cols: 3, balcony: true, seed: 801,
    });
    const sgF = sampleSmoothFrame(262, -11.4);
    const sg = addBuilding({
      x: sgF.x, z: sgF.z, w: 13, d: 10, h: 7.0, rotY: Math.atan2(sgF.rx, sgF.rz),
      wallColor: '#e8d79b', trimColor: '#dc2626', floors: 2, cols: 3, seed: 802,
    });
    addSignBoard(sg, signs.sagarGreenEstates, 5.8, 1.55, 0, 3.6, 5.15, 0);

    // Goodwill Library shifted to offset -11.6 so red awning posts sit at -5.05 (completely off road!)
    const gwF = sampleSmoothFrame(281, -11.6);
    const gwRot = Math.atan2(gwF.rx, gwF.rz);
    const gw = addBuilding({
      x: gwF.x, z: gwF.z, w: 18, d: 9.5, h: 6.8, rotY: gwRot,
      wallColor: '#e4dfd4', trimColor: '#3f3f46', floors: 2, cols: 4, seed: 803,
    });
    const awn = new THREE.Mesh(
      new THREE.BoxGeometry(17.5, 0.12, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xb94a38, roughness: 0.78 })
    );
    awn.position.set(0, 3.05, 5.6);
    awn.rotation.x = 0.22;
    gw.add(awn);
    for (const px of [-8.1, -2.7, 2.7, 8.1]) {
      const aPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.86, 6), darkTrimMat);
      aPost.position.set(px, 1.43, 6.55);
      aPost.castShadow = true;
      gw.add(aPost);
    }
    const blueDoor = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.6, 0.15),
      new THREE.MeshStandardMaterial({ map: blueGateTex, roughness: 0.55 })
    );
    blueDoor.position.set(-1.5, 1.3, 4.82);
    const gwShutter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 0.15), shutterMat);
    gwShutter.position.set(-6.0, 1.3, 4.82);
    gw.add(blueDoor, gwShutter);
    addSignBoard(gw, signs.goodwillBanner, 6.2, 2.6, -1.5, 4.65, 4.92, 0);
    addSignBoard(gw, signs.goodwillBanner, 4.6, 1.9, 5.2, 4.45, 4.92, 0);

    // Scooters & motorcycle cleanly parked under awning (off road edge -3.8!)
    const act1 = createScooter(0xf1f5f9);
    const a1f = sampleSmoothFrame(278, -5.85);
    act1.position.set(a1f.x, 0.05, a1f.z);
    act1.rotation.y = a1f.yaw + 1.3;
    worldGroup.add(act1);
    colliders.addCircle(a1f.x, a1f.z, 0.55);
    const bk1 = createMotorcycle(0x111827);
    const b1f = sampleSmoothFrame(280.2, -5.95);
    bk1.position.set(b1f.x, 0.05, b1f.z);
    bk1.rotation.y = b1f.yaw + 1.4;
    worldGroup.add(bk1);
    colliders.addCircle(b1f.x, b1f.z, 0.55);
    const act2 = createScooter(0x6b7280);
    const a2f = sampleSmoothFrame(282.5, -5.85);
    act2.position.set(a2f.x, 0.05, a2f.z);
    act2.rotation.y = a2f.yaw + 1.1;
    worldGroup.add(act2);
    colliders.addCircle(a2f.x, a2f.z, 0.55);

    const terF = sampleSmoothFrame(298, -11.4);
    addBuilding({
      x: terF.x, z: terF.z, w: 14, d: 10, h: 7.4, rotY: Math.atan2(terF.rx, terF.rz),
      wallColor: '#cf8b6b', trimColor: '#7c3f2c', floors: 2, cols: 3, balcony: true, seed: 804,
    });
    const gwCar = createCar(0xf1f5f9, false);
    const gcF = sampleSmoothFrame(302, -5.55);
    gwCar.position.set(gcF.x, 0.05, gcF.z);
    gwCar.rotation.y = gcF.yaw;
    worldGroup.add(gwCar);
    colliders.addBox(gcF.x, gcF.z, 1.8, 3.8, gcF.yaw);
  }

  // ---------- 9. Distant North Vista: SIRT Main Campus Gate & Building ----------
  {
    const endF = sampleSmoothFrame(MAIN_ROAD_LENGTH - 2);
    const cGroup = new THREE.Group();
    cGroup.position.set(endF.cx, 0, endF.cz);
    const cRot = Math.atan2(-endF.tx, -endF.tz);
    cGroup.rotation.y = cRot;
    for (const sx of [-7.5, 7.5]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(2.0, 8.2, 1.8), pillarMat);
      p.position.set(sx, 4.1, 0);
      p.castShadow = true;
      cGroup.add(p);
      colliders.addBox(
        endF.cx + sx * Math.cos(cRot),
        endF.cz - sx * Math.sin(cRot),
        2.1, 1.9, cRot
      );
    }
    addSignBoard(cGroup, signs.sirtCampusArch, 16.5, 2.6, 0, 7.8, 0.3, 0, 1.2);
    worldGroup.add(cGroup);
    addBuilding({
      x: endF.cx + endF.tx * 28, z: endF.cz + endF.tz * 28,
      w: 54, d: 18, h: 16.5, rotY: cRot,
      wallColor: '#e8e2d5', trimColor: '#1e3a8a', winColor: '#1e3a5f',
      floors: 4, cols: 10, roofTankCount: 4, seed: 999,
    });
  }

  // Distant background Bhopal skyline & tree groves so horizons never feel empty
  const bgPalette = [0xdcd5c5, 0xcbd0d6, 0xe2c7be, 0xd8c89e, 0xd6d2c7];
  const bgMatCache = bgPalette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.94 }));
  for (let i = 0; i < 36; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const s = (i * 9.5) % 300;
    const off = side * (46 + (i % 4) * 18);
    const f = sampleSmoothFrame(s, off);
    const bw = 11 + (i % 3) * 5;
    const bh = 6.5 + (i % 4) * 3.1;
    const bd = 10 + (i % 2) * 4;
    const blk = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bgMatCache[i % bgMatCache.length]);
    blk.position.set(f.x, bh * 0.5, f.z);
    blk.rotation.y = f.yaw;
    worldGroup.add(blk);
    if (i % 2 === 0) {
      addTree(createNeemTree(1.05, 900 + i), f.x - f.rx * side * 9, f.z - f.rz * side * 9, 1, 0);
    }
  }

  // Road carriageway kept 100% clear of parked vehicles/obstacles!
  // (Previously parked scooter at s=112 and white SUV at s=150 sat on the concrete road.)

  // ---------- 11. Unobstructed Utility Poles & Sagging Black Overhead Wires ----------
  // First pole placed at s=15 (just INSIDE archway, clear of front view of "SAGE GROUP (SIRT)"!)
  const eastPoleTops = [];
  const westCrossTops = [];
  const poleStations = [15, 36, 62, 92, 124, 156, 186, 218, 248, 276, 304];
  for (let i = 0; i < poleStations.length; i++) {
    const s = poleStations[i];
    const isHFrame = i === 0;
    const pf = sampleSmoothFrame(s, 4.6);
    const pole = createUtilityPole(isHFrame, 9.2);
    pole.position.set(pf.x, 0, pf.z);
    pole.rotation.y = Math.atan2(pf.rx, pf.rz);
    worldGroup.add(pole);
    colliders.addCircle(pf.x, pf.z, 0.25);

    const pTop1 = new THREE.Vector3(pf.x - pf.rx * 0.65, 8.8, pf.z - pf.rz * 0.65);
    const pTop2 = new THREE.Vector3(pf.x + pf.rx * 0.65, 8.8, pf.z + pf.rz * 0.65);
    const pMid = new THREE.Vector3(pf.x, 7.9, pf.z);
    eastPoleTops.push([pTop1, pTop2, pMid]);

    if (i === 4 || i === 7 || i === 10) {
      const wf = sampleSmoothFrame(s, -5.0);
      const wPole = createUtilityPole(false, 9.2);
      wPole.position.set(wf.x, 0, wf.z);
      wPole.rotation.y = Math.atan2(wf.rx, wf.rz);
      worldGroup.add(wPole);
      colliders.addCircle(wf.x, wf.z, 0.25);
      westCrossTops.push({ idx: i, pos: new THREE.Vector3(wf.x, 8.7, wf.z) });
    }
  }
  for (let i = 0; i < eastPoleTops.length - 1; i++) {
    for (let k = 0; k < 3; k++) {
      worldGroup.add(createSaggingWire(eastPoleTops[i][k], eastPoleTops[i + 1][k], 0.72 + k * 0.1));
    }
  }
  for (const wc of westCrossTops) {
    worldGroup.add(createSaggingWire(eastPoleTops[wc.idx][0], wc.pos, 0.45));
    worldGroup.add(createSaggingWire(eastPoleTops[wc.idx][2], wc.pos.clone().add(new THREE.Vector3(0, -0.7, 0)), 0.52));
  }

  // ---------- 12. High-Tension Steel Lattice Transmission Pylons ----------
  const pylonSouth = createHighTensionPylon(31);
  pylonSouth.position.set(2, 0, highwayCenterZ(2) + 46);
  worldGroup.add(pylonSouth);

  const pylonNorthEast = createHighTensionPylon(30);
  const pyF = sampleSmoothFrame(215, 58);
  pylonNorthEast.position.set(pyF.x, 0, pyF.z);
  worldGroup.add(pylonNorthEast);

  for (const [oy, ox] of [[24.2, -3.4], [24.2, 3.4], [18.0, -3.8]]) {
    worldGroup.add(
      createSaggingWire(
        new THREE.Vector3(pylonSouth.position.x + ox, oy, pylonSouth.position.z),
        new THREE.Vector3(pylonNorthEast.position.x + ox, oy, pylonNorthEast.position.z),
        5.5
      )
    );
  }

  // Subtle ambient flying birds overhead
  const birds = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x22262b, side: THREE.DoubleSide });
  for (let b = 0; b < 7; b++) {
    const bg = new THREE.Group();
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.2), birdMat);
    lw.position.x = -0.32;
    const rw = lw.clone();
    rw.position.x = 0.32;
    bg.add(lw, rw);
    bg.position.set(30 + b * 14, 24 + (b % 3) * 5, -50 - b * 24);
    worldGroup.add(bg);
    birds.push({ bg, lw, rw, phase: b * 1.1, cx: bg.position.x, cz: bg.position.z, r: 16 + b * 3 });
  }

  // ---------- 13. SIRT Rd Streetlamps, Glow Halos & Night PointLights ----------
  const roadLampStations = [
    { s: 5.0, side: 1 },
    { s: 22.0, side: -1 },
    { s: 44.0, side: 1 },
    { s: 68.0, side: -1 },
    { s: 94.0, side: 1 },
    { s: 120.0, side: -1 },
    { s: 146.0, side: 1 },
    { s: 172.0, side: -1 },
    { s: 198.0, side: 1 },
    { s: 224.0, side: -1 },
    { s: 248.0, side: 1 },
  ];
  for (const st of roadLampStations) {
    const lf = sampleSmoothFrame(st.s, st.side * 4.9);
    const { group: lamp, bulbLocalPos } = createRoadStreetLamp(6.9);
    lamp.position.set(lf.x, 0, lf.z);
    // Point arm inward over the road carriageway
    lamp.rotation.y = Math.atan2(-lf.rx * st.side, -lf.rz * st.side);
    worldGroup.add(lamp);
    colliders.addCircle(lf.x, lf.z, 0.24);

    lamp.updateMatrixWorld(true);
    const worldBulb = bulbLocalPos.clone().applyMatrix4(lamp.matrixWorld);
    lampPositions.push(worldBulb);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: lampGlowTex,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(2.8, 2.8, 1);
    halo.position.copy(worldBulb);
    worldGroup.add(halo);
    lampHalos.push(halo);
  }

  // Carefully budgeted warm PointLights along key landmarks (rich pools, crisp readable signs!)
  const poolSpecs = [
    { s: -1.6, off: 0.4, y: 3.8, col: 0xffe4be, int: 14, dist: 20 },  // Gentle spawn/archway front fill
    { s: 9.2, off: 0.0, y: 4.8, col: 0xffd28a, int: 16, dist: 22 },   // Archway warm interior uplight
    { s: 23.0, off: -3.2, y: 4.6, col: 0xffae52, int: 13, dist: 22 }, // Yuvraj Dhaba / Arogya
    { s: 44.0, off: -2.6, y: 5.2, col: 0xffc675, int: 14, dist: 24 }, // Shubham Marriage Garden
    { s: 72.0, off: -1.8, y: 6.2, col: 0xffb347, int: 16, dist: 24 }, // Mid-section east/west
    { s: 102.0, off: 1.8, y: 6.2, col: 0xffb347, int: 16, dist: 24 }, // Mid-section trees
    { s: 136.5, off: -3.0, y: 6.2, col: 0xffe0a8, int: 17, dist: 26 },// SAGE Billboard
    { s: 170.0, off: 1.0, y: 6.2, col: 0xffb347, int: 16, dist: 24 }, // Y-Fork
    { s: 202.0, off: -1.8, y: 6.0, col: 0xffc97a, int: 17, dist: 24 },// Tanisha Estate
    { s: 234.0, off: -2.0, y: 5.6, col: 0xffd89b, int: 17, dist: 24 },// Goodwill Library
    { x: 42, z: highwayCenterZ(42) - 4, y: 8.5, col: 0xffae52, int: 24, dist: 38 }, // Bypass & Awadh Palace
  ];
  for (const ps of poolSpecs) {
    let lx = ps.x, lz = ps.z;
    if (ps.s !== undefined) {
      const f = sampleSmoothFrame(ps.s, ps.off);
      lx = f.x;
      lz = f.z;
    }
    const pl = new THREE.PointLight(ps.col, 0, ps.dist, 1.55);
    pl.position.set(lx, ps.y, lz);
    worldGroup.add(pl);
    localLights.push({ light: pl, nightIntensity: ps.int });
  }

  function setLightingMode(mode) {
    const isNight = mode === 'night';
    const isGolden = mode === 'golden';
    const isOvercast = mode === 'overcast';

    // 1. Building lit windows
    const winEm = isNight ? 1.42 : isGolden ? 0.30 : 0.0;
    for (const m of windowEmissiveMats) m.emissiveIntensity = winEm;

    // 2. Backlit commercial signboards & SAGE archway (readable without white blowout)
    const signEm = isNight ? 0.34 : isGolden ? 0.10 : 0.0;
    for (const m of signEmissiveMats) m.emissiveIntensity = signEm;

    // 3. Damp reflective road roughness (wet sheen at night & monsoon overcast!)
    const roadRough = isNight ? 0.34 : isOvercast ? 0.48 : isGolden ? 0.72 : 0.88;
    const roadEnv = isNight ? 1.65 : isOvercast ? 1.25 : 0.9;
    for (const m of roadPBRMats) {
      m.roughness = roadRough;
      m.envMapIntensity = roadEnv;
    }

    // 4. Streetlamp halos & warm local PointLights
    const haloOp = isNight ? 0.52 : isGolden ? 0.16 : 0.0;
    for (const sp of lampHalos) sp.material.opacity = haloOp;
    const lightMul = isNight ? 1.0 : isGolden ? 0.25 : 0.0;
    for (const item of localLights) item.light.intensity = item.nightIntensity * lightMul;

    // 5. Vehicle headlamps, taillights & streetlamp bulbs (triggers subtle HDR bloom!)
    const nm = getSharedNightMaterials();
    if (nm.headlamp) nm.headlamp.emissiveIntensity = isNight ? 3.8 : isGolden ? 1.2 : 0.35;
    if (nm.tail) nm.tail.emissiveIntensity = isNight ? 3.2 : isGolden ? 0.9 : 0.25;
    if (nm.lampHead) nm.lampHead.emissiveIntensity = isNight ? 4.4 : isGolden ? 1.1 : 0.15;

    // Hide black daytime birds at night so silhouettes don't look odd
    for (const bird of birds) bird.bg.visible = !isNight;
  }

  function update(dt, time) {
    for (let i = 0; i < animatedTrees.length; i++) {
      const tr = animatedTrees[i];
      tr.obj.rotation.z = Math.sin(time * 0.9 + tr.phase) * 0.014;
    }
    for (const tr of highwayTraffic) {
      tr.lx += tr.dir * tr.speed * dt;
      if (tr.lx > 130) tr.lx = -130;
      if (tr.lx < -130) tr.lx = 130;
      tr.mesh.position.x = tr.lx;
    }
    for (const bird of birds) {
      if (!bird.bg.visible) continue;
      const a = time * 0.22 + bird.phase;
      bird.bg.position.x = bird.cx + Math.cos(a) * bird.r;
      bird.bg.position.z = bird.cz + Math.sin(a) * bird.r;
      bird.bg.rotation.y = -a;
      const flap = Math.sin(time * 5.2 + bird.phase) * 0.45;
      bird.lw.rotation.z = flap;
      bird.rw.rotation.z = -flap;
    }
  }

  return { colliders, update, worldGroup, lampPositions, setLightingMode };
}
