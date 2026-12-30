// L172: the start on a line that breaks or falls silent: the game's files, the page itself, and what the server makes when its answer gets lost
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { openDb } from '../src/db/index.mjs';
import { routes, madeBefore, rememberMade } from '../src/accounts.mjs';
import { splitPage } from '../src/http.mjs';
import { loadGameModules } from '../shared/game-modules.mjs';

const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const turn = () => new Promise((r) => setTimeout(r, 4));
/** a clock that only moves when told */
function clock() {
  let now = 0, n = 0; const all = new Map();
  return {
    setTimeout: (f, ms = 0) => { all.set(++n, { at: now + ms, f }); return n; }, clearTimeout: (id) => { all.delete(id); }, now: () => now, waiting: () => all.size,
    async pass(ms) { const end = now + ms; for (;;) { const [id, t] = [...all].filter(([, x]) => x.at <= end).sort((a, b) => a[1].at - b[1].at)[0] || []; if (!t) break; now = t.at; all.delete(id); if (t.every) all.set(id, { ...t, at: now + t.every }); t.f(); await turn(); } now = end; await turn(); },
    setInterval: (f, ms) => { all.set(++n, { at: now + ms, f, every: ms }); return n; }, clearInterval: (id) => { all.delete(id); },
  };
}

// ---------- the game's files
const MAP = 'assets/areas/a.cmworld', whole = 'the whole island';
function files(more = {}) {
  const from = page.indexOf("(function () {\n  if (location.protocol === 'file:') return;\n  const real = window.fetch.bind(window), line"), code = page.slice(from, page.indexOf('</script>', from));
  const C = clock(), asked = [];
  const window = { fetch: (url, init = {}) => new Promise((res, rej) => {
    const a = { url, range: init.headers?.Range, match: init.headers?.['If-Range'], fail: () => rej(new Error('line broke')) }; asked.push(a);
    init.signal?.addEventListener('abort', () => { a.stopped = true; a.fail(); a.feed?.error(new Error('aborted')); });
    a.answer = (status = 200, headers = { etag: '"1"' }) => { res(new Response(status === 404 || status === 502 ? '' : new ReadableStream({ start: (c) => { a.feed = c; } }), { status, headers })); return turn(); };
    a.send = (text) => { a.feed.enqueue(new TextEncoder().encode(text)); return turn(); };
    a.done = () => { a.feed.close(); return turn(); };
  }) };
  vm.runInNewContext(code, { window, location: { protocol: 'https:' }, Promise, Response, ReadableStream, AbortController, Blob, setTimeout: C.setTimeout, clearTimeout: C.clearTimeout, ...more });
  return { C, asked, window, fetch: window.fetch, loading: window.__loading };
}

for (const url of [MAP, 'assets/creatures/deer.glb']) {
  test(`${url}: a line that breaks halfway goes on from there`, async () => {
    const { C, asked, fetch } = files(), got = fetch(url).then((r) => r.text()); await turn();
    await asked[0].answer(); await asked[0].send('the who'); asked[0].feed.error(new Error('line broke')); await turn();
    assert.equal(asked.length, 1, 'a moment to breathe');
    await C.pass(1000);
    assert.deepEqual([asked[1].range, asked[1].match], ['bytes=7-', '"1"']);
    await asked[1].answer(206); await asked[1].send('le island'); await asked[1].done();
    assert.equal(await got, whole); assert.equal(C.waiting(), 0, 'nothing is left running');
  });

  test(`${url}: a line that says nothing any more is given up, and a server that sends everything again is no trouble`, async () => {
    const { C, asked, fetch } = files(), got = fetch(url).then((r) => r.text()); await turn();
    await asked[0].answer(); await asked[0].send('the who'); await C.pass(10000); await asked[0].send('le'); await C.pass(10000);
    assert.equal(asked[0].stopped, undefined, 'slow is not dead');
    await C.pass(10000); assert.equal(asked[0].stopped, true); assert.equal(asked.length, 2);
    await asked[1].answer(); await asked[1].send('the wh'); await asked[1].send('ole island'); await asked[1].done();
    assert.equal(await got, whole);
  });

  test(`${url}: no answer at all, then a tunnel's 502, then it comes; a missing file is missing at once`, async () => {
    const { C, asked, fetch } = files(), got = fetch(url).then((r) => r.text()); await turn();
    asked[0].fail(); await turn(); await C.pass(1000); await asked[1].answer(502); await C.pass(2000);
    await asked[2].answer(); await asked[2].send(whole); await asked[2].done(); assert.equal(await got, whole);
    const none = fetch(url + '.wasm'); await turn(); await asked[3].answer(404); assert.equal((await none).status, 404); assert.equal(asked.length, 4);
  });

  test(`${url}: a line that stays away is no endless wait`, async () => {
    const { C, asked, fetch } = files(); let why = null; fetch(url).catch((e) => { why = e.message; });
    for (let i = 0; i < 9; i++) { await turn(); asked[i].fail(); await turn(); assert.equal(!!why, i === 8, `${i}`); await C.pass(15000); }
    assert.equal(why, 'line broke'); assert.equal(asked.length, 9);
  });
}

test('while one file waits to be asked for again, the next one takes its place', async () => {
  const { C, asked, fetch } = files(); for (let i = 0; i < 5; i++) fetch(`assets/m${i}.glb`).catch(() => {});
  await turn(); assert.equal(asked.length, 4);
  asked[0].fail(); await turn(); assert.equal(asked.at(-1).url, 'assets/m4.glb');
  await C.pass(1000); assert.equal(asked.length, 5, 'four at a time, as before');
  asked[1].fail(); await turn(); assert.equal(asked.at(-1).url, 'assets/m0.glb');
});

test('a map that broke off once gets the line to itself until it is in', async () => {
  const { C, asked, fetch } = files(), got = fetch(MAP).then((r) => r.text()); for (let i = 0; i < 6; i++) fetch(`assets/m${i}.glb`).catch(() => {});
  await turn(); assert.equal(asked.length, 5, 'four beside it, as before');
  await asked[0].answer(200, { etag: '"1"', 'content-encoding': 'br' }); await asked[0].send('the who'); asked[0].feed.error(new Error('line broke')); await turn();
  asked[1].fail(); asked[2].fail(); await turn(); await C.pass(1000);
  assert.equal(asked.length, 6); assert.equal(asked[5].url, MAP); assert.equal(asked[5].range, undefined, 'packed: a part would come unpacked, 14 MB instead of 1');
  await asked[5].answer(200, { etag: '"1"', 'content-encoding': 'br' }); await asked[5].send(whole); await asked[5].done(); assert.equal(await got, whole); await turn();
  assert.equal(asked.length, 8, 'and then the others go on');
});

test('the Home Island\'s map comes down the line once, however many ask for it', () => {
  assert.match(page, /loadHomeIsland\(parseDetail, \(map\) => [^\n]+, mapBytes\)/);
  const { loadHomeIsland } = loadGameModules().modules['app/sim/island.js']; let n = 0;
  loadHomeIsland(null, async () => { throw new Error('enough'); }, async () => { n++; return new Promise(() => {}); }); assert.equal(n, 1);
});

test('a file that was changed between the two halves is not put together', async () => {
  const { C, asked, fetch } = files(); let why = null; fetch('assets/m.glb').catch((e) => { why = e.message; }); await turn();
  await asked[0].answer(); await asked[0].send('old'); asked[0].feed.error(new Error('line broke')); await turn(); await C.pass(1000);
  await asked[1].answer(200, { etag: '"2"' }); await turn(); assert.match(why, /changed/);
});

// ---------- the page itself
function start({ parts = true } = {}) {
  const from = page.indexOf('/* L172: this page is 6 MB'), code = page.slice(from, page.indexOf('</script>', from)), C = clock();
  const kept = new Map(), S = { reloads: 0, heads: 0, server: true }, on = {};
  const node = () => ({ style: {}, children: [], setAttribute() {}, remove() { S.box = null; }, appendChild(c) { this.children.push(c); this.firstChild ||= c; } });
  const script = { childNodes: ['x'], lastChild: { length: 5 } }, document = { readyState: 'loading', scripts: [script], createElement: node, body: { appendChild: (e) => { S.box = e; } } };
  const window = { AbortController, fetch: async (u, o) => { assert.equal(o.method, 'HEAD'); S.heads++; if (!S.server) throw new Error('no line'); return { ok: true }; }, addEventListener: (k, f) => { on[k] = f; } };
  vm.runInNewContext(code, { window, document, fetch: window.fetch, AbortController, location: { href: 'http://home/#x', reload: () => { S.reloads++; } }, sessionStorage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) }, ...C, clearTimeout: C.clearTimeout });
  return { S, C, document, window, script, kept, on, says: () => S.box?.firstChild.textContent };
}

test('a page that came in whole says nothing', async () => {
  const { S, C, document, window, script } = start();
  for (let i = 0; i < 40; i++) { script.lastChild.length++; await C.pass(1000); }
  window.__llEnd = true; document.readyState = 'interactive'; await C.pass(5000); window.__llUp = true; await C.pass(60000);
  assert.deepEqual([S.box, S.reloads, S.heads, C.waiting()], [undefined, 0, 0, 0]);
});

test('a page that broke off says so, and loads again once the server answers, three times at most', async () => {
  const { S, C, document, kept } = start(); S.server = false;
  document.readyState = 'complete'; await C.pass(2000); assert.match(S.box.firstChild.textContent, /connection broke/); assert.equal(S.box.children[1].textContent, 'Load again');
  await C.pass(20000); assert.equal(S.reloads, 0, 'not into the browser\'s own error page');
  S.server = true; await C.pass(4000); assert.equal(S.reloads, 1); assert.equal(kept.get('ll-loads-again'), '1');
  await C.pass(60000); assert.equal(S.reloads, 3);
  S.box.children[1].onclick(); assert.equal(S.reloads, 4, 'the button always works');
});

test('three.js that doesn\'t come is said too, and a page that comes slowly is not loaded again', async () => {
  const a = start(); a.window.__llEnd = true; a.document.readyState = 'interactive'; a.on.error({ target: { tagName: 'SCRIPT', type: 'module' } }); await a.C.pass(1000);
  assert.match(a.says(), /could not be loaded/);
  const b = start(); await b.C.pass(25000); assert.match(b.says(), /longer than usual/); assert.equal(b.S.reloads, 0, 'this browser may not show how far it is');
  const c = start(); for (let i = 0; i < 6; i++) { c.script.lastChild.length++; await c.C.pass(1000); } await c.C.pass(25000); assert.ok(c.S.reloads > 0, 'it was coming, and stopped');
});

// ---------- L184: the page without the game's code, and the code in pieces
test('L184: the page in two is the whole page, its first piece is small, and an error still names the line in index.html', () => {
  const plain = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url)), { shell, pieces } = splitPage(plain, 'page/x/'), text = shell.toString(), code = Buffer.concat(pieces).toString();
  assert.equal(pieces.length, 8); assert.ok(shell.length < 250_000, `${shell.length} bytes: a page that breaks off is lost in Firefox and Safari`);
  const call = /<script>(window\.__loading\.code\(.*?\);)<\/script>/.exec(text); assert.ok(text.indexOf('window.__loading = {') < call.index);
  let got; vm.runInNewContext(call[1], { window: { __loading: { code: (...a) => { got = a; } } } }); assert.deepEqual(JSON.parse(JSON.stringify(got)), [[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `page/x/${i}.js`), Buffer.byteLength(code)]);
  assert.equal(text.replace(call[0], () => `<script type="module">${code.trimStart()}</script>`).replace(/\s+/g, ''), plain.toString().replace(/\s+/g, ''), 'nothing is lost');
  const line = (t) => t.slice(0, t.indexOf('window.__llUp = true;')).split('\n').length; assert.equal(line(code), line(plain.toString()));
  for (const p of pieces.slice(0, -1)) assert.equal(p.at(-1), 10, 'cut between two lines');
  assert.equal(splitPage(Buffer.from('<script type="module">1</script>'), ''), null, 'a page that can\'t fetch the rest goes out whole');
});

test('L184: the code comes in although its line breaks and dies, then the game starts and the character is asked for', async () => {
  const el = { textContent: 'Lighting the torches…' }, added = [], urls = ['page/x/0.js', 'page/x/1.js', 'page/x/2.js'];
  const f = files({ console: { error() {} }, URL: { createObjectURL: (b) => b, revokeObjectURL() {} }, document: { getElementById: () => el, createElement: () => ({}), body: { appendChild: (s) => added.push(s) } } });
  const over = f.loading.code(urls, 9); await turn(); assert.deepEqual(f.asked.map((a) => a.url), urls.slice(0, 2), 'two at a time');
  await f.asked[0].answer(); await f.asked[0].send('aa'); f.asked[0].feed.error(new Error('line broke')); await turn(); assert.equal(el.textContent, 'Loading the game… 22%');
  await f.asked[1].answer(); await f.asked[1].send('bbb'); await f.asked[1].done(); await f.asked[2].answer(); await f.asked[2].send('c');
  await f.C.pass(1000); assert.deepEqual(f.asked.map((a) => a.url), [...urls, urls[0]]); await f.asked[3].answer(200); await f.asked[3].send('aaa'); await f.asked[3].done();
  await f.C.pass(9000); assert.equal(f.asked[2].stopped, true, '8 seconds without a word'); assert.equal(added.length, 0);
  await f.asked[4].answer(200); await f.asked[4].send('ccc'); await f.asked[4].done(); await over;
  assert.equal(added[0].type, 'module'); assert.equal(await added[0].src.text(), 'aaabbbccc'); assert.equal(f.window.__llEnd, true); assert.equal(f.window.__llNo, undefined);
  assert.equal(el.textContent, 'Lighting the torches…'); assert.match(f.asked[5].url, /leafling\.glb$/);
});

test('L184: a piece the server doesn\'t have any more (a new version came meanwhile) is said, and the page is loaded again', async () => {
  const added = [], f = files({ console: { error() {} }, document: { getElementById: () => null, body: { appendChild: (s) => added.push(s) } } }), over = f.loading.code(['page/x/0.js'], 9); await turn();
  await f.asked[0].answer(404); await over; assert.equal(f.window.__llNo, true); assert.equal(f.window.__llNew, true); assert.equal(added.length, 0); assert.equal(f.window.__llEnd, undefined);
  const g = start(); g.document.readyState = 'complete'; g.window.__llCode = { got: 5, all: 9 }; await g.C.pass(5000); assert.equal(g.says(), undefined, 'the code is on its way, nothing broke');
  for (let i = 0; i < 30; i++) { g.window.__llCode.got++; await g.C.pass(1000); } assert.equal(g.says(), undefined); assert.equal(g.S.reloads, 0);
  await g.C.pass(25000); assert.match(g.says(), /longer than usual/); assert.equal(g.S.reloads, 0); g.window.__llNo = g.window.__llNew = true; await g.C.pass(4000); assert.match(g.says(), /new version/); assert.ok(g.S.reloads > 0);
});

test('the page has the marks the piece above looks for', () => {
  assert.match(page, /\nwindow\.__llUp = true;/); assert.match(page.slice(-600), /window\.__llEnd = true/);
  assert.ok(page.indexOf('/* L172: this page is 6 MB') < page.indexOf('<script type="module">'));
});

// ---------- accounts and characters
const W1 = 'a'.repeat(32), W2 = 'b'.repeat(32), bob = { account: 'Bob_1', password: 'correct horse' };
test('the same wish for an account twice is one account, somebody else\'s is refused', async (t) => {
  const ctx = { db: openDb(':memory:'), config: { server: {} } }; t.after(() => ctx.db.close());
  const register = (body) => routes.find((r) => r.path === '/api/register').handler({ ip: '10.0.0.1' }, body, ctx), ok = { status: 200, json: { ok: true } };
  assert.deepEqual(await Promise.all([register({ ...bob, once: W1 }), register({ ...bob, account: 'BOB_1', once: W1 })]), [ok, ok], 'the browser asked again while the first was still being made');
  for (let i = 0; i < 15; i++) assert.deepEqual(await register({ ...bob, once: W1 }), ok);
  assert.equal(ctx.db.accounts.count(), 1);
  for (const once of [W2, undefined, '', 5, {}, 'short']) await assert.rejects(register({ ...bob, once }), { code: 'name_taken' }, String(once));
});

test('what was made is forgotten after a while, and the list stays short', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1e12 }); const ctx = {};
  rememberMade(ctx, 'character', '1 bob', W1, 7); assert.equal(madeBefore(ctx, 'character', '1 bob', W1), 7);
  assert.equal(madeBefore(ctx, 'character', '2 bob', W1), null); assert.equal(madeBefore(ctx, 'account', '1 bob', W1), null);
  t.mock.timers.tick(16 * 60e3); assert.equal(madeBefore(ctx, 'character', '1 bob', W1), null);
  for (let i = 0; i < 2100; i++) rememberMade(ctx, 'account', 'x', String(i).padStart(20, '0'), true);
  assert.equal(madeBefore(ctx, 'account', 'x', '0'.repeat(20)), null); assert.equal(madeBefore(ctx, 'account', 'x', '2099'.padStart(20, '0')), true);
});

test('the page asks again with the same word when no answer comes, and not when the server said no', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { ServerNet } = loadGameModules().modules['app/net/server-net.js'], said = [];
  const net = Object.assign(Object.create(ServerNet.prototype), { addr: {}, api: async (m, p, body) => { said.push(body.once); if (said.length < 3) throw new Error('no line'); return { ok: true }; } });
  const got = net.sure('POST', '/api/register', bob);
  for (let i = 0; i < 5; i++) { await new Promise((r) => setImmediate(r)); t.mock.timers.tick(3000); }
  assert.deepEqual(await got, { ok: true }); assert.equal(said.length, 3); assert.match(said[0], /^[0-9a-f]{32}$/); assert.equal(new Set(said).size, 1);
  let n = 0; net.api = async () => { n++; throw Object.assign(new Error('taken'), { code: 'name_taken', status: 409 }); };
  await assert.rejects(net.sure('POST', '/api/register', bob), { code: 'name_taken' }); assert.equal(n, 1);
});

// ---------- going in
test('a line that breaks while you go in: it goes in again by itself, also while the old connection still stands there', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e12 });
  const { ServerNet } = loadGameModules().modules['app/net/server-net.js'];
  const err = (code, o = {}) => Object.assign(new Error(code), { code, ...o }), lost = () => err('network', { lost: true });
  const go = async (...plan) => {   // what each attempt comes to: null is in
    const net = Object.assign(Object.create(ServerNet.prototype), { addr: {}, n: 0, said: new Set(), _open: async () => ({}), async _arrive(w, first) { assert.equal(first, true); const e = plan[Math.min(this.n++, plan.length - 1)]; if (e) throw e(); } });
    let out = null; const from = Date.now(); net.enter('t', 1, 'v').then(() => { out = 'in'; }, (e) => { out = e.message; });
    while (!out) { await new Promise((r) => setImmediate(r)); if (net.waits) net.said.add(net.waits); if (!out) t.mock.timers.tick(500); }
    assert.equal(net.waits, ''); return [out, net.n, Math.round((Date.now() - from) / 1000), [...net.said].join('/')];
  };
  assert.deepEqual((await go(lost, null)).slice(0, 2), ['in', 2]);
  assert.deepEqual((await go(lost, () => err('in_use'), () => err('in_use'), null)).slice(0, 2), ['in', 4]);
  assert.match((await go(lost, () => err('in_use'), null))[3], /hasn't noticed yet/);
  assert.deepEqual((await go(() => err('network'), () => err('network'), null)).slice(0, 2), ['in', 3]);
  assert.deepEqual((await go(() => err('in_use', { playing: true }))).slice(0, 2), ['in_use', 1], 'somebody plays there: said at once');
  const there = await go(lost, () => err('in_use', { playing: true })); assert.equal(there[0], 'in_use'); assert.ok(there[2] <= 12, 'somebody else took it meanwhile');
  assert.equal((await go(() => err('network'), () => err('network'), () => err('network'), null))[0], 'in', 'nothing gets through for 5 seconds');
  assert.deepEqual((await go(() => err('bad_token'))).slice(0, 2), ['bad_token', 1]);
  const off = await go(() => err('network')); assert.equal(off[0], 'network'); assert.ok(off[2] <= 10, `a server that is off is said soon (${off[2]} s)`);
  assert.deepEqual((await go(lost)).slice(0, 2), ['network', 7], 'not for ever');
  assert.deepEqual((await go(() => new Error('no map'))).slice(0, 2), ['no map', 1]);
});

// ---------- the sign-in form
test('L181: the answer about the server doesn\'t push the buttons away from under the mouse', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { OnlineLogin } = loadGameModules().modules['app/ui/online-login.js'], info = { protocol: 1, name: 'My <World>', players: 2, maxPlayers: 50, motd: 'Hello', passwordRequired: true };
  const where = {}, err = { textContent: '', classList: { toggle() {} }, scrollIntoView() {} }, input = {}, join = { hidden: true, querySelector: () => input }, all = { '.where': where, '.err': err, '[data-join]': join };
  let answer = () => { throw new Error('no line'); };
  const f = Object.assign(Object.create(OnlineLogin.prototype), { info: null, busy: false, box: { querySelector: (q) => all[q] || null }, net: { addr: { name: 'here' }, api: async () => answer() } });
  assert.match(f._where(), /<b>here<\/b><span style="flex-basis:100%">&nbsp;<\/span>/, 'the second line has its place from the start'); assert.match(f._join(), /data-join hidden>/);
  await f._info(); assert.equal(err.textContent, 'no line');
  err.textContent = 'That name is taken.'; answer = () => info; t.mock.timers.tick(3000); await new Promise((r) => setImmediate(r));
  assert.equal(err.textContent, 'That name is taken.', 'what came of the button stays'); assert.match(where.innerHTML, /My &lt;World&gt;.*2 of 50 online.*Hello/); assert.equal(join.hidden, false); assert.equal(input.required, true);
  assert.equal(f._where(), `<p class="who where">${where.innerHTML}</p>`, 'the next form shows it at once'); assert.doesNotMatch(f._join(), /hidden/); assert.match(f._join(), / required>/);
  answer = () => { throw new Error('no line'); }; await f._info(); answer = () => info; t.mock.timers.tick(3000); await new Promise((r) => setImmediate(r)); assert.equal(err.textContent, '', 'its own words go once the line is back');
});

// L257: somebody who mistypes. Fields as the browser has them, without a browser
function form(view, values, { touch = false, tall = false } = {}) {
  const { OnlineLogin } = loadGameModules().modules['app/ui/online-login.js'], elements = {}, was = [], parts = { '[data-lost]': { hidden: true }, '.where': { hidden: false }, '.err': { classList: { toggle() {} }, scrollIntoView() {} } };
  for (const [name, value] of Object.entries(values)) elements[name] = { name, value, focus() { was.push('focus ' + name); }, select() { was.push('select ' + name); } };
  const press = {}, f = { elements, querySelector: (q) => (q === '[type=submit]' ? { addEventListener: (_, fn) => { press.go = fn; } } : null) };
  const box = { dataset: {}, ownerDocument: { body: { classList: { contains: () => touch } } }, classList: { add() {}, remove() {} }, scrollHeight: tall ? 500 : 300, clientHeight: 300, querySelectorAll: () => [], querySelector: (q) => (q === 'form' ? f : parts[q] || elements[/^\[name=(\w+)\]$/.exec(q)?.[1]] || null) };
  const o = Object.assign(Object.create(OnlineLogin.prototype), { view, busy: false, box, info: null, net: { addr: { name: 'here' }, lost() {} }, o: { open() {}, setButtons() {} } });
  return { o, was, parts, elements, press };
}

test('a space that a phone put behind a name is gone before the browser looks at it, and passwords stay as they are (L257)', () => {
  const F = form('login', { account: ' bob_1 ', name: ' Bob  the Brave ', password: ' my pass ', join: 'come in ' });
  F.o._show('login', ''); F.press.go();
  assert.deepEqual(Object.values(F.elements).map((i) => i.value), ['bob_1', 'Bob the Brave', ' my pass ', 'come in']);
  assert.deepEqual(F.o._keep(), { account: 'bob_1', join: 'come in' }, 'kept for the other form');
  F.o.view = 'characters'; assert.deepEqual(F.o._keep(), { account: '', join: '' });
});

test('a wrong password leads back to its field and says what to do for somebody new or forgetful (L257)', async () => {
  const F = form('login', { account: 'bob', password: 'x', join: 'y' }, { tall: true }), T = form('login', { account: 'bob', password: 'x', join: 'y' }, { touch: true });
  const no = (code) => async () => { throw Object.assign(new Error('no'), { code }); };
  await F.o._do('', no('bad_login')); assert.deepEqual(F.was.splice(0), ['focus password', 'select password']); assert.equal(F.parts['[data-lost]'].hidden, false); assert.equal(F.parts['.where'].hidden, true, 'the buttons stay in a low window');
  await F.o._do('', no('bad_server_password')); assert.deepEqual(F.was.splice(0), ['focus join', 'select join']);
  await F.o._do('', no('name_taken')); assert.deepEqual(F.was.splice(0), ['focus account', 'select account']);
  await F.o._do('', no(undefined)); assert.deepEqual(F.was, [], 'a broken line is nobody\'s typing');
  await T.o._do('', no('bad_login')); assert.deepEqual(T.was, [], 'no keyboard over the words on a phone'); assert.equal(T.parts['[data-lost]'].hidden, false); assert.equal(T.parts['.where'].hidden, false);
});

test('"Show" shows one password, keeps the cursor in its field, and it is dots again when the form goes out (L258)', () => {
  const F = form('login', { account: 'bob', password: 'x', join: 'y' }), made = [], ownerDocument = { createElement: (tag) => { const el = { tag, attrs: {}, setAttribute(k, v) { el.attrs[k] = String(v); }, append(...all) { el.in = all; } }; made.push(el); return el; } };
  const fields = ['password', 'join'].map((n) => Object.assign(F.elements[n], { type: 'password', ownerDocument, setAttribute() {}, replaceWith(w) { this.wrap = w; } }));
  const buttons = () => made.filter((m) => m.tag === 'button');
  F.o.box.querySelectorAll = (q) => (q === 'input[type=password]' ? fields : /aria-pressed=true/.test(q) ? buttons().filter((b) => b.attrs['aria-pressed'] === 'true') : []);
  F.o._show('login', '');
  const [one, two] = buttons(), types = () => fields.map((i) => i.type).join();
  assert.deepEqual([one.textContent, two.textContent, one.type, one.tabIndex, types()], ['Show', 'Show', 'button', -1, 'password,password']);
  assert.deepEqual(fields[0].wrap.in, [fields[0], one]);
  let kept = 0; one.onpointerdown({ preventDefault: () => { kept++; } }); assert.equal(kept, 1, 'the field keeps the cursor');
  two.onclick(); assert.deepEqual([types(), two.textContent, two.attrs['aria-label']], ['password,text', 'Hide', 'Hide the password']);
  two.onclick(); assert.equal(types(), 'password,password');
  one.onclick(); F.press.go(); assert.equal(types(), 'password,password', 'on its way out');
});
