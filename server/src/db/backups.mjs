// Copies of the database, and going back to one.
//
//   data/world.db                 the live one
//   data/backups/world-<UTC>.db   the copies: the newest backups_to_keep, plus the last of each day for DAILY days
//   data/restore.db               put here by the "restore" command, or by hand: the next start uses it instead of world.db.
//                                 The old one is kept as data/world-replaced-<UTC>.db
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DAILY = 14;
const PARTS = ['', '-wal', '-shm'];   // SQLite keeps the newest changes in files next to the database
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');

export function placesFor(file) {
  const full = path.resolve(file), dir = path.dirname(full), base = path.basename(full, path.extname(full));
  return { full, dir, base, backups: path.join(dir, 'backups'), restore: path.join(dir, 'restore.db') };
}
export function newBackupPath(file) {
  const { backups, base } = placesFor(file);
  fs.mkdirSync(backups, { recursive: true });
  return path.join(backups, `${base}-${stamp()}.db`);
}

/** The copies there are, newest first: [{ name, file, at (ms), size }] */
export function listBackups(file) {
  const { backups, base } = placesFor(file);
  if (!fs.existsSync(backups)) return [];
  return fs.readdirSync(backups).flatMap((name) => {
    const m = name.startsWith(base + '-') && /^(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d)-(\d{3})Z\.db$/.exec(name.slice(base.length + 1));
    const full = path.join(backups, name);
    return m ? [{ name, file: full, at: Date.parse(`${m[1]}T${m[2]}:${m[3]}:${m[4]}.${m[5]}Z`), size: fs.statSync(full).size }] : [];
  }).sort((a, b) => b.at - a.at);
}
/** Delete all but the newest `keep` and the last copy of each of the last DAILY days that have one */
export function pruneBackups(file, keep) {
  const days = new Set();
  listBackups(file).forEach((b, i) => {
    const day = new Date(b.at).toDateString(), lastOfDay = !days.has(day) && days.size < DAILY;
    if (lastOfDay) days.add(day);
    if (i >= Math.max(1, keep) && !lastOfDay) fs.rmSync(b.file, { force: true });
  });
}

/** Half copies, left by a server that was cut off while it made one. Nothing else ever takes them away. Only while no copy is being made. */
export function sweepParts(file) {
  const { backups, base } = placesFor(file);
  if (!fs.existsSync(backups)) return;
  for (const name of fs.readdirSync(backups)) {
    if (name.startsWith(base + '-') && /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z\.db\.part(-journal|-wal|-shm)?$/.test(name.slice(base.length + 1))) fs.rmSync(path.join(backups, name), { force: true });
  }
}

/** What's wrong with an open database, or null when it's sound */
export function damage(sql) {
  const r = sql.prepare('PRAGMA quick_check(1)').get();
  return r && r.quick_check !== 'ok' ? String(r.quick_check) : null;
}
/** Does this error mean that the file itself is broken? (SQLITE_CORRUPT and SQLITE_NOTADB) */
export const isDamage = (e) => e?.code === 'ERR_SQLITE_ERROR' && [11, 26].includes(e.errcode & 0xff);

/** Throws unless the file is a sound database of this server. latest: the newest version this server knows */
export function checkCopy(file, latest) {
  const name = path.basename(file);
  let sql;
  try {
    sql = new DatabaseSync(file);
    const bad = damage(sql);
    if (bad) throw new Error(`"${name}" is damaged (${bad}).`);
    const v = sql.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'schema_version'").get() && sql.prepare('SELECT MAX(version) AS v FROM schema_version').get().v;
    if (!v) throw new Error(`"${name}" is not a database of this server.`);
    if (v > latest) throw new Error(`"${name}" comes from a newer server. Update the server first.`);
  } catch (e) {
    throw isDamage(e) ? new Error(`"${name}" is damaged, or not a database.`) : e;
  } finally {
    sql?.close();
    for (const p of PARTS.slice(1)) fs.rmSync(file + p, { force: true });   // left by looking at it
  }
}

/** The next start goes back to this copy */
export function planRestore(file, from, latest) {
  const { restore } = placesFor(file), part = restore + '.part';
  for (const p of PARTS) fs.rmSync(part + p, { force: true });
  fs.copyFileSync(from, part);   // under another name first, so half a copy is never used
  try { checkCopy(part, latest); fs.renameSync(part, restore); } catch (e) { fs.rmSync(part, { force: true }); throw e; }
}
/** Before the database is opened: if a restore.db waits, it takes the live one's place. Returns the old one's new path, or null. */
export function applyRestore(file, latest) {
  const { full, dir, base, restore } = placesFor(file);
  if (!fs.existsSync(restore)) return null;
  try { checkCopy(restore, latest); } catch (e) {
    throw new Error(`Can't go back to restore.db: ${e.message} Nothing was changed. Put another copy there, or delete ${restore}, and start again.`, { cause: e });
  }
  const aside = path.join(dir, `${base}-replaced-${stamp()}.db`);
  for (const p of PARTS) if (fs.existsSync(full + p)) fs.renameSync(full + p, aside + p);
  fs.renameSync(restore, full);
  return aside;
}
