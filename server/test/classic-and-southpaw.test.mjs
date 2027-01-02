// M43: two friends online, one with only a controller: once in the Classic layout, once as southpaw. How it was played: handoff/M43.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), page = fs.readFileSync(GAME_PAGE, 'utf8');
const { Input, PAD, setSticks, sticks, DEFAULT_BINDINGS } = modules['app/input/input.js'], { PadPresses } = modules['app/ui/pad-ui.js'];

test('southpaw: the sticks change places for menus too, and every text names the right one', () => {
  const real = { connected: true, mapping: 'standard', id: 'pretend', axes: [0.1, 0.2, 0.3, 0.4], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
  const read = new Function('navigator', `return function ${page.match(/readPad\(asIs = false\) \{[\s\S]*?\n {2}\}\n/)[0]}`)({ getGamepads: () => [{ ...real, mapping: '', axes: [9, 9, 9, 9] }, real] });
  const i = { padAvailable: true, settings: { data: { southpaw: false } } };
  assert.deepEqual(read.call(i).axes, [0.1, 0.2, 0.3, 0.4], 'the standard one before an odd one'); i.settings.data.southpaw = true;
  assert.deepEqual(read.call(i).axes, [0.3, 0.4, 0.1, 0.2]); assert.equal(read.call(i, true), real, 'the picture in the settings shows them as they are');
  // walking, and stepping through a menu, with the same stick
  const now = { ...real, axes: [0, 0, 0, 1] }, g = Object.create(Input.prototype); i.padAvailable = true;
  Object.assign(g, { settings: { data: { southpaw: true, mouseSens: 1, bindings: {}, padDeadInner: 0.15, padDeadOuter: 0.95, padLookCurve: 1.5, padLookSens: 180, padTurnBoost: 0 } }, keys: new Set(), latched: {}, prevPad: [], holdBtn: {}, mouseDX: 0, mouseDY: 0, wheel: 0, lookHold: 0, padAvailable: true });
  g.readPad = () => ({ ...now, axes: [0, 1, 0, 0] });   // what readPad makes of it
  const f = g.poll(0.016); assert.equal(f.moveY, -1); assert.equal(f.rStickY, -0, 'and not swapped a second time');
  const p = new PadPresses(); p.read(real, 0); assert.equal(p.read(g.readPad(), 500).dy, 1);
  const { glyphFor } = modules['app/ui/hud.js'], names = () => ['move', 'look'].map((a) => glyphFor(a, 'gamepad', DEFAULT_BINDINGS).match(/>(\w\w)</)[1]);
  try { assert.deepEqual(names(), ['LS', 'RS']); setSticks(true); assert.deepEqual(names(), ['RS', 'LS']); assert.equal(sticks().look, 'left'); } finally { setSticks(false); }
  assert.match(page, /S\.southpaw = v; setSticks\(v\)/); assert.match(page, /setSticks\(settings\.data\.southpaw\)/);
  assert.doesNotMatch(page.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''), /['"`> ][Tt]he right stick|· right stick scrolls|D-pad or left stick/, 'no text with a fixed stick');
});

test('Down in your things goes row by row: from the shoes into the backpack, not past it', () => {
  const { InventoryUI } = modules['app/ui/inventory-ui.js'], b = (a, left, top, w = 130, h = 40) => ({ dataset: { a }, parentElement: null, getBoundingClientRect: () => ({ left, top, right: left + w, bottom: top + h }) });
  const btns = [b('slot:safe', 590, 390), b('slot:feet', 590, 440), b('bag:0', 460, 520, 70, 50), b('bag:1', 540, 520, 70, 50), b('party:ff', 452, 640, 420), b('build', 452, 690, 420)];
  const ui = Object.assign(Object.create(InventoryUI.prototype), { open: true, padMode: true, ask: null, pi: 0, tab: 'equipment', el: { scrollTop: 0 }, _btns: () => btns, highlight: () => {} }), at = (p) => { ui.pad(p); return btns[ui.pi].dataset.a; };
  assert.deepEqual([{ down: 1 }, { down: 1 }, { down: 1 }, { down: 1 }, { up: 1 }, { up: 1 }, { up: 1 }].map(at), ['slot:feet', 'bag:1', 'party:ff', 'build', 'party:ff', 'bag:1', 'slot:feet']);
  ui.pi = 2; assert.equal(at({ right: 1 }), 'bag:1');
});

test('small ones: "null" is no message, and after a password comes the next box', () => {
  const { Hud } = modules['app/ui/hud.js'], h = Object.create((Hud ?? modules['app/ui/hud.js'].HUD).prototype); h.keep = 0; h.el = null;
  h.toast(null); h.toast(undefined);   // (anything else would need the page)
  const el = (name, tabIndex = 0) => ({ name, tabIndex }), N = [el('password'), el('show', -1), el('again'), el('show', -1), el('create')];
  const next = new Function('N', 'el', `return ${page.match(/this\.mark\((N\.slice\(N\.indexOf\(el\) \+ 1\)[^;]*?\|\| el)\);/)[1]}`);
  assert.equal(next(N, N[0]).name, 'again'); assert.equal(next(N, N[2]).name, 'create'); assert.equal(next(N, N[4]).name, 'create');
  assert.ok(PAD.A === 0);
});
