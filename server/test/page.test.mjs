// Small checks on the game page itself (games/looting-legends-playtest/index.html).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');

test('the browser tab and the title screen show the same version and date', () => {
  const [, version, m, d, y] = page.match(/<title>Looting Legends Movement Lab — v([\d.]+) — (\d+)\/(\d+)\/\d\d(\d\d)<\/title>/);
  assert.equal(page.match(/const VERSION = '([\d.]+)'/)[1], version);
  assert.equal(page.match(/const BUILD_DATE = '([\d/]+)'/)[1], `${m}/${d}/${y}`);
});
