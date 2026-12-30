// L261: what Farmer John says about his melons and pumpkins is what the game does: one plant gives one, and he pays less for it than he asks
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const G = loadGameModules().modules, { CROPS } = G['app/game/crops-core.js'], John = G['app/data/npcs.js'].NPCS['Farmer John'];

test('Farmer John says how many melons and pumpkins a plant gives, and what he pays', () => {
  for (const id of [2682, 2683]) {
    const row = John.keywords.find((k) => k.children?.[0]?.item === id), pays = John.sellList.find((r) => r.item === id).price;
    assert.deepEqual(CROPS[id].n, [1, 1]);
    assert.match(row.text, new RegExp(`one plant gives one ${CROPS[id].name}\\. I pay ${pays} for it\\.`));
    assert.match(row.text, new RegExp(`for ${row.children[0].price} gold`));
  }
});

test('what he says grows back does, and rain is named', () => {
  const said = John.keywords.find((k) => k.keywords.includes('farming')).text;
  assert.match(said, /rain waters them/);
  assert.match(said, /Grapes and tomatoes grow back/);
  for (const id of [2681, 2685]) assert.ok(CROPS[id].regrow > 0);
});
