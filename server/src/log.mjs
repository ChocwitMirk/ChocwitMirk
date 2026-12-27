// Writes log lines to the console and, if given a folder, to one file per day, both in this computer's own time. Files older than KEEP_DAYS go.
import fs from 'node:fs';
import path from 'node:path';
import util from 'node:util';

const KEEP_DAYS = 90;   // as long as the log of logins (db/index.mjs)

/** delete the log files from before the last KEEP_DAYS days. Anything else in the folder stays. */
function clearOld(dir, now) {
  const first = `server-${day(new Date(now.getFullYear(), now.getMonth(), now.getDate() - KEEP_DAYS))}.log`;
  for (const name of fs.readdirSync(dir)) if (/^server-\d{4}-\d\d-\d\d\.log$/.test(name) && name < first) fs.rmSync(path.join(dir, name), { force: true });
}

/** 2026-12-24 21:05:09 on this computer's clock: the window, its files and "backups" (admin.mjs) speak of the same time */
const two = (n) => String(n).padStart(2, '0');
const day = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const clock = (d) => `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;

const show = (x) => (x instanceof Error ? x.stack || x.message : typeof x === 'string' ? x : util.inspect(x, { depth: 4, breakLength: 160 }));
// text from players can end up in a log line: no line breaks or terminal codes from them
const clean = (s) => String(s).replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, '?').replace(/\n/g, '\n    ');

export function createLog({ dir = null, quiet = false } = {}) {
  if (dir) fs.mkdirSync(dir, { recursive: true });
  let fileFailed = false, today = null;
  const write = (level, msg, extra) => {
    const now = new Date(), date = day(now);
    const line = `${date} ${clock(now)} ${level.padEnd(5)} ${clean(msg)}${extra === undefined ? '' : ' ' + clean(show(extra))}`;
    if (!quiet) (level === 'info' ? console.log : console.error)(line);
    if (!dir) return;
    try {
      fs.appendFileSync(path.join(dir, `server-${date}.log`), line + '\n'); fileFailed = false;
      if (date !== today) { today = date; clearOld(dir, now); }   // the first line of a new day, and of a start
    }
    catch (e) { if (!fileFailed) console.error(`Can't write the log file: ${e.message}`); fileFailed = true; }
  };
  return {
    info: (msg, extra) => write('info', msg, extra),
    warn: (msg, extra) => write('warn', msg, extra),
    error: (msg, extra) => write('error', msg, extra),
  };
}
