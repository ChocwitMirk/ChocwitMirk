// Single player, fifth round: several of a thing that doesn't stack all arrive, and what you wore when you died goes back on at your body.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules();
const { Inventory, itemById, expForLevel, findItem } = modules['app/game/inventory.js'], main = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const id = (name) => findItem(name).id;
const player = () => { const inv = new Inventory(); inv.save = () => {}; inv.data = { legends: {}, chest: [], constellation: [] }; inv.L.exp = expForLevel(20); return inv; };

test('several of a thing that does not stack take a place each, all of them or none', () => {
  const inv = player(), sword = id('sword'), count = () => inv.L.bag.filter((x) => x === sword).length;
  assert.ok(!itemById(sword).stack);
  assert.equal(inv.give(sword, 5), true); assert.equal(count(), 5);
  while (inv.L.bag.length < inv.bagSize() - 2) inv.give(sword);
  const before = count();
  assert.equal(inv.roomFor([[sword, 2]]), true); assert.equal(inv.roomFor([[sword, 3]]), false);
  assert.equal(inv.give(sword, 3), false); assert.equal(count(), before, 'no room for all three: none taken');
  assert.equal(inv.give(sword, 2), true); assert.equal(count(), before + 2);
});

/** the part of lootAll that puts what you wore back on, for this body */
function wear(inv, loot) {
  const code = main.match(/if \(own\) for \(const l of c\.loot\.filter\(\(l\) => l\.worn[\s\S]*?\n    \}/)[0], c = { loot };
  new Function('own', 'c', 'inv', 'itemById', 'got', 'updateGear', code)(true, c, inv, itemById, new Map(), () => {});
  return c.loot;
}
test('with a full backpack, what you wore when you died goes back on', () => {
  const inv = player(), helmet = id('leather helmet'), sword = id('sword');
  inv.L.equip = {}; while (inv.L.bag.length < inv.bagSize()) inv.L.bag.push(sword);
  const left = wear(inv, [{ id: helmet, n: 1, worn: 'head' }, { id: sword, n: 1 }]);
  assert.equal(inv.L.equip.head, helmet); assert.deepEqual(left, [{ id: sword, n: 1 }]);
});
test('what you put on since stays on, and the old one stays in the body', () => {
  const inv = player(), old = { id: id('leather helmet'), n: 1, worn: 'head' };
  inv.L.equip = { head: id('sword') };
  assert.deepEqual(wear(inv, [old]), [old]); assert.equal(inv.L.equip.head, id('sword'));
});
