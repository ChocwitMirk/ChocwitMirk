// S55: phoenix chests and supply drops on the server: the same schedule and spots as the game, sent to the area, and
// the first player to open one gets it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { inventoryOf, change } from '../src/inventory.mjs';
import { asClass } from './as-class.mjs';

test('phoenix chests and supply drops: shown, opened once, gone for everyone', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-airdrop-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 300) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'opener', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'opener', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Pandora', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0];
  const A = await import('../src/airdrops.mjs'), { place } = await import('../src/players.mjs'), inv = inventoryOf(ctx, session);
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  // the numbers are the game's (main.js SUPPLY, SUPPLY_LOOT)
  assert.ok(page.includes(`  every: ${A.SUPPLY.every / 60e3} * 60e3,`) && page.includes(`  slots: ${A.SUPPLY.slots},`) && page.includes(`  fall: ${A.SUPPLY.fall},`));
  const flat = page.replace(/ +/g, ' ');
  for (const T of A.SUPPLY.tiers) assert.ok(flat.includes(`level: ${T.level},`) && flat.includes(`weight: ${T.weight}, rolls: [${T.rolls.join(', ')}], gear: ${Number.isInteger(T.gear) ? T.gear.toFixed(1) : T.gear},`), T.key);
  for (const g of A.SUPPLY_LOOT.gear) assert.ok(page.includes(g.join(', ')));
  assert.ok(page.includes(A.SUPPLY_LOOT.supplies.slice(0, 5).map((e) => `[${e.join(', ')}]`).join(', ')));
  assert.ok(page.includes('const supplyTime = (s, k) => k * SUPPLY.every + Math.floor(s * SUPPLY.every / SUPPLY.slots) + Math.floor(seededRng(k * 7919 + s * 104723 + 17)() * SUPPLY.jitter);'));
  // the same drop every time it's asked for, and the same loot
  const r1 = A.supplyLoot(ctx, 2, A.supplyRandom(ctx, 'island', 1, 5, 'loot')), r2 = A.supplyLoot(ctx, 2, A.supplyRandom(ctx, 'island', 1, 5, 'loot'));
  assert.deepEqual(r1, r2);
  const sys = (re) => p.of('sys').some((m) => re.test(m.text));
  place(ctx, session, { area: 'island', ...ctx.world.spawnPoint('island') });
  const now = Date.now(), all = A.dropsIn(ctx, 'island', now, 0), list = all.filter((d) => now > d.t + 46e3);
  const phoenix = all.find((d) => d.kind === 'phoenix');
  assert.ok(phoenix, 'the phoenix chest of the last half hour');
  if (Date.now() < phoenix.t + 8000) await new Promise((r) => setTimeout(r, phoenix.t + 8000 - Date.now()));   // still falling
  await until('sent', () => p.of('airdrops').some((m) => m.add.some((r) => r[0] === phoenix.id)));
  p.send({ t: 'airdrop' });
  await until('nothing here', () => sys(/nothing here to open/));
  place(ctx, session, { area: 'island', x: phoenix.x + 0.5, y: phoenix.y, z: phoenix.z });
  const gold0 = inv.gold;
  // S43: not for the dead, and a failed save doesn't use up the chest
  session.dead = true; A.messages.airdrop(session, {}, ctx); session.dead = false;
  const { saveMany } = ctx.db.characters; ctx.db.characters.saveMany = () => { throw new Error('disk full'); };
  assert.throws(() => A.messages.airdrop(session, {}, ctx), /disk full/);
  ctx.db.characters.saveMany = saveMany;
  assert.equal(inv.gold, gold0);
  assert.ok(A.dropsIn(ctx, 'island', Date.now(), 0).some((d) => d.id === phoenix.id), 'still there');
  p.send({ t: 'airdrop' });
  await until('opened', () => sys(/phoenix chest bursts/));
  assert.ok(inv.gold >= gold0 + 80, 'at least 80 gold');
  await until('gone', () => p.of('airdrops').some((m) => m.gone.includes(phoenix.id)));
  const k = p.of('sys').length;
  p.send({ t: 'airdrop' });
  await until('once', () => p.of('sys').length > k && sys(/nothing here to open/));
  // somebody else who tries in the same moment hears that they were beaten to it, but not later
  const other = { ...session, character: { ...session.character, id: -1 }, send: (m) => heard.push(m.text) }, heard = [];
  A.messages.airdrop(other, {}, ctx);
  const clock = Date.now; Date.now = () => clock() + 4000;
  try { A.messages.airdrop(other, {}, ctx); } finally { Date.now = clock; }
  assert.deepEqual(heard, ['Someone else opened it first.', 'There is nothing here to open.']);
  // and it stays opened after a restart: another server on the same database
  assert.ok(!A.dropsIn({ db: ctx.db, game: ctx.game, world: ctx.world }, 'island', Date.now(), 0).some((d) => d.id === phoenix.id));
  // a white crate, opened online: the loot is yours and it's gone. One that has stood for 10 minutes is gone too
  let kw = A.supplyCurrent(ctx, 0, clock()) + 1; while (A.supplyTier(A.supplyRandom(ctx, 'island', 0, kw, 'tier')) > 0) kw++;
  const tw = A.supplyTime(ctx, 0, kw), white = A.dropsIn(ctx, 'island', tw + 60e3, 0).find((d) => d.kind === 'supply'), gold1 = inv.gold;
  place(ctx, session, { area: 'island', x: white.x + 1, y: white.y, z: white.z });
  const says = [], me = { ...session, send: (m) => { if (m.t === 'sys') says.push(m.text); } };
  try {
    Date.now = () => tw + A.SUPPLY.stay; A.messages.airdrop(me, {}, ctx);
    Date.now = () => tw + 60e3; A.messages.airdrop(session, {}, ctx);
  } finally { Date.now = clock; }
  assert.deepEqual(says, ['There is nothing here to open.']);
  assert.ok(inv.gold >= gold1 + 40, 'at least 40 gold');
  await until('white crate opened', () => sys(/^White supply drop: /));
  assert.ok(!A.dropsIn(ctx, 'island', tw + 61e3, 0).some((d) => d.id === white.id));
  // a crate above your level stays shut
  const high = list.find((d) => d.kind === 'supply' && A.SUPPLY.tiers[d.tier].level > session.character.level);
  if (high) {
    place(ctx, session, { area: 'island', x: high.x, y: high.y, z: high.z });
    p.send({ t: 'airdrop' });
    await until('too low', () => sys(/needs level \d+ to open/));
  }
  ws.close();
});
