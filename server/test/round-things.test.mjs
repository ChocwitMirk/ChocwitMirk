// L124: a shot is stopped by the boulder or the trunk you see, not by the square box round it. Walking still goes by the box.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, { World, shapeOf } = game['app/sim/world.js'], RULES = game['app/sim/combat-rules.js'];
const world = await createWorld({ game, startArea: 'island', keys: ['island', 'lootalulu'] });

/** a leaning post 4 m high in a box 2 m wide: its foot at x -0.8, its head at x 0.8 */
function leaning() {
  const w = new World(), b = w.addBox(-1, 0, -1, 1, 4, 1, { tag: 'editor' }), at = (y) => -0.8 + y * 0.4, r = 0.1, tris = [];
  const ring = (y) => [[at(y) - r, y, -r], [at(y) + r, y, -r], [at(y) + r, y, r], [at(y) - r, y, r]], lo = ring(0), hi = ring(4);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tris.push(...lo[i], ...lo[j], ...hi[j], ...lo[i], ...hi[j], ...hi[i]); }
  tris.push(...hi[0], ...hi[1], ...hi[2], ...hi[0], ...hi[2], ...hi[3]);
  b.shape = () => [{ of: shapeOf(tris), inv: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0] }];
  return w;
}

test('a shot goes by the shape in the box, also in short steps, and the camera by the box', () => {
  const w = leaning(), z = [0, 0, 1];
  assert.equal(w.raycast([0.5, 1, -3], z, 6), 6, 'past the post, through its box');
  assert.ok(Math.abs(w.raycast([-0.4, 1, -3], z, 6) - 2.9) < 1e-6, 'into the post');
  assert.equal(w.raycast([-0.4, 1, -3], z, 6, 0.2), 1.8, 'the camera keeps off the box');
  let far = 0;   // an arrow is looked at a piece at a time, and some pieces begin inside the box
  for (; far < 6; far += 0.4) { const d = w.raycast([-0.4, 1, -3 + far], z, 0.4); if (d < 0.4) { far += d; break; } }
  assert.ok(Math.abs(far - 2.9) < 1e-6, `stopped after ${far} m`);
  assert.equal(RULES.hidden(w, { x: 0.5, y: 1, z: -3 }, { x: 0.5, y: 1, z: 3 }), false);
  assert.equal(RULES.hidden(w, { x: -0.4, y: 1, z: -3 }, { x: -0.4, y: 1, z: 3 }), true);
});

test('what a creature may bite and what falls on it go by the shape too; standing on it does not', () => {
  const w = leaning();
  assert.equal(w.wallBetween({ x: 0.7, y: 0, z: -2 }, { x: 0.7, y: 0, z: 2 }), false);
  assert.equal(w.wallBetween({ x: -0.5, y: 0, z: -2 }, { x: -0.5, y: 0, z: 2 }), true);
  assert.ok(!(RULES.groundBelow(w, -0.5, 0, 4.5) > 1.5), 'an arrow falls past the head to the foot');
  assert.equal(RULES.groundBelow(w, 0.8, 0, 4.5), 4);
  assert.equal(w.surfaceAt(-0.5, 0, 4.5).h, 4, 'feet stand on the box, as before');
});

test('boulders and trees of the maps carry their shape, and stop what goes through their middle', () => {
  for (const area of ['island', 'lootalulu']) {
    const W = world.get(area).world, rocks = W.boxes.filter((b) => b.rock), trees = W.boxes.filter((b) => b.tag === 'trunk' && b.shape);
    assert.ok(rocks.length > 1000 && rocks.every((b) => b.shape), `${area}: ${rocks.length} rocks`);
    assert.ok(trees.length > 100, `${area}: ${trees.length} trees`);
    let stopped = 0, passed = 0;
    for (const b of rocks.filter((_, i) => i % 20 === 0)) {
      const one = new World(), c = [0, 1, 2].map((i) => (b.min[i] + b.max[i]) / 2), len = b.max[0] - b.min[0] + 2;
      one.boxes.push(b);
      if (one.raycast([b.min[0] - 1, c[1], c[2]], [1, 0, 0], len) < len) stopped++;
      const y = b.max[1] - 0.02 * (b.max[1] - b.min[1]), z = b.max[2] - 0.02 * (b.max[2] - b.min[2]);
      if (one.raycast([b.min[0] - 1, y, z], [1, 0, 0], len) === len) passed++;
    }
    const n = Math.ceil(rocks.length / 20);
    assert.ok(stopped > n * 0.95 && passed > n * 0.95, `${area}: of ${n} rocks ${stopped} stop a shot at the middle, ${passed} let one past at the corner`);
  }
});

test('the places of M14: a shot goes across the corner of the stone cone, and not through it', () => {
  const at = (area, x, z, y) => { const W = world.get(area).world; return { x, y: W.surfaceAt(x, z, y + 2).h, z, height: 1.3, radius: 0.4 }; };
  const goes = (area, a, b) => { const W = world.get(area).world; return RULES.boltReaches((p, q) => RULES.hidden(W, p, q), a, b); };
  const y = -17, cone = (x, z) => at('lootalulu', 28 + x, 112 + z, y);
  assert.equal(goes('lootalulu', cone(4.6, 2.6), cone(2.6, 4.6)), true, 'across the corner of its box');
  const W = world.get('lootalulu').world;
  assert.ok(RULES.hidden(W, { x: 28 + 5, y: y + 1.5, z: 112 }, { x: 28 - 5, y: y + 1.5, z: 112 }), 'through the cone');
});

test('M25: a shot goes between the bars of a fence that stands at an angle, and is stopped by a bar', () => {
  const W = world.get('lootalulu').world, rail = W.boxes.find((b) => b.tag === 'editor' && b.shape && b.min[0] > 444.3 && b.max[0] < 446.1 && b.min[2] > 318.2 && b.max[2] < 319.5 && b.max[1] - b.min[1] < 0.1);
  assert.ok(rail && rail.max[2] - rail.min[2] > 1, 'its box is still deep, for walking');
  const one = new World(), mid = [0, 1, 2].map((i) => (rail.min[i] + rail.max[i]) / 2);
  one.boxes.push(rail);
  assert.equal(one.raycast([rail.min[0] + 0.1, mid[1] + 1, rail.min[2] + 0.1], [0, -1, 0], 2), 2, 'past the corner of its box');
  assert.ok(one.raycast([mid[0], mid[1] + 1, mid[2]], [0, -1, 0], 2) < 1.1, 'onto the rail itself');
});

test('M25: every gravestone stops a step and a shot, but it is no wall, and the mound before it stays open', () => {
  const W = world.get('lootalulu').world, graves = W.rook.meta.libraryObjects.filter((o) => /^lootalulu_(headstone|old_grave|grave_cross)$/.test(o.lib));
  const stones = W.boxes.filter((b) => b.tag === 'prop' && b.shape);
  assert.equal(graves.length, 59);
  assert.equal(stones.length, 59);
  for (const b of stones) {
    const x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2, y = W.terrainHeight(x, z);
    assert.ok(world.blocked('lootalulu', x, y, z, {}), `you can stand in the stone at ${x}, ${z}`);
    assert.ok(b.max[0] - b.min[0] < 0.9 && b.max[2] - b.min[2] < 0.9, 'only the stone, not the whole grave');
    const one = new World(); one.boxes.push(b);
    assert.ok(one.raycast([x, y + 0.6, z - 2], [0, 0, 1], 4) < 4, `a shot goes through the stone at ${x}, ${z}`);
    assert.equal(one.wallBetween({ x, y, z: z - 2 }, { x, y, z: z + 2 }), false);
  }
});

test('M25: a berry bush is round for a shot', () => {
  const b = world.get('island').world.boxes.find((q) => q.tag === 'berry'), one = new World(), s = (b.max[0] - b.min[0]) / 0.9, x = (b.min[0] + b.max[0]) / 2;
  one.boxes.push(b);
  const at = (y, dz) => one.raycast([x - 3, b.min[1] + y * s, (b.min[2] + b.max[2]) / 2 + dz * s], [1, 0, 0], 6);
  assert.ok(at(0.4, 0) < 6, 'through the middle');
  assert.equal(at(0.86, 0), 6, 'just over it');
  assert.equal(at(0.7, 0.4), 6, 'past its shoulder');
});
