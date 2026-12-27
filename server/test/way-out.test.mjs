// L140: a hunting creature that is caught at a wall, waits, and is caught there again looks for a way round.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, { CreatureSim } = game['app/sim/creature-ai.js'], { World } = game['app/sim/world.js'];

function flat(...walls) {
  const w = new World(), C = new CreatureSim(), n = 129;
  w.setTerrain({ heights: new Float32Array(n * n), n, x0: -64, z0: -64, cs: 1, waterLevel: -1000, seaLimit: -Infinity });
  for (const [x0, z0, x1, z1] of walls) w.addBox(x0, 0, z0, x1, 3, z1, {});
  C.world = w; C.update(0.05, null);
  return C;
}
/** seconds until it stands beside you, or null */
function comes(C, r, you, secs = 40) {
  Object.assign(r, { aggro: true, home: { x: r.x, z: r.z } });
  for (let t = 0; t < secs; t += 0.05) { C.update(0.05, you); if (Math.hypot(r.x - you.x, r.z - you.z) - r.radius < 0.8 && !C._walled(r, you)) return t; }
  return null;
}

test('out of a narrow pocket and round it', () => {
  const C = flat([-1.4, 0, 1.4, 0.4], [-1.4, -2, -1, 0], [1, -2, 1.4, 0]), you = { x: 0, y: 0, z: 2.5, alive: true };
  const t = comes(C, C.spawnData('Ghoul', 0, -1), you);
  assert.ok(t !== null, 'it came');
});

test('with no way to you it waits, as before', () => {
  const C = flat([-3, 0, 3, 0.4], [-3, -3, -2.6, 0.4], [2.6, -3, 3, 0.4], [-3, -3, 3, -2.6]), you = { x: 0, y: 0, z: 2.5, alive: true };
  const r = C.spawnData('Ghoul', 0, -1);
  assert.equal(comes(C, r, you, 30), null);
  assert.ok(!r.wayOut && Math.abs(r.x) < 2.6 && r.z < 0 && r.z > -2.6, 'still inside');
});

test('the Ghoul at the rock wall of the dwarven halls near 164, 89 comes to you', async () => {
  const world = await createWorld({ game, startArea: 'lootalulu', keys: ['lootalulu'] });
  const you = [[164.7, 92.6], [163.9, 93], [166.9, 96]].map(([x, z]) => ({ ...world.standSpot('lootalulu', x, z, { y: -16.4, keepY: true, inCave: true, allowRoof: true, maxR: 2 }), alive: true }));
  for (const [x, y, z, who] of [[163.6, -17, 89, 0], [163.6, -17, 89.3, 0], [162.4, -16.2, 89, 0], [165.6, -15.9, 88.7, 1], [163.2, -15.3, 88.4, 2]]) {
    const C = new CreatureSim(); C.world = world.get('lootalulu').world;
    const t = comes(C, C.spawnData('Ghoul', x, z, 0, y), you[who], 60);
    assert.ok(t !== null, `from ${x}, ${z}`);
  }
});

test('round the end of a long wall, and it stands still while it looks for the way', () => {
  const C = flat([-9, 0, 9, 0.4]), you = { x: 0, y: 0, z: 2, alive: true }, r = C.spawnData('Orc', 0, -1.5);
  const t = comes(C, r, you);
  assert.ok(t !== null && t < 25, `it took ${t} s`);
});

test('a way round is searched a little at a time, and not again at once when there is none', () => {
  const C = flat([-3, 0, 3, 0.4], [-3, -3, -2.6, 0.4], [2.6, -3, 3, 0.4], [-3, -3, 3, -2.6], [-30, 4, 30, 4.4]), you = { x: 0, y: 0, z: 2.5, alive: true };
  const r = C.spawnData('Ghoul', 0, -1); r.aggro = true;
  let begun = 0, most = 0, was = null, looked = 0;
  const near = C.clearTo.bind(C); C.clearTo = (a, b) => { looked++; return near(a, b); };
  for (let t = 0; t < 30; t += 0.05) { looked = 0; C.update(0.05, you); most = Math.max(most, looked); if (r.search && r.search !== was) begun++; was = r.search || was; }
  assert.ok(begun >= 1 && begun <= 4, `${begun} searches in 30 s`);
  assert.ok(most <= 1800, `${most} looks in one tick`);
});

test('it leaves a ledge alone that it cannot step onto', () => {
  const C = flat(), w = C.world; w.addBox(-4, 0, 0, 4, 0.4, 6, {}); w._grid = null;
  const r = C.spawnData('Orc', 0, -2), way = C._wayTo(r, 0, 3, 0.5, 2400);
  assert.ok(!way.length || way.at(-1).z < 0.1, JSON.stringify(way.at(-1)));
});
