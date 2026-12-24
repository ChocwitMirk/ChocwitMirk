// L67: updating a server. A world that server 0.0.143 made and saved (test/fixtures) must come through every later version whole,
// and a page that was open meanwhile must say that it has to reload.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { checkServer } from '../shared/protocol.mjs';
import { loadConfig } from '../src/config.mjs';
import { inventoryOf } from '../src/inventory.mjs';
import { startServer } from '../src/main.mjs';

const OLD = fileURLToPath(new URL('fixtures/world-0.0.143.sqlite', import.meta.url));
const SAVED = 1798117015451;       // when that server stopped: the test plays a minute later, or plots and sleepers would be months old
const PASSWORD = 'a long password';
const VERSION = /^const VERSION = '([^']+)'/m.exec(fs.readFileSync(GAME_PAGE, 'utf8').split('__M["app/version.js"]')[1])[1];

/** everything in a database that a player would miss, by table and row */
function contents(file) {
  const sql = new DatabaseSync(file), out = {};
  for (const [table, key] of [['accounts', 'id'], ['characters', 'id'], ['world_objects', 'id'], ['sleepers', 'character_id']]) {
    for (const row of sql.prepare(`SELECT * FROM ${table}`).all()) {
      out[`${table} ${row[key]}`] = Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === 'string' && v[0] === '{' ? JSON.parse(v) : v]));
    }
  }
  sql.close();
  return out;
}

async function oldWorld(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-old-')), file = path.join(dir, 'world.db'), problems = [], shift = Date.now() - SAVED - 60000, now = Date.now;
  t.mock.method(Date, 'now', () => now() - shift);
  fs.copyFileSync(OLD, file);
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = file;
  const w = { file, start: async () => { w.server = await startServer({ config, areas: ['island', 'lootalulu'], log: { info() {}, warn: (m) => problems.push(m), error: (m, e) => problems.push(`${m} ${e?.stack ?? ''}`) } }); w.ctx = w.server.ctx; } };
  t.after(async () => { await w.server.stop(); fs.rmSync(dir, { recursive: true, force: true }); assert.deepEqual(problems, []); });
  const until = async (what, fn) => { for (let i = 0; i < 300; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  /** log in as the page does. origin: where the page came from ('here', another address, or none for a program) */
  w.enter = async (account, { origin, gameVersion = VERSION } = {}) => {
    const { token, characters: [c] } = await (await fetch(`http://localhost:${w.server.port}/api/login`, { method: 'POST', body: JSON.stringify({ account, password: PASSWORD }) })).json();
    const p = { got: [], of: (k) => p.got.filter((m) => m.t === k) };
    const ws = new WebSocket(`ws://localhost:${w.server.port}/ws`, { ...(origin && { origin: origin === 'here' ? `http://localhost:${w.server.port}` : origin }) });
    ws.on('message', (d) => { const m = JSON.parse(d), r = checkServer(m); if (!r.ok) problems.push(r.error); p.got.push(m); });
    ws.on('close', (code) => { p.closed = code; });
    ws.on('open', () => ws.send(JSON.stringify({ t: 'enter', token, characterId: c.id, protocol: 1, gameVersion })));
    await until(`${account} gets an answer`, () => p.of('welcome')[0] || p.of('refuse')[0]);
    p.me = w.ctx.players.get(c.id);
    p.sees = (k, n) => until(`${account} sees ${n} ${k}`, () => { const all = p.of(k).flatMap((m) => m.add); return all.length >= n && all; });
    p.bye = async () => { ws.send(JSON.stringify({ t: 'bye' })); await until(`${account} leaves`, () => p.closed && !w.ctx.players.has(c.id)); };
    return p;
  };
  return w;
}

test('a world from server 0.0.143 is all there on this one', { timeout: 120000 }, async (t) => {
  const w = await oldWorld(t), before = contents(w.file);
  await w.start(); await w.server.stop();
  assert.deepEqual(contents(w.file), before, 'starting and stopping changes nothing');

  await w.start();
  const bodies = [...w.ctx.creatures.get('lootalulu').all].filter((r) => r.asleep).map((r) => [r.asleep.name, r.asleep.bed]).sort();
  assert.deepEqual(bodies, [['Cleo', false], ['Erik', true]], 'both still sleep outside, one of them in a sleeping bag');

  const anna = await w.enter('anna'), bag = inventoryOf(w.ctx, anna.me);
  assert.deepEqual([anna.me.area, anna.me.character.level, bag.data.chest.length], ['island', 15, 301]);
  const pieces = await anna.sees('pieces', 15), decor = await anna.sees('decor', 4);
  assert.deepEqual(pieces.map((r) => r[1]).sort(), ['bed', 'ceiling', 'ceiling', 'door', 'doorframe', 'fence', 'foundation', 'foundation', 'gate', 'sleepbag', 'wall', 'wall', 'wall', 'wall', 'window']);
  assert.ok([...pieces, ...decor].every((r) => r[9] || r[8]), 'and it is hers');
  assert.ok(pieces.find((r) => r[1] === 'door')[8], 'the door still stands open');
  assert.equal(w.ctx.buildings.bed('island', anna.me.character.id).kind, 'sleepbag', 'her last bed is home');
  const [wood] = await anna.sees('items', 1);
  assert.deepEqual(wood.slice(1, 3), [5901, 33], 'the wood she put down');

  const ben = await w.enter('ben');
  assert.deepEqual(inventoryOf(w.ctx, ben.me).L.pets.map((p) => [p.kind, p.name, p.cmd.move]), [['Rabbit', 'Squeaky', 'stay'], ['Sheep', undefined, 'follow']]);
  assert.deepEqual((await ben.sees('plots', 4)).map((r) => r[3]).sort(), [0, 2677, 2680, 2681]);
  const erik = await w.enter('erik'), cleo = await w.enter('cleo'), said = (p, re) => p.of('sys').some((m) => re.test(m.text));
  assert.ok(said(erik, /You wake up in your bed/) && said(cleo, /You wake up where you fell asleep. Nobody found you/));
  const dora = await w.enter('dora');
  assert.deepEqual([dora.me.character.level, dora.me.area], [1, 'island']);
  for (const p of [anna, ben, cleo, erik, dora]) await p.bye();
  await w.server.stop();
  // what they own is the same after they were here
  const after = contents(w.file), owned = (all) => [1, 2, 3, 4, 5].map((id) => { const { raids, stamina, ...inv } = all[`characters ${id}`].data.inv; return inv; });
  assert.deepEqual(owned(after), owned(before));
  await w.start();
});

test('a page that stayed open during an update is told to reload', { timeout: 60000 }, async (t) => {
  const w = await oldWorld(t);
  await w.start();
  const old = await w.enter('anna', { origin: 'here', gameVersion: '0.7.447' });
  assert.equal(old.of('refuse')[0].code, 'old_version');
  assert.match(old.of('refuse')[0].message, /Reload the page/);
  assert.ok(!old.me && !old.of('welcome').length);

  const said = (p) => p.of('sys').find((m) => /different|version/.test(m.text))?.text;
  const fresh = await w.enter('anna', { origin: 'here' });
  assert.ok(fresh.me && !said(fresh));
  await fresh.bye();
  // a page from another address may not get a newer one by reloading: it gets in, and hears about it
  const elsewhere = await w.enter('ben', { origin: 'https://example.com', gameVersion: '0.7.447' });
  assert.ok(elsewhere.me);
  assert.match(said(elsewhere), new RegExp(`game version ${VERSION.replaceAll('.', '\\.')} and your page has 0\\.7\\.447`));
  await elsewhere.bye();
  const program = await w.enter('ben', { gameVersion: 'months' });
  assert.ok(program.me && !said(program));
  await program.bye();
});
