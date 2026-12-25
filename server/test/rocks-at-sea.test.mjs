// L119: stepping off a big rock out at sea brings you to the shore step by step, and the server goes along with it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { checkMove } from '../src/players.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
const world = await createWorld({ game, startArea: 'island', keys: ['island'] }), W = world.get('island').world;

/** the page's body going one way from a spot, with the server's check beside it: its longest step, and what the server refused */
function walk(at, dir, seconds = 8) {
  const ctx = { game, world, tick: { now: 100000 }, players: new Map() }, body = new Controller(W, MOVE), why = [];
  const s = { area: 'island', pos: { ...at, yaw: 0 }, character: { id: 1, data: {} }, buffs: {}, motion: { at: 100000, since: 0, budget: 5, groundY: at.y, air: 0, first: false, fixAt: -Infinity, badSince: null, refused: 0 } };
  let far = 0;
  body.reset(at, 0);
  for (let i = 0; i < seconds * 15; i++) {
    for (let k = 0; k < 4; k++) {
      const { x, z } = body.pos;
      body.step({ moveX: Math.sin(dir), moveZ: Math.cos(dir), gait: 'run', jumpPressed: false, jumpHeld: false }, 1 / 60);
      if (!body.climbOut) far = Math.max(far, Math.hypot(body.pos.x - x, body.pos.z - z));
    }
    ctx.tick.now += 67;
    const w = checkMove(ctx, s, { area: 'island', yaw: 0, ...body.pos }, ctx.tick.now);
    if (w) { why.push(w); body.reset({ ...s.pos }, 0); }
  }
  return { far, why };
}

// on rocks players can jump onto, and on the deck by them
const ROCKS = [[-143.1, 2.5, -0.9], [-148.27, 2.55, -8.04], [29.83, 0.78, -119.43], [32, 0.8, -119.4], [-134.88, 3.67, -0.83], [42.07, 5.21, -132.46], [45.99, 1.17, -142.77]];
test('nobody is thrown off a rock at sea, and the server does not hold anybody there', () => {
  for (const [x, y, z] of ROCKS) for (let i = 0; i < 16; i++) {
    const { far, why } = walk({ x, y, z }, i / 16 * Math.PI * 2);
    assert.ok(far < 1.2, `${far.toFixed(1)} m in one step from ${x}, ${z}, way ${i}`);
    assert.ok(why.length <= 2, `put back ${why.length} times (${why[0]}) from ${x}, ${z}, way ${i}`);
  }
});

test('your head against the underside of a rock does not throw you out beside it', () => {
  for (let i = 0; i < 16; i++) { const { far } = walk({ x: 25.9, y: 5.53, z: -103.5 }, i / 16 * Math.PI * 2, 3); assert.ok(far < 1.2, `${far.toFixed(1)} m, way ${i}`); }
});

test('the sea still stops you at the shore, on the server too', () => {
  let shores = 0;
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2, at = (r) => [Math.sin(a) * r, Math.cos(a) * r];
    let r = 340;
    while (r > 0 && W.isDeepWater(...at(r))) r -= 0.25;   // from the open sea in, to where you can stand
    const [x, z] = at(r), [dx, dz] = at(r + 3), deep = W.shoreDistance(dx, dz);
    if (W.inSwimZone(dx, dz) || W.near(x, z).length || W.near(dx, dz).length || deep > W.terrain.seaLimit - 1) continue;
    shores++;
    assert.equal(world.step('island', { x, y: W.terrainHeight(x, z), z }, { x: dx, y: W.terrainHeight(dx, dz), z: dz }), 'water', `at ${x.toFixed(0)}, ${z.toFixed(0)}`);
  }
  assert.ok(shores > 5, `${shores} shores`);
});
