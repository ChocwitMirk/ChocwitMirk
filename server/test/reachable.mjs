// Where a player can walk on a map: from the arrival spot over steps and slopes the hero can take, through holes, ladders,
// doors between places and boats. Used by reach.test.mjs.
const GRID = 0.3;     // metres between the spots that are tried
const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const LEAP = 2;       // spots at a time: the walk remembers every second one, which is enough to find it again

/** The ladders, grates and trapdoors of the old mainland: where they let you out (levelWay, floorSpot and changeFloor in the game's main script) */
function ladders(w) {
  const LV = w.levels, all = LV ? LV.trans : [], out = [];
  for (const t of all) {
    if (t.type !== 'use-up' && t.type !== 'use-down') continue;
    const up = t.type === 'use-up', z = t.z + (up ? -1 : 1), y0 = LV.fy(z), ty = t.ty + (up ? 1 : 0), busy = new Set(all.filter((q) => q.z === z && q.type !== 'up').map((q) => `${q.tx},${q.ty}`));
    const spots = [];
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) spots.push([a * a + b * b + (busy.has(`${t.tx + a},${ty + b}`) ? 0.5 : 0), LV.wx(t.tx + a), LV.wx(ty + b)]);
    const to = spots.sort((p, q) => p[0] - q[0]).map(([, x, zz]) => ({ x, z: zz, y: w.surfaceAt(x, zz, y0 + (z === 7 ? 3 : 0.6)).h })).find(({ x, y, z: zz }) => {
      if (!(y > -Infinity) || (z === 7 && w.terrainHeight(x, zz) > y + 0.5) || (z === 7 ? y < -1.2 || y > 4 || w.isDeepWater(x, zz) : Math.abs(y - y0) > 0.7)) return false;
      return !w.near(x, zz).some((b) => b.tag !== 'ceiling' && x >= b.min[0] - 0.3 && x <= b.max[0] + 0.3 && zz >= b.min[2] - 0.3 && zz <= b.max[2] + 0.3 && b.min[1] < y + 1.6 && b.max[1] > y + 0.45);
    });
    out.push({ oneWay: true, name: `${t.name} at ${t.x}, ${t.zz}, floor ${t.z}`, a: { x: t.x, y: t.y, z: t.zz, r: 1.7, dy: 1.6 }, b: to || null });
  }
  return out;
}

/**
 * W: createWorld()'s. Returns { near(x, z, y, r), at(x, z, y), ways, edges, off, spots, w }
 *   ways    the area's jumps and ladders ({ a, b, name }; b is null where there's no room to come out)
 *   edges   [x, y, z, a, b]: here (x, z) there is nothing to stand on beside a spot you can walk to, going (a, b)
 *   off     spots beyond the end of the map
 *
 * steps: a Map() of yours, for more than one walk over the same map, say from another start or without one of its ways: where
 * each step leads is remembered there and only looked at once. A second walk takes 3 seconds instead of 30. Nothing on the
 * map may change in between (its jumps may), and it holds 200 MB for a big map: clear() it when you are done with the map.
 */
export function walk(W, game, key, steps = null) {
  const area = W.get(key), w = area.world, { stepHeight: UP, maxSlopeDeg, radius } = game['app/sim/config.js'].MOVE;
  const STEEP = maxSlopeDeg * Math.PI / 180, BANK = 52 * Math.PI / 180;      // the water's edge may be a little steeper (controller.js shoreLip)
  // spots found: a Map for every strip of 64, because one Map can't hold a whole mainland
  const strips = new Map(), code = (j, h) => (j + 20000) * 2000 + Math.floor(h * 4) + 800;
  const strip = (i) => strips.get(i >> 6) || strips.set(i >> 6, new Map()).get(i >> 6), get = (i, j, h, d) => strip(i).get(((i & 63) * 40000 * 2000) + code(j, h) + d);
  let spots = 0;
  const been = steps && (steps.get(w) || steps.set(w, new Map()).get(w)), mem = (i) => been.get(i >> 6) || been.set(i >> 6, new Map()).get(i >> 6);
  const holes = [], off = [], T = w.terrain, edge = T && T.n ? { x0: T.x0, z0: T.z0, x1: T.x0 + (T.n - 1) * T.cs, z1: T.z0 + (T.n - 1) * T.cs } : null;
  const inside = (x, z) => !edge || (x >= edge.x0 && x <= edge.x1 && z >= edge.z0 && z <= edge.z1);
  const keep = (i, j, h) => { strip(i).set(((i & 63) * 40000 * 2000) + code(j, h), h); spots++; };
  const C = w.caves, land = !!w.terrain?.heights;
  /** a hillside in front of you, higher than a step, unless you are under the ground already or walk into a cave (blockTerrain) */
  const wall = (x, z, y, under) => land && !under && w.terrainHeight(x, z) > y + UP + 0.02 && !(C && C.inBox(x, z) && C.carve(x, y + 1, z) < 0);
  /** the height you'd stand at coming from height y, or -Infinity where you'd slide off */
  const at = (x, z, y, under = !!w.isUnder?.(x, z, y + 0.5), wide = true) => {
    if (wall(x, z, y, under)) return -Infinity;
    let { h, slope, src } = w.surfaceAt(x, z, y + UP);
    if (wide && h < y - UP) ({ h, slope, src } = w.groundUnder(x, z, radius, y + UP));      // your feet are wider than the gap between two planks
    const pool = w.inSwimZone?.(x, z) ? w.waterAt(x, z) : undefined;
    if (pool !== undefined && h < pool - 0.4 && y > pool - 2) return pool - 0.4;      // swimming, inside the buoys
    if (slope <= STEEP) return h;
    const wl = src?.kind === 'terrain' && slope < BANK ? w.waterAt(x, z) : undefined;
    return wl !== undefined && h < wl + 0.8 ? h : -Infinity;
  };
  const deep = (x, z, h) => w.isDeepWater(x, z, h) && w.isDeepWater(x, z + 0.15, h) && w.isDeepWater(x + 0.15, z, h);      // not between two planks
  const free = (x, z, h) => Number.isFinite(h) && (!deep(x, z, h) || !!w.inSwimZone?.(x, z) || !!w.isUnder?.(x, z, h + 0.5)) && !W.blocked(key, x, h + 0.02, z, { r: 0.26, soft: false });
  const known = (i, j, h) => [0, -1, 1].some((d) => Math.abs((get(i, j, h, d) ?? Infinity) - h) < 0.25);
  /** where one step from this spot leads, in all four directions: { h, to: [the height there, or -Infinity], holes, off } */
  function from(i, j, h) {
    const out = { h, to: [-Infinity, -Infinity, -Infinity, -Infinity], holes: null, off: null }, under = !!w.isUnder?.(i * GRID, j * GRID, h + 0.5);
    for (const [n, [a, b]] of WAYS.entries()) {
      const i2 = i + a * LEAP, j2 = j + b * LEAP;
      let g = at(i2 * GRID, j2 * GRID, h, under, false), k = LEAP + 1;
      // not in one go: in short steps, for steep stairs
      if (Math.abs(g - h) > UP || !free(i2 * GRID, j2 * GRID, g)) for (g = h, k = 0.5; k <= LEAP; k += 0.5) {
        const x2 = (i + a * k) * GRID, z2 = (j + b * k) * GRID, h2 = at(x2, z2, g, under);
        if (Math.abs(h2 - g) > UP || !free(x2, z2, h2)) {
          if (h2 < g && !wall(x2, z2, g, under) && !W.blocked(key, x2, g + 0.02, z2, { r: 0.26, soft: false })) {
            if (w.surfaceAt(x2, z2, g + UP).h === -Infinity) (out.holes ||= []).push([x2, g, z2, a, b]);
          }
          break;
        }
        g = h2;
      }
      if (k <= LEAP) continue;
      if (!inside(i2 * GRID, j2 * GRID)) (out.off ||= []).push([i2 * GRID, g, j2 * GRID]); else out.to[n] = g;
    }
    return out;
  }
  /** walk on from here */
  function go(x, y, z) {
    let i0 = Math.round(x / GRID), j0 = Math.round(z / GRID); i0 -= i0 % LEAP; j0 -= j0 % LEAP;
    // the free spots next to it: the nearest, and those hardly farther away
    const todo = [], next = [];
    for (let a = -6; a <= 6; a += LEAP) for (let b = -6; b <= 6; b += LEAP) {
      const i = i0 + a, j = j0 + b, h = at(i * GRID, j * GRID, y + 0.6);
      if (Math.abs(h - y) < 1.6 && free(i * GRID, j * GRID, h)) next.push([Math.hypot(i * GRID - x, j * GRID - z), i, j, h]);
    }
    const best = Math.min(...next.map((p) => p[0]));
    for (const [d, i, j, h] of next) if (d < best + 0.5 && !known(i, j, h)) { keep(i, j, h); todo.push([i, j, h]); }
    while (todo.length) {
      const [i, j, h] = todo.pop(), id = ((i & 63) * 40000 * 2000) + code(j, h), M = been && mem(i);
      let there = M?.get(id);
      if (there?.h !== h) { there = from(i, j, h); M?.set(id, there); }
      if (there.holes) holes.push(...there.holes);
      if (there.off) off.push(...there.off);
      WAYS.forEach(([a, b], n) => {
        const g = there.to[n], i2 = i + a * LEAP, j2 = j + b * LEAP;
        if (g > -Infinity && !known(i2, j2, g)) { keep(i2, j2, g); todo.push([i2, j2, g]); }
      });
    }
  }
  /** can you stand within r metres of it? dy: how much higher or lower */
  const seen = (x, z, y, r, dy = 1.6) => {
    for (let i = Math.ceil((x - r) / GRID / LEAP) * LEAP; i * GRID <= x + r; i += LEAP) for (let j = Math.ceil((z - r) / GRID / LEAP) * LEAP; j * GRID <= z + r; j += LEAP) {
      if (Math.hypot(i * GRID - x, j * GRID - z) > r) continue;
      for (let d = -Math.ceil(dy * 4); d <= dy * 4 + 1; d++) { const h = get(i, j, y, d); if (h !== undefined && Math.abs(h - y) < dy) return true; }
    }
    return false;
  };
  /** the same, looked at more closely: through a narrow doorway from there to a spot that was walked to */
  const near = (x, z, y, r) => {
    if (seen(x, z, y, r)) return true;
    const mine = new Set(), todo = [], see = (i, j, h) => { const k = `${i},${j},${Math.round(h * 2)}`; if (!mine.has(k)) { mine.add(k); todo.push([i, j, h]); } };
    const i0 = Math.round(x / GRID), j0 = Math.round(z / GRID), R = Math.ceil(r / GRID);
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) {
      const X = (i0 + a) * GRID, Z = (j0 + b) * GRID, h = at(X, Z, y + 0.6);
      if (Math.hypot(X - x, Z - z) <= r && Math.abs(h - y) < 1.6 && free(X, Z, h)) see(i0 + a, j0 + b, h);
    }
    while (todo.length && mine.size < 3000) {
      const [i, j, h] = todo.pop();
      if (seen(i * GRID, j * GRID, h, 0.31, 0.3)) return true;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = (i + a) * GRID, Z = (j + b) * GRID, h2 = at(X, Z, h);
        if (Math.abs(h2 - h) <= UP && free(X, Z, h2)) see(i + a, j + b, h2);
      }
    }
    return false;
  };
  const start = W.spawnPoint(key); go(start.x, start.y, start.z);
  const ways = [...area.jumps, ...ladders(w)], used = new Set(), is = (s) => seen(s.x, s.z, s.y, s.r, s.dy);
  for (let more = true; more;) {
    more = false;
    for (const j of ways) for (const [here, to, way] of [[j.a, j.b, 'there'], ...(j.oneWay ? [] : [[j.b, j.a, 'back']])]) {
      const id = `${ways.indexOf(j)} ${way}`;
      if (used.has(id) || !to || !is(here)) continue;
      used.add(id); go(to.x, to.y, to.z); more = true;
    }
  }
  return { near, at, ways, off, edges: holes, w, spots };
}
