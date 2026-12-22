// Natural regeneration on the server: mana at the class's rate, hit points only while fed, nothing while dead.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { openInventory } from '../src/characters.mjs';
import { regenStep } from '../src/regen.mjs';

test('mana comes back at the class rate; hit points only while fed; nothing while dead', () => {
  const game = loadGameModules().modules, { CLASS_KIT } = game['app/data/spells.js'];
  const ctx = { game, config: { world: {} } };
  const c = { vocation: 'sorcerer', hp: 10, mana: 0, level: 20, data: { inv: {} } };
  const inv = openInventory(ctx, c.data.inv, c.vocation);
  inv.L.exp = game['app/game/inventory.js'].expForLevel(20);
  const session = { character: c, pos: { x: 0, y: 0, z: 0 } };
  const step = (dt) => regenStep(ctx, session, dt, inv);
  const rate = CLASS_KIT.sorcerer.regen;
  for (let i = 0; i < 60; i++) step(1);
  assert.ok(Math.abs(c.mana - Math.floor(rate * 60 * (1 + (inv.perks?.regen || 0)))) <= 1, `mana ${c.mana}`);
  assert.equal(c.hp, 10, 'not fed: no hit points back');
  inv.L.fullUntil = Date.now() + 120e3;
  for (let i = 0; i < 12; i++) step(1);
  assert.equal(c.hp, 12, 'fed: 1 hit point every 6 seconds');
  c.hp = 0; const m = c.mana;
  step(10);
  assert.equal(c.mana, m, 'nothing while dead');
});
