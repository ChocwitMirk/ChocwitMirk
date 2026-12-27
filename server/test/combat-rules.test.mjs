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
  assert.ok(Math.abs(R.meleePower(base) - 2 * 1.03 * 1.4) < 1e-9);
  assert.ok(Math.abs(R.meleePower({ ...base, mage: true }) - 2 * 1.03 * 1.4 * 0.5) < 1e-9);
  assert.equal(R.meleePower({ weapon: null, fist: true, fists: true, skills: { fist: 10 }, attackSkill: 0, mage: false }), 18 / 14);
});

test('training counts for more than level: skill 40 at level 8 hits harder than skill 20 at level 40 with every point spent', () => {
  const blow = (sword, attackSkill) => R.meleePower({ weapon: { weaponType: 'sword', attack: 14 }, fist: false, fists: false, skills: { sword }, attackSkill, mage: false });
  assert.ok(blow(40, 0) > blow(20, 32));
  assert.ok(blow(40, 0) > 2.1 * blow(10, 0));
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

// CM: "knights should be the strongest class as far as taking hits ... Sorcerers should be the highest DPS class followed right
// behind paladins. Paladins should be the 2nd best blocking class followed by druids. Druids have lowest dps but amazing healing"
test('each class has its place: damage Sorcerer, Ranger, Knight, Druid; toughness Knight, Ranger, Druid, Sorcerer (CM)', () => {
  const G = loadGameModules().modules, A = G['app/data/ammo.js'], { SHOTS } = G['app/data/attacks.js'], V = G['app/data/vocations.js'];
  // damage a second at level 40 with skill or magic level 60 and that level's gear. The Knight's 75 at skill 10 was measured in F25
  const knight = 75 * R.meleePower({ weapon: { weaponType: 'sword', attack: 14 }, skills: { sword: 60 } });
  const ranger = (Math.ceil(8) + A.maxDamage(40, 60, 30)) / 2 * SHOTS.bow.mul * SHOTS.bow.soft * R.bowPower('paladin', 40) * A.hitChance(60, 5) / 100 / SHOTS.bow.cd * 0.85;
  const mage = (cls) => 65 / SHOTS.wand.cd * 0.95 * R.wandPower(cls, 60);
  assert.ok(mage('sorcerer') > ranger && ranger > knight && knight > mage('druid'), [mage('sorcerer'), ranger, knight, mage('druid')].map(Math.round).join(' '));
  const lasts = (cls, lv) => V.maxHpFor(cls, lv) / R.classTakes(cls, 1000);
  for (const lv of [8, 20, 40]) assert.ok(lasts('knight', lv) > lasts('paladin', lv) && lasts('paladin', lv) > lasts('druid', lv) && lasts('druid', lv) > lasts('sorcerer', lv));
  const block = ['knight', 'paladin', 'druid', 'sorcerer'].map((c) => R.classBlock(c, 0.8));
  assert.deepEqual(block, [...block].sort((a, b) => b - a)); assert.equal(new Set(block).size, 4);
  assert.equal(R.classTakes('none', 10), 10); assert.equal(R.wandPower('knight', 60), 1); assert.equal(R.bowPower('knight', 40), 1);
});

test("a Druid's healing spells give half as much again as a Sorcerer's", () => {
  const { SPELLS } = loadGameModules().modules['app/data/spells.js'];
  const of = (cls) => SPELLS.ultimateHealing.formula({ cls, level: 40, magic: 30 })[0];
  assert.ok(Math.abs(of('Druid') - 1.5 * of('Sorcerer')) < 1e-9);
});

test('Mass Healing says whom of the party it missed, and why (L148)', () => {
  const { SPELLS, partyReach, partyMissed } = loadGameModules().modules['app/data/spells.js'], sp = SPELLS.massHealing, me = { x: 0, y: 0, z: 0 };
  assert.deepEqual([[4, 0], [4.1, 0], [2, 3.5], [9, 3.5]].map(([x, y]) => partyReach(sp, me, { x, y, z: 0 })), ['', 'far', 'high', 'far']);
  assert.equal(partyReach(sp, me, { x: 5, y: 0, z: 0 }, 1.2), '');
  const q = (name, why = 'far', away = 7) => ({ name, why, away });
  assert.equal(partyMissed(sp, []), ''); assert.equal(partyMissed(sp, [q('Kara', 'far', 31)]), '');
  assert.equal(partyMissed(sp, [q('Kara', 'high', 1)]), 'Kara is too far above or below you for Mass Healing. It reaches 4 metres.');
  assert.equal(partyMissed(sp, [q('Kara'), q('Bo', 'high'), q('Ann')]), 'Kara, Bo and Ann are too far away for Mass Healing. It reaches 4 metres.');
});
