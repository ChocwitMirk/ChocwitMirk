// M44: Settler's Isle with thumbs and a controller. How it was played: handoff/M44.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8'), { modules: G } = loadGameModules();

test('a spell with a word of nine letters or more gets the smaller letters, so that none falls to a line of its own', () => {
  const small = new Function('sp', `return ${page.match(/nm\.classList\.toggle\('long', (.*?)\); el\.querySelector/)[1]};`);
  assert.equal(small({ name: 'Wound Cleansing' }), true); assert.equal(small({ name: 'Brutal Strike' }), false); assert.equal(small({ name: 'Practice Healing' }), false);
  assert.ok(Object.values(G['app/data/spells.js'].SPELLS).some((s) => s.name === 'Wound Cleansing'));
});

test('bitten in the field with the hoe in hand: the line says how to fight', () => {
  const at = page.indexOf('function plotNote(P) {'), code = page.slice(at, page.indexOf('\n}\n', at) + 2);
  const note = (why, it) => new Function('inTrouble', 'farmContext', 'heldTool', `${code}\nreturn plotNote({});`)(() => why, () => true, { it });
  assert.equal(note('enemies', { name: 'hoe' }), 'No farming with enemies near. To fight, use the hoe again: that puts it away');
  assert.equal(note('enemies', null), 'No farming with enemies near'); assert.match(note('hurt', { name: 'hoe' }), /Heal to half/); assert.equal(note('', null), '');
});

test('M49: an animal you can ride takes the button from no plot you can work, and gets it everywhere else', () => {
  const at = page.indexOf('\nfunction interaction() {'), line = page.slice(at, page.indexOf('\n}\n', at)).match(/if \(!mount\) \{ const fc = farmContext\(P\);.*?return fc; \}/)[0];
  const first = (label, { mount = null, trouble = '' } = {}) => new Function('mount', 'farmContext', 'inTrouble', 'P', `${line}\nreturn 'ride';`)(mount, () => label && { label }, () => trouble, {})?.label ?? 'ride';
  for (const l of ['Harvest the carrot', 'Plant a carrot', 'Water the carrot · 1 h to go']) { assert.equal(first(l), l); assert.equal(first(l, { mount: {} }), 'ride', 'getting off goes first'); assert.equal(first(l, { trouble: 'enemies' }), 'ride'); }
  assert.equal(first('carrot · 1 h to go · needs water'), 'ride'); assert.equal(first(null), 'ride');
});

test('M49: on a phone the window for a pet\'s name keeps clear of the keyboard', () => {
  assert.match(page, /body\.touch #petname \{ place-items: start center !important;/); assert.match(page, /TOUCH \? 'Tap a name, or the box to write one/);
});
