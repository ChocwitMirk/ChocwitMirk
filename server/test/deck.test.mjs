// M58: with a controller on a small screen, such as a Steam Deck, no word on the screen is smaller than 11 points
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE } from '../shared/game-modules.mjs';
const page = fs.readFileSync(GAME_PAGE, 'utf8');

test('bigger words go with a controller in a small window, and with nothing else', () => {
  const line = /const small = input\.device === .*?;/.exec(page)[0];
  const on = (device, innerWidth, innerHeight, TOUCH = false) => new Function('input', 'innerWidth', 'innerHeight', 'TOUCH', `${line} return small;`)({ device }, innerWidth, innerHeight, TOUCH);
  assert.equal(on('gamepad', 1280, 800), true); assert.equal(on('gamepad', 1280, 720), true);
  assert.equal(on('keyboard', 1280, 800), false); assert.equal(on('gamepad', 1920, 1080), false); assert.equal(on('gamepad', 844, 390, true), false);
});
test('the smallest sizes set for it, with the cards drawn a quarter larger', () => {
  const rules = page.slice(page.indexOf('/* M58: a controller'), page.indexOf('body.touch #hp { left: calc(')); let n = 0;
  for (const [, who, size] of rules.matchAll(/([^{}]*)\{[^}]*font-size: ([\d.]+)px/g)) { n++; assert.ok(+size * (/#mp/.test(who) ? 1.25 : 1) >= 11, `${who.trim()} ${size}`); }
  assert.ok(n >= 7);
});
