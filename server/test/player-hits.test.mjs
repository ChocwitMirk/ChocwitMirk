// L155 (Q21): armor counts between players, a Knight's spells grow with his weapon and points, and a bow does less to players
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), R = modules['app/sim/combat-rules.js'], S = modules['app/data/spells.js'];

test('armor stops its share of what is physical, up to a most', () => {
  const full = 1000 * R.PVP_SHARE;
  assert.equal(R.playerHit(1000), full);
  assert.equal(R.playerHit(1000, { armor: 30 }), Math.round(full * (1 - 30 * R.PVP.armor)));
  assert.equal(R.playerHit(1000, { armor: 500 }), Math.round(full * (1 - R.PVP.armorMost)));
  assert.equal(R.playerHit(1000, { armor: 30, physical: false }), full, 'magic goes through');
  assert.equal(R.playerHit(1000, { armor: 30, pierce: true }), full, 'and so do bodkin bolts');
  assert.equal(R.playerHit(1, { armor: 40, bow: 1 }), 1, 'a hit is never nothing');
});
test('arrows and bolts do less to players, their elements too, and one shot never takes too much', () => {
  const some = Math.round(1000 * R.PVP_SHARE * R.PVP.bow);
  assert.equal(R.playerHit(1000, { bow: 1 }), some);
  assert.equal(R.playerHit(1000, { bow: 1, physical: false, armor: 30, health: 1e6 }), some);
  assert.equal(R.playerHit(1e6, { bow: 1, health: 500 }), 500 * R.PVP.bowMost);
  assert.equal(R.playerHit(1e6, { bow: 0.5, health: 500 }), 250 * R.PVP.bowMost, 'a quick shot half of that');
  assert.equal(R.playerHit(1e6, { bow: 1.3, health: 500 }), 500 * R.PVP.bowMost, 'and a power shot no more');
  assert.equal(R.playerHit(1e6, { health: 500 }), 5e5, 'blows and spells have no such limit');
});
test("a Knight's spells grow as his blows do", () => {
  const { knight, monk, paladin } = S.CLASS_KIT, sword = (attack) => ({ weaponType: 'sword', attack });
  assert.equal(S.weaponSpells(knight, sword(14), 0), 1);
  assert.equal(S.weaponSpells(knight, sword(7), 0), 1, 'a wooden sword makes nobody weaker than before');
  assert.equal(S.weaponSpells(knight, null, 50), 1);
  assert.equal(S.weaponSpells(paladin, sword(50), 50), 1); assert.equal(S.weaponSpells(monk, sword(50), 50), 1);
  for (const [attack, points] of [[24, 12], [42, 72]]) {
    const blow = (a, p) => R.meleePower({ weapon: sword(a), skills: { sword: 50 }, attackSkill: p });
    assert.ok(Math.abs(S.weaponSpells(knight, sword(attack), points) - blow(attack, points) / blow(14, 0)) < 1e-9);
  }
  const roll = (blow) => { let n = 0; for (let i = 0; i < 400; i++) n += S.rollSpell(S.SPELLS.berserk, { ...knight, blow }); return n / 400; };
  const twice = roll(2) / roll(undefined); assert.ok(twice > 1.85 && twice < 2.15, String(twice));
  assert.ok(S.rollSpell(S.SPELLS.woundCleansing, { ...knight, blow: 100 }) < 300, 'healing stays as it is');
});

test("a Knight's own hits do less to players until weapon skill 80 (L188)", () => {
  const { low, high, from, full } = R.PVP.knight, base = 1000 * R.PVP_SHARE, hit = (knight) => R.playerHit(1000, { knight });
  assert.ok(low < 1 && high >= 1 && from < full && full === 80);
  assert.equal(hit(0), base, 'anybody else');
  assert.equal(hit(10), Math.round(base * low)); assert.equal(hit(from), Math.round(base * low));
  assert.equal(hit(full), Math.round(base * high)); assert.equal(hit(120), Math.round(base * high));
  for (let s = from; s < full; s++) assert.ok(hit(s + 1) > hit(s), 'every skill level between them counts');
  assert.equal(R.playerHit(1000, { knight: 20, armor: 30 }), Math.round(base * low * (1 - 30 * R.PVP.armor)), 'and armor on top');
});
test("what counts as a Knight's own hit (L188)", () => {
  const skills = { sword: 72, axe: 15, distance: 20, fist: 12 }, sword = { weaponType: 'sword' }, k = (w, o) => R.knightSkill('knight', w, skills, o);
  assert.equal(k(sword), 72); assert.equal(k({ weaponType: 'axe' }), 15); assert.equal(k(null), 12); assert.equal(k({ weaponType: 'distance' }), 20);
  assert.equal(k(sword, { element: 'physical', blockArmor: true }), 72, 'a blow or a spell with the weapon');
  assert.equal(k(sword, { element: 'physical', blockArmor: false }), 0, 'not a rune'); assert.equal(k(sword, { element: 'fire', blockArmor: false }), 0);
  assert.equal(k(sword, { bow: 1 }), 0, 'not an arrow');
  for (const c of ['paladin', 'sorcerer', 'druid', 'monk', 'none', undefined]) assert.equal(R.knightSkill(c, sword, skills), 0);
  for (const id of S.CLASS_WHEEL.knight) if (S.SPELLS[id].group === 'attack') assert.ok(k(sword, { element: S.SPELLS[id].element, blockArmor: !!S.SPELLS[id].blockArmor }) === 72, id);
});
