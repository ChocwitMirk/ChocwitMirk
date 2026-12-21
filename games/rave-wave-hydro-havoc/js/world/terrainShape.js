// Pure height function for the Neon Temple lagoon test map.
// Layout: a lagoon ringed by jungle hills, open to the sea in the north (toward the sun),
// with temple islands, turquoise reefs and a shallow bar near the start dock.
import { fbm, lerp, smoothstep } from '../core/math.js';

export const ISLANDS = [
  { x: -20, z: -150, r: 62, h: 5.5, name: 'temple' },
  { x: 178, z: -30, r: 42, h: 4.0 },
  { x: -205, z: 35, r: 48, h: 6.5 },
  { x: 100, z: -228, r: 36, h: -1.3, name: 'reef' },
  { x: -125, z: -295, r: 30, h: -0.7 },
  { x: -70, z: 140, r: 20, h: -2.0 },
  { x: 230, z: 170, r: 26, h: 3.0 },
];

export function terrainHeight(x, z) {
  const r = Math.hypot(x, z);
  const ang = Math.atan2(x, -z); // 0 = north
  const n = fbm(x * 0.0055 + 11.3, z * 0.0055 - 7.1, 4);
  const gap = smoothstep(0.62, 0.22, Math.abs(ang));
  const shoreR = 372 + n * 55 + gap * 900;
  const bed = -10.5 + fbm(x * 0.02, z * 0.02, 3) * 1.8;
  const landT = smoothstep(shoreR - 40, shoreR + 35, r);
  const hill =
    3.2 +
    Math.max(0, fbm(x * 0.012 + 3, z * 0.012 + 9, 4)) * 11 +
    smoothstep(shoreR + 40, shoreR + 330, r) * 34;
  let h = lerp(bed, hill, landT);

  for (const is of ISLANDS) {
    const d = Math.hypot(x - is.x, z - is.z) + n * is.r * 0.22;
    if (d > is.r) continue;
    const t = 1 - smoothstep(is.r * 0.3, is.r, d);
    const top = is.h + (is.h > 0 ? Math.max(0, fbm(x * 0.05, z * 0.05, 2)) * 2.5 : 0);
    h = lerp(h, top, t * t * (3 - 2 * t));
  }
  return h;
}
