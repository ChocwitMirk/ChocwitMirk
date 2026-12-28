// L30: raiders get to a base from every side, round hills and through doors. Runs the game's own Raids and CreatureSim (the server
// and the page use the same ones) on a small made-up map, faster than real time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules();
const { CreatureSim } = modules['app/sim/creature-ai.js'];
const { World } = modules['app/sim/world.js'];
const { Build } = modules['app/game/build.js'];
const { Raids, RAID_TYPES } = modules['app/game/raids.js'];

const N = 161, X0 = -80, HALF = 1.5;
/** flat ground, or with `height(x, z)`; with a hut round (0, 0): three walls and a door on the side facing +z */
function map({ height = () => 0, tier = 'wood', door = 'door' } = {}) {
  const w = new World(), heights = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) heights[j * N + i] = height(X0 + i, X0 + j);
  w.setTerrain({ heights, n: N, x0: X0, z0: X0, cs: 1, waterLevel: -1000, seaLimit: -Infinity });
  w.plan = null;
  const C = new CreatureSim(); C.world = w;
  const pieces = [[0, HALF, 'z', door], [0, -HALF, 'z', 'wall'], [HALF, 0, 'x', 'wall'], [-HALF, 0, 'x', 'wall']].map(([x, z, across, kind]) => {
    const p = { kind, tier, x, y: 0, z, hp: 100, maxHp: 100 };
    const hx = across === 'z' ? HALF : 0.06, hz = across === 'z' ? 0.06 : HALF;
    p.box = { min: [x - hx, 0, z - hz], max: [x + hx, 3, z + hz] };
    w.boxes.push(p.box);
    return p;
  });
  const build = {
    pieces,
    nearestPiece(x, z, maxD = 3, ok = null) { let best = null, bd = maxD; for (const p of pieces) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd && (!ok || ok(p))) { bd = d; best = p; } } return best; },
    damage(p, dmg, how) { if (!Build.breakable(p, how.smasher || 0)) return 0; p.hp -= dmg; if (p.hp <= 0 && pieces.includes(p)) { pieces.splice(pieces.indexOf(p), 1); w.boxes.splice(w.boxes.indexOf(p.box), 1); } return dmg; },
    ignite(p) { if (p.fire) return false; p.fire = true; return true; },
  };
  return { w, C, build };
}
/** a raid of `type`; its raiders start at `spots` ([x, z]) */
function raid(M, type, spots, { chest = [], animals = [] } = {}) {
  const R = Object.create(Raids.prototype), at = { x: 0, z: 8 };
  R.ctx = {
    creatures: M.C, build: M.build, inv: { data: { chest, chestStack: {} }, chestCount: () => 1, changed() {} }, stash: () => at,
    farm: { animals, preyFor: (r, max) => animals.map((a) => ({ a, d: Math.hypot(a.r.x - r.x, a.r.z - r.z) })).filter((q) => !q.a.r.dead && q.d < max).sort((p, q) => p.d - q.d)[0]?.a || null, hurtAnimal(a, dmg) { a.r.hp -= dmg; if (a.r.hp <= 0) a.r.dead = true; } },
  };
  R.stole = 0; R.steal = (r) => { r.carrying = { id: 1, n: 1 }; R.stole++; };
  R.live = { T: RAID_TYPES[type], type, wave: 1, waves: 1, list: [], lost: { animals: 0, pieces: 0, damaged: 0 }, stolen: [], fled: 0, centre: { x: 0, z: 0 }, t: 0 };
  for (const [x, z] of spots) {
    const r = M.C.spawnData(RAID_TYPES[type].creature, x, z);
    Object.assign(r, { raid: R.live, provoked: true, aggro: true, exit: { x, z }, objective: (q, p, dt) => R.objective(q, p, dt) });
    R.live.list.push(r);
  }
  return R;
}
/** run until done() says yes; the time it took, or null */
function run(M, player, secs, done, dt = 0.05) { for (let t = 0; t < secs; t += dt) { M.C.update(dt, player); if (done()) return t; } return null; }
const ring = (n, d) => Array.from({ length: n }, (_, i) => [Math.sin(i / n * 2 * Math.PI) * d, Math.cos(i / n * 2 * Math.PI) * d]);
const you = (o = {}) => ({ x: 0, y: 0, z: 0, alive: true, hits: 0, onHit() { this.hits++; }, ...o });
const nobody = () => you({ x: 70, z: 70, alive: false });

test('raiders: every kind gets to what it wants from every side', () => {
  for (const [i, spot] of ring(8, 32).entries()) {
    const from = (type) => `${type} from side ${i + 1} of 8`;
    let M = map(), p = you(), R;
    raid(M, 'zombie', [spot]);
    assert.ok(run(M, p, 90, () => p.hits), from('zombie'));
    M = map(); R = raid(M, 'goblin', [spot], { chest: [1] });
    assert.ok(run(M, nobody(), 60, () => R.stole), from('goblin'));
    M = map(); R = raid(M, 'troll', [spot], { chest: [1] });
    assert.ok(run(M, nobody(), 60, () => R.stole), from('troll'));
    for (const type of ['cyclops', 'giant']) { M = map(); raid(M, type, [spot]); assert.ok(run(M, nobody(), 60, () => M.build.pieces.length < 4), from(type)); }
    M = map(); raid(M, 'fire', [spot]);
    assert.ok(run(M, nobody(), 60, () => M.build.pieces.some((q) => q.fire) || M.build.pieces.length < 4), from('fire'));
    M = map(); const hen = { r: { x: 5, z: -5, hp: 20, dead: false } };
    raid(M, 'wolf', [spot], { animals: [hen] });
    assert.ok(run(M, nobody(), 60, () => hen.r.dead), from('wolf'));
  }
});

test('raiders: solid walls keep zombies out, and they go for the door, not through it', () => {
  const inside = (r) => Math.abs(r.x) < HALF && Math.abs(r.z) < HALF;
  let M = map({ door: 'wall' }), R = raid(M, 'zombie', ring(5, 20)), p = you();
  assert.equal(run(M, p, 60, () => R.live.list.some(inside)), null, 'nobody gets through a wall');
  assert.equal(M.build.pieces.length, 4, 'and zombies can’t break wooden ones');
  M = map(); R = raid(M, 'zombie', ring(5, 20)); p = you();
  let early = false;
  assert.ok(run(M, p, 90, () => { early ||= M.build.pieces.length === 4 && R.live.list.some(inside); return R.live.list.some(inside); }), 'in at last');
  assert.ok(!early, 'only once the door was down');
  assert.equal(M.build.pieces.length, 3);
});

test('creatures: a fast one doesn’t step through a thin closed door', () => {
  const M = map(), z = HALF;
  for (const dt of [0.05, 0.1, 0.2]) {
    const wolf = M.C.spawnData('Wolf', 0, z + 0.4, Math.PI);
    for (let t = 0; t < 3; t += dt) { M.C.update(dt, you({ z: -0.5 })); assert.ok(!(Math.abs(wolf.x) < HALF && Math.abs(wolf.z) < HALF), `not at ${dt} s a step`); }
    M.C.list.length = 0;
  }
});

test('raiders: round a steep hill, not stuck behind it', () => {
  // a ridge 40 m wide, too steep to climb, right between the raiders and the hut
  const height = (x, z) => 8 * Math.max(0, Math.min(1, (5 - Math.abs(z + 20)) / 3)) * (Math.abs(x) < 20 ? 1 : Math.max(0, 1 - (Math.abs(x) - 20) / 3));
  const M = map({ height }), R = raid(M, 'cyclops', [[-4, -32], [0, -32], [5, -32]]);
  assert.ok(run(M, nobody(), 90, () => R.live.list.every((r) => Math.hypot(r.x, r.z) < 6)), 'all of them came');
});

test('raiders: a pen keeps them off your animals until they have broken into it, and they can’t break stone fences (F191)', () => {
  for (const type of ['wolf', 'zombie']) for (const tier of ['wood', 'stone']) {
    const M = map({ tier }); for (const p of M.build.pieces) { p.kind = 'fence'; p.box.max[1] = 1.15; }
    const hen = { r: { x: 0, y: 0, z: 1.1, hp: 20, dead: false } }, R = raid(M, type, ring(4, 12), { animals: [hen] }), whole = () => M.build.pieces.length === 4;
    let through = false;
    const died = run(M, nobody(), 120, () => { through ||= whole() && hen.r.hp < 20; return hen.r.dead; });
    assert.ok(!through, `${type}, ${tier}: not over the fence`);
    if (tier === 'stone') assert.equal(died, null, `${type}: stone holds`); else assert.ok(died, `${type}: in through the wood at last`);
    assert.ok(R.live.list.some((r) => Math.hypot(r.x, r.z) < 4), `${type}, ${tier}: they came`);
  }
});

test('raiders: when they can’t see you they still come to the house', () => {
  const M = map(), R = raid(M, 'zombie', [[30, 5]]);
  assert.ok(run(M, you({ alive: false }), 40, () => Math.hypot(R.live.list[0].x, R.live.list[0].z) < 6));
});

test('raiders: when you die they stay by the house until you come back to it or hit one of them (L72)', () => {
  const beach = { x: 36, z: 4 }, far = (R) => Math.max(...R.live.list.map((r) => Math.hypot(r.x, r.z)));
  for (const [how, spots] of [['at the house', ring(5, 5)], ['still coming', ring(5, 30)]]) {
    const M = map(), p = you(), R = raid(M, 'zombie', spots); let dead = false;
    Object.assign(R.ctx, { player: () => p, dead: () => dead });
    run(M, p, 3, () => false);
    // the death screen: you lie where you fell, then wake up at the beach
    R.fell(); dead = true; p.alive = false; run(M, p, 4.5, () => false);
    dead = false; p.alive = true; Object.assign(p, beach); p.hits = 0;
    const stands = M.build.pieces.length;
    run(M, p, 30, () => false);
    assert.equal(run(M, p, 120, () => p.hits || far(R) > 14), null, `${how}: nobody came after you`);
    assert.ok(M.build.pieces.length >= stands - 1, `${how}: and they don't pull the house down meanwhile`);
    // an old fire burning one of them is not you coming back; your arrow is
    M.C.onHitBy = (r, o, x, z) => R.struck(x, z);
    const z = R.live.list[0]; M.C.hit(z, 1, z.x, z.z, {});
    assert.equal(run(M, p, 15, () => p.hits), null, `${how}: a burn`);
    if (how === 'at the house') M.C.hit(z, 1, p.x, p.z, {}); else Object.assign(p, { x: 9, z: 9 });
    assert.ok(run(M, p, 60, () => p.hits), `${how}: they come for you again`);
  }
});

test('raiders: who wakes up in the bed of that house is back at once, and who has their house at the beach comes back by walking up to it (L72)', () => {
  const M = map(), p = you(), R = raid(M, 'zombie', [[6, 6]]);
  R.ctx.player = () => p;
  R.fell(); assert.equal(R._away(), false, 'in the bed');
  assert.equal(R.live.falls, 1); R.fell(); assert.equal(R.live.falls, 2, 'from here on the page wakes you in the temple, as the server does (F46, F191)');
  Object.assign(p, { x: 10, z: 0 }); R.fell(); assert.equal(R._away(), true, 'woke up 8 m from it');
  p.x = 8; assert.equal(R._away(), true); p.x = 5; assert.equal(R._away(), false);
  p.x = 30; assert.equal(R._away(), false, 'only a new death counts');
});

test('creatures: neither bite nor cast through a closed wall, only past a fence or through the open door', () => {
  const play = (M, kind, spot, p, secs = 60) => {
    const got = { bites: 0, spells: 0 };
    p.onHit = () => { got.bites++; }; p.onSpellHit = () => { got.spells++; };
    const r = M.C.spawnData(kind, ...spot); r.provoked = r.aggro = true;
    run(M, p, secs, () => false);
    return got;
  };
  for (const kind of ['Zombie', 'Dragon', 'Goblin', 'Skeleton']) for (const z of [0, 1.1]) assert.deepEqual(play(map({ tier: 'stone' }), kind, [0, 3], you({ z })), { bites: 0, spells: 0 }, `${kind}, you at ${z}`);
  const open = map({ tier: 'stone' }); open.w.boxes.splice(open.w.boxes.indexOf(open.build.pieces[0].box), 1);
  const a = play(open, 'Zombie', [0, 4], you());
  assert.ok(a.bites && a.spells, 'through the open door');
  const fence = map({ tier: 'stone' }); fence.build.pieces[0].box.max[1] = 1;
  assert.ok(play(fence, 'Zombie', [0, 4], you()).spells, 'a spell goes over a fence');
});

test('creatures: a blow or a crowd doesn’t push one through a closed door', () => {
  const inside = (r) => Math.abs(r.x) < HALF && Math.abs(r.z) < HALF;
  for (let k = 0; k < 40; k++) {
    const M = map({ tier: 'stone' }), z = HALF + 0.12 + (k % 7) * 0.05, x = (k % 10 - 5) * 0.2;
    const r = M.C.spawnData('Zombie', x, z), q = M.C.spawnData('Zombie', x, z + 0.02);
    if (k % 2) M.C.hit(r, 30, x, z + 1, { special: true });
    run(M, nobody(), 1.5, () => { assert.ok(!inside(r) && !inside(q), `number ${k}`); return false; });
  }
});

test('raids: the report says who won, and that they gave up when their time is up', () => {
  const over = (L) => {
    const M = map(), R = raid(M, 'zombie', []), said = [];
    Object.assign(R, { s: { reports: [], done: [] }, save() {}, spawnWave() { this.live.wave++; } });
    Object.assign(R.ctx, { area: () => 'homestead', report: (rep) => said.push(rep.outcome) });
    Object.assign(R.live, { killed: 0, nextWave: 0, ...L(M) });
    for (let t = 0; t < 40 && R.live; t++) { R.updateLive(1); for (const r of R.live?.list || []) if (r.carrying) r.dead = r.escaped = true; }
    return said;
  };
  const zombie = (M, o) => Object.assign(M.C.spawnData('Zombie', 20, 0), o);
  assert.deepEqual(over((M) => ({ list: [zombie(M, { dead: true })] })), ['won'], 'the last one fell');
  assert.deepEqual(over((M) => ({ list: [zombie(M)], t: 420 })), ['timeout'], 'time is up');
  assert.deepEqual(over((M) => ({ list: [zombie(M)], t: 420, waves: 3 })), ['timeout'], 'and no more of them come');
});

test('raids: the warning says what they want', () => {
  const { raidAim } = modules['app/game/raids.js'];
  assert.equal(raidAim('goblin'), 'They\'re after your chest.');
  assert.equal(raidAim('zombie', 'Anna'), 'They\'re after Anna.');
  for (const type of Object.keys(RAID_TYPES)) assert.match(raidAim(type), /^They .*your?\b.*\.$|^They're .*you.*\.$/);
});

test('creatures: none slips through the crack between a door and its frame', () => {
  const inside = (r) => Math.abs(r.x) < HALF && Math.abs(r.z) < HALF - 0.05;
  const M = map({ tier: 'stone' }), door = M.build.pieces[0].box, frame = (x0, x1) => M.w.boxes.push({ min: [x0, 0, HALF - 0.125], max: [x1, 3, HALF + 0.125] });
  Object.assign(door, { min: [-0.54, 0, HALF - 0.05], max: [0.54, 3, HALF + 0.05] }); frame(-HALF, -0.55); frame(0.55, HALF);
  const p = you({ x: -0.5 });
  for (let k = 0; k < 60; k++) {   // aimed at the crack from a bit of everywhere
    const r = M.C.spawnData('Zombie', -0.545 + (k % 11 - 5) * 0.004, HALF + 0.14 + (k % 5) * 0.1, Math.PI); r.aggro = r.provoked = true;
    run(M, p, 4, () => { assert.ok(!inside(r), `number ${k}`); return false; }, 0.02 + (k % 4) * 0.02);
    M.C.list.length = 0;
  }
});

test('raiders: one never starts beside the chest, also when the house is far from it (L95)', async () => {
  // it goes home to where it came from: one that came ashore 2 m from the chest was away with your things the moment it had them
  const { createWorld } = await import('../src/world/index.mjs');
  const W = await createWorld({ game: modules, keys: [], startArea: 'homestead' }), w = W.get('homestead').world;
  const chest = W.standSpot('homestead', -7.5, 12);   // hq.mjs HQ_HOUSE_CHEST
  for (const [x, z] of [[0, 0], [40, 0], [60, 0], [-60, 0], [0, 60], [0, 80]]) for (let turn = 0; turn < 24; turn++) {
    const R = Object.create(Raids.prototype), spots = [];
    R.ctx = { area: () => 'homestead', world: () => w, toast() {}, stash: () => chest, build: { pieces: [] }, creatures: { list: [], spawn: async (_, sx, sz) => { spots.push([sx, sz]); return {}; } } };
    R.live = { type: 'goblin', T: RAID_TYPES.goblin, wave: 0, waves: 1, per: 6, list: [], centre: { x: chest.x + x / 2, z: chest.z + z / 2 }, ang: turn / 24 * 2 * Math.PI };
    await R.spawnWave();
    assert.equal(spots.length, 6);
    for (const [sx, sz] of spots) assert.ok(Math.hypot(sx - chest.x, sz - chest.z) >= 14, `the house ${x}, ${z} from the chest: a raider starts ${Math.hypot(sx - chest.x, sz - chest.z).toFixed(1)} m from it`);
  }
});
