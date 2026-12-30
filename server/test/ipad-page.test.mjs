// L229: the first hour on an iPad. What can be checked without a screen: the rules for a big touch screen stand in the page, after
// the ones they replace. How it looks was tried in the real page (handoff/L229.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), IPAD = '@media (min-width: 621px) and (min-height: 481px) {';
const blocks = page.split(IPAD).slice(1).map((b) => { let deep = 1, i = 0; while (deep) { if (b[i] === '{') deep++; else if (b[i] === '}') deep--; i++; } return b.slice(0, i - 1); });
const rule = (what) => { const b = blocks.find((x) => x.includes(what + ' {')); assert.ok(b, 'no rule for ' + what); return b.slice(b.indexOf(what + ' {')).split('}')[0]; };

test('"Tap to chat" stands at the top left, below the party, and the last lines above the stick', () => {
  assert.match(rule('body.touch #netbadge'), /position: fixed;.*top: max\(.*60px\), calc\(var\(--party-end, 0px\) \+ 8px\)\)/);
  assert.match(rule('body.touch #netchat'), /bottom: calc\(.*268px\)/);
});

test('while you build, "Talk to" stands above the line that says what is wrong', () => {
  assert.match(page, /@media \(min-height: 481px\) \{[^\n]*\n  body\.touch\.building :is\(#npc-prompt, #interaction-prompt\) \{ bottom: calc\([^}]*268px\); \}/);
  assert.match(rule('body.touch #build-bar'), /max-width: 860px/);
  assert.ok(page.indexOf('body.touch #build-bar { max-width: 860px') > page.indexOf('max-width: 640px; padding: 6px 8px;'), 'after the rule it replaces');
});

test('the clothes window stands beside the backpack, and its colours fit a finger', () => {
  assert.match(page, /@media \(min-width: 861px\) \{ #outfit-win \{ right: 470px; \} \}/);
  assert.match(page, /body\.touch #outfit-win \.inv-outfit \.swatch \{ width: 36px; height: 36px; \}/);
  assert.ok(page.lastIndexOf('#outfit-win { right: 470px') > page.indexOf('#outfit-win { position: fixed;'));
});

test('who killed you stands below "You died", as big as it is written', () => {
  const size = page.match(/#you-died-text\{[^}]*font:700 clamp\((\d+px),(\w+),(\w+)\)/).slice(1).join(', '), top = page.match(/#you-died-text\{[^}]*padding-top:(\w+)/)[1];
  assert.ok(rule('#toast').includes(`top: calc(${top} + clamp(${size}) + 24px)`));
});
