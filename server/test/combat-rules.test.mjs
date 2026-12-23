// G22: the game's blow and bite formulas run on the server.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const R = loadGameModules().modules['app/sim/combat-rules.js'];
const { MOVES } = loadGameModules().modules['app/data/attacks.js'];

test('a plain sword at skill 10 is the baseline', () => {
  assert.equal(R.meleePower({ weapon: { weaponType: 'sword', attack: 14 }, fist: false, fists: false, skills: { sword: 10 }, attackSkill: 0, mage: false }), 1);
  assert.equal(R.meleeSkill({ weaponType: 'axe' }, false), 'axe');
  assert.equal(R.meleeSkill({ weaponType: 'axe' }, true), 'fist');
});

test('skills, the skill tree and class change the power', () => {
  const base = { weapon: { weaponType: 'club', attack: 28 }, fist: false, fists: false, skills: { club: 20 }, attackSkill: 2, mage: false };
  assert.ok(Math.abs(R.meleePower(base) - 2 * 1.04 * 1.6) < 1e-9);
  assert.ok(Math.abs(R.meleePower({ ...base, mage: true }) - 2 * 1.04 * 1.6 * 0.5) < 1e-9);
  assert.equal(R.meleePower({ weapon: null, fist: true, fists: true, skills: { fist: 10 }, attackSkill: 0, mage: false }), 18 / 14);
});

test('training counts for more than level: skill 40 at level 8 hits harder than skill 20 at level 40 with every point spent', () => {
  const blow = (sword, attackSkill) => R.meleePower({ weapon: { weaponType: 'sword', attack: 14 }, fist: false, fists: false, skills: { sword }, attackSkill, mage: false });
  assert.ok(blow(40, 0) > blow(20, 32));
  assert.ok(blow(40, 0) > 2.7 * blow(10, 0));
  const { maxDamage } = loadGameModules().modules['app/data/ammo.js'];
  assert.ok(maxDamage(8, 40, 25) > 2.7 * maxDamage(8, 10, 25));
});

test('a blow rolls in the move range', () => {
  for (let i = 0; i < 50; i++) { const d = R.blowDamage(MOVES.cutR, 1); assert.ok(d >= MOVES.cutR.dmg[0] && d <= MOVES.cutR.dmg[1]); }
});

test('armour and shield soak a bite', () => {
  assert.equal(R.soakBite(10, { armor: 0, defense: 0 }), 10);
  assert.equal(R.soakBite(10, { armor: 2, defense: 0 }), 9);
  for (let i = 0; i < 50; i++) { const d = R.soakBite(30, { armor: 10, defense: 8 }); assert.ok(d <= 25 && d >= 30 - 5 - 4 - 4, String(d)); }
});
