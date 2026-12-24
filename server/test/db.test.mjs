import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { FLUSH_MS, openDb, start, stop, LATEST } from '../src/db/index.mjs';

const tmp = (t) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'll-db-')); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const mem = (t) => { const db = openDb(':memory:'); t.after(() => db.close()); return db; };
const hero = (accountId, name = 'Bob') => ({ accountId, name, vocation: 'knight', level: 8, xp: 4200, area: 'rookgaard', x: 1.5, y: 2, z: -3, hp: 135, mana: 70, look: { skin: '#ffcc99' }, data: { inv: { gold: 5 } } });

test('a new file gets every migration and keeps its data when opened again', async (t) => {
  const file = path.join(tmp(t), 'deep/world.db');
  let db = openDb(file);
  db.accounts.create({ name: 'CM', passHash: 'x' });
  await db.close();
  db = openDb(file);
  assert.equal(db.accounts.byName('cm').name, 'CM');
  await db.close();
  const raw = new DatabaseSync(file);
  assert.equal(raw.prepare('SELECT version FROM schema_version').get().version, LATEST);
  assert.equal(raw.prepare('PRAGMA journal_mode').get().journal_mode, 'wal');
  raw.exec('UPDATE schema_version SET version = 999'); raw.close();
  assert.throws(() => openDb(file), /newer than this server/);
});

test('account names are unique whatever the capitals, and SQL in a name is only a name', (t) => {
  const db = mem(t);
  db.accounts.create({ name: 'Bob', passHash: 'x' });
  assert.throws(() => db.accounts.create({ name: 'BOB', passHash: 'y' }), { code: 'name_taken' });
  const evil = "x'); DROP TABLE accounts; --";
  db.accounts.create({ name: evil, passHash: 'x' });
  assert.equal(db.accounts.byName(evil).name, evil);
  assert.equal(db.accounts.byName("' OR 1=1 --"), null);
  assert.equal(db.accounts.count(), 2);
});

test('logins expire, end on a ban, and the token itself is not in the file', async (t) => {
  const file = path.join(tmp(t), 'world.db'), db = openDb(file);
  const a = db.accounts.create({ name: 'Bob', passHash: 'x' });
  db.sessions.create({ token: 'secret-token', accountId: a.id, expiresAt: Date.now() + 1000 });
  db.sessions.create({ token: 'old', accountId: a.id, expiresAt: Date.now() - 1 });
  assert.equal(db.sessions.get('secret-token').accountId, a.id);
  assert.equal(db.sessions.get('old'), null);
  assert.equal(db.sessions.get(undefined), null);
  assert.equal(db.sessions.prune(), 1);
  const raw = new DatabaseSync(file);
  assert.notEqual(raw.prepare('SELECT token FROM sessions').get().token, 'secret-token'); raw.close();
  db.accounts.ban(a.id, Date.now() + 1e6, 'cheating');
  assert.equal(db.sessions.get('secret-token'), null);
  assert.equal(db.accounts.byId(a.id).banReason, 'cheating');
  db.accounts.unban(a.id);
  assert.equal(db.accounts.byId(a.id).bannedUntil, null);
  await db.close();
});

test('characters save and load whole, and an old copy never overwrites a newer one', (t) => {
  const db = mem(t), a = db.accounts.create({ name: 'Bob', passHash: 'x' });
  const c = db.characters.create(hero(a.id)), stale = db.characters.byId(c.id);
  c.x = 9.25; c.data.inv.gold = 1; c.level = 9;
  assert.equal(db.characters.save(c), true);
  assert.equal(db.characters.save(c), true, 'the same copy can be saved again');
  stale.data.inv.gold = 1000;
  assert.equal(db.characters.save(stale), false);
  const back = db.characters.byId(c.id);
  assert.deepEqual([back.x, back.level, back.data.inv.gold, back.rev], [9.25, 9, 1, 2]);
  assert.throws(() => db.characters.save({ ...c, x: NaN }), /not a number/);
  assert.deepEqual(Object.keys(db.characters.listForAccount(a.id)[0]), ['id', 'name', 'vocation', 'level', 'area', 'lastSeen']);
});

test('saving several characters is all or nothing', (t) => {
  const db = mem(t), a = db.accounts.create({ name: 'Bob', passHash: 'x' });
  const one = db.characters.create(hero(a.id, 'One')), two = db.characters.create(hero(a.id, 'Two'));
  one.xp = 5000; two.rev = 77;
  assert.throws(() => db.characters.saveMany([one, two]), /nothing saved/);
  assert.equal(db.characters.byId(one.id).xp, 4200);
  two.rev = 0;
  db.characters.saveMany([one, two]);
  assert.equal(db.characters.byId(one.id).xp, 5000);
});

test('a deleted character is gone from every lookup and its name is free', (t) => {
  const db = mem(t), a = db.accounts.create({ name: 'Bob', passHash: 'x' });
  const c = db.characters.create(hero(a.id));
  assert.throws(() => db.characters.create(hero(a.id, 'BOB')), { code: 'name_taken' });
  assert.equal(db.characters.remove(c.id), true);
  assert.equal(db.characters.remove(c.id), false);
  assert.equal(db.characters.byId(c.id), null);
  assert.equal(db.characters.save(c), false);
  assert.equal(db.characters.countForAccount(a.id), 0);
  db.characters.create(hero(a.id));
});

test('buildings, sleepers, small values and the log', (t) => {
  const db = mem(t), a = db.accounts.create({ name: 'Bob', passHash: 'x' }), c = db.characters.create(hero(a.id));
  const o = db.worldObjects.create({ area: 'rookgaard', kind: 'wall', ownerId: c.id, data: { hp: 5 } });
  db.worldObjects.update(o, { hp: 4 });
  assert.equal(db.worldObjects.forArea('rookgaard')[0].data.hp, 4);
  assert.equal(db.worldObjects.remove(o), true);
  db.sleepers.put({ characterId: c.id, area: 'rookgaard', x: 1, y: 2, z: 3 });
  db.sleepers.put({ characterId: c.id, area: 'island', x: 1, y: 2, z: 3 });
  assert.equal(db.sleepers.get(c.id).area, 'island');
  db.kv.set('clock', { day: 3 }); db.kv.set('clock', { day: 4 });
  assert.deepEqual(db.kv.get('clock'), { day: 4 });
  assert.equal(db.kv.get('nothing', 7), 7);
  db.audit.add('login', { accountId: a.id, detail: { ip: '::1' } });
  assert.deepEqual(db.audit.recent(1)[0].detail, { ip: '::1' });
});

test('start opens the file from the settings, backups work while running and old ones go', async (t) => {
  const dir = tmp(t), log = { info() {}, warn() {}, error(...a) { throw new Error(a.join(' ')); } };
  const ctx = { log, config: { dir, database: { file: 'data/world.db', backups_to_keep: '2' } } };
  await start(ctx);
  ctx.db.accounts.create({ name: 'Bob', passHash: 'x' });
  const made = [];
  for (let i = 0; i < 4; i++) { made.push(await ctx.db.backup()); await new Promise((r) => setTimeout(r, 3)); }
  assert.deepEqual(fs.readdirSync(path.join(dir, 'data/backups')).sort(), made.slice(-2).map((f) => path.basename(f)));
  const copy = openDb(made[3]);
  assert.equal(copy.accounts.byName('bob').name, 'Bob');
  await copy.close();
  await stop(ctx);
});

const quiet = { info() {}, warn() {}, error() {} };
test('a server that runs for months clears its old logins and log lines every hour, not only at a start (L38)', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const dir = tmp(t), ctx = { log: quiet, config: { dir, database: { file: 'world.db', backup_every_minutes: '100000' } } }, DAY = 86400000;
  await start(ctx); t.after(() => stop(ctx));
  const { db } = ctx, a = db.accounts.create({ name: 'Bob', passHash: 'x' });
  for (const kind of ['old', 'new']) db.audit.add(kind);
  db.sessions.create({ token: 'old', accountId: a.id, expiresAt: Date.now() - 1 });
  const raw = new DatabaseSync(path.join(dir, 'world.db')), count = (what) => raw.prepare(`SELECT COUNT(*) AS n FROM ${what}`).get().n;
  raw.prepare("UPDATE audit_log SET at = ? WHERE kind = 'old'").run(Date.now() - 91 * DAY); raw.prepare("UPDATE audit_log SET at = ? WHERE kind = 'new'").run(Date.now() - 89 * DAY);
  assert.deepEqual([count('audit_log'), count('sessions')], [2, 1]);
  t.mock.timers.tick(3600_000);
  assert.deepEqual([db.audit.recent().map((x) => x.kind), count('sessions')], [['new'], 0]);
  raw.close();
});

test('half a copy left by a crash goes with the next backup, and nothing else does (L38)', async (t) => {
  const dir = tmp(t), db = openDb(path.join(dir, 'world.db')), folder = path.join(dir, 'backups'), half = 'world-2026-01-02T03-04-05-678Z.db.part', mine = ['notes.part', 'world-mine.db.part'];
  t.after(() => db.close());
  fs.mkdirSync(folder); for (const f of [half, half + '-journal', ...mine]) fs.writeFileSync(path.join(folder, f), 'x');
  const made = path.basename(await db.backup());
  assert.deepEqual(fs.readdirSync(folder).sort(), [...mine, made].sort());
});
test('going back to a copy: the old database is kept, and old logins stop working', async (t) => {
  const dir = tmp(t), file = path.join(dir, 'world.db');
  let db = openDb(file);
  const bob = db.accounts.create({ name: 'Bob', passHash: 'x' });
  db.sessions.create({ token: 'old', accountId: bob.id, expiresAt: Date.now() + 1e6 });
  await db.backup();
  db.accounts.create({ name: 'Later', passHash: 'x' });
  const [copy] = db.backups();
  assert.ok(Math.abs(copy.at - Date.now()) < 5000 && copy.size > 1000);
  db.restoreNext(copy);
  assert.ok(db.accounts.byName('Later'), 'nothing changes until the next start');
  await db.close();
  const said = [];
  db = openDb(file, { log: { ...quiet, warn: (m) => said.push(m) } });
  assert.deepEqual([!!db.accounts.byName('Bob'), db.accounts.byName('Later'), db.sessions.get('old')], [true, null, null]);
  await db.close();
  assert.match(said[0], /world-replaced-/);
  const kept = fs.readdirSync(dir).filter((f) => /^world-replaced-.*\.db$/.test(f));
  assert.equal(kept.length, 1); assert.ok(!fs.existsSync(path.join(dir, 'restore.db')));
  db = openDb(path.join(dir, kept[0])); assert.ok(db.accounts.byName('Later')); await db.close();
  db = openDb(file); assert.ok(db.accounts.byName('Bob'), 'only once'); await db.close();
});

test('a server that crashed: its newest changes go aside with it, not into the copy', async (t) => {
  const dir = tmp(t), file = path.join(dir, 'world.db'), live = path.join(dir, 'live'); fs.mkdirSync(live);
  const db = openDb(file); db.accounts.create({ name: 'Bob', passHash: 'x' }); await db.backup();
  db.accounts.create({ name: 'Later', passHash: 'x' });
  for (const f of ['world.db', 'world.db-wal']) fs.copyFileSync(path.join(dir, f), path.join(live, f));   // as after pulling the plug
  fs.copyFileSync(db.backups()[0].file, path.join(live, 'restore.db')); await db.close();
  const again = openDb(path.join(live, 'world.db'));
  assert.deepEqual([!!again.accounts.byName('Bob'), again.accounts.byName('Later')], [true, null]); await again.close();
  const old = openDb(path.join(live, fs.readdirSync(live).find((f) => /^world-replaced-.*\.db$/.test(f))));
  assert.ok(old.accounts.byName('Later')); await old.close();
});

test('damage: the server says what to do, a bad restore.db changes nothing, and bad copies push no good ones out', async (t) => {
  const dir = tmp(t), file = path.join(dir, 'world.db'), restore = path.join(dir, 'restore.db');
  let db = openDb(file);
  for (let i = 0; i < 300; i++) db.accounts.create({ name: 'Bob' + i, passHash: 'x'.repeat(200) });
  const good = await db.backup(); await db.close();
  const spoil = (f) => { const b = fs.readFileSync(f); for (let at = 4096; at < b.length; at += 4096) b.fill(0xa5, at, at + 200); fs.writeFileSync(f, b); };
  spoil(file);
  assert.throws(() => openDb(file), /is damaged\. .*restore\.db/s);
  fs.writeFileSync(restore, 'not a database at all, just some words');
  const before = fs.readFileSync(file);
  assert.throws(() => openDb(file), /Nothing was changed/); assert.deepEqual(fs.readFileSync(file), before);
  fs.copyFileSync(good, restore); spoil(restore); assert.throws(() => openDb(file), /Nothing was changed/);
  new DatabaseSync(path.join(dir, 'other.db')).exec('CREATE TABLE a (b)'); fs.copyFileSync(path.join(dir, 'other.db'), restore);
  assert.throws(() => openDb(file), /not a database of this server/);
  fs.copyFileSync(good, restore); db = openDb(file, { backupsToKeep: 1 }); assert.equal(db.accounts.count(), 300);
  // it goes bad while it's running
  const raw = new DatabaseSync(file); raw.exec('PRAGMA wal_checkpoint(TRUNCATE)'); raw.close(); spoil(file);
  await assert.rejects(db.backup()); assert.deepEqual(db.backups().map((b) => b.file), [good]);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'backups')), [path.basename(good)], 'nothing half done is left');
  await db.close();
});

test('the last copy of each day stays for two weeks', async (t) => {
  const dir = tmp(t), db = openDb(path.join(dir, 'world.db')), folder = path.join(dir, 'backups'); fs.mkdirSync(folder);
  const noon = new Date(); noon.setHours(12, 0, 0, 0);
  for (let d = 1; d <= 20; d++) for (const h of [0, 3]) { const at = new Date(+noon - d * 86400e3 + h * 3600e3); fs.writeFileSync(path.join(folder, `world-${at.toISOString().replace(/[:.]/g, '-')}.db`), ''); }
  fs.writeFileSync(path.join(folder, 'mine.db'), '');
  await db.backup(); await db.close();
  const left = openDb(path.join(dir, 'world.db'), { backupsToKeep: 1 }); await left.backup();
  const days = left.backups().map((b) => new Date(b.at).toDateString());
  assert.equal(new Set(days).size, 14); assert.equal(days.length, 14);
  assert.ok(left.backups().slice(1).every((b) => new Date(b.at).getHours() >= 14), 'the last of the day');
  assert.ok(fs.existsSync(path.join(folder, 'mine.db')), 'only our own are deleted'); await left.close();
});

test('a start makes a copy when the last one is old', async (t) => {
  const dir = tmp(t), ctx = () => ({ log: quiet, config: { dir, database: { file: 'world.db' } } }), folder = path.join(dir, 'backups');
  let c = ctx(); await start(c); await stop(c); assert.equal(fs.readdirSync(folder).length, 1);
  c = ctx(); await start(c); await stop(c); assert.equal(fs.readdirSync(folder).length, 1, 'that one is new enough');
  const [name] = fs.readdirSync(folder); fs.renameSync(path.join(folder, name), path.join(folder, 'world-2026-01-02T03-04-05-678Z.db'));
  c = ctx(); await start(c); await stop(c); assert.equal(fs.readdirSync(folder).length, 2);
});

test('a transaction inside another: when only the inner one fails, only that is undone', () => {
  const db = openDb(':memory:');
  db.transaction(() => {
    db.kv.set('outer', 1);
    assert.throws(() => db.transaction(() => { db.kv.set('inner', 1); throw new Error('no'); }), /no/);
    db.transaction(() => db.kv.set('second', 1));
  });
  assert.deepEqual(['outer', 'inner', 'second'].map((k) => db.kv.get(k)), [1, null, 1]);
  assert.throws(() => db.transaction(() => { db.transaction(() => db.kv.set('third', 1)); throw new Error('no'); }), /no/);
  assert.equal(db.kv.get('third'), null);
  return db.close();
});

test('what was saved goes to the disk within a second or so, and the game does not wait for it (L62)', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-disk-')), file = path.join(dir, 'world.db'), { open } = fs.promises, synced = [];
  // a disk that takes its time, and says what it had to write
  fs.promises.open = async (name, how) => {
    const f = await open(name, how), { sync } = f;
    f.sync = async () => { const had = fs.readFileSync(name); await new Promise((r) => setTimeout(r, 300)); await sync.call(f); synced.push({ name, how, had }); };
    return f;
  };
  t.after(() => { fs.promises.open = open; fs.rmSync(dir, { recursive: true, force: true }); });
  const db = openDb(file), until = async (fn) => { for (let i = 0; i < 300; i++) { if (fn()) return; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened'); };
  db.kv.set('gold', 'the first thing saved');
  const from = Date.now();
  await until(() => synced.length);
  assert.ok(Date.now() - from < FLUSH_MS + 1500, `${Date.now() - from} ms`);
  assert.deepEqual([synced[0].name, synced[0].how], [`${file}-wal`, 'r+']);
  assert.ok(synced[0].had.includes('the first thing saved'));
  await new Promise((r) => setTimeout(r, FLUSH_MS * 1.6));
  assert.equal(synced.length, 1, 'nothing new, nothing to do');
  // saved while the disk is still busy: that goes with the next one
  const busy = db.flush();
  db.kv.set('gold', 'second'); const going = db.flush();
  const t0 = performance.now(); db.kv.set('gold', 'the third thing saved'); assert.ok(performance.now() - t0 < 200, 'a save does not wait for the disk');
  await Promise.all([busy, going]);
  await until(() => synced.some((s) => s.had.includes('the third thing saved')));
  db.kv.set('gold', 'the last'); void db.flush();
  await db.close();
  assert.deepEqual(fs.readdirSync(dir), ['world.db'], 'closed for good: SQLite could tidy up');
});
