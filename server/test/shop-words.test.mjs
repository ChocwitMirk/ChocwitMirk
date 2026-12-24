// H8: every shop says what a thing is for before you pay.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const { modules: G } = loadGameModules(), page = fs.readFileSync(GAME_PAGE, 'utf8');
const { NPCS } = G['app/data/npcs.js'], { itemById, shopTell } = G['app/game/inventory.js'], { RUNES } = G['app/data/runes.js'] || {}, { CROPS } = G['app/game/crops-core.js'];
const PLAIN = new Set([2147, 2149]);   // the small ruby and emerald: nothing uses them yet (server/handoff/H8.md)

test('every row of every shop has words, and runes tell theirs themselves', () => {
  let rows = 0;
  for (const [who, n] of Object.entries(NPCS)) for (const r of n.shopList || []) {
    const it = itemById(r.item); rows++;
    if (it.kind === 'rune') { assert.equal(shopTell(it), ''); if (RUNES) assert.ok(RUNES.find((x) => x.item === r.item).tell); continue; }
    if (!PLAIN.has(r.item)) assert.ok(r.note || shopTell(it), `${who}: ${it.name} says nothing`);
  }
  assert.ok(rows > 400);
});

test('the words are the item\'s own numbers', () => {
  const tell = (id) => shopTell(itemById(id));
  assert.equal(tell(7618), 'heals 125–175 health');
  assert.equal(tell(2190), '8–18 energy damage, 2 mana a shot');
  assert.match(tell(2544), /^Bow ammo\. Atk \d+/);
  for (const r of NPCS['Farmer John'].shopList) if (/or plant it/.test(tell(r.item))) assert.ok(CROPS[r.item], itemById(r.item).name);
});

test('the shop says which class and level a wand or rod is for', () => {
  const need = page.slice(page.indexOf('npcs.needOf = '), page.indexOf('npcs.countOf = '));
  assert.match(need, /weaponType === 'wand'[\s\S]*not for your class[\s\S]*too high for you/);
  assert.ok(page.includes('this.tellOf && this.tellOf(r.item)'));
});
