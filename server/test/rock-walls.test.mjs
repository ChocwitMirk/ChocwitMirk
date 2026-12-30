// L214: the wall of a rock is as big as the rock, however it lies. It used to be the box round its turned box: on the Home Island a third of the ground that rocks
// kept players off had no rock near it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { arrival } from '../src/players.mjs';

const game = loadGameModules().modules, { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'], { shapeHit } = game['app/sim/world.js'];
const AREAS = ['island', 'lootalulu', 'newisland', 'homestead'], world = await createWorld({ game, startArea: 'island', keys: AREAS });
const rocks = (area) => world.get(area).world.boxes.filter((b) => b.rock && b.shape);
const seeded = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;

test('no part of a rock sticks out of its wall: nobody walks into one', () => {
  const rnd = seeded(7);
  for (const area of AREAS) {
    const l = rocks(area); assert.ok(l.length > 20, area);
    let hits = 0;
    for (let n = 0; n < 1500; n++) {   // rays from all around: where one meets the drawn rock, that is within the wall
      const b = l[Math.floor(rnd() * l.length)], c = [0, 1, 2].map((a) => (b.min[a] + b.max[a]) / 2), r = Math.hypot(...[0, 1, 2].map((a) => b.max[a] - b.min[a])) + 3;
      const u = rnd() * 2 - 1, f = rnd() * 7, q = Math.sqrt(1 - u * u), from = [c[0] + q * Math.cos(f) * r, c[1] + u * r, c[2] + q * Math.sin(f) * r], to = [0, 1, 2].map((a) => b.min[a] + rnd() * (b.max[a] - b.min[a]));
      const far = Math.hypot(...to.map((v, a) => v - from[a])), dir = to.map((v, a) => (v - from[a]) / far), d = shapeHit(b.shape, from, dir, 0, far * 2);
      if (!(d < far * 2)) continue;
      hits++; for (let a = 0; a < 3; a++) { const at = from[a] + dir[a] * d; assert.ok(at > b.min[a] - 0.02 && at < b.max[a] + 0.02, `${area}: ${at} is outside ${b.min[a]} to ${b.max[a]}`); }
    }
    assert.ok(hits > 400, `${area}: ${hits}`);
  }
});

test('hardly anybody is stopped by air beside a rock', () => {
  for (const area of AREAS) {
    const w = world.get(area).world, rnd = seeded(3), l = rocks(area); let stopped = 0, air = 0;
    for (let n = 0; n < 6000; n++) {
      const b = l[Math.floor(rnd() * l.length)], x = b.min[0] + rnd() * (b.max[0] - b.min[0]), z = b.min[2] + rnd() * (b.max[2] - b.min[2]), y = w.terrainHeight(x, z);
      if (!(b.max[1] > y + 0.5 && b.min[1] < y + 1.6)) continue;
      stopped++;
      const near = w.near(x, z).filter((q) => q.shape && x > q.min[0] - 0.6 && x < q.max[0] + 0.6 && z > q.min[2] - 0.6 && z < q.max[2] + 0.6);
      if (![0, 1, 2, 3, 4, 5, 6, 7, 8].some((k) => { const r = k ? 0.5 : 0, f = k * Math.PI / 4; return near.some((q) => shapeHit(q.shape, [x + Math.cos(f) * r, y + 6, z + Math.sin(f) * r], [0, -1, 0], 0, 6) < 5.7); })) air++;
    }
    assert.ok(stopped > 200 && air < stopped * 0.27, `${area}: ${air} of ${stopped}`);
  }
});

test('whoever left the game on air beside a rock comes back there, not at the start of the island', () => {
  for (const [area, x, y, z] of [['island', 85.6, 7.5, -154.4], ['island', 47.2, 5.1, -145.6], ['lootalulu', -42.4, 1, 222.4], ['lootalulu', -39.2, 0.4, 224], ['newisland', 55.2, 17, -65.6], ['newisland', 75.2, 8.1, -64]]) {
    const p = arrival({ world, game }, { area, x, y, z, data: {} }), d = Math.hypot(p.x - x, p.z - z);
    assert.ok(p.area === area && d < 12.1 && !world.blocked(area, p.x, p.y, p.z, { soft: false, r: 0.15 }), `${area} ${x}, ${z}: ${JSON.stringify(p)}, ${d} m`);
  }
  // somebody swimming out at sea is brought to the start, as before
  const s = world.spawnPoint('lootalulu'), p = arrival({ world, game }, { area: 'lootalulu', x: -41.6, y: -0.6, z: 224, data: {} });
  assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < 0.1, JSON.stringify(p));
});
