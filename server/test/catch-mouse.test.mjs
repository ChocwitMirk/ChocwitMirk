// L170: Firefox and Safari's engine refuse the raw mouse and give the plain one, and Firefox never gives the mouse to a key.
// One click on the view has to catch it all the same (the page's Input class)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const from = page.indexOf('class Input {\n'), to = page.indexOf('  _edgeFromCode(code) {', from);
assert.ok(from > 0 && to > from, 'the Input class is still there');
const settle = async () => { for (let i = 0; i < 40; i++) await null; };

/** a page in a browser: `raw` it knows the raw mouse, `keys` it gives the mouse to a key too, `never` it always refuses, `silent` it answers with events only */
function browser({ raw = false, keys = false, never = false, silent = false } = {}) {
  const spot = () => { const on = {}; return { addEventListener: (k, f) => (on[k] = on[k] || []).push(f), fire: (k, e = {}) => { for (const f of on[k] || []) f({ preventDefault() {}, ...e }); } }; };
  const document = Object.assign(spot(), { pointerLockElement: null }), window = spot(), canvas = spot();
  const B = { clicking: false, asked: 0, told: 0, now: 10000 };
  canvas.requestPointerLock = (o) => {
    B.asked++;
    const ok = !never && (B.clicking || keys) && (raw || !o);
    const answer = () => { if (ok) document.pointerLockElement = canvas; document.fire(ok ? 'pointerlockchange' : 'pointerlockerror'); };
    if (silent) { answer(); return undefined; }
    return Promise.resolve().then(() => { Promise.resolve().then(() => {}).then(() => {}).then(answer); if (!ok) throw new Error('refused'); });
  };
  const Input = new Function('document', 'window', 'performance', 'EDGE_ACTIONS', page.slice(from, to) + '  _edgeFromCode() {}\n}\nreturn Input;')(document, window, { now: () => B.now }, []);
  const input = new Input(canvas, { data: { bindings: {} } });
  input.onLockFailed = () => { B.told++; };
  const click = async () => { B.clicking = true; canvas.fire('mousedown', { button: 0, buttons: 1 }); const hit = input.keys.has('Mouse0'); await settle(); B.clicking = false; window.fire('mouseup', { button: 0, buttons: 0 }); return hit; };
  const key = (k, code) => window.fire(k, { code, target: null });
  return { B, input, click, key };
}

for (const [name, how] of Object.entries({ Chrome: { raw: true, keys: true }, Firefox: {}, 'Safari\'s engine': { keys: true }, 'an old browser': { raw: true, silent: true } })) {
  test(`${name}: one click catches the mouse, without the hint for a refused one`, async () => {
    const { B, input, click } = browser(how);
    assert.equal(await click(), false, 'the click that catches the mouse hits nobody');
    assert.equal(input.locked, true);
    assert.equal(B.told, 0);
  });

  test(`${name}: a menu closed with a key asks too, and when that is refused the next click still catches the mouse`, async () => {
    const { B, input, click } = browser(how);
    input.requestLock(); await settle();
    if (!input.locked) await click();
    assert.equal(input.locked, true);
    assert.equal(B.told, 0);
  });
}

test('F208: what Escape closes asks for the mouse once the key is up, or the browser takes it back and the settings open again', async () => {
  const { B, input, click, key } = browser({ raw: true, keys: true });
  key('keydown', 'Escape'); input.requestLock(); await settle();
  assert.equal(B.asked, 0, 'not while Escape is down');
  key('keyup', 'Escape'); await settle();
  assert.equal(input.locked, true);
  assert.equal(B.asked, 1);
  // something else opened meanwhile: the mouse belongs to that
  const b = browser({ raw: true, keys: true }); b.input.mouseBusy = () => true;
  b.key('keydown', 'Escape'); b.input.requestLock(); b.key('keyup', 'Escape'); await settle();
  assert.equal(b.B.asked, 0);
  // any other key asks at once, and a click always does, also when the browser kept the key's end to itself
  const c = browser({ raw: true, keys: true });
  c.key('keydown', 'Escape'); c.key('keydown', 'KeyE'); c.input.requestLock(); await settle();
  assert.equal(c.input.locked, true);
  const d = browser({ raw: true }); d.key('keydown', 'Escape'); await d.click();
  assert.equal(d.input.locked, true);
});

for (const silent of [false, true]) test(`where the mouse can't be caught at all, the buttons play after the first click${silent ? ' (old browser)' : ''}`, async () => {
  const { B, input, click } = browser({ never: true, silent });
  assert.equal(await click(), false);
  assert.ok(B.told > 0, 'the hint how to turn the camera');
  const asked = B.asked;
  assert.equal(await click(), true, 'a click hits now');
  assert.equal(B.asked, asked, 'and doesn\'t ask again at once');
  B.now += 2000;
  assert.equal(await click(), true);
  assert.ok(B.asked > asked, 'a little later it asks again');
  assert.equal(input.locked, false);
});

test('the chat and a late answer of the browser leave the mouse to a note, a question and the backpack', () => {
  const cut = (a, b) => { const i = page.indexOf(a), j = page.indexOf(b, i); assert.ok(i > 0 && j > i, a); return page.slice(i, j); };
  const did = [], W = { menu: { open: false, show() { did.push('menu'); } }, invUI: { open: false }, craftUI: { open: false }, npcs: { talking: null }, askEl: null, reportEl: { hidden: true },
    TOUCH: false, hud: { started: true, setLocked() {} }, input: { requestLock() { did.push('ask'); }, releaseLock() { did.push('give'); } }, document: { pointerLockElement: {}, addEventListener(k, f) { W.caught = f; } } };
  const busy = cut('const mouseBusy = ', '\n'), relock = cut('  relock: () => {', '\n'), change = cut('document.addEventListener(\'pointerlockchange\', () => { if (document.pointerLockElement && ', '\n');
  new Function('W', `with (W) { ${busy}\n W.chatClosed = ({\n${relock}\n }).relock;\n ${change}\n }`)(W);
  const run = (f) => { did.length = 0; f(); return did.join(); };
  assert.equal(run(W.chatClosed), 'ask', 'nothing open: back to the game');
  assert.equal(run(() => W.caught()), '');
  for (const [open, shut, late] of [[() => { W.reportEl.hidden = false; }, () => { W.reportEl.hidden = true; }, 'give'], [() => { W.askEl = {}; }, () => { W.askEl = null; }, 'give'],
    [() => { W.invUI.open = true; }, () => { W.invUI.open = false; }, ''], [() => { W.craftUI.open = true; }, () => { W.craftUI.open = false; }, ''], [() => { W.npcs.talking = {}; }, () => { W.npcs.talking = null; }, '']]) {
    open();
    assert.equal(run(W.chatClosed), '', 'the mouse stays free');
    assert.equal(run(() => W.caught()), late);   // (a click beside the backpack may still catch it, to look around)
    shut();
  }
});

// ---- L240: played side by side in Chrome, Firefox and Safari's engine
const line = (start) => { const i = page.indexOf(start); assert.ok(i > 0, start); return page.slice(i, page.indexOf('\n', i)); };

test('L240: a note or a question closed over a talk leaves the mouse to the talk', () => {
  const run = (talking) => { let asked = 0; const reportEl = { hidden: false }, input = { requestLock: () => asked++ }, npcs = { talking };
    new Function('reportEl', 'reportQueue', 'showReport', 'TOUCH', 'hud', 'input', 'menu', 'invUI', 'craftUI', 'npcs', 'askEl', line('function closeReport() {') + '\n' + line('const mouseBusy = ') + '\ncloseReport();')(reportEl, [], null, false, { started: true }, input, {}, {}, {}, npcs, null);
    assert.equal(reportEl.hidden, true); return asked; };
  assert.equal(run(null), 1, 'nothing open: the game takes the mouse');
  assert.equal(run({}), 0, 'or its buttons could not be clicked');
  assert.match(line('  el.close = (quiet) => {'), /hud\.started && !mouseBusy\(\)\) input\.requestLock\(\)/);
});

test('L240: Escape closes the settings after a click beside their buttons too', () => {
  const all = [...page.matchAll(/^ {4}doc\.addEventListener\('keydown', \(e\) => \{ if \(e\.code === 'Escape' && .*$/gm)].map((m) => m[0]);
  const press = (open, inside) => { const on = [], shown = []; let stopped = false;
    const menu = { open, root: { contains: () => inside }, d: { getElementById: () => ({ hidden: true }) }, show(v) { this.open = v; shown.push(v); } };
    new Function('doc', 'ctx', all.join('\n')).call(menu, { addEventListener: (k, f) => on.push(f) }, { input: {}, state: {} });
    for (const f of on) if (!stopped) f({ code: 'Escape', target: {}, preventDefault() {}, stopImmediatePropagation() { stopped = true; } });
    return shown; };
  assert.deepEqual(press(true, false), [false], 'closed, and not opened again by the same press');
  assert.deepEqual(press(true, true), [], 'a key pressed inside the menu is the menu\'s own');
  assert.deepEqual(press(false, false), [true]);
});

test("L240: Safari's engine gives the page the Escape that lets go of the mouse: building goes on under the settings, as in Chrome", () => {
  const code = /if \(e\.code === 'Escape'\) \{ (if \(!document\.pointerLockElement\) this\.setActive\(false\);) used = false; \}/.exec(page); assert.ok(code);
  const ended = (locked) => { let n = 0; new Function('document', code[1]).call({ setActive: () => n++ }, { pointerLockElement: locked }); return n; };
  assert.equal(ended({}), 0); assert.equal(ended(null), 1);
});

test("L240: the choice lists bring their own box and arrow, Safari's engine drew a dark one under dark words", () => {
  for (const re of [/#menu \.row select \{[^\n]*\bappearance: none; background: #f7ecd2 url\(/, /#home \.ol select\{[^\n]*;appearance:none;[^\n]*background:#14161c url\(/, /#pname::placeholder \{ color: #8a6a48; opacity: 1; \}/]) assert.match(page, re);
});
