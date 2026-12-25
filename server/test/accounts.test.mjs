import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db/index.mjs';
import { start, routes, requireAccount, addressKey, Limiter, hashPassword, checkPassword } from '../src/accounts.mjs';

function server(t, config = {}) {
  const ctx = { db: openDb(':memory:'), config: { server: config } };
  t.after(() => ctx.db.close());
  const call = async (path, body, { ip = '10.0.0.1', token } = {}) => routes.find((r) => r.path === path).handler({ ip, token }, body, ctx);
  return { ctx, call };
}
const bob = { account: 'Bob_1', password: 'correct horse' };

test('register, log in, use the token, log out', async (t) => {
  const { ctx, call } = server(t);
  assert.deepEqual(await call('/api/register', bob), { status: 200, json: { ok: true } });
  const saved = ctx.db.accounts.byName('bob_1');
  assert.match(saved.passHash, /^scrypt\$\d+\$8\$3\$/);
  assert.ok(!saved.passHash.includes(bob.password));
  const { json } = await call('/api/login', { ...bob, account: 'BOB_1' });
  assert.deepEqual(json.characters, []);
  assert.equal(Buffer.from(json.token, 'base64url').length, 32);
  assert.equal(requireAccount({ token: json.token }, ctx).name, 'Bob_1');
  await call('/api/logout', null, { token: json.token });
  assert.throws(() => requireAccount({ token: json.token }, ctx), { status: 401, code: 'bad_token' });
  assert.throws(() => requireAccount({}, ctx), { code: 'bad_token' });
});

test('bad names, passwords and shapes are refused', async (t) => {
  const { call } = server(t);
  for (const b of [null, [], {}, { ...bob, account: 'ab' }, { ...bob, account: 'a b c' }, { ...bob, account: ['Bob'] }, { ...bob, account: "x'--" },
    { ...bob, password: 'short' }, { ...bob, password: 'x'.repeat(73) }, { ...bob, password: 12345678 }, { ...bob, email: 'nope' }, { account: 'samesame', password: 'SameSame' }]) {
    await assert.rejects(call('/api/register', b), { status: 400, code: 'bad_request' }, JSON.stringify(b));
  }
  await assert.rejects(call('/api/login', { account: { $gt: '' }, password: 'x' }), { code: 'bad_request' });
});

test('a taken name is refused, even when two register at the same moment', async (t) => {
  const { ctx, call } = server(t);
  const r = await Promise.allSettled([call('/api/register', bob), call('/api/register', { ...bob, account: 'BOB_1' })]);
  assert.deepEqual(r.map((x) => x.status).sort(), ['fulfilled', 'rejected']);
  assert.equal(r.find((x) => x.reason).reason.code, 'name_taken');
  assert.equal(ctx.db.accounts.count(), 1);
});

test('asking for taken names runs out, so nobody can list who plays here', async (t) => {
  const { call } = server(t);
  await call('/api/register', bob, { ip: '10.0.0.9' });
  for (let i = 0; i < 40; i++) await assert.rejects(call('/api/register', bob), { code: 'name_taken' }, String(i));
  await assert.rejects(call('/api/register', bob), { code: 'too_many_tries' });
});

test('5 failed logins a minute per address, also when sent all at once, and the right ones do not count', async (t) => {
  const { call } = server(t);
  await call('/api/register', bob);
  for (let i = 0; i < 7; i++) await call('/api/login', bob);
  const wrong = await Promise.allSettled(Array.from({ length: 8 }, (_, i) => call('/api/login', { account: i % 2 ? bob.account : 'nobody', password: 'wrong password' })));
  const codes = wrong.map((x) => x.reason.code);
  assert.equal(codes.filter((c) => c === 'bad_login').length, 5);
  assert.equal(codes.filter((c) => c === 'too_many_tries').length, 3);
  assert.equal(new Set(wrong.filter((x) => x.reason.code === 'bad_login').map((x) => x.reason.message)).size, 1, 'same words whether the account exists or not');
  await assert.rejects(call('/api/login', bob), { status: 429 });
  await call('/api/login', bob, { ip: '10.0.0.2' });
});

test('banned accounts are refused, but only told so with the right password', async (t) => {
  const { ctx, call } = server(t);
  await call('/api/register', bob);
  const { json } = await call('/api/login', bob), a = ctx.db.accounts.byName('Bob_1');
  ctx.db.accounts.ban(a.id, Date.now() + 86_400_000, 'speed hack');
  assert.throws(() => requireAccount({ token: json.token }, ctx), { code: 'bad_token' });
  await assert.rejects(call('/api/login', bob), { status: 403, code: 'banned', message: /speed hack/ });
  await assert.rejects(call('/api/login', { ...bob, password: 'wrong password' }), { code: 'bad_login' });
  ctx.db.accounts.ban(a.id, Date.now() - 1);
  await call('/api/login', bob);
});

test('a join password is needed when the server has one', async (t) => {
  const { call } = server(t, { password: 'friends' });
  await assert.rejects(call('/api/register', bob), { status: 403, code: 'bad_server_password' });
  await call('/api/register', { ...bob, serverPassword: 'friends' });
  await assert.rejects(call('/api/login', { ...bob, serverPassword: 'enemies' }), { code: 'bad_server_password' });
  await call('/api/login', { ...bob, serverPassword: 'friends' });
});

test('a new join password counts for who logged in before it too (L109)', async (t) => {
  const { ctx, call } = server(t, { password: '' }), restart = async (password) => { ctx.config.server.password = password; await start(ctx); };
  await restart('');
  await call('/api/register', bob);
  const { json: { token } } = await call('/api/login', bob), who = () => requireAccount({ token }, ctx).name;
  await restart(''); assert.equal(who(), 'Bob_1');
  await restart('friends'); assert.throws(who, { code: 'bad_token' });
  const again = (await call('/api/login', { ...bob, serverPassword: 'friends' })).json.token;
  await restart('friends'); assert.equal(requireAccount({ token: again }, ctx).name, 'Bob_1', 'the same one changes nothing');
  await restart(''); assert.equal(requireAccount({ token: again }, ctx).name, 'Bob_1', 'nor does taking it away');
  await restart('others'); assert.throws(() => requireAccount({ token: again }, ctx), { code: 'bad_token' });
  assert.ok(!JSON.stringify(ctx.db.kv.get('join_password')).includes('others'), 'kept as a hash');
});

test('limits run out and come back; one IPv6 home is one address', () => {
  const l = new Limiter(2, 1000);
  assert.deepEqual([l.take('a', 0), l.take('a', 1), l.take('a', 2), l.take('b', 2), l.take('a', 1001)], [true, true, false, true, true]);
  l.sweep(5000); assert.equal(l.tries.size, 0);
  assert.equal(addressKey('::ffff:1.2.3.4'), '1.2.3.4');
  assert.equal(addressKey('2001:db8::1'), addressKey('2001:db8:0:0:ffff::2'));
  assert.notEqual(addressKey('2001:db8::1'), addressKey('2001:db8:0:1::1'));
});

test('password hashes: salted, and a flood waits its turn', async () => {
  const [a, b] = await Promise.all([hashPassword('same password'), hashPassword('same password')]);
  assert.notEqual(a, b);
  assert.deepEqual(await Promise.all([checkPassword('same password', a), checkPassword('same passworD', a), checkPassword('x', 'junk')]), [true, false, false]);
  const many = await Promise.allSettled(Array.from({ length: 70 }, () => checkPassword('x', 'scrypt$16384$8$1$AAAA$AAAAAAAAAAAAAAAAAAAAAA==')));
  assert.equal(many.filter((r) => r.reason?.status === 503).length, 7);
});

test('a player changes their password: the old one and every other login stop working, and whoever plays on it is signed out', async (t) => {
  const { ctx, call } = server(t), fresh = 'a new battery staple';
  await call('/api/register', bob); await call('/api/register', { ...bob, account: 'Alice' });
  const mine = (await call('/api/login', bob)).json.token, other = (await call('/api/login', bob)).json.token, alice = (await call('/api/login', { ...bob, account: 'Alice' })).json.token;
  const player = (id) => ({ account: { id }, got: [], send(m) { this.got.push(m.t); }, close(code) { this.closed = code; } });
  const thief = player(ctx.db.accounts.byName('Bob_1').id), her = player(ctx.db.accounts.byName('Alice').id);
  ctx.players = new Map([[1, thief], [2, her]]);
  const change = (body, token = mine) => call('/api/password', body, { token });
  await assert.rejects(change({ password: bob.password, newPassword: fresh }, 'nonsense'), { code: 'bad_token' });
  await assert.rejects(change({ password: 'not my password', newPassword: fresh }), { status: 403, code: 'bad_login' });
  for (const b of [null, {}, { password: bob.password }, { password: bob.password, newPassword: 'short' }, { password: bob.password, newPassword: 'BOB_1' }, { password: bob.password, newPassword: bob.password }, { password: bob.password, newPassword: [fresh] }])
    await assert.rejects(change(b), { status: 400 }, JSON.stringify(b));
  assert.equal(thief.closed, undefined);
  // a login with the old password that is still being checked doesn't slip through
  const [done, late] = await Promise.allSettled([change({ password: bob.password, newPassword: fresh }), new Promise((r) => setTimeout(r, 1)).then(() => call('/api/login', bob))]);
  const { token } = done.value.json;
  if (late.value) assert.throws(() => requireAccount({ token: late.value.json.token }, ctx), { code: 'bad_token' });
  assert.equal(requireAccount({ token }, ctx).name, 'Bob_1');
  for (const old of [mine, other]) assert.throws(() => requireAccount({ token: old }, ctx), { code: 'bad_token' });
  assert.equal(requireAccount({ token: alice }, ctx).name, 'Alice');
  assert.deepEqual([thief.got, thief.closed, her.closed], [['kick'], 4001, undefined]);
  await assert.rejects(call('/api/login', bob), { code: 'bad_login' });
  await call('/api/login', { ...bob, password: fresh });
  // guessing runs out
  for (let i = 0; i < 4; i++) await assert.rejects(change({ password: 'guess number ' + i, newPassword: fresh + i }, token), { code: 'bad_login' });
  await assert.rejects(change({ password: fresh, newPassword: bob.password }, token), { status: 429 });
});
