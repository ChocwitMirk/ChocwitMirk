// Every door, house, stairs, ladder, boat, depot and person of Lootalulu and Kyra can be walked to (L12).
// A walker fills the ground around each of them, over steps and slopes the hero can take, and joins what ways, doors between
// places and boats join. Whatever isn't on the same ground as the rest of the island is shut in, buried or out over the water.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules;
const W = await createWorld({ game, startArea: 'lootalulu', keys: ['lootalulu', 'newisland'] });
const HOUSES = game['app/view/house-interiors.js'].ENTERABLE;
const STEP = 0.3;     // metres between the spots that are tried
const UP = 0.55;      // the highest step
const OPEN = 3000;    // a piece of ground with this many spots (270 m2) is the island itself, or a big cave

function walker(key) {
  const w = W.get(key).world, seen = new Map(), size = [], parent = [];
  const find = (i) => { while (parent[i] !== i) i = parent[i]; return i; };
  const at = (x, z, y) => w.surfaceAt(x, z, y + UP).h;
  const free = (x, z, h) => Number.isFinite(h) && !w.isDeepWater(x, z, h) && !W.blocked(key, x, h + 0.02, z, { r: 0.26, soft: false });
  const known = (i, j, h) => {
    for (const d of [0, -1, 1]) { const v = seen.get(`${i},${j},${Math.round(h / 0.9) + d}`); if (v && Math.abs(v.h - h) < 0.25) return v; }
    return null;
  };
  const see = (i, j, h, id) => { seen.set(`${i},${j},${Math.round(h / 0.9)}`, { id, h }); };
  /** The piece of ground at a spot: 'main' for a big one, a number for a small one, null when nobody can stand there. */
  function ground(x, z, y) {
    const i0 = Math.round(x / STEP), j0 = Math.round(z / STEP), h0 = at(i0 * STEP, j0 * STEP, y);
    if (Math.abs(h0 - y) > 1.6 || !free(i0 * STEP, j0 * STEP, h0)) return null;
    const name = (id) => { id = find(id); return size[id] > OPEN ? 'main' : id; };
    const old = known(i0, j0, h0);
    if (old) return name(old.id);
    const id = parent.length, todo = [[i0, j0, h0]];
    parent.push(id); size.push(0); see(i0, j0, h0, id);
    while (todo.length) {
      const [i, j, h] = todo.pop();
      if (++size[find(id)] > OPEN) break;
      // the second four cross a gap of less than half a metre, as between two pieces of a pier
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
        const x2 = (i + a) * STEP, z2 = (j + b) * STEP, h2 = at(x2, z2, h);
        if (Math.abs(h2 - h) > UP || !free(x2, z2, h2)) continue;
        if (Math.abs(a + b) > 1 && !(at((i + a / 2) * STEP, (j + b / 2) * STEP, h) < h - UP)) continue;
        const there = known(i + a, j + b, h2);
        if (!there) { see(i + a, j + b, h2, id); todo.push([i + a, j + b, h2]); continue; }
        const f = find(there.id), g = find(id);
        if (f === g) continue;
        parent[f] = g; size[g] += size[f];
      }
    }
    return name(id);
  }
  /** The best ground within r metres. */
  const near = (x, z, y, r) => {
    let best = null;
    for (let a = -r; a <= r + 1e-6; a += STEP) for (let b = -r; b <= r + 1e-6; b += STEP) {
      if (Math.hypot(a, b) > r + 0.01) continue;
      const g = ground(x + a, z + b, y);
      if (g === 'main') return g;
      if (g != null && (best == null || size[find(g)] > size[find(best)])) best = g;
    }
    return best;
  };
  return { near, w };
}

/** What can't be reached: [name, ...]. */
function shutIn(key) {
  const M = W.get(key).meta, { near, w } = walker(key), spots = [], join = new Map();
  const find = (a) => { while (join.has(a)) a = join.get(a); return a; };
  const joined = (a, b) => { if (a == null || b == null) return; a = find(a); b = find(b); if (a !== b) { if (a === 'main') join.set(b, a); else join.set(a, b); } };
  const add = (name, g) => { spots.push([name, g]); return g; };
  const front = (d) => near(d.x + Math.sin(d.exit) * 1.5, d.z + Math.cos(d.exit) * 1.5, d.y, 0.3);

  for (const c of M.caveWays) joined(add(`${c.link} (top)`, near(c.a[0], c.a[1], c.a[2], 1.5)), add(`${c.link} (below)`, near(c.b[0], c.b[1], c.b[2], 1.5)));
  const links = new Map();
  for (const [link, name, g] of [...(M.doorways || []).map((d) => [d.link, `door to ${d.label}`, front(d)]),
    ...(M.ferries || []).map((f) => [f.link, `boat to ${f.place}`, near(f.x, f.z, f.y + 0.7, 1.5)])]) {
    add(name, g);
    if (links.has(link)) joined(links.get(link), g); else links.set(link, g);
  }
  for (const o of M.editorObjects) {
    if (!/^kit\.wall_(door|open)\./.test(o.assetId)) continue;
    const [x, y, z] = o.position, r = o.rotation[1] || 0;
    if ((M.doorways || []).some((d) => Math.hypot(d.x - x, d.z - z) < 0.3)) continue;
    // a kit.wall_door is a painted door in a closed wall: the game says it's locked (lockedDoor), so only its front counts
    for (const side of /wall_open/.test(o.assetId) ? [1, -1] : [1]) add(`${o.name} door at ${x}, ${z} (${side > 0 ? 'outside' : 'inside'})`, near(x + Math.sin(r) * 0.9 * side, z + Math.cos(r) * 0.9 * side, y, 0.3));
  }
  for (const o of [...M.editorObjects, ...(M.libraryObjects || [])]) {
    if (!HOUSES.has(o.lib || o.assetId)) continue;
    const [x, y, z] = o.position;
    // the floor is at a different height in every model: the highest ground a person can reach in the lowest 6 metres will do
    let g = null;
    for (const h of [0.1, 1, 2, 3, 4, 5, 6]) { const q = near(x, z, y + h, 1.8); if (q === 'main') { g = q; break; } g = g ?? q; }
    add(`${o.name} at ${x}, ${z}`, g);
  }
  for (const p of M.npcSpawns || []) add(p.npc, near(p.x, p.z, p.y, 1.5));
  for (const kind of ['sails', 'harbors', 'depots']) for (const p of M[kind] || []) add(`${kind} at ${p.x}, ${p.z}`, near(p.x, p.z, p.y ?? w.surfaceAt(p.x, p.z, 1e4).h, 1.8));
  return { tried: spots.length, shut: spots.filter(([, g]) => g == null || find(g) !== 'main').map(([n]) => n) };
}

for (const [key, least] of [['lootalulu', 110], ['newisland', 80]]) {
  test(`${key}: nothing is shut in, buried or out over the water`, () => {
    const { tried, shut } = shutIn(key);
    assert.deepEqual(shut, []);
    assert.ok(tried > least, `${tried} places tried`);
  });
}

test('an open door, a gateway and an archway let you through, and the wall beside them does not', () => {
  const M = W.get('lootalulu').meta, doors = M.editorObjects.filter((o) => /^kit\.wall_open\./.test(o.assetId));
  assert.ok(doors.length >= 20);
  for (const o of doors) {
    const [x, y, z] = o.position, r = o.rotation[1] || 0;
    assert.equal(W.blocked('lootalulu', x, y + 0.1, z, { r: 0.3, soft: false }), null, `the door at ${x}, ${z}`);
    assert.ok(W.blocked('lootalulu', x + Math.cos(r) * 0.8, y + 0.1, z - Math.sin(r) * 0.8, { r: 0.05, soft: false }), `the wall by the door at ${x}, ${z}`);
  }
});
