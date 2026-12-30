import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { checkPassword, routes } from '../src/accounts.mjs';
import { start, stop, command } from '../src/admin.mjs';

function server(t, admins = []) {
  const logged = [], log = { info: (m) => logged.push(m), warn: (m) => logged.push(m), error: (m, e) => logged.push(`ERROR ${m} ${e}`) };
  const events = createEvents(log), input = new PassThrough();
  const ctx = { db: openDb(':memory:'), config: { server: {}, admin: { accounts: admins } }, players: new Map(), log, ...events, shutdown() { ctx.down = (ctx.down || 0) + 1; } };
  let id = 1;
  const player = (accountName, name) => {
    const account = ctx.db.accounts.byName(accountName) || ctx.db.accounts.create({ name: accountName, passHash: 'x' });
    const character = ctx.db.characters.create({ accountId: account.id, name, vocation: 'knight', level: 8, xp: 4200, area: 'rookgaard', x: 0, y: 0, z: 0, hp: 1, mana: 1 });
    const s = { id: id++, ip: '1.2.3.4', account, character, sent: [], closed: null, send(m) { s.sent.push(m); }, close(code, message) { s.closed = message; ctx.players.delete(character.id); } };
    ctx.players.set(character.id, s);
    return s;
  };
  t.after(() => { stop(ctx); ctx.db.close(); });
  return { ctx, logged, input, player, run: (line) => command(line, ctx), begin: () => start(ctx, input) };
}
const settle = () => new Promise((r) => setTimeout(r, 20));

test('typed in the window: players, say, kick with a name that has spaces', async (t) => {
  const { ctx, logged, input, player, begin } = server(t); begin();
  const bob = player('bobacc', 'Bob the Brave'), al = player('alacc', 'Al');
  input.write('players\n\nsay hello  all\nkick bob the brave being rude\nnonsense\nconstructor\n'); await settle();
  assert.match(logged[0], /2 online:\nBob the Brave \(level 8 knight, account bobacc, 1\.2\.3\.4\)/);
  assert.deepEqual(al.sent, [{ t: 'sys', kind: 'warn', text: 'Server: hello all' }]);
  assert.equal(bob.sent.at(-1).t, 'kick');
  assert.match(bob.closed, /Reason: being rude/);
  assert.equal(al.closed, null);
  assert.match(logged.at(-1), /no command "constructor"/);
});

test('ban by character, for a time, disconnects them; unban lifts it', async (t) => {
  const { ctx, player, run, begin } = server(t); begin();
  const bob = player('bobacc', 'Bob the Brave');
  assert.equal(await run('ban Bob the Brave 7d speed hack'), 'Banned the account bobacc for 7 days. To lift it: unban @bobacc');
  const a = ctx.db.accounts.byName('bobacc');
  assert.ok(Math.abs(a.bannedUntil - Date.now() - 7 * 86_400_000) < 5000);
  assert.equal(a.banReason, 'speed hack');
  assert.match(bob.closed, /banned until .* Reason: speed hack/);
  assert.match(await run('unban @bobacc'), /can log in again/);
  assert.equal(ctx.db.accounts.byName('bobacc').bannedUntil, null);
  assert.match(await run('unban @bobacc'), /isn't banned/);
  assert.match(await run('ban @bobacc'), /for good/);
  assert.match(await run('ban nobody'), /no character or account/);
  assert.equal(ctx.db.audit.recent(10).filter((x) => x.kind === 'admin').length, 3);
});

test('a time written another way is no ban for good, and what isn\'t a command says what to do (L115)', async (t) => {
  const { ctx, player, run, begin } = server(t); begin();
  const bob = player('bobacc', 'Bob'), left = () => Math.round((ctx.db.accounts.byName('bobacc').bannedUntil - Date.now()) / 60_000);
  for (const [words, minutes, reason] of [['2 h rude', 120, 'rude'], ['2 hours', 120, null], ['45 min', 45, null], ['1day too loud', 1440, 'too loud'], ['30m 2 loud', 30, '2 loud']]) {
    assert.match(await run(`ban Bob ${words}`), /^Banned the account bobacc for \d+ (minute|hour|day)s?\. To lift it: unban @bobacc$/, words);
    assert.equal(left(), minutes, words); assert.equal(ctx.db.accounts.byName('bobacc').banReason, reason, words);
  }
  assert.match(bob.closed, /UTC \(2 more hours\)\. Reason: rude/);
  await run('unban Bob'); assert.match(await run('ban Bob 2 weeks'), /How long is "2"/); assert.equal(ctx.db.accounts.byName('bobacc').bannedUntil, null);
  assert.match(await run('password bluedragon'), /server\.ini/); assert.match(await run('stop'), /shutdown/); assert.match(await run('who'), /players/); assert.equal(ctx.down, undefined);
});

test('a name that means two people is not guessed at', async (t) => {
  const { ctx, player, run, begin } = server(t); begin();
  player('Bob', 'Alice'); player('Carol', 'Bob');
  assert.match(await run('ban Bob'), /Write @Bob for the account, or @Carol/);
  assert.equal(ctx.db.accounts.byName('Bob').bannedUntil, null);
  assert.match(await run('ban @Bob'), /account Bob/);
});

test('only accounts in server.ini are admins in chat, and what they can do there is limited', async (t) => {
  const { ctx, player, begin } = server(t, ['CM']);
  const cm = player('cm', 'Boss'), old = player('exadmin', 'Old'), eve = player('eve', 'Eve');
  ctx.db.accounts.setAdmin(old.account.id, true);
  begin();
  assert.equal(ctx.admin.chat(eve, '/kick Boss'), false);
  assert.equal(ctx.admin.chat(old, '/kick Boss'), false, 'taken out of server.ini');
  assert.equal(ctx.admin.chat(cm, 'hello'), false);
  assert.equal(ctx.admin.chat(cm, '/online'), false);
  assert.equal(ctx.admin.chat(cm, '/kick eve'), true); await settle();
  assert.ok(eve.closed);
  assert.equal(cm.sent.at(-1).text, 'Kicked Eve.');
  ctx.admin.chat(cm, '/account eve newpassword'); ctx.admin.chat(cm, '/ban @cm'); await settle();
  assert.equal(ctx.db.accounts.byName('eve').passHash, 'x');
  assert.match(cm.sent.at(-1).text, /only be banned from the server window/);
  ctx.admin.chat(cm, '/players'); await settle();
  assert.ok(!cm.sent.some((m) => /1\.2\.3\.4/.test(m.text)), 'no addresses in the game');
});

test('an admin name nobody has yet can only be made in the window', async (t) => {
  const { ctx, logged, run, begin } = server(t, ['Boss']); begin();
  assert.match(logged[0], /account Boss <password>/);
  await assert.rejects(routes[0].handler({ ip: '1.1.1.1' }, { account: 'boss', password: 'correct horse' }, ctx), { code: 'name_taken' });
  assert.equal(await run('account Boss secretpass'), 'Made the account Boss. It may use the admin commands.');
  assert.ok(!logged.some((l) => /If it isn't yours/.test(l)), 'the host made it just now');
  assert.equal(ctx.db.accounts.byName('boss').isAdmin, true);
  ctx.db.sessions.create({ token: 't', accountId: ctx.db.accounts.byName('boss').id, expiresAt: Date.now() + 1e6 });
  assert.match(await run('account boss otherpass1'), /new password/);
  assert.equal(ctx.db.sessions.get('t'), null);
  assert.equal(await checkPassword('otherpass1', ctx.db.accounts.byName('boss').passHash), true);
  assert.ok(!JSON.stringify([ctx.db.audit.recent(9), logged]).match(/secretpass|otherpass/), 'passwords are not kept in the log');
});

test('a new password for a friend who only knows the character\'s name: no empty account of that name (L257)', async (t) => {
  const { ctx, player, run, begin } = server(t); begin();
  player('bobacc', 'Bob the Brave'); player('doracc', 'Dora'); player('Cid', 'Cid');
  assert.match(await run('account Dora newpass123'), /Dora is a character of the account doracc\. For a new password write: account doracc <password>.*@Dora/);
  assert.match(await run('account bob the brave newpass123'), /Bob the Brave is a character of the account bobacc\./);
  assert.equal(ctx.db.accounts.byName('Dora'), null); assert.equal(ctx.db.accounts.byName('bob'), null);
  assert.match(await run('account cid newpass123'), /The account Cid has a new password/, 'account and character of one name');
  assert.match(await run('account bobacc newpass123'), /new password/);
  assert.match(await run('account @Dora newpass123'), /Made the account Dora\./, 'if that is what the host wants');
  assert.match(await run('account'), /^Write: account/);
});

test('save, and shutdown now, later and cancelled', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { ctx, player, run, begin } = server(t); begin();
  const bob = player('bobacc', 'Bob');
  let saves = 0; ctx.on('save', async () => { saves++; });
  assert.equal(await run('save'), 'Saved 1 player.'); assert.equal(saves, 1);
  await run('shutdown 2');
  t.mock.timers.tick(60_000);
  assert.deepEqual(bob.sent.map((m) => m.text), ['Server: The server shuts down in 2 minutes.', 'Server: The server shuts down in 1 minute.']);
  await run('shutdown cancel'); t.mock.timers.tick(300_000); await new Promise(setImmediate);
  assert.equal(ctx.down, undefined);
  await run('shutdown 1'); t.mock.timers.tick(60_000); await new Promise(setImmediate); await new Promise(setImmediate);
  assert.equal(ctx.down, 1);
  assert.match(await run('shutdown soon'), /Write:/);
});

test('the server starts where nothing can be typed', (t) => {
  const { ctx, logged } = server(t);
  start(ctx, null);
  assert.match(logged.join('\n'), /can't be typed/);
});

test('backup, backups and restore: only in the window, and only after a yes', async (t) => {
  const { ctx, player, run, begin } = server(t, ['boss']); const boss = player('boss', 'Boss'); begin();
  for (const c of ['backup', 'backups', 'restore 1']) assert.match(await command(c, ctx, boss), /no command/);
  assert.match(await run('backups'), /no copies yet/); assert.match(await run('restore 1'), /no copy 1/);
  await ctx.db.close();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-adm-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  ctx.db = openDb(path.join(dir, 'world.db'));
  assert.match(await run('backup'), /copied to .*backups/); await settle(); await run('backup');
  const list = await run('backups'); assert.match(list, /^1: .*MB\)\n2: .*restore <number>$/s);
  assert.match(await run('restore'), /Which one/); assert.match(await run('restore 2 yes'), /First type: restore 2/);
  const second = ctx.db.backups()[1];
  assert.match(await run('restore 2'), /type: restore 2 yes/); assert.match(await run('restore 1 yes'), /First type/);
  assert.ok(!fs.existsSync(path.join(dir, 'restore.db')) && !ctx.down);
  await settle(); await run('backup');   // now it's number 3, but it's still the one that was asked about
  assert.match(await run('restore 2 yes'), /Start the server again/); await settle();
  assert.deepEqual(fs.readFileSync(path.join(dir, 'restore.db')), fs.readFileSync(second.file)); assert.equal(ctx.down, 1);
});
