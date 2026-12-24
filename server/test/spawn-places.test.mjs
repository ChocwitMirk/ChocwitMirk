// L50: every group of creatures on every map has somewhere to appear, and those on a ship or on a floor below the ground stay there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import * as creatures from '../src/creatures.mjs';

const game = loadGameModules().modules, world = await createWorld({ game });
const log = { info() {}, warn() {}, error() {} };
const ctx = { game, world: { ...world, inSafeZone: () => null }, log, players: new Map(), tick: { now: 0, dt: 0.05, n: 0 }, emit() {}, on() {} };
await creatures.start(ctx);
const onFloor = (key) => ctx.creatures.get(key).slots.filter((s) => s.onFloor);

/** `secs` seconds with one player standing there; how often something hit them */
function stand(area, x, y, z, secs) {
  let hits = 0;
  ctx.players.set(1, { id: 1, area, pos: { x, y, z, yaw: 0 }, character: { id: 1 }, send: (m) => { if (m.t === 'hit') hits++; } });
  for (let t = 0; t < secs; t += ctx.tick.dt) { ctx.tick.now += 50; ctx.tick.n++; creatures.tick(ctx); }
  ctx.players.clear();
  return hits;
}

test('every group of creatures on every map finds a place', () => {
  for (const key of world.areas.keys()) {
    const C = ctx.creatures.get(key), { slots } = C, none = [];
    assert.ok(slots.length > 4, key);
    for (const s of slots) {
      if (s.alive.length) continue;
      // a rare one that didn't show up this time, or a crowded cave: ask for the group again. The Cave Rat at -137, -59 on the old mainland has only a sliver of beach: about 1 time in 10
      let found = false;
      for (let i = 0; i < 400 && !found; i++) found = !!C.spotIn(s, []);
      if (!found) none.push(`${s.from.name} at ${s.x}, ${s.y}, ${s.z}`);
    }
    assert.deepEqual(none, [], key);
  }
});

test('the nine pirates of Kyra are on the decks of their ship', () => {
  const crew = ctx.creatures.get('newisland').all.filter((r) => /Corsair|Buccaneer/.test(r.kind));
  assert.deepEqual([crew.filter((r) => r.kind === 'Pirate Corsair').length, crew.filter((r) => r.kind === 'Pirate Buccaneer').length], [7, 2]);
  const aboard = (r) => r.x > 345 && r.x < 354 && r.z > 110 && r.z < 149 && r.y > 2.3 && r.y < 5.2;
  for (const r of crew) assert.ok(aboard(r), `${r.kind} at ${r.x}, ${r.y}, ${r.z}`);
  const from = crew.map((r) => [r.x, r.z]);
  stand('newisland', 395, 1.5, 130, 25);
  assert.ok(crew.filter((r, i) => Math.hypot(r.x - from[i][0], r.z - from[i][1]) > 0.5).length >= 5, 'they walk about');
  // the top of the gangplank is part of the ship too
  const land = world.get('newisland').world, boards = (r) => r.y > 1.2 && r.y < 5.2 && land.terrainHeight(r.x, r.z) < -1;
  for (const r of crew) assert.ok(boards(r), `${r.kind} walked to ${r.x}, ${r.y}, ${r.z}`);
  assert.ok(stand('newisland', 350, 2.4, 131, 8) > 0, 'and fight whoever comes aboard');
});

test('the creatures under the old mainland stand on its floors, and leave you alone through the ground', () => {
  const slots = onFloor('rookgaard'), LV = world.get('rookgaard').levels;
  assert.ok(slots.length > 80, `${slots.length}`);
  for (const s of slots) for (const r of s.alive) {
    assert.ok(Math.abs(r.y - s.y) < 0.7, `${r.kind} at ${r.y}, its floor is at ${s.y}`);
    assert.ok(LV.floor.has(LV.key(Math.floor((r.x + LV.half) / LV.T), Math.floor((r.z + LV.half) / LV.T), Math.round(7 - s.y / LV.FH))), `${r.kind} inside the caves`);
  }
  const wolf = slots.find((s) => s.kind === 'Wolf' && s.y === LV.fy(8)).alive[0];
  stand('rookgaard', wolf.x, 0, wolf.z, 6);
  assert.ok(!wolf.aggro, 'you are on the ground above it');
  assert.ok(stand('rookgaard', wolf.x + 1, wolf.y, wolf.z, 6) > 0, 'you are in its cave');
});
