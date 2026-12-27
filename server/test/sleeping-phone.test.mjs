// L92: a phone that goes to sleep, switches app or changes its network while you play online. The page asks at once whether the
// connection is still good, doesn't give up or put you back into a fight while nobody looks, and says what it missed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, listModules, loadGameModules } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), names = ['app/net/p2p.js', 'app/net/server-codec.js'];
const { modules } = loadGameModules();
/** the page's online connection, on a phone that can sleep (`phone.hidden`) */
function online(t) {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now: 1e6 });
  const phone = { hidden: false }, M = Object.fromEntries(names.map((n) => [n, modules[n]]));
  const code = listModules(GAME_PAGE).find((m) => m.name === 'app/net/server-net.js').code;
  const { ServerNet } = new Function('__M', 'window', 'document', code)(M, undefined, phone);
  const said = [], sent = [], opened = [], net = Object.create(ServerNet.prototype);
  const wire = () => ({ readyState: 1, closed: 0, send: (s) => sent.push(JSON.parse(s)), close() { this.closed++; } });
  Object.assign(net, { ws: wire(), welcomed: true, arrived: true, tries: 0, mode: 'online', heard: 0, remotes: new Map(), addr: { name: 'here' }, _forgetWild() {}, _renderUi() {}, _setStatus(s) { net.status = s; },
    _chatLine: (n, s) => said.push(s), ctx: { toast: (s) => said.push(s) }, lost: (s) => { net.over = s; net.closing = true; },
    _open: () => { opened.push(Date.now()); return Promise.reject(Object.assign(new Error('This account is already playing.'), { code: net.why ?? 'network', playing: net.playing })); } });
  const settle = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };
  /** seconds go by, one after the other. `hears`: the server answers each ping */
  const go = async (secs, hears = false) => { for (let i = 0; i < secs; i++) { t.mock.timers.tick(1000); await settle(); if (hears && sent.length) { net.heard++; if (net.probe && sent.at(-1).n === net.probe.n) net.probe = null; } } };
  return { net, phone, said, sent, opened, go, settle };
}

test('a connection that went dead without a word is noticed: said after 6 seconds, given up after 15', async (t) => {
  const { net, said, go } = online(t), { ws } = net;
  net._watch(ws);
  await go(20, true); assert.equal(net.ws, ws); assert.deepEqual(said, []);
  await go(7); assert.match(said[0], /No answer from the server/); assert.equal(net.still, true);
  await go(1, true); await go(1, true); assert.equal(net.still, false, 'it answers again'); assert.equal(net.ws, ws);
  await go(16); assert.equal(net.ws, null); assert.equal(ws.closed, 1);
});

test('waking up, the page asks at once and gives a dead connection up after 5 seconds, a good one is kept', async (t) => {
  const { net, phone, sent, go } = online(t), { ws } = net;
  net._watch(ws); phone.hidden = true; await go(120); assert.equal(net.ws, ws, 'not while it sleeps');
  phone.hidden = false; sent.length = 0; net._wake(); assert.equal(sent[0].t, 'ping');
  net._message({ t: 'pong', n: sent[0].n }); assert.equal(net.probe, null); await go(3); assert.equal(net.ws, ws);
  // what the server said before the phone slept is no answer: only the one to this question is
  net._wake(); net.heard++; await go(4); assert.equal(net.ws, ws); await go(2); assert.equal(net.ws, null);
});

test('in another tab the browser runs the clocks once a minute: each answer of the server brings on the next question (L135)', async (t) => {
  const { net, phone, sent, go } = online(t), { ws } = net, asked = [];
  net._watch(ws); clearInterval(net.pingI);      // the clocks as good as stand still
  const minutes = async (n) => { for (let i = 0; i < n * 60; i++) { await go(1); for (const m of sent.splice(0)) if (m.t === 'ping') { asked.push(Date.now()); net._message({ t: 'pong', n: m.n }); } } };
  phone.hidden = true; net._wake(); await minutes(10);
  assert.ok(asked.length > 100, String(asked.length)); assert.ok(asked.every((at, i) => !i || at - asked[i - 1] <= 10000), 'never 30 seconds without a word');
  phone.hidden = false; await go(6); asked.length = 0; sent.length = 0; await minutes(1); assert.equal(asked.length, 0, 'in front the page has its own clock');
  phone.hidden = true; net._wake(); net._closed(ws); sent.length = 0; await go(60); assert.equal(sent.length, 0, 'and nothing without a connection');
});

test('while nobody looks no attempt is made or used up, and coming back it is made at once', async (t) => {
  const { net, phone, opened, go, settle } = online(t);
  phone.hidden = true; net._closed(net.ws);
  await go(1200); assert.equal(opened.length, 0); assert.equal(net.over, undefined);
  phone.hidden = false; net._wake(); await settle(); assert.equal(opened.length, 1);
  net._wake(); await settle(); assert.equal(opened.length, 2, 'the network came back: no waiting for the next turn');
});

test('while the server still counts you as playing, the page says so and asks every 3 seconds; not for ever', async (t) => {
  const { net, said, opened, go } = online(t);
  net.why = 'in_use'; net._closed(net.ws);
  await go(31); assert.ok(opened.length >= 10, String(opened.length));
  assert.equal(said.filter((s) => /hasn't noticed yet/.test(s)).length, 2, 'once in the chat, once on the screen');
  assert.ok(!said.some((s) => /Still no answer/.test(s)));
  await go(60); assert.match(net.over, /already playing/);
});

test('L118: played in another window or on another device, the page stops asking after 10 seconds and says why', async (t) => {
  const { net, opened, go } = online(t);
  net.why = 'in_use'; net.playing = true; net._closed(net.ws);
  await go(8); assert.equal(net.over, undefined, 'it may be our own old connection, which the server heard a moment ago'); assert.equal(opened.length, 3);
  await go(3); assert.match(net.over, /already playing/); assert.equal(opened.length, 4);
});

test('L118: back from a longer break, it says so at once', async (t) => {
  const { net, said, opened, go } = online(t);
  net._closed(net.ws); await go(20); assert.equal(net.over, undefined);
  net.why = 'in_use'; net.playing = true; const n = opened.length;
  await go(15); assert.match(net.over, /already playing/); assert.equal(opened.length, n + 1); assert.ok(!said.some((s) => /hasn't noticed yet/.test(s)));
});

test('the messages you couldn\'t see are shown when you come back', () => {
  const cut = (head) => { const at = page.indexOf(head); assert.ok(at > 0, head); return page.slice(at, page.indexOf('\n  }\n', at) + 4); };
  const doc = { hidden: true }, later = []; let now = 0;
  const H = vm.runInNewContext(`(class { ${cut('  toast(msg, secs = 2) {')}\n${cut('  back() {\n    const L = this.missed;')} })`, { window: {}, document: doc, Math, performance: { now: () => now }, setTimeout: (f) => later.push(f), clearTimeout() {} });
  const h = new H(), t = { hidden: true, classList: { add() {}, remove() {} } }; h.el = { toast: t };
  for (const m of ['one', 'You were killed by an orc.', 'You wake up.', 'three']) h.toast(m);
  assert.equal(t.hidden, true); h.back(); assert.equal(t.hidden, true, 'still away');
  doc.hidden = false; h.back(); assert.equal(t.textContent, 'You were killed by an orc.\nYou wake up.\nthree');
  h.toast('No clothes yet!'); assert.match(t.textContent, /killed/, 'a hint doesn\'t wipe it away');
  now = 7000; later.at(-1)(); assert.equal(t.textContent, 'No clothes yet!'); assert.equal(h.missed, null);
  now = 14000; h.toast('Saved.'); assert.equal(t.textContent, 'Saved.');
});

test('locking the phone lets go of the stick and every button', () => {
  const el = () => { const on = new Map(); return { style: {}, classList: { add() {}, remove() {}, toggle() {} }, setPointerCapture() {}, addEventListener: (k, f) => on.set(k, [...(on.get(k) || []), f]),
    fire: (k, e = {}) => (on.get(k) || []).forEach((f) => f({ preventDefault() {}, stopPropagation() {}, pointerId: 1, clientX: 0, clientY: 0, ...e })) }; };
  const from = page.indexOf('const WHEEL_HOLD = '), code = page.slice(from, page.indexOf('\nconst isTouchDevice', from)), parts = new Map(), part = (id) => parts.get(id) || parts.set(id, el()).get(id);
  const window = Object.assign(el(), { innerWidth: 390 }), input = { latched: {} }, late = [];
  const Touch = vm.runInNewContext(`${code}\nTouchControls`, { window, document: {}, Math, Set, setTimeout: (f) => late.push(f), clearTimeout: (n) => { late[n - 1] = null; } }), touch = new Touch({ querySelector: part }, input);
  part('#t-zone').fire('pointerdown', { clientX: 50, clientY: 500 }); part('#t-zone').fire('pointermove', { clientX: 50, clientY: 440 });
  part('#t-block').fire('pointerdown', { pointerId: 2 }); part('#t-spell').fire('pointerdown', { pointerId: 3 });
  assert.ok(touch.state.moveY > 0.9); assert.equal(touch.hold.size, 1);
  touch.release();
  assert.deepEqual([touch.state.moveX, touch.state.moveY, touch.state.mag, touch.hold.size, touch.stick], [0, 0, 0, 0, null]);
  assert.equal(late.at(-1), null, 'and no wheel opens');
  part('#t-block').fire('pointerdown', { pointerId: 4 }); assert.equal(touch.hold.size, 1, 'the next finger counts again');
});

test('sound comes back after a phone call too, when an iPhone calls it interrupted', () => {
  const at = page.indexOf('  // browsers only allow audio after a click / key / button press\n  unlock() {'), code = page.slice(page.indexOf('  unlock() {', at), page.indexOf('\n  }\n', at) + 4);
  const h = new (vm.runInNewContext(`(class { ${code} })`, { window: {} }))(); let n = 0;
  for (const state of ['suspended', 'interrupted', 'running']) { h.ctx = { state, resume: () => { n++; return Promise.resolve(); } }; h.unlock(); }
  assert.equal(n, 2);
});
