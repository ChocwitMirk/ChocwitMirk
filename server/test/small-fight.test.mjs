// L31: a spear's thrust grows with distance fighting, but never past a sword; practice spells lend a place on the spell wheel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules();
const { meleeSkill, meleePower } = modules['app/sim/combat-rules.js'];
const { MOVES, ATTACK_PROFILES } = modules['app/data/attacks.js'];
const { itemById } = modules['app/game/inventory.js'];
const { lendSlots, DEFAULT_HOTKEYS } = modules['app/data/hotkeys.js'];
const SPEARS = [2389, 3965, 7378, 7367];

test('a thrust with a spear uses and trains distance fighting', () => {
  assert.equal(meleeSkill(itemById(7378), false), 'distance');
  assert.equal(meleeSkill(itemById(2376), false), 'sword');
  assert.equal(meleeSkill(itemById(7378), true), 'fist', 'a kick stays a kick');
  assert.equal(meleeSkill(null, false), 'fist');
});

test('a spear is as strong as before at skill 10, grows with training, and stays behind a sword as good at 60', () => {
  // damage a second of a string of blows, each going into the next (view/combat.js: at 85% of the swing)
  const dps = (moves, weapon, skills) => {
    let d = 0, t = 0;
    for (const id of moves) { const m = MOVES[id]; d += (m.dmg[0] + m.dmg[1]) / 2; t += m.t[0] + m.t[1] * 0.85; }
    return d / t * meleePower({ weapon, fist: false, skills, attackSkill: 0 });
  };
  const K = ATTACK_PROFILES.knight.sword, swords = Array.from({ length: 13000 }, (_, id) => itemById(id)).filter((it) => it?.weaponType === 'sword' && it.slotType !== 'two-handed');
  for (const id of SPEARS) {
    const spear = itemById(id), thrust = (distance) => dps(['thrust'], spear, { distance });
    assert.equal(meleePower({ weapon: spear, fist: false, skills: { distance: 10 }, attackSkill: 0 }), spear.attack / 14, spear.name);
    assert.ok(thrust(60) > thrust(10) * 1.5, `${spear.name} grows`);
    const sword = swords.filter((it) => it.attack <= spear.attack).sort((a, b) => b.attack - a.attack)[0];
    for (const sk of [60, 80, 100]) {
      const best = dps([K.L, K.LL, K.LLL], sword, { sword: sk });
      assert.ok(thrust(sk) <= best, `${spear.name} ${thrust(sk).toFixed(0)} a second, ${sword.name} ${best.toFixed(0)}, skill ${sk}`);
    }
  }
});

test('the spell wheel: practice spells until the class has its own', () => {
  const spells = (cls, level, slots = DEFAULT_HOTKEYS[cls]) => lendSlots(slots, cls, level).filter((h) => h?.k === 'spell').map((h) => h.id);
  const knight = spells('knight', 8);
  assert.ok(knight.includes('practiseHealing') && knight.includes('light'), knight.join());   // Light since there is one: Practice Light reaches 6 m
  assert.ok(knight.includes('brutalStrike'), 'what opens first stays to look forward to');
  assert.ok(!spells('knight', 9).includes('practiseHealing'), 'Wound Cleansing opens at 9');
  assert.ok(spells('necromancer', 13).includes('practiseHealing') && !spells('necromancer', 14).includes('practiseHealing'));
  for (const cls of ['knight', 'paladin', 'sorcerer', 'druid', 'monk', 'necromancer']) {
    assert.ok(spells(cls, 8).includes('light') && !spells(cls, 8).includes('practiseLight'), cls);
    assert.deepEqual(lendSlots(DEFAULT_HOTKEYS[cls], cls, 100), DEFAULT_HOTKEYS[cls], `${cls}: all its own in the end`);
  }
  assert.deepEqual(lendSlots(DEFAULT_HOTKEYS.none, 'none', 1), DEFAULT_HOTKEYS.none);
  // what the player chose stays: only a slot with the starting spell is lent
  const mine = DEFAULT_HOTKEYS.knight.map(() => ({ k: 'spell', id: 'haste' }));
  assert.deepEqual(lendSlots(mine, 'knight', 8), mine);
  const own = DEFAULT_HOTKEYS.knight.map((h, i) => (i === 3 ? { k: 'spell', id: 'practiseLight' } : h));
  assert.ok(!spells('knight', 8, own).includes('light'), 'your own Practice Light is light enough: no second slot goes');
});
