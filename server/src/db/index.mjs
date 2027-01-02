// The database layer (S02). All SQL lives in this folder, always with ? placeholders. Contract: server/DATABASE.md.
//
// start(ctx) opens the file named in server.ini and puts the functions below on ctx.db:
//   ctx.db.accounts     create, byId, byName, touchLogin, setPassHash, setAdmin, admins, ban, unban, count
//   ctx.db.sessions     create, get, remove, removeForAccount, clear, prune
//   ctx.db.steam        byId, forAccount, link, unlink      (sign in through Steam)
//   ctx.db.characters   create, byId, byName, listForAccount, countForAccount, save, saveMany, remove
//   ctx.db.worldObjects forArea, create, update, remove
//   ctx.db.sleepers     put, get, forArea, remove
//   ctx.db.kv           get, set, remove          (values are stored as JSON)
//   ctx.db.audit        add, recent, prune
//   ctx.db.transaction(fn), ctx.db.flush(), ctx.db.backup(), ctx.db.backups(), ctx.db.restoreNext(copy), ctx.db.close()   (backups.mjs)
// Rows come back with camelCase names, and JSON columns already parsed. Times are unix ms.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync, backup as sqliteBackup } from 'node:sqlite';
import { applyRestore, checkCopy, damage, isDamage, listBackups, newBackupPath, placesFor, planRestore, pruneBackups, sweepParts } from './backups.mjs';
import { BESIDE, MIGRATIONS } from './migrations.mjs';

export const LATEST = MIGRATIONS[MIGRATIONS.length - 1].version;

/** A power cut takes at most what was saved this long before it, and a slow disk's moment. */
export const FLUSH_MS = 1000;

/** Thrown (as `err.code`) when a name is already used. */
export const NAME_TAKEN = 'name_taken';

const CAMEL = new Map();
function camel(k) {
  let c = CAMEL.get(k);
  if (!c) CAMEL.set(k, c = k.replace(/_([a-z])/g, (_, l) => l.toUpperCase()));
  return c;
}
const JSON_COLUMNS = new Set(['look', 'data', 'detail']);
function row(r) {
  if (!r) return null;
  const out = {};
  for (const k of Object.keys(r)) out[camel(k)] = JSON_COLUMNS.has(k) && r[k] != null ? JSON.parse(r[k]) : r[k];
  if ('isAdmin' in out) out.isAdmin = !!out.isAdmin;
  return out;
}
const rows = (list) => list.map(row);

// The table holds a fingerprint of each login token, so a stolen database file or backup can't be used to log in.
const fingerprint = (token) => crypto.createHash('sha256').update(String(token)).digest('base64url');

const isUnique = (e) => e && e.code === 'ERR_SQLITE_ERROR' && /UNIQUE constraint failed: \w+\.name/.test(e.message);
function named(fn) {
  try { return fn(); } catch (e) {
    if (isUnique(e)) throw Object.assign(new Error('That name is already taken.'), { code: NAME_TAKEN });
    throw e;
  }
}

const num = (v, what) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`character ${what} is not a number: ${v}`);
  return v;
};
const int = (v, what) => Math.round(num(v, what));

function migrate(sql, log, copyFirst) {
  const has = sql.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'schema_version'").get();
  let at = has ? sql.prepare('SELECT MAX(version) AS v FROM schema_version').get().v : 0;
  if (at > LATEST) throw new Error(`The database is version ${at}, newer than this server (${LATEST}). Update the server.`);
  if (at && at < LATEST) copyFirst?.();   // a way back, should a new version go wrong
  for (const m of MIGRATIONS) {
    if (m.version <= at) continue;
    sql.exec('BEGIN IMMEDIATE');
    try {
      sql.exec(m.sql);
      sql.prepare('UPDATE schema_version SET version = ?').run(m.version);
      sql.exec('COMMIT');
    } catch (e) { sql.exec('ROLLBACK'); throw e; }
    at = m.version;
    if (log) log.info(`database is now version ${at}`);
  }
  sql.exec(BESIDE);
}

/** Open (or create) a database file. ':memory:' gives a throwaway one for tests. opts: { log, backupsToKeep } */
export function openDb(file, opts = {}) {
  const { log = null, backupsToKeep = 48 } = opts;
  const inMemory = file === ':memory:';
  if (!inMemory) fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const replaced = inMemory ? null : applyRestore(file, LATEST);
  const sql = new DatabaseSync(file);
  try {
    const bad = damage(sql);
    if (bad) throw Object.assign(new Error(bad), { code: 'ERR_SQLITE_ERROR', errcode: 11 });
    sql.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON;');
    migrate(sql, log, inMemory ? null : () => sql.prepare('VACUUM INTO ?').run(newBackupPath(file)));
    if (replaced) {
      sql.exec('DELETE FROM sessions');   // old logins would work again, also ones ended by a new password
      if (log) log.warn(`Went back to the copy in restore.db. The database from before is kept as ${replaced}`);
    }
  } catch (e) {
    sql.close();
    if (!isDamage(e)) throw e;
    const { full, backups, restore } = placesFor(file);
    throw new Error(`The database ${full} is damaged. To go back to a backup: copy the newest file from ${backups}, paste it as ${restore}, and start the server again. The damaged one is kept. (${e.message.replace(/\s+/g, ' ')})`);
  }

  // each query is prepared once, on first use
  const cache = new Map();
  const q = (text) => { let s = cache.get(text); if (!s) cache.set(text, s = sql.prepare(text)); return s; };
  const id = (r) => Number(r.lastInsertRowid);

  let depth = 0;
  /** Run fn with everything it writes saved together, or nothing if it throws. fn must not be async. */
  function transaction(fn) {
    if (depth) {   // one inside another: when only this one fails, only this one is undone
      const name = `inner${depth++}`;
      sql.exec(`SAVEPOINT ${name}`);
      try { const r = fn(); sql.exec(`RELEASE ${name}`); return r; } catch (e) { if (sql.isTransaction !== false) sql.exec(`ROLLBACK TO ${name}; RELEASE ${name}`); throw e; } finally { depth--; }
    }
    sql.exec('BEGIN IMMEDIATE'); depth = 1;
    try {
      const r = fn();
      if (r && typeof r.then === 'function') throw new TypeError('a transaction function must not be async');
      sql.exec('COMMIT');
      return r;
    } catch (e) { if (sql.isTransaction !== false) sql.exec('ROLLBACK'); throw e; } finally { depth = 0; }
  }

  const accounts = {
    create({ name, passHash, email = null, isAdmin = false }) {
      const r = named(() => q('INSERT INTO accounts (name, pass_hash, email, is_admin, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(name, passHash, email, isAdmin ? 1 : 0, Date.now()));
      return accounts.byId(id(r));
    },
    byId: (n) => row(q('SELECT * FROM accounts WHERE id = ?').get(n)),
    byName: (name) => row(q('SELECT * FROM accounts WHERE name = ?').get(name)),
    touchLogin(n) { q('UPDATE accounts SET last_login = ? WHERE id = ?').run(Date.now(), n); },
    setPassHash(n, passHash) { transaction(() => { q('UPDATE accounts SET pass_hash = ? WHERE id = ?').run(passHash, n); q('UPDATE steam_links SET has_password = 1 WHERE account_id = ?').run(n); }); },
    setAdmin(n, on) { q('UPDATE accounts SET is_admin = ? WHERE id = ?').run(on ? 1 : 0, n); },
    admins: () => rows(q('SELECT * FROM accounts WHERE is_admin = 1').all()),
    /** until: unix ms. Also ends the account's logins. */
    ban(n, until, reason = null) {
      transaction(() => {
        q('UPDATE accounts SET banned_until = ?, ban_reason = ? WHERE id = ?').run(until, reason, n);
        sessions.removeForAccount(n);
      });
    },
    unban(n) { q('UPDATE accounts SET banned_until = NULL, ban_reason = NULL WHERE id = ?').run(n); },
    count: () => q('SELECT COUNT(*) AS n FROM accounts').get().n,
  };

  // M53: which Steam account belongs to which account here. A SteamID is text. hasPassword: false for an account made through Steam, until it gets one
  const link = (r) => { const l = row(r); if (l) l.hasPassword = !!l.hasPassword; return l; };
  const steam = {
    byId: (steamId) => link(q('SELECT * FROM steam_links WHERE steam_id = ?').get(String(steamId))),
    forAccount: (n) => link(q('SELECT * FROM steam_links WHERE account_id = ?').get(n)),
    link({ steamId, accountId, hasPassword }) { q('INSERT INTO steam_links (steam_id, account_id, has_password, linked_at) VALUES (?, ?, ?, ?)').run(String(steamId), accountId, hasPassword ? 1 : 0, Date.now()); },
    unlink(n) { return q('DELETE FROM steam_links WHERE account_id = ?').run(n).changes > 0; },
  };

  const sessions = {
    create({ token, accountId, expiresAt, ip = null }) {
      q('INSERT INTO sessions (token, account_id, created_at, expires_at, ip) VALUES (?, ?, ?, ?, ?)')
        .run(fingerprint(token), accountId, Date.now(), expiresAt, ip);
    },
    /** { accountId, createdAt, expiresAt, ip }, or null if unknown or expired */
    get(token) {
      if (typeof token !== 'string' || !token) return null;
      return row(q('SELECT account_id, created_at, expires_at, ip FROM sessions WHERE token = ? AND expires_at > ?').get(fingerprint(token), Date.now()));
    },
    remove(token) { return q('DELETE FROM sessions WHERE token = ?').run(fingerprint(token)).changes > 0; },
    removeForAccount(accountId) { q('DELETE FROM sessions WHERE account_id = ?').run(accountId); },
    clear() { return Number(q('DELETE FROM sessions').run().changes); },
    prune() { return Number(q('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now()).changes); },
  };

  const characters = {
    create(c) {
      const r = named(() => q(`INSERT INTO characters
        (account_id, name, vocation, level, xp, area, x, y, z, yaw, hp, mana, look, data, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(c.accountId, c.name, c.vocation, int(c.level, 'level'), int(c.xp, 'xp'), c.area, num(c.x, 'x'), num(c.y, 'y'), num(c.z, 'z'),
          num(c.yaw ?? 0, 'yaw'), int(c.hp, 'hp'), int(c.mana, 'mana'), JSON.stringify(c.look || {}), JSON.stringify(c.data || {}), Date.now()));
      return characters.byId(id(r));
    },
    byId: (n) => row(q('SELECT * FROM characters WHERE id = ? AND deleted_at IS NULL').get(n)),
    byName: (name) => row(q('SELECT * FROM characters WHERE name = ? AND deleted_at IS NULL').get(name)),
    /** the short version for the character list (no look or data) */
    listForAccount: (accountId) => rows(q(`SELECT id, name, vocation, level, area, last_seen FROM characters
      WHERE account_id = ? AND deleted_at IS NULL ORDER BY id`).all(accountId)),
    countForAccount: (accountId) => q('SELECT COUNT(*) AS n FROM characters WHERE account_id = ? AND deleted_at IS NULL').get(accountId).n,
    /**
     * Save a character that was loaded with byId. Its `rev` must still match the database's, so an old copy can never
     * overwrite a newer one (which would bring back spent gold or traded items). Returns false if it didn't match.
     */
    save(c) {
      const now = Date.now();
      const r = q(`UPDATE characters SET vocation = ?, level = ?, xp = ?, area = ?, x = ?, y = ?, z = ?, yaw = ?, hp = ?, mana = ?,
        look = ?, data = ?, last_seen = ?, rev = rev + 1 WHERE id = ? AND rev = ? AND deleted_at IS NULL`)
        .run(c.vocation, int(c.level, 'level'), int(c.xp, 'xp'), c.area, num(c.x, 'x'), num(c.y, 'y'), num(c.z, 'z'), num(c.yaw, 'yaw'),
          int(c.hp, 'hp'), int(c.mana, 'mana'), JSON.stringify(c.look), JSON.stringify(c.data), now, c.id, c.rev);
      if (Number(r.changes) !== 1) return false;
      c.rev++; c.lastSeen = now;
      return true;
    },
    /** Save several in one go, for things that must not be half saved (a trade). All of them, or none (throws). */
    saveMany(list) {
      const before = list.map((c) => [c, c.rev, c.lastSeen]);
      try {
        transaction(() => { for (const c of list) if (!characters.save(c)) throw new Error(`character ${c.id} was changed elsewhere, nothing saved`); });
      } catch (e) { for (const [c, rev, seen] of before) { c.rev = rev; c.lastSeen = seen; } throw e; }
    },
    /** Marks it deleted (an admin can still bring it back by hand) and frees its name: "Bob" becomes "Bob#12". */
    remove(n) {
      return transaction(() => {
        q('DELETE FROM sleepers WHERE character_id = ?').run(n);
        return Number(q("UPDATE characters SET deleted_at = ?, name = name || '#' || id WHERE id = ? AND deleted_at IS NULL").run(Date.now(), n).changes) === 1;
      });
    },
  };

  const worldObjects = {
    forArea: (area) => rows(q('SELECT * FROM world_objects WHERE area = ? ORDER BY id').all(area)),
    create({ area, kind, ownerId = null, data = {} }) {
      return id(q('INSERT INTO world_objects (area, kind, owner_id, data, updated_at) VALUES (?, ?, ?, ?, ?)').run(area, kind, ownerId, JSON.stringify(data), Date.now()));
    },
    update(n, data) { return Number(q('UPDATE world_objects SET data = ?, updated_at = ? WHERE id = ?').run(JSON.stringify(data), Date.now(), n).changes) === 1; },
    remove(n) { return Number(q('DELETE FROM world_objects WHERE id = ?').run(n).changes) === 1; },
  };

  const sleepers = {
    put({ characterId, area, x, y, z, since = Date.now() }) {
      q('INSERT INTO sleepers (character_id, area, x, y, z, since) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(character_id) DO UPDATE SET area = excluded.area, x = excluded.x, y = excluded.y, z = excluded.z, since = excluded.since')
        .run(characterId, area, x, y, z, since);
    },
    get: (characterId) => row(q('SELECT * FROM sleepers WHERE character_id = ?').get(characterId)),
    forArea: (area) => rows(q('SELECT * FROM sleepers WHERE area = ?').all(area)),
    remove(characterId) { q('DELETE FROM sleepers WHERE character_id = ?').run(characterId); },
  };

  const kv = {
    get(key, fallback = null) { const r = q('SELECT value FROM server_kv WHERE key = ?').get(key); return r ? JSON.parse(r.value) : fallback; },
    set(key, value) { q('INSERT INTO server_kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, JSON.stringify(value)); },
    remove(key) { q('DELETE FROM server_kv WHERE key = ?').run(key); },
  };

  const audit = {
    add(kind, { accountId = null, characterId = null, detail = null } = {}) {
      q('INSERT INTO audit_log (at, account_id, character_id, kind, detail) VALUES (?, ?, ?, ?, ?)')
        .run(Date.now(), accountId, characterId, kind, detail == null ? null : JSON.stringify(detail));
    },
    recent: (limit = 100) => rows(q('SELECT * FROM audit_log ORDER BY id DESC LIMIT ?').all(limit)),
    prune(before) { return Number(q('DELETE FROM audit_log WHERE at < ?').run(before).changes); },
  };

  // A server that dies keeps every save. When the computer itself loses its power, though, SQLite in this mode only has on the disk
  // for sure what it wrote before it last tidied up, which can be a minute ago or more. So what was saved goes to the disk every
  // second (L62). Not after each save (synchronous = FULL): the game would stand still for as long as the disk takes, many times a second.
  let wal = null, flushing = null, flushed = 0, complained = false;
  /** Everything saved so far goes to the disk, without the game waiting for it. Settles when it's there. */
  function flush() {
    if (inMemory || flushing || !sql.isOpen) return flushing ?? Promise.resolve();
    const now = q('SELECT total_changes() AS n').get().n;
    if (now === flushed) return Promise.resolve();
    return flushing = (async () => {
      try {
        wal ??= await fs.promises.open(`${file}-wal`, 'r+');   // open for writing: Windows only flushes a file you may write to
        await wal.sync();
        flushed = now;
      } catch (e) {
        if (!complained) log?.warn(`What was saved could not be sent to the disk at once (${e.message}). After a power cut the last minute or so may be missing.`);
        complained = true;
      }
    })().finally(() => { flushing = null; });
  }
  const flusher = inMemory ? null : setInterval(flush, FLUSH_MS);
  flusher?.unref();

  let backingUp = null;
  /** Copy the database to backups/ next to it while it's running, then delete the old copies. Returns the copy's path. */
  function backup() {
    if (inMemory) return Promise.resolve(null);
    return backingUp ||= (async () => {
      sweepParts(file);
      const to = newBackupPath(file), part = to + '.part';   // another name first, so a copy cut short by a crash never looks like a good backup
      try { await sqliteBackup(sql, part); checkCopy(part, LATEST); fs.renameSync(part, to); } catch (e) { fs.rmSync(part, { force: true }); throw e; }
      pruneBackups(file, backupsToKeep);   // only after a good one, so a damaged database can't push the good copies out
      return to;
    })().finally(() => { backingUp = null; });
  }
  /** The copies, newest first: [{ name, file, at, size }] */
  const backups = () => (inMemory ? [] : listBackups(file));
  /** The next start goes back to this copy (one of backups()). Throws when the copy is no good. */
  const restoreNext = (copy) => planRestore(file, copy.file, LATEST);

  async function close() {
    if (backingUp) await backingUp.catch(() => {});
    clearInterval(flusher);
    await flushing;
    await wal?.close();   // first: SQLite removes this file when it closes
    wal = null;
    if (sql.isOpen) sql.close();
  }

  return { file, accounts, steam, sessions, characters, worldObjects, sleepers, kv, audit, transaction, flush, backup, backups, restoreNext, close };
}

const positive = (v, fallback) => (Number(v) > 0 ? Number(v) : fallback);
const timers = new WeakMap();
const KEEP_AUDIT_MS = 90 * 86_400_000, TIDY_MS = 3600_000;

/** what has run out goes, at the start and every hour: a server may run for months without a restart (L38) */
function tidy(ctx) {
  try { ctx.db.sessions.prune(); ctx.db.audit.prune(Date.now() - KEEP_AUDIT_MS); } catch (e) { ctx.log.error('could not clear old logins', e); }
}

export async function start(ctx) {
  const c = (ctx.config && ctx.config.database) || {};
  const file = path.resolve((ctx.config && ctx.config.dir) || '.', c.file || 'data/world.db');
  ctx.db = openDb(file, { log: ctx.log, backupsToKeep: positive(c.backups_to_keep, 48) });
  tidy(ctx);
  const run = () => { ctx.db.backup().then((to) => ctx.log.info(`database backed up to ${to}`), (e) => ctx.log.error('database backup failed', e)); };
  const every = positive(c.backup_every_minutes, 60) * 60_000, last = ctx.db.backups()[0];
  if (!last || Date.now() - last.at >= every) run();   // a server that never runs for a whole hour needs copies too
  const both = [setInterval(run, every), setInterval(tidy, TIDY_MS, ctx)];
  for (const timer of both) timer.unref();
  timers.set(ctx, both);
  ctx.log.info(`database open: ${file}`);
}

export async function stop(ctx) {
  for (const timer of timers.get(ctx) ?? []) clearInterval(timer);
  await ctx.db?.close?.();   // before it's open, ctx.db is this piece itself
}
