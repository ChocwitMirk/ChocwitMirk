// M41: small things that were seen and left. How they look: handoff/M41.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), game = loadGameModules().modules;

test('every crop is counted as one says it: a carrot, 3 carrots, grapes', () => {
  const { countName } = game['app/game/inventory.js'], { CROPS } = game['app/game/crops-core.js'], say = (n) => ['carrot', 'bunch of wheat', 'bulb of garlic', 'onion', 'peanut', 'potato', 'beetroot', 'peas', 'strawberry', 'cucumber', 'tomato', 'corncob', 'blueberry', 'grapes', 'melon', 'pumpkin'].map((name) => countName(n, name));
  assert.equal(new Set([...Object.values(CROPS).map((c) => c.name), ...'carrot,bunch of wheat,bulb of garlic,onion,peanut,potato,beetroot,peas,strawberry,cucumber,tomato,corncob,blueberry,grapes,melon,pumpkin'.split(',')]).size, 16, 'all of them');
  assert.deepEqual(say(1), ['a carrot', 'a bunch of wheat', 'a bulb of garlic', 'an onion', 'a peanut', 'a potato', 'a beetroot', 'peas', 'a strawberry', 'a cucumber', 'a tomato', 'a corncob', 'a blueberry', 'grapes', 'a melon', 'a pumpkin']);
  assert.deepEqual(say(2).map((s) => s.slice(2)), ['carrots', 'bunches of wheat', 'bulbs of garlic', 'onions', 'peanuts', 'potatoes', 'beetroots', 'peas', 'strawberries', 'cucumbers', 'tomatoes', 'corncobs', 'blueberries', 'grapes', 'melons', 'pumpkins']);
});

test('the rules for the smallest phone and the upright iPad stand after the ones they replace', () => {
  const at = (s) => { const i = page.indexOf(s); assert.ok(i > 0 && page.indexOf(s, i + 1) < 0, s); return i; };
  assert.ok(at('(min-width: 440px) and (max-width: 539px) and (orientation: landscape) { body.touch #quest-hud') > at('{ body.touch #quest-hud { top: calc(env(safe-area-inset-top, 0px) + 54px)'));
  assert.ok(at('(min-width: 740px) and (max-width: 860px) and (min-height: 481px) { :is(body, body.touch) #outfit-win { left: 12px;') > at('body.touch #outfit-win { width: 440px; }'));
});
