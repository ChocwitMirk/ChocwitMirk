// Freddy, 2026-12-29: brighter lamps and fires in a night as dark as before, and light spells that light up what is around you
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), page = fs.readFileSync(GAME_PAGE, 'utf8');
const { SPELLS, CLASS_KIT, spellBlock } = modules['app/data/spells.js'];
// how bright a light of the game is at a distance, as three.js works it out
const at = (l, d) => l.p * d ** -l.k * Math.max(0, 1 - (d / l.d) ** 4) ** 2;
const spell = (id) => { const b = SPELLS[id].buff; return { p: b.power || 40, k: b.fade || 1.4, d: b.radius }; };

test('Light from level 8 and Great Light from 13, for every class and not for a Human', () => {
  const st = { mana: 500, now: 0, cd: {}, group: {} };
  for (const vocation of Object.keys(CLASS_KIT)) for (const [id, lvl] of [['light', 8], ['greatLight', 13]]) {
    const can = (level) => spellBlock(id, { vocation, level }, st);
    if (vocation === 'none') { assert.match(can(50), /another class/); continue; }
    assert.match(can(lvl - 1), /Needs level/); assert.ok(!can(lvl), `${vocation} ${id}: ${can(lvl)}`);
  }
});

test('Practice Light is as it was, Light reaches further, Great Light furthest', () => {
  assert.deepEqual(SPELLS.practiseLight.buff, { kind: 'light', duration: 180, radius: 6 });
  assert.equal(at(spell('practiseLight'), 8), 0);
  assert.ok(at(spell('light'), 8) > 1.5); assert.ok(at(spell('greatLight'), 8) > at(spell('light'), 8) * 1.5);
  assert.ok(at(spell('greatLight'), 20) > 1 && at(spell('light'), 20) === 0);
});

test('lamps and campfires light what stands around them', () => {
  const lamps = modules['app/view/street-lamps.js'], fire = lamps.fireLight(0, 0, 0);
  const [lamp] = lamps.streetLamps({ rook: { meta: { itemProps: [{ id: lamps.STREET_LAMP, position: [0, 0, 0], scale: [1, 1, 1] }] } } });
  const before = { p: 26, d: 17, k: 1.7 }, fireBefore = { p: 16, d: 14, k: 1.7 };
  for (const [now, was, h, w] of [[lamp, before, 2.7, 2.7], [fire, fireBefore, 1.7, 0.6]]) {   // h, w: how far the light hangs from the ground under it, now and then
    assert.ok(at(now, 10) > at(was, 10) * 4); assert.ok(at(now, h) < at(was, w) * 3.2, 'not glaring right beside it');
  }
  assert.equal(lamps.lampLevel(0), 0, 'out by day');
  assert.match(page, /L\.decay = l\.at\.k \|\| 1\.7/);
});

test('a light is lit at once wherever a class picks it: number key, quick wheel, and the wheels by finger and by controller', () => {
  const part = (from, to) => { const at = page.indexOf(from); assert.ok(at > 0, from); return page.slice(at, page.indexOf(to, at)); };
  // it took the place of the healing spell on the Heal button (keys), or of the attack spell on RB (controller), and stayed dark
  const key = part('function equipHotkey(i)', 'const slot = slotFor(h.id)'); assert.match(key, /sp\.buff\?\.kind === 'light' && classKey\(\) !== 'none'\) \{ castSpell\(h\.id\); return; \}/);
  const wheel = part('function pagedSelect(i)', "} else if (a.k === 'rune') {"); assert.equal(wheel.match(/sp\.buff\?\.kind === 'light'\)\) \{ castSpell\(a\.id\); return; \}/g).length, 2);
});
