// L73: shots up and down slopes, on roofs and in caves. What the page does with a shot is cut out of its main script; how it
// all plays was measured in the real page (handoff/L73.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { clearShot, tooSteep } from '../src/arrows.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), game = loadGameModules().modules;
const cut = (name) => { const at = page.indexOf(`\nfunction ${name}(`); assert.ok(at > 0, name); return page.slice(at, page.indexOf('\n}\n', at) + 3); };
const run = (name, more = {}) => vm.runInNewContext(`${cut(name)}\n${name}`, { Math, NaN, Infinity, ...more });

test('an arrow hits the body it flies through, also steeply up or down', () => {
  const meets = run('meetsBody'), c = { x: 0, z: 0 }, at = (a, b) => meets(a, b, c, 0.5, 0, 2), p = (x, y, z = 0) => ({ x, y, z });
  assert.ok(Math.abs(at(p(-2, 1), p(2, 1)) - 0.375) < 1e-6, 'level: at its edge');
  assert.equal(at(p(-2, 1, 0.6), p(2, 1, 0.6)), 2, 'beside it');
  assert.equal(at(p(-2, 2.1), p(2, 2.1)), 2, 'over it');
  // down onto its feet: by its middle the arrow would be in the ground. Up through its chest: by then it is over its head
  assert.ok(at(p(-1.4, 3), p(0.2, -1)) < 1);
  assert.ok(at(p(-1.2, -1), p(0.4, 5)) < 1);
  assert.ok(at(p(0, 4), p(0, 1)) < 1, 'straight down'); assert.equal(at(p(0.7, 4), p(0.7, 1)), 2);
  assert.equal(at(p(-2, 1), p(-1, 1)), 2, 'not there yet');
});

test('a shot lands on what is under it, not on the floor or lintel over it, nor on the hill over a cave', async () => {
  const { world } = (await createWorld({ game, keys: ['lootalulu'] })).get('lootalulu');
  const below = (x, z, y) => game['app/sim/combat-rules.js'].groundBelow(world, x, z, y);
  let x = -30, z = 30; while (world.surfaceAt(x, z, 99).h !== world.terrainHeight(x, z)) x += 3;   // nothing built there
  const h = world.terrainHeight(x, z);
  world.addBox(x - 2, h + 2.4, z - 2, x + 2, h + 2.65, z + 2, { color: 'none', tag: 'build' });
  assert.equal(world.surfaceAt(x, z, h + 1.8 + 1).h, h + 2.65, 'what it took for the ground before');
  assert.ok(Math.abs(below(x, z, h + 1.8) - h) < 0.01); assert.equal(below(x, z, h + 3), h + 2.65);
  let caves = 0;
  for (let i = -100; i < 100 && caves < 5; i += 3) for (let j = -100; j < 100 && caves < 5; j += 3) {
    const top = world.terrainHeight(i, j), f = world.caves?.floorBelow(i, j, top - 4);
    if (!Number.isFinite(f) || f === null || top - f < 6 || !world.isUnder(i, j, f + 1)) continue;
    caves++; assert.ok(below(i, j, f + 1.3) <= f + 1.3, `${i} ${j}`);
  }
  assert.equal(caves, 5);
  assert.match(cut('traceRay'), /COMBAT_RULES\.aimAlong\(/); assert.match(String(game['app/sim/combat-rules.js'].aimAlong), /groundBelow\(/);
  for (const name of ['updateSpears', 'updateStones', 'updateArrows']) { assert.match(cut(name), /groundBelow\(/, name); assert.doesNotMatch(cut(name), /ground = world\.terrainHeight/, name); }
});

test('the server takes a steep shot that is near enough and in sight', () => {
  let wall = false;
  const ctx = { game, world: { hidden: () => wall } }, session = { area: 'island', pos: { x: 0, y: 0, z: 0 } }, troll = (y, d = 3) => ({ x: d, y, z: 0, radius: 0.4, height: 2 });
  const no = (r, far) => tooSteep(ctx, session, r, Math.hypot(r.x, r.z), far);
  assert.equal(no(troll(7), 8), false); assert.equal(no(troll(-7), 8), false);
  assert.equal(no(troll(12), 8), true, 'too far'); assert.equal(no(troll(-30), 16), true);
  wall = true; assert.equal(no(troll(7), 8), true, 'a floor between'); assert.equal(no(troll(5), 8), false, 'the shot itself looks for walls there');
  // the same numbers in the page
  assert.match(page, /const SHOT_RISE = 6;/); assert.match(page, /crosshair\(SPEAR\.range \+ 6\)/);
});

test('L79: from a rock you hit the head that shows over its edge, and nothing that is out of sight', async () => {
  const W = await createWorld({ game, keys: ['lootalulu'] }), { world } = W.get('lootalulu');
  const x = 0, z = 0, y = world.terrainHeight(x, z) + 40;   // up in the air, away from everything else
  world.addBox(x - 1.7, y - 3, z - 1.7, x + 1.7, y, z + 1.7, { color: 'none', tag: 'editor' });
  const ctx = { game, world: W }, session = { area: 'lootalulu', pos: { x, y, z } }, below = (d, down, height) => ({ x, z: z + d, y: y - down, height, radius: 0.36 });
  // right against the rock, its head 5 cm under the edge: all you see is what the page lets an arrow hit over its head
  assert.equal(clearShot(ctx, session, below(1.72, 1.69, 1.64)), true);
  assert.equal(clearShot(ctx, session, below(1.72, 1.84, 1.64)), false, '20 cm under it: hidden by the rock');
  assert.equal(clearShot(ctx, session, below(4, 2.4, 1.64)), true, 'further off: all of it shows');
  // the page's side of it
  assert.match(cut('updateArrows'), /top = c\.y \+ f \+ Math\.max\(c\.height \|\| 0, \(\(c\.hitH \|\| 0\.3\) - f\) \* 2\) \+ 0\.1;/);
});

test('M23: a shot at a hovering bird counts where the bird is drawn, not on the ground under it', () => {
  const box = vm.createContext({ Math }); vm.runInContext(cut('hovers') + cut('atHeight'), box);
  const T = game['app/data/creature-types.js'].CREATURE_TYPES, hit = (c, y) => box.atHeight(c, y, c.height);
  const gull = { type: T.Seagull, y: 5, height: 0.36 }, hen = { type: T.Chicken, y: 5, height: 0.5 };
  assert.equal(hit(gull, 5 + 1.5), true, 'at its body'); assert.equal(hit(gull, 5.2), false, 'under it'); assert.equal(hit(gull, 7.2), false, 'over it');
  assert.equal(hit(hen, 5.2), true); assert.equal(hit(hen, 6.5), false);
  assert.equal(hit({ ...gull, poly: {} }, 5.2), true, 'turned into a chicken it walks');
  assert.equal(box.hovers({ ...gull, dead: true, deadT: 1 }), 0, 'its body lies on the ground');
  for (const name of ['traceRay', 'updateSpears', 'updateStones', 'updateSeenShots']) assert.match(cut(name), /atHeight\(c, /, name);
});

test('M23: a body beside a fence lies on the ground, not halfway up the fence', () => {
  const at = page.indexOf('\n  _settleBody(r, dt) {'), settle = vm.runInNewContext(`({${page.slice(at, page.indexOf('\n  }\n', at) + 4)}})`, { Math })._settleBody;
  const fence = (x) => x > 0.2 && x < 0.5, sim = { ground: (x) => (fence(x) ? 1.1 : 0), solidAt: (x, z, y) => (fence(x) && y < 0.7 ? {} : null), _deep: () => false };
  const r = { x: 0, y: 0, z: 0, yaw: 0, radius: 0.2, deadT: 1, root: { rotation: { x: 0, z: 0 } } };
  for (let i = 0; i < 60; i++) settle.call(sim, r, 0.05);
  assert.ok(Math.abs(r.y) < 0.01, `y ${r.y}`); assert.ok(Math.abs(r.root.rotation.z) < 0.01);
});

test('M27: what is written over a creature is written over where it hovers, not over the ground under it', () => {
  const low = page.split('\n').filter((l) => /spellFx\.text\(\{[^}]*\by: (\w+)\.y \+ \(\1\.height/.test(l)).map((l) => l.trim().slice(0, 140));
  assert.deepEqual(low, [], 'add hovers(c) to the height');
});

test('M27: a spear stays in the body of a Wasp in the air, and lower in one on the ground', () => {
  class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } }
  const code = cut('stickSpear'), line = code.split('\n').filter((l) => /const dir = |const P = /.test(l)).join('\n').replace('S.v.clone().normalize()', '0');
  const at = (c, y) => vm.runInNewContext(`${cut('hovers')}\n(() => { ${line}\n return P.y; })()`, { c, S: { p: { y } , v: 0 }, THREE: { Vector3: V }, Math });
  const wasp = { x: 0, y: 2, z: 0, height: 0.8, type: { float: 0.9 } };
  assert.ok(Math.abs(at(wasp, 3.3) - 3.3) < 1e-9, 'where it hit'); assert.ok(at(wasp, 2) >= 2.9 + 0.2 - 1e-9, 'never under it');
  assert.ok(at({ ...wasp, type: {} }, 3.3) <= 2.8, 'one that walks');
});
