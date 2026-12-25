// Every creature group on every map finds a place (L50): Kyra's pirates live on a ship, over open sea, and never appeared.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import * as creatures from '../src/creatures.mjs';

const game = loadGameModules().modules, world = await createWorld({ game });
const ctx = { game, world: { ...world, inSafeZone: () => null }, log: { info() {}, warn() {}, error() {} }, players: new Map(), tick: { now: 0, dt: 0.05, n: 0 }, emit() {}, on() {} };
await creatures.start(ctx);
const kyra = ctx.creatures.get('newisland'), land = world.get('newisland').world, crew = () => kyra.all.filter((r) => r.slot?.deck);

test('no creature group is left without a place', async () => {
  // (the old mainland isn't in: no ship goes there, and Tibia's flat spawn points don't fit its hills)
  const empties = (c) => [...c.creatures].flatMap(([area, C]) => (area === 'rookgaard' ? [] : C.slots.filter((s) => s.chance == null && !s.alive.length).map((s) => `${area}: ${s.kind} at ${s.x}, ${s.z}`)));
  let empty = empties(ctx);
  // a tight spot can come up empty by chance and is filled later: only a group that never finds a place counts
  for (let i = 0; i < 6 && empty.length; i++) { const again = { ...ctx, creatures: undefined, players: new Map() }; await creatures.start(again); const now = new Set(empties(again)); empty = empty.filter((e) => now.has(e)); }
  assert.deepEqual(empty, []);
});

test('the pirates stand on their ship, and only they are taken for a crew', () => {
  assert.deepEqual(crew().map((r) => r.kind).sort(), [...Array(2).fill('Pirate Buccaneer'), ...Array(7).fill('Pirate Corsair')]);
  for (const r of crew()) assert.ok(r.y > land.waterAt(r.x, r.z) + 1 && Math.abs(land.surfaceAt(r.x, r.z, r.y + 0.4).h - r.y) < 0.3, `${r.kind} at ${r.x}, ${r.y}, ${r.z}`);
  for (const [area, C] of ctx.creatures) if (area !== 'newisland') assert.equal(C.slots.filter((s) => s.deck).length, 0, area);
});

test('a place in the sea beside the ship is never taken', () => {
  const { overboard, floorSpot } = game['app/game/map-spawns.js'], { findStandSpot } = game['app/game/zones.js'], slot = crew()[0].slot, { x, z } = { x: 345.78, z: 137.35 };   // just off the rail: the sea floor is found there
  const low = findStandSpot(land, x, z, { area: 'newisland', ...floorSpot(slot.from), maxR: 0 });
  assert.equal(overboard(land, slot, { x, y: -4.7, z }), true); assert.equal(overboard(land, slot, { x: 349.6, y: 2.6, z: 131.5 }), false);
  assert.ok(low.y < 0); assert.equal(overboard(land, { deck: false }, low), false, 'other creatures keep their own rules');
});

test('they walk about on deck, come for a visitor there, and never end up in the sea', () => {
  const at = crew().map((r) => [r, r.x, r.z]), visitor = { id: 1, area: 'newisland', pos: { x: 349.6, y: 2.4, z: 131.5, yaw: 0 }, character: { id: 1 }, hits: 0, send(m) { if (m.t === 'hit' && m.to?.player === 1) this.hits++; } };
  const dry = () => { for (const r of crew()) if (!r.dead) assert.ok(r.y > 0.3, `${r.kind} at ${r.x.toFixed(1)}, ${r.y.toFixed(1)}, ${r.z.toFixed(1)}`); };
  const walked = new Set(), moved = () => walked.size;   // whoever was away from its place once, also if it is back there by now
  const run = (secs) => { for (let t = 0; t < secs; t += ctx.tick.dt) { ctx.tick.now += 50; ctx.tick.n++; creatures.tick(ctx); dry(); for (const [r, x, z] of at) if (Math.hypot(r.x - x, r.z - z) > 0.5) walked.add(r); } };
  ctx.players.set(1, { ...visitor, pos: { x: 349.6, y: 2.4, z: 231, yaw: 0 } }); run(40);      // someone far off keeps them awake
  for (let i = 0; i < 6 && moved() < 4; i++) run(20);   // some stand still for a while, or are just back where they began
  assert.ok(moved() >= 4, 'most of them moved');
  ctx.players.set(1, visitor); run(20);
  assert.ok(visitor.hits > 0, 'they reach whoever comes aboard');
});
