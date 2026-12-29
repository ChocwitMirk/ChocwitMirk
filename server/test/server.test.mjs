// Runs a whole server on a free port, with small stand-in pieces and a stand-in game folder.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { setTimeout as sleep } from 'node:timers/promises';
import WebSocket from 'ws';
import { parseConfig } from '../src/config.mjs';
import { packTight, resolveFile } from '../src/http.mjs';
import { startOrder, startServer } from '../src/main.mjs';
import { tickOrder } from '../src/tick.mjs';
import { LIMITS } from '../src/ws.mjs';

const quiet = { info() {}, warn() {}, error() {} };
// a stand-in for shared/protocol.mjs: "bad" is refused, everything else passes
const protocol = { PROTOCOL_VERSION: 1, check: (m) => (typeof m.t !== 'string' || m.t === 'bad' ? { ok: false, error: 'bad' } : { ok: true, msg: m }) };
let gameDir;

before(() => {
  gameDir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-game-'));
  fs.writeFileSync(path.join(gameDir, 'index.html'), '<!doctype html><html><head><title>Game</title></head></html>');
  fs.writeFileSync(path.join(gameDir, 'a.mp3'), '0123456789');
  fs.writeFileSync(path.join(gameDir, '.secret'), 'no');
});
after(() => fs.rmSync(gameDir, { recursive: true }));

async function start({ ini = '', limits, pieces = {} } = {}) {
  const calls = [];
  const all = {
    db: { start: () => calls.push('start db'), stop: () => calls.push('stop db') },
    accounts: {
      start: (ctx) => { calls.push('start accounts'); ctx.on('save', () => calls.push('save')); ctx.on('session:close', () => calls.push('closed')); },
      stop: () => calls.push('stop accounts'),
      routes: [
        { method: 'POST', path: '/api/echo/:id', handler: async (req, body) => ({ status: 200, json: { body, id: req.params.id, token: req.token, ip: req.ip } }) },
        { method: 'POST', path: '/api/refuse', handler: () => { throw { status: 429, code: 'too_many_tries', message: 'Wait' }; } },
        { method: 'POST', path: '/api/crash', handler: () => { throw new Error('secret detail'); } },
      ],
    },
    players: {
      messages: {
        enter: (s, m) => { if (m.known) { s.known = true; return; } s.character = { id: 1 }; s.send({ t: 'welcome' }); },
        ping: (s, m) => s.send({ t: 'pong', n: m.n }),
        bye: (s) => s.close(1000, 'bye'),
        chat: (s, m) => s.send({ t: 'chat', text: m.text }),
        crash: () => { throw new Error('oops'); },
      },
    },
    ...pieces,
  };
  const server = await startServer({
    config: parseConfig(`[server]\nport = 0\n${ini}`).config, log: quiet, protocol, game: {}, gameDir,
    pieces: new Map(Object.entries(all)), limits: { ...LIMITS, ...limits },
  });
  return { ...server, calls, url: `http://127.0.0.1:${server.port}`, wsUrl: `ws://127.0.0.1:${server.port}/ws` };
}
const withServer = (opts, fn) => async () => { const s = await start(opts); try { await fn(s); } finally { await s.stop(); } };

async function connect(s) {
  const ws = new WebSocket(s.wsUrl);
  const inbox = [], waiting = [];
  ws.on('message', (d) => { const m = JSON.parse(d); if (waiting.length) waiting.shift()(m); else inbox.push(m); });
  ws.closed = new Promise((r) => ws.on('close', (code, why) => r({ code, why: why.toString() })));
  ws.next = () => (inbox.length ? Promise.resolve(inbox.shift()) : new Promise((r) => waiting.push(r)));
  ws.say = (m) => ws.send(JSON.stringify(m));
  await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
  return ws;
}
const post = (url, body, headers = {}) => fetch(url, { method: 'POST', body, headers });
// fetch tidies "../" away before sending, so this sends the path exactly as written
const rawGet = (port, p) => new Promise((res, rej) => http.get({ port, host: '127.0.0.1', path: p, agent: false }, (r) => { r.resume(); res(r.statusCode); }).on('error', rej));

test('pieces start and tick in the order WIRING.md gives', () => {
  assert.deepEqual(startOrder(['chat', 'world', 'accounts', 'db']), ['db', 'world', 'accounts', 'chat']);
  assert.deepEqual(tickOrder(['party', 'combat', 'build', 'players', 'creatures']), ['players', 'creatures', 'combat', 'build', 'party']);
});

test('GET /api/info', withServer({ ini: 'name = Test\npassword = x' }, async (s) => {
  const j = await (await fetch(`${s.url}/api/info`)).json();
  assert.deepEqual({ ...j, version: null }, {
    name: 'Test', motd: 'Welcome to Looting Legends!', version: null, protocol: 1, players: 0, maxPlayers: 50, passwordRequired: true,
  });
}));

test('routes get the body, the id, the token and the address', withServer({}, async (s) => {
  const r = await post(`${s.url}/api/echo/7`, '{"a":1}', { Authorization: 'Bearer abc' });
  assert.deepEqual(await r.json(), { body: { a: 1 }, id: '7', token: 'abc', ip: '127.0.0.1' });
}));

test('errors have the shape in PROTOCOL.md and never leak details', withServer({}, async (s) => {
  let r = await post(`${s.url}/api/refuse`, '{}');
  assert.equal(r.status, 429);
  assert.deepEqual(await r.json(), { error: 'too_many_tries', message: 'Wait' });
  r = await post(`${s.url}/api/crash`, '{}');
  assert.equal(r.status, 500);
  const crash = await r.json();
  assert.equal(crash.error, 'server_error');
  assert.ok(!JSON.stringify(crash).includes('secret'));
  assert.equal((await post(`${s.url}/api/echo/7`, 'nope')).status, 400);
  assert.equal((await post(`${s.url}/api/echo/7`, '[1]')).status, 400);
  assert.equal((await post(`${s.url}/api/echo/7`, JSON.stringify({ a: 'x'.repeat(17000) }))).status, 413);
  assert.equal((await fetch(`${s.url}/api/echo/7`)).status, 405);
  assert.equal((await fetch(`${s.url}/api/none`)).status, 404);
}));

test('the API works from another address', withServer({}, async (s) => {
  const r = await fetch(`${s.url}/api/echo/7`, { method: 'OPTIONS' });
  assert.equal(r.status, 204);
  assert.equal(r.headers.get('access-control-allow-origin'), '*');
  assert.match(r.headers.get('access-control-allow-headers'), /authorization/i);
}));

test('the game page says it came from a server, zipped or not', withServer({}, async (s) => {
  for (const enc of ['gzip', 'identity']) {
    const r = await fetch(s.url, { headers: { 'Accept-Encoding': enc } });
    assert.equal(r.headers.get('content-encoding'), enc === 'gzip' ? 'gzip' : null);
    assert.match(await r.text(), /<head><meta name="ll-server" content="here"><title>/);
    assert.equal((await fetch(s.url, { headers: { 'If-None-Match': r.headers.get('etag') } })).status, 304);
  }
}));

const bigPage = (n) => `<html><head><title>${n}</title></head>${Array.from({ length: 9000 }, (_, i) => `const thing${(i * 7919) % 9001} = make('${crypto.createHash('md5').update(`${n}${i}`).digest('hex')}', ${i});`).join('\n')}</html>`;
test('the page goes out tighter to a browser that reads Brotli, once it is packed, and as before to all others (L126)', withServer({ limits: { packRest: 0 } }, async (s) => {
  const name = path.join(gameDir, 'index.html'), was = fs.readFileSync(name), get = (enc, h = {}) => fetch(s.url, { headers: { 'Accept-Encoding': enc, ...h } });
  const tight = async () => { for (let i = 0; i < 300; i++) { const r = await get('gzip, deflate, br'); if (r.headers.get('content-encoding') === 'br') return r; await r.arrayBuffer(); await sleep(20); } assert.fail('never packed'); };
  try {
    fs.writeFileSync(name, bigPage('one'));
    const first = await get('gzip, deflate, br, zstd'), text = await first.text();
    assert.equal(first.headers.get('content-encoding'), 'gzip', 'nobody waits for the packing');
    const r = await tight(), n = +r.headers.get('content-length');
    assert.ok(n < 0.97 * first.headers.get('content-length'), `${n} of ${first.headers.get('content-length')}`);
    assert.equal(+r.headers.get('x-full-size'), Buffer.byteLength(text)); assert.match(r.headers.get('vary'), /accept-encoding/i); assert.equal(await r.text(), text);
    for (const [enc, is] of [['gzip', 'gzip'], ['gzip, br;q=0', 'gzip'], ['identity', null], ['br;q=0.5', 'br'], ['br', 'br']]) { const x = await get(enc); assert.equal(x.headers.get('content-encoding'), is, enc); assert.equal(await x.text(), text); }
    // who has the page in any of its forms doesn't load it again; the forms have different names
    const tags = [first, r, await get('identity')].map((x) => x.headers.get('etag')); assert.equal(new Set(tags).size, 3);
    for (const tag of tags) assert.equal((await get('br', { 'If-None-Match': tag })).status, 304);
    fs.writeFileSync(name, bigPage('two')); assert.match(await (await get('gzip, br')).text(), /<title>two/, 'a new page at once'); assert.match(await (await tight()).text(), /<title>two/);
  } finally { fs.writeFileSync(name, was); }
}));

test('behind a tunnel the page is packed before the first friend comes, and packing stops when it is no longer wanted (L126)', async () => {
  const name = path.join(gameDir, 'index.html'), was = fs.readFileSync(name); fs.writeFileSync(name, bigPage('three'));
  try {
    await withServer({ ini: 'behind_proxy = true\n', limits: { packRest: 0, packAfterMs: 0 } }, async (s) => {
      await sleep(4000); const r = await fetch(s.url, { headers: { 'Accept-Encoding': 'gzip, br' } });
      assert.equal(r.headers.get('content-encoding'), 'br', 'the first one to ask gets it'); assert.match(await r.text(), /<title>three/);
    })();
  } finally { fs.writeFileSync(name, was); }
  const plain = Buffer.from('a line of the page\n'.repeat(60000)); let asked = 0;
  assert.equal(await packTight(plain, () => ++asked === 2, { rest: 0 }), null); assert.equal(asked, 2);
  assert.deepEqual(zlib.brotliDecompressSync(await packTight(plain, undefined, { rest: 0 })), plain);
});

test('a packed map goes out as the map itself, zipped once (F143)', withServer({}, async (s) => {
  const map = Buffer.from(JSON.stringify({ format: 'cmworld', objects: Array(3000).fill('a tree') })), get = (enc) => fetch(`${s.url}/packed.cmworld`, { headers: { 'Accept-Encoding': enc } });
  fs.writeFileSync(path.join(gameDir, 'packed.cmworld'), zlib.gzipSync(map));
  for (const enc of ['gzip', 'identity']) {
    const r = await get(enc); assert.equal(r.headers.get('content-encoding'), enc === 'gzip' ? 'gzip' : null);
    assert.deepEqual(Buffer.from(await r.arrayBuffer()), map); if (enc === 'gzip') assert.equal(+r.headers.get('x-full-size'), map.length);
  }
}));

test('models go zipped, and an update that leaves a file as it was does not make anyone load it again (L39)', withServer({}, async (s) => {
  const model = Buffer.from('glTF' + 'the same points again and again '.repeat(500)), packed = zlib.gzipSync(crypto.randomBytes(5000)), file = path.join(gameDir, 'm.glb');
  fs.writeFileSync(file, model); fs.writeFileSync(path.join(gameDir, 'packed.bin'), packed);
  const get = (name, h = {}) => fetch(`${s.url}/${name}`, { headers: { 'Accept-Encoding': 'gzip', ...h } });
  const r = await get('m.glb');
  assert.equal(r.headers.get('content-encoding'), 'gzip');
  assert.ok(+r.headers.get('content-length') < model.length / 5);
  assert.equal(+r.headers.get('x-full-size'), model.length, 'for the page to say how far it is (L107)');
  assert.match(r.headers.get('vary'), /accept-encoding/i);
  assert.deepEqual(Buffer.from(await r.arrayBuffer()), model);
  const plain = await get('m.glb', { 'Accept-Encoding': 'identity' });
  assert.equal(plain.headers.get('content-encoding'), null);
  assert.deepEqual(Buffer.from(await plain.arrayBuffer()), model);
  assert.notEqual(plain.headers.get('etag'), r.headers.get('etag'), 'other bytes, another name');
  const done = await get('packed.bin');
  assert.equal(done.headers.get('content-encoding'), null, 'zipping it twice saves nothing');
  assert.deepEqual(Buffer.from(await done.arrayBuffer()), packed);
  const part = await get('m.glb', { Range: 'bytes=0-3' });
  assert.deepEqual([part.status, part.headers.get('content-encoding'), await part.text()], [206, null, 'glTF']);
  const other = await get('m.glb', { Range: 'bytes=0-3', 'If-Range': '"an older one"' });
  assert.equal(other.status, 200); assert.equal((await other.arrayBuffer()).byteLength, model.length);

  const again = () => get('m.glb', { 'If-None-Match': r.headers.get('etag') });
  fs.utimesSync(file, new Date(1e12), new Date(1e12)); // a new build: the same model with a new date
  assert.equal((await again()).status, 304);
  fs.writeFileSync(file, Buffer.concat([model, Buffer.from('!')]));
  const changed = await again();
  assert.equal(changed.status, 200); assert.equal((await changed.arrayBuffer()).byteLength, model.length + 1);
}));

test('part of a file', withServer({}, async (s) => {
  const get = (range) => fetch(`${s.url}/a.mp3`, { headers: { Range: range } });
  const r = await get('bytes=2-4');
  assert.equal(r.status, 206);
  assert.equal(r.headers.get('content-range'), 'bytes 2-4/10');
  assert.equal(await r.text(), '234');
  assert.equal(await (await get('bytes=-3')).text(), '789');
  assert.equal((await get('bytes=50-')).status, 416);
  assert.equal(await (await fetch(`${s.url}/a.mp3.wasm`)).text(), '0123456789', 'the name the game tries first');
  assert.equal((await fetch(`${s.url}/b.mp3.wasm`)).status, 404);
}));

test('nothing outside the game folder is served', withServer({}, async (s) => {
  for (const p of ['/../server.ini', '/%2e%2e/%2e%2e/etc/passwd', '/..%5c..%5cserver.ini', '/.secret', '/C:/Windows/win.ini', '/a.mp3::$DATA', '/a.mp3.', '/%00', '/%zz']) {
    assert.equal(await rawGet(s.port, p), 404, p);
  }
  assert.equal(resolveFile('/g', '/assets/a%20b.glb'), path.join('/g', 'assets', 'a b.glb'));
}));

test('a player can enter, chat and leave', withServer({}, async (s) => {
  const ws = await connect(s);
  ws.say({ t: 'ping', n: 4 });
  assert.deepEqual(await ws.next(), { t: 'pong', n: 4 });
  ws.say({ t: 'chat', text: 'too early' });
  ws.say({ t: 'enter' });
  assert.deepEqual(await ws.next(), { t: 'welcome' });
  ws.say({ t: 'crash' }); // a broken handler doesn't hurt the connection
  ws.say({ t: 'chat', text: 'hi' });
  assert.deepEqual(await ws.next(), { t: 'chat', text: 'hi' });
  ws.say({ t: 'bye' });
  assert.deepEqual(await ws.closed, { code: 1000, why: 'bye' });
  assert.equal(s.calls.filter((c) => c === 'closed').length, 1);
}));

test('what a player is told in one moment leaves in one go, in its order, and also right before a goodbye (L149)', async () => {
  const writes = [];
  const s = await start({ pieces: { talk: { messages: { many: (session, m) => {
    const { _socket: socket } = session.ws, { _writev, _write } = socket;
    socket._writev = function (chunks, done) { writes.push(chunks.length); return _writev.call(this, chunks, done); };
    socket._write = function (chunk, how, done) { writes.push(1); return _write.call(this, chunk, how, done); };
    for (let n = 0; n < 300; n++) session.send({ t: 'n', n });
    if (m.bye) session.close(1000, 'enough');
  } } } } });
  try {
    for (const bye of [false, true]) {
      const ws = await connect(s); ws.say({ t: 'enter' }); assert.equal((await ws.next()).t, 'welcome');
      writes.length = 0; ws.say({ t: 'many', bye });
      for (let n = 0; n < 300; n++) assert.equal((await ws.next()).n, n);
      assert.equal(writes.length, 1, `${writes.length} writes`);
      if (bye) assert.deepEqual(await ws.closed, { code: 1000, why: 'enough' });
      else { ws.say({ t: 'ping', n: 7 }); assert.equal((await ws.next()).n, 7); ws.close(); }
    }
  } finally { await s.stop(); }
});
test('20 bad messages close the connection, 19 do not', withServer({}, async (s) => {
  const ws = await connect(s);
  for (let i = 0; i < 19; i++) ws.send(i % 2 ? 'junk' : '{"t":"bad"}');
  ws.say({ t: 'ping', n: 1 });
  assert.deepEqual(await ws.next(), { t: 'pong', n: 1 });
  ws.say({ t: 'bad' });
  assert.equal((await ws.closed).code, 1008);
}));

test('flooding and huge messages close the connection', withServer({}, async (s) => {
  const flood = await connect(s);
  for (let i = 0; i < 200; i++) flood.say({ t: 'ping', n: i });
  assert.equal((await flood.closed).code, 1008);
  const huge = await connect(s);
  huge.say({ t: 'ping', n: 'x'.repeat(5000) });
  assert.equal((await huge.closed).code, 1009);
}));

test('connections that never enter or go silent are closed', withServer({ limits: { enterMs: 150, silentMs: 400, newSilentMs: 400 } }, async (s) => {
  const idle = await connect(s), player = await connect(s);
  player.say({ t: 'enter' });
  assert.equal((await idle.closed).code, 1008);
  assert.equal(player.readyState, WebSocket.OPEN);
  assert.equal((await player.closed).code, 1001);
}));

// L129: a slow computer builds the world for a while and its page says nothing, but its browser still answers our pings
const SLOW = { enterMs: 5000, silentMs: 500, pingMs: 100, newSilentMs: 2500 };
test('a page that has just entered may be silent for longer, but only while its line answers', withServer({ limits: { ...SLOW, newMs: 60000 } }, async (s) => {
  const builds = await connect(s), t0 = Date.now(); builds.say({ t: 'enter' });
  const dead = new WebSocket(s.wsUrl, { autoPong: false }); dead.on('open', () => dead.send('{"t":"enter"}')); const closed = new Promise((r) => dead.on('close', (code) => r([code, Date.now() - t0])));
  assert.equal((await builds.closed).code, 1001); const ms = Date.now() - t0;
  assert.ok(ms > 2400, `closed after ${ms} ms`);
  const [code, soon] = await closed; assert.equal(code, 1001); assert.ok(soon < 2200, `a dead line was closed after ${soon} ms`);
}));
test('that is over some time after entering', withServer({ limits: { ...SLOW, newMs: 900, newSilentMs: 20000 } }, async (s) => {
  const old = await connect(s), t0 = Date.now(); old.say({ t: 'enter' });
  assert.equal((await old.closed).code, 1001); assert.ok(Date.now() - t0 < 4000);
}));

test('one address can only hold a few waiting connections, and only /ws connects', withServer({ limits: { waitingPerIp: 2 } }, async (s) => {
  await connect(s); await connect(s);
  await assert.rejects(connect(s), /429/);
  await assert.rejects(connect({ wsUrl: `ws://127.0.0.1:${s.port}/other` }), /404/);
}));

// L109: limits for whoever hasn't signed in
/** a bare connection: what came back, and whether it is over */
const bare = (s, text) => new Promise((res) => { const c = net.connect({ port: s.port, host: '127.0.0.1', allowHalfOpen: true }, () => { if (text) c.write(text); res(c); }); c.got = ''; c.over = new Promise((r) => c.on('close', r)); c.on('data', (d) => { c.got += d; }); c.on('end', () => { c.ended = true; }); c.on('error', () => {}); });
const held = (s) => new Promise((r) => s.web.getConnections((e, n) => r(n)));
async function soon(what, fn) { for (let i = 0; i < 150; i++) { if (await fn()) return; await sleep(20); } assert.fail(what); }

test('a refused connection is over at once on the server\'s side too', withServer({}, async (s) => {
  const c = await bare(s, 'GET /other HTTP/1.1\r\nHost: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n');
  await soon('answered', () => c.ended);
  assert.match(c.got, /^HTTP\/1\.1 404/);
  await soon('let go', async () => await held(s) === 0);
  c.destroy();
}));

test('an address whose connections never enter has to wait; players and those waiting to come back don\'t count', withServer({ limits: { strangersPerMinute: 3 } }, async (s) => {
  for (let i = 0; i < 5; i++) { const ws = await connect(s); ws.say({ t: 'enter' }); await ws.next(); ws.close(); await ws.closed; }
  for (let i = 0; i < 5; i++) { const ws = await connect(s); ws.say({ t: 'enter', known: true }); ws.close(); await ws.closed; }
  for (let i = 0; i < 3; i++) { const ws = await connect(s); ws.close(); await ws.closed; }
  await sleep(50);
  await assert.rejects(connect(s), /429/);
}));

test('connections from one address have an end, and so have requests that stop half-way or are never read', withServer({ limits: { webConnectionsPerIp: 4, requestMs: 300, idleMs: 600 } }, async (s) => {
  const lines = await Promise.all(Array.from({ length: 9 }, () => bare(s)));
  await soon('the rest is refused', () => lines.filter((c) => c.ended).length === 5);
  await soon('and the quiet ones are closed', async () => await held(s) === 0);
  for (const c of lines) c.destroy();
  const slow = await bare(s, 'POST /api/echo/1 HTTP/1.1\r\nHost: x\r\nContent-Length: 50\r\n\r\n{');
  await soon('closed', async () => slow.ended && await held(s) === 0);
  slow.destroy();
  const big = path.join(gameDir, 'big.mp3'); fs.writeFileSync(big, Buffer.alloc(3e7));
  const idle = await bare(s); idle.pause(); idle.write('GET /big.mp3 HTTP/1.1\r\nHost: x\r\n\r\n');
  await soon('being sent', async () => await held(s) === 1);
  await soon('given up', async () => await held(s) === 0);
  idle.destroy();
}));

test('the API answers one address so often, and the game\'s files go on', withServer({ limits: { apiPer10Seconds: 5 } }, async (s) => {
  for (let i = 0; i < 5; i++) assert.equal((await fetch(s.url + '/api/info')).status, 200);
  const r = await fetch(s.url + '/api/info');
  assert.equal(r.status, 429); assert.equal((await r.json()).error, 'too_many_tries');
  assert.equal((await fetch(s.url + '/')).status, 200);
}));

test('so many requests of one address are answered at a time, and then the next', withServer({ limits: { requestsPerIp: 1 } }, async (s) => {
  const open = await bare(s, 'POST /api/echo/1 HTTP/1.1\r\nHost: x\r\nContent-Length: 2\r\n\r\n');
  await sleep(50);
  assert.equal((await fetch(s.url + '/')).status, 429);
  open.write('{}');
  await soon('answered', () => open.got.includes('200 OK'));
  assert.equal((await fetch(s.url + '/')).status, 200);
  open.destroy();
}));

test('models go as they are while too many are being zipped', withServer({ limits: { zipping: 0 } }, async (s) => {
  fs.writeFileSync(path.join(gameDir, 'plain.glb'), Buffer.alloc(5000, 'model '));
  const r = await fetch(s.url + '/plain.glb');
  assert.equal(r.headers.get('content-encoding'), null); assert.equal((await r.arrayBuffer()).byteLength, 5000);
}));

test('the tick runs about 20 times a second and survives a broken piece', async () => {
  const seen = [];
  const s = await start({ pieces: { combat: { tick: () => { throw new Error('x'); } }, party: { tick: (ctx) => seen.push({ ...ctx.tick }) } } });
  await sleep(1000);
  await s.stop();
  assert.ok(seen.length >= 14 && seen.length <= 22, `${seen.length} ticks`);
  assert.equal(seen[0].n, 1);
  assert.ok(seen.every((t) => t.dt > 0 && t.dt <= 0.25));
  const n = seen.length;
  await sleep(120);
  assert.equal(seen.length, n);
});

test('stopping tells players, saves, then closes the database last', async () => {
  const s = await start();
  const ws = await connect(s);
  ws.say({ t: 'enter' });
  await ws.next();
  await Promise.all([s.stop('Back soon'), s.stop()]); // asking twice is fine
  assert.deepEqual(await ws.next(), { t: 'kick', message: 'Back soon' });
  assert.equal((await ws.closed).code, 1001);
  assert.deepEqual(s.calls, ['start db', 'start accounts', 'closed', 'save', 'stop accounts', 'stop db']);
  await assert.rejects(fetch(s.url));
});

test('a port in use gives a clear message and stops what was started', async () => {
  const s = await start();
  const calls = [];
  try {
    await assert.rejects(startServer({
      config: parseConfig(`[server]\nport = ${s.port}`).config, log: quiet, protocol, game: {}, gameDir,
      pieces: new Map([['db', { stop: () => calls.push('stop') }]]),
    }), /already in use/);
    assert.deepEqual(calls, ['stop']);
  } finally { await s.stop(); }
});

test('L184: the game page comes in two: a small first piece, and its code in pieces that belong to this version', async () => {
  const name = path.join(gameDir, 'index.html'), was = fs.readFileSync(name), code = Array.from({ length: 4000 }, (_, i) => `const a${i} = ${i};`).join('\n');
  const page = (v) => `<!doctype html><html><head><title>Game</title></head><body>\n<script>async code(urls, all)</script>\n<script type="module">\n${code}${v}</script>\n<p>end</p></body></html>`;
  fs.writeFileSync(name, page('//1'));
  await withServer({}, async (s) => {
    const first = await fetch(s.url), text = await first.text(), urls = JSON.parse(/__loading\.code\((\[.*?\])/.exec(text)[1]); assert.ok(text.length < 1000); assert.match(text, /ll-server/); assert.match(text, /<p>end<\/p>/); assert.equal(first.headers.get('cache-control'), 'no-cache');
    assert.equal(urls[0], `page/${crypto.createHash('sha256').update(fs.readFileSync(name)).digest('base64url').slice(0, 22)}/0.js`, 'named after what is in it (L187)');
    const got = await Promise.all(urls.map((u) => fetch(new URL(u, s.url)))); assert.deepEqual(got.map((r) => [r.status, r.headers.get('content-type').slice(0, 15)]), urls.map(() => [200, 'text/javascript']));
    assert.match(got[0].headers.get('cache-control'), /immutable/); assert.equal((await Promise.all(got.map((r) => r.text()))).join('').trimStart(), code + '//1');
    const whole = await fetch(new URL('index.html', s.url)); assert.ok((await whole.text()).includes(code), 'the whole page is still there under its name'); assert.notEqual(whole.headers.get('etag'), first.headers.get('etag'));
    assert.equal((await fetch(s.url, { headers: { 'If-None-Match': first.headers.get('etag') } })).status, 304);
    for (const u of [urls[0].replace('/0.js', '/9.js'), urls[0].replace(/page\/./, 'page/_-').replace(/(page\/.{22})./, '$1')]) assert.equal((await fetch(new URL(u, s.url))).status, 404, u);
    fs.writeFileSync(name, page('//22')); assert.equal((await fetch(new URL(urls[0], s.url))).status, 404, 'half of the old page and half of the new one never meet');
    assert.notEqual((await fetch(s.url)).headers.get('etag'), first.headers.get('etag'));
  })().finally(() => fs.writeFileSync(name, was));
});
