// L53: the farming prompts of the game page: a plot says why it has no button, a stone beside a ripe plant doesn't take the
// harvest's button, and the first time you hold a hoe it says how a field works.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8');
/** the text of a function that stands at the start of a line in the page's main script */
const code = (name) => { const i = page.indexOf(`\nfunction ${name}(`); assert.ok(i > 0, name); return page.slice(i, page.indexOf('\n}\n', i) + 3); };
/** the page's functions, with stand-ins for what they ask */
const run = (names, given, out) => new Function(...Object.keys(given), names.map(code).join('') + `return ${out};`)(...Object.values(given));

const P = { x: 0, y: 0, z: 0 }, rat = (more) => ({ x: 3, z: 4, aggro: true, ...more });
function plot({ hp = 100, list = [], context = { label: 'Plant a carrot' } } = {}) {
  return run(['inTrouble', 'plotNote'], { creatures: { list }, health: { hp, max: 100 }, farmContext: () => context }, 'plotNote')(P);
}

test('a plot says why it has no button', () => {
  assert.equal(plot(), '');
  assert.equal(plot({ hp: 50 }), '');
  assert.match(plot({ hp: 49 }), /hurt/);
  assert.match(plot({ list: [rat()] }), /enemies near/);
  assert.match(plot({ hp: 10, list: [rat()] }), /enemies near/, 'they come first');
  for (const r of [rat({ aggro: false }), rat({ dead: true }), rat({ friend: true }), rat({ x: 9 })]) assert.equal(plot({ list: [r] }), '');
  assert.equal(plot({ hp: 10, context: null }), '', 'nothing to do there, nothing to say');
});

test('a ripe plant has the button before a stone beside it, but not in a fight', () => {
  const all = code('interaction');
  const at = (s) => { const i = all.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('fc.harvest && !inTrouble(P)') < at('nearGatherable(P)'));
  assert.ok(at('if (inTrouble(P)) return null;') < at('{ const fc = farmContext(P); if (fc) return fc; }'));
  const given = { crops: { ahead: () => ({ crop: 1 }), ripe: () => true, label: () => 'Carrot' }, ctrl: { facing: 0 }, CROPS: { 1: { name: 'carrot' } } };
  assert.equal(run(['farmContext'], given, 'farmContext')(P).harvest, true);
  assert.ok(!run(['farmContext'], { ...given, crops: { ...given.crops, ripe: () => false } }, 'farmContext')(P).harvest, 'one that still grows leaves the stone its button');
});

test('the first hoe explains a field, the next one only the gold squares', () => {
  const said = [], tips = {};
  const hold = run(['holdTool', 'putToolAway', 'toolLine'], { toolSaid: {}, heldTool: { it: null, kind: null, marks: [] }, catchNet: {}, fishing: {}, updateGear() {}, hud: { toast: (m) => said.push(m) },
    FT: { toolName: (_, k) => k }, inv: {}, attackKeyName: () => 'LMB', seenTip: (k) => { const was = tips[k]; tips[k] = true; return !!was; } }, 'holdTool');
  const hoe = { id: 2552, name: 'hoe' }, axe = { id: 2386, name: 'axe' };
  hold(axe, 'axe'); hold(hoe, 'hoe'); hold(hoe, 'hoe'); hold(hoe, 'hoe');
  assert.match(said[0], /chop/);
  assert.match(said[1], /How a field works: .*plant.*water.*harvest/);
  assert.match(said[2], /gold squares/);
  assert.equal(said.length, 3);
  for (let i = 0; i < 4; i++) hold(hoe, 'hoe');
  assert.match(said[3], /gold squares/);
  assert.equal(said[4], 'hoe in hand.', 'M24: explained twice, then only its name');
});
