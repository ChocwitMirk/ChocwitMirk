// L37: every spell and rune says in one short line what it does, and nothing sends you looking for a rune you can't get.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), page = fs.readFileSync(GAME_PAGE, 'utf8');
const { SPELLS } = modules['app/data/spells.js'], { RUNES, RUNE_SHOP } = modules['app/data/runes.js'], { DEFAULT_HOTKEYS } = modules['app/data/hotkeys.js'];

test('every spell and rune says what it does, short enough for the wheel', () => {
  for (const [id, x] of [...Object.entries(SPELLS), ...RUNES.map((r) => [r.id, r])]) {
    assert.ok(x.tell?.length >= 9 && x.tell.length <= 90, `${id}: ${x.tell}`);
    assert.doesNotMatch(x.tell, /undefined|NaN|Infinity/, id);
  }
  // what a line says is what the spell does
  for (const [id, sp] of Object.entries(SPELLS)) {
    if (sp.shape === 'area') assert.match(sp.tell, /everyone.* around you/, id);
    if (sp.shape === 'wave') assert.match(sp.tell, /everyone.* in front of you/, id);
    if (sp.shape === 'missile') assert.match(sp.tell, /at one enemy/, id);
    if (sp.buff?.duration > 5 && !/light/i.test(id)) assert.ok(sp.tell.includes(`${sp.buff.duration} seconds`), id);
  }
  for (const r of RUNES) if (r.kind === 'area') assert.match(r.tell, /everyone|every enemy/, r.id);
});

test('the starting hotkeys hold only runes a magic shop sells, each once', () => {
  const sold = new Set(RUNE_SHOP.map((r) => r.id));
  for (const [cls, slots] of Object.entries(DEFAULT_HOTKEYS)) {
    const runes = slots.filter((h) => h?.k === 'rune').map((h) => h.id);
    assert.deepEqual(runes.filter((id) => !sold.has(id)), [], cls);
    assert.equal(new Set(runes).size, runes.length, cls);
  }
});

test('the page shows the line on the wheel, and says where runes come from', () => {
  assert.equal(page.split('tell: sp.tell').length, 3); assert.equal(page.split('tell: r.tell').length, 3);
  assert.doesNotMatch(page, /Find runes on defeated creatures/);
});
