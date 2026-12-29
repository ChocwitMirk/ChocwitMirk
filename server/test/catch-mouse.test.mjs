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
