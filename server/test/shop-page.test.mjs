// The shop window of someone who buys and sells opens on both pages, with a mouse and by touch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { Npcs } = loadGameModules().modules['app/game/npc.js'];

test('a shop that buys and sells opens on both pages', () => {
  const n = { name: 'Captain Seahorse', focused: true, def: { shopList: [{ item: 2050, price: 2, what: 'torch' }], sellList: [{ item: 2667, price: 1 }] } };
  for (const touch of [false, true]) for (const [tab, title] of [['buy', 'Shop'], ['sell', 'Sell']]) {
    const el = { innerHTML: '', ownerDocument: { body: { classList: { contains: (c) => touch && c === 'touch' } } }, querySelector: () => ({ scrollIntoView() {} }), querySelectorAll: () => [] };
    const P = Object.assign(Object.create(Npcs.prototype), { el, talking: n, shopping: true, shopTab: tab, log: [], inv: { gold: 5 }, countOf: () => 3 });
    P.render();
    assert.match(el.innerHTML, tab === 'sell' ? /Sell 1/ : />Buy<\/button><\/div>/);
    assert.equal(el.innerHTML.includes(`Captain Seahorse · ${title}`), !touch, 'by touch the tabs already say which page it is');
  }
});
