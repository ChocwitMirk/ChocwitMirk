// What the game says about items: "2 gold coins", "an antidote potion" (Freddy's reports, game v0.7.414).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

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
  // F88: when it's gold that fills it, a banker helps, but only once you've sailed to where the bankers are
  inv.L.equip.pack = 1988; inv.L.bag = [2671, 2666]; inv.L.stack = {}; for (let i = 0; i < 3; i++) assert.ok(inv.give(2148, 100));
  assert.equal(inv.coinHint(), '');
  inv.data.leftTutorial = true;
  assert.match(inv.fullText(), /^Your backpack is full\. Gold coins fill 3 of the \d+ places\. A banker /);
  inv.L.bag.push(2671, 2671, 2671);
  assert.equal(inv.fullText(), 'Your backpack is full. Drop something, or take it to your chest.');
  const { oracleTalk } = G['app/data/oracle.js'], ask = (current, left) => oracleTalk({ topic: 'oracle-class', cls: 'knight' }, { open: true, left, allowed: () => true, current, become() {} });
  assert.match(ask('none').text, /stays behind .* chest first\. Do you wish to become a Knight\?$/);
  assert.match(ask('none').text, /stash chest by the campfire on the Home Island/);   // F88
  assert.match(ask('none', true).text, /stash chest .* opens at any depot in a town: put .* chest first\. Do you wish/);   // F182: no ship goes back to the Home Island
  assert.doesNotMatch(ask('none', true).text, /Home Island/);
  assert.doesNotMatch(ask('druid').text, /stays behind/);
});
