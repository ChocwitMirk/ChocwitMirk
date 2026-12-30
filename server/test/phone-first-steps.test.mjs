// L224: a friend's first steps on a phone. What was cut off or too small there; how it looks was tried in the real page (handoff/L224.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8');
const from = page.indexOf('  toNewWords() {'), Talk = vm.runInNewContext(`(class { ${page.slice(from, page.indexOf('\n  }\n', from) + 4)} })`);

/** a talk window with lines this high, in a box this high, as the browser would scroll it */
function talk(lines, box, touch, onPad) {
  const set = new Set(), log = { clientHeight: box, scrollHeight: lines.reduce((s, l) => s + l[1], 18), top: 0,
    get scrollTop() { return this.top; }, set scrollTop(v) { this.top = Math.max(0, Math.min(v, this.scrollHeight - box)); },
    getBoundingClientRect: () => ({ top: 100 }), classList: { toggle: (c, on) => (on ? set.add(c) : set.delete(c)) } };
  let y = 9; log.children = lines.map(([who, high]) => { const at = y; y += high; return { classList: { contains: (c) => c === who }, getBoundingClientRect: () => ({ top: 100 + at - log.top }) }; });
  const t = new Talk(); t.onPad = onPad; t.el = { querySelector: () => log, ownerDocument: { body: { classList: { contains: () => touch } } } };
  t.toNewWords(); return { log, more: () => set.has('more') };
}

test('a long answer on a phone starts at its first word, and shows that it goes on', () => {
  const { log, more } = talk([['them', 60], ['me', 20], ['them', 250]], 150, true);
  assert.equal(log.top, 80); assert.equal(more(), true);
  log.scrollTop = 999; log.onscroll(); assert.equal(more(), false, 'read to the end');
  assert.equal(talk([['them', 100], ['them', 200]], 150, true).log.top, 0, 'nobody asked anything yet');
});

test('a short answer stands at the end as before, and so does every answer beside a keyboard', () => {
  const short = talk([['them', 200], ['me', 20], ['them', 40]], 150, true);
  assert.equal(short.log.top, 128); assert.equal(short.more(), false);
  assert.equal(talk([['me', 20], ['them', 250]], 150, false).log.top, 138); assert.equal(talk([['me', 20], ['them', 250]], 150, false, () => false).log.top, 138);
  assert.equal(talk([['me', 20], ['them', 250]], 150, false, () => true).log.top, 20, 'L232: with a controller as on a phone');
});

test('things tell which button to hold by the name it has on the screen', () => {
  const words = page.match(/^describeHook\.words = (\(t\) => .*?);   \/\/ L224/m)[1];
  const on = (device) => vm.runInNewContext(words, { input: { device }, attackKeyName: () => 'Slash' });
  assert.equal(on('touch')('then hold Attack to cast'), 'then hold Slash to cast');
  assert.equal(on('keyboard')('hold Attack to cast'), 'hold Attack to cast');
  const { describe, findItem } = loadGameModules().modules['app/game/inventory.js'];
  assert.match(describe(findItem('fishing rod')), /hold Attack to cast/);
});

test('the corner box keeps a direction in one piece, and leaves the view while you stand before somebody', () => {
  const at = page.indexOf('  questSummary('), H = vm.runInNewContext(`(class { ${page.slice(at, page.indexOf('\n  }\n', at) + 4)} })`), h = new H();
  h.questButton = { textContent: '' }; h.d = { body: { classList: { contains: () => true } } };
  h.questSummary('Home Island', 'No PvP', 'Next: 5 m to the south-east, a two-headed thing', 'touch');
  assert.equal(h.questButton.textContent, 'Home Island · No PvP\nNext: 5 m to the south\u2011east, a two-headed thing\nQuest log');
  assert.match(page, /body\.touch:has\(#npc-prompt:not\(\[hidden\]\)\) #quest-hud \{ visibility: hidden; \}/);
});

test('the tabs of the backpack and the stars are big enough for a finger', () => {
  assert.match(page, /body\.touch #inv \.inv-tabs button \{ min-height: 40px; \}/);
  assert.match(page, /body\.touch #inv \.tree-star::after \{[^}]*inset: -6px;/);
});
