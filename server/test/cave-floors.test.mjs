// Lootalulu's caves lie on top of each other: a creature must not hunt or hit someone through the rock between them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import * as creatures from '../src/creatures.mjs';

const game = loadGameModules().modules, world = await createWorld({ game, startArea: 'lootalulu', keys: ['lootalulu'] });

async function stand(x, y, z, kind, at) {
  const ctx = { game, world: { ...world, inSafeZone: () => null }, log: { info() {}, warn() {}, error() {} }, players: new Map(), tick: { now: 0, dt: 0.05, n: 0 }, emit() {}, on() {} };
  await creatures.start(ctx);
  const C = ctx.creatures.get('lootalulu'), hits = [];
  for (const r of [...C.all]) C.remove(r);
  const r = C.add(kind, at[0], at[2], 0, at[1]);
  ctx.players.set(1, { id: 1, area: 'lootalulu', pos: { x, y, z, yaw: 0 }, character: { id: 1 }, send: (m) => { if (m.t === 'hit') hits.push(m); } });
  for (let t = 0; t < 8; t += ctx.tick.dt) { ctx.tick.now += 50; ctx.tick.n++; creatures.tick(ctx); }
  return { r, hits };
}

test('the minotaurs of the labyrinth leave the Crater Warden\'s visitors, 106 m above them, alone', async () => {
  const { r, hits } = await stand(34, 50, 109.6, 'Minotaur Guard', [32.4, -56, 108.6]);
  assert.ok(Math.abs(r.y + 56) < 2, `the guard is in the labyrinth: ${r.y}`);
  assert.ok(!r.aggro);
  assert.deepEqual(hits, []);
});

test('in the labyrinth itself they still attack', async () => {
  const { r, hits } = await stand(34, -56, 108.6, 'Minotaur Guard', [32.4, -56, 108.6]);
  assert.ok(r.aggro);
  assert.ok(hits.length > 0);
});
