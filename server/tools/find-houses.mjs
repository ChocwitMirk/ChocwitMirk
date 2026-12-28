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

/** F159: where the sign hangs on a model with an awning, a lantern, a shop sign or a low roof by its door, which the server doesn't know: right of its middle, above its
 *  floor and in front of its middle, in metres, looking out of its door */
const SPOTS = {
  lootalulu_carlin_house: [-1, 2, 2.41], lootalulu_carlin_hall: [1.3, 2, 3.31], lootalulu_svarg_hut: [-1.48, 2.35, 2.97], lootalulu_svarg_longhouse: [-0.08, 3.5, 6.47],
  lootalulu_dara_house: [-0.3, 2.5, 3.09], lootalulu_dara_dome: [0, 2.5, 3.5],
};
/** how far beside the door it hangs elsewhere: Venore's awnings and lanterns reach further */
const BESIDE = { Venore: 1.05 };

/** the safety signs: for every house, beside each doorway that somebody can walk through. [x, y, z, the way it faces], y in the middle of the sign; a fifth number: it stands on a post.
 *  A house without an open door gets none, so nobody runs to a shut one (F146) */
export function findSigns(world, area, houses) {
  const w = world.get(area).world, out = [], r2 = (v) => Math.round(v * 100) / 100;
  const free = (x, y, z, r = 0.3) => !world.blocked(area, x, y, z, { r });
  const solid = (x, y, z) => w.near(x, z).some((b) => b.tag !== 'trunk' && x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2] && b.min[1] < y && b.max[1] > y);
  const models = (world.get(area).meta.libraryObjects || []).filter((o) => SPOTS[o.lib]);
  for (const h of houses) {
    const mx = (h[0] + h[2]) / 2, mz = (h[1] + h[3]) / 2, hx = (h[2] - h[0]) / 2, hz = (h[3] - h[1]) / 2, c = Math.cos(h[6] || 0), s = Math.sin(h[6] || 0), y0 = h[4] + 0.5;
    const at = (X, Z) => [mx + X * c + Z * s, mz - X * s + Z * c];              // from the house's own frame to the map (houseAt turns the other way)
    // An awning or an upper floor that juts out makes the house reach past its front wall (whoever stands under it is safe). The doors and signs go by the wall (F159)
    const SIDES = [[0, 1, hx, hz], [0, -1, hx, hz], [1, 0, hz, hx], [-1, 0, hz, hx]], out4 = SIDES.map(([ox, oz, half, reach]) => {
      const L = []; let n = 0;
      for (let u = -half + 0.3; u < half - 0.29; u += 0.3) { n++; for (let q = 0.6; q > -1.9; q -= 0.05) { const [x, z] = at(ox * (reach + q) + (ox ? 0 : u), oz * (reach + q) + (ox ? u : 0)); if (solid(x, y0 + 1.3, z)) { L.push(q); break; } } }
      L.sort((a, b) => a - b); const q = L[L.length >> 1]; return L.length > n * 0.4 && q < 0 ? reach + q - 0.2 : reach;
    });
    const doors = [];
    for (const low of [false, true]) if (!doors.length) for (const [i, [ox, oz]] of SIDES.entries()) {
      const reach = out4[i], [from, to] = ox ? [-out4[1], out4[0]] : [-out4[3], out4[2]];
      const p = (u, d) => at(ox * (reach + d) + (ox ? 0 : u), oz * (reach + d) + (ox ? u : 0));
      /** can one walk from 0.7 m inside to 1.3 m outside there? */
      const open = (u) => { let y = y0; for (let d = -0.7; d <= 1.31; d += 0.1) { const [x, z] = p(u, d), g = w.surfaceAt(x, z, y + 0.65).h; if (g - y > 0.65 || y - g > 1.2 || !free(x, g + 0.02, z)) return false; y = g; } return true; };
      /** a low door over a sill, as in Svargrond's longhouse: by the steps that the server lets a player take */
      const tight = (u) => { let [x, z] = p(u, -0.7), at = { x, y: w.surfaceAt(x, z, y0 + 0.45).h, z }; for (let d = -0.5; d <= 1.6; d += 0.2) { [x, z] = p(u, d); const to = [w.surfaceAt(x, z, at.y + 0.6).h, at.y].map((y) => ({ x, y, z })).find((q) => !world.step(area, at, q)); if (!to) return false; at = to; } return true; };
      const runs = [];
      let run = null;
      for (let u = from + 0.3; u <= to - 0.29; u += 0.1) { if ((low ? tight : open)(u)) { if (!run) runs.push(run = [u, u]); run[1] = u; } else run = null; }
      for (const [a, b] of runs) doors.push({ ox, oz, a: a - 0.3, b: b + 0.3, w: b - a, p });
    }
    doors.sort((a, b) => b.w - a.w);
    const model = doors.length && models.find((o) => Math.hypot(o.position[0] - mx, o.position[2] - mz) < 3 && Math.abs(o.position[1] - y0) < 2);
    if (model) {
      const [u, up, q] = SPOTS[model.lib], [x, y, z] = model.position, t = model.rotation[1], k = model.scale[0], d = doors[0];
      out.push(Object.assign([r2(x + (u * Math.cos(t) + q * Math.sin(t)) * k), r2(y + up * k), r2(z + (q * Math.cos(t) - u * Math.sin(t)) * k), r2(t)], { hung: false, house: h, door: d.p((d.a + d.b) / 2, 1.3), wide: d.w }));
      continue;
    }
    const beside = BESIDE[(TOWNS[area].find(([, x0, z0, x1, z1]) => mx > x0 && mx < x1 && mz > z0 && mz < z1) || [])[0]] || 0.6;
    for (const d of doors.slice(0, 2)) {
      const face = Math.atan2(...[at(d.ox, d.oz)].map(([x, z]) => [x - mx, z - mz])[0]);
      // the outer face of the wall there at that height: coming from outside. null: no wall
      const wall = (u, y) => { for (let q = 1.2; q > -0.1; q -= 0.02) { const [x, z] = d.p(u, q); if (solid(x, y, z)) return q; } return null; };
      const fits = (u, y) => { const L = [-0.26, 0, 0.26].flatMap((i) => [-0.3, 0, 0.3].map((j) => wall(u + i, y + j))); return L.every((q) => q !== null && q < 1.1) && Math.max(...L) - Math.min(...L) < 0.12 ? Math.max(...L) : null; };
      const M = (d.a + d.b) / 2, tries = [[d.b + beside, 2], [d.a - beside, 2], [d.b + 0.5, 2], [d.a - 0.5, 2], [d.b + 0.8, 2], [d.a - 0.8, 2], [d.b + 0.4, 1.7], [d.a - 0.4, 1.7], [M, 2.75], [M, 2.5], [M, 3], [d.b + 1.1, 2], [d.a - 1.1, 2]];
      const hit = tries.map(([u, y]) => [u, y, fits(u, y0 + y)]).find((q) => q[2] !== null);
      const [u, y, q] = hit || [d.b + 0.45, 2, 0.25], [x, z] = d.p(u, q + 0.05);
      const foot = hit ? [] : [r2(w.surfaceAt(x, z, y0 + 0.5).h)];               // no wall there: it stands on a post, from this height up
      out.push(Object.assign([r2(x), r2(y0 + y), r2(z), r2(face), ...foot], { hung: !hit, house: h, door: d.p(M, 1.3), wide: d.w }));
    }
  }
  return out;
}

if (import.meta.main ?? process.argv[1]?.endsWith('find-houses.mjs')) {
  const game = loadGameModules().modules, keys = Object.keys(TOWNS), world = await createWorld({ game, startArea: keys[0], keys });
  for (const area of keys) {
    const L = findHouses(world, area), lines = []; let line = '   ';
    for (const h of L) { const t = ` [${h.join(', ')}],`; if (line.length + t.length > 170) { lines.push(line); line = '   '; } line += t; }
    console.log(`  ${area}: [   // ${L.length}\n${[...lines, line].join('\n')}\n  ],`);
    const S = findSigns(world, area, L); lines.length = 0; line = '   ';
    for (const g of S) { const t = ` [${g.join(', ')}],`; if (line.length + t.length > 170) { lines.push(line); line = '   '; } line += t; }
    console.log(`  signs, ${area}: [   // ${S.length} at ${new Set(S.map((g) => g.house)).size} houses, ${S.filter((g) => g.hung).length} with no wall found beside the door\n${[...lines, line].join('\n')}\n  ],`);
  }
  process.exit(0);
}
