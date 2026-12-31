// Pure height function for both tracks: the Mayan river circuit and the Neon City coast.
// Hydro Thunder / VR Powerboat Racing style: a winding river carved through jungle hills,
// following the race gates. The river changes width as it goes (wide fast reaches,
// tight twisting bits, a basin at the start), and some stretches run through canyon walls.
// Everything away from the river is land, rising to ridges at the edge of the map.
import { CONFIG } from '../config.js';
import { fbm, lerp, smoothstep } from '../core/math.js';

// The temple still stands on its hill inside the loop (props.js builds it here).
export const ISLANDS = CONFIG.city ? [] : [
  { x: -20, z: -150, r: 62, h: 5.5, name: 'temple' },
];

// ---------------------------------------------------------------- river centreline
// Closed Catmull-Rom curve through the gate centres, sampled densely.
const SAMPLES_PER_LEG = 28;
const line = (() => {
  const g = CONFIG.course.gates, n = g.length, pts = [];
  for (let i = 0; i < n; i++) {
    const p0 = g[(i - 1 + n) % n], p1 = g[i], p2 = g[(i + 1) % n], p3 = g[(i + 2) % n];
    for (let k = 0; k < SAMPLES_PER_LEG; k++) {
      const t = k / SAMPLES_PER_LEG, t2 = t * t, t3 = t2 * t;
      const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  // arc length at each sample
  const s = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1], b = pts[i % pts.length];
    s.push(s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return { pts, s, length: s[pts.length] };
})();
export const RIVER = line;

/** Distance to the river centreline and arc length (metres) of the closest point. */
export function riverNearest(x, z) {
  const P = line.pts, n = P.length;
  let best = Infinity, bs = 0, cx = 0, cz = 0;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n];
    const abx = b[0] - a[0], abz = b[1] - a[1], l2 = abx * abx + abz * abz || 1;
    let t = ((x - a[0]) * abx + (z - a[1]) * abz) / l2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = a[0] + abx * t - x, dz = a[1] + abz * t - z, d2 = dx * dx + dz * dz;
    if (d2 < best) { best = d2; bs = line.s[i] + Math.sqrt(l2) * t; cx = x + dx; cz = z + dz; }
  }
  return { d: Math.sqrt(best), s: bs, cx, cz };
}

// ---------------------------------------------------------------- Neon City coast (null on the Mayan track)
export const DISTRICT = CONFIG.city;
/** Metres inland from the shoreline (negative = out at sea). */
export function inland(x, z) {
  return DISTRICT.coast + 16 * Math.sin(z / 120 + 1) + 9 * Math.sin(z / 47) - x;
}
/** 0..1: city ground (flat, paved) at a map position. */
export function cityMask(x, z) {
  return DISTRICT ? smoothstep(DISTRICT.beach - 6, DISTRICT.beach + 6, inland(x, z)) : 0;
}
const townAt = DISTRICT ? line.pts.map(([x, z]) => cityMask(x, z)) : null;
/** 0..1: is this stretch of the course inside the city? */
export function cityAt(s) {
  if (!DISTRICT) return 0;
  const n = line.pts.length;
  let lo = 0, hi = n;                                  // binary search the arc-length table
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (line.s[m] <= s) lo = m; else hi = m; }
  const t = (s - line.s[lo]) / (line.s[lo + 1] - line.s[lo] || 1);
  return lerp(townAt[lo], townAt[(lo + 1) % n], Math.min(1, Math.max(0, t)));
}

/** River half-width (m) at arc length s: wide reaches, tight bends, a basin at the start line. */
export function riverHalfWidth(s) {
  const u = s / line.length * Math.PI * 2;
  let w = 33 + 9 * Math.sin(u * 3 + 0.6) + 5 * Math.sin(u * 7 + 2.1);
  const fromStart = Math.min(s, line.length - s);       // the start basin (gate 0 is at s = 0)
  if (DISTRICT) return lerp(44, 25, cityAt(s));      // open ocean, then an even channel between embankments
  w += 22 * (1 - smoothstep(30, 140, fromStart));
  return Math.max(26, w);
}

/** 0..1: how much of a canyon this stretch is (steep high walls). */
export function canyonAt(s) {
  if (DISTRICT) return 0;
  const u = s / line.length * Math.PI * 2;
  return smoothstep(0.35, 0.8, Math.sin(u * 2 - 1.2)) * smoothstep(80, 200, Math.min(s, line.length - s)) ;
}

// ---------------------------------------------------------------- land stretches
const sAt = (g) => { const i = g * SAMPLES_PER_LEG, k = Math.floor(i); return lerp(line.s[k], line.s[k + 1], i - k); };
export const LAND = CONFIG.landZones.map((z) => ({ ...z, s0: sAt(z.from), s1: sAt(z.to) }));

/** Land at arc length s: { k: 0 (river) .. 1 (land), h: ground height }, or null on open river. */
export function landAt(s) {
  let best = null;
  for (const z of LAND) {
    if (s < z.s0 - z.lead || s > z.s1 + z.tail) continue;
    const k = smoothstep(z.s0 - z.lead, z.s0, s) * (1 - smoothstep(z.s1, z.s1 + z.tail, s));
    if (best && best.k >= k) continue;                 // where two stretches meet, the fuller one wins
    const u = Math.min(1, Math.max(0, (s - z.s0) / (z.s1 - z.s0)));
    const roll = Math.sin((s - z.s0) / 30 * Math.PI * 2) * z.dunes * smoothstep(0, 0.15, u) * (1 - smoothstep(0.6, 0.8, u));
    best = { k, h: lerp(z.height, z.endHeight, smoothstep(0.62, 1, u)) + roll, zone: z };
  }
  return best;
}

/** How far (m) a point is outside the rideable course, and the direction back in. */
export function corridor(x, z) {
  const { d, s, cx, cz } = riverNearest(x, z);
  const over = d - (riverHalfWidth(s) + (DISTRICT ? lerp(26, 0, cityAt(s)) : lerp(9, -4, canyonAt(s))));
  if (over <= 0) return { over, nx: 0, nz: 0 };
  return { over, nx: (cx - x) / d, nz: (cz - z) / d };
}

function cityHeight(x, z) {
  const { d, s } = riverNearest(x, z);
  const e = inland(x, z), w = riverHalfWidth(s), town = cityAt(s);
  // ocean floor, beach, then flat paved ground
  const base = e < 0
    ? -11 * smoothstep(0, 95, -e) + fbm(x * 0.02, z * 0.02, 3) * 1.2 * smoothstep(20, 90, -e)
    : DISTRICT.ground * smoothstep(0, DISTRICT.beach, e) + Math.sin(e * 0.21 + z * 0.02) * 0.12 * (1 - smoothstep(40, DISTRICT.beach, e));
  const bed = -10.5 + smoothstep(w * 0.55, w, d) * 6;
  const land = landAt(s);
  let inside = Math.min(bed, base);
  if (land) inside = lerp(inside, land.h, land.k);
  return lerp(inside, base, smoothstep(w - 6 + town * 7, w + 14 - town * 7, d));
}

export function terrainHeight(x, z) {
  if (DISTRICT) return cityHeight(x, z);
  const { d, s } = riverNearest(x, z);
  const w = riverHalfWidth(s) + fbm(x * 0.03 + 5, z * 0.03 - 2, 2) * 4;   // ragged banks
  const canyon = canyonAt(s);

  // river bed: deep in the middle, shelving up toward the banks
  let bed = -10.5 + smoothstep(w * 0.45, w, d) * 7.5 + fbm(x * 0.02, z * 0.02, 3) * 1.2;

  const land = landAt(s);
  if (land) bed = lerp(bed, land.h, land.k);

  // banks: jungle hills, or sheer canyon walls on canyon stretches
  const hills = 3.0 + Math.max(0, fbm(x * 0.012 + 3, z * 0.012 + 9, 4)) * 12 + smoothstep(w + 60, w + 420, d) * 32;
  const walls = 16 + Math.max(0, fbm(x * 0.03 + 7, z * 0.03 + 1, 3)) * 14 + smoothstep(w + 20, w + 200, d) * 26;
  const bankTop = lerp(hills, walls, canyon);
  const bankRise = lerp(26, 7, canyon);                 // canyon walls come up fast
  const landT = smoothstep(w - 2, w + bankRise, d);
  let h = lerp(bed, bankTop, landT);

  // ridges at the edge of the map hide the world's edge
  const edge = Math.max(Math.abs(x), Math.abs(z));
  h += smoothstep(620, 800, edge) * 30;

  for (const is of ISLANDS) {
    const di = Math.hypot(x - is.x, z - is.z);
    if (di > is.r || d < w + 10) continue;
    const t = 1 - smoothstep(is.r * 0.3, is.r, di);
    h = Math.max(h, lerp(h, is.h + Math.max(0, fbm(x * 0.05, z * 0.05, 2)) * 2.5, t));
  }
  return h;
}
