// What the game says about items: "2 gold coins", "an antidote potion" (Freddy's reports, game v0.7.414).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { captainBag } from '../src/quests.mjs';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const G = loadGameModules().modules, { aThing, countName, countNames, CATALOG } = G['app/game/inventory.js'];

test('item names: one, some and many', () => {
  const say = (n, name, want) => assert.equal(countName(n, name), want);
  say(1, 'gold coin', 'a gold coin'); say(2, 'gold coin', '2 gold coins');
  say(1, 'antidote potion', 'an antidote potion'); say(3, 'antidote potion', '3 antidote potions');
  say(1, 'wood', 'wood'); say(25, 'thatch', '25 thatch'); say(4, 'iron ore', '4 iron ore');
  say(2, 'piece of iron', '2 pieces of iron'); say(2, 'torch', '2 torches'); say(2, 'potato', '2 potatoes');
  say(2, 'blueberry', '2 blueberries'); say(1, 'leather boots', 'leather boots'); say(2, 'compass', '2 compasses');
  for (const { name } of CATALOG) assert.doesNotMatch(countName(2, name).split(' of ')[0], /[^s]ss$|shs$|chs$/, name);
});

test('looking like a thing: "an apple", "worn firewalker boots"', () => {
  for (const said of ['a brass helmet', 'an apple', 'a compass', 'a cyclops', 'a pair of soft boots', 'a ring of wishes', "a girl's dress"]) assert.equal(aThing(said.replace(/^an? /, '')), said);
  for (const said of ['worn firewalker boots', 'trousers of the ancients', 'dragon scale legs', 'some mushrooms', 'grapes']) assert.equal(aThing(said), said);
});

test('Summon Food: two of the same are counted together', () => {
  const [meat, ham, grapes] = [2666, 2671, 2681];
  assert.equal(countNames([[ham, 1], [ham, 1]]), '2 hams');
  assert.equal(countNames([[ham, 1]]), 'a ham');
  assert.equal(countNames([[ham, 1], [grapes, 1]]), 'a ham and grapes');
  assert.equal(countNames([[meat, 1], [meat, 1]]), '2 meat');
  assert.equal(countNames([[2696, 2]]), '2 cheeses');
});

test('the magic shops say "an" where they should', () => {
  const said = JSON.stringify(G['app/data/npcs.js'].NPCS);
  assert.ok(said.includes('an antidote potion'));
  assert.doesNotMatch(said, /\ba (antidote|explosion|energy|ultimate)\b/);
});

test('a full backpack points a newcomer to the captain\'s bag, and the Oracle says what stays behind', () => {
  const inv = new G['app/game/inventory.js'].Inventory();
  assert.match(inv.fullText(), /^Your backpack is full\. .*Captain Seahorse/);
  inv.L.seahorseBag = true;
  assert.equal(inv.fullText(), 'Your backpack is full. Drop something, or take it to your chest.');
  // one gift for the whole character: each new class got another bag
  const other = new G['app/game/inventory.js'].Inventory(); other.data = { ...other.data, legends: { none: { ...other.L, seahorseBag: true }, knight: { ...other.L, seahorseBag: undefined } } }; other.current = 'knight';
  assert.equal(other.hadCaptainsBag, true); assert.equal(captainBag(other), '', 'online too');
  // F88: when it's gold that fills it, a banker helps, but only once you've sailed to where the bankers are
  inv.L.equip.pack = 1988; inv.L.bag = [2671, 2666]; inv.L.stack = {}; for (let i = 0; i < 3; i++) assert.ok(inv.give(2148, 100));
  assert.equal(inv.coinHint(), '');
  inv.data.leftTutorial = true;
  assert.match(inv.fullText(), /^Your backpack is full\. Gold coins fill 3 of the \d+ places\. A banker /);
  inv.L.bag.push(2671, 2671, 2671);
  assert.equal(inv.fullText(), 'Your backpack is full. Drop something, or take it to your chest.');
  const { oracleTalk } = G['app/data/oracle.js'], ask = (current, left) => oracleTalk({ topic: 'oracle-class', cls: 'knight' }, { open: true, left, allowed: () => true, current, become() {} });
  // one backpack for all your classes: only what you wear stays behind, so nobody has to go to the chest first
  for (const left of [false, true]) assert.match(ask('none', left).text, /What you wear.* stay with the human .* Your backpack, your gold and your pets come along\. .*Do you wish to become a Knight\?$/);
  assert.doesNotMatch(ask('none').text, /chest/);
  assert.doesNotMatch(ask('druid').text, /stay with the human/);
  assert.match(ask('druid').text, /stay with the Druid you are now\. Your backpack, your gold and your pets come along\. You can be that Druid again/);   // F210
});

test('F210: with three pets and more waiting, it says who comes first', () => {
  const { restLine } = loadGameModules().modules['app/game/inventory.js'];
  assert.equal(restLine([]), ''); assert.equal(restLine(undefined), '');
  assert.equal(restLine([{ kind: 'Bear', name: 'Bruno' }]), ' But Bruno (Bear) waits for room already, and comes first.');
  assert.equal(restLine([{ kind: 'Bear', name: 'Bruno' }, { kind: 'Wolf' }]), ' But Bruno (Bear) and Wolf wait for room already, and come first.');
});

test('F210: no words are left from when every class was a character of its own', () => {
  for (const old of [/shared by all your legends/, /Three pets are all you can keep/, /come back to her later to change/, /change class on your Home Island/, /Coming later, as in Tibia: more outfits/]) assert.doesNotMatch(fs.readFileSync(GAME_PAGE, 'utf8'), old);
});
