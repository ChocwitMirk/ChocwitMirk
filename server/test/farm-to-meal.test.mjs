// F194: from the first seed to a meal. What the game says about food and fields is what it does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const G = loadGameModules().modules, page = fs.readFileSync(GAME_PAGE, 'utf8');
const { CATALOG, Inventory, describe, shopTell, foodText, findItem } = G['app/game/inventory.js'], { CropWorld, CROPS, MIXED_SEEDS, plantedText } = G['app/game/crops-core.js'];
const LAND = { zone: () => null, height: () => 5, water: () => null };

test('food says how long it really lasts', () => {
  let n = 0;
  for (const it of CATALOG.filter((i) => i.kind === 'food' && i.eat)) {
    const inv = Object.create(Inventory.prototype, { L: { value: {} }, changed: { value() {} } });
    assert.ok(inv.eatFood(it), it.name);
    const s = Math.round(inv.fullSeconds()), [, many, unit] = /for ([\d.]+) (second|minute)s?$/.exec(foodText(it));
    assert.ok(Math.abs(many * (unit === 'minute' ? 60 : 1) - s) <= 3, `${it.name}: "${foodText(it)}" but ${s} s`); n++;
  }
  assert.ok(n > 10);
  assert.equal(foodText(findItem('meat')), 'food: your health comes back slowly for 3 minutes');
  assert.match(describe(findItem('meat')), /^Food: your health comes back slowly for 3 minutes/);
  assert.match(shopTell(findItem('meat')), /comes back slowly for 3 minutes/);
  assert.doesNotMatch(page, /fills you for ' \+ it\.eat/);
});

test('the plot a hoe just dug can be planted without a step', () => {
  for (let k = 0; k < 200; k++) {
    const W = new CropWorld(null), P = { x: 10 + (k % 20) / 20, z: 10 + Math.floor(k / 20) / 10 }, f = k * 0.37;
    const { ok, plot } = W.act({ type: 'till', area: 'a', x: P.x + Math.sin(f) * 1.1, z: P.z + Math.cos(f) * 1.1, by: 'me' }, 1e12, LAND);
    assert.ok(ok); assert.equal(W.ahead('a', P, f)?.id, plot.id);
  }
});

test('planting says when one watering is not enough', () => {
  const said = (name) => plantedText(Object.keys(CROPS).find((id) => CROPS[id].name === name), false);
  assert.match(said('melon'), /8 hours while watered\. One watering lasts 6 hours, so come back/);
  assert.match(said('pumpkin'), /come back/);
  assert.doesNotMatch(said('carrot'), /come back/);
  assert.ok(MIXED_SEEDS);
});

test('a dry plot says what is missing: a can, or water in it', () => {
  const src = /function howToWater\(\) \{[\s\S]*?\n\}/.exec(page)[0];
  const say = (has, can) => new Function('inv', 'FT', 'crops', `${src}; return howToWater();`)({ bagIndex: () => (has ? 0 : -1) }, { FARM_TOOLS: { can: { item: 1 } } }, { can });
  assert.match(say(false, 40), /need a watering can: Farmer John/);
  assert.match(say(true, 0), /is empty: use it facing water/);
  assert.equal(say(true, 3), 'Use your watering can.');
});
