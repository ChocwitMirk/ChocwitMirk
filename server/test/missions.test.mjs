// Grizzly Adams' hunting missions can be finished after you've sailed for the Mainland (there's no way back to the starter islands):
// everything he asks for lives on the Mainland or Kyra.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { npcsIn } from '../src/npcs.mjs';

const game = loadGameModules().modules;
const { mapSpawnList } = game['app/game/map-spawns.js'];
const { MISSIONS, PREY } = game['app/game/kitno.js'];

test('every creature in his missions lives on the Mainland or Kyra', async () => {
  const W = await createWorld({ game, keys: ['lootalulu', 'newisland'], startArea: 'lootalulu' });
  const live = new Set(['lootalulu', 'newisland'].flatMap((areaKey) => mapSpawnList({ areaKey, ...W.get(areaKey) }).map((s) => s.type)));
  for (const { kill } of MISSIONS) for (const [prey] of kill) assert.ok(PREY[prey].names.some((n) => live.has(n)), `${PREY[prey].many} on the Mainland or Kyra`);
});

test('all kinds of spiders count', () => {
  for (const n of ['Spider', 'Poison Spider', 'Tarantula', 'Giant Spider']) assert.ok(PREY.spider.names.includes(n), n);
});

test('Registrar Quill, Gully and the map say where things really are (L27)', async () => {
  const W = await createWorld({ game, keys: ['lootalulu', 'newisland'], startArea: 'lootalulu' }), { NPCS, MAP_PLACES, TRAINERS } = game['app/data/npcs.js'];
  const says = (who, word) => NPCS[who].keywords.find((k) => k.keywords.includes(word)).text;
  const at = (area, name) => npcsIn({ world: W, game }, area).get(name), yard = (town) => { const [, , , , [x, z]] = TRAINERS.find((t) => t[1] === town); return { x, z }; };
  const way = (a, b) => { const e = b.x - a.x, s = b.z - a.z; return { metres: Math.hypot(e, s), dir: `${Math.abs(s) > Math.abs(e) * 0.5 ? (s > 0 ? 'south' : 'north') : ''}${Math.abs(e) > Math.abs(s) * 0.5 ? (e > 0 ? 'east' : 'west') : ''}` }; };
  const near = (w, metres, dir) => { assert.ok(Math.abs(w.metres - metres) <= 30, `${w.metres} m`); assert.equal(w.dir, dir); };
  const quill = at('lootalulu', 'Registrar Quill'), tobias = at('lootalulu', 'Harbourmaster Tobias'), gully = at('newisland', 'First Mate Gully'), grizzly = at('newisland', 'Grizzly Adams');
  assert.match(says('Registrar Quill', 'kyra'), /350 metres south of here and a little to the west/); near(way(quill, tobias), 350, 'south'); assert.ok(tobias.x < quill.x);
  assert.match(says('Registrar Quill', 'grizzly'), /400 metres north/); assert.match(says('First Mate Gully', 'grizzly'), /400 metres north of here/); near(way(gully, grizzly), 400, 'north');
  const trial = says('Registrar Quill', 'trial');
  assert.match(trial, /Carlin lies 200 metres north-west, Svargrond 350 west and a bit north, Venore 350 due west, and Darashia 400 east.*pyramid bazaar, 400 metres north-west/);
  near(way(quill, yard('Carlin')), 200, 'northwest'); near(way(quill, yard('Svargrond')), 350, 'west'); near(way(quill, yard('Venore')), 350, 'west'); near(way(quill, yard('Darashia')), 400, 'east');
  near(way(gully, yard('the pyramid bazaar')), 400, 'northwest');
  for (const [area, town, , , [x, z]] of TRAINERS) assert.ok(MAP_PLACES.some(([a, name, p]) => a === area && town.toLowerCase().includes(name.toLowerCase()) && Math.hypot(p[0] - x, p[1] - z) < 60), `${town} is on the map`);
});

test('the Quest Log counts the rat job, Grizzly\'s missions and the trial (L27)', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), from = page.indexOf('\nfunction jobRows() {'), code = page.slice(from, page.indexOf('\n}\n', from) + 2);
  const { TRAINERS, TRAIN_ROUND } = game['app/data/npcs.js'], { NET_JOB_RATS } = game['app/data/capture.js'], { KillingInTheNameOf } = game['app/game/kitno.js'];
  const TRAIN_KINDS = { melee: { name: 'straw dummy' }, archery: { name: 'archery target' } }, kitno = new KillingInTheNameOf(), train = { q: 'new', yards: {} }, inv = { L: {}, data: {} };
  kitno.s = { m: 0, active: false, count: {} };
  const rows = new Function('inv', 'kitno', 'trainState', 'trialYards', 'trialRoundDone', 'TRAIN_KINDS', 'TRAIN_ROUND', 'NET_JOB_RATS', `${code}\nreturn jobRows;`)(inv, kitno, () => train,
    () => TRAINERS.map(([area, town, name]) => ({ area, town, name })), (t, name) => Object.keys(TRAIN_KINDS).every((k) => ((t.yards[name] || {})[k] || 0) >= TRAIN_ROUND), TRAIN_KINDS, TRAIN_ROUND, NET_JOB_RATS);
  assert.deepEqual(rows(), [], 'nothing before you say yes');
  inv.L.quests = { net: { s: 'active', n: 4 } }; assert.match(rows()[0].join(), /^The rat job,.*4\/10/);
  inv.data.leftTutorial = true; assert.deepEqual(rows(), [], 'there is no way back to the captain');
  kitno.s = { m: 0, active: true, count: { rat: 3 } }; assert.deepEqual(rows()[0], ['Grizzly Adams: mission 1 of 6', 'Kill them all: rats 3/10, spiders 0/5.']);
  kitno.s.count = { rat: 10, spider: 5 }; assert.match(rows()[0][1], /^Done\. Go back to Grizzly/);
  kitno.s = { m: 1, active: false, count: {} }; assert.match(rows()[0].join(), /mission 2 of 6,Ask Grizzly/);
  kitno.s = { m: 6, active: false, count: {} }; assert.deepEqual(rows(), []);
  train.q = 'active'; train.yards = { 'Brokk Ironfist': { melee: 5, archery: 5 }, 'Sergeant Brynja': { melee: 5, archery: 2 } };
  assert.equal(rows()[0][0], 'The trainers\' trial: 1 of 7 yards');
  assert.match(rows()[0][1], /Yards left: Carlin \(archery target 2\/5\), Svargrond, Venore, Darashia, the coastal city, the pyramid bazaar\./);
});
