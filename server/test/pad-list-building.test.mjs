// M37: building with a controller in a low window, the list of its buttons lay over your own figure and what you were placing.
// It stands at the right now, on top of the list of pieces, or at the left when there is no room. How it looks: handoff/M37.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), from = page.indexOf('let buildPlaced = false;\nfunction placeBuildPanel() {');
const code = page.slice(from, page.indexOf('\n}\n', from) + 3);

/** the page's own function with pretend boxes. Returns what the list of buttons looks like after it, [its classes, its top, its bottom] */
function place({ w = 1100, h = 620, pad = true, quest = 156, mp = 238, tall = 190, pieces = 249, touch = false }) {
  const cls = new Set(), list = { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), remove: (...c) => c.forEach((x) => cls.delete(x)) };
  const box = (top, bottom) => ({ hidden: false, getBoundingClientRect: () => ({ top, bottom }) });
  const hints = { hidden: false, style: { bottom: '' }, classList: list, offsetHeight: tall }, els = { hints, vitals: box(h - 57, h - 12), 'quest-hud': box(64, quest), mp: box(112, mp) };
  const bar = { style: { bottom: '' }, querySelector: () => ({ hidden: false }), getBoundingClientRect: () => ({ top: h - (parseInt(bar.style.bottom) || 0) - pieces }) };
  const build = { el: bar, active: true };
  const run = new Function('build', 'document', 'TOUCH', 'innerHeight', 'innerWidth', 'input', code + '\nreturn placeBuildPanel;')(build, { getElementById: (id) => els[id] }, touch, h, w, { device: pad ? 'gamepad' : 'keyboard' });
  run(); run();
  const bottom = h - parseInt(hints.style.bottom), at = { side: [...cls].join(' '), top: bottom - tall, bottom, raw: hints.style.bottom };
  build.active = false; run(); return { ...at, after: [...cls].join(' ') + hints.style.bottom };
}

test('in a low window the buttons stand on top of the list of pieces, clear of what to do next', () => {
  const a = place({ h: 720 }); assert.equal(a.side, 'side'); assert.equal(a.bottom, 720 - 14 - 249 - 8); assert.ok(a.top >= 156 + 8);
});

test('without room there they stand at the left, below the spells and inside the window', () => {
  for (const [h, mp, quest] of [[620, 238, 156], [620, 290, 324], [560, 238, 156], [500, 300, 156]]) {
    const a = place({ h, mp, quest }); assert.equal(a.side, 'side left'); assert.ok(a.bottom <= h - 14, `${h}: ${a.bottom}`);
    if (mp + 8 + 190 <= h - 14) assert.equal(a.top, mp + 8);
  }
});

test('a high or narrow window, a keyboard and the end of building are as before', () => {
  for (const o of [{ w: 1600, h: 900 }, { w: 800, h: 620 }]) { const a = place(o); assert.equal(a.side, ''); assert.ok(a.bottom > 0); }
  const k = place({ pad: false }); assert.equal(k.side, ''); assert.match(k.raw, /^calc\(\d+px \+ 38px\)$/);
  assert.equal(place({}).after, '');
});
