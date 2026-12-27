// L139: jumping up a slope in the dwarven halls, the floor rose into your feet faster than you did, and you fell out of the world.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
const world = await createWorld({ game, startArea: 'lootalulu', keys: ['lootalulu'] }), W = world.get('lootalulu').world, C = W.caves;
const stand = (x, z, y) => ({ x, y: C.floorBelow(x, z, y, 6), z });

/** run this way for some seconds, jumping whenever the feet touch the ground: how often no floor is left under the feet */
function hop(from, angle, seconds, gait = 'run') {
  const b = new Controller(W, MOVE); b.reset(from, 0); let lost = 0;
  for (let i = 0; i < seconds * 60; i++) {
    b.step({ moveX: Math.sin(angle), moveZ: Math.cos(angle), gait, jumpPressed: b.grounded && i % 5 === 0, jumpHeld: true }, 1 / 60);
    if ([0.1, 0.5].every((h) => C.solid(b.pos.x, b.pos.y + h, b.pos.z)) && !Number.isFinite(C.floorBelow(b.pos.x, b.pos.z, b.pos.y + 0.12))) lost++;
  }
  return { lost, y: b.pos.y };
}

test('whoever jumps against the slopes at the edge of the halls keeps a floor under the feet', () => {
  for (const [x, z, y] of [[71.4, 131.4, -13], [35.3, 95.9, -15], [36.2, 94.1, -15], [63, 113.4, -13.5], [64.1, 122.8, -14], [169.2, 151.6, -15], [170, 153.8, -15]]) {
    for (let k = 0; k < 16; k++) for (const gait of ['run', 'sprint']) {
      const r = hop(stand(x, z, y), k * Math.PI / 8, 6, gait);
      assert.ok(r.lost < 5 && r.y > y - 30, `from ${x}, ${z}, way ${k}, ${gait}: ${r.lost} steps without a floor, now at height ${r.y.toFixed(1)}`);
    }
  }
});

test('put down with the feet in the rock, you stand on top of it', () => {
  const p = stand(72.3, 131.4, -13), b = new Controller(W, MOVE);
  b.reset({ ...p, y: p.y - 0.4 }, 0); assert.ok(Math.abs(b.pos.y - p.y) < 0.02);
  b.reset(p, 0); assert.equal(b.pos.y, p.y, 'and on the floor nothing changes');
});

test('the server lets nobody sink from a cave into its rock, and leaves the rest alone', () => {
  const p = stand(72.3, 131.4, -13), step = (a, b) => world.step('lootalulu', a, b);
  assert.equal(step({ ...p, y: p.y - 0.8 }, { ...p, y: p.y - 1.3 }), 'wall');
  assert.equal(step(p, { ...p, y: p.y + 0.5 }), null, 'a jump');
  assert.equal(step(p, stand(71.9, 131.4, -13)), null, 'a step down the slope');
  assert.equal(step({ ...p, y: p.y - 3 }, { ...p, y: p.y - 3.3 }), null, 'whoever is in the rock already is not held there');
});
