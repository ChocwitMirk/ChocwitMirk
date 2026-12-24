// L59: on a phone. What can be checked without a screen: the texts name what you tap, and all that a key does while building
// has a button. How it looks was tried in the real page (handoff/L59.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), { Build, buildGuide } = loadGameModules().modules['app/game/build.js'];

test('the building guide names buttons by touch, and your keys otherwise', () => {
  const touch = buildGuide(null), keys = buildGuide((a) => `[${a}]`);
  assert.doesNotMatch(touch, /<kbd>|undefined|null|controller|on touch/);
  for (const b of ['🔨', '🖼️ Decor', '⟲', 'Place', 'Remove', 'tap Repair']) assert.ok(touch.includes(b), b);
  for (const a of ['build', 'buildTier', 'buildRotL', 'buildRotR', 'attack', 'buildDemolish', 'talk']) assert.ok(keys.includes(`[${a}]`), a);
  assert.match(keys, /press <kbd>R<\/kbd>/);
});

test('a worn piece can be repaired by touch, and it says so when you aim at nothing', () => {
  assert.match(page, /<button class="fix">/);
  assert.match(page, /closest\('\.fix'\)\) \{ this\.repair\(\); return; \}/);
  const said = [], b = Object.assign(Object.create(Build.prototype), { aimed: () => null, toast: (t) => said.push(t) });
  b.repair(); b.gDown();
  assert.deepEqual(said, ['Aim at one of your pieces to repair it', 'Aim at one of your pieces']);
});

test('a long report keeps its title and OK in view: only what is between them scrolls', () => {
  const at = page.indexOf('function showReport('), src = page.slice(at, page.indexOf('\nfunction closeReport', at));
  assert.match(src, /<h3>.*<div class="rep-all"><table>.*<\/table>.*<\/div><button id="rep-ok">/);
  assert.match(page, /#ll-report \.rep-all \{[^}]*overflow-y: auto/);
});
