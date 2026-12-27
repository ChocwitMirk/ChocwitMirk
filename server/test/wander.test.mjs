// Bodies of the game's own run, jump, roll and swim over every map, and the server must let them (tools/wander.mjs). A refusal is a player pulled back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { wander } from '../tools/wander.mjs';

const game = loadGameModules().modules, { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
const keys = ['island', 'rookgaard', 'lootalulu', 'newisland', 'homestead'], world = await createWorld({ game, startArea: 'island', keys });
const cm = (v) => Math.round(v * 100) / 100;

test('swimming along the edge of where you may swim, nobody is pulled back', () => {
  const w = world.get('homestead').world, zone = w.swimZones[0], out = [];
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12, b = new Controller(w, MOVE), x = zone.x + Math.sin(a) * (zone.r - 1), z = zone.z + Math.cos(a) * (zone.r - 1);
    if (!w.isDeepWater(x, z, -0.95)) continue;
    b.reset({ x, y: -0.95, z }, 0);
    let from = { x: cm(x), y: -0.95, z: cm(z) };
    for (let i = 1; i <= 60 * 12; i++) {
      const way = a + (k % 2 ? 1 : -1) * 1.2 + i / 400;
      b.step({ moveX: Math.sin(way), moveZ: Math.cos(way), gait: 'sprint' }, 1 / 60);
      if (i % 4) continue;
      const to = { x: cm(b.pos.x), y: cm(b.pos.y), z: cm(b.pos.z) }, why = world.step('homestead', from, to);
      if (why) out.push([why, from, to]);
      from = to;
    }
  }
  assert.deepEqual(out, []);
  const far = { x: zone.x, y: -0.95, z: zone.z + zone.r }, off = { ...far, z: far.z + 0.3 };
  assert.equal(world.step('homestead', far, off), 'water', 'and further out is still no place to swim');
});

for (const area of keys) test(`${area}: whoever runs, jumps and swims about is not pulled back`, () => {
  const { out, moves } = wander({ game, world, area, bodies: 60, seconds: 20, seed: 2 });
  assert.ok(moves > 15000);
  assert.ok(out.length <= 2, out.slice(0, 5).map((o) => `${o.why}, ${o.doing}: ${o.from} -> ${o.to}`).join('; '));
});
