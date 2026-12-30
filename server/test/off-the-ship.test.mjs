// Whoever died or was moved while they sailed kept the ship's screen, and the game stood still under it. The page's own function is cut out of its main script.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), at = page.indexOf('\nfunction offTheShip('), code = page.slice(at, page.indexOf('\n}\n', at) + 3);
const after = (trip, area) => { const c = { voyage: trip, voyageEl: { hidden: false }, voyageHtml: 'x' }; vm.runInNewContext(`${code}\noffTheShip(${JSON.stringify(area)})`, c); return [!!c.voyage, c.voyageEl.hidden]; };

test('a trip ends when you die or the server puts you elsewhere, not when the ship docks', () => {
  assert.ok(at > 0);
  const sea = { key: 'lootalulu', docking: false }, dock = { key: 'lootalulu', docking: true };
  assert.deepEqual(after(sea, null), [false, true], 'dead at sea');
  assert.deepEqual(after(dock, null), [false, true], 'dead as it docks');
  assert.deepEqual(after(sea, 'homestead'), [false, true], 'moved elsewhere');
  assert.deepEqual(after(sea, 'lootalulu'), [false, true], 'moved there before the ship came');
  assert.deepEqual(after(dock, 'lootalulu'), [true, false], 'this is the arrival itself: the screen goes once the island is there');
  assert.deepEqual(after(null, 'lootalulu'), [false, false], 'no trip');
  for (const fn of ['net.ctx.goArea = async (area, p) => {', 'net.ctx.died = async (by, lost) => {']) assert.match(page.slice(page.indexOf(fn), page.indexOf(fn) + 160), /offTheShip\(/, fn);
});

test('a chair, a mine cart and a turtle let go of you then, too', () => {
  const at = page.indexOf('\nfunction offTheRide('), code = page.slice(at, page.indexOf('\n}\n', at) + 3);
  assert.ok(at > 0);
  const off = (dead) => {
    const did = [], c = { seat: {}, cartRide: {}, health: { dead }, hero: { stopPreview: () => did.push('up') }, cartEnd: (bail) => { did.push(`cart ${bail}`); c.cartRide = null; }, turtleRelease: () => did.push('turtle') };
    vm.runInNewContext(`${code}\noffTheRide(); offTheRide();`, c); return [c.seat, did];
  };
  assert.deepEqual(off(false), [null, ['up', 'cart false', 'turtle', 'turtle']]);
  assert.deepEqual(off(true), [null, ['cart false', 'turtle', 'turtle']], 'the dead stay lying down');
  for (const fn of ['net.ctx.goArea = async (area, p) => {', 'net.ctx.died = async (by, lost) => {']) assert.match(page.slice(page.indexOf(fn), page.indexOf(fn) + 160), /offTheRide\(\)/, fn);
});

test('after you die in a beach chair nobody is told any more that you lie in it', () => {
  const at = page.indexOf('  async _died(m) {');
  assert.match(page.slice(at, at + 260), /this\.animStop\(\);/, 'before the messages are held back');
  assert.match(page, /\n  animStop\(\) \{ this\.clip = \{/, 'also while the connection is away');
});

test('when the ship does not take you, its window says why until you press something (L205)', () => {
  const fn = page.indexOf('\nfunction updateVoyage()'), from = page.indexOf('  if (left <= 0) status = ', fn), line = page.slice(from, page.indexOf('\n', from));
  assert.ok(fn > 0 && from > fn);
  const says = (v) => { const c = { left: 0, status: '', cut: false, v }; vm.runInNewContext(line, c); return c.status.replace(/ <button.*/, ''); };
  assert.equal(says({ failed: 'the map did not load', why: 'First get rid of those blood stains!' }), 'First get rid of those blood stains!');
  assert.equal(says({ failed: 'no such file' }), "The harbour can't be reached.");
  assert.match(page, /v\.failed = v\.why = null; prepareTrip/, 'a second try starts without the old words');
});
