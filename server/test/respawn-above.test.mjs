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

test('L194: a friend on another floor of a cave doesn\'t keep this one empty', () => {
  // the Cyclops Hollows lie under the glowing cave and above the Minotaur Labyrinth
  const s = C.slots.find((q) => q.kind === 'Cyclops' && q.inCave && q.y < -35), W = world.get('lootalulu').world;
  const floors = C.slots.filter((q) => q.inCave && Math.abs(q.y - s.y) > 11 && Math.hypot(q.x - s.x, q.z - s.z) < 15);
  assert.ok(floors.length, 'somebody can stand on another floor there');
  assert.ok(W.caves.under(floors[0].x, floors[0].y + 0.6, floors[0].z));
  assert.equal(back([s], { x: floors[0].x, y: floors[0].y, z: floors[0].z }), 0, 'not before its three minutes'); assert.equal(s.due.length, s.count);
  assert.ok(back([], { x: floors[0].x, y: floors[0].y, z: floors[0].z }) === 0 && alive([s]) === s.count, 'back while the friend is on the other floor');
  back([s], { x: s.x, y: s.y, z: s.z }); back([], { x: s.x, y: s.y, z: s.z }); assert.equal(alive([s]), 0, 'and not while somebody stands on this one');
});

test('L194: who waits for a hunted creature in its emptied place is told to step away, once, and only who hunts it', () => {
  const trolls = C.slots.find((q) => q.kind === 'Troll' && !q.inCave && q.count === 5), got = { 1: [], 2: [] };
  const stand = (id, x) => ctx.players.set(id, { id, area: 'lootalulu', pos: { x, y: trolls.y, z: trolls.z, yaw: 0 }, character: { id }, safeUntil: Infinity, send(m) { if (m.t === 'sys') got[id].push(m.text); } });
  const run = (secs) => { for (let t = 0; t < secs; t += ctx.tick.dt) { ctx.tick.now += 50; ctx.tick.n++; creatures.tick(ctx); } };
  ctx.wantsKind = (p, name) => p.id === 1 && name === 'Troll';
  stand(1, trolls.x); stand(2, trolls.x + 3);
  for (const r of trolls.alive) r.dead = true;
  run(50); assert.deepEqual(got[1], [], 'they aren\'t due yet'); 
  for (const p of ctx.players.values()) p.pos.x += 24;
  run(30); assert.equal(alive([trolls]), 5);
  for (const p of ctx.players.values()) p.pos.x -= 24;
  for (const r of trolls.alive.slice(1)) r.dead = true;
  run(90); assert.deepEqual(got[1], [], 'one is left: nothing to wait for');
  for (const r of trolls.alive) r.dead = true;
  run(200); assert.deepEqual(got, { 1: ['New creatures stay away while somebody stands here. Go 20 metres away for a moment, and they come back.'], 2: [] });
  ctx.players.delete(2); ctx.players.get(1).pos.x += 21; run(2);
  assert.ok(alive([trolls]) > 0, 'and it is true');
  ctx.players.clear(); delete ctx.wantsKind;
});
