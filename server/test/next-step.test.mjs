// The corner box on the first islands always names the next thing to do.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8');
const code = page.slice(page.indexOf('function nextStep() {'), page.indexOf('function openQuestLog() {'));

const step = ({ rats = 3, completed = true, meat = 9, level = 1, cls = 'none', been = false, z = -340, list = [] }) => new Function('areaKey', 'starterShore', 'ctrl', 'npcs', 'whereIs', 'voyageQuest', 'voyageMeat', 'readyToLeave', 'noClassYet', 'classOpen', 'LEAVE_LEVEL', 'CLASS_LEVEL', 'firstSteps', 'preyStep', `${code}\nreturn nextStep();`)(
  'island', (v) => v < -235, { pos: { x: 0, z } }, { list }, (who) => (list.includes(who) ? ', 40 m to the south' : ''), { rats, completed }, () => meat, () => level >= 10, () => cls === 'none' && !been, () => level >= 8, 10, 8, () => '', () => '. Hunt trolls, 40 m to the south');

test('from the first rat to the ship to the Mainland', () => {
  assert.equal(step({ completed: false, rats: 1, meat: 9 }), 'Voyage Supplies · Rats 1/3 · Meat 5/5');
  assert.equal(step({ completed: false }), 'Next: sail with Captain Seahorse');
  assert.equal(step({ level: 5 }), 'Next: reach level 8. Hunt trolls, 40 m to the south');
  assert.equal(step({ level: 8 }), 'Next: choose a class');
  assert.equal(step({ level: 8, cls: 'knight' }), 'Next: reach level 10. Hunt trolls, 40 m to the south');
  assert.equal(step({ level: 10, cls: 'knight' }), 'The ship to the Mainland is open');
  assert.equal(step({ level: 9, been: true }), 'Next: reach level 10. Hunt trolls, 40 m to the south', 'the human again, with a class to go back to');
  assert.equal(step({ level: 10 }), 'The ship to the Mainland is open');
  // how far and which way, and from the Hunting Island first home
  const list = ['Captain Seahorse', 'The Oracle'];
  assert.equal(step({ completed: false, list }), 'Next: sail with Captain Seahorse, 40 m to the south');
  assert.equal(step({ level: 8, list }), 'Next: choose a class with the Oracle, on the hill, 40 m to the south');
  assert.equal(step({ level: 10, list }), 'The ship to the Mainland is open, 40 m to the south');
  assert.equal(step({ level: 8, z: -50, list }), 'Next: choose a class. Sail home first'); assert.equal(step({ level: 10, z: -50, list }), 'The ship to the Mainland is open. Sail home first');
});

test('F229: the corner box says what to hunt, and sends you to the Hunting Island first', () => {
  const src = page.slice(page.indexOf('function preyStep() {'), page.indexOf('/** the corner box while you are on the first islands'));
  const say = (level, z, prey, area = 'island') => new Function('areaKey', 'starterShore', 'ctrl', 'whereIs', 'inv', 'firstPrey', 'wayTo', 'creatures', `let preyNow, preyT = 0; const preyGone = new Map();\n${src}\nreturn preyStep();`)(area, (v) => v < -235, { pos: { x: 0, z } }, () => ', 40 m to the south', { level }, () => prey, () => '90 m to the east');
  assert.equal(say(1, -340), ' on the Hunting Island. Sail with Captain Seahorse, 40 m to the south');
  assert.equal(say(1, -100, { many: 'rats', away: 90 }), '. Hunt rats, 90 m to the east'); assert.equal(say(4, -100, { many: 'trolls', away: 10 }), '. Hunt the trolls here');
  assert.equal(say(10, -100, null), ''); assert.equal(say(4, 0, null, 'lootalulu'), '');
});

test('the note at level 8 and the Quest Log tell you to build stairs up to the Oracle', () => {
  const way = page.match(/const oracleWay = .*/)[0];
  const says = (touch, device = 'keyboard') => new Function('TOUCH', 'input', 'myKey', `${way}\nreturn oracleWay();`)(touch, { device }, (a) => (a === 'build' ? 'B' : '?'));
  assert.match(says(false), /Build stairs up to her \(B\)/); assert.doesNotMatch(says(true), /\(B\)/);
  assert.match(says(false, 'gamepad'), /stairs up to her \(hold View\)/, 'L232: B dodges on a controller');
  assert.equal(page.split('oracleWay()').length - 1, 2, 'said in both places');
});

// ---------- F178: the first ten minutes on a phone
const from = page.indexOf('const wayTo = (p) =>'), first = page.slice(from, page.indexOf('/** the corner box while', from)), dir = page.slice(page.indexOf('function compass(dx, dz)'), page.indexOf('function supplyNow()'));
const steps = ({ pack = null, bag = false, rats = 0, y = 0, z = -340, area = 'island' }) => new Function('areaKey', 'starterShore', 'ctrl', 'npcs', 'inv', 'voyageQuest', 'caveWays', `${dir}${first}\nreturn firstSteps();`)(
  area, (v) => v < -235, { pos: { x: 0, y, z } }, { list: [{ name: 'Captain Seahorse', x: 64, z: -199 }, { name: 'Captain Seahorse', x: 0, z: -300 }] },
  { L: { equip: { pack } }, hadCaptainBag: bag }, { rats }, [{ a: { id: 384, x: 0, z: -341 } }, { a: { id: 430, x: 30, z: -340 } }]);

test('F178: first the bag, then the way down to the rats, with how far and which way', () => {
  assert.equal(steps({}), 'Next: get a bag from Captain Seahorse by his boat, 40 m to the south', 'the captain on this shore, not the one on the Hunting Island');
  assert.match(steps({ y: -9, rats: 3 }), /get a bag/, 'without it no meat fits, so it says so in the sewer too');
  assert.equal(steps({ bag: true }), 'Next: kill 3 rats in the sewer. The grate is 30 m to the east');
  assert.equal(steps({ pack: 1987, rats: 2 }), 'Next: kill 1 rat in the sewer. The grate is 30 m to the east');
  assert.equal(steps({ bag: true, y: -9 }), '', 'down there it counts them');
  assert.equal(steps({ bag: true, rats: 3 }), '');
  assert.equal(steps({ z: -100 }), ''); assert.equal(steps({ area: 'lootalulu' }), '');
});

test('whereIs: the captain on your own shore, and nobody who is not there', () => {
  const at = (z, name, area = 'island') => new Function('areaKey', 'starterShore', 'ctrl', 'npcs', `${dir}${first}\nreturn whereIs(${JSON.stringify(name)});`)(area, (v) => v < -235, { pos: { x: 0, y: 0, z } }, { list: [{ name: 'Captain Seahorse', x: 0, z: -199 }, { name: 'Captain Seahorse', x: 0, z: -300 }] });
  assert.equal(at(-340, 'Captain Seahorse'), ', 40 m to the south'); assert.equal(at(-179, 'Captain Seahorse'), ', 20 m to the north');
  assert.equal(at(-340, 'The Oracle'), ''); assert.equal(at(-340, 'Captain Seahorse', 'lootalulu'), '');
});

test('F178: the dark sewer names the button that makes light, until you have a class', () => {
  const at = page.indexOf('/** how to cast a light spell'), code = page.slice(at, page.indexOf('\n}', page.indexOf('function darkTip', at)) + 2);
  const tip = ({ level = 1, light = 0, device = 'touch', cls = 'none', slot = 4, id = 'practiseLight' }) => new Function('SPELLS', 'inv', 'classKey', 'lightLeft', 'carriedLight', 'input', 'padLayout', 'myKey', 'wheelSlots', `${code}\nreturn darkTip();`)(
    { practiseLight: { name: 'Practice Light' }, light: { name: 'Light', lvl: 8 }, greatLight: { name: 'Great Light', lvl: 13 } }, { level }, () => cls, () => light, () => 0, { device }, () => ({ spell: 'RB' }), (k) => (k === 'spell' ? 'R' : k.slice(3)), () => Array.from({ length: 8 }, (_, i) => (i === slot ? { k: 'spell', id } : null)));
  assert.match(tip({}), /tap Spell for Practice Light/); assert.match(tip({ device: 'gamepad' }), /press RB/); assert.match(tip({ device: 'keyboard' }), /press R /);
  assert.equal(tip({ light: 0.5 }), ''); assert.equal(tip({ level: 20 }), '');
  // F183: a new class has other spells on the button. The first cave on Kyra was black, and nothing said how to make light
  assert.match(tip({ level: 10, cls: 'knight' }), /hold Spell, turn to Support spells and pick Light\./); assert.match(tip({ level: 10, cls: 'knight', device: 'gamepad' }), /hold RB, turn/);
  assert.match(tip({ level: 10, cls: 'knight', device: 'keyboard' }), /press 5 for Practice Light/); assert.match(tip({ level: 10, cls: 'knight', device: 'keyboard', id: 'light' }), /press 5 for Light/); assert.match(tip({ level: 13, cls: 'knight', device: 'keyboard', id: 'greatLight' }), /press 5 for Great Light/); assert.match(tip({ level: 10, cls: 'knight', device: 'keyboard', slot: -1 }), /hold R, turn/);
});

test('nights with light: a class hears about its new light spell, and on its first night about that and not about Practice Light', () => {
  const at = page.indexOf('/** a light spell you have just learned'), code = page.slice(at, page.indexOf('\n}', page.indexOf('function torchTip', at)) + 2);
  const run = ({ level = 8, cls = 'knight', light = 0, bag = [], slots = [{ k: 'spell', id: 'light' }], device = 'keyboard' }, act) => { const said = [], seen = {};
    new Function('SPELLS', 'inv', 'classKey', 'lightLeft', 'carriedLight', 'input', 'padLayout', 'myKey', 'wheelSlots', 'hud', 'areaKey', 'tipsSeen', 'seenTip', 'LIT_LIGHTS', 'LIGHT_ON', 'LANTERN_PACK', 'setTimeout', `${code}\n${act}`)(
      { practiseLight: { name: 'Practice Light' }, light: { name: 'Light', lvl: 8, tell: 'Lights up' }, greatLight: { name: 'Great Light', lvl: 13, tell: 'Lights up all' } }, { level, L: { bag, equip: {} } }, () => cls, () => light, () => 0, { device }, () => ({ spell: 'RB' }),
      (k) => (k === 'spell' ? 'R' : k.slice(3)), () => slots, { toast: (m) => said.push(m) }, 'lootalulu', seen, (k) => { if (seen[k]) return true; seen[k] = 1; return false; }, { 2051: 22 }, { 2050: 2051 }, 11241, (f) => f()); return said; };
  assert.deepEqual(run({}, "newLight('light', 1);newLight(undefined, 1)"), ['New spell: Light. Lights up: press 1.']);
  assert.match(run({ level: 13, device: 'touch' }, "newLight('greatLight', 1)")[0], /hold Spell, turn to Support spells and pick Great Light\.$/);
  assert.deepEqual(run({ cls: 'none' }, "newLight('light', 1)"), []);
  const night = run({}, 'torchTip(true);torchTip(true)'); assert.equal(night.length, 1); assert.match(night[0], /^Night falls\. It's dark: press 1 for Light\. A torch works too/);
  assert.match(run({ cls: 'none' }, 'torchTip(true)')[0], /A torch shows you more than Practice Light/);
  assert.deepEqual(run({ light: 0.5 }, 'torchTip(true)'), []); assert.deepEqual(run({ bag: [2050] }, 'torchTip(true)'), []);
});
