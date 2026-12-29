// Creatures and the stairs of a town: they rise 3.5 m over 2 m, steeper than any hill a creature walks on, so a hunter used to
// stop halfway up and walk on the spot. After you, and on the way home, it takes them; strolling about it stays off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules();
const { CreatureSim } = modules['app/sim/creature-ai.js'];
const { World } = modules['app/sim/world.js'];
const UP = 3.5;

/** flat ground, and an upper floor from z = 2 on, with stairs up to it (z 0 to 2) */
function house() {
  const w = new World(), N = 129;
  w.setTerrain({ heights: new Float32Array(N * N), n: N, x0: -64, z0: -64, cs: 1, waterLevel: -1000, seaLimit: -Infinity });
  w.addRamp({ x0: -1, x1: 1, z0: 0, z1: 2, base: 0, rise: UP, axis: 'z', dir: 1, color: 'none', tag: 'stairs' }).stairs = true;
  w.addBox(-6, UP - 0.2, 2, 6, UP, 14, { color: 'none', tag: 'floor' });
  const C = new CreatureSim(); C.world = w;
  return C;
}
const run = (C, player, secs, each) => { for (let t = 0; t < secs; t += 0.05) { C.update(0.05, player); if (each && each()) return true; } return false; };
const upstairs = { x: 0, y: UP, z: 6, alive: true }, downstairs = { x: 0, y: 0, z: -4, alive: true };
const near = (r, p) => Math.abs(r.y - p.y) < 0.5 && Math.hypot(r.x - p.x, r.z - p.z) < 1.8 + r.radius;

for (const kind of ['Orc', 'Rat', 'Minotaur']) {
  test(`${kind}: follows you up the stairs and down again`, () => {
    const C = house(), r = C.spawnData(kind, 0, -3, 0, 0);
    r.hp = r.maxHp = 1e6; r.aggro = true; C.onBite = () => {};
    assert.ok(run(C, upstairs, 15, () => near(r, upstairs)), `it is at ${[r.x, r.y, r.z].map((v) => v.toFixed(1))}`);
    r.aggro = true;
    assert.ok(run(C, downstairs, 15, () => near(r, downstairs)), `it is at ${[r.x, r.y, r.z].map((v) => v.toFixed(1))}`);
  });
}

test('it goes home over the stairs when it has lost you', () => {
  const C = house(), r = C.spawnData('Orc', 0, -3, 0, 0);
  r.hp = r.maxHp = 1e6; r.aggro = true;
  assert.ok(run(C, upstairs, 15, () => near(r, upstairs)), 'it came up');
  assert.ok(run(C, null, 90, () => r.y < 0.5), `still up there, at ${[r.x, r.y, r.z].map((v) => v.toFixed(1))}`);
});

test('strolling about it stays off the stairs', () => {
  const C = house(), r = C.spawnData('Orc', 0, -1.5, 0, 0);
  let top = 0;
  run(C, null, 240, () => { top = Math.max(top, r.y); return false; });
  assert.ok(top < 0.5, `it was ${top.toFixed(1)} m up`);
});

test('the way to another floor is not mistaken for the room below it', () => {
  const C = house(), r = C.spawnData('Orc', 0, 5, 0, 0);
  C.update(0.05, null); r.x = 0; r.z = 5; r.y = 0;
  const end = C._wayTo(r, 0, 5, 0.6, 2500, UP).at(-1);
  assert.ok(end && Math.abs(end.y - UP) < 0.3 && Math.hypot(end.x, end.z - 5) < 1.5, JSON.stringify(end));
});

test('right below you in a house it comes up the stairs instead of standing there', () => {
  const C = house(), r = C.spawnData('Orc', 0, 6, 0, 0), you = { x: 0, y: UP, z: 6, alive: true };
  r.hp = r.maxHp = 1e6; r.aggro = true; r.y = 0;
  assert.ok(run(C, you, 25, () => near(r, you)), `it is at ${[r.x, r.y, r.z].map((v) => v.toFixed(1))}`);
});

test('it does not bite you through the floor of a house, from below or from above', () => {
  for (const kind of ['Rat', 'Orc', 'Minotaur']) for (const [mine, yours] of [[0, UP], [UP, 0]]) {
    const C = house(); C.world.boxes = C.world.boxes.filter((b) => b.kind !== 'ramp'); C.world._grid = null;      // no way to you: it stays where it is
    const r = C.spawnData(kind, 0, 8, 0, 0), you = { x: 0, y: yours, z: 8, alive: true }; let bites = 0; C.onBite = () => bites++;
    r.hp = r.maxHp = 1e6; r.y = mine; r.aggro = true;
    run(C, you, 20, () => { r.x = 0; r.z = 8; r.y = mine; r.aggro = true; return false; });
    assert.equal(bites, 0, `${kind} from ${mine} to ${yours}`);
    you.y = mine; run(C, you, 20, () => { r.y = mine; r.aggro = true; return false; });
    assert.ok(bites > 3, `${kind} on your floor bites (${bites})`);
  }
});

test('L151: nor through the ground, down into a cellar or up out of it', () => {
  for (const [mine, yours] of [[-UP, 0], [0, -UP]]) {
    const C = house(), w = C.world; w.boxes = []; w.ramps = []; w._grid = null;
    w.addBox(-6, -UP - 0.3, 2, 6, -UP, 14, { color: 'none', tag: 'cave-floor' });
    const r = C.spawnData('Orc', 0, 8, 0, 0), you = { x: 0.5, y: yours, z: 8, alive: true };
    r.y = mine; assert.equal(C._floorBetween(r, you), true, `from ${mine} to ${yours}`);
    you.y = mine; assert.equal(C._floorBetween(r, you), false, 'on the same floor');
  }
  const C = house(), r = C.spawnData('Orc', 0, -3, 0, 0);
  C.world.terrainHeight = (x) => (x > 0 ? 2.5 : 0); C.world.boxes = []; C.world._grid = null; r.y = 0;
  assert.equal(C._floorBetween(r, { x: 0.5, y: 2.5, z: -3 }), false, 'a ledge beside it is no floor over it');
});
