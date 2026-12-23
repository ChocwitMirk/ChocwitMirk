// Small checks on the game page itself (games/looting-legends-playtest/index.html).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const page = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');

test('the browser tab and the title screen show the same version and date', () => {
  const [, version, m, d, y] = page.match(/<title>Looting Legends Movement Lab — v([\d.]+) — (\d+)\/(\d+)\/\d\d(\d\d)<\/title>/);
  assert.equal(page.match(/const VERSION = '([\d.]+)'/)[1], version);
  assert.equal(page.match(/const BUILD_DATE = '([\d/]+)'/)[1], `${m}/${d}/${y}`);
});

test('online, this browser keeps settings, spell choices and the uncovered map, and nothing of the character', () => {
  const code = page.slice(page.indexOf('(function () {\n  var meta'), page.indexOf('})();\n</script>') + 5), kept = new Map([['ll-kitno-v1', '{"m":3}'], ['ll-automap-v1:island', 'single player'], ['ll-wheel-v1', '{"knight":["a"]}']]);
  const real = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  const visit = () => { const window = { localStorage: real }; vm.runInNewContext(code, { window, document: { querySelector: () => ({ content: 'here' }) }, location: { search: '' }, URLSearchParams, alert() {}, JSON, Array, Map, String, Object }); return window.localStorage; };
  const first = visit();
  assert.notEqual(first, real);
  assert.equal(first.getItem('ll-kitno-v1'), null, 'the server says how the missions stand');
  assert.equal(first.getItem('ll-wheel-v1'), '{"knight":["a"]}', 'your spell choices come along');
  assert.equal(first.getItem('ll-automap-v1:island'), null, 'the single-player map does not');
  for (const [k, v] of [['ll-kitno-v1', '1'], ['ll-automap-v1:island', 'seen online'], ['ll-support-v1', '2']]) first.setItem(k, v);
  const again = visit();
  assert.deepEqual(['ll-kitno-v1', 'll-automap-v1:island', 'll-support-v1'].map((k) => again.getItem(k)), [null, 'seen online', '2']);
  assert.equal(kept.get('ll-automap-v1:island'), 'single player');
  assert.equal(kept.get('ll-kitno-v1'), '{"m":3}');
});

test('a picture time from the past or a step without a height cannot leave you without a height for good', () => {
  assert.match(page, /let real = Math\.max\(0, Math\.min\(0\.1, \(now - last\) \/ 1000\)\)/);
  assert.match(page, /if \(!\(Math\.abs\(stepOffset\) >= 1e-4\)\) stepOffset = 0;/);
});
