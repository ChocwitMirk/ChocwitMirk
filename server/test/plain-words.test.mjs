// L249: words that say nothing to somebody who never played Tibia (handoff/L249.md) don't come back
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8'), { modules: game } = loadGameModules();
const { itemById, describe } = game['app/game/inventory.js'], { ITEMS } = game['app/data/items.js'] || {};
const noNotes = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).map((l) => l.replace(/(^|\s)\/\/ .*$/, '').replace(/\/\*.*?\*\//g, '')).join('\n');
const OLD = [/\bprotection zone/i, /You are exhausted/, /another vocation|a vocation/, /['`}] ?MP\b/, /\} exp\b/, /'(Atk|Def|Arm) /, /no-PvP area/, /' oz'/];

test('neither the page nor the server says the old words', () => {
  const src = new URL('../src/', import.meta.url), files = fs.readdirSync(src).filter((f) => f.endsWith('.mjs')).map((f) => [f, fs.readFileSync(new URL(f, src), 'utf8')]);
  for (const [f, t] of [['the page', page], ...files]) for (const re of OLD) { const l = noNotes(t).split('\n').find((x) => re.test(x)); assert.equal(l && l.trim().slice(0, 160), undefined, `${f}: ${re}`); }
});

test('an item says its numbers in whole words, and its defense in one number', () => {
  const sword = { id: 1, name: 'x', attack: 24, defense: 20, extradef: 1, armor: 0, element: 'fire:11', weight: 23 };
  assert.equal(describe(sword), 'Attack 24 · Defense 21 · +11 fire attack');
  for (const id of [2376, 2544, 7618, 2190]) assert.doesNotMatch(describe(itemById(id)), /\b(Atk|Def|Arm|oz|MP|HP)\b/);
});

test('on a phone "Attack 24" stays a number, while the button called Attack gets its name there', () => {
  const re = /t\.replace\((\/\\bAttack.*?\/g), attackKeyName/.exec(page)[1], r = new RegExp(re.slice(1, -2), 'g');
  assert.equal('Attack 24 · Upgraded +1 (Attack +2) · hold Attack to spin'.replace(r, 'Slash'), 'Attack 24 · Upgraded +1 (Attack +2) · hold Slash to spin');
});
