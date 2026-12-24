import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLog } from '../src/log.mjs';

test('log files are kept for 90 days, also when the server never restarts (L38)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-log-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-24T12:00:00Z') });
  const put = (name) => fs.writeFileSync(path.join(dir, name), 'x'), files = () => fs.readdirSync(dir).sort();
  for (const name of ['server-2026-01-01.log', 'server-2026-09-24.log', 'server-2026-09-25.log', 'server-notes.log', 'notes.txt']) put(name);
  const log = createLog({ dir, quiet: true });
  log.info('hello');
  assert.deepEqual(files(), ['notes.txt', 'server-2026-09-25.log', 'server-2026-12-24.log', 'server-notes.log']);
  t.mock.timers.setTime(Date.parse('2026-12-25T00:00:01Z'));
  log.info('a new day');
  assert.deepEqual(files(), ['notes.txt', 'server-2026-12-24.log', 'server-2026-12-25.log', 'server-notes.log']);
  assert.match(fs.readFileSync(path.join(dir, 'server-2026-12-24.log'), 'utf8'), /info  hello\n$/);
});
