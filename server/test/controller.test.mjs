// L41: playing with a controller: moving over buttons and boxes, the letter board, and buttons that do two things.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), page = fs.readFileSync(GAME_PAGE, 'utf8');
const { nextBox, PadPresses, boardStep, boardKey, padKeys, stickScroll } = modules['app/ui/pad-ui.js'], { Input, PAD } = modules['app/input/input.js'];

const pad = (names = [], axes = [0, 0, 0, 0]) => ({ connected: true, mapping: 'standard', id: 'pretend', axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: names.some((n) => PAD[n] === i), value: 0 })) });

test('the ring goes from box to box as they lie on the screen', () => {
  //  name / password / three buttons in a row, as in the login
  const B = [{ x: 0, y: 0, w: 300, h: 30 }, { x: 0, y: 50, w: 300, h: 30 }, { x: 0, y: 100, w: 90, h: 30 }, { x: 100, y: 100, w: 90, h: 30 }, { x: 200, y: 100, w: 90, h: 30 }];
  assert.equal(nextBox(B, 0, 0, 1), 1); assert.equal(nextBox(B, 1, 0, 1), 3, 'the button right below'); assert.equal(nextBox(B, 3, 1, 0), 4);
  assert.equal(nextBox(B, 2, -1, 0), 2, 'nothing to the left: it stays'); assert.equal(nextBox(B, 4, 0, -1), 1); assert.equal(nextBox(B, 0, 1, 0), 0);
  for (let i = 0; i < 5; i++) {   // every box can be reached from every other
    const seen = new Set([i]); for (const k of seen) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) seen.add(nextBox(B, k, x, y));
    assert.equal(seen.size, 5, 'from ' + i);
  }
});

test('a press counts once, a held direction repeats, and what was held before the menu came up does not count', () => {
  const p = new PadPresses();
  assert.equal(p.read(pad(['A']), 0).a, false, 'the A that opened the menu');
  p.read(pad(), 10); assert.equal(p.read(pad(['A']), 20).a, true); assert.equal(p.read(pad(['A']), 30).a, false);
  const steps = (ms, x) => { let n = 0; for (let t = 1000; t < 1000 + ms; t += 16) if (p.read(x, t).step) n++; return n; };
  assert.equal(steps(300, pad(['DOWN'])), 1); p.read(pad(), 1500); assert.equal(steps(300, pad([], [0, 1, 0, 0])), 1, 'the stick as well');
  p.read(pad(), 1500); assert.ok(steps(1000, pad(['DOWN'])) >= 5);
});

test('the letter board has every sign a password can hold, and a way to each', () => {
  const all = new Set(); let at = [0, 0]; const seen = new Map([['0,0', at]]);
  for (const a of seen.values()) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const b = boardStep(a, x, y); if (!seen.has(b.join())) seen.set(b.join(), b); }
  for (const a of seen.values()) for (const [signs, shift] of [[0, 0], [0, 1], [1, 0]]) all.add(boardKey(a, signs, shift));
  for (let c = 33; c < 127; c++) assert.ok(all.has(String.fromCharCode(c)), String.fromCharCode(c));
  for (const k of ['space', 'delete', 'done', 'shift', 'signs']) assert.ok(all.has(k), k);
});

test('Menu: a tap opens the settings, held it opens the Quest Log; View still does the backpack and building', () => {
  const real = performance.now, had = globalThis.navigator; let t = 5000, now = pad();
  const i = Object.create(Input.prototype);
  Object.assign(i, { settings: { data: { mouseSens: 1, bindings: {}, padDeadInner: 0.15, padDeadOuter: 0.95, padLookCurve: 1.5, padLookSens: 180, padTurnBoost: 0 } }, keys: new Set(), latched: {}, prevPad: [], holdBtn: {}, mouseDX: 0, mouseDY: 0, wheel: 0, lookHold: 0, padAvailable: true });
  i.readPad = () => now; performance.now = () => t;
  const hold = (b, ms) => { i.latched = {}; for (const [x, n] of [[pad([b]), ms / 16], [pad(), 2]]) for (let k = 0; k < n; k++) { now = x; t += 16; i.poll(0.016); } return Object.keys(i.latched).filter((k) => i.latched[k] && !k.startsWith('pad')); };
  try {
    i.poll(0.016);
    assert.deepEqual(hold('MENU', 100), ['menu']); assert.deepEqual(hold('MENU', 700), ['questLog']);
    assert.deepEqual(hold('VIEW', 100), ['inventory']); assert.deepEqual(hold('VIEW', 700), ['buildToggle']);
    // the settings close on a press of Menu: letting go doesn't open them again
    i.latched = {}; now = pad(['MENU']); t += 16; i.poll(0.016); i.padUsed(now.buttons.map((b) => b.pressed)); now = pad(); t += 16; i.poll(0.016);
    assert.equal(!!i.latched.menu, false);
  } finally { performance.now = real; void had; }
});

test('the page: menus read the controller through these, and texts name its buttons', () => {
  assert.doesNotMatch(page, /const now = p\.buttons[^\n]*!prev\[i\];\s*\n\s*prev = now;/, 'the home screen compared every press with itself');
  assert.match(page, /device === 'gamepad' \? ' \[hold ☰\]' : ' \[M\]'/);
  assert.match(page, /'Hold the D-pad, then Y to chat'/);
});

test('the Classic layout: every text names what its buttons do, and the wheel has its eight slots', () => {
  const { glyphFor, defaultRows } = modules['app/ui/hud.js'], { setPadLayout, DEFAULT_BINDINGS } = modules['app/input/input.js'], g = (a, d = 'gamepad') => glyphFor(a, d, DEFAULT_BINDINGS);
  try {
    assert.match(g('heal'), />X</); assert.match(g('hotkeys'), /D-pad/); assert.equal(g('zoom'), '');
    setPadLayout('classic');
    assert.match(g('heal'), />LB<.*tap/); assert.equal(g('hotkeys'), '', 'no hotkeys on the D-pad'); assert.match(g('zoom'), /↑.*↓/); assert.match(g('rune'), /→/); assert.match(g('wheel'), />LB<.*hold/);
    assert.ok(defaultRows('third', 'gamepad').every(([, text]) => text));
  } finally { setPadLayout('standard'); }
  assert.equal(glyphFor('hotkeys', 'keyboard', { ...DEFAULT_BINDINGS, hot1: ['KeyZ'] }).match(/<kbd>(.*?)<\/kbd>/)[1], 'Z');
  assert.match(page, /const \{ [^}]*lendSlots[^}]* \} = __M\["app\/data\/hotkeys\.js"\]/, 'the wheel asks for it at every opening');
});

test('H2: a mouse message without movement leaves the hints on the controller', () => {
  const heard = {}, i = Object.assign(Object.create(Input.prototype), { locked: true, device: 'gamepad', mouseDX: 0, mouseDY: 0, _on: (el, ev, fn) => { heard[ev] = fn; } });
  i._bind();
  const move = (x, y) => heard.mousemove({ movementX: x, movementY: y, buttons: 0 });
  move(0, 0); assert.equal(i.device, 'gamepad', 'the browser sends these when the page changes');
  move(3, 0); assert.equal(i.device, 'keyboard', 'the mouse really moved'); assert.equal(i.mouseDX, 3);
});

test('H2: on the pet wheel only one line of help is drawn', () => {
  assert.match(page, /if \(wheel\.isOpen && wheel\.pet && input\.device === 'gamepad'\) return \{\};/);
  assert.match(page, /body:has\(#swheel:not\(\[hidden\]\)\) #fishui \.fhint\{visibility:hidden\}/);
});

test('F141: with the letter board up the right stick scrolls the chat, and types nothing', () => {
  assert.equal(stickScroll(0.1, 0.016), 0, 'a stick at rest'); assert.ok(stickScroll(-1, 0.1) < -80, 'up'); assert.ok(stickScroll(0.4, 0.1) < stickScroll(1, 0.1) / 4, 'a slight push is slow');
  const p = new PadPresses(), did = [], board = Object.assign(Object.create(padKeys), { scroll: (px) => did.push(px), press: (k) => did.push('typed ' + k), draw: () => did.push('moved') });
  p.read(pad(), 0); board.pads(p.read(pad([], [0, 0, 0, -1]), 16), 0.016); board.pads(p.read(pad(), 32), 0.016);
  assert.equal(did.length, 1); assert.ok(did[0] < 0);
  Object.assign(board, { scroll: null }).pads(p.read(pad([], [0, 0, 0, 1]), 48), 0.016); assert.equal(did.length, 1, 'a box with nothing to scroll');
  const { Net } = modules['app/net/p2p.js'], net = Object.assign(Object.create(Net.prototype), { chatBox: { scrollTop: 100 } });
  for (let i = 0; i < 10; i++) net._scrollChat(-0.25);
  assert.equal(net.chatBox.scrollTop, 98, 'less than a pixel in each picture still adds up');
});

test('L232: a tap on View stays a tap when one picture takes half a second', () => {
  let now = pad(); const i = Object.create(Input.prototype), done = [];
  Object.assign(i, { settings: { data: { mouseSens: 1, bindings: {}, padDeadInner: 0.15, padDeadOuter: 0.95, padLookCurve: 1.5, padLookSens: 180, padTurnBoost: 0 } }, keys: new Set(), latched: {}, prevPad: [], holdBtn: {}, mouseDX: 0, mouseDY: 0, wheel: 0, lookHold: 0, padAvailable: true });
  i.readPad = () => now;
  const step = (x, secs) => { now = x; i.poll(secs); for (const k of ['inventory', 'buildToggle']) if (i.takeUiEdge(k)) done.push(k); };
  step(pad(), 0.016); step(pad(['VIEW']), 0.016); step(pad(['VIEW']), 0.6); step(pad(), 0.016);
  assert.deepEqual(done, ['inventory']);
  done.length = 0; step(pad(['VIEW']), 0.1); for (let k = 0; k < 5; k++) step(pad(['VIEW']), 0.1); step(pad(), 0.1);
  assert.deepEqual(done, ['buildToggle'], 'held on a slow computer');
});

test('L232: on the Map tab the right stick looks around, elsewhere it scrolls', () => {
  const { InventoryUI } = modules['app/ui/inventory-ui.js'], btn = { dataset: { a: 'tab:map' }, parentElement: null, getBoundingClientRect: () => ({ left: 0, right: 10, top: 0, bottom: 10 }) }; let drawn = 0;
  const ui = Object.assign(Object.create(InventoryUI.prototype), { open: true, padMode: true, ask: null, pi: 0, tab: 'map', automap: { zoom: 2 }, el: { scrollTop: 0 }, _btns: () => [btn], highlight: () => {}, drawMaps: () => drawn++ });
  ui.pad({ scroll: 30, look: [10, -6] }); ui.pad({ scroll: 0, look: [10, 0] });
  assert.deepEqual(ui.mapPan, { dx: 10, dz: -3 }); assert.equal(drawn, 2); assert.equal(ui.el.scrollTop, 0);
  ui.pad({ scroll: 0, look: [0, 0] }); assert.equal(drawn, 2, 'a stick at rest draws nothing');
  ui.tab = 'skills'; ui.pad({ scroll: 30, look: [10, -6] }); assert.equal(ui.el.scrollTop, 30); assert.equal(ui.mapPan.dx, 10);
});

test('L232: in a talk the right stick scrolls a long answer, and X writes: any amount for the bank', () => {
  const { Npcs } = modules['app/game/npc.js'], log = { scrollTop: 50 }, box = {}, said = [];
  const t = Object.assign(Object.create(Npcs.prototype), { talking: { def: {} }, sel: 0, choices: () => ['balance', 'bye'], render() {}, playerSay: (x) => said.push(x), padWrite: (b) => said.push(b === box && 'board'), el: { querySelector: (q) => (q === '.npc-log' ? log : box) } });
  t.pad({ scroll: -20 }); assert.equal(log.scrollTop, 30); assert.deepEqual(said, []);
  t.pad({ alt: true }); t.pad({ accept: true }); assert.deepEqual(said, ['board', 'balance']);
});

test('L232: the clothes window starts on something you can see: the outfit, or the hair of somebody without a class', () => {
  const W = {}, start = new Function('W', `${page.match(/const padCur = \(E\) => .*/)[0]}\nreturn padCur;`)(W), e = (k, off) => ({ k, off });
  assert.equal(start([e('cancel#1'), e('step:-1#1', true), e('step:1#1', true), e('hair:-1#1'), e('hair:1#1'), e('of:skin:#f6dcc4#1')]).k, 'hair:1#1');
  assert.equal(start([e('cancel#1'), e('step:-1#1'), e('step:1#1'), e('hair:1#1')]).k, 'step:1#1');
});
