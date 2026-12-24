// CM's choices for v0.7.455: strong creatures drop an Orb of Enchantment, gold nuggets and gems only come from the veins in
// the mines, the four empty caves of Lootalulu are filled, and nothing waits at the foot of the stairs in a cave.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import * as creatures from '../src/creatures.mjs';
import { rollLoot } from '../src/loot.mjs';

const game = loadGameModules().modules, { MONSTERS } = game['app/data/monsters.js'], FT = game['app/game/farm-tools.js'];

test('every strong creature drops an Orb of Enchantment, one in a hundred, and nothing weaker does', () => {
  const has = Object.values(MONSTERS).filter((m) => m.loot.some((l) => l.id === FT.ORB)).map((m) => m.name);
  for (const m of Object.values(MONSTERS)) assert.equal(has.includes(m.name), m.health >= FT.ORB_HEALTH && m.experience > 0, m.name);
  for (const k of ['Dragon', 'Giant Spider', 'Hydra', 'Demon']) assert.ok(has.includes(k), k);
  for (const k of ['Rat', 'Troll', 'Cyclops', 'Crash Test Dummy']) assert.ok(!has.includes(k), k);
  let n = 0;
  for (let i = 0; i < 40000; i++) if (rollLoot(game, MONSTERS.Dragon).some((l) => l.id === FT.ORB)) n++;
  assert.ok(n > 300 && n < 510, `${n} in 40,000`);
});

test('a cliff and the shallows give no gold nuggets or gems, however good the tool', () => {
  for (const luck of [0, 0.5, 1]) for (const table of [FT.CLIFF_FINDS(luck), FT.PAN_FINDS(luck)]) {
    assert.ok(table.every(([, id]) => [5880, 90012, 3976].includes(id)));
    assert.ok(table.reduce((a, [p]) => a + p, 0) < 1);
    assert.ok(table.find(([, id]) => id === 5880)[0] <= 0.17, 'iron ore is rare');
  }
});

test('the testing keys only work with the developer window on', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  assert.match(page, /takeUiEdge\('god'\) && \(isDev\(\)/); assert.match(page, /takeUiEdge\('equip'\)\) \{\s+if \(isDev\(\)\) setLoadout\(/);
  assert.equal([...page.matchAll(/setLoadout\(state\.loadout \+ 1\)/g)].length, 1); assert.equal([...page.matchAll(/setGod\(!state\.god\)/g)].length, 1);
});

const world = await createWorld({ game, startArea: 'lootalulu', keys: ['lootalulu', 'newisland'] });
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('the caves of Lootalulu are full, and nothing appears at the foot of the stairs', async () => {
  const log = { info() {}, warn() {}, error() {} };
  const ctx = { game, world: { ...world, inSafeZone: () => null }, log, players: new Map(), tick: { now: 0, dt: 0.05, n: 0 }, emit() {}, on() {} };
  await creatures.start(ctx);
  const small = { 'lootalulu-ice-cave': ['Polar Bear', 5.5], 'lootalulu-bear-cave-1': ['Bear', 5], 'lootalulu-bear-cave-2': ['Bear', 5] };      // too small for 12 m
  const near = (area, x, y, z, r, kind) => [...ctx.creatures.get(area).all].filter((c) => c.kind === kind && Math.abs(c.y - y) < 5 && dist(c, { x, z }) < r);
  const ways = Object.fromEntries(world.get('lootalulu').meta.caveWays.map((w) => [w.link, { x: w.b[0], z: w.b[1], y: w.b[2] }]));
  for (const [link, [kind]] of Object.entries(small)) assert.ok(near('lootalulu', ways[link].x, ways[link].y, ways[link].z, 30, kind).length >= 2, `${link}: ${kind}`);
  assert.ok(near('lootalulu', 272, -7.8, 246, 15, 'Scorpion').length >= 4, 'the desert hole');
  assert.ok(near('lootalulu', 428, -10.2, 296, 20, 'Zombie').length, 'the crypt');
  for (const area of ['lootalulu', 'newisland']) for (const c of ctx.creatures.get(area).all) {
    const s = c.slot?.from;
    if (!s?.feet) continue;
    const d = Math.min(...s.feet.filter((p) => Math.abs(p.y - c.y) < 4).map((p) => dist(p, c)));
    assert.ok(d >= s.clear, `${c.kind} ${d.toFixed(1)} m from the stairs, ${s.clear.toFixed(1)} kept clear (${s.name})`);
    assert.ok(s.clear >= 5, `${s.name} keeps only ${s.clear.toFixed(1)} m clear`);
  }
});
