import * as THREE from 'three';

// Shared lightweight materials for high performance
const shared = {};
function mat(key, factory) {
  if (!shared[key]) shared[key] = factory();
  return shared[key];
}

export function getSharedNightMaterials() {
  return {
    headlamp: mat('headlamp', () => new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xfff1c4,
      emissiveIntensity: 0.45,
      roughness: 0.15,
    })),
    tail: mat('tail', () => new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xff1e1e,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    })),
    lampHead: mat('lampHead', () => new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0xffb347,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    })),
  };
}

// ---------- Indian Vegetation (Eucalyptus, Neem/Acacia, Palm, Bushes) ----------

export function createEucalyptusTree(height = 11.5, seed = 1) {
  const group = new THREE.Group();
  const trunkMat = mat('eucBark', () => new THREE.MeshStandardMaterial({ color: 0xbab4a4, roughness: 0.92 }));
  const leafDark = mat('eucLeafD', () => new THREE.MeshStandardMaterial({ color: 0x3b5c34, roughness: 0.88 }));
  const leafLight = mat('eucLeafL', () => new THREE.MeshStandardMaterial({ color: 0x527541, roughness: 0.86 }));

  const leanX = Math.sin(seed * 2.1) * 0.65;
  const leanZ = Math.cos(seed * 3.3) * 0.45;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.35, height * 0.38, leanZ * 0.35),
    new THREE.Vector3(leanX * 0.78, height * 0.72, leanZ * 0.7),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 7, 0.16 + (seed % 3) * 0.03, 6, false);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Sparse airy eucalyptus crown tufts
  const tuftGeo = new THREE.DodecahedronGeometry(1, 0);
  const count = 6;
  for (let i = 0; i < count; i++) {
    const t = 0.52 + (i / (count - 1)) * 0.46;
    const p = curve.getPoint(t);
    const sx = 1.2 + Math.sin(seed + i * 2.3) * 0.45;
    const sy = 1.0 + Math.cos(seed + i * 1.7) * 0.35;
    const m = new THREE.Mesh(tuftGeo, i % 2 === 0 ? leafDark : leafLight);
    m.position.set(
      p.x + Math.sin(seed * 1.9 + i * 2.1) * 0.85,
      p.y + (i === count - 1 ? 0.6 : 0),
      p.z + Math.cos(seed * 2.7 + i * 1.8) * 0.85
    );
    m.scale.set(sx, sy, sx * 0.9);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

export function createNeemTree(scale = 1, seed = 2) {
  const group = new THREE.Group();
  const barkMat = mat('neemBark', () => new THREE.MeshStandardMaterial({ color: 0x5d4c3c, roughness: 0.95 }));
  const leafA = mat('neemLeafA', () => new THREE.MeshStandardMaterial({ color: 0x2f5a29, roughness: 0.88 }));
  const leafB = mat('neemLeafB', () => new THREE.MeshStandardMaterial({ color: 0x436f32, roughness: 0.86 }));
  const leafC = mat('neemLeafC', () => new THREE.MeshStandardMaterial({ color: 0x58823c, roughness: 0.84 }));

  const trunkH = 3.2 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2 * scale, 0.34 * scale, trunkH, 7),
    barkMat
  );
  trunk.position.y = trunkH * 0.5;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Two diverging branches
  for (let b = 0; b < 3; b++) {
    const ang = seed * 1.3 + b * ((Math.PI * 2) / 3);
    const br = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, 2.2 * scale, 5),
      barkMat
    );
    br.position.set(Math.cos(ang) * 0.55 * scale, trunkH + 0.6 * scale, Math.sin(ang) * 0.55 * scale);
    br.rotation.z = -Math.cos(ang) * 0.45;
    br.rotation.x = Math.sin(ang) * 0.45;
    br.castShadow = true;
    group.add(br);
  }

  // Broad multi-cluster leafy canopy
  const geo = new THREE.DodecahedronGeometry(1, 1);
  const mats = [leafA, leafB, leafC];
  const clusters = [
    [0, 1.85, 0, 2.1, 1.45, 2.0],
    [1.35, 1.25, 0.6, 1.45, 1.15, 1.4],
    [-1.25, 1.35, 0.5, 1.5, 1.2, 1.45],
    [0.3, 1.4, -1.25, 1.5, 1.2, 1.4],
    [-0.5, 1.35, 1.25, 1.35, 1.05, 1.3],
    [0.2, 2.65, -0.2, 1.3, 0.95, 1.25],
  ];
  clusters.forEach((c, idx) => {
    const mesh = new THREE.Mesh(geo, mats[(idx + Math.floor(seed)) % 3]);
    mesh.position.set(
      (c[0] + Math.sin(seed + idx) * 0.25) * scale,
      trunkH + c[1] * scale,
      (c[2] + Math.cos(seed + idx) * 0.25) * scale
    );
    mesh.scale.set(c[3] * scale, c[4] * scale, c[5] * scale);
    mesh.rotation.set(idx * 0.5, seed + idx, idx * 0.3);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  });
  return group;
}

export function createPalmTree(height = 10, seed = 3) {
  const group = new THREE.Group();
  const trunkMat = mat('palmBark', () => new THREE.MeshStandardMaterial({ color: 0x7b6a56, roughness: 0.94 }));
  const frondMat = mat('palmFrond', () => new THREE.MeshStandardMaterial({
    color: 0x3b6e32,
    roughness: 0.82,
    side: THREE.DoubleSide,
  }));

  const leanX = Math.sin(seed * 1.7) * 0.9;
  const leanZ = Math.cos(seed * 2.1) * 0.7;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.4, height * 0.45, leanZ * 0.4),
    new THREE.Vector3(leanX, height, leanZ),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.22, 6, false), trunkMat);
  trunk.castShadow = true;
  group.add(trunk);

  const top = curve.getPoint(1);
  const frondCount = 9;
  for (let i = 0; i < frondCount; i++) {
    const ang = (i / frondCount) * Math.PI * 2 + seed * 0.5;
    const pivot = new THREE.Group();
    pivot.position.copy(top);
    pivot.rotation.y = ang;

    const bladeGeo = new THREE.BoxGeometry(0.62, 0.06, 3.2);
    const blade = new THREE.Mesh(bladeGeo, frondMat);
    blade.position.set(0, -0.35, 1.55);
    blade.rotation.x = 0.46 + (i % 3) * 0.14;
    blade.castShadow = true;
    pivot.add(blade);
    group.add(pivot);
  }
  return group;
}

export function createBushCluster(scale = 1, seed = 4) {
  const group = new THREE.Group();
  const m1 = mat('bush1', () => new THREE.MeshStandardMaterial({ color: 0x375f2c, roughness: 0.92 }));
  const m2 = mat('bush2', () => new THREE.MeshStandardMaterial({ color: 0x4d7635, roughness: 0.9 }));
  const geo = new THREE.DodecahedronGeometry(0.85, 0);
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(geo, i % 2 === 0 ? m1 : m2);
    const ang = i * 1.65 + seed;
    b.position.set(Math.cos(ang) * 0.55 * scale, 0.42 * scale, Math.sin(ang) * 0.45 * scale);
    b.scale.set((0.8 + (i % 2) * 0.3) * scale, (0.65 + (i % 3) * 0.18) * scale, (0.75 + (i % 2) * 0.25) * scale);
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);
  }
  return group;
}

// ---------- Utility Poles, Catenary Wires & High-Tension Pylons ----------

export function createUtilityPole(isHFrame = false, height = 8.4) {
  const group = new THREE.Group();
  const poleMat = mat('poleConc', () => new THREE.MeshStandardMaterial({ color: 0x5c5b57, roughness: 0.88 }));
  const armMat = mat('poleMetal', () => new THREE.MeshStandardMaterial({ color: 0x393c40, roughness: 0.65, metalness: 0.55 }));
  const insMat = mat('insulator', () => new THREE.MeshStandardMaterial({ color: 0x6b4b38, roughness: 0.4 }));

  if (isHFrame) {
    for (const sx of [-0.65, 0.65]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, height, 0.18), poleMat);
      p.position.set(sx, height / 2, 0);
      p.castShadow = true;
      group.add(p);
    }
    for (const y of [height - 0.5, height - 1.5, 4.2]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.1), armMat);
      bar.position.set(0, y, 0);
      group.add(bar);
    }
    // Cross bracing
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.0, 0.06), armMat);
    brace.position.set(0, height - 1.0, 0);
    brace.rotation.z = 0.65;
    group.add(brace);
  } else {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, height, 6), poleMat);
    p.position.y = height / 2;
    p.castShadow = true;
    group.add(p);
    for (const y of [height - 0.35, height - 1.15]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.08), armMat);
      arm.position.y = y;
      group.add(arm);
      for (const ix of [-0.72, 0, 0.72]) {
        const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 6), insMat);
        ins.position.set(ix, y + 0.11, 0);
        group.add(ins);
      }
    }
  }
  return group;
}

export function createSaggingWire(pA, pB, sag = 0.65) {
  const mid = new THREE.Vector3(
    (pA.x + pB.x) * 0.5,
    (pA.y + pB.y) * 0.5 - sag,
    (pA.z + pB.z) * 0.5
  );
  const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
  const pts = curve.getPoints(10);
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const lineMat = mat('wireBlack', () => new THREE.LineBasicMaterial({ color: 0x1a1c1e }));
  return new THREE.Line(geo, lineMat);
}

export function createHighTensionPylon(height = 28) {
  const group = new THREE.Group();
  const steel = mat('pylonSteel', () => new THREE.MeshStandardMaterial({
    color: 0x565c62,
    roughness: 0.55,
    metalness: 0.65,
  }));

  const tiers = 5;
  const baseW = 4.6;
  const topW = 1.25;

  const legCorner = (t) => (baseW + (topW - baseW) * t) * 0.5;
  for (let t = 0; t < tiers; t++) {
    const t0 = t / tiers;
    const t1 = (t + 1) / tiers;
    const y0 = height * t0;
    const y1 = height * t1;
    const w0 = legCorner(t0);
    const w1 = legCorner(t1);
    const corners0 = [
      new THREE.Vector3(-w0, y0, -w0),
      new THREE.Vector3(w0, y0, -w0),
      new THREE.Vector3(w0, y0, w0),
      new THREE.Vector3(-w0, y0, w0),
    ];
    const corners1 = [
      new THREE.Vector3(-w1, y1, -w1),
      new THREE.Vector3(w1, y1, -w1),
      new THREE.Vector3(w1, y1, w1),
      new THREE.Vector3(-w1, y1, w1),
    ];

    for (let c = 0; c < 4; c++) {
      const next = (c + 1) % 4;
      addStrut(group, corners0[c], corners1[c], 0.14 - t * 0.014, steel);
      addStrut(group, corners1[c], corners1[next], 0.09, steel);
      addStrut(group, corners0[c], corners1[next], 0.06, steel);
      addStrut(group, corners0[next], corners1[c], 0.06, steel);
    }
  }

  // Three wide crossarms for high-tension lines
  for (const [armY, span] of [[height * 0.58, 7.6], [height * 0.78, 6.8], [height * 0.94, 5.2]]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(span, 0.25, 0.35), steel);
    arm.position.y = armY;
    group.add(arm);
    for (const sx of [-span * 0.48, span * 0.48]) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.0, 6), steel);
      ins.position.set(sx, armY - 0.55, 0);
      group.add(ins);
    }
  }
  return group;
}

function addStrut(group, a, b, radius, material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 4), material);
  cyl.position.copy(a).add(b).multiplyScalar(0.5);
  cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  group.add(cyl);
}

// ---------- Authentic Indian Street Vehicles ----------

export function createScooter(color = 0xf0f2f4) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2 });
  const darkMat = mat('vehDark', () => new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.7 }));
  const tireMat = mat('tire', () => new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.9 }));

  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.11, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const fw = new THREE.Mesh(wheelGeo, tireMat);
  fw.position.set(0, 0.24, 0.56);
  const rw = new THREE.Mesh(wheelGeo, tireMat);
  rw.position.set(0, 0.24, -0.52);
  g.add(fw, rw);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.85), darkMat);
  deck.position.set(0, 0.32, 0.04);
  const rear = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.74), bodyMat);
  rear.position.set(0, 0.56, -0.34);
  rear.castShadow = true;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.64), darkMat);
  seat.position.set(0, 0.78, -0.26);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.28), bodyMat);
  apron.position.set(0, 0.66, 0.42);
  apron.rotation.x = -0.18;
  apron.castShadow = true;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.1), darkMat);
  bar.position.set(0, 1.04, 0.34);
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.14, 0.12),
    mat('headlamp', () => new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xfff1c4, emissiveIntensity: 0.45, roughness: 0.15 }))
  );
  lamp.position.set(0, 1.04, 0.44);

  g.add(deck, rear, seat, apron, bar, lamp);
  return g;
}

export function createMotorcycle(tankColor = 0x1e2228) {
  const g = new THREE.Group();
  const tankMat = new THREE.MeshStandardMaterial({ color: tankColor, roughness: 0.3, metalness: 0.45 });
  const darkMat = mat('vehDark', () => new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.7 }));
  const tireMat = mat('tire', () => new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.9 }));
  const chromeMat = mat('chrome', () => new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 }));

  const wheelGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.1, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const fw = new THREE.Mesh(wheelGeo, tireMat);
  fw.position.set(0, 0.31, 0.66);
  const rw = new THREE.Mesh(wheelGeo, tireMat);
  rw.position.set(0, 0.31, -0.64);
  g.add(fw, rw);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 1.0), darkMat);
  frame.position.set(0, 0.46, 0.0);
  frame.castShadow = true;
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.56), tankMat);
  tank.position.set(0, 0.76, 0.18);
  tank.castShadow = true;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.7), darkMat);
  seat.position.set(0, 0.72, -0.35);
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.68, 6), chromeMat);
  fork.position.set(0, 0.64, 0.56);
  fork.rotation.x = -0.25;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.06), chromeMat);
  bar.position.set(0, 1.02, 0.45);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.85, 6), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.18, 0.26, -0.45);
  g.add(frame, tank, seat, fork, bar, exhaust);
  return g;
}

export function createCar(color = 0xf1f5f9, isSUV = false) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.24,
    metalness: 0.42,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.35,
  });
  const glassMat = mat('carGlass', () => new THREE.MeshPhysicalMaterial({
    color: 0x0e1a28,
    roughness: 0.06,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    envMapIntensity: 1.65,
  }));
  const tireMat = mat('tire', () => new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.92 }));
  const rimMat = mat('chrome', () => new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.95, clearcoat: 0.5, envMapIntensity: 1.4 }));
  const tailMat = mat('tail', () => new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xff1e1e, emissiveIntensity: 0.35, roughness: 0.25 }));
  const headMat = mat('headlamp', () => new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xfff1c4, emissiveIntensity: 0.45, roughness: 0.15 }));

  const w = isSUV ? 1.88 : 1.72;
  const l = isSUV ? 4.35 : 3.72;
  const bodyH = isSUV ? 0.82 : 0.62;
  const cabH = isSUV ? 0.72 : 0.58;
  const wheelR = isSUV ? 0.37 : 0.31;

  const lower = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, l), bodyMat);
  lower.position.y = wheelR + bodyH * 0.42;
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  const cabL = isSUV ? l * 0.64 : l * 0.56;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, cabH, cabL), bodyMat);
  cabin.position.set(0, wheelR + bodyH * 0.82 + cabH * 0.45, -l * 0.08);
  cabin.castShadow = true;
  g.add(cabin);

  // Tinted glass wrap band
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, cabH * 0.72, cabL * 0.92), glassMat);
  glass.position.set(0, cabin.position.y - 0.02, cabin.position.z);
  g.add(glass);

  // Lights
  for (const sx of [-w * 0.34, w * 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), headMat);
    hl.position.set(sx, lower.position.y + 0.08, l * 0.5 + 0.01);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.06), tailMat);
    tl.position.set(sx, lower.position.y + 0.1, -l * 0.5 - 0.01);
    g.add(hl, tl);
  }

  // Wheels
  const wg = new THREE.CylinderGeometry(wheelR, wheelR, 0.22, 12);
  wg.rotateZ(Math.PI / 2);
  const rg = new THREE.CylinderGeometry(wheelR * 0.56, wheelR * 0.56, 0.24, 8);
  rg.rotateZ(Math.PI / 2);
  for (const sx of [-w * 0.5 + 0.04, w * 0.5 - 0.04]) {
    for (const sz of [l * 0.3, -l * 0.3]) {
      const tire = new THREE.Mesh(wg, tireMat);
      tire.position.set(sx, wheelR, sz);
      const rim = new THREE.Mesh(rg, rimMat);
      rim.position.set(sx, wheelR, sz);
      g.add(tire, rim);
    }
  }
  return g;
}

export function createMiniTruck() {
  // Blue Tata Ace mini-truck parked outside Gajanan Rasoi
  const g = new THREE.Group();
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x1e5c9e, roughness: 0.42, metalness: 0.2 });
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.72 });
  const glassMat = mat('carGlass', () => new THREE.MeshStandardMaterial({ color: 0x1e2c3a, roughness: 0.12, metalness: 0.6 }));
  const tireMat = mat('tire', () => new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.9 }));

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.48, 1.25), blueMat);
  cab.position.set(0, 1.02, 1.15);
  cab.castShadow = true;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.55, 0.1), glassMat);
  windshield.position.set(0, 1.28, 1.75);
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 3.65), bedMat);
  chassis.position.set(0, 0.46, 0);
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.52, 2.35), bedMat);
  bedFloor.position.set(0, 0.8, -0.68);
  bedFloor.castShadow = true;
  g.add(cab, windshield, chassis, bedFloor);

  const wg = new THREE.CylinderGeometry(0.29, 0.29, 0.2, 10);
  wg.rotateZ(Math.PI / 2);
  for (const sx of [-0.74, 0.74]) {
    for (const sz of [1.1, -0.95]) {
      const wheel = new THREE.Mesh(wg, tireMat);
      wheel.position.set(sx, 0.29, sz);
      g.add(wheel);
    }
  }
  return g;
}

export function createAutoRickshaw() {
  // Classic Bhopal green-and-yellow auto-rickshaw for ambient highway traffic
  const g = new THREE.Group();
  const greenMat = mat('autoGreen', () => new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 }));
  const yellowMat = mat('autoYellow', () => new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }));
  const darkMat = mat('vehDark', () => new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.7 }));

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.65, 2.35), greenMat);
  body.position.set(0, 0.58, 0);
  body.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 1.9), yellowMat);
  roof.position.set(0, 1.62, -0.15);
  const frontCol = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.72, 0.22), yellowMat);
  frontCol.position.set(0, 1.24, 0.74);
  const headMat = mat('headlamp', () => new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xfff1c4, emissiveIntensity: 0.45, roughness: 0.15 }));
  const tailMat = mat('tail', () => new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xff1e1e, emissiveIntensity: 0.35, roughness: 0.25 }));
  const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), headMat);
  hl.position.set(0, 0.78, 1.18);
  g.add(hl);
  for (const sx of [-0.46, 0.46]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.06), tailMat);
    tl.position.set(sx, 0.62, -1.18);
    g.add(tl);
  }
  for (const sx of [-0.58, 0.58]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.74, 6), darkMat);
    p.position.set(sx, 1.24, -0.98);
    g.add(p);
  }
  const wg = new THREE.CylinderGeometry(0.22, 0.22, 0.14, 8);
  wg.rotateZ(Math.PI / 2);
  const fw = new THREE.Mesh(wg, darkMat);
  fw.position.set(0, 0.22, 0.96);
  const rl = new THREE.Mesh(wg, darkMat);
  rl.position.set(-0.62, 0.22, -0.78);
  const rr = new THREE.Mesh(wg, darkMat);
  rr.position.set(0.62, 0.22, -0.78);
  g.add(body, roof, frontCol, fw, rl, rr);
  return g;
}

// ---------- Street Furniture & Small Landmarks ----------

export function createJerseyBarrier(painted = true) {
  const g = new THREE.Group();
  const baseMat = painted
    ? mat('jbYellow', () => new THREE.MeshStandardMaterial({ color: 0xdfb128, roughness: 0.85 }))
    : mat('jbConcrete', () => new THREE.MeshStandardMaterial({ color: 0x9b9990, roughness: 0.92 }));
  const stripeMat = mat('jbBlack', () => new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.9 }));

  const block = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.88, 0.52), baseMat);
  block.position.y = 0.44;
  block.castShadow = true;
  block.receiveShadow = true;
  g.add(block);

  if (painted) {
    for (const sx of [-0.65, 0.15]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.54), stripeMat);
      s.position.set(sx, 0.44, 0);
      g.add(s);
    }
  }
  // Lifting loop detail on top
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 4, 8, Math.PI), stripeMat);
  loop.position.set(0, 0.88, 0);
  g.add(loop);
  return g;
}

export function createDualStreetlight(height = 9.2) {
  const g = new THREE.Group();
  const metal = mat('galv', () => new THREE.MeshStandardMaterial({ color: 0x8e969e, roughness: 0.35, metalness: 0.72, envMapIntensity: 1.25 }));
  const bulb = mat('lampHead', () => new THREE.MeshStandardMaterial({ color: 0xfff5d6, emissive: 0xffb347, emissiveIntensity: 0.6 }));

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, height, 8), metal);
  pole.position.y = height / 2;
  pole.castShadow = true;
  g.add(pole);

  for (const dir of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.9), metal);
    arm.position.set(0, height - 0.1, dir * 0.95);
    arm.rotation.x = dir * -0.18;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.62), bulb);
    head.position.set(0, height + 0.04, dir * 1.8);
    g.add(arm, head);
  }
  return g;
}

export function createRoadStreetLamp(height = 6.8) {
  const g = new THREE.Group();
  const metal = mat('galv', () => new THREE.MeshStandardMaterial({ color: 0x8e969e, roughness: 0.35, metalness: 0.72, envMapIntensity: 1.25 }));
  const bulb = mat('lampHead', () => new THREE.MeshStandardMaterial({ color: 0xfff5d6, emissive: 0xffb347, emissiveIntensity: 0.6 }));

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.45, 8), metal);
  base.position.y = 0.22;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.11, height, 8), metal);
  pole.position.y = height * 0.5;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1.65), metal);
  arm.position.set(0, height + 0.12, 0.8);
  arm.rotation.x = -0.14;
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.56), metal);
  housing.position.set(0, height + 0.24, 1.56);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.48), bulb);
  head.position.set(0, height + 0.18, 1.56);
  g.add(base, pole, arm, housing, head);
  return { group: g, bulbLocalPos: new THREE.Vector3(0, height + 0.1, 1.56) };
}

export function createWaterTank(color = 0xf4f6f8) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.45 });
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.25, 10), m);
  cyl.position.y = 0.625;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.12, 10), m);
  lid.position.y = 1.28;
  g.add(cyl, lid);
  return g;
}

export function createSignPost(signTex, signTex2 = null) {
  const g = new THREE.Group();
  const poleMat = mat('bwPole', () => new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.7 }));
  const blackMat = mat('vehDark', () => new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.7 }));

  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.52, 8), i % 2 === 0 ? blackMat : poleMat);
    seg.position.y = 0.26 + i * 0.52;
    g.add(seg);
  }
  const disc1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.05, 18),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 })
  );
  disc1.rotation.x = Math.PI / 2;
  disc1.position.y = 3.05;
  g.add(disc1);
  if (signTex2) {
    const disc2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.05, 18),
      new THREE.MeshStandardMaterial({ map: signTex2, roughness: 0.5 })
    );
    disc2.rotation.x = Math.PI / 2;
    disc2.position.y = 2.15;
    g.add(disc2);
  }
  return g;
}

export function createRoadsideStall(tarpColor = 0x1d4ed8) {
  const g = new THREE.Group();
  const wood = mat('bamboo', () => new THREE.MeshStandardMaterial({ color: 0x8a6d43, roughness: 0.9 }));
  const tarp = new THREE.MeshStandardMaterial({ color: tarpColor, roughness: 0.78, side: THREE.DoubleSide });
  const counter = mat('stallWood', () => new THREE.MeshStandardMaterial({ color: 0x6c4f31, roughness: 0.88 }));

  for (const sx of [-1.4, 1.4]) {
    for (const sz of [-0.95, 0.95]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.25, 5), wood);
      p.position.set(sx, 1.12, sz);
      g.add(p);
    }
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.06, 2.4), tarp);
  roof.position.set(0, 2.28, 0);
  roof.rotation.x = 0.14;
  roof.castShadow = true;
  const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.86, 0.9), counter);
  tbl.position.set(0, 0.43, 0.1);
  tbl.castShadow = true;
  g.add(roof, tbl);
  return g;
}

export function createPlasticChair(color = 0xdc2626) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.45 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), m);
  seat.position.y = 0.44;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.05), m);
  back.position.set(0, 0.65, -0.2);
  g.add(seat, back);
  for (const sx of [-0.19, 0.19]) {
    for (const sz of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.04), m);
      leg.position.set(sx, 0.22, sz);
      g.add(leg);
    }
  }
  return g;
}
