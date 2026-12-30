// P12 (CM: "start with the small heal, so it doesn't use up mana so fast"): a Druid's heal button casts Light Healing until the player
// picks a spell, and a picked spell stays. The page decides which spell the button casts, alone and online alike: online it sends that spell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), { SPELLS, CLASS_KIT, CLASS_WHEEL, spellBlock } = loadGameModules().modules['app/data/spells.js'];
const part = (from, to) => { const at = page.indexOf(from), end = page.indexOf(to, at); assert.ok(at > 0 && end > at, from); return page.slice(at, end); };
const line = (from) => part(from, '\n');

/** the page's own code for the heal button. `saved`: what the browser kept from the last visit */
function button(cls, level, saved = {}) {
  const store = new Map(Object.entries(saved).map(([k, v]) => [k, JSON.stringify(v)]));
  const g = { SPELLS, CLASS_WHEEL, level, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
    classKey: () => cls, currentKit: () => ({ ...CLASS_KIT[cls], vocation: cls, level: g.level }) };
  vm.createContext(g);
  const pick = page.match(/else if \(B === 'x'\) (\{ const same = .*?\}\); \}) else setBumper\('lb'/)[1];
  vm.runInContext([part('function castableDefault(', 'function equippedSpell()'), part('function supportSpell()', '// attack spells go on'), part('function equipSupport(', 'function equipSpell('),
    line("const PADSLOT_KEY = "), line('let padSlots = '), line('function setBumper('), `function pickOnX(a) { ${pick} }`].join('\n'), g);
  return { spell: () => g.supportSpell(), pick: (id) => g.equipSupport(id), pickOnX: (id) => g.pickOnX({ id }), to: (n) => { g.level = n; }, x: () => vm.runInContext(`(padSlots.${cls} || {}).x`, g),
    kept: () => Object.fromEntries([...store].map(([k, v]) => [k, JSON.parse(v)])) };
}

test('with nothing picked, the Druid\'s heal button is Light Healing at every level', () => {
  const b = button('druid', 8);
  for (let n = 8; n <= 200; n++) { b.to(n); assert.equal(b.spell(), 'lightHealing', 'level ' + n); }
  assert.equal(SPELLS.lightHealing.mana, 20);
});

test('a spell the player picked stays, as they level and on the next visit', () => {
  for (const id of ['massHealing', 'ultimateHealing', 'intenseHealing', 'lightHealing', 'haste']) {
    const b = button('druid', 30); b.pick(id); b.to(60); assert.equal(b.spell(), id);
    assert.equal(button('druid', 30, b.kept()).spell(), id, 'next visit');
  }
});

test('with a controller: what is picked on X is remembered, also when it is the spell the button had', () => {
  const b = button('druid', 30); b.pickOnX('lightHealing');
  assert.equal(b.x(), null); assert.equal(b.kept()['ll-support-v1'].druid, 'lightHealing');
  b.pickOnX('massHealing'); assert.equal(b.x().id, 'massHealing'); assert.equal(b.spell(), 'lightHealing', 'only X changes, as before');
});

test('whoever picked the button\'s own spell on X before this version keeps it', () => {
  const old = { 'll-padslots-v1': { druid: { x: null } } };
  assert.equal(button('druid', 30, old).spell(), 'massHealing');
  assert.equal(button('druid', 20, old).spell(), 'ultimateHealing');
  assert.equal(button('druid', 30, { 'll-padslots-v1': { druid: { rb: null }, knight: { x: null } } }).spell(), 'lightHealing', 'nothing picked on X as a Druid');
  const b = button('druid', 30, old); b.pick('lightHealing'); assert.equal(b.spell(), 'lightHealing');
});

test('the other classes keep the spell they had, and a Druid can still cast Mass Healing', () => {
  assert.deepEqual(Object.keys(CLASS_KIT).filter((k) => !['none', 'druid'].includes(k)).map((k) => [k, button(k, 60).spell()]),
    [['knight', 'woundCleansing'], ['paladin', 'divineHealing'], ['sorcerer', 'lightHealing'], ['monk', 'recovery'], ['necromancer', 'intenseHealing']]);
  const can = (level) => spellBlock('massHealing', { ...CLASS_KIT.druid, vocation: 'druid', level }, { mana: 999, now: 9, cd: {}, group: {} });
  assert.equal(can(22), ''); assert.equal(can(21), 'Needs level 22'); assert.ok(CLASS_WHEEL.druid.includes('massHealing'));
});
