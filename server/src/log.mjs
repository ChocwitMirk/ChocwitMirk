// Writes log lines to the console and, if given a folder, to one file per day (UTC).
import fs from 'node:fs';
import path from 'node:path';
import util from 'node:util';

const show = (x) => (x instanceof Error ? x.stack || x.message : typeof x === 'string' ? x : util.inspect(x, { depth: 4, breakLength: 160 }));
// text from players can end up in a log line: no line breaks or terminal codes from them
const clean = (s) => String(s).replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, '?').replace(/\n/g, '\n    ');

export function createLog({ dir = null, quiet = false } = {}) {
  if (dir) fs.mkdirSync(dir, { recursive: true });
  let fileFailed = false;
  const write = (level, msg, extra) => {
    const now = new Date().toISOString();
    const line = `${now.slice(0, 19).replace('T', ' ')} ${level.padEnd(5)} ${clean(msg)}${extra === undefined ? '' : ' ' + clean(show(extra))}`;
    if (!quiet) (level === 'info' ? console.log : console.error)(line);
    if (!dir) return;
    try { fs.appendFileSync(path.join(dir, `server-${now.slice(0, 10)}.log`), line + '\n'); fileFailed = false; }
    catch (e) { if (!fileFailed) console.error(`Can't write the log file: ${e.message}`); fileFailed = true; }
  };
  return {
    info: (msg, extra) => write('info', msg, extra),
    warn: (msg, extra) => write('warn', msg, extra),
    error: (msg, extra) => write('error', msg, extra),
  };
}
