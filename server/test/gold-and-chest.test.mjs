// L242: the banker, the chest, the safe pocket and the purse with very much gold and a full backpack.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { Inventory, itemById, isHundreds, COIN_VALUE, CATALOG, expForLevel } = modules['app/game/inventory.js'], { BankTalk } = modules['app/game/bank.js'];
const GOLD = 2148, PLATINUM = 2152, CRYSTAL = 2160, SWORD = 2376, BAG = 1987, BACKPACK = 1988;
const rich = (bank = 0) => { const inv = new Inventory(); inv.data = { legends: {}, chest: [], constellation: [] }; inv.L.exp = expForLevel(20); inv.L.equip.pack = BACKPACK; inv.L.bank = bank; return inv; };
const fill = (inv) => { while (inv.give(SWORD)); return inv; };

test('the banker reads an amount as people write it', () => {
  const inv = rich(9e9), bank = new BankTalk(inv);
  const asked = (text) => { const n = {}; bank.talk(n, `withdraw ${text}`); return n.bankAsk.n ?? null; };
  for (const [text, n] of [['2500', 2500], ['2,500', 2500], ['3k', 3000], ['3 k', 3000], ['1kk', 1e6], ['1.5k', 1500], ['1,5k', 1500], ['2.25kk', 2250000], ['1.15k', 1150], ['100 000', 100000], ['1.000.000', 1e6], ['1,000,000', 1e6], ['2.500', 2500],
    ['2,500k', 2500000], ['12.50', 12], ['300.', 300], ['300 gold', 300], ['1.2.3', null], ['many', null]]) assert.equal(asked(text), n, text);
});

test('billions go in and out of the bank to the last coin, and what does not fit stays there', () => {
  const inv = rich(2512345678), n = {}, bank = new BankTalk(inv), say = (t) => bank.talk(n, t);
  assert.match(say('withdraw all'), /no room in your backpack for 2,512,345,678 gold\. 20,000,000 gold would fit/); assert.equal(say('no').startsWith('As you wish'), true); assert.equal(inv.bank, 2512345678); assert.equal(inv.gold, 0);
  say('withdraw 12345678'); assert.match(say('yes'), /Here you are/); assert.equal(inv.gold, 12345678); assert.equal(inv.gold + inv.bank, 2512345678);
  say('deposit all'); assert.match(say('yes'), /2,512,345,678/); assert.equal(inv.gold, 0);
});

test('coins from the chest fill up a started stack in a full backpack, and the rest stays in the chest', () => {
  const inv = rich(); inv.give(CRYSTAL, 40); fill(inv); inv.data.chest = [CRYSTAL, CRYSTAL]; inv.data.chestStack = { [CRYSTAL]: 130 };
  assert.equal(inv.fromChest(0), null); assert.equal(inv.L.stack[CRYSTAL], 100); assert.equal(inv.data.chestStack[CRYSTAL], 70);
  assert.match(inv.fromChest(0), /full/); assert.equal(inv.data.chestStack[CRYSTAL], 70); assert.equal(inv.L.bag.length, inv.bagSize());
  const none = fill(rich()); none.data.chest = [GOLD]; none.data.chestStack = { [GOLD]: 5 };
  assert.match(none.fromChest(0), /full/); assert.equal(none.data.chestStack[GOLD], 5);
});

test('a smaller pack put on with a full backpack says what went to the chest', () => {
  const inv = rich(), said = []; inv.onTrim = (t) => said.push(t); inv.give(BAG); fill(inv);
  assert.equal(inv.equipFromBag(0), null);
  assert.deepEqual(said, ['Your backpack holds less now: 4 things went to your chest.']); assert.equal(inv.data.chest.length, 4);
});

test('thousands of random moves lose nothing and double nothing', () => {
  let seed = 242; const rnd = (n) => { seed = (seed * 1664525 + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * n); };
  const ids = CATALOG.map((i) => i.id), inv = rich(2500000000), n = {}, bank = new BankTalk(inv);
  for (let i = 0; i < 24; i++) inv.giveOrStore(ids[rnd(ids.length)], 1 + rnd(150));
  inv.addGold(7654321);
  const count = () => {
    const all = { gold: inv.bank }, L = inv.L;
    const add = (id, k) => { if (COIN_VALUE[id]) all.gold += k * COIN_VALUE[id]; else all[id] = (all[id] || 0) + k; };
    L.bag.forEach((id, i) => { const it = itemById(id); if (isHundreds(id)) add(id, inv.slotCount(i)); else { if (it.stack) assert.equal(L.bag.indexOf(id), i, 'one place for a stack'); add(id, inv.slotCount(i)); } });
    inv.data.chest.forEach((id, i) => add(id, inv.chestSlotCount(i)));
    for (const [slot, id] of Object.entries(L.equip)) if (id != null && !isHundreds(id)) add(id, inv.pocketCount(slot) || 1);
    return JSON.stringify(Object.entries(all).sort());
  };
  const was = count(), any = (a) => rnd(Math.max(1, a.length));
  for (let k = 0; k < 6000; k++) {
    const what = rnd(9), { L } = inv;
    if (what < 2) inv.toChest(any(L.bag));
    else if (what < 4) inv.fromChest(any(inv.data.chest));
    else if (what === 4) inv.toSafe(any(L.bag));
    else if (what === 5) inv.equipFromBag(any(L.bag));
    else if (what === 6) inv.unequip(['safe', 'pack', 'weapon', 'head', 'body', 'ring'][rnd(6)]);
    else if (what === 7) { bank.talk(n, ['deposit all', 'withdraw 1.5k', 'withdraw 3000001', 'deposit 77'][rnd(4)]); bank.talk(n, 'yes'); }
    else { bank.talk(n, ['change gold', 'change crystal'][rnd(2)]); bank.talk(n, ['1', 'all'][rnd(2)]); bank.talk(n, 'yes'); }
    if (count() !== was) assert.equal(count(), was, `move ${k}, kind ${what}`);
    if (k % 50 === 0) { inv.data = JSON.parse(JSON.stringify(inv.data)); inv.setLegend('none'); }   // the page loaded again
  }
});

test('L245: the banker offers what fits: the most there is room for, and yes takes just that', () => {
  const inv = rich(5e9), n = {}, bank = new BankTalk(inv), say = (t) => bank.talk(n, t);
  while (inv.L.bag.length < 17) inv.give(SWORD);
  assert.match(say('withdraw all'), /3,000,000 gold would fit/); assert.match(say('yes'), /Here you are, 3,000,000/); assert.equal(inv.gold, 3e6); assert.equal(inv.bank, 5e9 - 3e6);
  assert.match(say('withdraw 5'), /Make some room/); assert.equal(n.bankAsk, null); assert.equal(say('yes'), null);
  // the backpack fills up between the question and the yes: asked again, nothing taken
  const b = rich(5e9), m = {}, talk = new BankTalk(b); assert.match(talk.talk(m, 'withdraw 20kk'), /Are you sure/); b.give(SWORD);
  assert.match(talk.talk(m, 'yes'), /19,000,000 gold would fit/); assert.equal(b.gold, 0); talk.talk(m, 'yes'); assert.equal(b.gold, 19e6);
});

test('L245: what the banker offers always fits, and one coin more of any kind does not', () => {
  let seed = 245; const rnd = (k) => { seed = (seed * 1664525 + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * k); };
  for (let i = 0; i < 3000; i++) {
    const inv = rich(1e9), free = rnd(4), carry = [[GOLD, rnd(250)], [PLATINUM, rnd(250)], [CRYSTAL, rnd(250)]].filter(() => rnd(3));
    for (const [id, k] of carry) if (k) inv.give(id, k);
    while (inv.L.bag.length < inv.bagSize() - free) inv.give(SWORD);
    const ask = 1 + rnd([300, 30000, 5000000][rnd(3)]), most = inv.withdrawMost(ask), was = inv.gold;
    assert.ok(most <= ask);
    // the best there is, tried the slow way: near the offer, and every step of a coin above it
    for (let up = 1; up <= 400; up++) for (const v of [1, 100, 10000]) if (most + up * v <= ask) assert.equal(inv.withdrawFits(most + up * v), false, `${ask}: ${most} offered, ${most + up * v} fits too`);
    if (most) { assert.equal(inv.withdraw(most), true); assert.equal(inv.gold, was + most); assert.ok(inv.L.bag.length <= inv.bagSize()); assert.equal(inv.data.chest.length, 0); }
  }
});
