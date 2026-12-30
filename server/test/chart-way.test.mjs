// The way to Gully's sea chart, in the page's words and the server's, is the way on Kyra's map (+z is south). It said south; the chest is north.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, W = await createWorld({ game, keys: ['newisland', 'lootalulu'], startArea: 'newisland' });
const page = fs.readFileSync(GAME_PAGE, 'utf8'), server = fs.readFileSync(new URL('../src/hq.mjs', import.meta.url), 'utf8');

test('the caves with the sea chart lie as Gully and the Quest Log say', async () => {
  const words = page.match(/var HQ_CAVES = '(.*)';/)[1];
  assert.equal(server.match(/const HQ_CAVES = '(.*)';/)[1], words, 'the server says the same');
  assert.equal(words, 'The way in is 215 metres south of the hilltop. The first ladder down is at the north end, the second back at the south end, and the chest is far to the north.');
  const hill = game['app/data/npcs.js'].MAP_PLACES.find(([a, n]) => a === 'newisland' && n === 'Rolling Hills')[2];
  const way = (link) => Object.values(W.get('newisland').meta.caveWays).find((w) => w.link === link).a, chest = page.match(/HQ_CHART = \{ x: (-?\d+), z: (-?\d+)/).slice(1).map(Number);
  const door = way('ni-rolling-caves'), first = way('ni-rolling-1-2'), second = way('ni-rolling-2-3');
  assert.ok(Math.abs(Math.hypot(door[0] - hill[0], door[1] - hill[1]) - 215) < 15 && door[1] > hill[1]);
  assert.ok(first[1] < door[1] - 150, 'the first ladder is north'); assert.ok(second[1] > first[1] + 150, 'the second is back south'); assert.ok(chest[1] < second[1] - 150, 'the chest is north again');
});

test('the corner box names the next step of the home quest', () => {
  const code = page.slice(page.indexOf('function mainlandStep() {'), page.indexOf('function hqTalk(npc, topic) {'));
  const at = (q, { lv = 40, m = 6, active = false, done = false, trial = 'done', left = 0, area = 'newisland', gold = 5000, bank = 0, cls = 'knight', waits = 0, hunt = null, ahead = null, helmet = null, helmetAt = 0 } = {}) => new Function('hqState', 'inv', 'kitno', 'trainState', 'HQ', 'hqMissions', 'trialYards', 'trialRoundDone', 'areaKey', 'hqCampsLeft', 'HQ_CAMPS', 'hqTasksLeft', 'noClassYet', 'classOpen', 'helmetStep', 'townHuntStep', 'townHuntAhead', 'helmetNext', 'helmetWaits', `${code}\nreturn mainlandStep();`)(
    () => ({ chart: false, ...q }), { level: lv, gold, bank }, { s: { m, active }, mission: m < 6 ? {} : null, done: () => done, waits, left: () => 'goblins 3/20' }, () => ({ q: trial }), { lvl: [10, 15, 20, 25], missions: 2, deed: 5000 }, () => m,
    () => [{ name: 'a' }, { name: 'b' }], (t, n) => n === 'a', area, () => Array(left).fill(0), [0, 0, 0], () => Array(left).fill(0), () => cls === 'none', () => lv >= 8, () => null, (_, a) => (a ? null : hunt), () => ahead, () => helmet, () => helmetAt);
  assert.equal(at({ step: 0 }), 'Next: talk to Registrar Quill');
  assert.equal(at({ step: 0 }, { cls: 'none' }), 'Next: choose a class'); assert.equal(at({ step: 0 }, { lv: 8 }), 'Next: reach level 10');
  // F184: a mission you have taken shows before you ever spoke with Quill too
  assert.equal(at({ step: 0 }, { m: 0, active: true }), 'Mission · goblins 3/20'); assert.equal(at({ step: 0 }, { m: 0, active: true, done: true }), 'Next: back to Grizzly Adams'); assert.equal(at({ step: 0 }, { m: 0 }), 'Next: talk to Registrar Quill');
  assert.equal(at({ step: 1 }, { gold: 700, bank: 500 }), 'Gold for the deed · 1,200/5,000'); assert.equal(at({ step: 1 }, { gold: 700, bank: 4300 }), 'Next: get your gold from a banker');
  // L236: while the gold is short a mission or a townsperson's hunt comes first, they pay some of it
  const poor = { lv: 16, gold: 700 }; assert.equal(at({ step: 1 }, { ...poor, m: 3 }), 'Next: a mission from Grizzly Adams'); assert.equal(at({ step: 1 }, { ...poor, m: 3, active: true }), 'Mission · goblins 3/20');
  assert.equal(at({ step: 1 }, { ...poor, m: 4, active: true, done: true }), 'Next: back to Grizzly Adams'); assert.equal(at({ step: 1 }, { ...poor, hunt: 'Next: a hunt from Anhur the Sentinel' }), 'Next: a hunt from Anhur the Sentinel');
  assert.equal(at({ step: 1 }, { ...poor, m: 5, waits: 25 }), 'Gold for the deed · 700/5,000');
  // and Grizzly's fifth mission waits until 20: it stood before the hunts for 16 and 18
  const fifth = { lv: 16, m: 4 }, anhur = 'Next: a hunt from Anhur the Sentinel';
  for (const q of [[{ step: 2 }, {}], [{ step: 1 }, { gold: 700 }]]) {
    assert.equal(at(q[0], { ...fifth, ...q[1], hunt: anhur }), anhur); assert.equal(at(q[0], { ...fifth, ...q[1], hunt: anhur, active: true }), anhur);
    assert.equal(at(q[0], { ...fifth, ...q[1] }), q[1].gold ? 'Gold for the deed · 700/5,000' : 'Next: reach level 20');
    assert.equal(at(q[0], { ...fifth, ...q[1], active: true }), 'Mission · goblins 3/20'); assert.equal(at(q[0], { ...fifth, ...q[1], active: true, done: true }), 'Next: back to Grizzly Adams');
    assert.equal(at(q[0], { ...fifth, ...q[1], lv: 20, hunt: anhur, active: true }), 'Mission · goblins 3/20');
  }
  assert.equal(at({ step: 1 }, { lv: 14, m: 4 }), 'Next: reach level 15');
  assert.equal(at({ step: 1 }, { lv: 16, m: 4 }), 'Next: buy the deed from Quill');
  assert.equal(at({ step: 1 }, { m: 0 }), 'Next: a mission from Grizzly Adams'); assert.equal(at({ step: 1 }, { m: 1, active: true }), 'Mission · goblins 3/20');
  assert.equal(at({ step: 1 }, { m: 1, active: true, done: true }), 'Next: back to Grizzly Adams');
  assert.equal(at({ step: 1 }, { trial: 'new' }), 'Next: ask a trainer about the trial'); assert.equal(at({ step: 1 }, { trial: 'active' }), "Trainers' trial · 1/2 yards");
  assert.equal(at({ step: 1 }), 'Next: buy the deed from Quill'); assert.equal(at({ step: 2 }, { lv: 17 }), 'Next: reach level 20'); assert.equal(at({ step: 2 }, { lv: 17, m: 2 }), 'Next: a mission from Grizzly Adams');
  assert.equal(at({ step: 2 }), 'Next: find First Mate Gully'); assert.equal(at({ step: 3 }), "Next: find Gully's sea chart"); assert.equal(at({ step: 3, chart: true }), 'Next: take Gully his sea chart');
  // F198: a mission you have taken comes first with the sea chart too, and one that is done until you live on the island
  for (const step of [2, 3]) { assert.equal(at({ step }, { m: 3, active: true }), 'Mission · goblins 3/20'); assert.equal(at({ step }, { m: 3, active: true, done: true }), 'Next: back to Grizzly Adams'); }
  assert.equal(at({ step: 4 }, { left: 3, m: 3, active: true }), 'Next: sail with First Mate Gully'); assert.equal(at({ step: 4 }, { left: 3, m: 3, active: true, done: true }), 'Next: back to Grizzly Adams');
  assert.equal(at({ step: 4 }, { left: 2, area: 'homestead', m: 3, active: true, done: true }), 'Clear the island · 1/3 camps');
  assert.equal(at({ step: 4 }, { left: 3 }), 'Next: sail with First Mate Gully'); assert.equal(at({ step: 4 }, { left: 2, area: 'homestead' }), 'Clear the island · 1/3 camps'); assert.equal(at({ step: 4 }, { area: 'homestead' }), 'Next: light the old lighthouse');
  assert.equal(at({ step: 5 }, { left: 1 }), 'Next: build and farm on your island'); assert.equal(at({ step: 5 }), 'Next: talk to Old Hester');
  assert.equal(at({ step: 6 }), "Settler's Isle is your home"); assert.equal(at({ step: 6 }, { m: 4 }), 'Next: a mission from Grizzly Adams');
  // whichever is nearest, Grizzly's next mission or the next hunt of a townsman: at 36 it said 55, past three hunts
  assert.equal(at({ step: 6 }, { lv: 36, m: 5, waits: 55, ahead: { lvl: 40 } }), 'Next: reach level 40'); assert.equal(at({ step: 6 }, { lv: 24, m: 5, waits: 25, ahead: { lvl: 40 } }), 'Next: reach level 25'); assert.equal(at({ step: 6 }, { ahead: { lvl: 45 } }), 'Next: reach level 45');
  // L209: the captain's helmet at level 30 is one of them, and with nothing nearer to do the box sends you to ask for it. At 26 it said 35, and so it did at 30
  assert.equal(at({ step: 6 }, { lv: 26, m: 5, waits: 35, ahead: { lvl: 40 }, helmetAt: 30 }), 'Next: reach level 30');
  assert.equal(at({ step: 6 }, { lv: 31, m: 5, waits: 35, ahead: { lvl: 40 }, helmet: 'Next: ask First Mate Gully about the helmet' }), 'Next: ask First Mate Gully about the helmet');
  assert.equal(at({ step: 6 }, { lv: 35, m: 5, helmet: 'Next: ask First Mate Gully about the helmet' }), 'Next: a mission from Grizzly Adams');
  assert.equal(at({ step: 6 }, { m: 5, waits: 25 }), 'Next: reach level 25'); assert.equal(at({ step: 6 }, { hunt: 'Next: a hunt from Anhur the Sentinel' }), 'Next: a hunt from Anhur the Sentinel'); assert.equal(at({ step: 3 }, { m: 5, waits: 25 }), "Next: find Gully's sea chart");   // F215
});

test('the corner box says how far and which way the next person is, round the mountain by Lootalulu\'s harbour', async () => {   // F181
  const code = page.slice(page.indexOf('const ROUND_MOUNTAIN = '), page.indexOf('function mainlandStep() {'));
  const all = [['The Oracle', 13, -77], ['The Oracle', -98, -214], ['Registrar Quill', 27, -64], ['Brokk Ironfist', 39, -77], ['Harbourmaster Tobias', -84, 268]].map(([name, x, z]) => ({ name, x, z }));
  const at = (x, z, task, area = 'lootalulu', list = all, prey = '') => new Function('ctrl', 'npcs', 'areaKey', 'TRAINERS', 'wayTo', 'kitno', `${code}; return stepWay(${JSON.stringify(task)});`)({ pos: { x, z } }, { list }, area, [['lootalulu', 'the dwarven city', 'Brokk Ironfist']],
    (p) => `${Math.round(Math.hypot(p.x - x, p.z - z))} m`, { prey: () => prey });
  assert.equal(at(-88, 268, 'Next: choose a class'), ' with the Oracle in the dwarven city, first 206 m, round the mountain');
  assert.equal(at(-88, 268, 'Next: choose a class', 'lootalulu', [{ name: 'The Oracle', x: -328, z: 18 }]), '', 'no way to Venore while the city is still coming');
  assert.equal(at(-98, 62, 'Next: choose a class'), ' with the Oracle in the dwarven city, 178 m', 'past the mountain: straight there');
  assert.equal(at(-100, -200, 'Next: choose a class'), ' with the Oracle, 14 m', 'the nearest one elsewhere');
  assert.equal(at(27, -60, 'Next: talk to Registrar Quill'), ', 4 m'); assert.equal(at(39, -70, 'Next: ask a trainer about the trial'), ', 7 m');
  assert.equal(at(27, -60, 'Next: a mission from Grizzly Adams'), ' on Kyra, by ship from the harbour, first 175 m, round the mountain');
  assert.equal(at(0, 0, 'Next: a mission from Grizzly Adams', 'newisland', [{ name: 'Grizzly Adams', x: 0, z: 9 }]), ', 9 m');
  assert.equal(at(0, 0, 'Next: find Gully\'s sea chart'), ' in the caves on Kyra'); assert.equal(at(0, 0, 'Next: choose a class', 'cave', []), '');
});

test('the corner box says where the caves with the sea chart are, and it is right', async () => {   // F198
  const code = page.slice(page.indexOf('const CHART_WAY_IN = '), page.indexOf('function stepWay(task) {'));
  const at = (x, y, z, area = 'newisland') => new Function('ctrl', 'areaKey', 'wayTo', `${code}; return chartWay();`)({ pos: { x, y, z } }, area, (p) => `${Math.round(Math.hypot(p.x - x, p.z - z))} m`);
  assert.equal(at(62, 4, 232), ', the cave is 192 m'); assert.equal(at(4, 5, 52), ' down in this cave'); assert.equal(at(4, -24, 52), '', 'in the caves the ladders are in the Quest Log'); assert.equal(at(0, 5, 0, 'homestead'), '');
  const door = Object.values(W.get('newisland').meta.caveWays).find((w) => w.link === 'ni-rolling-caves').a;
  const [x, z] = /CHART_WAY_IN = \{ x: (-?\d+), z: (-?\d+)/.exec(code).slice(1).map(Number); assert.ok(Math.hypot(door[0] - x, door[1] - z) < 3);
});

test('the corner box says where the mission\'s creatures are, and it is right', async () => {   // F183
  const from = page.indexOf('const PREY_AT = '), code = page.slice(from, page.indexOf('function stepWay(task) {'));
  const at = (x, z, prey, area = 'newisland') => new Function('ctrl', 'areaKey', 'wayTo', `${code}; return preyWay('${prey}');`)({ pos: { x, z } }, area, (p) => `${Math.round(Math.hypot(p.x - x, p.z - z))} m`);
  assert.equal(at(5, -165, 'rat'), ' · first to the pyramid bazaar, 272 m'); assert.equal(at(-226, -30, 'rat'), ' · 124 m'); assert.equal(at(-230, -150, 'rat'), '', 'you are there');
  assert.equal(at(5, -165, 'spider'), ' · on Lootalulu'); assert.equal(at(4, -72, 'spider', 'lootalulu'), ' · 140 m'); assert.equal(at(0, 0, 'wolf', 'lootalulu'), ' · on Kyra');
  assert.equal(at(0, 0, 'minotaur'), '', 'several places: the Quest Log says them'); assert.equal(at(0, 0, 'rat', 'homestead'), ''); assert.equal(at(0, 0, ''), '');
  assert.equal(at(5, -165, 'tarantula'), ' · the cave is 215 m'); assert.equal(at(0, 0, 'tarantula', 'lootalulu'), ' · on Kyra');   // F215
  const up = (x, y, z) => new Function('ctrl', 'areaKey', 'wayTo', `${code}; return preyWay('wyrm');`)({ pos: { x, y, z } }, 'newisland', (p) => `${Math.round(Math.hypot(p.x - x, p.z - z))} m`);   // F217: one way up the mountain
  assert.equal(up(5, 21, -165), ' · first to the path up the east mountain, 299 m'); assert.equal(up(213, 17, 61), ' · 243 m', 'on the path'); assert.equal(up(251, 73, -175), '');
  const lair = (x, y, z) => new Function('ctrl', 'areaKey', 'wayTo', `${code}; return preyWay('dragonlord');`)({ pos: { x, y, z } }, 'newisland', (p) => `${Math.round(Math.hypot(p.x - x, p.z - z))} m`);   // the dragons
  assert.equal(at(5, -165, 'dragon'), ' · first to the pyramid bazaar, 272 m'); assert.equal(at(-244, -17, 'dragon'), ' · 203 m'); assert.equal(lair(5, 21, -165), ' · first to the pyramid bazaar, 272 m'); assert.equal(lair(-345, 8, 142), ' · the cave is 50 m'); assert.equal(lair(-357, 21, 187), ' · in this cave'); assert.equal(lair(-402, 0, 188), '', 'inside');
  // on the maps: such a creature, or the way in to it, is right there
  const { PREY } = game['app/game/kitno.js'], { mapSpawnList } = game['app/game/map-spawns.js'];
  const AT = new Function(`${code}; return PREY_AT;`)();
  for (const [prey, w] of Object.entries(AT)) if (w.cave) assert.ok(Object.values(W.get(w.area).meta.caveWays).some((c) => Math.hypot(c.a[0] - w.x, c.a[1] - w.z) < 3), prey); else assert.ok(mapSpawnList({ areaKey: w.area, ...W.get(w.area) }).some((s) => PREY[prey].names.includes(s.type) && Math.hypot(s.pos[0] - w.x, s.pos[2] - w.z) < 15), prey);
});
