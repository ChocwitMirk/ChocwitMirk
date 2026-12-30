// L226: a new player is told of nothing that doesn't exist, and alone of no other players.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

test('the skin colors of quests that don\'t exist are not shown; whoever has one keeps it', () => {
  const seen = (save) => {
    const { modules } = loadGameModules({ only: ['app/ui/skin-palette.js'], save }), { SKIN_SETS, mountSkinPalette } = modules['app/ui/skin-palette.js'];
    const draw = { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} };
    const part = () => ({ style: {}, addEventListener() {}, getContext: () => draw, width: 4, height: 4, querySelector: part }), el = { innerHTML: '', querySelector: part, querySelectorAll: () => [] };
    mountSkinPalette(el, {});
    assert.doesNotMatch(el.innerHTML, /quest|🔒/i);
    return SKIN_SETS.filter((s) => el.innerHTML.includes(`data-set="${s.id}"`)).map((s) => s.id);
  };
  assert.deepEqual(seen({}), ['real']);
  const key = /const KEY = '([^']+)'/.exec(fs.readFileSync(GAME_PAGE, 'utf8').split('app/ui/skin-palette.js"] = ')[1])[1];
  assert.deepEqual(seen({ [key]: JSON.stringify({ ice: true }) }), ['real', 'ice']);
});

test('a supply drop is told only to whoever can open it', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), at = page.indexOf('supply drop is falling'), from = page.lastIndexOf('if (!c.landed', at), line = page.slice(from + 3, page.indexOf(' {', from));
  const told = (level, tier) => new Function('c', 'now', 'd', 'sup', 'inv', 'SUPPLY', `return ${line};`)({ landed: false }, 1000, { t: 0, id: 'a', tier }, { told: new Set() }, { level }, { tiers: [{ level: 1 }, { level: 20 }] });
  assert.deepEqual([told(1, 0), told(19, 1), told(20, 1)], [true, false, true]);
});
