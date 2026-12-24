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

test('raiders: when they can’t see you they still come to the house', () => {
  const M = map(), R = raid(M, 'zombie', [[30, 5]]);
  assert.ok(run(M, you({ alive: false }), 40, () => Math.hypot(R.live.list[0].x, R.live.list[0].z) < 6));
});
