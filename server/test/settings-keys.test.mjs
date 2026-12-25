// L47: choosing keys, putting the settings back, and the names of keys in texts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, listModules, loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), page = fs.readFileSync(GAME_PAGE, 'utf8');
const { DEFAULT_BINDINGS, ACTION_LABELS, FIXED_KEYS, rebind } = modules['app/input/input.js'], { Settings, DEFAULTS } = modules['app/settings.js'], { keyName, keyOf } = modules['app/ui/hud.js'];
const copy = (x) => JSON.parse(JSON.stringify(x));

test('a key taken by something else leaves the building keys alone, and the other way round', () => {
  const b = copy(DEFAULT_BINDINGS);
  assert.deepEqual(rebind(b, 'block', 0, 'KeyQ'), { action: 'block', code: 'KeyQ', lost: ['dodge'] });
  assert.deepEqual(b.buildRotL, ['KeyQ']); assert.deepEqual(b.dodge, ['Mouse3']);
  assert.deepEqual(rebind(b, 'buildDemolish', 0, 'KeyE').lost, ['buildRotR'], 'only the other building key');
  assert.deepEqual(b.talk, ['KeyE', 'KeyT']);
  assert.deepEqual(rebind(b, 'build', 0, 'Tab').lost.sort(), ['buildTier', 'wheel'], 'the key of build mode itself works in both');
});

test('the same key twice for one action counts once, and a free key takes nothing', () => {
  const b = copy(DEFAULT_BINDINGS);
  assert.deepEqual(rebind(b, 'dodge', 1, 'KeyQ').lost, []); assert.deepEqual(b.dodge, ['KeyQ']);
  assert.deepEqual(rebind(b, 'jump', 1, 'Numpad0').lost, []); assert.deepEqual(b.jump, ['Space', 'Numpad0']);
});

test('while the menu waits, the mouse counts too, and the press does nothing else', () => {
  const on = {}, el = (k) => ({ addEventListener: (ev, fn, opt) => { if (opt === true) (on[k + ev] ||= []).push(fn); } });
  // (the module once more, with a page to listen to)
  const { Input } = new Function('__M', 'window', 'document', listModules(GAME_PAGE).find((m) => m.name === 'app/input/input.js').code)(modules, el('w:'), el('d:'));
  const i = new Input(el('t:'), { data: { bindings: copy(DEFAULT_BINDINGS) }, save() {} }), stopped = [];
  const send = (ev, x) => { for (const fn of on['w:' + ev]) fn({ preventDefault() {}, stopImmediatePropagation: () => stopped.push(ev), ...x }); };
  send('mousedown', { button: 1 }); assert.deepEqual(stopped, [], 'nobody is waiting');
  i.startRebind('jump', 1); send('mousedown', { button: 1 });
  assert.deepEqual([i.bindings.jump, i.rebound.lost, stopped, i.rebinding], [['Space', 'Mouse1'], ['heavy'], ['mousedown'], null]);
  i.startRebind('jump', 1); send('mousedown', { button: 0 }); assert.ok(i.rebinding, 'the left button waits for the click, to see where it lands');
  send('click', { detail: 1, target: { closest: () => null } }); assert.equal(i.rebinding, null); assert.deepEqual(i.bindings.jump, ['Space', 'Mouse1'], 'a click elsewhere only stops the waiting');
  i.startRebind('jump', 1); send('click', { detail: 1, target: { closest: () => ({}) } }); assert.deepEqual(i.bindings.jump, ['Space', 'Mouse0']);
  i.startRebind('jump', 1); send('keydown', { code: 'Enter', repeat: true }); assert.ok(i.rebinding, 'the Enter that chose the slot, still held'); send('keydown', { code: 'Escape' }); assert.deepEqual(i.bindings.jump, ['Space', 'Mouse0']);
});

test('Ping stays off a button you took it from, also after a reload', () => {
  const s = new Settings(); rebind(s.data.bindings, 'dodge', 1, 'KeyB'); rebind(s.data.bindings, 'ping', 1, 'KeyU'); s.save();
  assert.deepEqual(new Settings().data.bindings.ping, ['KeyP', 'KeyU']);
  assert.ok(!page.includes("b.ping = b.ping.concat('Mouse3')"), 'the line that put it back at every start');
});

test('Reset puts every setting back in the object everyone holds, and keeps your keys and your looks', () => {
  const s = new Settings(), S = s.data; s.save = () => {};
  Object.assign(S, { mouseSens: 3, musicVolume: 1, padLayout: 'classic', lootMode: 'list', lootList: [1, 2], look: { skin: '#112233' }, wardrobe: { owned: { shirt: true } } }); S.bindings.jump = ['KeyJ'];
  s.reset();
  assert.equal(s.data, S); assert.equal(S.mouseSens, DEFAULTS.mouseSens); assert.equal(S.musicVolume, undefined, 'back to what the game starts with'); assert.equal(S.padLayout, 'standard');
  assert.deepEqual([S.lootMode, S.lootList], ['all', []]); assert.deepEqual([S.bindings.jump, S.look.skin, S.wardrobe.owned.shirt], [['KeyJ'], '#112233', true]);
  S.lootList.push(5); assert.deepEqual(DEFAULTS.lootList, []);
  assert.match(page, /'s-reset', '[^']*loot list'/);
});

test('every key has a short name, and the fixed ones are in the list', () => {
  for (const c of ['Minus', 'Equal', 'Backslash', 'Numpad8', 'NumpadSubtract', 'Quote', 'Comma', 'Slash', 'Semicolon', 'BracketLeft', 'ControlRight', 'PageUp', 'Backspace']) assert.ok(keyName(c).length <= 6, `${c}: ${keyName(c)}`);
  assert.equal(keyOf({ jump: ['Numpad8'] }, 'jump'), 'Num 8'); assert.equal(keyOf({ jump: [] }, 'jump'), '—');
  for (const c of ['KeyM', 'Enter', 'KeyL', 'KeyR', 'BracketLeft', 'BracketRight']) assert.ok(FIXED_KEYS.some(([k]) => k === c), c);
  for (const a of Object.keys(DEFAULT_BINDINGS)) assert.ok(ACTION_LABELS[a], a);
});

test('the building guide names the keys you chose', () => {
  const html = modules['app/game/build.js'].buildGuide((a) => `[${a}]`);
  for (const a of ['build', 'buildRotL', 'buildRotR', 'buildTier', 'buildDemolish', 'talk', 'attack']) assert.ok(html.includes(`[${a}]`), a);
  assert.deepEqual([...new Set([...html.matchAll(/<kbd>(.*?)<\/kbd>/g)].map((m) => m[1]))].sort(), ['-', '0', '1', '=', 'L', 'R', 'Y'], 'only fixed keys (and the Y of the controller) are written out');
});

test('players can read how building works, and it says what is true (H7)', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), help = page.slice(page.indexOf("if (this.tab === 'help') {"), page.indexOf("if (this.tab === 'pad') {"));
  assert.ok(help.includes('buildGuide('), 'on the Controls page, not only in the developer window');
  const html = modules['app/game/build.js'].buildGuide((a) => a);
  assert.match(html, /On Settler's Isle nothing wears down/);
  assert.ok(!/green flags|mainland town/.test(html), 'no ship goes to the old mainland');
});
