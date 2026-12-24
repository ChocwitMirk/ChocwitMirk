// L58: the caves' shape is worked out faster, once for each island, and a bit at a time while you sail there. It has to stay the same shape.
import assert from 'node:assert/strict';
import test from 'node:test';
import { loadGameModules } from '../shared/game-modules.mjs';

const M = loadGameModules().modules, { makeCaveVolume } = M['app/sim/cave-volume.js'], { attachCaves, caveShape, cavesAhead } = M['app/sim/caves.js'], { World } = M['app/sim/world.js'];
const cave = () => ({ v: 1, voxel: 0.6, seed: 3, burrows: [
  { pts: [[-30, 2, 0, 3], [0, -4, 8, 4], [30, 0, 0, 2.5]], rough: 0.35, flat: 0.55 },
  { box: [-6, -14, -30, 14, -8, -8] },
  { pts: [[0, -4, 8, 3], [4, -11, -10, 2.5]], rough: 0.5, flat: 0.4 },
  { pts: [[-8, -2, 5, 2]], rough: 0, flat: 0.5, fill: true },
] });
const island = () => {   // hills, low enough in places that the roof of rock comes down into the tubes
  const n = 101, heights = new Float32Array(n * n), w = new World();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) heights[j * n + i] = 7 + 4 * Math.sin(i / 7) * Math.cos(j / 9);
  w.setTerrain({ heights, n, x0: -50, z0: -50, cs: 1, waterLevel: 0 });
  return w;
};

test('the walls of a cave are where walking feels them, all the way round', () => {
  const w = island(), C = makeCaveVolume(cave(), (x, z) => w._hf(x, z)), A = C.mesh();
  assert.ok(A.pos.length / 3 > 3000, 'a cave of some size');
  let far = 0;
  for (let i = 0; i < A.pos.length; i += 3) if (Math.abs(C.carve(A.pos[i], A.pos[i + 1], A.pos[i + 2])) > A.voxel) far++;
  assert.ok(far < A.pos.length / 3 / 100, `${far} corners are not on a wall`);
  // and none is missing: every wall between a point in the cave and one in the rock has a corner of the mesh next to it
  const near = new Set(), v = 1.5, key = (x, y, z) => `${x},${y},${z}`;
  for (let i = 0; i < A.pos.length; i += 3) { const p = [0, 1, 2].map((k) => Math.floor(A.pos[i + k] / v)); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) near.add(key(p[0] + a, p[1] + b, p[2] + c)); }
  let walls = 0;
  for (let x = -34; x < 34; x += 1.3) for (let z = -32; z < 14; z += 1.3) for (let y = -16; y < 9; y += 0.5) {
    if (C.carve(x, y, z) < 0 === C.carve(x, y + 0.5, z) < 0) continue;
    walls++;
    assert.ok(near.has(key(...[x, y + 0.25, z].map((q) => Math.floor(q / v)))), `a wall at ${x}, ${y}, ${z}`);
  }
  assert.ok(walls > 500);
});

test('made ahead a little at a time, a cave is the same as made at once, and it is made only once', () => {
  const data = cave(), w = island(), whole = makeCaveVolume(cave(), (x, z) => w._hf(x, z)).mesh();
  const more = cavesAhead(w, data);
  let turns = 1;
  while (!more(0)) turns++;
  assert.ok(turns > 100, `${turns} turns`);
  const there = island(); attachCaves(there, data);
  const A = caveShape(there.caves);
  for (const k of ['pos', 'nrm', 'col']) assert.deepEqual(A[k], Float32Array.from(whole[k]), k);
  assert.deepEqual(A.idx, Uint32Array.from(whole.idx));
  const again = island(); attachCaves(again, data);
  assert.equal(caveShape(again.caves), A, 'the second visit');
  // half done when you arrive: the rest at once
  const other = cave(), start = cavesAhead(w, other); start(0); start(0);
  const quick = island(); attachCaves(quick, other);
  assert.deepEqual(caveShape(quick.caves).pos, A.pos);
  assert.equal(cavesAhead(w, null)(0), true, 'an island without caves');
});
