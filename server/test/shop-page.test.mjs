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

test('the slider for arrows: starts at what you can pay, and Buy buys what it says', () => {
  const n = { name: 'Durgan', focused: true, def: { shopList: [{ item: 2544, n: 100, price: 300, what: '100 arrows', upTo: 100 }, { item: 2389, n: 5, price: 50, what: '5 spears' }] } };
  const el = { innerHTML: '', ownerDocument: { body: { classList: { contains: () => false } } }, querySelector: () => ({ scrollIntoView() {}, getBoundingClientRect: () => ({ top: 0 }) }), querySelectorAll: () => [] }, bought = [];
  const P = Object.assign(Object.create(Npcs.prototype), { el, talking: n, shopping: true, shopTab: 'buy', shopSel: 0, log: [], inv: { gold: 1000 }, itemName: (id) => (id === 2544 ? 'arrow' : 'spear'), buy: (_, r) => bought.push([r.n, r.price, r.what]) });
  P.render();
  assert.equal(el.innerHTML.match(/type="range"/g).length, 1, 'only the arrows have one');
  assert.match(el.innerHTML, /<b>100 × arrow<\/b>.*3 gold each.*min="1" max="100"[^>]*value="100"/s);
  P.inv.gold = 150; P.render(); P.shopBuy(0);
  P.setAmount(n.def.shopList[0], 1); P.render(); assert.match(el.innerHTML, /<b>arrow<\/b>/); P.shopBuy(0);
  P.pad({ more: true }); P.shopBuy(0); P.pad({ more: true }); P.shopBuy(0); P.pad({ fewer: true }); P.pad({ fewer: true }); P.pad({ fewer: true }); P.shopBuy(0);
  P.setAmount(n.def.shopList[0], 500); P.pad({ more: true }); P.shopBuy(0);
  P.shopBuy(1);
  assert.deepEqual(bought, [[50, 150, '50 arrows'], [1, 3, '1 arrow'], [5, 15, '5 arrows'], [10, 30, '10 arrows'], [1, 3, '1 arrow'], [100, 300, '100 arrows'], [5, 50, '5 spears']]);
  P.inv.gold = 0; P.amounts = null; P.render(); assert.match(el.innerHTML, /poor.*value="1"/s);
});
