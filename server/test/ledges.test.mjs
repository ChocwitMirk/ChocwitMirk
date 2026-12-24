// v0.7.450: the invisible wall along the top of a cliff (guardCliff) must not turn a small ledge in the cliff into a cage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules;
const { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
const world = await createWorld({ game, keys: ['island'] }), land = world.get('island').world;

// how far you get from (x, z) in five seconds of running and jumping one way
const run = (x, z, a) => {
  const c = new Controller(land, MOVE);
  c.reset({ x, y: land.terrainHeight(x, z) + 0.05, z }, a);
  let far = 0;
  for (let i = 0; i < 300; i++) {
    c.step({ moveX: Math.sin(a), moveZ: Math.cos(a), jump: i % 60 < 3, jumpHeld: i % 60 < 10, run: true }, 1 / 60);
    far = Math.max(far, Math.hypot(c.pos.x - x, c.pos.z - z));
  }
  return { far, y: c.pos.y };
};

test("the ledge on the side of the Oracle's mountain lets you down", () => {
  const best = Math.max(...[...Array(16).keys()].map((k) => run(25, -337, (k * Math.PI) / 8).far));
  assert.ok(best > 10, `you got ${best.toFixed(1)} m away`);
});

test('the wall along the top of a real cliff still holds', () => {
  const c = new Controller(land, MOVE), at = (x, z) => { c.pos.x = x; c.pos.z = z; c.pos.y = land.terrainHeight(x, z); };
  const guarded = (x, z) => c.cliffToWater(x, z);
  let tried = 0;
  for (let x = -200; x <= 200; x += 1) for (let z = -400; z <= 250; z += 1) {
    const h = land.terrainHeight(x, z);
    if (!Number.isFinite(h) || h < 5 || (land._tSlope * 180) / Math.PI > 30 || guarded(x, z)) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!guarded(x + dx * 0.5, z + dz * 0.5) || !guarded(x + dx, z + dz)) continue;
      at(x, z);
      if (c.smallLedge(x, z, guarded)) continue;
      if (land.terrainHeight(x + dx * 0.5, z + dz * 0.5) > h) continue; 
      c.pos.x = x + dx * 0.5; c.pos.z = z + dz * 0.5;
      if (!c.onLand(c.pos.x, c.pos.z)) continue;   // a bridge
      c.guardCliff(x, z);
      assert.ok(!guarded(c.pos.x, c.pos.z), `the wall let you onto the cliff at ${x}, ${z}`);
      tried++;
    }
  }
  assert.ok(tried > 15, `only ${tried} places tried`);
});
