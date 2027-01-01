// Exact real-world GPS layout for SIRT Rd & Hare Krishna Marg, Ayodhya Bypass, Bhopal
// Origin (0, 0, 0) = SIRT Rd South Entrance Junction at Ayodhya Bypass Rd (23.2786816, 77.4553252)
// +X = East, -X = West, -Z = North, +Z = South (1 Three.js unit = 1 meter)

export const ORIGIN_LAT = 23.2786816;
export const ORIGIN_LNG = 77.4553252;
export const METERS_PER_LAT = 111132.0;
export const METERS_PER_LNG = 111320.0 * Math.cos((ORIGIN_LAT * Math.PI) / 180);

export function gpsToWorld(lat, lng) {
  return {
    x: (lng - ORIGIN_LNG) * METERS_PER_LNG,
    z: -(lat - ORIGIN_LAT) * METERS_PER_LAT,
  };
}

export function worldToGps(x, z) {
  return {
    lat: ORIGIN_LAT - z / METERS_PER_LAT,
    lng: ORIGIN_LNG + x / METERS_PER_LNG,
  };
}

// Verified July 2026 Street View waypoints (south to north)
export const RAW_WAYPOINTS = [
  { name: 'Ayodhya Bypass Junction', lat: 23.2786816, lng: 77.4553252 }, // P0
  { name: 'SIRT Entrance Archway', lat: 23.2788394, lng: 77.4555015 },   // P1
  { name: 'Shubham Marriage Garden', lat: 23.2790750, lng: 77.4556796 }, // P2
  { name: 'SMG Wall & Shops', lat: 23.2792146, lng: 77.4558073 },        // P3
  { name: 'Blue Gate & Vacant Plot', lat: 23.2793568, lng: 77.4559317 }, // P4
  { name: 'Wooded Patch & Wall Ads', lat: 23.2795056, lng: 77.4560551 }, // P5
  { name: 'SAGE School Billboard', lat: 23.2797243, lng: 77.4562373 },   // P6
  { name: 'Shri Balaji Gate Bend', lat: 23.2799522, lng: 77.4563952 },   // P7
  { name: '12 SIRT Rd · Y-Fork', lat: 23.2802151, lng: 77.4564523 },     // P8
  { name: 'Tanisha Estate / East Fork', lat: 23.2804536, lng: 77.4564967 }, // P9
  { name: '13 Hare Krishna Marg', lat: 23.2805514, lng: 77.4565208 },    // P10
  { name: '14 Hare Krishna Marg', lat: 23.2806261, lng: 77.4565329 },    // P11
  { name: '22 Hare Krishna Marg', lat: 23.2808317, lng: 77.4565736 },    // P12
  { name: '23 Hare Krishna Marg · Goodwill', lat: 23.2810246, lng: 77.4566221 }, // P13
  { name: 'Toward SIRT Main Campus', lat: 23.2813500, lng: 77.4567000 }, // P14 (distant vista)
];

export const MAIN_ROAD_POINTS = RAW_WAYPOINTS.map((w) => ({
  ...w,
  ...gpsToWorld(w.lat, w.lng),
}));

// Precompute cumulative arc length along the polyline
export const MAIN_ROAD_SEGS = [];
let totalLen = 0;
for (let i = 0; i < MAIN_ROAD_POINTS.length - 1; i++) {
  const a = MAIN_ROAD_POINTS[i];
  const b = MAIN_ROAD_POINTS[i + 1];
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz);
  const tx = dx / len;
  const tz = dz / len;
  // Right-hand (east-ish) perpendicular when facing north along tangent (tx, tz)
  // Cross product (tx, 0, tz) x (0, 1, 0) = (-tz, 0, tx) -> check: if moving north (0, -1), right is (1, 0) = east!
  const rx = -tz;
  const rz = tx;
  MAIN_ROAD_SEGS.push({
    index: i,
    ax: a.x,
    az: a.z,
    bx: b.x,
    bz: b.z,
    dx,
    dz,
    len,
    s0: totalLen,
    s1: totalLen + len,
    tx,
    tz,
    rx,
    rz,
    yaw: Math.atan2(tx, tz),
  });
  totalLen += len;
}
export const MAIN_ROAD_LENGTH = totalLen;

// Smooth sample along main road by distance s (meters from south entrance P0)
// offset > 0 goes EAST/RIGHT of road; offset < 0 goes WEST/LEFT of road
export function sampleMainRoad(s, offset = 0) {
  const clamped = Math.max(0, Math.min(MAIN_ROAD_LENGTH, s));
  let seg = MAIN_ROAD_SEGS[MAIN_ROAD_SEGS.length - 1];
  for (let i = 0; i < MAIN_ROAD_SEGS.length; i++) {
    if (clamped <= MAIN_ROAD_SEGS[i].s1) {
      seg = MAIN_ROAD_SEGS[i];
      break;
    }
  }
  const t = (clamped - seg.s0) / seg.len;
  const cx = seg.ax + seg.dx * t;
  const cz = seg.az + seg.dz * t;
  return {
    x: cx + seg.rx * offset,
    z: cz + seg.rz * offset,
    cx,
    cz,
    tx: seg.tx,
    tz: seg.tz,
    rx: seg.rx,
    rz: seg.rz,
    yaw: seg.yaw, // angle from +Z toward +X (Three.js rotation.y for object facing forward +Z)
    headingNorthYaw: Math.atan2(-seg.tx, -seg.tz),
    s: clamped,
    segIndex: seg.index,
  };
}

// Smooth averaged road frame (reduces sudden snap at polyline joints for placement)
export function sampleSmoothFrame(s, offset = 0) {
  const p = sampleMainRoad(s, 0);
  const pA = sampleMainRoad(Math.max(0, s - 3), 0);
  const pB = sampleMainRoad(Math.min(MAIN_ROAD_LENGTH, s + 3), 0);
  let tx = pB.cx - pA.cx;
  let tz = pB.cz - pA.cz;
  const l = Math.hypot(tx, tz) || 1;
  tx /= l;
  tz /= l;
  const rx = -tz;
  const rz = tx;
  return {
    x: p.cx + rx * offset,
    z: p.cz + rz * offset,
    cx: p.cx,
    cz: p.cz,
    tx,
    tz,
    rx,
    rz,
    yaw: Math.atan2(tx, tz),
    s: p.s,
  };
}

// Ayodhya Bypass highway geometry (runs WNW <-> ESE past P0)
// Passes directly south of P0 (0, 0) with highway centerline at z = 12 + 0.25 * x
export const HIGHWAY = {
  slope: 0.25,
  zAt0: 14.5,
  minX: -140,
  maxX: 250,
  width: 24, // dual carriageway + 2m median
  serviceOffset: 18, // south service road center offset from main centerline
};
export function highwayCenterZ(x) {
  return HIGHWAY.zAt0 + x * HIGHWAY.slope;
}
export const HIGHWAY_ANGLE = Math.atan2(HIGHWAY.slope, 1); // positive tilt down-right

// Branch road definitions (derived directly from P9 = Tanisha Estate / East Fork)
export const P9 = MAIN_ROAD_POINTS[9];
export const P8 = MAIN_ROAD_POINTS[8];
export const EAST_BRANCH = {
  start: { x: P9.x + 3.2, z: P9.z + 0.8 },
  end: { x: P9.x + 56, z: P9.z + 18 }, // red interlocking-paver driveway heading east-southeast
  width: 6.2,
};
export const WEST_BRANCH = {
  start: { x: P9.x - 3.2, z: P9.z - 0.6 },
  end: { x: P9.x - 52, z: P9.z - 14 }, // Tanisha Estate colony side road heading west
  width: 6.4,
};

// User's red-circled region (for minimap reference outline)
export const RED_CIRCLE_BOUNDS = [
  { x: -16, z: 10 },
  { x: 112, z: -158 },
  { x: 140, z: -142 },
  { x: 18, z: 22 },
];

// Teleportable / HUD Landmark zones along the corridor
export const LANDMARKS = [
  {
    id: 'entrance',
    label: 'SIRT Archway · Ayodhya Bypass',
    short: 'SIRT Gate',
    s: 8,
    offset: 0,
    facingYaw: Math.PI, // looking NNE along SIRT Rd
    color: '#dc2626',
    desc: 'SAGE GROUP (SIRT) entrance arch, jersey barriers & highway junction',
  },
  {
    id: 'shubham',
    label: 'Shubham Marriage Garden',
    short: 'Shubham / Dhaba',
    s: 24,
    offset: 0.6,
    color: '#2563eb',
    desc: 'Yuvraj Dhaba, Virasha Provisions, Gajanan Rasoi & rusted metal fence',
  },
  {
    id: 'wall',
    label: 'SIRT Rd · Wooded Wall Stretch',
    short: 'Mid Section',
    s: 100,
    offset: 0,
    color: '#16a34a',
    desc: 'Boundary wall ads (SNJ, Marvel Hospital), blue gate & vacant plot',
  },
  {
    id: 'sage_sign',
    label: 'SAGE School Billboard',
    short: 'SAGE Billboard',
    s: 126,
    offset: 1.0,
    color: '#ca8a04',
    desc: 'SAGE International School billboard, First Choice Car Service & apartments',
  },
  {
    id: 'yfork',
    label: '12 SIRT Rd · Y-Fork Split',
    short: 'Y-Fork',
    s: 202,
    offset: 0,
    color: '#9333ea',
    desc: 'Podar World School ad, THINK GAS, OM sign & 4-story grey/yellow apartment',
  },
  {
    id: 'tanisha',
    label: 'Tanisha Estate & East Fork',
    short: 'Tanisha Estate',
    s: 224,
    offset: 1.5,
    color: '#e11d48',
    desc: 'Tanisha Estate arch, yellow guard booth, Kakda’s sign & red-paver branch',
  },
  {
    id: 'goodwill',
    label: 'Hare Krishna Marg · Goodwill Library',
    short: 'Goodwill Lib',
    s: 274,
    offset: 0.8,
    color: '#0891b2',
    desc: 'Sagar Green Estates, Goodwill Library Self Study Zone & wire-mesh fence',
  },
  {
    id: 'awadh',
    label: 'Hotel Awadh Palace Corner',
    short: 'Awadh Palace',
    x: 68,
    z: 27,
    yaw: 2.55,
    color: '#d97706',
    desc: 'Ayodhya Bypass view toward Hotel Awadh Palace & Sharma & Vishnu',
  },
];

// Simple fast collision system (circles + oriented boxes OBBs)
export class ColliderWorld {
  constructor() {
    this.boxes = []; // { cx, cz, hx, hz, cos, sin }
    this.circles = []; // { x, z, r }
  }

  addBox(cx, cz, width, depth, rotY = 0) {
    // Three.js Object3D rotation.y = theta maps:
    //   local (lx, lz) -> world ( lx*cos + lz*sin, -lx*sin + lz*cos )
    //   world (dx, dz) -> local ( dx*cos - dz*sin,  dx*sin + dz*cos )
    this.boxes.push({
      cx,
      cz,
      hx: width * 0.5,
      hz: depth * 0.5,
      cos: Math.cos(rotY),
      sin: Math.sin(rotY),
    });
  }

  addCircle(x, z, r) {
    this.circles.push({ x, z, r });
  }

  resolve(px, pz, radius = 0.42) {
    let x = px;
    let z = pz;

    for (let pass = 0; pass < 3; pass++) {
      // Circles
      for (let i = 0; i < this.circles.length; i++) {
        const c = this.circles[i];
        const dx = x - c.x;
        const dz = z - c.z;
        const minD = radius + c.r;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD && dSq > 1e-8) {
          const d = Math.sqrt(dSq);
          const push = minD - d;
          x += (dx / d) * push;
          z += (dz / d) * push;
        }
      }

      // Oriented boxes (OBB) matching Three.js rotation.y convention
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        const dx = x - b.cx;
        const dz = z - b.cz;
        // World -> Local: rotate by -rotY
        const lx = dx * b.cos - dz * b.sin;
        const lz = dx * b.sin + dz * b.cos;

        // Closest point on axis-aligned box in local space
        const clx = Math.max(-b.hx, Math.min(b.hx, lx));
        const clz = Math.max(-b.hz, Math.min(b.hz, lz));

        const diffX = lx - clx;
        const diffZ = lz - clz;
        const distSq = diffX * diffX + diffZ * diffZ;

        if (distSq < radius * radius) {
          let nlx = 0;
          let nlz = 0;
          let push = 0;
          if (distSq > 1e-7) {
            const dist = Math.sqrt(distSq);
            nlx = diffX / dist;
            nlz = diffZ / dist;
            push = radius - dist;
          } else {
            // Inside box — push out nearest face
            const ox = b.hx - Math.abs(lx);
            const oz = b.hz - Math.abs(lz);
            if (ox < oz) {
              nlx = lx >= 0 ? 1 : -1;
              push = ox + radius;
            } else {
              nlz = lz >= 0 ? 1 : -1;
              push = oz + radius;
            }
          }
          // Local -> World: rotate by +rotY
          const wx = nlx * b.cos + nlz * b.sin;
          const wz = -nlx * b.sin + nlz * b.cos;
          x += wx * push;
          z += wz * push;
        }
      }
    }

    // Soft world play-area bounds
    x = Math.max(-85, Math.min(205, x));
    z = Math.max(-310, Math.min(58, z));
    return { x, z };
  }

  // Returns fraction t in [0, 1] of first wall/building hit along XZ segment (for 3rd-person camera pull-in)
  raycastFraction(x0, z0, x1, z1, margin = 0.18) {
    const rdx = x1 - x0;
    const rdz = z1 - z0;
    let bestT = 1.0;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      // Transform segment endpoints into box local space
      const ox = x0 - b.cx;
      const oz = z0 - b.cz;
      const lx0 = ox * b.cos - oz * b.sin;
      const lz0 = ox * b.sin + oz * b.cos;
      const ldx = rdx * b.cos - rdz * b.sin;
      const ldz = rdx * b.sin + rdz * b.cos;

      const minX = -b.hx - margin;
      const maxX = b.hx + margin;
      const minZ = -b.hz - margin;
      const maxZ = b.hz + margin;

      let tMin = 0.0;
      let tMax = bestT;

      if (Math.abs(ldx) < 1e-6) {
        if (lx0 < minX || lx0 > maxX) continue;
      } else {
        const invX = 1.0 / ldx;
        let t1 = (minX - lx0) * invX;
        let t2 = (maxX - lx0) * invX;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) continue;
      }

      if (Math.abs(ldz) < 1e-6) {
        if (lz0 < minZ || lz0 > maxZ) continue;
      } else {
        const invZ = 1.0 / ldz;
        let t1 = (minZ - lz0) * invZ;
        let t2 = (maxZ - lz0) * invZ;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) continue;
      }

      if (tMin > 0.0 && tMin < bestT) {
        bestT = tMin;
      } else if (tMin === 0.0 && tMax > 0.02) {
        // Origin lies inside expanded margin: pull in only if ray travels deeper into the box!
        const midT = Math.min(0.05, tMax * 0.5);
        const mx = lx0 + ldx * midT;
        const mz = lz0 + ldz * midT;
        const distNow = Math.hypot(
          Math.max(0, Math.abs(lx0) - b.hx),
          Math.max(0, Math.abs(lz0) - b.hz)
        );
        const distNext = Math.hypot(
          Math.max(0, Math.abs(mx) - b.hx),
          Math.max(0, Math.abs(mz) - b.hz)
        );
        if (distNext < distNow) {
          bestT = 0.0;
        }
      }
    }
    return bestT;
  }
}

export function findNearestLandmark(x, z) {
  let best = LANDMARKS[0];
  let bestDist = Infinity;
  for (const lm of LANDMARKS) {
    const pos = lm.x !== undefined ? { x: lm.x, z: lm.z } : sampleMainRoad(lm.s, lm.offset || 0);
    const d = Math.hypot(x - pos.x, z - pos.z);
    if (d < bestDist) {
      bestDist = d;
      best = lm;
    }
  }
  return best;
}

export function getLandmarkWorldPos(lm) {
  if (lm.x !== undefined) return { x: lm.x, z: lm.z, yaw: lm.yaw !== undefined ? lm.yaw : 0 };
  const f = sampleSmoothFrame(lm.s, lm.offset || 0);
  return { x: f.x, z: f.z, yaw: Math.atan2(f.tx, f.tz) };
}
