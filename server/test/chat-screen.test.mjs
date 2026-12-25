// F135: which lines of the chat are on the screen while you play (chatOnScreen in the game's app/net/p2p.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { chatOnScreen } = loadGameModules().modules['app/net/p2p.js'];
const T = 100000, at = (secs, text, name = null) => ({ name, text, t: T - secs * 1000 });
const kills = (n, from = 5) => Array.from({ length: n }, (_, i) => at(from - i * 0.1, `kill ${i + 1}`));
const shown = (log, n = 8) => chatOnScreen(log, T, n).map((l) => l.text);

test('kills and loot do not push out what a friend just wrote', () => {
  const log = [at(20, 'wait for me', 'Bosse'), ...kills(30)];
  assert.deepEqual(shown(log), ['wait for me', ...Array.from({ length: 7 }, (_, i) => `kill ${24 + i}`)], 'the words first, then the seven newest others');
  assert.deepEqual(shown(log, 4), ['wait for me', 'kill 28', 'kill 29', 'kill 30'], 'four lines on a phone');
});

test('three lines of people keep a place, and the order stays as it was said', () => {
  const log = [at(25, 'one', 'Bosse'), at(24, 'two', 'Astrid'), at(23, 'three', 'Bosse'), ...kills(3), at(2, 'four', 'Astrid'), ...kills(9, 1)];
  assert.deepEqual(shown(log), ['two', 'three', 'four', 'kill 5', 'kill 6', 'kill 7', 'kill 8', 'kill 9'], 'an older one goes like any other line');
});

test('a line of a friend stays half a minute, any other twelve seconds', () => {
  assert.deepEqual(shown([at(31, 'long ago', 'Bosse'), at(29, 'just now', 'Bosse'), at(13, 'old kill'), at(11, 'new kill')]), ['just now', 'new kill']);
});

test('a talk between friends fills the screen as before', () => {
  assert.deepEqual(shown(Array.from({ length: 12 }, (_, i) => at(12 - i, `${i + 1}`, 'Bosse'))), ['5', '6', '7', '8', '9', '10', '11', '12']);
});
