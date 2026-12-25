// Every way into the maps (L12, L23): every door, house, stairs, ladder, boat, depot, chest and person can be walked to from where
// you arrive, nobody can fall out of a map or walk off its end, and what isn't reached is written down here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { npcsIn } from '../src/npcs.mjs';
import { walk } from './reachable.mjs';

const game = loadGameModules().modules;
const W = await createWorld({ game, startArea: 'lootalulu' });
const HOUSES = game['app/view/house-interiors.js'].ENTERABLE;
const { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];

/** Everything somebody should be able to walk to that isn't: [name, ...] */
function shutIn(key, { near, w }) {
  const area = W.get(key), M = area.meta || {}, shut = [];
  let tried = 0;
  const add = (name, x, z, y, r) => { tried++; if (!near(x, z, y ?? w.surfaceAt(x, z, 1e4).h, r)) shut.push(name); };
  for (const j of area.jumps) for (const [end, s] of [['one', j.a], ['other', j.b]]) add(`way at ${s.x}, ${s.z} (${end} end)`, s.x, s.z, s.y, 1.5);
  for (const c of M.caveWays || []) { add(`${c.link} (top)`, c.a[0], c.a[1], c.a[2], 1.5); if (c.b) add(`${c.link} (below)`, c.b[0], c.b[1], c.b[2], 1.5); }
  for (const d of M.doorways || []) add(`door to ${d.label}`, d.x + Math.sin(d.exit) * 1.5, d.z + Math.cos(d.exit) * 1.5, d.y, 0.6);
  for (const f of M.ferries || []) add(`boat to ${f.place}`, f.x, f.z, f.y + 0.7, 1.5);
  for (const o of M.editorObjects || []) {
    if (!/^kit\.wall_(door|open)\./.test(o.assetId)) continue;
    const [x, y, z] = o.position, r = o.rotation[1] || 0;
    if ((M.doorways || []).some((d) => Math.hypot(d.x - x, d.z - z) < 0.3)) continue;
    // a kit.wall_door is a painted door in a closed wall: the game says it's locked (lockedDoor), so only its front counts
    for (const side of /wall_open/.test(o.assetId) ? [1, -1] : [1]) add(`${o.name} door at ${x}, ${z} (${side > 0 ? 'outside' : 'inside'})`, x + Math.sin(r) * 0.9 * side, z + Math.cos(r) * 0.9 * side, y, 0.6);
  }
  for (const o of [...(M.editorObjects || []), ...(M.libraryObjects || [])]) {
    if (!HOUSES.has(o.lib || o.assetId)) continue;
    const [x, y, z] = o.position;
    // the floor is at a different height in every model: any ground a person can reach in the lowest 6 metres will do
    tried++;
    if (![0.1, 1, 2, 3, 4, 5, 6].some((h) => near(x, z, y + h, 1.8))) shut.push(`${o.name} at ${x}, ${z}`);
  }
  for (const [name, p] of npcsIn({ world: W, game }, key)) for (const q of [p, ...(p.also || [])]) add(name, q.x, q.z, q.y, 2.5);
  for (const kind of ['sails', 'harbors', 'depots']) for (const p of M[kind] || []) add(`${kind} at ${p.x}, ${p.z}`, p.x, p.z, p.y, 1.8);
  for (const c of M.questChests || []) add(`chest at ${c[0]}, ${c[1]}`, c[0], c[1], c[2], 1.8);
  // creatures: somewhere in their ring
  for (const s of M.spawns || []) {
    if (!s.pos) continue;
    const [x, y, z] = s.pos, ring = [[0, 0]];
    for (let k = 0; k < 16; k++) ring.push([Math.cos(k * 0.785) * s.r * (k < 8 ? 0.4 : 0.8), Math.sin(k * 0.785) * s.r * (k < 8 ? 0.4 : 0.8)]);
    tried++;
    if (!ring.some(([a, b]) => [y - 3, y, y + 3].some((h) => near(x + a, z + b, h, 2)))) shut.push(`${s.creature} at ${x}, ${z}`);
  }
  return { tried, shut };
}

/** The game's own hero walks and jumps at some of the edges: [where he fell out of the map, ...] */
function falls(key, { edges, at, w }, most) {
  const out = [], seen = new Set(), list = edges.filter(([x, y, z]) => { const k = [x, y, z].map((v) => Math.round(v / 2.5)).join(); return !seen.has(k) && seen.add(k); });
  for (let n = 0; n < list.length; n += Math.max(1, Math.floor(list.length / most))) {
    const [x, y, z, a, b] = list[n], X = x - a * 0.9, Z = z - b * 0.9, h = at(X, Z, y);
    if (!(Math.abs(h - y) < 1) || W.blocked(key, X, h + 0.02, Z, { r: 0.3, soft: false })) continue;
    for (const jump of [false, true]) {
      const c = new Controller(w, MOVE), way = Math.atan2(a, b) + (n % 3 - 1) * 0.7;
      c.reset({ x: X, y: h + 0.02, z: Z }, 0);
      for (let i = 0; i < 80; i++) c.step({ moveX: Math.sin(way), moveZ: Math.cos(way), gait: 'sprint', jumpPressed: jump && i % 30 === 0, jumpHeld: jump && i % 30 < 15 }, 1 / 30);
      // whoever falls out of the map is set down in the middle of it again, far from here
      if (!(c.pos.y > y - 40) || Math.hypot(c.pos.x - x, c.pos.z - z) > 60) out.push(`${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  return out;
}

// what nobody can walk to, on purpose
const APART = {
  island: ['The Oracle'],                  // on the hill that's too steep to walk up: you build your way up to her
  lootalulu: ['Scorpion at 385, 40', 'Cyclops at 330, 170', 'Giant Spider at 250, 60', 'Bear at -330, 152', 'Bear at -262, 234'],     // on top of steep hills
  newisland: ['Goblin at 129.2, -212.8'],  // the same
};
for (const [key, least] of [['lootalulu', 300], ['newisland', 200], ['island', 40], ['homestead', 5], ['underwater', 0]]) {
  test(`${key}: everything can be walked to, and nobody falls out of the map`, () => {
    const R = walk(W, game, key), { tried, shut } = shutIn(key, R);
    assert.deepEqual(shut, APART[key] || []);
    assert.ok(tried >= least, `${tried} places tried`);
    assert.deepEqual(R.off, [], 'the ground goes on past the end of the map');
    assert.deepEqual(falls(key, R, 250), []);
  });
}

test('you can walk to every place to dive, and the page lets you dive there too (F81)', () => {
  const { Diving, spotsFor, HOME_DIVE_AREA } = game['app/game/diving.js'];
  for (const key of ['lootalulu', 'newisland', 'island']) {
    const { near, w } = walk(W, game, key), dives = W.get(key).trips.filter((t) => t.to === 'underwater');
    assert.ok(dives.length, `somewhere to dive on ${key}`);
    const areas = W.get(key).meta.diveAreas?.length ? W.get(key).meta.diveAreas : [HOME_DIVE_AREA];
    const page = Object.assign(Object.create(Diving.prototype), { world: w, spots: spotsFor(w, key) });
    for (const D of areas) {
      let spots = 0, inPage = 0;
      for (let x = D.x - 50; x <= D.x + 50; x++) for (let z = D.z - 50; z <= D.z + 50; z++) {
        const p = { x, y: w.terrainHeight(x, z), z };
        if (p.y < w.waterLevel - 0.9 || !dives.some((t) => t.at(p)) || !near(x, z, p.y, 0.8)) continue;
        spots++; if (page.spotAt(p)) inPage++;
      }
      assert.ok(spots >= 20 && inPage >= 20, `${key} at ${D.x}, ${D.z}: ${spots} places by the server, ${inPage} by the page`);
    }
  }
});

test('the old mainland: nobody falls out of it or walks off its end, and no ladder lets you out inside a hill', () => {
  // no ship sails there any more, so what can't be reached there is only counted (server/handoff/L23.md)
  const R = walk(W, game, 'rookgaard');
  assert.deepEqual(R.off, []);
  assert.deepEqual(falls('rookgaard', R, 700), []);
  assert.ok(R.spots > 300000, `${R.spots} spots walked`);
});

test('an open door, a gateway and an archway let you through, and the wall beside them does not', () => {
  const M = W.get('lootalulu').meta, doors = M.editorObjects.filter((o) => /^kit\.wall_open\./.test(o.assetId));
  assert.ok(doors.length >= 20);
  for (const o of doors) {
    const [x, y, z] = o.position, r = o.rotation[1] || 0;
    assert.equal(W.blocked('lootalulu', x, y + 0.1, z, { r: 0.3, soft: false }), null, `the door at ${x}, ${z}`);
    assert.ok(W.blocked('lootalulu', x + Math.cos(r) * 0.8, y + 0.1, z - Math.sin(r) * 0.8, { r: 0.05, soft: false }), `the wall by the door at ${x}, ${z}`);
  }
});
