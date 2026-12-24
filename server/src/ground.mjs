// What the ground is made of on the server (S62): grass, dirt, sand, stone or snow, from the colours painted on the map.
// The game works this out from the terrain it draws (view/ground-tex.js weights and groundMixAt, for footsteps, snow piles and
// the shovel); the server has the same heights and colours without drawing them, so the same sums are repeated here.
// test/ground.test.mjs runs the page's own weights() against this one.
//
//   ctx.ground.mix(area, x, z)    { grass, dirt, sand, stone, snow } (they add up to 1), or null off the map
//   ctx.ground.sand(area, x, z)   how sandy it is, 0..1: the map's own sand layer where it has one (World Editor maps), as the
//                                 game's shovel reads it, otherwise the painted colour

/** view/ground-tex.js weights: which ground a painted colour (0..255) at height y means: [grass, dirt, sand, stone] */
export function weights(r, g, b, y, water) {
  if (y < water + 0.05) return [0, 0, 1, 0];
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx - mn;
  if (sat < 28 && mn > 196) return [0, 0, 0, 0];
  if (sat < 28) return [0, 0, 0, 1];
  if (b > g - 10 && b > r) return [0, 0, 1, 0];
  if (g >= r + 18 && g > b) {
    const d = Math.max(0, Math.min(0.5, (r - g + 50) / 100));
    return [1 - d, d, 0, 0];
  }
  if (r > 150 && g > 120 && r - g < 45) return [0, 0.25, 0.75, 0];
  return [0, 1, 0, 0];
}

const CELL = 2;   // groundMixAt's grid: 2 m
const KINDS = 6;  // numbers in a cell: grass, dirt, sand, stone, snow and how many points it has

/** the 2 m cells of one area's terrain, as groundMixAt builds them from the drawn mesh (realisticGround's footstep weights):
 *  { x, z (the first cell), w, h, sums } with KINDS numbers for each cell */
export function groundGrid(world) {
  const map = world.rook || world.home, t = world.terrain;
  if (!map || !map.colors || !t || !t.heights) return null;
  const n = t.n, water = map.meta && Number.isFinite(map.meta.water) ? map.meta.water : -1000, C = map.colors, cell = (v) => Math.floor(v / CELL);
  const G = { x: cell(t.x0), z: cell(t.z0), w: cell(t.x0 + (n - 1) * t.cs) - cell(t.x0) + 1, h: cell(t.z0 + (n - 1) * t.cs) - cell(t.z0) + 1, sums: null }, S = G.sums = new Float64Array(G.w * G.h * KINDS);
  for (let j = 0, k = 0; j < n; j++) {
    const row = (cell(t.z0 + j * t.cs) - G.z) * G.w;
    for (let i = 0; i < n; i++, k++) {
      const r = C[k * 3], g = C[k * 3 + 1], b = C[k * 3 + 2], c = (row + cell(t.x0 + i * t.cs) - G.x) * KINDS;
      S[c + 5]++;
      const max = Math.max(r, g, b);
      if (max > 220 && max - Math.min(r, g, b) < 28) { S[c + 4]++; continue; }   // snow
      const floor = (r & 7) === 3 && (g & 7) === 3 && (b & 7) === 3;   // a painted floor: stone underfoot
      if (floor) { S[c + 3]++; continue; }
      const w = weights(r, g, b, t.heights[k], water);
      S[c] += w[0]; S[c + 1] += w[1]; S[c + 2] += w[2]; S[c + 3] += w[3];
    }
  }
  return G;
}

/** groundMixAt: the four cells around the point, weighted by closeness */
export function mixFrom(G, x, z) {
  if (!G) return null;
  const fx = x / CELL - 0.5, fz = z / CELL - 0.5, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
  const out = [0, 0, 0, 0, 0]; let tw = 0;
  for (let q = 0; q < 4; q++) {
    const dx = q & 1, dz = q >> 1, cx = ix + dx - G.x, cz = iz + dz - G.z, w = (dx ? tx : 1 - tx) * (dz ? tz : 1 - tz);
    if (!(cx >= 0 && cz >= 0 && cx < G.w && cz < G.h) || w <= 0) continue;
    const c = (cz * G.w + cx) * KINDS, points = G.sums[c + 5];
    if (!points) continue;
    for (let j = 0; j < 5; j++) out[j] += (G.sums[c + j] / points) * w;
    tw += w;
  }
  if (tw <= 0) return null;
  return { grass: out[0] / tw, dirt: out[1] / tw, sand: out[2] / tw, stone: out[3] / tw, snow: out[4] / tw };
}

export function start(ctx) {
  const grids = new Map();
  const cellsOf = (area) => {
    if (!grids.has(area)) { const a = ctx.world.areas.get(area); grids.set(area, a ? groundGrid(a.world) : null); }
    return grids.get(area);
  };
  const mix = (area, x, z) => mixFrom(cellsOf(area), x, z);
  function sand(area, x, z) {
    const a = ctx.world.areas.get(area), map = a && (a.world.rook || a.world.home);
    if (map && map.sandAt) return map.sandAt(x, z);
    const m = mix(area, x, z);
    return m ? m.sand : 0;
  }
  ctx.ground = { mix, sand };
}
