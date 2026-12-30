// Getting about without walking through anybody. The next point to head for on the way to (tx, tz), going round whatever is parked in between
import { CS } from './world.js';
const cross = (b, r, ax, az, bx, bz) => { let t0 = 0, t1 = 1; for (const [a, d, lo, hi] of [[ax, bx - ax, b[0] - r, b[2] + r], [az, bz - az, b[1] - r, b[3] + r]]) { if (Math.abs(d) < 1e-6) { if (a <= lo || a >= hi) return -1; continue; } let u = (lo - a) / d, v = (hi - a) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 >= t1) return -1; } return t0; };
// room for a body of this size, clear of the walls
const roomy = (S, x, z, r) => { const p = S.plan; for (const [i, j] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (!p.at(Math.floor((x + i) / CS), Math.floor((z + j) / CS))) return false; return p.vis(x, z, x + r, z) && p.vis(x, z, x - r, z) && p.vis(x, z, x, z + r) && p.vis(x, z, x, z - r); };
export function round(S, x, z, tx, tz, r = .36, skip = null) {
  const L = S.plan.boxes.filter(b => b !== skip && Math.hypot((b[0] + b[2]) / 2 - x, (b[1] + b[3]) / 2 - z) < 7);
  for (const b of L) { const dx = Math.min(x - (b[0] - r), b[2] + r - x), dz = Math.min(z - (b[1] - r), b[3] + r - z); if (dx > .01 && dz > .01) { const o = [[b[0] - r - .02, z], [b[2] + r + .02, z], [x, b[1] - r - .02], [x, b[3] + r + .02]].filter(q => roomy(S, ...q, .2)).sort((p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z)); if (o[0]) return o[0]; } } // too close to somebody already: step clear first
  let g = [tx, tz]; for (let n = 0; n < 5; n++) {
    let hit = null, at = 2; for (const b of L) { const t = cross(b, r, x, z, ...g); if (t >= 0 && t < at) { at = t; hit = b; } } if (!hit) return g;
    const e = r + .05, C = [[hit[0] - e, hit[1] - e], [hit[2] + e, hit[1] - e], [hit[0] - e, hit[3] + e], [hit[2] + e, hit[3] + e]].filter(q => roomy(S, ...q, .2) && cross(hit, r, x, z, ...q) < 0 && Math.hypot(q[0] - x, q[1] - z) > .03).sort((p, q) => Math.hypot(p[0] - x, p[1] - z) + Math.hypot(p[0] - tx, p[1] - tz) - Math.hypot(q[0] - x, q[1] - z) - Math.hypot(q[0] - tx, q[1] - tz)); const c = C.find(q => !L.some(b => b !== hit && cross(b, r - .02, x, z, ...q) >= 0)) || C[0]; if (!c || c[0] === g[0] && c[1] === g[1]) return null; g = c; }
  return g;
}
