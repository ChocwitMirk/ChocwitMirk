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

const graveyard = world.get('lootalulu').world, things = (re) => graveyard.rook.meta.libraryObjects.filter((o) => re.test(o.lib));
/** how far a ray gets that crosses the thing at (u, v) of its own ground, from 1.5 m on one side to 1.5 m on the other, at height h */
const across = (o, u, v, h, W = graveyard) => {
  const [x, y, z] = o.position, a = o.rotation[1], d = [Math.sin(a), 0, Math.cos(a)];
  return W.raycast([x + d[2] * u + d[0] * (v - 1.5), y + h, z - d[0] * u + d[2] * (v - 1.5)], d, 3);
};

test('L130: a shot goes between the bars of the iron fence, however it stands, and stops at a rail', () => {
  const list = things(/iron_fence/); assert.ok(list.length > 50);
  for (const h of [0.8, 1.2]) { const open = list.flatMap((o) => [-0.7, -0.3, 0.1, 0.5].map((u) => across(o, u, 0, h) === 3)), n = open.filter(Boolean).length; assert.ok(n > open.length * 0.9, `${n} of ${open.length} gaps are open`); }
  assert.ok(list.every((o) => across(o, 0.1, 0, 0.38) < 3), 'the rails');
  const slanted = list.filter((o) => Math.abs(Math.sin(2 * o.rotation[1])) > 0.5); assert.ok(slanted.length > 10);
  assert.ok(slanted.every((o) => world.blocked('lootalulu', o.position[0], o.position[1], o.position[2])), 'nobody walks through it');
});

test('L130: a gravestone stops shots and feet, the earth in front of it does neither', () => {
  const list = things(/headstone|old_grave|grave_cross/); assert.equal(list.length, 59);
  let free = 0;
  for (const o of list) {
    assert.ok(across(o, 0, 0, 0.6) < 3, `the stone at ${o.position}`);
    const [x, y, z] = o.position, near = graveyard.boxes.filter((b) => b.shape && !b.rock && b.tag === 'editor' && b.max[1] - b.min[1] > 0.9 && b.max[1] - b.min[1] < 1.6 && Math.hypot((b.min[0] + b.max[0]) / 2 - x, (b.min[2] + b.max[2]) / 2 - z) < 1.2);
    assert.ok(near.some((b) => b.max[0] - b.min[0] < 1 && b.max[2] - b.min[2] < 1), 'slim: the stone alone');
    assert.ok(near.some((b) => world.blocked('lootalulu', (b.min[0] + b.max[0]) / 2, y, (b.min[2] + b.max[2]) / 2)), 'you walk into it');
    if (!world.blocked('lootalulu', x + Math.sin(o.rotation[1]) * 0.9, y, z + Math.cos(o.rotation[1]) * 0.9)) free++;
  }
  assert.ok(free >= 50, `you can stand where you dig at ${free} graves`);
});

test('L130: a shot goes past a berry bush where there are no leaves', () => {
  const W = world.get('island').world, list = W.boxes.filter((b) => b.tag === 'berry'); assert.ok(list.length > 5);
  for (const b of list) {
    const one = new World(); one.boxes.push(b);
    const s = (b.max[0] - b.min[0]) / 0.9, x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2, y = b.min[1], k = Math.SQRT1_2;
    assert.ok(one.raycast([x - s, y + 0.4 * s, z], [1, 0, 0], 2 * s) < s, 'through the middle');
    assert.equal(one.raycast([x + (0.4 - k * 0.6) * s, y + 0.4 * s, z + (0.4 + k * 0.6) * s], [k, 0, -k], 1.2 * s), 1.2 * s, 'across the corner');
    assert.equal(one.raycast([x - s, y + 0.85 * s, z + 0.4 * s], [1, 0, 0], 2 * s), 2 * s, 'over its shoulder');
    assert.equal(one.surfaceAt(x + 0.4 * s, z + 0.4 * s, y + 2).h, b.max[1], 'feet go by the box, as before');
  }
});

test('L136: the mausoleum is solid from every side, and who stands in it gets out', () => {
  const [o] = things(/mausoleum/), [x, y, z] = o.position, W = graveyard;
  for (const [u, v] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const far = W.raycast([x + u * 8, y + 2, z + v * 8], [-u, 0, -v], 16);
    assert.ok(far > 3 && far < 7, `a shot from ${u}, ${v} stops after ${far} m`);
  }
  assert.ok(W.raycast([x - 8, y + 5.2, z], [1, 0, 0], 16) < 8, 'the roof');
  assert.equal(W.raycast([x - 8, y + 5.6, z + 3], [0.5, 0, -0.866], 4), 4, 'beside the slanted roof the air is free');
  for (let i = 0; i < 12; i++) assert.equal(waysOut(x + (i % 3 - 1) * 2, y + 0.3, z + (i % 4 - 1.5) * 1.6, 5) >= 4, true, `from place ${i}`);
  for (const s of W.rook.meta.spawns.filter((q) => Math.hypot(q.pos[0] - x, q.pos[2] - z) < 9)) assert.equal(world.blocked('lootalulu', ...s.pos), null, `${s.name} is free`);
});

test('L136: a giant mushroom stops shots at stem and cap, you walk under the cap, and nobody climbs the stem', () => {
  const W = graveyard, list = W.rook.meta.editorObjects.filter((o) => /shroom_giant/.test(o.assetId)); assert.equal(list.length, 35);
  for (const o of list) {
    const [x, y, z] = o.position, s = o.scale[0], mine = W.boxes.filter((b) => b.tag === 'trunk' && b.shape && b.min[0] < x + s && b.max[0] > x - s && b.min[2] < z + s && b.max[2] > z - s && b.min[1] > y - 1 && b.max[1] < y + 9 * s && b.max[0] - b.min[0] < 8 * s);
    const one = new World(); one.boxes.push(...mine);
    assert.ok(one.raycast([x - 3, y + 1, z], [1, 0, 0], 6) < 3.2, `the stem at ${o.position}`);
    assert.ok(one.raycast([x, y + 12 * s, z], [0, -1, 0], 12 * s) < 7 * s, 'the cap');
    assert.equal(one.raycast([x - 3 * s, y + 3 * s, z + 2 * s], [1, 0, 0], 6 * s), 6 * s, 'free under the cap, beside the stem');
    const foot = mine.find((b) => b.min[1] < y); assert.ok(foot.max[1] - y > 2.4, 'its lowest box is higher than anybody jumps');
    assert.ok(waysOut(x, y + 0.3, z, 1.8) >= 4, `out of the one at ${o.position}`);
  }
});

/** in how many of 8 directions somebody who stands here walks away */
function waysOut(x, y, z, far) {
  const { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js']; let n = 0;
  for (let k = 0; k < 8; k++) {
    const b = new Controller(graveyard, MOVE), a = k * Math.PI / 4; b.reset({ x, y, z }, 0);
    for (let i = 0; i < 480; i++) { b.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait: 'walk', jumpPressed: false, jumpHeld: false }, 1 / 60); if (Math.hypot(b.pos.x - x, b.pos.z - z) > far) { n++; break; } }
  }
  return n;
}
