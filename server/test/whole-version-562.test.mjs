// M40: v0.7.562 as a whole. How it was played: handoff/M40.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8'), game = loadGameModules().modules;

test('the news of an old save waits until there is something to see', () => {
  const code = page.slice(page.indexOf('let noteQuiet = 0;'), page.indexOf('// L202: an old friend', page.indexOf('let noteQuiet = 0;'))); let sees = false, quiet = true;
  const count = new Function('hud', 'quietMoment', `let seen; ${code}; function levelNotices() { seen = noteQuiet; } return () => { noticeStep(); return seen; };`)({ seeing: () => sees }, () => quiet);
  assert.deepEqual([count(), count()], [0, 0], 'the island is still on its way');
  sees = true; assert.deepEqual([count(), count()], [1, 2]); sees = false; assert.equal(count(), 3, 'only the first time'); quiet = false; assert.equal(count(), 0);
});

test('torches, candles and lamps have a picture, not a parcel', () => {
  const { CATALOG, findItem } = game['app/game/inventory.js']; assert.equal(findItem('torch').icon, '🔥');
  const bare = CATALOG.filter((i) => i.icon === '📦' && /torch|candle|\blamp\b/i.test(i.name)).map((i) => i.name); assert.deepEqual(bare, []);
});

test('online nothing hostile lives where new players stand', async () => {
  const src = fs.readFileSync(new URL('../src/creatures.mjs', import.meta.url), 'utf8'), line = src.slice(src.indexOf('  const atStart = '), src.indexOf('\n', src.indexOf('  const atStart = ')));
  const START = { x: -23, z: -348 }, START_CLEAR = +/const START_CLEAR = (\d+)/.exec(src)[1]; assert.ok(START_CLEAR >= 20);
  const at = (START) => new Function('START', 'START_CLEAR', 'ctx', `${line}; return atStart;`)(START, START_CLEAR, { game }), near = { x: -15, z: -340 }, far = { x: 3, z: -321 };
  assert.ok(at(START)({ kind: 'Rat' }, near)); assert.ok(!at(START)({ kind: 'Rat' }, far)); assert.ok(!at(START)({ kind: 'Rat', inCave: true }, near), 'the sewer under it stays as it is');
  assert.ok(!at(START)({ kind: 'Deer' }, near)); assert.ok(!at(null)({ kind: 'Rat' }, near), 'the other islands too'); assert.match(src, /\|\| atStart\(slot, s\)\) continue;/);
});
