// Every way into the maps (L12, L23): every door, house, stairs, ladder, boat, depot, chest and person can be walked to from where
// you arrive, nobody can fall out of a map or walk off its end, and what isn't reached is written down here.
// Walking over a big map takes half a minute, so every test that needs it is in this file, one map after the other: put yours
// beside the others of its map and ask walked(map) (L193).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { npcsIn } from '../src/npcs.mjs';
import { supplySpot } from '../src/airdrops.mjs';
import { STEPS, landing, onFoot } from '../tools/drop-ground.mjs';
import { walk } from './reachable.mjs';

const game = loadGameModules().modules;
const W = await createWorld({ game, startArea: 'lootalulu' });
const HOUSES = game['app/view/house-interiors.js'].ENTERABLE;
const { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];

const H = game['app/game/town-hunts.js'], { MAP_PLACES } = game['app/data/npcs.js'], FIRES = game['app/game/inventory.js'].COOK_FIRES;
const { dropGround } = game['app/game/drop-ground.js'], page = fs.readFileSync(GAME_PAGE, 'utf8');

const steps = new Map();
/** forget the steps on the other maps: they hold a lot of memory */
const only = (key) => { for (const w of steps.keys()) if (w !== W.get(key).world) steps.delete(w); };
const walked = (key) => { only(key); return walk(W, game, key, steps); };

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
const reach = (key, least) => test(`${key}: everything can be walked to, and nobody falls out of the map`, () => {
  const R = walked(key), { tried, shut } = shutIn(key, R);
  assert.deepEqual(shut, APART[key] || []);
  assert.ok(tried >= least, `${tried} places tried`);
  assert.deepEqual(R.off, [], 'the ground goes on past the end of the map');
  assert.deepEqual(falls(key, R, 250), []);
});

const diving = (key) => test(`${key}: you can walk to every place to dive, and the page lets you dive there too (F81)`, () => {
  const { Diving, spotsFor, HOME_DIVE_AREA } = game['app/game/diving.js'];
  const { near, w } = walked(key), dives = W.get(key).trips.filter((t) => t.to === 'underwater');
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
});

/** the places CM's supply drops come down (tools/drop-ground.mjs) */
const drops = (key) => test(`${key}: every supply drop lands where players can walk`, () => {
  only(key);
  const foot = onFoot(W, game, key, steps), spots = dropGround(key), shut = [];
  let gone = 0;
  for (const [x, z] of spots) {
    const y = landing(W, game, key, x, z);
    if (y === null) gone++; else if (!foot.near(x, z, y, 1)) shut.push(`${x}, ${z}`);
  }
  const again = 'the map has changed: run server/tools/drop-ground.mjs';
  assert.deepEqual(shut, [], `nobody can walk there now; ${again}`);
  assert.ok(spots.length > 100 && gone < spots.length / 10, `${gone} of ${spots.length} spots are built over; ${again}`);
  const on = new Set(spots.map(String)), used = new Set();
  for (let k = 0; k < 300; k++) { const d = supplySpot({ game, world: W, db: { kv: { get: (_, d) => d } } }, key, 0, k); assert.ok(d && on.has(`${d.x},${d.z}`)); used.add(`${d.x},${d.z}`); }
  assert.ok(used.size > 80, `${used.size} different places in 300 drops`);
});

// ---- Lootalulu
reach('lootalulu', 300);
diving('lootalulu');
drops('lootalulu');

test('the fires on Lootalulu and the places the strong creatures moved to can be walked to', () => {
  const { near, w } = walked('lootalulu');
  for (const [x, z] of [...FIRES.lootalulu, [100, -200], [-320, 170], [-290, 200], [400, 0]]) assert.ok(near(x, z, w.surfaceAt(x, z, 1e4).h, 2), `${x}, ${z}`);
});

test('the graveyard is an island: the tunnel from the desert is the way there', () => {
  const at = npcsIn({ world: W, game }, 'lootalulu').get('Kadir the Blade'), A = W.get('lootalulu'), G = H.TOWN_HUNTS.graveyard, hole = A.jumps.find((j) => Math.hypot(j.a.x - G.x, j.a.z - G.z) < 2), crypt = A.jumps.find((j) => j.a.x > G.there[0] && j.a.x < G.there[1] && j.a.z > G.there[2] && j.a.z < G.there[3]);
  assert.ok(hole && crypt); assert.ok(Math.abs(at.x - G.x - 105) < 8 && Math.abs(G.z - at.z - 125) < 8, `${at.x - G.x} west, ${G.z - at.z} south`);
  assert.ok(Math.abs(Math.hypot(crypt.b.x - hole.b.x, crypt.b.z - hole.b.z) - 160) < 12 && crypt.b.x > hole.b.x && crypt.b.z > hole.b.z, 'south-east');
  const live = (type) => game['app/game/map-spawns.js'].mapSpawnList({ areaKey: 'lootalulu', ...A }).filter((s) => s.type === type && s.pos[0] > G.there[0] && s.pos[2] > G.there[2] && s.pos[2] < G.there[3]).reduce((n, s) => n + s.count, 0);
  assert.equal(live('Skeleton'), 5); assert.equal(live('Zombie'), 4); assert.equal(live('Necromancer'), 1);
  // on foot from the hole to the stairs in the crypt and to the graves; and without the hole there is no way
  const grave = [(G.there[0] + G.there[1]) / 2 - 8, 302], y = A.world.surfaceAt(...grave, 50).h, all = A.jumps.slice();
  try {
    A.jumps.length = 0; A.jumps.push(...all.filter((j) => j !== crypt)); const down = walked('lootalulu'); assert.ok(down.near(crypt.b.x, crypt.b.z, crypt.b.y, 2)); assert.ok(!down.near(...grave, y, 1.5));
    A.jumps.length = 0; A.jumps.push(...all.filter((j) => j !== hole)); assert.ok(!walked('lootalulu').near(...grave, y, 1.5));
  } finally { A.jumps.length = 0; A.jumps.push(...all); }
});

test('P13: scorpions and hyaenas live where Kadir says', () => {
  const at = npcsIn({ world: W, game }, 'lootalulu').get('Kadir the Blade'), Q = H.TOWN_HUNTS.desert, { near } = walked('lootalulu'), L = game['app/game/map-spawns.js'].mapSpawnList({ areaKey: 'lootalulu', ...W.get('lootalulu') });
  assert.ok(Math.abs(at.x - Q.x - 140) < 8 && Q.z > at.z); assert.ok(near(Q.x, Q.z, W.get('lootalulu').world.surfaceAt(Q.x, Q.z, 1e4).h, 3));
  const of = (type, x, z, r) => L.filter((s) => s.type === type && s.pos[1] > 0 && Math.hypot(s.pos[0] - x, s.pos[2] - z) < r).map((s) => { assert.ok(near(s.pos[0], s.pos[2], s.pos[1], 3), `you can walk to ${s.pos}`); return [s.count, s.pos[0], s.pos[2]]; });
  const [sc] = of('Scorpion', Q.x, Q.z, Q.near), [hy] = of('Hyaena', Q.x, Q.z, Q.near); assert.deepEqual([sc[0], hy[0]], [5, 5]); assert.ok(Math.abs(hy[2] - sc[2] - 50) < 5);
  const [h2] = of('Hyaena', at.x, at.z, 70); assert.equal(h2[0], 3); assert.ok(h2[2] - at.z > 45 && Math.abs(Math.hypot(h2[1] - at.x, h2[2] - at.z) - 55) < 4);
  const camp = L.filter((s) => /^Minotaur/.test(s.type) && Math.hypot(s.pos[0] - 300, s.pos[2] - 95) < 5); assert.ok(camp.length && Math.abs(at.x - camp[0].pos[0] - 105) < 6);
});

// ---- Kyra
reach('newisland', 200);
diving('newisland');
drops('newisland');

test('you can walk to the captain and to the pirates\' chest', () => {
  const { near } = walked('newisland'), { x, z } = game['app/game/old-helmet.js'].OLD_HELMET, c = W.standSpot('newisland', x, z, { maxR: 6 });
  assert.ok(near(c.x, c.z, c.y, 1.8));
  // L198: six stand in the camp and 25 are wanted, so Gully names the four at the south end too
  const row = game['app/game/old-helmet.js'].helmetRow({ level: 30, L: {}, data: { oldHelmet: { s: 1, k: {} } } })[2];
  assert.match(row, /south end of the island, 170 metres from the camp: two more Marauders keep to the west side and two more Cutthroats to the east side/);
  for (const [type, side] of [['Pirate Marauder', -1], ['Pirate Cutthroat', 1]]) {
    const far = game['app/game/map-spawns.js'].mapSpawnList({ areaKey: 'newisland', ...W.get('newisland') }).filter((s) => s.type === type && Math.hypot(s.pos[0] - x, s.pos[2] - z) > 60);
    assert.deepEqual(far.map((s) => s.count), [2], type); const [[fx, fy, fz]] = far.map((s) => s.pos);
    assert.ok(Math.abs(Math.hypot(fx - x, fz - z) - 170) <= 10 && fz - z > 140 && (fx - x) * side > 50, type); assert.ok(near(fx, fz, fy, 3), `you can walk to the ${type}`);
  }
});

test('the way to the pirates\' ship is the way there', () => {
  const at = npcsIn({ world: W, game }, 'newisland').get('First Mate Gully'), A = W.get('newisland'), P = H.TOWN_HUNTS.ship, camp = game['app/game/old-helmet.js'].OLD_HELMET, piers = A.jumps.map((j) => j.a);
  for (const by of P.by) assert.ok(piers.some((p) => Math.hypot(p.x - by.x, p.z - by.z) < 2), by.name);
  assert.ok(Math.abs(at.z - P.by[2].z - 500) < 20); assert.ok(Math.abs(Math.hypot(camp.x - P.x, camp.z - P.z) - 90) < 5 && P.x < camp.x);
  const L = game['app/game/map-spawns.js'].mapSpawnList({ areaKey: 'newisland', ...A }), live = (type) => L.filter((s) => s.type === type && Math.hypot(s.pos[0] - P.x, s.pos[2] - P.z) < 25), { near } = walked('newisland');
  assert.equal(live('Pirate Corsair').reduce((n, s) => n + s.count, 0), 7); assert.equal(live('Pirate Buccaneer').reduce((n, s) => n + s.count, 0), 2);
  for (const s of [...live('Pirate Corsair'), ...live('Pirate Buccaneer')]) assert.ok(near(s.pos[0], s.pos[2], s.pos[1], 2), `you can walk to ${s.pos}`);
  // where each boat puts you ashore the corner box names the next one
  const names = (x, z) => P.by.find(({ from: f }) => x > f[0] && x < f[1] && z > f[2] && z < f[3])?.name || 'the ship';
  const to = (from) => A.jumps.find((j) => Math.hypot(j.a.x - from.x, j.a.z - from.z) < 2).b;
  assert.equal(names(at.x, at.z), 'the giant turtle, on the north shore'); const b1 = to(P.by[2]); assert.equal(names(b1.x, b1.z), 'the turtle ferry'); const b2 = to(P.by[0]); assert.equal(names(b2.x, b2.z), 'the boat to Pirate Island'); const b3 = to(P.by[1]); assert.equal(names(b3.x, b3.z), 'the ship');
});

test('F225: the way to the turtles is the way there, and enough of them live there', () => {
  const A = W.get('newisland'), Q = H.TOWN_HUNTS.turtles, pier = MAP_PLACES.find(([, n]) => n === 'Turtle pier'), giant = A.jumps.find((j) => Math.hypot(j.a.x - Q.by[1].x, j.a.z - Q.by[1].z) < 2), ferry = A.jumps.find((j) => Math.hypot(j.a.x - 422, j.a.z + 188) < 2), boat = A.jumps.find((j) => Math.hypot(j.b.x - Q.by[0].x, j.b.z - Q.by[0].z) < 2);
  assert.ok(giant && ferry && boat); assert.equal(pier[0], 'newisland'); assert.ok(Math.hypot(pier[2][0] - giant.a.x, pier[2][1] - giant.a.z) < 2);
  const { near } = walked('newisland'), [x0, x1, z0, z1] = Q.there, on = (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
  assert.ok(near(giant.a.x, giant.a.z, giant.a.y, 4), 'you can walk to the pier'); assert.ok(on(giant.b) && on(ferry.a) && on(ferry.b) && on(boat.a), 'both islands'); assert.ok(!on(boat.b) && !on(giant.a));
  const L = game['app/game/map-spawns.js'].mapSpawnList({ areaKey: 'newisland', ...A }), first = (s) => s.pos[2] < -150, live = (type, f) => L.filter((s) => s.type === type && on({ x: s.pos[0], z: s.pos[2] }) && f(s)).reduce((n, s) => { assert.ok(near(s.pos[0], s.pos[2], s.pos[1], 3), `you can walk to ${s.pos}`); return n + s.count; }, 0);
  assert.equal(live('Tortoise', first), 5); assert.equal(live('Toad', first), 5); assert.equal(live('Tortoise', (s) => !first(s)), 5); assert.equal(live('Toad', (s) => !first(s)), 3); assert.equal(live('Thornback Tortoise', () => true), 3);
  // the corner box: first the pier, nothing more on the islands, and back from Pirate Island by its boat
  const code = page.slice(page.indexOf('function townHuntWay() {'), page.indexOf('function stepWay(task) {'));
  const at = (x, z) => new Function('inv', 'areaKey', 'ctrl', 'wayTo', 'townHuntPlace', `${code}; return townHuntWay();`)({ data: { townHunts: { turtles: { s: 1, k: {} } } } }, 'newisland', { pos: { x, y: 3, z } }, (p) => `${p.x},${p.z}`, H.huntPlace);
  assert.equal(at(71, 226), ' · first to the giant turtle, on the north shore, 87,-274'); assert.equal(at(giant.b.x, giant.b.z), ''); assert.equal(at(ferry.b.x, ferry.b.z), ''); assert.equal(at(352, 131), ' · first to the boat off Pirate Island, 427,50');
});

test('P13: the way to the rotworm cave can be walked as Anhur tells it, and 18 rotworms live there', () => {
  const at = npcsIn({ world: W, game }, 'newisland').get('Anhur the Sentinel'), A = W.get('newisland'), Q = H.TOWN_HUNTS.rotworms, w = A.world, [, rat, shore] = Q.by, mouth = Object.values(A.meta.caveWays).find((c) => c.link === 'ni-rotworm-cave').a;
  assert.ok(Math.hypot(mouth[0] - Q.x, mouth[1] - Q.z) < 2); assert.ok(Math.abs(at.z - rat.z - 180) < 15 && Math.abs(rat.x - shore.x - 300) < 10 && Math.abs(Q.z - shore.z - 370) < 10);
  const { stepHeight: UP, maxSlopeDeg } = game['app/sim/config.js'].MOVE;
  // on foot, no further than `wide` from the straight line
  const leg = (from, to, wide) => { const Q0 = [[Math.round(from.x), Math.round(from.z), w.surfaceAt(from.x, from.z, 50).h]], seen = new Set(), L = Math.hypot(to.x - from.x, to.z - from.z); for (let q = 0; q < Q0.length; q++) { const [x, z, y] = Q0[q]; if (Math.hypot(x - to.x, z - to.z) < 6) return true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const X = x + a, Z = z + b, k = `${X},${Z}`; if (seen.has(k) || Math.abs((X - from.x) * (to.z - from.z) - (Z - from.z) * (to.x - from.x)) / L > wide) continue;
    const s = w.surfaceAt(X, Z, y + UP); if (Math.abs(s.h - y) > 1 || s.slope > maxSlopeDeg * Math.PI / 180 || w.isDeepWater(X, Z, s.h) || W.blocked('newisland', X, s.h + 0.02, Z, { r: 0.3, soft: false })) continue; seen.add(k); Q0.push([X, Z, s.h]); } } return false; };
  assert.ok(leg({ x: -215, z: -40 }, rat, 25), 'north'); assert.ok(leg(rat, shore, 30), 'west along the shore'); assert.ok(leg(shore, { x: Q.x, z: Q.z + 3 }, 45), 'south along the coast'); assert.ok(leg({ x: Q.x, z: Q.z + 3 }, shore, 45), 'and back');
  const { near } = walked('newisland'), worms = game['app/game/map-spawns.js'].mapSpawnList({ areaKey: 'newisland', ...A }).filter((s) => s.type === 'Rotworm' && Math.hypot(s.pos[0] - Q.x, s.pos[2] - Q.z) < 60);
  assert.equal(worms.reduce((n, s) => n + s.count, 0), 18); for (const s of worms) assert.ok(near(s.pos[0], s.pos[2], s.pos[1], 3), `you can walk to ${s.pos}`);
});

// ---- the starter islands, Settler's Isle, under the sea
reach('island', 40);
diving('island');
drops('island');
reach('homestead', 5);
drops('homestead');
reach('underwater', 0);

// ---- the old mainland
test('the old mainland: nobody falls out of it or walks off its end, and no ladder lets you out inside a hill', () => {
  // no ship sails there any more, so what can't be reached there is only counted (server/handoff/L23.md)
  const R = walked('rookgaard');
  assert.deepEqual(R.off, []);
  assert.deepEqual(falls('rookgaard', R, 700), []);
  assert.ok(R.spots > 300000, `${R.spots} spots walked`);
});

drops('rookgaard');

test('an open door, a gateway and an archway let you through, and the wall beside them does not', () => {
  const M = W.get('lootalulu').meta, doors = M.editorObjects.filter((o) => /^kit\.wall_open\./.test(o.assetId));
  assert.ok(doors.length >= 20);
  for (const o of doors) {
    const [x, y, z] = o.position, r = o.rotation[1] || 0;
    assert.equal(W.blocked('lootalulu', x, y + 0.1, z, { r: 0.3, soft: false }), null, `the door at ${x}, ${z}`);
    assert.ok(W.blocked('lootalulu', x + Math.cos(r) * 0.8, y + 0.1, z - Math.sin(r) * 0.8, { r: 0.05, soft: false }), `the wall by the door at ${x}, ${z}`);
  }
});
