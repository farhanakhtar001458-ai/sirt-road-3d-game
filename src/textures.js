import * as THREE from 'three';

// Deterministic PRNG so textures always look crisp and authentic
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finalizeTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function makeSignTexture(width, height, drawFn, repeat = false) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

// ---------- Surface & Architectural Materials ----------

export function createConcreteRoadTexture() {
  const rng = makeRng(101);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Warm light-grey Bhopal concrete road matching July 2026 Street View
  ctx.fillStyle = '#aba599';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle aggregate & patchy dust noise
  for (let i = 0; i < 18000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const v = 148 + Math.floor((rng() - 0.5) * 44);
    const warm = Math.floor(rng() * 8);
    ctx.fillStyle = `rgba(${v + warm}, ${v + warm - 4}, ${v - 12}, 0.25)`;
    ctx.fillRect(x, y, 2 + rng() * 2, 2 + rng() * 2);
  }

  // Dusty ochre shoulders creeping slightly inward from left and right
  const leftGrad = ctx.createLinearGradient(0, 0, 96, 0);
  leftGrad.addColorStop(0, 'rgba(136, 110, 82, 0.72)');
  leftGrad.addColorStop(0.55, 'rgba(148, 128, 102, 0.25)');
  leftGrad.addColorStop(1, 'rgba(148, 128, 102, 0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, 96, 512);

  const rightGrad = ctx.createLinearGradient(512, 0, 416, 0);
  rightGrad.addColorStop(0, 'rgba(136, 110, 82, 0.72)');
  rightGrad.addColorStop(0.55, 'rgba(148, 128, 102, 0.25)');
  rightGrad.addColorStop(1, 'rgba(148, 128, 102, 0)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(416, 0, 96, 512);

  // Subtle tire wear paths
  ctx.fillStyle = 'rgba(85, 82, 76, 0.14)';
  ctx.fillRect(110, 0, 62, 512);
  ctx.fillRect(195, 0, 62, 512);
  ctx.fillRect(280, 0, 62, 512);
  ctx.fillRect(355, 0, 56, 512);

  // Longitudinal center slab joint (no painted stripe!)
  ctx.strokeStyle = 'rgba(72, 68, 62, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();

  // Transverse expansion joints
  for (const y of [128, 384]) {
    ctx.strokeStyle = 'rgba(70, 65, 58, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(215, 208, 196, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y + 3);
    ctx.lineTo(512, y + 3);
    ctx.stroke();
  }

  return finalizeTex(c, 1, 1);
}

export function createAsphaltTexture() {
  const rng = makeRng(202);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#474a4f';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 20000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const v = 54 + Math.floor(rng() * 44);
    ctx.fillStyle = `rgba(${v},${v},${v + 2},0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle dashed lane divider + white edge lines
  ctx.fillStyle = 'rgba(235, 232, 224, 0.85)';
  ctx.fillRect(10, 0, 9, 512);
  ctx.fillRect(493, 0, 9, 512);
  ctx.fillStyle = 'rgba(232, 228, 215, 0.72)';
  for (let y = 20; y < 512; y += 128) {
    ctx.fillRect(252, y, 8, 66);
  }

  return finalizeTex(c, 1, 1);
}

export function createRedPaverTexture() {
  const rng = makeRng(303);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#6c5a50';
  ctx.fillRect(0, 0, 256, 256);

  const bw = 32;
  const bh = 16;
  for (let row = 0; row < 16; row++) {
    const offset = row % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col < 9; col++) {
      const shade = Math.floor((rng() - 0.5) * 28);
      const isGrey = rng() < 0.14;
      ctx.fillStyle = isGrey
        ? `rgb(${128 + shade}, ${122 + shade}, ${116 + shade})`
        : `rgb(${156 + shade}, ${76 + Math.floor(shade * 0.5)}, ${66 + Math.floor(shade * 0.4)})`;
      ctx.fillRect(col * bw + offset + 2, row * bh + 2, bw - 4, bh - 4);
    }
  }
  return finalizeTex(c, 1, 1);
}

export function createGroundTexture() {
  const rng = makeRng(404);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Bhopal earthy olive-green & dry ochre soil blend
  ctx.fillStyle = '#6d7747';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 420; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 10 + rng() * 38;
    const pick = rng();
    ctx.fillStyle =
      pick < 0.4
        ? 'rgba(84, 108, 52, 0.22)'
        : pick < 0.72
          ? 'rgba(136, 118, 76, 0.20)'
          : 'rgba(104, 128, 60, 0.20)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 12000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.fillStyle = rng() < 0.5 ? 'rgba(62,78,38,0.22)' : 'rgba(148,136,92,0.18)';
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeTex(c, 50, 50);
}

export function createDirtVergeTexture() {
  const rng = makeRng(409);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9a7e5c';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const p = rng();
    ctx.fillStyle =
      p < 0.35
        ? 'rgba(122, 95, 65, 0.45)'
        : p < 0.75
          ? 'rgba(168, 144, 110, 0.38)'
          : 'rgba(86, 106, 52, 0.32)';
    ctx.fillRect(x, y, 2 + rng() * 3, 2 + rng() * 2);
  }
  return finalizeTex(c, 1, 1);
}

export function createWhitewashedWallTexture(seed = 505, baseColor = '#dfd8c8', stainStrength = 0.5) {
  const rng = makeRng(seed);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle plaster variation
  for (let i = 0; i < 320; i++) {
    const x = rng() * 512;
    const y = rng() * 256;
    const w = 16 + rng() * 48;
    const h = 10 + rng() * 36;
    ctx.fillStyle = rng() < 0.5 ? 'rgba(145, 134, 114, 0.10)' : 'rgba(255, 252, 244, 0.10)';
    ctx.fillRect(x, y, w, h);
  }

  // Monsoon dampness/moss near bottom and top coping
  const botGrad = ctx.createLinearGradient(0, 150, 0, 256);
  botGrad.addColorStop(0, 'rgba(62, 60, 48, 0)');
  botGrad.addColorStop(0.65, `rgba(74, 72, 54, ${0.26 * stainStrength})`);
  botGrad.addColorStop(1, `rgba(52, 50, 38, ${0.65 * stainStrength})`);
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 150, 512, 106);

  const topGrad = ctx.createLinearGradient(0, 0, 0, 44);
  topGrad.addColorStop(0, `rgba(76, 72, 58, ${0.42 * stainStrength})`);
  topGrad.addColorStop(1, 'rgba(76, 72, 58, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 512, 44);

  // Vertical rain streaks
  for (let i = 0; i < 36; i++) {
    const x = rng() * 512;
    const h = 40 + rng() * 140;
    ctx.fillStyle = `rgba(68, 66, 52, ${(0.06 + rng() * 0.08) * stainStrength})`;
    ctx.fillRect(x, 0, 3 + rng() * 5, h);
  }

  return finalizeTex(c, 1, 1);
}

export function createCorrugatedMetalTexture(rusted = true) {
  const rng = makeRng(rusted ? 606 : 607);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  for (let x = 0; x < 256; x++) {
    const wave = Math.sin((x / 16) * Math.PI * 2) * 0.5 + 0.5;
    if (rusted) {
      const r = Math.floor(110 + wave * 42);
      const g = Math.floor(54 + wave * 24);
      const b = Math.floor(38 + wave * 18);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
    } else {
      const v = Math.floor(138 + wave * 52);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    }
    ctx.fillRect(x, 0, 1, 256);
  }

  // Rust blotches & streaks
  for (let i = 0; i < (rusted ? 240 : 40); i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    ctx.fillStyle = rusted
      ? rng() < 0.5
        ? 'rgba(148, 68, 36, 0.25)'
        : 'rgba(66, 36, 26, 0.22)'
      : 'rgba(122, 68, 42, 0.16)';
    ctx.fillRect(x, y, 4 + rng() * 14, 8 + rng() * 44);
  }

  // Panel overlap line
  ctx.fillStyle = 'rgba(28, 20, 18, 0.45)';
  ctx.fillRect(126, 0, 3, 256);

  return finalizeTex(c, 1, 1);
}

export function createWireMeshTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(34, 38, 40, 0.92)';
  ctx.lineWidth = 3;
  for (let i = -128; i <= 256; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  return finalizeTex(c, 1, 1);
}

export function createFacadeTexture({
  wall = '#e5dcc9',
  trim = '#5e6b73',
  windowColor = '#28455c',
  floors = 3,
  cols = 4,
  balcony = false,
  ac = false,
  seed = 701,
}) {
  const rng = makeRng(seed);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle grime
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(rng() * 512, rng() * 512, 14 + rng() * 40, 10 + rng() * 24);
  }

  const floorH = 512 / floors;
  const cellW = 512 / cols;

  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;
    // Floor band ledge
    ctx.fillStyle = trim;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, fy + floorH - 12, 512, 12);
    ctx.globalAlpha = 1;

    for (let col = 0; col < cols; col++) {
      const wx = col * cellW + cellW * 0.2;
      const wy = fy + floorH * 0.24;
      const ww = cellW * 0.6;
      const wh = floorH * 0.46;

      // Sunshade / chhajja above window
      ctx.fillStyle = trim;
      ctx.fillRect(wx - 8, wy - 9, ww + 16, 10);

      // Window glass
      ctx.fillStyle = windowColor;
      ctx.fillRect(wx, wy, ww, wh);
      // Reflection streak
      ctx.fillStyle = 'rgba(210, 232, 248, 0.22)';
      ctx.fillRect(wx + 4, wy + 4, ww * 0.35, wh - 8);
      // Frame bars
      ctx.strokeStyle = '#d4d8dc';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy, ww, wh);
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.stroke();

      // Optional recessed balcony railing
      if (balcony && f < floors - 1 && col % 2 === 0) {
        ctx.fillStyle = 'rgba(30, 34, 38, 0.42)';
        ctx.fillRect(wx - 6, wy + wh * 0.55, ww + 12, wh * 0.65);
        ctx.strokeStyle = '#25292e';
        ctx.lineWidth = 3;
        ctx.strokeRect(wx - 6, wy + wh * 0.55, ww + 12, wh * 0.65);
        for (let r = 8; r < ww + 10; r += 12) {
          ctx.beginPath();
          ctx.moveTo(wx - 6 + r, wy + wh * 0.55);
          ctx.lineTo(wx - 6 + r, wy + wh * 1.2);
          ctx.stroke();
        }
      }

      // Optional AC outdoor unit
      if (ac && rng() < 0.45) {
        const ax = wx + ww + 4;
        const ay = wy + wh - 20;
        if (ax + 24 < (col + 1) * cellW) {
          ctx.fillStyle = '#e6e8ea';
          ctx.fillRect(ax, ay, 22, 16);
          ctx.fillStyle = '#333';
          ctx.beginPath();
          ctx.arc(ax + 9, ay + 8, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  return finalizeTex(c, 1, 1);
}

// Paired PBR maps (roughnessMap + bumpMap, linear NoColorSpace) so roads, pavers, walls & fences scatter light authentically
export function createSurfacePBRMaps(type = 'concrete', seed = 901) {
  const rng = makeRng(seed);
  const rc = document.createElement('canvas');
  rc.width = 256;
  rc.height = 256;
  const rctx = rc.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = 256;
  bc.height = 256;
  const bctx = bc.getContext('2d');

  if (type === 'concrete') {
    rctx.fillStyle = '#c8c8c8'; // matte dry slab base
    rctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 256, 256);

    // Subtle aggregate grit bump
    for (let i = 0; i < 2400; i++) {
      const v = 100 + Math.floor(rng() * 55);
      bctx.fillStyle = `rgb(${v},${v},${v})`;
      bctx.fillRect(rng() * 256, rng() * 256, 2, 2);
    }
    // Worn tire tracks & damp darker puddles (lower roughness = shinier reflection!)
    for (const tx of [68, 188]) {
      rctx.fillStyle = 'rgba(72,72,72,0.55)';
      rctx.fillRect(tx - 24, 0, 48, 256);
    }
    for (let i = 0; i < 18; i++) {
      const gx = rng() * 256;
      const gy = rng() * 256;
      const gr = 18 + rng() * 44;
      const g = rctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
      const roughVal = Math.floor(28 + rng() * 55); // glossy damp patch!
      g.addColorStop(0, `rgba(${roughVal},${roughVal},${roughVal},0.85)`);
      g.addColorStop(1, 'rgba(200,200,200,0)');
      rctx.fillStyle = g;
      rctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    }
    // Slab joint seams
    bctx.fillStyle = '#242424';
    bctx.fillRect(0, 126, 256, 4);
    bctx.fillRect(126, 0, 4, 256);
    rctx.fillStyle = '#505050';
    rctx.fillRect(0, 126, 256, 4);
    rctx.fillRect(126, 0, 4, 256);
  } else if (type === 'asphalt') {
    rctx.fillStyle = '#a6a6a6';
    rctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#707070';
    bctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const v = 50 + Math.floor(rng() * 140);
      bctx.fillStyle = `rgb(${v},${v},${v})`;
      bctx.fillRect(rng() * 256, rng() * 256, 2, 2);
      const rv = 115 + Math.floor(rng() * 110);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(rng() * 256, rng() * 256, 3, 3);
    }
    // Polished wheel ruts catch dazzling streetlamp & headlight specular streaks at night!
    for (const tx of [60, 196]) {
      const g = rctx.createLinearGradient(tx - 32, 0, tx + 32, 0);
      g.addColorStop(0, 'rgba(140,140,140,0)');
      g.addColorStop(0.5, 'rgba(34,34,34,0.85)');
      g.addColorStop(1, 'rgba(140,140,140,0)');
      rctx.fillStyle = g;
      rctx.fillRect(tx - 32, 0, 64, 256);
    }
  } else if (type === 'paver') {
    rctx.fillStyle = '#9c9c9c';
    rctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#a8a8a8';
    bctx.fillRect(0, 0, 256, 256);
    bctx.strokeStyle = '#303030';
    bctx.lineWidth = 3;
    rctx.strokeStyle = '#383838';
    rctx.lineWidth = 3;
    for (let y = 0; y < 256; y += 32) {
      const off = (y / 32) % 2 === 0 ? 0 : 16;
      for (let x = -16; x < 256; x += 32) {
        bctx.strokeRect(x + off, y, 32, 32);
        rctx.strokeRect(x + off, y, 32, 32);
      }
    }
  } else {
    // Stucco / weathered plaster wall
    rctx.fillStyle = '#dedede';
    rctx.fillRect(0, 0, 256, 256);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i++) {
      const v = 96 + Math.floor(rng() * 68);
      bctx.fillStyle = `rgb(${v},${v},${v})`;
      bctx.fillRect(rng() * 256, rng() * 256, 4 + rng() * 8, 4 + rng() * 8);
    }
    // Rain drip streaks slightly smoother (damp sheen under streetlamps)
    for (let i = 0; i < 16; i++) {
      const sx = rng() * 256;
      rctx.fillStyle = 'rgba(130,130,130,0.45)';
      rctx.fillRect(sx, 0, 4 + rng() * 10, 60 + rng() * 190);
    }
  }

  return {
    roughnessMap: finalizeTex(rc, 1, 1, false),
    bumpMap: finalizeTex(bc, 1, 1, false),
  };
}

// Paired albedo + night emissiveMap (randomly lit warm/cool rooms!) + glass roughnessMap
export function createFacadePBR({
  wall = '#e5dcc9',
  trim = '#5e6b73',
  windowColor = '#28455c',
  floors = 3,
  cols = 4,
  balcony = false,
  ac = false,
  seed = 701,
}) {
  const rng = makeRng(seed);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const ec = document.createElement('canvas');
  ec.width = 512;
  ec.height = 512;
  const ectx = ec.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 512, 512);

  const rc = document.createElement('canvas');
  rc.width = 512;
  rc.height = 512;
  const rctx = rc.getContext('2d');
  rctx.fillStyle = '#e0e0e0'; // matte plaster wall
  rctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(rng() * 512, rng() * 512, 14 + rng() * 40, 10 + rng() * 24);
  }

  const floorH = 512 / floors;
  const cellW = 512 / cols;
  const litPalettes = ['#ffd58a', '#ffbe6e', '#ffe4b5', '#c7e9ff', '#ffd099'];

  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;
    ctx.fillStyle = trim;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, fy + floorH - 12, 512, 12);
    ctx.globalAlpha = 1;

    for (let col = 0; col < cols; col++) {
      const wx = col * cellW + cellW * 0.2;
      const wy = fy + floorH * 0.24;
      const ww = cellW * 0.6;
      const wh = floorH * 0.46;

      ctx.fillStyle = trim;
      ctx.fillRect(wx - 8, wy - 9, ww + 16, 10);

      ctx.fillStyle = windowColor;
      ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = 'rgba(210, 232, 248, 0.22)';
      ctx.fillRect(wx + 4, wy + 4, ww * 0.35, wh - 8);
      ctx.strokeStyle = '#d4d8dc';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy, ww, wh);
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.stroke();

      // Glossy glass in roughnessMap (dark = low roughness = crisp sky/lamp reflection!)
      rctx.fillStyle = '#222222';
      rctx.fillRect(wx, wy, ww, wh);

      // ~52% of rooms lit at night with warm tungsten / occasional cool LED tube-light!
      if (rng() < 0.54) {
        const lc = litPalettes[Math.floor(rng() * litPalettes.length)];
        const grd = ectx.createLinearGradient(wx, wy, wx, wy + wh);
        grd.addColorStop(0, lc);
        grd.addColorStop(1, rng() < 0.5 ? '#c47b35' : '#9eb8cf');
        ectx.fillStyle = grd;
        ectx.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);
        // Dark window mullion silhouette over lit glass
        ectx.fillStyle = '#000000';
        ectx.fillRect(wx + ww / 2 - 2, wy, 4, wh);
      }

      if (balcony && f < floors - 1 && col % 2 === 0) {
        ctx.fillStyle = 'rgba(30, 34, 38, 0.42)';
        ctx.fillRect(wx - 6, wy + wh * 0.55, ww + 12, wh * 0.65);
        ctx.strokeStyle = '#25292e';
        ctx.lineWidth = 3;
        ctx.strokeRect(wx - 6, wy + wh * 0.55, ww + 12, wh * 0.65);
        for (let r = 8; r < ww + 10; r += 12) {
          ctx.beginPath();
          ctx.moveTo(wx - 6 + r, wy + wh * 0.55);
          ctx.lineTo(wx - 6 + r, wy + wh * 1.2);
          ctx.stroke();
        }
      }

      if (ac && rng() < 0.45) {
        const ax = wx + ww + 4;
        const ay = wy + wh - 20;
        if (ax + 24 < (col + 1) * cellW) {
          ctx.fillStyle = '#e6e8ea';
          ctx.fillRect(ax, ay, 22, 16);
          ctx.fillStyle = '#333';
          ctx.beginPath();
          ctx.arc(ax + 9, ay + 8, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  return {
    map: finalizeTex(c, 1, 1, true),
    emissiveMap: finalizeTex(ec, 1, 1, true),
    roughnessMap: finalizeTex(rc, 1, 1, false),
  };
}


export function createShutterTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#737b80';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 12) {
    ctx.fillStyle = '#565d62';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = '#8b9398';
    ctx.fillRect(0, y + 3, 256, 2);
  }
  ctx.strokeStyle = '#3e4347';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 248);
  return finalizeTex(c, 1, 1);
}

export function createGateTexture(color = '#2466a8', slats = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  if (slats) {
    for (let y = 0; y < 256; y += 16) {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(0, y, 256, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, y + 5, 256, 2);
    }
  } else {
    for (let x = 0; x < 256; x += 14) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x, 0, 4, 256);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 4, 0, 3, 256);
    }
  }
  // Center double-gate seam & cross frame
  ctx.fillStyle = 'rgba(12,18,24,0.65)';
  ctx.fillRect(125, 0, 6, 256);
  ctx.strokeStyle = 'rgba(15,20,25,0.45)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);
  return finalizeTex(c, 1, 1);
}

// ---------- Specific Real-World Signboards from July 2026 Street View ----------

const FONT_UI = '"Noto Sans Devanagari", "Noto Sans", system-ui, -apple-system, sans-serif';

export function buildAllSigns() {
  return {
    sirtArchBeam: makeSignTexture(1024, 160, (ctx, w, h) => {
      ctx.fillStyle = '#e8e3d8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#c4bdb0';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.fillStyle = '#b91c1c';
      ctx.font = `900 76px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SAGE GROUP (SIRT)', w / 2, h / 2 + 4);
    }),

    sirtPillarLeft: makeSignTexture(256, 768, (ctx, w, h) => {
      ctx.fillStyle = '#f4f2ec';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(0, 0, w, 28);
      ctx.fillRect(0, h - 28, w, 28);
      ctx.fillStyle = '#dc2626';
      ctx.font = `900 76px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('SIRT', w / 2, 130);
      ctx.fillStyle = '#1e293b';
      ctx.font = `700 14px ${FONT_UI}`;
      ctx.fillText('Engineering • Management', w / 2, 178);
      ctx.fillText('• Pharmacy • MBA', w / 2, 202);
      ctx.fillStyle = '#b91c1c';
      ctx.font = `800 24px ${FONT_UI}`;
      ctx.fillText('Welcomes You', w / 2, 286);
      ctx.fillStyle = '#1d4ed8';
      ctx.font = `700 17px ${FONT_UI}`;
      ctx.fillText('Engineering Institute', w / 2, 356);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(22, 430, w - 44, 150);
      ctx.fillStyle = '#7f1d1d';
      ctx.font = `900 26px ${FONT_UI}`;
      ctx.fillText('AWARDED', w / 2, 475);
      ctx.font = `900 40px ${FONT_UI}`;
      ctx.fillText('NAAC', w / 2, 524);
      ctx.font = `800 22px ${FONT_UI}`;
      ctx.fillText('A GRADE', w / 2, 560);
      // Slight weathering
      ctx.fillStyle = 'rgba(130, 118, 96, 0.22)';
      ctx.fillRect(0, 620, w, 120);
    }),

    sirtPillarRight: makeSignTexture(256, 768, (ctx, w, h) => {
      ctx.fillStyle = '#f1ede4';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(0, 0, w, 28);
      ctx.fillRect(0, h - 28, w, 28);
      ctx.fillStyle = '#dc2626';
      ctx.font = `900 72px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('SIRT', w / 2, 130);
      ctx.fillStyle = '#1e3a8a';
      ctx.font = `900 40px ${FONT_UI}`;
      ctx.fillText('Sagar', w / 2, 230);
      ctx.fillStyle = '#334155';
      ctx.font = `700 15px ${FONT_UI}`;
      ctx.fillText('Group of Institutions', w / 2, 266);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(24, 340, w - 48, 120);
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 22px ${FONT_UI}`;
      ctx.fillText('SIRT • SIRTE', w / 2, 390);
      ctx.font = `600 13px ${FONT_UI}`;
      ctx.fillText('Ayodhya Bypass, Bhopal', w / 2, 426);
    }),

    yuvrajDhaba: makeSignTexture(512, 160, (ctx, w, h) => {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#fbbf24';
      ctx.font = `900 56px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('युवराज ढाबा', w / 2, 68);
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 26px ${FONT_UI}`;
      ctx.fillText('YUVRAJ DHABA', w / 2, 122);
    }),

    kwalityWalls: makeSignTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w / 2, 92, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.font = `900 32px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('KW', w / 2, 102);
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 32px ${FONT_UI}`;
      ctx.fillText("KWALITY WALL'S", w / 2, 195);
      ctx.font = `600 20px ${FONT_UI}`;
      ctx.fillText('ICE CREAM', w / 2, 228);
    }),

    arogyaClinic: makeSignTexture(512, 128, (ctx, w, h) => {
      ctx.fillStyle = '#f0fdf4';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(28, 36, 18, 56);
      ctx.fillRect(10, 54, 54, 18);
      ctx.fillStyle = '#14532d';
      ctx.font = `900 46px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('आरोग्य क्लिनिक', w / 2 + 24, 66);
      ctx.font = `700 22px ${FONT_UI}`;
      ctx.fillText('AROGYA CLINIC', w / 2 + 24, 102);
    }),

    shubhamBanner: makeSignTexture(1024, 180, (ctx, w, h) => {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(0, 0, w, 18);
      ctx.fillRect(0, h - 18, w, 18);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 58px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('SHUBHAM MARRIAGE GARDEN', w / 2, 82);
      ctx.fillStyle = '#fef08a';
      ctx.font = `800 32px ${FONT_UI}`;
      ctx.fillText('शुभम मैरिज गार्डन  •  9827014357, 8085082350', w / 2, 138);
    }),

    virashaSign: makeSignTexture(512, 140, (ctx, w, h) => {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#fde047';
      ctx.font = `900 34px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('VIRASHA PROVISIONS', w / 2, 62);
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 22px ${FONT_UI}`;
      ctx.fillText('विराशा प्रोविजन्स • TOP N TOWN', w / 2, 108);
    }),

    gajananRasoi: makeSignTexture(512, 140, (ctx, w, h) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#f8fafc';
      ctx.font = `900 44px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('GAJANAN RASOI', w / 2, 66);
      ctx.fillStyle = '#fbbf24';
      ctx.font = `700 22px ${FONT_UI}`;
      ctx.fillText('गजानन रसोई • PURE VEG MEALS', w / 2, 108);
    }),

    smgWallPaint: makeSignTexture(512, 200, (ctx, w, h) => {
      ctx.fillStyle = '#e3dccd';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b91c1c';
      ctx.font = `900 36px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('SHUBHAM MARRIAGE', w / 2, 68);
      ctx.fillText('GARDEN', w / 2, 114);
      ctx.fillStyle = '#7f1d1d';
      ctx.font = `900 50px ${FONT_UI}`;
      ctx.fillText('SMG', w / 2, 170);
    }),

    snjWallAd: makeSignTexture(512, 200, (ctx, w, h) => {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#111827';
      ctx.fillRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#facc15';
      ctx.font = `900 52px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('SNJ', w / 2, 76);
      ctx.fillStyle = '#fef08a';
      ctx.font = `800 34px ${FONT_UI}`;
      ctx.fillText('श्री नर्मदा ज्वैलर्स', w / 2, 134);
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 18px ${FONT_UI}`;
      ctx.fillText('HALLMARKED GOLD & SILVER', w / 2, 170);
    }),

    marvelHospitalAd: makeSignTexture(512, 200, (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 0, w, 78);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 38px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('मॉर्वल हॉस्पिटल', w / 2, 50);
      ctx.fillStyle = '#b91c1c';
      ctx.font = `800 30px ${FONT_UI}`;
      ctx.fillText('आयुष्मान कार्ड योजना', w / 2, 128);
      ctx.fillStyle = '#1e293b';
      ctx.font = `700 20px ${FONT_UI}`;
      ctx.fillText('24x7 EMERGENCY • BHOPAL', w / 2, 170);
    }),

    sageSchoolBillboard: makeSignTexture(768, 384, (ctx, w, h) => {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 0, w, 26);
      ctx.fillRect(0, h - 26, w, 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 38px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('SAGE INTERNATIONAL SCHOOL', w / 2, 92);
      ctx.fillStyle = '#fde047';
      ctx.font = `800 34px ${FONT_UI}`;
      ctx.fillText('ADMISSIONS OPEN 2026-27', w / 2, 162);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = `700 28px ${FONT_UI}`;
      ctx.fillText('Nursery to XII  •  CBSE', w / 2, 222);
      ctx.fillStyle = '#fca5a5';
      ctx.font = `800 22px ${FONT_UI}`;
      ctx.fillText('FOSTERING FUTURE READY SKILLS', w / 2, 272);
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 22px ${FONT_UI}`;
      ctx.fillText('+91 7694013272  •  +91 6232881872', w / 2, 326);
    }),

    firstChoiceAd: makeSignTexture(512, 180, (ctx, w, h) => {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = '#111827';
      ctx.font = `900 40px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('First Choice', w / 2, 62);
      ctx.fillStyle = '#b91c1c';
      ctx.font = `900 34px ${FONT_UI}`;
      ctx.fillText('A.K.S. CAR SERVICE', w / 2, 114);
      ctx.fillStyle = '#111827';
      ctx.font = `700 20px ${FONT_UI}`;
      ctx.fillText('DENTING • PAINTING • AC', w / 2, 152);
    }),

    licAndMppscAd: makeSignTexture(512, 180, (ctx, w, h) => {
      ctx.fillStyle = '#e4ddcf';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(18, 22, 210, 136);
      ctx.fillStyle = '#fde047';
      ctx.font = `900 50px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('LIC', 123, 92);
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 20px ${FONT_UI}`;
      ctx.fillText('जीवन के साथ भी', 123, 132);
      ctx.fillStyle = '#b91c1c';
      ctx.font = `900 48px ${FONT_UI}`;
      ctx.fillText('MPPSC', 370, 96);
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 22px ${FONT_UI}`;
      ctx.fillText('NEW BATCH', 370, 136);
    }),

    podarAd: makeSignTexture(512, 220, (ctx, w, h) => {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(14, 14, w - 28, h - 28);
      ctx.fillStyle = '#0369a1';
      ctx.font = `900 32px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('PODAR WORLD SCHOOL', w / 2, 82);
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 26px ${FONT_UI}`;
      ctx.fillText('Badwai • Bhopal', w / 2, 128);
      ctx.fillStyle = '#dc2626';
      ctx.font = `800 28px ${FONT_UI}`;
      ctx.fillText('7069331099', w / 2, 174);
    }),

    shriBalajiGate: makeSignTexture(512, 96, (ctx, w, h) => {
      ctx.fillStyle = '#291b14';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#fbbf24';
      ctx.font = `900 44px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('॥ श्री बालाजी निवास ॥', w / 2, h / 2 + 2);
    }),

    thinkGasStone: makeSignTexture(128, 200, (ctx, w, h) => {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1e293b';
      ctx.font = `900 28px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('THINK', w / 2, 68);
      ctx.fillText('GAS', w / 2, 104);
      ctx.fillStyle = '#dc2626';
      ctx.font = `800 20px ${FONT_UI}`;
      ctx.fillText('PIPELINE', w / 2, 152);
    }),

    omSign: makeSignTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 10;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#dc2626';
      ctx.font = `900 84px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('ॐ', w / 2, 118);
      ctx.fillStyle = '#1e293b';
      ctx.font = `900 32px ${FONT_UI}`;
      ctx.fillText('OM RESIDENCY', w / 2, 186);
      ctx.font = `700 20px ${FONT_UI}`;
      ctx.fillText('ENCLAVE', w / 2, 218);
    }),

    kakdasVertical: makeSignTexture(192, 512, (ctx, w, h) => {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      // Pink stylized floral emblem
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(w / 2, 92, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fdf2f8';
      ctx.beginPath();
      ctx.arc(w / 2, 92, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 34px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText("KAKDA'S", w / 2, 210);
      ctx.font = `700 24px ${FONT_UI}`;
      ctx.fillText('ABHINAV', w / 2, 270);
      ctx.fillText('HOMES', w / 2, 310);
      ctx.fillStyle = '#fde047';
      ctx.font = `700 20px ${FONT_UI}`;
      ctx.fillText('ENTRANCE →', w / 2, 420);
    }),

    tanishaArch: makeSignTexture(1024, 150, (ctx, w, h) => {
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#dc2626';
      ctx.font = `900 78px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TANISHA ESTATE', w / 2, h / 2 + 4);
    }),

    tanishaBooth: makeSignTexture(256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#7f1d1d';
      ctx.font = `900 32px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('तनिषा स्टेट', w / 2, 56);
      ctx.fillStyle = '#1e293b';
      ctx.font = `700 16px ${FONT_UI}`;
      ctx.fillText('SECURITY GUARD', w / 2, 96);
    }),

    sagarGreenEstates: makeSignTexture(512, 140, (ctx, w, h) => {
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 34px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('SAGAR GREEN ESTATES', w / 2, 66);
      ctx.fillStyle = '#bbf7d0';
      ctx.font = `700 22px ${FONT_UI}`;
      ctx.fillText('सागर ग्रीन एस्टेट्स', w / 2, 108);
    }),

    goodwillBanner: makeSignTexture(512, 220, (ctx, w, h) => {
      ctx.fillStyle = '#141417';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 66px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('Goodwill', w / 2, 82);
      ctx.font = `700 28px ${FONT_UI}`;
      ctx.fillText('LIBRARY', w / 2, 124);
      ctx.fillStyle = '#ef4444';
      ctx.font = `900 32px ${FONT_UI}`;
      ctx.fillText('SELF STUDY ZONE', w / 2, 170);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = `600 16px ${FONT_UI}`;
      ctx.fillText('B-26, NEAR SIRT COLLEGE, AYODHYA BYPASS', w / 2, 200);
    }),

    awadhPalaceSign: makeSignTexture(512, 160, (ctx, w, h) => {
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#fbbf24';
      ctx.font = `800 38px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('HOTEL AWADH PALACE', w / 2, 74);
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 22px ${FONT_UI}`;
      ctx.fillText('होटल अवध पैलेस • BHOPAL', w / 2, 122);
    }),

    sharmaVishnuSign: makeSignTexture(512, 160, (ctx, w, h) => {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#fde047';
      ctx.font = `900 42px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('SHARMA & VISHNU', w / 2, 74);
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 21px ${FONT_UI}`;
      ctx.fillText('PURE VEG FAST FOOD • AYODHYA BYPASS', w / 2, 122);
    }),

    speed30Sign: makeSignTexture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(64, 64, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.font = `900 52px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('30', 64, 68);
    }),

    noUTurnSign: makeSignTexture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(64, 64, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 13;
      ctx.stroke();
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(46, 92);
      ctx.lineTo(46, 52);
      ctx.arc(64, 52, 18, Math.PI, 0, false);
      ctx.lineTo(82, 78);
      ctx.stroke();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(26, 26);
      ctx.lineTo(102, 102);
      ctx.stroke();
    }),

    sirtWallStencil: makeSignTexture(512, 180, (ctx, w, h) => {
      ctx.fillStyle = '#d8d0bd';
      ctx.fillRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, 80, 0, h);
      g.addColorStop(0, 'rgba(66,64,46,0)');
      g.addColorStop(1, 'rgba(56,54,40,0.68)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 80, w, h - 80);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#1f2937';
      ctx.font = `900 34px ${FONT_UI}`;
      ctx.fillText('10-10-2026', 252, 62);
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 5;
      ctx.strokeRect(274, 96, 96, 58);
      ctx.font = `900 44px ${FONT_UI}`;
      ctx.fillText('37', 292, 140);
      // Miniature goodwill poster on wall
      ctx.fillStyle = '#141417';
      ctx.fillRect(28, 36, 190, 96);
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 28px Georgia, serif`;
      ctx.fillText('Goodwill', 66, 74);
      ctx.fillStyle = '#ef4444';
      ctx.font = `800 18px ${FONT_UI}`;
      ctx.fillText('SELF STUDY ZONE', 42, 108);
    }),

    sirtCampusArch: makeSignTexture(1024, 180, (ctx, w, h) => {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(0, 0, w, 16);
      ctx.fillRect(0, h - 16, w, 16);
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 42px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText('SAGAR INSTITUTE OF RESEARCH', w / 2, 74);
      ctx.fillStyle = '#fde047';
      ctx.font = `900 38px ${FONT_UI}`;
      ctx.fillText('& TECHNOLOGY (SIRT), BHOPAL', w / 2, 130);
    }),
  };
}
