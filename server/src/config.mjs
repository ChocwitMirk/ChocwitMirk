// Reads server.ini. Every setting has a default, a type and a range, so a typo stops the server with a clear message
// instead of running with a wrong value.
import fs from 'node:fs';
import path from 'node:path';

const text = (def) => ({ def, read: (v) => v });
const list = () => ({ def: [], read: (v) => v.split(',').map((s) => s.trim()).filter(Boolean) });
const bool = (def) => ({
  def,
  read: (v) => {
    if (/^(true|yes|on|1)$/i.test(v)) return true;
    if (/^(false|no|off|0)$/i.test(v)) return false;
    throw new Error('must be true or false');
  },
});
/** L121: a web address, kept without its path. Empty: none */
const address = () => ({
  def: '',
  read: (v) => {
    if (!v) return '';
    let u = null; try { u = new URL(v); } catch { /* said below */ }
    if (!u || !/^https?:$/.test(u.protocol) || !u.hostname || u.username || u.password) throw new Error('must be a whole address, such as https://play.example.com');
    return u.origin;
  },
});
const number = (def, min, max, whole = false) => ({
  def,
  read: (v) => {
    const n = v === '' ? NaN : Number(v);
    if (!Number.isFinite(n) || n < min || n > max || (whole && !Number.isInteger(n))) {
      throw new Error(`must be a ${whole ? 'whole ' : ''}number from ${min} to ${max}`);
    }
    return n;
  },
});

export const SETTINGS = {
  server: {
    name: text('Looting Legends'), port: number(7171, 0, 65535, true), motd: text('Welcome to Looting Legends!'),
    max_players: number(50, 1, 1000, true), password: text(''), behind_proxy: bool(false), moved_to: address(),
  },
  world: {
    start_area: text('island'), pvp: bool(true),
    xp_rate: number(1, 0, 1000), loot_rate: number(1, 0, 1000), skill_rate: number(1, 0, 1000),
  },
  database: {
    file: text('data/world.db'), backup_every_minutes: number(60, 1, 10080, true), backups_to_keep: number(48, 1, 10000, true),
  },
  admin: { accounts: list() },
  steam: { login: bool(false), address: address() },
};

/** Turn the text of an ini file into { config, warnings }. Throws one Error listing every bad value. */
export function parseConfig(ini = '') {
  const config = {}, warnings = [], errors = [];
  for (const [section, keys] of Object.entries(SETTINGS)) {
    config[section] = Object.fromEntries(Object.entries(keys).map(([k, s]) => [k, structuredClone(s.def)]));
  }
  let section = null;
  ini.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((raw, i) => {
    // a comment starts the line or follows a space, so "a;b" can still be a password
    const line = raw.replace(/(^|\s)[;#].*$/, '').trim(), after = /\s([;#].*)$/.exec(raw)?.[1];
    if (!line) return;
    const head = /^\[(.+)\]$/.exec(line);
    if (head) {
      section = head[1].trim().toLowerCase();
      if (!Object.hasOwn(SETTINGS, section)) warnings.push(`line ${i + 1}: unknown section [${section}]`);
      return;
    }
    const eq = line.indexOf('=');
    if (eq < 1) { errors.push(`line ${i + 1}: expected "setting = value"`); return; }
    const key = line.slice(0, eq).trim().toLowerCase(), value = line.slice(eq + 1).trim();
    if (section === null) { errors.push(`line ${i + 1}: "${key}" comes before any [section]`); return; }
    if (!Object.hasOwn(SETTINGS, section)) return;
    if (!Object.hasOwn(SETTINGS[section], key)) { warnings.push(`line ${i + 1}: unknown setting "${key}" in [${section}]`); return; }
    // "password = blue #1 dragon" would quietly be "blue". The value itself stays out of the log. (The example file's own comment is no part of it)
    if (key === 'password' && value && after && !/^; empty: no join password\s*$/.test(after)) warnings.push(`line ${i + 1}: the join password ends before "${after[0]}", because a ${after[0]} after a space starts a comment. Pick one without that if you meant it as part of the password`);
    try { config[section][key] = SETTINGS[section][key].read(value); }
    catch (e) { errors.push(`line ${i + 1}: ${key} ${e.message} (got "${value}")`); }
  });
  if (errors.length) throw new Error(`server.ini has a mistake:\n  ${errors.join('\n  ')}`);
  return { config, warnings };
}

/** Load `file`, first creating it from `example` if it isn't there. Relative paths in it start from the file's folder. */
export function loadConfig(file, example) {
  let created = false;
  if (!fs.existsSync(file)) { fs.copyFileSync(example, file, fs.constants.COPYFILE_EXCL); created = true; }
  const { config, warnings } = parseConfig(fs.readFileSync(file, 'utf8'));
  if (config.database.file !== ':memory:') config.database.file = path.resolve(path.dirname(file), config.database.file);
  return { config, warnings, created };
}
