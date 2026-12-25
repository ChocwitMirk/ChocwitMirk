// L115: what the server's window says to the host: after a crash, after a normal stop, and when it goes back to a backup.
// The whole program, in a folder of its own, started and stopped the way a host does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const MAIN = new URL('../src/main.mjs', import.meta.url).href;

/** the program's window: type(line), until(words) and everything it said */
function open(t, home) {
  const run = `import(${JSON.stringify(MAIN)}).then(({ run }) => run({ home: ${JSON.stringify(home)}, hold: async () => console.log('HOLD') }))`;
  const p = spawn(process.execPath, ['--no-warnings', '-e', run], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, TZ: 'America/New_York' } });
  const w = { said: '', type: (line) => p.stdin.write(`${line}\n`), kill: () => { p.kill('SIGKILL'); return w.over; }, over: new Promise((r) => p.on('close', r)) };
  p.stdout.on('data', (d) => { w.said += d; }); p.stderr.on('data', (d) => { w.said += d; });
  t.after(() => p.kill('SIGKILL'));
  w.until = async (words) => { for (let i = 0; i < 1200; i++) { if (w.said.includes(words)) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error(`never said "${words}":\n${w.said}`); };
  return w;
}

test('the next start says when the server was cut off, and only then; the window stays open after "restore"', { timeout: 180000 }, async (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'll-evening-')); t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  fs.writeFileSync(path.join(home, 'server.ini'), '[server]\nport = 0\n');
  let w = open(t, home); await w.until('is running. Open');
  assert.ok(!w.said.includes('cut off')); assert.match(w.said, /There is no join password/);
  // the same clock in the window as in "backups"
  const here = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).format(d).replace(', ', ' ');
  const hour = /^(\S+ \d\d):/m.exec(w.said)[1]; assert.ok([here(Date.now()), here(Date.now() - 600000)].includes(hour), hour);
  await w.kill();

  fs.writeFileSync(path.join(home, 'server.ini'), '[server]\nport = 0\npassword = bluedragon\n');
  w = open(t, home); await w.until('is running. Open');
  assert.match(w.said, /Last time the server was cut off/); assert.match(w.said, /Joining needs the join password/); assert.ok(!w.said.includes('bluedragon'));
  w.type('backup'); await w.until('is copied to'); w.type('restore 1'); await w.until('restore 1 yes'); w.type('restore 1 yes');
  await w.over; assert.match(w.said, /Goodbye!\s+HOLD/);

  w = open(t, home); await w.until('is running. Open');
  assert.ok(!w.said.includes('cut off')); assert.match(w.said, /Went back to the copy/);
  w.type('shutdown'); await w.over; assert.ok(!w.said.includes('HOLD'));
});
