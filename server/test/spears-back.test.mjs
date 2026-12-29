// Single player: spears in the air or stuck in a creature are written down, and come back when you leave them behind.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules();
const { Inventory, itemById, expForLevel, findItem } = modules['app/game/inventory.js'], main = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const spear = findItem('spear').id;

function setup(fill) {
  const inv = new Inventory(); inv.save = () => {}; inv.data = { legends: {}, chest: [], constellation: [] }; inv.L.exp = expForLevel(20);
  if (fill) while (inv.L.bag.length < inv.bagSize()) inv.L.bag.push(findItem('sword').id);
  const flying = [], creatures = { list: [] };
  const code = main.match(/function spearOut\(id, d\)[\s\S]*?\nfunction spearsBack\(\) \{[\s\S]*?\n\}/)[0];
  const F = new Function('inv', 'ONLINE', 'flyingSpears', 'scene', 'creatures', 'itemById', code + '\nreturn { spearOut, spearsBack };')(inv, null, flying, { remove() {} }, creatures, itemById);
  return { inv, flying, creatures, ...F };
}
test('spears still out come back to you, once', () => {
  const { inv, flying, creatures, spearOut, spearsBack } = setup();
  for (let i = 0; i < 3; i++) spearOut(spear, 1);
  spearOut(spear, -1);                                     // one landed
  flying.push({ mesh: {} }); creatures.list.push({ spears: [{ id: spear }] });
  spearsBack(); spearsBack();
  assert.equal(inv.count(spear), 2); assert.equal(flying.length, 0); assert.equal(creatures.list[0].spears, null);
});
test('with a full backpack they wait in the chest', () => {
  const { inv, spearOut, spearsBack } = setup(true);
  spearOut(spear, 1); spearsBack();
  assert.ok(!inv.L.bag.includes(spear)); assert.deepEqual(inv.data.chest, [spear]);
});
test('a pet let out of its soul shard is yours before its model has loaded', () => {
  const use = main.match(/function useShard\(i, it\) \{[\s\S]*?\n\}/)[0];
  const own = use.indexOf('addPet(petAlong(rec))');
  assert.ok(own > 0 && own < use.indexOf('creatures.spawn(kind'));
});
