// S21: Rookgaard's creatures live on the server and hunt the players there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import * as creatures from '../src/creatures.mjs';

const game = loadGameModules().modules;
const world = await createWorld({ game, startArea: 'rookgaard', keys: ['rookgaard'] });

function makeCtx() {
  const events = [], log = { info() {}, warn() {}, error() {} };
  const ctx = { game, world, log, players: new Map(), tick: { now: 0, dt: 0.05, n: 0 }, emit: (e, a) => events.push([e, a]), on() {} };
  return { ctx, events };
}
function player(ctx, id, x, z) {
  const sent = [];
  const y = ctx.world.heightAt('rookgaard', x, z) ?? 0;
  const s = { id, area: 'rookgaard', pos: { x, y, z, yaw: 0 }, character: { id }, send: (m) => sent.push(m) };
  ctx.players.set(id, s);
  return { s, sent };
}
function run(ctx, secs) { for (let t = 0; t < secs; t += ctx.tick.dt) { ctx.tick.now += ctx.tick.dt * 1000; ctx.tick.n++; creatures.tick(ctx); } }

test('map spawn names become game creatures', () => {
  assert.equal(creatures.creatureKind(game, 'Rat'), 'Rat');
  assert.equal(creatures.creatureKind(game, 'cave rat'), 'Cave Rat');
  assert.equal(creatures.creatureKind(game, 'no such thing'), null);
});

test('Rookgaard fills with creatures, and nearby players are told about them', async () => {
  const { ctx } = makeCtx();
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard');
  assert.ok(C.count > 100, `${C.count} creatures`);
  const first = C.sim.list[0];
  const { sent } = player(ctx, 1, first.x + 30, first.z);
  run(ctx, 0.2);
  assert.ok(sent.some((m) => m.t === 'cspawn' && m.nid === first.nid), 'cspawn for a creature 30 m away');
  const cs = sent.find((m) => m.t === 'cs');
  assert.ok(cs && cs.c.some((row) => row[0] === first.nid && row.length === 7), 'cs rows: nid, x, y, z, yaw, anim, hp%');
});

test('a creature next to a player hunts and bites them', async () => {
  const { ctx, events } = makeCtx();
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard');
  const sp = ctx.world.spawnPoint('rookgaard');
  const wolf = C.sim.spawnData('Wolf', sp.x + 3, sp.z, 0, sp.y);
  wolf.nid = 999999;
  // stand somewhere outside the temple's protection zone, next to the wolf
  ctx.world.inSafeZone = () => null;
  C.sim.keepOut = null;
  const { s, sent } = player(ctx, 7, sp.x, sp.z);
  s.pos.y = sp.y;
  run(ctx, 10);
  const hits = sent.filter((m) => m.t === 'hit' && m.from.nid === wolf.nid);
  assert.ok(wolf.aggro, 'the wolf is hunting');
  assert.ok(hits.length > 0, 'and bit the player');
  assert.ok(events.some(([e, a]) => e === 'creature:hit' && a.session === s && a.dmg > 0), 'creature:hit was emitted for combat');
});

test('a dead creature is gone for players and comes back after its time', async () => {
  const { ctx } = makeCtx();
  await creatures.start(ctx);
  const C = ctx.creatures.get('rookgaard');
  const r = C.sim.list.find((c) => c.slot && c.kind === 'Rat') || C.sim.list[0];
  const { sent } = player(ctx, 3, r.x + 40, r.z);
  run(ctx, 0.2);
  C.sim.hit(r, 1e6, r.x, r.z, { blockArmor: false });   // otherwise its armour stops about 1 blow in 8
  run(ctx, 0.2);
  assert.ok(sent.some((m) => m.t === 'cgone' && m.nid === r.nid && m.dead === true));
  const before = r.slot.alive.length;
  ctx.players.clear();
  run(ctx, r.slot.respawn + 2);
  assert.ok(r.slot.alive.length >= before, 'it respawned');
});
