// Grizzly Adams' hunting missions can be finished after you've sailed for the Mainland (there's no way back to the starter islands):
// everything he asks for lives on the Mainland or Kyra.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { npcsIn } from '../src/npcs.mjs';

const game = loadGameModules().modules;
// one for all of them: they only look at it
const W = await createWorld({ game, keys: ['lootalulu', 'newisland'], startArea: 'lootalulu' });
const { mapSpawnList } = game['app/game/map-spawns.js'];
const { MISSIONS, PREY } = game['app/game/kitno.js'];

test('every creature in his missions lives on the Mainland or Kyra', async () => {
  const live = new Set(['lootalulu', 'newisland'].flatMap((areaKey) => mapSpawnList({ areaKey, ...W.get(areaKey) }).map((s) => s.type)));
  for (const { kill } of MISSIONS) for (const [prey] of kill) assert.ok(PREY[prey].names.some((n) => live.has(n)), `${PREY[prey].many} on the Mainland or Kyra`);
});

test('all kinds of spiders count', () => {
  for (const n of ['Spider', 'Poison Spider', 'Tarantula', 'Giant Spider']) assert.ok(PREY.spider.names.includes(n), n);
});

test('a beginner survives the places he names for the first mission, or he warns (L72)', async () => {
  const hard = /ghoul|dwarf|spider|bonelord|minotaur|scarab|mummy|nomad|lion/i;
  const by = (area, x, z, r) => mapSpawnList({ areaKey: area, ...W.get(area) }).filter((s) => s.type && Math.hypot(s.pos[0] - x, s.pos[2] - z) < r);
  const cave = Object.values(W.get('newisland').meta.caveWays).find((w) => w.link === 'ni-desert-cave').a, there = by('newisland', cave[0], cave[1], 40);
  assert.ok(there.some((s) => s.type === 'Cave Rat' && s.count >= 3 && s.respawn <= 120));
  assert.deepEqual(there.filter((s) => hard.test(s.type)).map((s) => s.type), []);
  assert.ok(PREY.rat.where.indexOf('west of the Rolling Hills') < PREY.rat.where.indexOf('on Lootalulu'), 'the safe one first');
  assert.match(PREY.rat.where, /ghouls, dwarf soldiers and a giant spider/);
  // H11: nothing comes back while a player stands within 20 metres. Waiting in the cave brought no rat in four and a half minutes
  assert.match(PREY.rat.where, /go outside for a minute or two, and they are back/); assert.match(PREY.cyclops.where, /once you walk off/);
  // F183: straight west of the hills is deep water; the way goes by the bazaar, and from there you see the back of the cave
  assert.match(PREY.rat.where, /Deep water lies in between, so go round by the pyramid bazaar: the cave is 140 metres north of it, and its mouth is on the north side/);
  const { MAP_PLACES } = game['app/data/npcs.js'], [bx, bz] = MAP_PLACES.find(([a, n]) => a === 'newisland' && n === 'Pyramid bazaar')[2], K = W.get('newisland').world;
  assert.ok(Math.abs(Math.hypot(cave[0] - bx, cave[1] - bz) - 140) < 10 && cave[1] < bz - 130); assert.ok(K.isDeepWater(-160, -160, K.surfaceAt(-160, -160, 90).h));
  assert.match(PREY.spider.where, /^Poison spiders.*Tarantulas count too, but they are much stronger/);
});

test('Registrar Quill, Gully and the map say where things really are (L27)', async () => {
  const { NPCS, MAP_PLACES, TRAINERS } = game['app/data/npcs.js'];
  const says = (who, word) => NPCS[who].keywords.find((k) => k.keywords.includes(word)).text;
  const at = (area, name) => npcsIn({ world: W, game }, area).get(name), yard = (town) => { const [, , , , [x, z]] = TRAINERS.find((t) => t[1] === town); return { x, z }; };
  const way = (a, b) => { const e = b.x - a.x, s = b.z - a.z; return { metres: Math.hypot(e, s), dir: `${Math.abs(s) > Math.abs(e) * 0.5 ? (s > 0 ? 'south' : 'north') : ''}${Math.abs(e) > Math.abs(s) * 0.5 ? (e > 0 ? 'east' : 'west') : ''}` }; };
  const near = (w, metres, dir) => { assert.ok(Math.abs(w.metres - metres) <= 30, `${w.metres} m`); assert.equal(w.dir, dir); };
  const quill = at('lootalulu', 'Registrar Quill'), tobias = at('lootalulu', 'Harbourmaster Tobias'), gully = at('newisland', 'First Mate Gully'), grizzly = at('newisland', 'Grizzly Adams');
  assert.match(says('Registrar Quill', 'kyra'), /350 metres south of here and a little to the west/); near(way(quill, tobias), 350, 'south'); assert.ok(tobias.x < quill.x);
  assert.match(says('Registrar Quill', 'grizzly'), /400 metres north/); assert.match(says('First Mate Gully', 'grizzly'), /400 metres north of here/); near(way(gully, grizzly), 400, 'north');
  const trial = says('Registrar Quill', 'trial');
  assert.match(trial, /Carlin lies 200 metres north-west, Venore 350 due west, and Darashia 400 east.*pyramid bazaar, 400 metres north-west/);
  near(way(quill, yard('Carlin')), 200, 'northwest'); near(way(quill, yard('Venore')), 350, 'west'); near(way(quill, yard('Darashia')), 400, 'east');
  near(way(gully, yard('the pyramid bazaar')), 400, 'northwest');
  // Svargrond is an island: only the boat goes there, and he used to say no word of it
  assert.match(trial, /Svargrond is on the ice island north of Venore: take the boat from the shore 55 metres north-east of Venore/);
  const town = (name) => { const [x, z] = MAP_PLACES.find(([a, n]) => a === 'lootalulu' && n === name)[2]; return { x, z }; }, boat = W.get('lootalulu').meta.ferries.find((f) => f.place === 'the ice island');
  near(way(town('Venore'), boat), 55, 'northeast'); near(way(town('Venore'), town('Svargrond')), 190, 'north');
  // the harbourmaster is the first person a newcomer meets, and the Quest Log sends them to Quill
  assert.match(says('Harbourmaster Tobias', 'quill'), /350 metres north of here and a little to the east/); near(way(tobias, quill), 350, 'north');
  assert.match(says('Harbourmaster Tobias', 'quill'), /a mountain stands between\. Go straight north for 200 metres/);   // F181
  for (const [area, town, , , [x, z]] of TRAINERS) assert.ok(MAP_PLACES.some(([a, name, p]) => a === area && town.toLowerCase().includes(name.toLowerCase()) && Math.hypot(p[0] - x, p[1] - z) < 60), `${town} is on the map`);
});

test('he knows where each creature lives, and it is right', async () => {
  const { NPCS, MAP_PLACES } = game['app/data/npcs.js'], { KillingInTheNameOf } = game['app/game/kitno.js'];
  const spawns = (area) => mapSpawnList({ areaKey: area, ...W.get(area) }).filter((s) => s.type), M = 'lootalulu', K = 'newisland';
  const place = (area, name) => { const [x, z] = MAP_PLACES.find(([a, n]) => a === area && n === name)[2]; return { x, z }; };
  const ways = (area, link) => { const [x, z] = Object.values(W.get(area).meta.caveWays).find((w) => w.link === link).a; return { x, z }; };
  const toward = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0], 'south-west': [-0.71, 0.71] };
  // [prey, words he uses, area, from, metres, direction, the creatures there or the way in]
  for (const [prey, words, area, from, metres, dir, link] of [
    ['rat', '235 metres west of the Rolling Hills', K, 'Rolling Hills', 235, 'west', 'ni-desert-cave'], ['rat', '100 metres south of the dwarven city', M, 'Dwarven city', 100, 'south', 'lootalulu-city-ladder'],
    ['spider', '100 metres east of Carlin', M, 'Carlin', 100, 'east'], ['spider', '140 metres north of the dwarven city', M, 'Dwarven city', 140, 'north'], ['spider', '215 metres south of the top', K, 'Rolling Hills', 215, 'south', 'ni-rolling-caves'],
    ['wolf', '140 metres east', K, 'Rolling Hills', 140, 'east'], ['goblin', '60 metres east', K, 'Rolling Hills', 60, 'east'], ['goblin', '135 metres east', K, 'Rolling Hills', 135, 'east'],
    ['orc', '290 metres west of its harbour', M, 'Harbour', 290, 'west'], ['troll', '85 metres west', K, 'Rolling Hills', 85, 'west'], ['troll', '145 metres south-west', K, 'Rolling Hills', 145, 'south-west'],
    ['troll', '125 metres west of its harbour', M, 'Harbour', 125, 'west'], ['troll', '130 metres north of the harbour', M, 'Harbour', 130, 'north'], ['troll', '110 metres south of Venore', M, 'Venore', 110, 'south'],   // L198
    ['minotaur', '125 metres west of Darashia', M, 'Darashia', 125, 'west'], ['minotaur', '135 metres south of it', M, 'Darashia', 135, 'south'], ['cyclops', "215 metres west of Lootalulu's harbour", M, 'Harbour', 215, 'west'], ['cyclops', '170 metres south of Venore', M, 'Venore', 170, 'south'],
    ['tarantula', '215 metres south of the hilltop', K, 'Rolling Hills', 215, 'south', 'ni-rolling-caves'],
    ['wyrm', 'on top of the high mountain', K, 'Rolling Hills', 245, 'east'],   // F217
    ['demon', '300 metres east of Carlin', M, 'Carlin', 300, 'east'], ['dragon', '200 metres and more south-west of the pyramid bazaar', K, 'Pyramid bazaar', 205, 'south-west'], ['dragonlord', '265 metres south-west', K, 'Pyramid bazaar', 265, 'south-west'],
  ]) {
    assert.ok(PREY[prey].where.includes(words), `${prey}: ${words}`);
    const a = place(area, from), spots = link ? [ways(area, link)] : spawns(area).filter((s) => PREY[prey].names.includes(s.type)).map((s) => ({ x: s.pos[0], z: s.pos[2] }));
    assert.ok(spots.some((b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), [x, z] = toward[dir]; return Math.abs(d - metres) <= 15 && ((b.x - a.x) * x + (b.z - a.z) * z) / d > 0.85; }), `${prey}: ${words}`);
  }
  // L198: twenty trolls are wanted, so he names the map with most of them first. The next demon takes its time, and he says how long
  const many = (area, type) => spawns(area).filter((s) => s.type === type).reduce((n, s) => n + s.count, 0);
  assert.ok(many(M, 'Troll') > 2 * many(K, 'Troll')); assert.ok(PREY.troll.where.indexOf('Lootalulu') < PREY.troll.where.indexOf('Kyra'));
  assert.deepEqual([M, K].flatMap(spawns).filter((s) => s.type === 'Demon' && s.pos[1] > 0).map((s) => [s.count, s.respawn]), [[1, 900]]); assert.match(PREY.demon.where, /a new one comes after a quarter of an hour/);
  // three more stand on a hill by Darashia that nobody can climb (APART in reach.test.mjs): he used to send you there
  assert.doesNotMatch(PREY.cyclops.where, /Darashia/);
  // asking him: any creature, or what is left of the mission; his open question stays open
  const kitno = new KillingInTheNameOf(); kitno.s = { m: 2, active: true, count: { goblin: 20 } };
  assert.equal(kitno.talk('where').text, PREY.orc.where); assert.equal(kitno.talk('where', 'demon').text, PREY.demon.where);
  for (const { kill } of MISSIONS) for (const [prey] of kill) assert.ok(NPCS['Grizzly Adams'].keywords.some((k) => k.prey && PREY[k.prey].many === PREY[prey].many && k.keywords.includes(PREY[prey].many)), PREY[prey].many);
});

test('the Quest Log counts the rat job, Grizzly\'s missions and the trial (L27)', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), from = page.indexOf('\nfunction jobRows() {'), code = page.slice(from, page.indexOf('\n}\n', from) + 2);
  const { TRAINERS, TRAIN_ROUND } = game['app/data/npcs.js'], { NET_JOB_RATS } = game['app/data/capture.js'], { KillingInTheNameOf } = game['app/game/kitno.js'];
  const TRAIN_KINDS = { melee: { name: 'straw dummy' }, archery: { name: 'archery target' } }, kitno = new KillingInTheNameOf(), train = { q: 'new', yards: {} }, inv = { L: {}, data: {}, level: 8 };
  kitno.s = { m: 0, active: false, count: {} };
  const rows = new Function('inv', 'kitno', 'trainState', 'trialYards', 'trialRoundDone', 'TRAIN_KINDS', 'TRAIN_ROUND', 'NET_JOB_RATS', 'helmetRow', 'townHuntRows', `${code}\nreturn jobRows;`)(inv, kitno, () => train,
    () => TRAINERS.map(([area, town, name]) => ({ area, town, name })), (t, name) => Object.keys(TRAIN_KINDS).every((k) => ((t.yards[name] || {})[k] || 0) >= TRAIN_ROUND), TRAIN_KINDS, TRAIN_ROUND, NET_JOB_RATS, game['app/game/old-helmet.js'].helmetRow, game['app/game/town-hunts.js'].huntRows);
  assert.deepEqual(rows(), [], 'nothing before you say yes');
  inv.L.quests = { net: { s: 'active', n: 4 } }; assert.match(rows()[0].join(), /^The rat job,.*4\/10/);
  inv.data.leftTutorial = true; assert.deepEqual(rows(), [], 'there is no way back to the captain');
  inv.data.oldHelmet = { s: 1, k: { 'Pirate Marauder': 7 } }; assert.match(rows()[0].join(), /Marauders 7\/15/); inv.data.oldHelmet.s = 3; assert.deepEqual(rows(), []);   // F161
  kitno.s = { m: 0, active: true, count: { rat: 3 } }; assert.deepEqual(rows()[0], ['Grizzly Adams: mission 1 of 10', `Kill them all: rats 3/10, spiders 0/5.`, `${PREY.rat.where} ${PREY.spider.where}`]);
  kitno.s.count = { rat: 10 }; assert.ok(rows()[0][1].endsWith('spiders 0/5.') && rows()[0][2] === PREY.spider.where, 'only what is left');
  kitno.s.count = { rat: 10, spider: 5 }; assert.match(rows()[0][1], /^Done\. Go back to Grizzly/);
  kitno.s = { m: 1, active: false, count: {} }; assert.match(rows()[0].join(), /mission 2 of 10,Ask Grizzly/);
  // F215: after the fifth one the log leads on, and says the level
  kitno.level = () => inv.level; inv.level = 22; kitno.s = { m: 5, active: false, count: {} }; assert.match(rows()[0].join(), /mission 6 of 10,Reach level 25 \(now 22\), then ask Grizzly/);
  inv.level = 25; assert.match(rows()[0].join(), /mission 6 of 10,Ask Grizzly/); kitno.s = { m: 6, active: false, count: {} }; assert.match(rows()[0].join(), /mission 7 of 10,Ask Grizzly/, 'an old save with all six');
  inv.level = 34; kitno.s = { m: 7, active: false, count: {}, did: ['demon', 'tarantula'] }; assert.match(rows()[0].join(), /mission 8 of 10,Reach level 35 \(now 34\)/);
  kitno.s = { m: 8, active: false, count: {}, did: ['demon', 'tarantula', 'cyclops'] }; assert.match(rows()[0].join(), /mission 9 of 10,Reach level 55 \(now 34\)/); kitno.s = { m: 9, active: false, count: {}, did: ['demon', 'tarantula', 'cyclops', 'wyrm'] }; assert.match(rows()[0].join(), /mission 10 of 10,Reach level 60/); kitno.s = { m: 10, active: false, count: {}, did: ['demon', 'tarantula', 'cyclops', 'wyrm', 'dragon'] }; assert.deepEqual(rows().map((r) => r[0]), ['Turtle Trouble', "The Scarabs' Tomb", 'The Rotworm Cave', 'The Desert Road'], 'what the townspeople have for you, and their next one, from his fifth mission on'); inv.data.townHunts = Object.fromEntries(Object.keys(game['app/game/town-hunts.js'].TOWN_HUNTS).map((id) => [id, { s: 2 }])); inv.level = 25;
  train.q = 'active'; train.yards = { 'Brokk Ironfist': { melee: 5, archery: 5 }, 'Sergeant Brynja': { melee: 5, archery: 2 } };
  assert.equal(rows()[0][0], 'The trainers\' trial: 1 of 7 yards');
  assert.equal(rows()[0][3], 'Yards left'); assert.match(rows()[0][2], /^Carlin \(archery target 2\/5\), Svargrond on the ice island \(boat from the shore north-east of Venore\), Venore, Darashia, the coastal city on Kyra, the pyramid bazaar on Kyra\./);
});

test('from level 25 on he has more, and an old save keeps its place (F215)', async () => {
  const { KillingInTheNameOf } = game['app/game/kitno.js'], at = (s, lv) => { const k = new KillingInTheNameOf(); k.s = { count: {}, active: false, ...s }; k.level = () => lv; return k; };
  // five done: the tarantulas at 25, then the demon
  let k = at({ m: 5 }, 24); assert.match(k.talk('mission').text, /level 25, and you are level 24/); assert.ok(!k.talk('mission').ask); assert.match(k.talk('yes').text, /level 25/); assert.equal(k.s.active, false);
  k = at({ m: 5 }, 25); const ask = k.talk('mission'); assert.equal(ask.text, 'I have a mission for you to kill 20 tarantulas and 10 carrion worms, do you accept?'); assert.deepEqual(ask.voice, [], 'no voice with a hole in it');
  k.talk('yes'); assert.deepEqual(k.s, { count: {}, active: true, m: 5, on: 'tarantula' }); assert.equal(k.onKill('Giant Spider'), null); assert.equal(k.onKill('Tarantula'), 'tarantulas: 1/20'); assert.equal(k.onKill('Carrion Worm'), 'carrion worms: 1/10');
  k.level = () => 24; assert.match(k.talk('mission').text, /^Did you kill/, 'a mission you have taken stays yours when you lose a level');
  k.s.count = { tarantula: 20, carrionworm: 10 }; assert.deepEqual(k.talk('yes').reward, { exp: 10000, gold: 1000 }); assert.deepEqual(k.s, { count: {}, active: false, m: 6, did: ['tarantula'] });
  assert.equal(k.mission.id, 'cyclops'); assert.ok(k.has('tarantula') && !k.has('demon') && k.has(5));
  // on the sixth in an old save: the count stays, and the tarantulas come afterwards
  k = at({ m: 5, active: true, count: { cyclops: 12 } }, 30); assert.equal(k.progress(), 'cyclopes 12/30, demons 0/1'); assert.equal(k.onKill('Cyclops'), 'cyclopes: 13/30');
  k.s.count = { cyclops: 30, demon: 1 }; assert.equal(k.talk('yes').reward.exp, 50000); assert.equal(k.mission.id, 'tarantula');
  // all six in an old save: only the new one is left, and the demon's trophy stays
  k = at({ m: 6 }, 60); assert.equal(k.mission.id, 'tarantula'); assert.ok(k.has('demon')); k.talk('yes'); k.s.count = { tarantula: 20, carrionworm: 10 }; k.talk('yes'); assert.deepEqual(k.s.did, ['demon', 'tarantula']);
  k.talk('yes'); assert.equal(k.s.on, 'cyclops'); k.s.count = { cyclopscave: 20 }; assert.equal(k.talk('yes').reward.exp, 20000); k.talk('yes'); assert.equal(k.s.on, 'wyrm'); k.s.count = { wyrm: 10 }; assert.equal(k.talk('yes').reward.exp, 50000); k.talk('yes'); assert.equal(k.s.on, 'dragon'); k.s.count = { dragon: 5, dragonlord: 3 }; assert.equal(k.talk('yes').reward.exp, 60000); assert.equal(k.mission, null); assert.equal(k.s.m, k.missionCount);
  // enough of them live on the middle floor, the one he names
  const there = (type) => mapSpawnList({ areaKey: 'newisland', ...W.get('newisland') }).filter((s) => s.type === type && s.pos[1] < -35 && s.pos[1] > -40).reduce((n, s) => n + s.count, 0);
  assert.ok(there('Tarantula') >= 9 && there('Carrion Worm') >= 6);
  const ladder = Object.values(W.get('newisland').meta.caveWays).find((w) => w.link === 'ni-rolling-1-2').a, door = Object.values(W.get('newisland').meta.caveWays).find((w) => w.link === 'ni-rolling-caves').a; assert.ok(ladder[1] < door[1] - 150, 'the ladder down is at the north end');
});

test('the cyclopes at 35, and the demon alone as his last (F215)', async () => {
  const { KillingInTheNameOf } = game['app/game/kitno.js'], k = new KillingInTheNameOf(); k.s = { m: 6, active: false, count: {}, did: ['tarantula'] }; k.level = () => 35;
  const ask = k.talk('mission'); assert.equal(ask.text, 'I have a mission for you to kill 20 cyclopes, do you accept?'); assert.deepEqual(ask.voice, ['grizzly_mission_kill', 'grizzly_twenty', 'grizzly_cyclopes', 'grizzly_accept']);
  for (const v of ask.voice) assert.ok(fs.existsSync(new URL(`../../games/looting-legends-playtest/assets/voice/${v}.mp3`, import.meta.url)), v);
  k.talk('yes'); assert.equal(k.onKill('Cyclops'), 'cyclopes: 1/20'); k.s.count = { cyclopscave: 20 }; assert.deepEqual(k.talk('yes').reward, { exp: 20000, gold: 2000 });
  // F217: the wyrms come before the demon
  assert.match(k.talk('mission').text, /level 55, and you are level 35/); k.level = () => 55; assert.equal(k.talk('mission').text, 'I have a mission for you to kill 10 wyrms, do you accept?'); k.talk('yes'); assert.equal(k.onKill('Wyrm'), 'wyrms: 1/10'); k.s.count = { wyrm: 10 }; assert.deepEqual(k.talk('yes').reward, { exp: 50000, gold: 5000 }); assert.ok(k.has('wyrm'));
  assert.match(k.talk('mission').text, /level 60, and you are level 55/); k.level = () => 60;
  // then the dragons, with his own recorded words
  const fire = k.talk('mission'); assert.equal(fire.text, 'I have a mission for you to kill 5 dragons and 3 dragon lords, do you accept?'); for (const v of fire.voice) assert.ok(fs.existsSync(new URL(`../../games/looting-legends-playtest/assets/voice/${v}.mp3`, import.meta.url)), v); assert.equal(fire.voice.length, 7);
  const off = k.talk('yes').text; assert.match(off, /ask me "where"\. And take care: every death costs you XP, and a few can take the level away again\. For the reward you need level 57\.$/, 'L254'); assert.equal(k.onKill('Dragon'), 'dragons: 1/5'); assert.equal(k.onKill('Dragon Lord'), 'dragon lords: 1/3'); assert.equal(k.onKill('Dragon Hatchling'), null); k.s.count = { dragon: 5, dragonlord: 3 }; assert.deepEqual(k.talk('yes').reward, { exp: 60000, gold: 6000 }); assert.ok(k.has('dragon'));
  assert.equal(k.talk('mission').text, 'I have a mission for you to kill 1 demon, do you accept?'); assert.match(k.talk('yes').text, /when it is dead/); assert.equal(k.talk('yes').text, 'The demon is still alive.');
  k.onKill('Demon'); assert.deepEqual(k.talk('yes').reward, { exp: 60000, gold: 7500 }); assert.equal(k.mission, null); assert.ok(k.has('demon'));
  // the cave he sends you to: eight of them, a walk from the foot of the ladder
  const w = W.get('lootalulu').world, { stepHeight: UP, maxSlopeDeg } = game['app/sim/config.js'].MOVE, G = 0.5;
  assert.equal(mapSpawnList({ areaKey: 'lootalulu', ...W.get('lootalulu') }).filter((s) => s.type === 'Cyclops' && s.pos[1] < -35 && Math.hypot(s.pos[0] - 32, s.pos[2] - 104) < 30).reduce((n, s) => n + s.count, 0), 8);
  const foot = Object.values(W.get('lootalulu').meta.caveWays).find((c) => c.link === 'lootalulu-city-ladder').b, key = (i, j, y) => `${i},${j},${Math.round(y / 2.5)}`;
  const Q = [[Math.round(foot[0] / G), Math.round(foot[1] / G), foot[2]]], seen = new Set([key(...Q[0])]); let there = -1;
  for (let q = 0; q < Q.length && q < 60000 && there < 0; q++) {
    const [i, j, y] = Q[q]; if (y < -38 && Math.hypot(i * G - 32, j * G - 104) < 12) there = q;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = (i + a) * G, z = (j + b) * G, s = w.surfaceAt(x, z, y + UP), id = key(i + a, j + b, s.h);
      if (seen.has(id) || !(s.h - y <= UP) || y - s.h > 1 || s.slope > maxSlopeDeg * Math.PI / 180 || W.blocked('lootalulu', x, s.h + 0.02, z, { r: 0.3, soft: false })) continue;
      seen.add(id); Q.push([i + a, j + b, s.h, q]);
    }
  }
  assert.ok(there >= 0, 'you can walk down to them');
  let slope = 0; for (let q = there; q != null; q = Q[q][3]) if (Q[q][2] < -20) slope = Q[q][0] * G - foot[0]; assert.ok(Math.abs(slope - 60) < 15, `the slope starts ${slope} m east`);
});

test('the path to the wyrms starts where he says (F217)', async () => {
  const w = W.get('newisland').world, { maxSlopeDeg } = game['app/sim/config.js'].MOVE, [hx, hz] = game['app/data/npcs.js'].MAP_PLACES.find((p) => p[1] === 'Rolling Hills')[2];
  assert.equal(mapSpawnList({ areaKey: 'newisland', ...W.get('newisland') }).filter((s) => s.type === 'Wyrm' && s.pos[1] > 60).reduce((n, s) => n + s.count, 0), 5);
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), [fx, fz] = /wyrm: \{ area: 'newisland'.*?by: \{ x: (\d+), z: (\d+)/.exec(page).slice(1).map(Number); assert.ok(Math.abs(fx - hx - 175) < 12 && Math.abs(fz - hz - 235) < 12, `${fx - hx} east, ${fz - hz} south`);
  // from the foot of the path to the summit, only over steps you can take, and how long that is
  const Q = [[fx, fz, w.surfaceAt(fx, fz, 50).h, 0]], seen = new Set([`${fx},${fz}`]); let steps = 0;
  for (let q = 0; q < Q.length && !steps; q++) { const [x, z, y, n] = Q[q]; if (Math.hypot(x - 251, z + 179) < 8 && y > 70) steps = n; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const X = x + a, Z = z + b, s = w.surfaceAt(X, Z, y + 1), k = `${X},${Z}`; if (seen.has(k) || Math.abs(s.h - y) > 1.2 || s.slope > maxSlopeDeg * Math.PI / 180 || W.blocked('newisland', X, s.h + 0.02, Z, { r: 0.3, soft: false })) continue; seen.add(k); Q.push([X, Z, s.h, n + 1]); } }
  assert.ok(steps > 300 && steps < 500, `${steps} m`);
});

test('the ways to the dragons and to the dragon lords\' cave (F217)', async () => {
  const A = W.get('newisland'), w = A.world, { maxSlopeDeg } = game['app/sim/config.js'].MOVE, [bx, bz] = game['app/data/npcs.js'].MAP_PLACES.find((p) => p[1] === 'Pyramid bazaar')[2];
  const live = (type, cave) => mapSpawnList({ areaKey: 'newisland', ...A }).filter((s) => s.type === type && (s.pos[1] < 2) === cave).reduce((n, s) => n + s.count, 0);
  assert.deepEqual([live('Dragon', false), live('Dragon', true), live('Dragon Lord', true)], [6, 2, 2], 'as many as he says');
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), at = (prey) => new RegExp(`\\n  ${prey}: \\{ area: 'newisland', x: (-?[\\d.]+), z: (-?[\\d.]+), .*?by: \\{ x: (-?\\d+), z: (-?\\d+)`).exec(page).slice(1).map(Number);
  const mouth = Object.values(A.meta.caveWays).find((c) => c.link === 'ni-dragon-lair').a, [mx, mz] = at('dragonlord'); assert.ok(Math.hypot(mx - mouth[0], mz - mouth[1]) < 1 && Math.abs(bx - mx - 115) < 5 && Math.abs(mz - bz - 205) < 5);
  // from the bazaar each can be walked to nearly straight
  for (const prey of ['dragon', 'dragonlord']) {
    const [tx, tz, x0, z0] = at(prey), Q = [[x0, z0, w.surfaceAt(x0, z0, 60).h]], seen = new Set([`${x0},${z0}`]), L = Math.hypot(tx - x0, tz - z0); let ok = false;
    for (let q = 0; q < Q.length && !ok; q++) { const [x, z, y] = Q[q]; ok = Math.hypot(x - tx, z - tz) < 6; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + a, Z = z + b, s = w.surfaceAt(X, Z, y + 1), k = `${X},${Z}`; if (seen.has(k) || Math.abs((X - x0) * (tz - z0) - (Z - z0) * (tx - x0)) / L > 20 || Math.abs(s.h - y) > 1.2 || s.slope > maxSlopeDeg * Math.PI / 180 || w.isDeepWater(X, Z, s.h) || W.blocked('newisland', X, s.h + 0.02, Z, { r: 0.3, soft: false })) continue; seen.add(k); Q.push([X, Z, s.h]); } }
    assert.ok(ok, prey);
  }
});

test('Grizzly says that his fifth mission is for about level 20, and still gives it to anybody', () => {   // L247
  const { KillingInTheNameOf } = game['app/game/kitno.js'], k = new KillingInTheNameOf(); Object.assign(k.s, { m: 4, active: false, count: {} }); k.level = () => 14;
  const ask = k.talk('mission'); assert.equal(ask.text, 'I have a mission for you to kill 20 minotaurs and 5 cyclopes, do you accept? It is for about level 20, and you are level 14.'); assert.ok(ask.ask && ask.voice.length);
  k.level = () => 20; assert.equal(k.talk('mission').text, 'I have a mission for you to kill 20 minotaurs and 5 cyclopes, do you accept?');
  k.level = () => 14; k.talk('yes'); assert.equal(k.s.active, true);
  k.s = { m: 3, active: false, count: {} }; assert.doesNotMatch(k.talk('mission').text, /level/);
});
