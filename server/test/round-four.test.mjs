// Single player, fourth round: coins changed with a full backpack aren't lost, and the house chest on Settler's Isle stays out of your doorway.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules();
const { Inventory, expForLevel, findItem } = modules['app/game/inventory.js'], main = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');

test('coins that have no room when you change them stay as they were', () => {
  const inv = new Inventory(); inv.save = () => {}; inv.data = { legends: {}, chest: [], constellation: [] }; inv.L.exp = expForLevel(20);
  const [sword, platinum, crystal] = ['sword', 'platinum coin', 'crystal coin'].map((n) => findItem(n).id);
  inv.addGold(20000); assert.equal(inv.coins(crystal), 2);
  while (inv.L.bag.length < inv.bagSize()) inv.L.bag.push(sword);
  assert.match(inv.changeCoins(crystal, platinum, 200), /no room/);
  assert.equal(inv.gold, 20000); assert.equal(inv.L.bag.filter((id) => id === crystal).length, 1);
});

/** hqHouseSpot on flat empty ground with these pieces standing on it */
function spot(pieces) {
  const code = main.match(/var HQ_HOUSE_FAR[\s\S]*?\nfunction hqHouseSpot\(\) \{[\s\S]*?\n\}/)[0];
  return new Function('HQ_HOUSE_CHEST', 'spotNear', 'build', 'npcs', code + '\nreturn hqHouseSpot();')({ x: -7.5, z: 12 }, (x, z) => ({ x, y: 0, z }), { pieces }, { list: [{ x: -3.5, z: 11 }] });
}
test('the house chest stands in its usual place, or beside the house that was built there', () => {
  assert.deepEqual(spot([]), { x: -7.5, y: 0, z: 12 });
  const house = []; for (let x = -12; x <= -3; x += 3) for (let z = 9; z <= 15; z += 3) house.push({ x, z });
  const at = spot(house); assert.ok(house.every((q) => Math.hypot(q.x - at.x, q.z - at.z) >= 2.8)); assert.ok(Math.hypot(at.x + 7.5, at.z - 12) <= 16.01, 'within reach of the server\'s homeChest');
  const town = []; for (let x = -40; x <= 40; x += 3) for (let z = -30; z <= 50; z += 3) town.push({ x, z });
  assert.deepEqual(spot(town), { x: -7.5, y: 0, z: 12 }, 'everything built over: its usual place');
});

test('lighting the lighthouse brings the old chest in its cave at once', () => {
  assert.match(main, /s\.lit = true; s\.step = 5;[^\n]*hqLightUp\(\); hqCaveChest\(\);/);
});
