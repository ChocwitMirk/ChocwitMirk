// F219: the graveyard on Lootalulu lies above a crypt, and friends fighting down there kept it empty
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import * as creatures from '../src/creatures.mjs';

const game = loadGameModules().modules, world = await createWorld({ game, keys: ['lootalulu'], startArea: 'lootalulu' });
const ctx = { game, world: { ...world, inSafeZone: () => null }, log: { info() {}, warn() {}, error() {} }, players: new Map(), tick: { now: 0, dt: 0.05, n: 0 }, emit() {}, on() {} };
await creatures.start(ctx);
const C = ctx.creatures.get('lootalulu'), graves = C.slots.filter((s) => /^(Zombie|Skeleton)$/.test(s.kind) && !s.inCave && s.z > 265 && s.z < 335), crypt = C.slots.filter((s) => s.kind === 'Zombie' && s.inCave && Math.hypot(s.x - 428, s.z - 296) < 5);
const alive = (slots) => slots.reduce((n, s) => n + s.alive.filter((r) => !r.dead).length, 0);
/** all of them fall, and two minutes later somebody has stood at `pos` all the time: how many are back */
function back(slots, pos) {
  for (const s of slots) for (const r of s.alive) r.dead = true;
  ctx.players.set(1, { id: 1, area: 'lootalulu', pos: { ...pos, yaw: 0 }, character: { id: 1 }, safeUntil: Infinity, send() {} });
  for (let t = 0; t < 120; t += ctx.tick.dt) { ctx.tick.now += 50; ctx.tick.n++; creatures.tick(ctx); }
  return alive(slots);
}

test('the dead rise again in the graveyard while somebody is in the crypt below it, and not while somebody stands there', () => {
  assert.equal(graves.length, 2); assert.equal(crypt.length, 1);
  const below = { x: 430, y: -4.4, z: 308 }, above = { x: 432, y: 11.5, z: 307 };
  assert.equal(back(graves, above), 0); assert.ok(back(graves, below) >= 6, 'nearly all eight');
  assert.equal(back(crypt, { x: 428, y: crypt[0].y, z: 298 }), 0); assert.equal(back(crypt, above), 1);
});
