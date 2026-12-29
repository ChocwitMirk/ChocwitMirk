// CM: "supply drops should only be where players can walk and they should happen about 1/4 as often ... it needs to have a bit of
// a break between them".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { SUPPLY, dropsIn, supplySpot, supplyTime } from '../src/airdrops.mjs';
import { STEPS, landing, onFoot } from '../tools/drop-ground.mjs';

const game = loadGameModules().modules, world = await createWorld({ game, keys: Object.keys(STEPS) });
const { dropGround } = game['app/game/drop-ground.js'], ctx = { game, world, db: { kv: { get: (_, d) => d } } };

for (const key of Object.keys(STEPS)) test(`${key}: every supply drop lands where players can walk`, () => {
  const foot = onFoot(world, game, key), spots = dropGround(key), shut = [];
  let gone = 0;
  for (const [x, z] of spots) {
    const y = landing(world, game, key, x, z);
    if (y === null) gone++; else if (!foot.near(x, z, y, 1)) shut.push(`${x}, ${z}`);
  }
  const again = 'the map has changed: run server/tools/drop-ground.mjs';
  assert.deepEqual(shut, [], `nobody can walk there now; ${again}`);
  assert.ok(spots.length > 100 && gone < spots.length / 10, `${gone} of ${spots.length} spots are built over; ${again}`);
  const on = new Set(spots.map(String)), used = new Set();
  for (let k = 0; k < 300; k++) { const d = supplySpot(ctx, key, 0, k); assert.ok(d && on.has(`${d.x},${d.z}`)); used.add(`${d.x},${d.z}`); }
  assert.ok(used.size > 80, `${used.size} different places in 300 drops`);
});

test('three supply drops an hour, one at a time, with an empty sky in between', () => {
  const from = supplyTime(ctx, 0, 1000), seen = new Set();
  let lit = 0, run = 0, breaks = [];
  for (let m = 0; m < 24 * 60; m++) {
    const d = dropsIn(ctx, 'lootalulu', from + m * 60e3, 0).filter((e) => e.kind === 'supply');
    assert.ok(d.length <= 1);
    if (d.length) { seen.add(d[0].id); lit++; if (run) breaks.push(run); run = 0; } else run++;
  }
  assert.equal(seen.size, 72);
  assert.ok(lit <= 24 * 60 * 0.55 && Math.min(...breaks) >= 8, `${lit} minutes with a beam, the shortest break ${Math.min(...breaks)}`);
  assert.equal(SUPPLY.stay, 10 * 60e3);
});
