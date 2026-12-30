// L252: a newcomer sees no empty rune card and no "Tokens 0" (handoff/L252.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { check } from '../shared/protocol.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8');

test('the rune card: away before the first rune, there with one, "No runes" once they are used up', () => {
  const { Hud } = loadGameModules().modules['app/ui/hud.js'];
  const el = () => { const c = new Set(); return { textContent: '', innerHTML: '', style: {}, hidden: false, classList: { toggle: (n, on = !c.has(n)) => (on ? c.add(n) : c.delete(n)), add: (n) => c.add(n), remove: (n) => c.delete(n), has: (n) => c.has(n) } }; };
  const h = Object.create(Hud.prototype); for (const k of ['rnEl', 'rnName', 'rnInfo', 'rnKeys', 'rnDis', 'rnGem', 'rnCd', 'rnBtn']) h[k] = el();
  const kit = { magic: 5, level: 20 }, rune = { id: 'x', name: 'Fire Rune', kind: 'missile', lvl: 1, maglv: 1 }, st = (o) => ({ sel: 0, charges: 0, cdA: 0, cdH: 0, cdS: 0, had: false, ...o });
  const show = (list, o) => { h.runes(list, st(o), kit, '', 1, { attack: 2, heal: 1 }, null); return [h.rnEl.hidden, h.rnEl.classList.has('none'), h.rnName.textContent]; };
  assert.deepEqual(show([], {}).slice(0, 2), [true, true]);
  assert.deepEqual(show([], { disguise: 'wolf', disguiseName: 'Wolf', disguiseLeft: 9 }).slice(0, 2), [false, true], 'the disguise still tells its time');
  assert.deepEqual(show([], { spell: { id: 's', name: 'Haste', info: '', color: '#fff', cd: 0 } }), [false, false, 'Haste'], 'a spell on LB is no rune');
  assert.deepEqual(show([rune], { had: true, charges: 3 }), [false, false, 'Fire Rune']);
  assert.deepEqual(show([], { had: true }), [false, false, 'No runes']);
});

test('the server remembers the first rune, and the page asks it to', () => {
  const id = /RUNE_NOTE = '(\w+)'/.exec(page)[1];
  const say = (x) => check({ t: 'noticed', id: x });
  assert.equal(say(id).ok, true); assert.notEqual(say('somethingElse').ok, true);
});

test('L256: on a phone Rune and its arrow wait for the first rune too, and Spell, Heal and the rest are there at once', () => {
  const hidden = (id) => / hidden>/.test(new RegExp(`<button class="tb"[^>]*id="${id}"[^>]*>`).exec(page)[0]);
  assert.deepEqual(['t-rune', 't-runenext', 't-spell', 't-heal', 't-jump'].map(hidden), [true, true, false, false, false]);
  assert.match(page, /for \(const b of runeBtns\) b\.hidden = !hadRune\(\);/);
});
