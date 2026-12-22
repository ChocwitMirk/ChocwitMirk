// The map's cave level (app/ui/automap.js and hasFloor in app/sim/cave-volume.js): the quick way finds the same cave floors as
// going down every metre of the area, and it can be made a little at a time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules;
const { buildAutomap } = game['app/ui/automap.js'] || Object.entries(game).find(([k]) => k.endsWith('/automap.js'))[1];
const world = (await createWorld({ game, keys: ['island'], startArea: 'island' })).get('island').world;

test('the cave map marks the metres where a body can stand in a cave', () => {
  const C = world.caves, L = buildAutomap(world).cave, y0 = C.box.min[1] - 1, y1 = C.box.max[1] + 1;
  const slow = (x, z) => { for (let y = y1; y > y0; y -= 0.3) if (!C.solid(x, y, z) && C.solid(x, y - 0.3, z) && C.under(x, y + 0.6, z)) return 1; return 0; };
  let floors = 0;
  for (let k = 0; k < L.floor.length; k += 13) {
    const x = L.x0 + (k % L.w) + 0.5, z = L.z0 + Math.floor(k / L.w) + 0.5;
    assert.equal(L.floor[k], C.inBox(x, z, 0.5) ? slow(x, z) : 0, `at ${x}, ${z}`);
    floors += L.floor[k];
  }
  assert.ok(floors > 100, 'there are caves');
});

test('made a little at a time it ends up the same', () => {
  const all = buildAutomap(world).cave, L = buildAutomap(world, {}, null, true).cave;
  assert.ok(L.work && !L.floor.includes(1), 'nothing yet');
  let n = 0; while (L.work) { L.work(5); n++; }
  assert.ok(n > 2, 'in several goes');
  assert.deepEqual(L.floor, all.floor);
  assert.deepEqual(L.rgb, all.rgb);
});
