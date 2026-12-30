// CM: "supply drops should only be where players can walk and they should happen about 1/4 as often ... it needs to have a bit of
// a break between them". That players can walk to every one of them: reach.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { SUPPLY, dropsIn, supplyTime } from '../src/airdrops.mjs';

const game = loadGameModules().modules, world = await createWorld({ game, keys: ['lootalulu'], startArea: 'lootalulu' });
const ctx = { game, world, db: { kv: { get: (_, d) => d } } };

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
