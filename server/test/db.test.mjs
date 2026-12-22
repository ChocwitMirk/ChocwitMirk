import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openDb, start, stop, LATEST } from '../src/db/index.mjs';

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
