// L227: the mark on the map stands where the corner box sends you, and with no quest open the box and the Quest Log say what to hunt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, page = fs.readFileSync(GAME_PAGE, 'utf8');
const { FREE_HUNTS, freeHunt, TOWN_HUNTS } = game['app/game/town-hunts.js'], { mapSpawnList } = game['app/game/map-spawns.js'];
const W = await createWorld({ game, keys: ['lootalulu', 'newisland'], startArea: 'lootalulu' });
const cut = (a, b) => { const i = page.indexOf(a), j = page.indexOf(b, i); assert.ok(i > 0 && j > i, a); return page.slice(i, j); };
const MATES = [{ name: 'Harbourmaster Tobias', x: -84, z: 266 }, { name: 'First Mate Gully', x: 62, z: 237 }];

/** what the box says and where the mark stands, worked out as the game does it once a second */
function box(task, { area = 'newisland', x = 0, z = 0, y = 5, level = 23, cls = 'knight', done = [], tride = null, list = [MATES[area === 'newisland' ? 1 : 0]] } = {}) {
  const way = cut('let wayPin = null', '/** the very first steps'), steps = cut('const ROUND_MOUNTAIN = ', 'function mainlandStep() {');
  const frame = cut('wayPin = null; homeTask = mainlandStep();', '/* F226: on the t').replace(/;?\s*$/, ';');
  return new Function('ctrl', 'npcs', 'areaKey', 'TRAINERS', 'compass', 'inv', 'classKey', 'freeHunt', 'townHuntPlace', 'kitno', 'tride', 'mainlandStep', `${way}\n${steps}\nlet homeTask = ''; ${frame} return { says: homeTask, pin: stepPin };`)(
    { pos: { x, y, z } }, { list }, area, [], () => 'north', { level, data: { townHunts: Object.fromEntries(done.map((id) => [id, { s: 2, k: {} }])) } }, () => cls, freeHunt, () => null, { prey: () => 'rat' }, tride, () => task);
}

test('the mark stands where the box sends you: at the person, at the next boat, at the ship to the other island', () => {
  assert.deepEqual(box('Next: find First Mate Gully').pin, { x: 62, z: 237 });
  assert.deepEqual(box('Next: find First Mate Gully', { x: 430, z: -214 }).pin, { x: 375, z: -217 }, 'from the turtle islands first to the turtle');
  assert.deepEqual(box('Next: beat the pirates off Kyra', { area: 'lootalulu' }).pin, { x: -84, z: 266 }, 'to the ship');
  assert.deepEqual(box('Next: beat the pirates off Kyra', { area: 'lootalulu', list: [] }).pin, null);
  assert.equal(box('Next: find First Mate Gully', { tride: {} }).pin, null, 'none while the turtle carries you');
  assert.match(page, /if \(stepPin && hud\.started\) out\.unshift\(\{ \.\.\.stepPin, kind: 'step', under: true \}\)/);
});

test('with no quest open the box says what to hunt at your level, and the mark goes there', () => {
  let b = box('Next: reach level 25', { x: 71, z: 226 });
  assert.equal(b.says, 'Next: reach level 25. Hunt turtles, first to the giant turtle, on the north shore, 500 m to the north'); assert.deepEqual(b.pin, { x: 87, z: -274 });
  assert.equal(box('Next: reach level 25', { x: 430, z: -214 }).says, 'Next: reach level 25. Hunt the turtles here');
  b = box('Next: reach level 40', { level: 36, x: 2, z: 60 }); assert.match(b.says, /Hunt scarabs, first to the pyramid bazaar/); assert.deepEqual(b.pin, { x: -226, z: -22 });
  b = box('Next: reach level 40', { level: 36, x: -214, z: -190 }); assert.match(b.says, /Hunt scarabs, 295 m/); assert.deepEqual(b.pin, { x: -510.7, z: -190 });
  assert.match(box('Next: reach level 40', { level: 36, x: 430, z: -214 }).says, /Hunt scarabs, first to the giant turtle/);
  assert.equal(box('Next: reach level 40', { level: 36, x: -505, z: -163, y: -7 }).says, 'Next: reach level 40. Hunt the scarabs here', 'in the tomb');
  assert.equal(box('Next: reach level 40', { level: 36, x: 2, z: 50, y: -30 }).says, 'Next: reach level 40. Hunt scarabs', 'in another cave');
  assert.match(box('Next: reach level 40', { level: 36, cls: 'druid', x: 71, z: 226 }).says, /Hunt turtles/);
  b = box('Next: reach level 40', { level: 36, area: 'lootalulu' }); assert.equal(b.says, 'Next: reach level 40. Hunt scarabs on Kyra'); assert.deepEqual(b.pin, { x: -84, z: 266 });
  b = box('Next: reach level 10', { level: 8, area: 'lootalulu', x: -88, z: 268 }); assert.match(b.says, /Hunt Swamp Trolls, first .* round the mountain/); assert.deepEqual(b.pin, { x: -98, z: 62 });
  // L236: the deed's gold comes from hunting, and scarabs leave none
  b = box('Gold for the deed · 800/5,000', { level: 16, area: 'lootalulu', x: -88, z: 268 }); assert.match(b.says, /^Gold for the deed · 800\/5,000\. Hunt orcs, /); assert.deepEqual(b.pin, { x: -364, z: 256 });
  assert.equal(box('Gold for the deed · 800/5,000', { level: 16 }).says, 'Gold for the deed · 800/5,000. Hunt orcs on Lootalulu'); assert.match(box('Gold for the deed · 800/5,000', { level: 40, x: 71, z: 226 }).says, /Hunt turtles/);
  assert.match(box("Settler's Isle is your home", { level: 70 }).says, /home\. Hunt scarabs/); assert.equal(box("Settler's Isle is your home", { level: 70, area: 'homestead' }).says, "Settler's Isle is your home");
});

test('from level 16 the box names the rotworms, with a warning, once their hunt for Anhur is done', () => {   // L247
  const at = (level, o) => box('Next: reach level 20', { level, done: ['rotworms'], x: 71, z: 226, ...o }), says = (level, o) => at(level, o).says;
  assert.match(says(16), /^Next: reach level 20\. Hunt rotworms, first to the pyramid bazaar, .*\. Stronger than orcs: bring potions or a friend$/); assert.deepEqual(at(16).pin, { x: -226, z: -22 });
  assert.equal(says(19, { area: 'lootalulu' }), 'Next: reach level 20. Hunt rotworms on Kyra. Stronger than orcs: bring potions or a friend');
  assert.equal(says(17, { x: -545, z: 135, y: -7 }), 'Next: reach level 20. Hunt the rotworms here');
  assert.match(says(15), /Hunt orcs on Lootalulu$/); assert.match(says(16, { done: [] }), /Hunt orcs on Lootalulu$/, 'not before he sent you there'); assert.match(says(20), /Hunt turtles/);
  assert.match(box('Gold for the deed · 800/5,000', { level: 17, done: ['rotworms'] }).says, /Hunt rotworms/);
});

test('there is something for every level and class, it lives there, and the Quest Log says how to get there', () => {
  for (const cls of ['none', 'knight', 'paladin', 'sorcerer', 'druid']) for (let l = 8; l < 120; l++) assert.ok(freeHunt(l, cls), `${cls} ${l}`);
  assert.deepEqual([12, 25, 35, 45].map((l) => freeHunt(l, 'sorcerer').many), ['orcs', 'turtles', 'turtles', 'scarabs']); assert.equal(freeHunt(30, 'paladin').many, 'scarabs');
  const kinds = { 'Swamp Trolls': ['Swamp Troll'], orcs: ['Orc'], rotworms: ['Rotworm'], turtles: ['Tortoise', 'Toad'], scarabs: ['Scarab'] };
  for (const H of FREE_HUNTS) {
    const t = H.there, live = mapSpawnList({ areaKey: H.area, ...W.get(H.area) }).filter((s) => kinds[H.many].includes(s.type) && (t ? s.pos[0] > t[0] && s.pos[0] < t[1] && s.pos[2] > t[2] && s.pos[2] < t[3] : Math.hypot(s.pos[0] - H.x, s.pos[2] - H.z) < 80));
    assert.ok(live.reduce((n, s) => n + s.count, 0) >= 8, `${H.many}: ${live.length}`);
    if (H.below > 10) { const say = H.text(); assert.match(say, /Kyra|Lootalulu/); assert.doesNotMatch(say, /undefined|count as/); }
  }
  // from the Rolling Hills and the harbour the straight way to the tomb ends at deep water, so by the bazaar; TOWN_HUNTS' own way goes on from there
  const by = freeHunt(50, 'knight').by; assert.equal(by.length, TOWN_HUNTS.scarabs.by.length + 1);
  const { world } = W.get('newisland'); assert.ok(!world.isDeepWater(by[1].x, by[1].z, world.surfaceAt(by[1].x, by[1].z, 50).h));
  assert.match(page, /\.\.\.hqRows\(\),\n[^\n]*mainlandStep\(\)[^\n]*nothingOpen\(t\)[^\n]*'What to hunt'/);
});
