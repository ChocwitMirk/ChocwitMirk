// M53: sign in through Steam, with a pretend Steam. Real Steam was not asked (handoff/M53.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import * as accounts from '../src/accounts.mjs';
import * as characters from '../src/characters.mjs';
import * as steam from '../src/steam.mjs';
import { openDb } from '../src/db/index.mjs';
import { createHttp } from '../src/http.mjs';
import { parseConfig } from '../src/config.mjs';
import { loadGameModules } from '../shared/game-modules.mjs';

const NS = 'http://specs.openid.net/auth/2.0', ANN = '76561197960287930', BOB = '76561197960287931', game = loadGameModules().modules;
const listen = (s) => new Promise((y) => s.listen(0, '127.0.0.1', () => y(s.address().port)));

/** a Steam of our own: it remembers what it signed, and says yes once */
async function pretendSteam(t) {
  const given = new Set(), S = { asked: 0, mode: 'ok' };
  const web = http.createServer(async (req, res) => {
    let b = ''; for await (const d of req) b += d;
    const f = new URLSearchParams(b); S.asked++;
    if (S.mode === 'down') { res.writeHead(503).end('Service Unavailable'); return; }
    if (S.mode === 'odd') { res.end('<html>hello</html>'); return; }
    if (S.mode === 'moved') { res.writeHead(302, { Location: 'http://127.0.0.1:1/' }).end(); return; }
    const key = f.get('openid.sig'), ok = f.get('openid.mode') === 'check_authentication' && given.has(key + f.get('openid.claimed_id') + f.get('openid.return_to')) && given.delete(key + f.get('openid.claimed_id') + f.get('openid.return_to'));
    res.end(`ns:${NS}\nis_valid:${ok}\n`);
  });
  const port = await listen(web); t.after(() => web.close());
  S.provider = { login: `http://127.0.0.1:${port}/openid/login`, id: `http://127.0.0.1:${port}/openid/id/` };
  let n = 0;
  /** somebody signs in there: the address the browser is sent back to. more: fields changed on the way */
  S.signIn = (url, steamId, more = {}) => {
    const q = new URL(url).searchParams; assert.equal(q.get('openid.mode'), 'checkid_setup'); assert.equal(q.get('openid.ns'), NS); assert.equal(q.get('openid.identity'), `${NS}/identifier_select`);
    const back = q.get('openid.return_to'), id = S.provider.id + steamId, sig = `sig${++n}`; assert.ok(back.startsWith(`${q.get('openid.realm')}/api/steam/back?s=`)); given.add(sig + id + back);
    const f = { ns: NS, mode: 'id_res', op_endpoint: S.provider.login, claimed_id: id, identity: id, return_to: back, response_nonce: `2027-01-02T12:00:0${n % 10}Zabc${n}`, assoc_handle: '1234567890', signed: 'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle', sig, ...more };
    return `${back}&${new URLSearchParams(Object.entries(f).filter(([, v]) => v !== undefined).map(([k, v]) => [`openid.${k}`, v]))}`;
  };
  return S;
}

async function server(t, ini = '', { on = true } = {}) {
  const S = await pretendSteam(t), { config } = parseConfig(ini), db = openDb(':memory:'), said = [], log = { info: (m) => said.push(m), warn: (m) => said.push(m), error: (m, e) => said.push(`ERROR ${m} ${e?.stack}`) };
  const ctx = { config, db, log, game, players: new Map(), protocolVersion: 1 };
  const web = createHttp(ctx, { routes: [...accounts.routes, ...characters.routes, ...steam.routes], gameDir: '/nowhere', version: '0' }), port = await listen(web); t.after(() => web.close());
  const at = `http://127.0.0.1:${port}`; if (on) Object.assign(config.steam, { login: true, address: at, provider: S.provider });
  t.after(() => assert.deepEqual(said.filter((l) => l.startsWith('ERROR')), []));
  /** a browser: it keeps its cookie and doesn't follow by itself */
  const browser = () => {
    const B = { cookie: '' };
    B.ask = async (method, path, body, { token, origin = at, headers = {} } = {}) => {
      const r = await fetch(path.startsWith('http') ? path : at + path, { method, redirect: 'manual', body: body && JSON.stringify(body), headers: { ...(body && { 'Content-Type': 'application/json' }), ...(method === 'POST' && origin && { Origin: origin }), ...(B.cookie && { Cookie: B.cookie }), ...(token && { Authorization: `Bearer ${token}` }), ...headers } });
      const set = r.headers.get('set-cookie'); if (set) { B.set = set; B.cookie = /Max-Age=0/.test(set) ? '' : set.split(';')[0]; }
      return { status: r.status, to: r.headers.get('location'), headers: r.headers, ...await r.json().catch(() => ({})) };
    };
    B.begin = (body = {}, o) => B.ask('POST', '/api/steam/start', body, o);
    /** the whole way: begin, sign in at Steam, come back. Returns what finish says */
    B.through = async (steamId, { start = {}, more, finish = {}, token } = {}) => { const s = await B.begin(start, { token }); assert.equal(s.status, 200, s.message); const b = await B.ask('GET', S.signIn(s.url, steamId, more)); assert.equal(b.status, 303); assert.equal(b.to, `${at}/#steam`); return B.ask('POST', '/api/steam/finish', finish, { token }); };
    return B;
  };
  return { S, ctx, db, at, browser, said };
}

test('the first time: a name, or the account you have by its password once. After that Steam is enough', async (t) => {
  const { browser, db, at } = await server(t), A = browser();
  const first = await A.through(ANN); assert.deepEqual([first.status, first.new, first.token], [200, true, undefined]);
  assert.match(A.set, new RegExp('^ll_steam=[\\w-]{43}; Path=/api/steam; Max-Age=600; HttpOnly; SameSite=Lax$'));
  assert.equal((await A.ask('POST', '/api/steam/finish', { account: 'x' })).status, 400, 'too short a name, and the next try still works');
  const made = await A.ask('POST', '/api/steam/finish', { account: 'Ann_1' }); assert.equal(made.status, 200); assert.ok(made.token); assert.deepEqual(made.characters, []); assert.equal(A.cookie, '');
  assert.deepEqual(db.steam.byId(ANN).hasPassword, false); assert.equal(typeof db.steam.byId(ANN).steamId, 'string');
  const again = await browser().through(ANN); assert.ok(again.token); assert.equal(db.accounts.count(), 1);
  // the one you have
  const B = browser(); await B.ask('POST', '/api/register', { account: 'Bob_1', password: 'a long password' });
  assert.equal((await B.through(BOB)).new, true);
  assert.equal((await B.ask('POST', '/api/steam/finish', { account: 'Bob_1', password: 'another password' })).error, 'bad_login');
  const linked = await B.ask('POST', '/api/steam/finish', { account: 'bob_1', password: 'a long password' }); assert.ok(linked.token);
  assert.equal(db.steam.forAccount(db.accounts.byName('Bob_1').id).steamId, BOB); assert.ok((await browser().ask('POST', '/api/login', { account: 'Bob_1', password: 'a long password' })).token, 'the password goes on working');
  // nobody links a second Steam account to it, or the same one to two
  const C = browser(); await C.through('76561197960287932'); assert.equal((await C.ask('POST', '/api/steam/finish', { account: 'Bob_1', password: 'a long password' })).error, 'steam_linked');
  assert.equal((await C.ask('GET', '/api/info')).steam, at);
});

test('forged answers: nobody gets in, and each sign-in takes one answer only', async (t) => {
  const { browser, S, db } = await server(t), at = S.provider, no = async (more, asked = false) => { const was = S.asked, r = await browser().through(ANN, { more }); assert.equal(r.error, 'steam_no', JSON.stringify(more)); assert.equal(S.asked > was, asked, JSON.stringify(more)); };
  await no({ claimed_id: at.id + BOB, identity: at.id + BOB }, true);                // another SteamID than Steam signed
  await no({ sig: 'made up' }, true);
  await no({ op_endpoint: 'https://steamcommunity.example/openid/login' }); await no({ claimed_id: `https://evil.example/openid/id/${ANN}`, identity: `https://evil.example/openid/id/${ANN}` });
  await no({ claimed_id: at.id + BOB }); await no({ claimed_id: `${at.id}${ANN}/x`, identity: `${at.id}${ANN}/x` }); await no({ claimed_id: `${at.id}103582791429521408`, identity: `${at.id}103582791429521408` });
  await no({ return_to: 'https://evil.example/' }); await no({ signed: 'signed,op_endpoint,return_to,response_nonce,assoc_handle' }); await no({ response_nonce: 'today' }); await no({ mode: 'checkid_setup' }); await no({ ns: undefined });
  assert.throws(() => steam.readAnswer('openid.mode=id_res&openid.mode=cancel', { back: '' }), /twice/);
  // the same answer twice, and the same one for another sign-in
  const A = browser(), s = await A.begin(), answer = S.signIn(s.url, ANN); await A.ask('GET', answer); const asked = S.asked; await A.ask('GET', answer); assert.equal(S.asked, asked); assert.equal((await A.ask('POST', '/api/steam/finish', {})).new, true);
  const s2 = await A.begin(); await A.ask('GET', answer); assert.equal((await A.ask('POST', '/api/steam/finish', {})).error, 'steam_expired', 'the old answer is not for the new one'); assert.ok(s2.url);
  const other = S.signIn(s2.url, BOB, { response_nonce: new URL(answer).searchParams.get('openid.response_nonce') }); await A.ask('GET', other); assert.equal((await A.ask('POST', '/api/steam/finish', {})).error, 'steam_no', 'a moment that was there already');
  assert.equal(db.accounts.count(), 0); assert.ok(db.audit.recent(50).some((r) => r.kind === 'steam_failed')); assert.ok(!JSON.stringify(db.audit.recent(50)).includes(ANN), 'no SteamID in the log');
});

test('only the browser that began: an answer caught by somebody else, or pushed on somebody, is worth nothing', async (t) => {
  const { browser, S, at } = await server(t), A = browser(), thief = browser();
  const s = await A.begin(), answer = S.signIn(s.url, ANN);
  assert.equal((await thief.ask('GET', answer)).to, `${at}/#steam`); assert.equal(S.asked, 0); assert.equal((await thief.ask('POST', '/api/steam/finish', {})).error, 'steam_expired');
  await thief.begin(); await thief.ask('GET', answer); assert.equal(S.asked, 0, 'a cookie of its own doesn\'t help');
  await A.ask('GET', answer); assert.equal((await A.ask('POST', '/api/steam/finish', {})).new, true, 'and the real one still gets in');
  for (const origin of ['https://evil.example', 'null']) { assert.equal((await A.begin({}, { origin })).error, 'steam_address'); assert.equal((await A.ask('POST', '/api/steam/finish', { account: 'Evil_1' }, { origin })).error, 'steam_address'); }
  assert.doesNotMatch(answer + S.signIn((await A.begin()).url, ANN), /Bearer|token/);
});

test('an answer that comes too late, one that was cancelled, and Steam out of reach', async (t) => {
  const { browser, S, said, ctx } = await server(t), A = browser(), now = Date.now;
  const s = await A.begin(); t.mock.method(Date, 'now', () => now() + 11 * 60_000); await A.ask('GET', S.signIn(s.url, ANN)); assert.equal(S.asked, 0); assert.equal((await A.ask('POST', '/api/steam/finish', {})).error, 'steam_expired'); Date.now.mock.restore();
  assert.equal((await A.through(ANN, { more: { mode: 'cancel' } })).error, 'steam_cancelled');
  for (const mode of ['down', 'odd', 'moved']) { S.mode = mode; const r = await A.through(ANN); assert.deepEqual([r.status, r.error], [503, 'steam_down'], mode); assert.match(r.message, /account name and password/); }
  assert.ok(said.some((l) => /could not be asked/.test(l))); assert.ok(!said.join().includes(ANN));
  await A.ask('POST', '/api/register', { account: 'Carl_1', password: 'a long password' }); assert.ok((await A.ask('POST', '/api/login', { account: 'Carl_1', password: 'a long password' })).token, 'a login with a password works meanwhile');
  S.mode = 'ok'; assert.equal((await A.through(ANN)).new, true); void ctx;
});

test('everything a login counts still counts: join password, bans, admins\' names, tries', async (t) => {
  const { browser, db, ctx } = await server(t, '[server]\npassword = open sesame\n[admin]\naccounts = Boss\n'), A = browser();
  assert.equal((await A.begin()).error, 'bad_server_password'); const P = { start: { serverPassword: 'open sesame' } };
  await A.through(ANN, P); assert.equal((await A.ask('POST', '/api/steam/finish', { account: 'boss' })).error, 'name_taken'); assert.ok((await A.ask('POST', '/api/steam/finish', { account: 'Ann_1' })).token);
  const B = browser(); await B.through(BOB, P); assert.equal((await B.ask('POST', '/api/steam/finish', { account: 'ANN_1' })).error, 'name_taken');
  const ann = db.accounts.byName('Ann_1'); db.accounts.ban(ann.id, Date.now() + 1e9, 'rude'); const r = await A.through(ANN, P); assert.equal(r.error, 'banned'); assert.match(r.message, /rude/); assert.equal(r.token, undefined);
  let last; for (let i = 0; i < 25; i++) last = await A.begin(P.start); assert.equal(last.error, 'too_many_tries');
  // five wrong passwords while linking are five wrong logins
  for (let i = 0; i < 5; i++) await B.ask('POST', '/api/steam/finish', { account: 'Ann_1', password: 'wrong password' }); assert.equal((await B.ask('POST', '/api/login', { account: 'Ann_1', password: 'wrong password', serverPassword: 'open sesame' })).error, 'too_many_tries');
  assert.deepEqual(db.audit.recent(99).filter((x) => x.kind === 'login_steam').length, 1); void ctx;
});

test('an account without a password: Steam confirms what needs one, once and only for this account', async (t) => {
  const { browser, db } = await server(t), A = browser(); await A.through(ANN); const { token } = await A.ask('POST', '/api/steam/finish', { account: 'Ann_1' });
  assert.deepEqual(await A.ask('GET', '/api/steam', null, { token }).then(({ linked, hasPassword }) => [linked, hasPassword]), [true, false]);
  const id = db.characters.create({ accountId: db.accounts.byName('Ann_1').id, name: 'Anna', vocation: 'none', level: 1, xp: 0, area: 'island', x: 0, y: 0, z: 0, yaw: 0, hp: 1, mana: 1, look: {}, data: {} }).id;
  const del = (more) => A.ask('DELETE', `/api/characters/${id}`, more, { token });
  assert.equal((await del({ password: 'a long password' })).error, 'bad_login'); assert.equal((await del({ proof: 'x' })).error, 'bad_login'); assert.equal((await del({})).error, 'bad_login');
  assert.equal((await A.begin({ confirm: true })).status, 401, 'not without a login');
  assert.equal((await A.through(BOB, { start: { confirm: true }, token })).error, 'steam_other');
  const { proof, token: none } = await A.through(ANN, { start: { confirm: true }, token }); assert.ok(proof); assert.equal(none, undefined);
  assert.equal((await del({ proof })).ok, true); assert.equal((await A.ask('POST', '/api/password', { newPassword: 'a new password', proof }, { token })).error, 'bad_login', 'once');
  assert.equal((await A.ask('POST', '/api/steam/unlink', { password: 'x' }, { token })).error, 'steam_only');
  const two = await A.through(ANN, { start: { confirm: true }, token }), changed = await A.ask('POST', '/api/password', { newPassword: 'a new password', proof: two.proof }, { token }); assert.ok(changed.token, changed.message);
  assert.equal(db.steam.byId(ANN).hasPassword, true); assert.ok((await A.ask('POST', '/api/login', { account: 'Ann_1', password: 'a new password' })).token);
  assert.equal((await A.ask('POST', '/api/steam/unlink', { password: 'a new password' }, { token: changed.token })).ok, true); assert.equal(db.steam.byId(ANN), null);
});

test('off unless server.ini says so, and only with an address', async (t) => {
  const { browser } = await server(t, '', { on: false }), A = browser(); assert.equal((await A.ask('GET', '/api/info')).steam, undefined);
  for (const [m, p] of [['POST', 'start'], ['GET', 'back'], ['POST', 'finish'], ['POST', 'unlink']]) assert.equal((await A.ask(m, `/api/steam/${p}`, m === 'POST' ? {} : null)).status, 404);
  const said = [], log = { warn: (m) => said.push(m), info() {} }, { config } = parseConfig('[steam]\nlogin = true\n'); steam.start({ config, log }); assert.match(said[0], /address is empty/); assert.equal(steam.steamOn({ config }), false);
  assert.equal(parseConfig('[steam]\nlogin = true\naddress = https://play.example.com/game?x=1\n').config.steam.address, 'https://play.example.com');
  assert.ok(parseConfig('[steam]\nprovider = http://evil.example\n').warnings.length, 'no other Steam from the settings');
});

test('M54: the page shows the button only where it works, and keeps what Steam tells out of every address', async () => {
  const { GAME_PAGE } = await import('../shared/game-modules.mjs'), page = (await import('node:fs')).readFileSync(GAME_PAGE, 'utf8');
  const here = (info, origin, server) => new Function('location', 'window', `return {${page.match(/_steamHere\(\) \{.*?\n/)[0]}}`)({ origin }, { __LL_ONLINE: { server } })._steamHere.call({ info });
  const at = 'https://play.example.com';
  assert.equal(here({ steam: at }, at, 'here'), true); assert.equal(here({}, at, 'here'), false); assert.equal(here(null, at, 'here'), false);
  assert.equal(here({ steam: at }, 'http://192.168.1.5:7171', 'here'), false, 'Steam would send them to another address'); assert.equal(here({ steam: at }, at, 'https://other.example'), false);
  const part = page.slice(page.indexOf('sign in through Steam (M54)'), page.indexOf('// ---------- create an account\n'));
  assert.doesNotMatch(part, /location\.(?:href|assign)[^;]*token|localStorage\.setItem\([^)]*(?:token|proof)/); assert.match(page, /hash === '#steam'\) \{ try \{ history\.replaceState/);
});

test('M51: the table for Steam needs no new version of the database, so an older server still opens it', async () => {
  const { MIGRATIONS } = await import('../src/db/migrations.mjs'), { DatabaseSync } = await import('node:sqlite'), fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-beside-')), file = path.join(dir, 'world.db');
  const old = new DatabaseSync(file); old.exec(MIGRATIONS[0].sql); old.close();   // as server 0.0.252 makes it
  for (let n = 0; n < 2; n++) { const db = openDb(file); assert.ok(!db.steam.byId('1')); db.close(); }
  const raw = new DatabaseSync(file); assert.equal(raw.prepare('SELECT version FROM schema_version').get().version, 1); raw.close(); fs.rmSync(dir, { recursive: true });
});

test('M59: whoever reloads while the server is still asking Steam gets in, and a second window of the same browser is told to press again', async (t) => {
  const { S, browser } = await server(t), A = browser(); await A.begin(); const url = (await A.begin()).url;      // (the second press counts)
  const real = S.provider.login, slow = http.createServer(async (req, res) => { let b = ''; for await (const d of req) b += d; await new Promise((y) => setTimeout(y, 700)); res.end(await (await fetch(real, { method: 'POST', body: b, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })).text()); });
  const at = `http://127.0.0.1:${await listen(slow)}/openid/login`; t.after(() => slow.close());
  const to = S.signIn(url, ANN); S.provider.login = at; const answer = to.replace(encodeURIComponent(real), encodeURIComponent(at));
  const first = A.ask('GET', answer); await new Promise((y) => setTimeout(y, 200));
  assert.equal((await A.ask('GET', answer)).status, 303, 'the reload goes on to the game at once'); assert.equal((await A.ask('POST', '/api/steam/finish', {})).new, true); await first;
  S.provider.login = real; const one = (await A.begin()).url, cookie = A.cookie, two = (await A.begin()).url; assert.notEqual(A.cookie, cookie);
  await A.ask('GET', S.signIn(one, ANN)); assert.equal((await A.ask('POST', '/api/steam/finish', {})).error, 'steam_expired', 'the first window');
  await A.ask('GET', S.signIn(two, ANN)); assert.equal((await A.ask('POST', '/api/steam/finish', {})).new, true, 'the second one');
});

test('M59: what Steam confirmed counts until it worked, and when it ran out the page sends you to Steam again', async () => {
  const { GAME_PAGE } = await import('../shared/game-modules.mjs'), page = (await import('node:fs')).readFileSync(GAME_PAGE, 'utf8');
  const src = page.slice(page.indexOf('  async _sure(f, send, again) {'), page.indexOf('  // ---------- a new password (v0.7.424)')), C = new Function(`return class { ${src} }`)();
  const L = Object.assign(new C(), { proof: 'p', _say: (m) => { L.said = m; } }), no = (code) => () => Promise.reject(Object.assign(new Error('x'), { code })); let asked = 0;
  await assert.rejects(L._sure(null, no('offline'))); assert.equal(L.proof, 'p', 'the line broke: it is still good');
  await assert.rejects(L._sure(null, no('bad_login'), () => { asked++; }), (e) => { e.onward(); return asked === 1 && L.said === 'x'; }); assert.equal(L.proof, null);
  L.proof = 'q'; assert.deepEqual(await L._sure(null, async (w) => w), { proof: 'q' }); assert.equal(L.proof, null); assert.deepEqual(await L._sure({ elements: { password: { value: 'w' } } }, async (w) => w), { password: 'w' });
});
