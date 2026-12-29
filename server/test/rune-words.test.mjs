// L176: the rune card on the screen says what each kind of rune does. Four kinds had no words, and it said "undefined".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

test('every kind of rune has words on the rune card', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), made = page.match(/const kindTxt = (\{.*\})\[r\.kind\];/); assert.ok(made, 'the rune card moved: change this test');
  const { RUNES } = loadGameModules().modules['app/data/runes.js'], words = new Function('r', `return ${made[1]}[r.kind];`);
  for (const r of RUNES) { const said = words(r); assert.ok(said && !/undefined/.test(said), `${r.name}: ${said}`); }
});
