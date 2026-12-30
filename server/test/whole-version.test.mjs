// L230: the newest version as a whole. What got in the way of something else or said it twice; how it looks was tried in the real page (handoff/L230.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8');
const cut = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to, a); assert.ok(a >= 0 && b > a, from); return page.slice(a, b); };
const pretend = (env, code) => new Function('env', `with (env) { ${code} }`)(env);

test('the first line of a new game stays the same while the captain is still on his way', () => {
  const at = (more) => pretend({ areaKey: 'island', starterShore: () => true, ctrl: { pos: { x: 0, y: 0, z: -340 } }, inv: { L: { equip: {} } }, voyageQuest: { rats: 0 }, npcs: { list: [] }, wayTo: () => '80 m to the south-east',
    caveWays: [{ a: { id: 430, z: -340 } }], ...more }, `${cut('function firstSteps() {', '/** where somebody on your own shore stands')} return firstSteps();`);
  assert.equal(at({}), 'Next: get a bag from Captain Seahorse by his boat', 'not the rats, which come after the bag');
  assert.equal(at({ npcs: { list: [{ name: 'Captain Seahorse', z: -340 }] } }), 'Next: get a bag from Captain Seahorse by his boat, 80 m to the south-east');
  assert.match(at({ inv: { L: { equip: { pack: 1987 } } } }), /^Next: kill 3 rats/);
  assert.match(page, /hud\.questButton\.hidden = stillAway\(\) \|\| onStandIn\(\) \|\|/, 'and no way is told from an island that is still being made');
});

test('alone, too, an old save has time to look round between two windows of news', () => {
  const shown = [], env = { window: {}, ONLINE: false, net: null, hud: { started: true, toast() {} }, health: {}, areaLoading: false, battleLeft: () => 0, STAM: { fight: 60 }, reportEl: { hidden: true }, menu: {}, invUI: {}, craftUI: {}, wheel: {}, build: {}, npcs: {},
    voyage: null, askEl: null, petUi: {}, sleepState: {}, cartRide: null, ctrl: { pos: { x: 0, y: 0, z: 0 } }, creatures: { list: [] }, inv: { level: 27, topLevel: 27, data: { leftTutorial: true }, L: {} }, JOIN_WAITS: 'w', JOINED: 'j', saveNotices() {}, escHtml: (x) => x,
    joinRows: () => [['', '']], notices: { w: {}, classes8: 1 }, CLASS_LEVEL: 8, PROTECT_LEVEL: 10, PVP_CONFIG: {}, RAID_CONFIG: { minLevel: 20 }, classKey: () => 'knight', raids: { over: () => true }, showReport: (t) => { shown.push(t); env.reportEl.hidden = false; } };
  const step = pretend(env, `${cut('const NOTE_QUIET = ', 'setInterval(noticeStep, 1000);')} return noticeStep;`), wait = (n) => { for (let i = 0; i < n; i++) step(); };
  wait(4); assert.deepEqual(shown, ['ONE SHARED BACKPACK']);
  env.reportEl.hidden = true; wait(15); assert.equal(shown.length, 1, 'the second came two seconds after the first');
  wait(10); assert.deepEqual(shown.slice(1), ['LEVEL 10: THE WORLD GETS DANGEROUS']);
});

test('a new level tells of its skill point online, where the point comes a moment later, and only when one comes', () => {
  const up = (online, level, L) => { let said = ''; const env = { inv: { L, current: 'none' }, ONLINE: online, syncKit() {}, magic: {}, health: {}, sfx: { buf: {}, synth() {} }, spellFx: { celebrateLevel() {}, text: (at, t) => { env.at = at; } }, overPos: (y) => y, maxHpFor: (c, l) => l * 5, maxManaFor: (c, l) => l * 5,
    classKey: () => 'none', hud: { toast: (m) => { said = m; } }, input: { device: 'keyboard' }, myKey: () => 'K', SPELLS: { beacon: { lvl: 99 } }, newLight() {} };
  pretend(env, cut('inv.onLevelUp = (level, previous) => {', '\n};') + '\n}; inv.onLevelUp(' + level + ', ' + (level - 1) + ');'); assert.ok(env.at > 2.4, 'above the experience, not in it'); return said; };
  assert.equal(up(true, 2, { points: 0, best: { level: 1 } }), 'You advanced to level 2: +5 health, +5 mana. Press K to spend your skill point.');
  assert.equal(up(true, 2, { points: 0 }), up(true, 2, { points: 0, best: { level: 1 } }));
  assert.equal(up(true, 9, { points: 0, best: { level: 12 } }), 'You advanced to level 9: +5 health, +5 mana.', 'won back after a death: no new point');
  assert.equal(up(false, 9, { points: 0, best: { level: 9 } }), 'You advanced to level 9: +5 health, +5 mana.');
  assert.match(page, /data-a="spend">Spend a skill point \(/); assert.doesNotMatch(page, /Spend a level point|attack points/, 'one name for it');
});

test('an invitation says the button that stands there, once', () => {
  const how = (device) => pretend({ input: { device }, myKey: () => 'E' }, `return (${page.match(/^  joinHow: (.*),   \/\/ L230/m)[1]})();`);
  assert.equal(how('keyboard'), 'Press E to join.'); assert.equal(how('touch'), 'Tap the button to join.'); assert.match(how('gamepad'), /button/);
  assert.match(readFileSync(new URL('../src/party.mjs', import.meta.url), 'utf8'), /invited you to their party\.`/);
});

test('from the sewer nobody picks the blueberries on the grass above', () => {
  const src = cut('  berryAhead(px, pz, yaw, y) {', '\n  // pick it: 3 blueberries'), B = new Function('BLUEBERRY_BUSH', `return class { ${src} };`)(2785), b = new B();
  b.world = {}; b.nodes = [{ kind: 'berry', id: 2785, regrow: 0, x: 0, z: 1, r: 0.4, y: 0.5 }];
  assert.equal(b.berryAhead(0, 0, 0, 0.6), b.nodes[0]); assert.equal(b.berryAhead(0, 0, 0, -7), null);
});

test('several calling cards at once are one short line', () => {
  let said = ''; const S = { q: 3, k: 0, p: 0, lv: 8 }, c = { stats: [], seen: [] };
  const env = { cardData: () => c, cardStats: () => S, inv: { save() {} }, hud: { toast: (m) => { said = m; } }, CARD_STATS: [{ key: 'q', need: 1, label: 'Quests completed' }], CARD_DESIGNS: [{ id: 'a', name: 'Questbound', ok: (s) => s.q >= 3 }, { id: 'b', name: 'Night Sky', ok: (s) => s.lv >= 8 }] };
  const check = pretend(env, `${cut('function cardCheck(quiet) {', '\n}\n')}\n} return cardCheck;`);
  check(); assert.equal(said, 'Unlocked: Quests completed on your calling card, and the Questbound and Night Sky calling cards! (Inventory: click your card to change it.)');
  said = ''; check(); assert.equal(said, '');
  c.seen = ['a']; check(); assert.equal(said, 'Unlocked: the Night Sky calling card! (Inventory: click your card to change it.)');
});

test('waking up in a temple you read that it is safe, not that players can fight there', () => {
  const src = page.match(/hud\.toast\((`\$\{q\.name\[0\].*?`), 2\.6\);   \/\/ L230/)[1], say = (safe, online = true) => pretend({ q: { name: 'the dwarven city' }, ONLINE: online, net: {}, areaKey: 'lootalulu', ctrl: {}, protectedAt: () => safe }, `return ${src};`);
  assert.equal(say(true), 'The dwarven city: no wild creatures here. You are safe in here, but outside players can still fight.');
  assert.equal(say(false), 'The dwarven city: no wild creatures here. Players can still fight, except inside the houses and the temple.');
  assert.equal(say(false, false), 'The dwarven city: no wild creatures here.');
});
