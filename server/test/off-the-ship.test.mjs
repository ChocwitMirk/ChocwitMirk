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
