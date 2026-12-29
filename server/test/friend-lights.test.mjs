// L185 (Q72): the light orb of another player lights your screen too
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const codec = Object.values(loadGameModules().modules).find((m) => m.packAnim), page = fs.readFileSync(GAME_PAGE, 'utf8');
const sent = (a) => codec.unpackAnim(codec.packAnim({ grounded: true, ...a }));

test('others hear how much of a light is left, and which light spell it is', () => {
  for (const light of [1, 0.75, 0.4, 0.05, 0]) assert.equal(sent({ light }).light, light);   // it was rounded to 1 or 0: gone at half time
  for (const [bright, great] of [[0, 0], [1, 0], [0, 1]]) { const a = sent({ light: 1, bright, great }); assert.deepEqual([a.bright, a.great], [!!bright, !!great]); }
  assert.deepEqual([codec.unpackAnim('0,0,1,0,0,0,1').light, codec.unpackAnim('0,0,1,0,0,0,1').great], [1, false], 'an older page');
});

test('their light borrows from the lamps and never adds one while you play', () => {
  const from = page.indexOf('function friendLights()'), body = page.slice(from, page.indexOf('function makeLightOrb()', from));
  assert.ok(from > 0 && !/PointLight/.test(body));
  assert.match(page, /g\.who && take\.filter\(\(q\) => q\.who\)\.length >= FRIENDS_MOST/);
});
