// M32: the deepest level of the old Mainland (28 m down) counted as out of the world, so the ways down to it threw you back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, { Controller, outOfWorldY } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
const old = (await createWorld({ game, keys: ['rookgaard'] })).get('rookgaard').world, stand = (y) => {
  const c = new Controller(old, MOVE); c.reset({ x: 189, y, z: 111 }, 0); const said = [];      // under the hole at 189, 111
  for (let i = 0; i < 120; i++) { c.events.length = 0; c.step({ moveX: 0, moveZ: 0 }, 1 / 60); said.push(...c.events.map((e) => e.type)); }
  return { y: c.pos.y, back: said.includes('respawn') };
};

test('you can stand in the deepest cave of the old Mainland', () => {
  assert.equal(old.levels.lowest, -28);
  const s = stand(-27.9); assert.equal(s.back, false); assert.ok(Math.abs(s.y + 28) < 0.1, `at ${s.y.toFixed(1)}`);
});

test('whoever falls below it still comes back, and other places keep their own depth', () => {
  assert.equal(stand(-35).back, true);
  assert.equal(outOfWorldY({}, -25), -25); assert.equal(outOfWorldY({ caves: { box: { min: [0, -40, 0] } } }, -25), -46);
});
