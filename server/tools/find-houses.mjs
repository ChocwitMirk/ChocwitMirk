// Finds the houses in the towns: every place where somebody can stand with a roof overhead and walls round them. In them nobody can fight a player
// (HOUSES in app/game/zones.js in the page).
//
//   node tools/find-houses.mjs           prints the table for the page
//
// Run it after a town on a map was changed, and put what it prints into the page. test/houses.test.mjs fails until then.

import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

/** where the towns are: x0, z0, x1, z1, and the heights between which their houses' floors lie. What has a roof elsewhere is a cave, a ruin or a tower */
export const TOWNS = {
  lootalulu: [
    ['Carlin', -125, -258, -44, -178, 1, 9], ['Svargrond', -300, -196, -252, -152, 2, 6], ['Venore', -388, -24, -307, 58, 1, 6], ['Darashia', 390, 60, 466, 142, 2, 6],
    ['the dwarven city', -14, -96, 64, 26.5, 4, 31],      // its gate hall, further south, is a way through and no house
  ],
  newisland: [['the coastal city', -42, 134, 164, 240, 3, 6], ['the desert towns', -500, -200, -240, -40, 4, 6], ['the desert towns', -500, -40, -340, 140, 4, 6], ['the desert towns', -340, -40, -240, 20, 4, 6], ['the desert towns', -340, 28, -240, 140, 4, 6]],
};

/** half the inside of the models that stand askew somewhere, in metres */
const ASKEW = { lootalulu_dara_house: 2.8, lootalulu_dara_dome: 3.3 };

export function findHouses(world, area) {
  const w = world.get(area).world, near = new Map(), out = [];
  const over = (b, x, z) => x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2];
  for (const b of w.boxes) if (b.tag === 'editor' || b.tag === 'prop') for (let x = Math.floor(b.min[0]); x <= b.max[0]; x++) for (let z = Math.floor(b.min[2]); z <= b.max[2]; z++) { const k = x + ',' + z; (near.get(k) || near.set(k, []).get(k)).push(b); }
  /** metres from there to a wall, that way; 14: none */
  const wall = (x, y, z, dx, dz, most = 14, step = 0.25) => { for (let d = step; d < most; d += step) { const X = x + dx * d, Z = z + dz * d; if (w.near(X, Z).some((b) => b.tag !== 'trunk' && over(b, X, Z) && b.min[1] < y + 1.3 && b.max[1] > y + 1.3)) return d; } return 14; };
  for (const [name, x0, z0, x1, z1, y0, y1] of TOWNS[area] || []) {
    const cells = new Map();
    for (const [k, l] of near) {
      const [cx, cz] = k.split(',').map(Number), x = cx + 0.5, z = cz + 0.5; if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      const here = l.filter((b) => over(b, x, z));
      for (const h of new Set([w.terrainHeight(x, z), ...here.map((b) => b.max[1])])) {
        if (!(h >= y0 && h <= y1)) continue;
        const y = w.surfaceAt(x, z, h + 0.3).h; if (Math.abs(y - h) > 0.35 || world.blocked(area, x, y + 0.02, z, { r: 0.3 })) continue;
        if (!here.some((b) => b.min[1] > y + 1.7 && b.min[1] < y + 9)) continue;
        let walls = 0; for (let i = 0; i < 16; i++) if (wall(x, y, z, Math.sin(i * Math.PI / 8), Math.cos(i * Math.PI / 8)) < 14) walls++;
        if (walls >= 11) cells.set(`${cx},${cz},${Math.round(y / 2)}`, [cx, cz, y]);
      }
    }
    const seen = new Set();
    for (const [k, c] of cells) {
      if (seen.has(k)) continue;
      const room = [], todo = [[k, c]]; seen.add(k);
      while (todo.length) { const [q, [cx, cz]] = todo.pop(), at = cells.get(q), f = +q.split(',')[2]; room.push(at); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let e = -1; e <= 1; e++) { const n = `${cx + i},${cz + j},${f + e}`; if (cells.has(n) && !seen.has(n)) { seen.add(n); todo.push([n, cells.get(n)]); } } }
      if (room.length < 5) continue;
      const low = Math.min(...room.map((q) => q[2])), ground = room.filter((q) => q[2] < low + 1), X = ground.map((q) => q[0]), Z = ground.map((q) => q[1]), top = Math.max(...room.map((q) => q[2]));
      const R = [Math.min(...X), Math.min(...Z), Math.max(...X) + 1, Math.max(...Z) + 1];
      // each side goes on to the wall's inner face: what most of the room sees, or a doorway would count
      const reach = (list) => { const s = list.sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
      const mx = (R[0] + R[2]) / 2, mz = (R[1] + R[3]) / 2, y = low + 0.4;
      const side = (dx, dz) => { const L = []; for (let i = 1; i < 10; i++) { const u = i / 10, x = dx ? mx : R[0] + (R[2] - R[0]) * u, z = dz ? mz : R[1] + (R[3] - R[1]) * u, half = dx ? (R[2] - R[0]) / 2 : (R[3] - R[1]) / 2, d = wall(x + dx * (half - 0.5), y, z + dz * (half - 0.5), dx, dz, 3, 0.05); L.push(d >= 14 ? 0.5 : d); } return reach(L) - 0.5; };
      const at = (v) => Math.round(v * 10) / 10;
      out.push([at(R[0] - side(-1, 0)), at(R[1] - side(0, -1)), at(R[2] + side(1, 0)), at(R[3] + side(0, 1)), at(low - 0.5), at(top + 2.4)]);
    }
  }
  // houses that stand askew: their walls are made of steps, so they go by the model. The last number is how far they are turned
  const L = (world.get(area).meta.libraryObjects || []).filter((o) => ASKEW[o.lib] && Math.abs(Math.sin(2 * o.rotation[1])) > 0.1);
  for (const o of L) {
    const [x, y, z] = o.position, r = ASKEW[o.lib] * o.scale[0]; for (let i = out.length; i--;) { const h = out[i]; if (Math.hypot((h[0] + h[2]) / 2 - x, (h[1] + h[3]) / 2 - z) < 4) out.splice(i, 1); }
    const at = (v) => Math.round(v * 10) / 10; out.push([at(x - r), at(z - r), at(x + r), at(z + r), at(y - 0.5), at(y + 3.2), Math.round(o.rotation[1] * 100) / 100]);
  }
  return out.filter((h) => h[2] - h[0] > 2 && h[3] - h[1] > 2).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[4] - b[4]);
}

if (import.meta.main ?? process.argv[1]?.endsWith('find-houses.mjs')) {
  const game = loadGameModules().modules, keys = Object.keys(TOWNS), world = await createWorld({ game, startArea: keys[0], keys });
  for (const area of keys) {
    const L = findHouses(world, area), lines = []; let line = '   ';
    for (const h of L) { const t = ` [${h.join(', ')}],`; if (line.length + t.length > 170) { lines.push(line); line = '   '; } line += t; }
    console.log(`  ${area}: [   // ${L.length}\n${[...lines, line].join('\n')}\n  ],`);
  }
  process.exit(0);
}
