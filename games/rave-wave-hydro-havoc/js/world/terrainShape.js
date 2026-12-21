// Pure height function for the Neon Temple river circuit.
// Hydro Thunder / VR Powerboat Racing style: a winding river carved through jungle hills,
// following the race gates. The river changes width as it goes (wide fast reaches,
// tight twisting bits, a basin at the start), and some stretches run through canyon walls.
// Everything away from the river is land, rising to ridges at the edge of the map.
import { CONFIG } from '../config.js';
import { fbm, lerp, smoothstep } from '../core/math.js';

// The temple still stands on its hill inside the loop (props.js builds it here).
export const ISLANDS = [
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
  let best = Infinity, bs = 0;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n];
    const abx = b[0] - a[0], abz = b[1] - a[1], l2 = abx * abx + abz * abz || 1;
    let t = ((x - a[0]) * abx + (z - a[1]) * abz) / l2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const dx = a[0] + abx * t - x, dz = a[1] + abz * t - z, d2 = dx * dx + dz * dz;
    if (d2 < best) { best = d2; bs = line.s[i] + Math.sqrt(l2) * t; }
  }
  return { d: Math.sqrt(best), s: bs };
}

/** River half-width (m) at arc length s: wide reaches, tight bends, a basin at the start line. */
export function riverHalfWidth(s) {
  const u = s / line.length * Math.PI * 2;
  let w = 33 + 9 * Math.sin(u * 3 + 0.6) + 5 * Math.sin(u * 7 + 2.1);
  const fromStart = Math.min(s, line.length - s);       // the start basin (gate 0 is at s = 0)
  w += 22 * (1 - smoothstep(30, 140, fromStart));
  return Math.max(26, w);
}

/** 0..1: how much of a canyon this stretch is (steep high walls). */
export function canyonAt(s) {
  const u = s / line.length * Math.PI * 2;
  return smoothstep(0.35, 0.8, Math.sin(u * 2 - 1.2)) * smoothstep(80, 200, Math.min(s, line.length - s));
}

export function terrainHeight(x, z) {
  const { d, s } = riverNearest(x, z);
  const w = riverHalfWidth(s) + fbm(x * 0.03 + 5, z * 0.03 - 2, 2) * 4;   // ragged banks
  const canyon = canyonAt(s);

  // river bed: deep in the middle, shelving up toward the banks
  const bed = -10.5 + smoothstep(w * 0.45, w, d) * 7.5 + fbm(x * 0.02, z * 0.02, 3) * 1.2;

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
