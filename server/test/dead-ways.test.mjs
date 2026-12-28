// Ladders, trapdoors and holes of the old Mainland whose other side was never made said "It is blocked." (found in M32). They no longer show.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, { wayOut } = game['app/sim/levels.js'];
const W = await createWorld({ game, keys: ['rookgaard'] }), old = W.get('rookgaard').world, LV = old.levels;
const used = LV.trans.filter((t) => t.type.startsWith('use-')), at = (x, z) => used.filter((t) => t.x === x && t.zz === z);
// M32's list: x, z, and what you used there
const DOWN = [[-91, -229], [109, -147], [79, 33], [203, 113], [-129, 127], [-117, 125], [-115, 137], [-133, 147], [-131, 167]];
const UP = [[-39, -217], [-37, -215], [69, -23], [69, 103], [79, 133], [81, 133]];

test('the 15 that led nowhere are gone', () => {
  for (const [x, z] of DOWN) assert.deepEqual(at(x, z).filter((t) => t.type === 'use-down'), [], `down at ${x}, ${z}`);
  // -39, -217 and -37, -215 are towers with several ladders above each other: only the dead one goes
  for (const [x, z] of UP) for (const t of at(x, z)) assert.ok(wayOut(old, t), `up at ${x}, ${z}`);
  assert.equal(at(69, -23).length + at(69, 103).length + at(79, 133).length + at(81, 133).length, 0);
});

test('every way that shows leads somewhere, and the others are all still there', () => {
  assert.equal(used.length, 267);      // 287 less the 15, and 5 more that nobody could get to
  for (const t of used) assert.ok(wayOut(old, t), `${t.name} at ${t.x}, ${t.zz}, floor ${t.z}`);
});

test('where stairs up are gone, the rock closes over the spot', () => {
  for (const [x, z] of UP.slice(2)) {
    assert.ok(LV.ceil.has(LV.key((x + LV.half) / LV.T - 0.5, (z + LV.half) / LV.T - 0.5, 12)), `${x}, ${z}`);
    assert.ok(old.near(x, z).some((b) => b.tag === 'ceiling' && b.min[1] > -17.5 && b.max[1] < -14 && x > b.min[0] && x < b.max[0] && z > b.min[2] && z < b.max[2]));
  }
});
