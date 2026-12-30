// L262: what goes by the date. The holidays start and end on the right days, also around New Year; and online, times count by the
// server's clock and not by the player's, which may be wrong by hours or days.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createLog } from '../src/log.mjs';
import { listBackups, placesFor, pruneBackups } from '../src/db/backups.mjs';

const G = loadGameModules().modules, H = G['app/game/holidays.js'];

test('every holiday lasts from the Monday to the Sunday of its week, and none reaches over New Year', () => {
  const on = (y, m, d, h = 0, min = 0) => H.holidayOn(new Date(y, m - 1, d, h, min));
  assert.deepEqual([on(2026, 12, 20, 23, 59), on(2026, 12, 21), on(2026, 12, 25), on(2026, 12, 27, 23, 59), on(2026, 12, 28)], [null, 'christmas', 'christmas', 'christmas', null]);
  for (let y = 2026; y < 2046; y++) {
    for (const [m, d] of [[1, 1], [1, 7]]) assert.equal(on(y, m, d, 12), null, `${y}-${m}-${d}`);
    for (const [k, day] of [['christmas', new Date(y, 11, 25)], ['halloween', new Date(y, 9, 31)], ['thanksgiving', H.thanksgivingDay(y)]]) {
      let n = 0; for (let i = 0; i < 366; i++) if (H.holidayOn(new Date(y, 0, 1 + i, 12)) === k && new Date(y, 0, 1 + i).getFullYear() === y) n++;
      assert.equal(n, 7, `${k} ${y}`); assert.equal(H.holidayOn(day), k);
    }
    assert.equal(H.thanksgivingDay(y).getDay(), 4);
  }
  // December 25 on a Monday: the week goes on to New Year's Eve, and stops at midnight
  assert.deepEqual([on(2028, 12, 31, 23, 59), on(2029, 1, 1)], ['christmas', null]);
});

test('online, food, the skull and the dwarf chests count by the server\'s clock', () => {
  const { Inventory } = G['app/game/inventory.js'], inv = new Inventory(), DAY = 864e5, server = Date.now() - 7 * DAY;   // this computer is a week ahead
  Object.assign(inv.L, { fullUntil: server + 300e3, cookedUntil: server + 60e3 });
  assert.equal(inv.fullSeconds(), 0, 'by its own clock the food is long gone');
  inv.now = () => Date.now() - 7 * DAY;
  assert.ok(Math.abs(inv.fullSeconds() - 300) < 2 && Math.abs(inv.cookedSeconds() - 60) < 2);
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  assert.match(page, /clock\.world = \(\) => Date\.now\(\) \/ 1000 \+ ahead; inv\.now = \(\) => Date\.now\(\) \+ ahead \* 1000;/);
  assert.match(page, /B\.area === area && inv\.now\(\) < B\.time \+ CORPSE_CONFIG\.decayMs/);
  assert.equal((page.match(/const now = inv\.now\(\), S = kazState\(\)/g) || []).length, 2);
});

test('the server\'s logs and backups go on over New Year, and the old ones go when it is time', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-year-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 31, 23, 59, 59) });
  const logs = path.join(dir, 'logs'), log = createLog({ dir: logs, quiet: true });
  for (const old of ['server-2026-10-02.log', 'server-2026-10-03.log']) fs.writeFileSync(path.join(logs, old), 'x');
  log.info('old year'); t.mock.timers.tick(2000); log.info('new year');
  assert.deepEqual(fs.readdirSync(logs).sort(), ['server-2026-10-03.log', 'server-2026-12-31.log', 'server-2027-01-01.log']);
  assert.match(fs.readFileSync(path.join(logs, 'server-2027-01-01.log'), 'utf8'), /^2027-01-01 00:00:01 info .*new year/);
  const db = path.join(dir, 'world.db'), { backups } = placesFor(db);
  fs.mkdirSync(backups);
  const stamp = (d) => d.toISOString().replace(/[:.]/g, '-');
  for (let i = 0; i < 20; i++) for (const h of [9, 21]) fs.writeFileSync(path.join(backups, `world-${stamp(new Date(2026, 11, 20 + i, h))}.db`), '');
  pruneBackups(db, 3);
  const left = listBackups(db).map((b) => new Date(b.at));
  assert.equal(left.length, 15, 'the newest three, and the last of each of the last 14 days');
  assert.deepEqual([left[0].getFullYear(), left.at(-1).getFullYear(), left.at(-1).getDate(), left.at(-1).getHours()], [2027, 2026, 26, 21]);
});

test('L263: "Happy New Year!" on December 31 and January 1, and only then', () => {
  const say = (y, m, d, h = 0, min = 0) => H.greetingOn(true, new Date(y, m - 1, d, h, min));
  assert.deepEqual([say(2026, 12, 30, 23, 59), say(2026, 12, 31), say(2027, 1, 1, 23, 59), say(2027, 1, 2)].map((g) => g === 'Happy New Year!'), [false, true, true, false]);
  assert.equal(say(2028, 12, 31, 12), 'Happy New Year!', 'also in a year when Christmas week reaches that day');
});
