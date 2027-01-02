// L243: the help pages and the building guide say what the game does (handoff/L243.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8'), { modules: game } = loadGameModules();
const { Build, buildGuide } = game['app/game/build.js'], { padLayout, CONTEXT_PAD } = game['app/input/input.js'];
const { glyphFor } = game['app/ui/hud.js'];
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');

test('where building materials come from: what you hit and what you gather by hand', () => {
  const touch = plain(buildGuide(null)), keys = plain(buildGuide((a) => `[${a}]`));
  for (const t of [touch, keys]) assert.match(t, /Loose stones, ferns, reeds, tall grass and bushes you gather by hand/);
  assert.match(keys, /walk up to them and press \[talk\]/); assert.match(touch, /walk up to them and tap the button that shows/);
  // on the Home Island only a tree gives anything when you hit it
  const hit = (kind, z) => {
    const said = [], got = [], n = { kind, x: 0, z, r: 0.3, hits: 0, regrow: 0 };
    const b = Object.assign(Object.create(Build.prototype), { world: {}, key: 'island', nodes: [n], homeBuildAllowed: (q) => q < 0, toast: (t) => said.push(t), inv: { perks: {}, bagIndex: () => -1, give: (id) => got.push(id), fullText: () => '' } });
    b.gather(0, z - 1, 0, { weaponType: 'axe' }); return got.length > 0;
  };
  assert.deepEqual(['tree', 'rock', 'berry'].map((k) => hit(k, -5)), [true, false, false], 'on the Home Island');
  assert.deepEqual(['tree', 'rock', 'berry'].map((k) => hit(k, 5)), [true, true, true], 'on the Hunting Island');
  // and the things the guide names are the ones the game lets you gather
  const list = page.slice(page.indexOf('\nconst GATHER = {'), page.indexOf('\n};', page.indexOf('\nconst GATHER = {')));
  for (const n of ['fern', 'reeds', 'tall grass', 'bush']) assert.ok(list.includes(`name: '${n}'`), n);
});

test('with a controller the building guide names its buttons, never a key', () => {
  const html = buildGuide((a) => glyphFor(a, 'gamepad', {}).replace('<small>hold</small>', ''), true), t = plain(html);
  assert.doesNotMatch(html, /<kbd>|undefined|null|on touch|touch screen/);
  assert.match(t, /Open build mode: hold View\. B leaves it/);
  assert.match(t, /with D-pad ← and D-pad →, and a tier with D-pad ↑/);
  assert.match(t, /Turn it with LB \/ RB/); assert.match(t, /Place it with RT/); assert.match(t, /Decorate with D-pad ↓/);
  assert.match(t, /Tap X within 30 seconds/); assert.match(t, /press Y\. On Settler's Isle/);
  assert.ok(t.includes(`hold ${padLayout().talk} to demolish it the same way`));
  const code = page.slice(page.indexOf('  handleInput(input) {'), page.indexOf('/** L46: [piece, its boxes]'));
  assert.ok(code.includes(`if (e('${CONTEXT_PAD.buildRepair}')) this.repair();`), 'the button that repairs');
});

test('the rules for fights say what a wanted player loses, and that a sleeping bag is as safe as a bed', () => {
  const { deathPenalty } = game['app/game/pvp.js'], P = deathPenalty({ level: 20, exp: 1000, wanted: true });
  assert.deepEqual([P.all, P.containerPct, P.equipPct], [true, 100, 100]);
  assert.match(page, /you lose everything you wear and carry, even what is in your safe pockets/);
  assert.match(page, /slot === 'safe2'\) && !pen\.all\) continue/);
  assert.match(page, /const SAFE_BEDS = [^\n]*in a bed or a sleeping bag/);
});

test('the pets help names every order of the wheel', () => {
  const help = plain(page.slice(page.indexOf("if (this.tab === 'help') {"), page.indexOf("if (this.tab === 'pad') {")));
  for (const o of ['Follow', 'Movement', 'Behaviour', 'Distance', 'Rename', 'Pet info', 'Group', 'Let go', 'Ride']) assert.ok(help.includes(o), o);
});

test('M52: the help says how to keep a fallen pet, and how far from somebody else you build', () => {
  const help = plain(page.slice(page.indexOf("if (this.tab === 'help') {"), page.indexOf("if (this.tab === 'pad') {")));
  assert.match(help, /its body stays for 10 minutes/); assert.match(page, /Use an empty soul shard by its body to keep its soul \(10 minutes\)/); assert.match(help, /Mortis/);
  assert.match(page, /const STAY_OFF = 12;/); assert.match(plain(buildGuide(null)), /nobody builds within 12 metres of somebody else's building, friends neither/);
});
