// L96: calm creatures more than 45 m from everybody think in every second tick, for the time of both. Nothing a player can see may change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import * as creatures from '../src/creatures.mjs';

const game = loadGameModules().modules, world = await createWorld({ game, startArea: 'rookgaard', keys: ['rookgaard'] });
const Sim = creatures.fastSim(game['app/sim/creature-ai.js'].CreatureSim);
/** the same without turns: everybody thinks in every tick */
class Always extends Sim { turnOf(r, dt) { return dt; } _alone() { return false; } }

const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function rolled(seed, fn) { const was = Math.random; Math.random = dice(seed); try { return fn(); } finally { Math.random = was; } }
const flat = { surfaceAt: () => ({ h: 0 }), near: () => [], terrainHeight: () => 0, isDeepWater: () => false };
function sim(S, w = flat) { const C = new S(); C.world = w; C.cullDist = 100; C.step = 0.05; C.playerRunSpeed = 5; C.others = []; return C; }
let nid = 1;
const add = (C, kind, x, z, y) => { const r = C.spawnData(kind, x, z, 0, y); r.nid = nid++; return r; };
const you = (x, z, more) => ({ x, y: 0, z, alive: true, onHit() {}, onSpellHit() {}, ...more });
/** in how many of the next n ticks did it think? */
function thinks(C, r, n = 20) { let k = 0; const was = C._behave; C._behave = function (q, ...a) { if (q === r) k++; return was.call(this, q, ...a); }; for (let i = 0; i < n; i++) C.update(0.05, C.others[0]); C._behave = was; return k; }

test('far and calm: every second tick, half of them in each, and no time is lost', () => {
  const C = sim(Sim), far = Array.from({ length: 40 }, (_, i) => add(C, 'Rat', 60 + i % 8, i)), t0 = far.map((r) => r.t);
  C.others = [you(0, 0)];
  const per = []; const was = C._behave; let k = 0; C._behave = function (...a) { k++; return was.apply(this, a); };
  for (let i = 0; i < 100; i++) { k = 0; C.update(0.05, C.others[0]); per.push(k); }
  assert.deepEqual([...new Set(per)], [20]);
  far.forEach((r, i) => assert.ok(Math.abs(r.t - t0[i] - 5) < 0.051, `${r.t - t0[i]} of 5 seconds`));
});

test('near somebody, hunting, hurt, stunned, burning, or somebody\'s: every tick, at once', () => {
  const C = sim(Sim), p = you(0, 0);
  C.others = [p, you(-500, 0)];
  const r = add(C, 'Wolf', 60, 0);
  assert.equal(thinks(C, r), 10);
  p.x = r.x - 44; assert.equal(thinks(C, r), 20, 'you came near');
  p.x = 0; C.others[1].x = r.x; C.others[1].z = 40; assert.equal(thinks(C, r), 20, 'somebody else did');
  C.others[1].x = -500; assert.equal(thinks(C, r), 10, 'and left');
  for (const [what, begin, end] of [
    ['hurt', () => C.hit(r, 1, 0, 0, { blockArmor: false })], ['stuns', () => { r.aggro = false; C.stun(r, 5); }],
    ['burns', () => { r.stunUntil = 0; r.stunStars = null; r.aggro = false; C.burn(r, 10); }], ['raider', () => { r.burn = null; r.raid = true; }], ['pet', () => { r.raid = false; r.friend = true; r.friendUntil = Infinity; }],
  ]) {
    begin();
    C.update(0.05, p); assert.equal(r.turn, 0.05, what);
    C.update(0.05, p); assert.equal(r.turn, 0.05, what);
  }
});

test('with everybody near, every creature does exactly what it did without turns', () => {
  const w = world.get('rookgaard').world, { plan } = creatures.spawnPlan(game, world.get('rookgaard')), at = plan.find((s) => !s.inCave && plan.filter((q) => Math.hypot(q.x - s.x, q.z - s.z) < 18).length > 5);
  const play = (S) => rolled(9, () => {
    const C = sim(S, w), told = []; nid = 1;
    for (const s of plan) if (Math.hypot(s.x - at.x, s.z - at.z) < 18) for (let k = 0; k < 12; k++) add(C, s.kind, s.x + k * 0.3, s.z, s.y ?? null);
    C.others = [you(at.x, at.z, { y: w.terrainHeight(at.x, at.z) })];
    for (let i = 0; i < 400; i++) { C.update(0.05, C.others[0]); if (i % 10 === 0) told.push(C.list.map((r) => [r.x, r.y, r.z, r.yaw, r.wait].join()).join(' ')); }
    return { told, n: C.list.length, most: Math.max(...C.list.map((r) => Math.hypot(r.x - at.x, r.z - at.z))) };
  });
  const a = play(Always), b = play(Sim);
  assert.ok(a.n > 60 && a.most < 45, `${a.n} creatures, at most ${a.most} m away`);
  assert.deepEqual(b.told, a.told);
});

test('far ones wander as far, as fast and as smoothly as before, as a player 5 times a second hears it', () => {
  const play = (S) => rolled(4, () => {
    const C = sim(S); nid = 1;
    for (let i = 0; i < 400; i++) add(C, ['Rat', 'Wolf', 'Deer', 'Troll'][i % 4], 60 + (i % 20) * 8, (i / 20 | 0) * 8 - 80);
    C.others = [you(0, 0), you(300, 0)];
    C.cullDist = 1000;
    let way = 0, turned = 0, moving = 0, jump = 0, n = 0;
    let last = C.list.map((r) => [r.x, r.z, r.yaw]);
    for (let i = 1; i <= 2400; i++) {
      C.update(0.05, C.others[0]);
      if (i % 4) continue;
      C.list.forEach((r, k) => { const d = Math.hypot(r.x - last[k][0], r.z - last[k][1]); way += d; jump = Math.max(jump, d); moving += d > 0.01; turned += Math.abs(Math.atan2(Math.sin(r.yaw - last[k][2]), Math.cos(r.yaw - last[k][2]))); n++; last[k] = [r.x, r.z, r.yaw]; });
    }
    return { way: way / n, moving: moving / n, turned: turned / n, jump, spread: C.list.reduce((a, r) => a + Math.hypot(r.x - r.origin.x, r.z - r.origin.z), 0) / C.list.length };
  });
  const a = play(Always), b = play(Sim);
  for (const k of ['way', 'moving', 'turned', 'spread']) assert.ok(Math.abs(b[k] / a[k] - 1) < 0.08, `${k}: ${b[k]}, it was ${a[k]}`);
  assert.ok(b.jump < a.jump * 1.1 + 0.01, `the longest step between two messages: ${b.jump}, it was ${a.jump}`);
  if (process.env.SHOW) console.log(a, b);
});
