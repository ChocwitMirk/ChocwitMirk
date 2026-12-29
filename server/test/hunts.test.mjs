// The Oracle's outfit hunts, for every class: what she asks for lives on the starter islands, where she stands, and each hunt
// can be taken, counted and handed in, one after the other, until she has nothing left to give.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { spawnPlan } from '../src/creatures.mjs';

const game = loadGameModules().modules;
const { ADDON_HUNTS, addonHunts, huntBook, huntKill, huntTalk, huntWhere } = game['app/data/addon-hunts.js'];

test('everything the Oracle asks for lives on the starter islands', async () => {
  const W = await createWorld({ game, keys: ['island'], startArea: 'island' });
  const live = new Set(spawnPlan(game, W.get('island')).plan.map((s) => s.kind));
  for (const [key, hunts] of Object.entries(ADDON_HUNTS)) for (const [, , kind] of hunts) assert.ok(live.has(kind), `${kind} for a ${key}`);
});

for (const key of ['knight', 'paladin', 'sorcerer', 'druid']) test(`a ${key} can finish every hunt, in order`, () => {
  const L = {}, hunts = addonHunts(key);
  assert.ok(hunts.length >= 3);
  for (const h of hunts) {
    assert.equal(huntTalk(L, key, 'ask').ask, true, `she offers ${h.tag}`);
    assert.match(huntTalk(L, key, 'yes').text, new RegExp(`${h.n} ${h.many}`));
    assert.equal(huntKill(L, key, 'Rabbit'), null, 'only the prey counts');
    for (let i = 1; i < h.n; i++) assert.match(huntKill(L, key, h.kind), new RegExp(`${i}/${h.n}`));
    assert.equal(huntTalk(L, key, 'ask').earned, undefined, 'not before the last one');
    assert.match(huntKill(L, key, h.kind), /Hunt done/);
    assert.equal(huntKill(L, key, h.kind), null, 'more kills change nothing');
    assert.equal(huntTalk(L, key, 'ask').earned?.tag, h.tag, `she hands over ${h.tag}`);
  }
  assert.deepEqual([...huntBook(L).done].sort(), hunts.map((h) => h.tag).sort());
  assert.ok(!huntTalk(L, key, 'ask').ask, 'nothing left to offer');
});

test('she says where each of them lives, and it is right (L69)', async () => {
  const W = await createWorld({ game, keys: ['island', 'lootalulu', 'newisland'], startArea: 'island' }), { mapSpawnList } = game['app/game/map-spawns.js'], { MAP_PLACES } = game['app/data/npcs.js'];
  const { HUNT_PORT } = game['app/sim/island.js'], I = 'island', M = 'lootalulu', K = 'newisland', dock = HUNT_PORT.arrive;
  const place = (area, name) => { const [x, z] = MAP_PLACES.find(([a, n]) => a === area && n === name)[2]; return { x, z }; };
  const toward = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0], 'south-west': [-0.71, 0.71], 'south-east': [0.71, 0.71], 'north-west': [-0.71, -0.71] };
  const kinds = new Set(Object.values(ADDON_HUNTS).flat().map((h) => h[2])), told = { island: new Set(), mainland: new Set() };
  // [creature, words she uses, area, from, metres, direction, the way in]
  for (const [kind, words, area, from, metres, dir, link] of [
    ['Orc', "315 metres south of the captain's dock", I, dock, 315, 'south'], ['Minotaur', "255 metres south of the captain's dock", I, dock, 255, 'south'], ['Troll', "150 metres south of the captain's dock", I, dock, 150, 'south'],
    ['Skeleton', "340 metres south-west of the captain's dock", I, dock, 340, 'south-west'], ['Wolf', "250 metres south of the captain's dock", I, dock, 250, 'south'], ['Snake', "125 metres south-east of the captain's dock", I, dock, 125, 'south-east'],
    ['Poison Spider', "220 metres south-west of the captain's dock", I, dock, 220, 'south-west'], ['Rotworm', "300 metres south-west of the captain's dock", I, dock, 300, 'south-west'],
    ['Orc', '290 metres west of its harbour', M, 'Harbour', 290, 'west'], ['Minotaur', '125 metres west of Darashia', M, 'Darashia', 125, 'west'], ['Troll', '130 metres north-west of its harbour', M, 'Harbour', 130, 'north-west'],
    ['Skeleton', '210 metres south of Darashia', M, 'Darashia', 210, 'south'], ['Wolf', '140 metres east of the Rolling Hills', K, 'Rolling Hills', 140, 'east'], ['Snake', '65 metres south-east of Carlin', M, 'Carlin', 65, 'south-east'],
    ['Poison Spider', '100 metres east of Carlin', M, 'Carlin', 100, 'east'], ['Rotworm', '125 metres west of the Rolling Hills', K, 'Rolling Hills', 125, 'west', 'ni-green-cave'],
  ]) {
    assert.ok(huntWhere({ kind }, area).includes(words), `${kind}: ${words}`); told[area === I ? 'island' : 'mainland'].add(kind);
    const a = typeof from === 'string' ? place(area, from) : from, here = W.get(area), live = mapSpawnList({ areaKey: area, ...here }).filter((s) => s.type === kind).map((s) => ({ x: s.pos[0], z: s.pos[2] }));
    const way = link && Object.values(here.meta.caveWays).find((w) => w.link === link), spots = way ? [{ x: way.a[0], z: way.a[1] }] : live;
    if (way) assert.ok(live.some((b) => Math.hypot(b.x - way.b[0], b.z - way.b[1]) < 30), `${kind} near the way in`);
    assert.ok(spots.some((b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), [x, z] = toward[dir]; return Math.abs(d - metres) <= 15 && ((b.x - a.x) * x + (b.z - a.z) * z) / d > 0.85; }), `${kind}: ${words}`);
  }
  for (const k of kinds) assert.ok(told.island.has(k) && told.mainland.has(k), k);
  const L = {}; huntTalk(L, 'knight', 'ask', I);
  assert.ok(huntTalk(L, 'knight', 'yes', I).text.endsWith(huntWhere({ kind: 'Orc' }, I)), 'when you say yes');
  assert.ok(huntTalk(L, 'knight', 'ask', I).text.endsWith(huntWhere({ kind: 'Orc' }, I)), 'and when you ask again');
  assert.ok(huntTalk(L, 'knight', 'ask', 'homestead').text.endsWith(huntWhere({ kind: 'Orc' }, M)), 'after you sailed: the Mainland\'s');
});

test('the Quest Log says what a new class can hunt near the dwarven city, and what to keep away from (F182)', async () => {
  const W = await createWorld({ game, keys: ['lootalulu'], startArea: 'lootalulu' }), { mapSpawnList } = game['app/game/map-spawns.js'], { MAP_PLACES } = game['app/data/npcs.js'], { NEAR_CITY } = game['app/data/addon-hunts.js'];
  const [cx, cz] = MAP_PLACES.find(([a, n]) => a === 'lootalulu' && n === 'Dwarven city')[2], live = mapSpawnList({ areaKey: 'lootalulu', ...W.get('lootalulu') });
  for (const [kind, words, metres, x, z] of [['Swamp Troll', 'Swamp Trolls live 60 metres to the west', 60, -1, 0], ['Poison Spider', 'poison spiders 60 metres to the north', 60, 0, -1], ['Emerald Hornwing', 'Emerald Hornwings 150 metres to the north-east', 150, 0.71, -0.71]]) {
    assert.ok(NEAR_CITY.includes(words), words);
    assert.ok(live.some((s) => { const dx = s.pos[0] - cx, dz = s.pos[2] - cz, d = Math.hypot(dx, dz); return s.type === kind && Math.abs(d - metres) <= 8 && (dx * x + dz * z) / d > 0.85; }), words);
  }
});

test('F229: below level 10 the Hunting Island\'s advice points to camps that are there', async () => {
  const { FIRST_PREY, firstPrey, firstPreyText } = game['app/data/addon-hunts.js'], { mapSpawnList } = game['app/game/map-spawns.js'];
  const W = await createWorld({ game, keys: ['island'], startArea: 'island' }), live = mapSpawnList({ areaKey: 'island', ...W.get('island') });
  for (const p of FIRST_PREY) for (const [x, z] of p.at) assert.ok(live.some((s) => p.kinds.includes(s.type) && Math.hypot(s.pos[0] - x, s.pos[2] - z) < 6), `${p.many} at ${x}, ${z}`);
  assert.equal(firstPrey(1, 61, -186).many, 'rats'); assert.equal(firstPrey(2, 61, -186).many, 'rats');
  assert.equal(firstPrey(3, 61, -186).many, 'trolls'); assert.equal(firstPrey(10, 0, 0), null);
  assert.deepEqual([firstPrey(5, 90, -30).x, firstPrey(5, 20, 0).x], [82, 29], 'the nearest camp');
  assert.match(firstPreyText(2), /Leave the trolls until level 3/); assert.match(firstPreyText(3), /^Trolls.*Keep away from Minotaurs and orcs/); assert.doesNotMatch(firstPreyText(8), /orcs/, 'the Oracle asks a Knight for orcs from level 8');
});
