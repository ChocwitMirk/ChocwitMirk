// A full backpack: what you get goes to the chest at home, all of it, once. And levels won back after dying give no second points.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { Inventory, itemById, CATALOG, expForLevel } = loadGameModules().modules['app/game/inventory.js'];
const WOOD = 5901, ARROW = 2544, SWORD = 2376, GOLD = 2148;
/** a level 20 character without a backpack, whose bag is full of swords */
const full = () => { const inv = new Inventory(); inv.data = { legends: {}, chest: [], constellation: [] }; inv.L.exp = expForLevel(20); while (inv.give(SWORD)); return inv; };
/** how many there are in the chest, counted slot by slot as the window shows them */
const inChest = (inv, id) => inv.data.chest.reduce((n, x, i) => n + (x === id ? inv.chestSlotCount(i) : 0), 0);

test('what does not fit in the backpack is in the chest, all of it and only once', () => {
  assert.ok(itemById(WOOD).stack && !itemById(SWORD).stack);
  for (const id of [WOOD, ARROW, GOLD, SWORD]) {
    const inv = full();
    assert.equal(inv.giveOrStore(id, 5), false); assert.equal(inChest(inv, id), 5);
    assert.equal(inv.giveOrStore(id, 1), false); assert.equal(inChest(inv, id), 6, 'joins what is there: ' + itemById(id).name);
    if (id !== SWORD) assert.equal(inv.data.chest.length, 1);
  }
  const inv = full(); inv.L.bag.pop();
  assert.equal(inv.giveOrStore(WOOD, 5), true); assert.equal(inv.data.chest.length, 0);
});

test('every item, taken out again, is as many as went in', () => {
  for (const it of CATALOG) {
    const inv = full(); inv.giveOrStore(it.id, 3); inv.L.bag = []; inv.L.stack = {};
    for (let k = 0; k < 9 && inv.data.chest.length; k++) inv.fromChest(0);
    const got = inv.L.stack[it.id] || inv.L.bag.filter((b) => b === it.id).length;
    assert.equal(got, 3, it.name);
  }
});

test('an old chest with one stack in several places: put together', () => {
  const inv = full(); inv.data.chest = [WOOD, SWORD, WOOD, WOOD]; inv.data.chestStack = { [WOOD]: 10 };
  inv.setLegend('none');
  assert.deepEqual(inv.data.chest, [WOOD, SWORD]); assert.equal(inv.data.chestStack[WOOD], 12);
});

test('a level lost by dying and won back gives its points only once', () => {
  const inv = new Inventory(); inv.data = { legends: {}, chest: [], constellation: [] };
  inv.addExp(expForLevel(10)); assert.deepEqual([inv.L.points, inv.data.treePoints], [9, 1]);
  for (let k = 0; k < 3; k++) { inv.L.exp -= 500; assert.equal(inv.level, 9); inv.addExp(500); assert.equal(inv.level, 10); }
  assert.deepEqual([inv.L.points, inv.data.treePoints], [9, 1]);
  inv.addExp(expForLevel(11) - inv.L.exp); assert.equal(inv.L.points, 10);
});
