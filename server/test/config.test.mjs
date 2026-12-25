import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadConfig, parseConfig } from '../src/config.mjs';

const example = new URL('../server.example.ini', import.meta.url);

test('the example file is the defaults, with no warnings', () => {
  const r = parseConfig(fs.readFileSync(example, 'utf8'));
  assert.deepEqual(r.warnings, []);
  assert.deepEqual(r.config, parseConfig('').config);
  assert.equal(r.config.server.password, '');
});

test('values are read with their types, whatever editor saved the file', () => {
  const { config } = parseConfig('\uFEFF[Server]\r\nport = 8000 ; mine\r\npassword = a;b#c\r\n[world]\r\npvp = no\r\nxp_rate=2.5\r\n[admin]\r\naccounts = bob, amy ,\r\n');
  assert.equal(config.server.port, 8000);
  assert.equal(config.server.password, 'a;b#c');
  assert.equal(config.world.pvp, false);
  assert.equal(config.world.xp_rate, 2.5);
  assert.deepEqual(config.admin.accounts, ['bob', 'amy']);
});

test('every mistake is reported with its line', () => {
  assert.throws(() => parseConfig('[server]\nport = lots\nmax_players = 0\nhello'), (e) => /line 2: port/.test(e.message) && /line 3/.test(e.message) && /line 4/.test(e.message));
  assert.throws(() => parseConfig('[server]\nport ='), /port/);
});

test('unknown settings warn and change nothing', () => {
  const r = parseConfig('[server]\nprot = 1\n[__proto__]\nx = 1\n[server]\nconstructor = 1');
  assert.equal(r.warnings.length, 3);
  assert.deepEqual(r.config, parseConfig('').config);
});

test('a join password that a comment cuts short is told, without the password (L115)', () => {
  const r = parseConfig('[server]\npassword = blue #1 dragon'); assert.equal(r.config.server.password, 'blue');
  assert.match(r.warnings.join(), /line 2: the join password ends before "#"/); assert.ok(!/blue|dragon/.test(r.warnings.join()));
  assert.deepEqual(parseConfig(fs.readFileSync(example, 'utf8')).warnings, []); assert.deepEqual(parseConfig('[server]\npassword = blue#1;dragon').warnings, []);
  // typed into the line of the example file, whose comment stays behind it
  const line = /^password = .*$/m.exec(fs.readFileSync(example, 'utf8'))[0]; assert.match(line, /;/);
  const typed = parseConfig('[server]\n' + line.replace('password =', 'password = blue')); assert.equal(typed.config.server.password, 'blue'); assert.deepEqual(typed.warnings, []);
});

test('server.ini is made from the example the first time and kept after that', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-config-'));
  try {
    const file = path.join(dir, 'server.ini');
    const first = loadConfig(file, example);
    assert.equal(first.created, true);
    assert.equal(first.config.database.file, path.join(dir, 'data', 'world.db'));
    fs.writeFileSync(file, '[server]\nname = Mine');
    const second = loadConfig(file, example);
    assert.equal(second.created, false);
    assert.equal(second.config.server.name, 'Mine');
  } finally { fs.rmSync(dir, { recursive: true }); }
});
