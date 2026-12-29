// L165: the game lets go of the mouse for a dive, as for a ship: that isn't the Esc key, and must not open the settings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8');

/** input.onLockChange() of the page itself, with a pretend game around it */
function game(over = {}) {
  const from = page.indexOf('input.onLockChange = (locked) => {'), code = page.slice(from, page.indexOf('\n};', from) + 3);
  const W = {
    input: { released: 0, releaseLock() { this.released++; } }, hud: { started: true, setLocked(v) { this.locked = v; } },
    menu: { open: false, show(on) { this.open = on; } }, net: null, invUI: {}, craftUI: {}, npcs: {}, voyage: null, diving: { trip: null },
    reportEl: { hidden: true }, askEl: null, sleepState: {}, petUi: { escAt: -1e9 }, performance, ...over,
  };
  new Function('W', `with (W) { ${code} }`)(W);
  return W;
}

test('Esc opens the settings, a dive or a ship does not', () => {
  const esc = game(); esc.input.onLockChange(false); assert.equal(esc.menu.open, true);
  for (const over of [{ diving: { trip: { dir: 'down' } } }, { diving: { trip: { dir: 'up' } } }, { voyage: {} }]) {
    const g = game(over); g.input.onLockChange(false); assert.equal(g.menu.open, false, JSON.stringify(over));
  }
});

test('the mouse is not caught behind open settings, where no button could be pressed', () => {
  const g = game(); g.menu.open = true; g.input.onLockChange(true); assert.equal(g.input.released, 1);
  const h = game(); h.input.onLockChange(true); assert.equal(h.input.released, 0); assert.equal(h.hud.locked, true);
});
