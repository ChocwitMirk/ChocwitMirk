// S50: the golden falcon (home, your newest bed, resting, enemies close by) and the admins' /goto.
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
import { place, wakeSpot } from '../src/players.mjs';
import { asClass } from './as-class.mjs';

test('the golden falcon and /goto', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-falcon-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 300) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'angler', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'angler', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Simon', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], inv = inventoryOf(ctx, session), area = welcome.area;
  const have = (id) => (inv.L.bag.includes(id) ? inv.count(id) : 0);   // count() alone says 1 for something you don't have
  const sys = (re) => p.of('sys').some((m) => re.test(m.text));

  const FALCON = 40300, S = ctx.world.spawnPoint(ctx.world.startArea), at = (P, q, r = 3) => Math.hypot(P.x - q.x, P.z - q.z) < r;
  const quiet = () => { for (const r of ctx.creatures.get(session.area).all) if (Math.hypot(r.x - session.pos.x, r.z - session.pos.z) < 60) r.dead = true; };
  const tryIt = async () => { p.send({ t: 'falcon' }); await new Promise((r) => setTimeout(r, 1100)); };
  const rested = () => change(ctx, [session], () => { inv.L.falconAt = 0; inv.changed(); });

  assert.equal(have(FALCON), 0, 'nobody gets one for free');
  await tryIt();
  assert.ok(sys(/You have no golden falcon/));
  change(ctx, [session], () => { inv.give(FALCON, 1); inv.changed(); });
  // home without a bed: the start area's spawn
  const far = ctx.world.standSpot(area, S.x + 60, S.z + 30);
  place(ctx, session, { area, ...far }); quiet();
  await tryIt();
  assert.ok(at(session.pos, S), 'home');
  assert.equal(p.of('falcon').length, 1);
  assert.equal(have(FALCON), 1, 'the falcon stays yours');
  // resting
  await tryIt();
  assert.ok(sys(/is resting/));
  assert.equal(p.of('falcon').length, 1);
  // an enemy close by
  rested(); quiet();
  const rat = ctx.creatures.get(area).add('Rat', session.pos.x + 4, session.pos.z);
  rat.aggro = true;
  await tryIt();
  assert.ok(sys(/won't come (with a rat so close|while you are fighting)/));
  rat.dead = true;
  // another player's blow counts as a fight
  session.foughtAt = Date.now();
  await tryIt();
  assert.ok(sys(/while you are fighting/));
  session.foughtAt = 0;
  // nor does it carry somebody home who may not walk into a house: they attacked or killed a player
  const { barred } = ctx.pvp; ctx.pvp.barred = () => true;
  await tryIt();
  assert.ok(sys(/won't come while safe houses are shut to you/)); assert.equal(p.of('falcon').length, 1);
  ctx.pvp.barred = barred;

  ctx.db.accounts.setAdmin(session.account.id, true);
  // an admin's /goto to another area, and refusals
  const other = [...ctx.world.areas.keys()].find((k) => !['underwater', 'arena', area].includes(k));
  const standing = async () => { p.send({ t: 'move', seq: session.seq + 1, ...session.pos, vx: 0, vz: 0, anim: '0', area: session.area }); await until('standing', () => !session.motion.first); };
  await standing();
  p.send({ t: 'chat', ch: 'say', text: `/goto ${other}` });
  await until('the other area', () => session.area === other);
  await standing();
  p.send({ t: 'chat', ch: 'say', text: '/goto nowhere' });
  await until('no such area', () => sys(/no area or player/));
  assert.equal(p.of('area').at(-1).area, other);

  // with a bed, it flies there, also from another area
  const bed = { area, kind: 'bed', id: 1, x: far.x, y: far.y, z: far.z }, real = ctx.buildings.bed;
  ctx.buildings.bed = (a) => (a === area ? bed : null);
  t.after(() => { ctx.buildings.bed = real; });
  rested();
  for (let i = 0; i < 14 && session.area !== area; i++) { quiet(); await tryIt(); }
  assert.equal(session.area, area);
  assert.ok(at(session.pos, bed));
  assert.equal(p.of('falcon').at(-1).to, 'your bed');

  // L251: not to a bed on the old Mainland, nor to one on the Home Island for whoever has sailed: no ship leaves from there for them, and waking up after a death goes there no more either
  const { homeSpot } = ctx.buildings, dead = { x: 0, y: 0, z: 0 }; t.after(() => { ctx.buildings.homeSpot = homeSpot; });
  for (const [there, left] of [['rookgaard', false], ['rookgaard', true], ['island', true]]) {
    change(ctx, [session], () => { inv.data.leftTutorial = left; inv.L.falconAt = 0; inv.changed(); });
    ctx.buildings.bed = (a) => (a === there ? { ...bed, ...ctx.world.spawnPoint(there) } : null);
    ctx.buildings.homeSpot = (a) => (a === there ? { x: 1, y: 2, z: 3, yaw: 0, home: 1 } : null);
    const n = p.of('falcon').length;
    for (let i = 0; i < 14 && p.of('falcon').length === n; i++) { quiet(); await tryIt(); }
    assert.equal(p.of('falcon').length, n + 1); assert.notEqual(p.of('falcon').at(-1).to, 'your bed'); assert.equal(session.area, left ? 'lootalulu' : ctx.world.startArea);
    assert.notEqual(wakeSpot(ctx, session.character, left, left ? 'lootalulu' : 'island', dead).area, there === 'island' ? 'island' : 'rookgaard');
  }
  change(ctx, [session], () => { inv.data.leftTutorial = false; inv.changed(); }); place(ctx, session, { area, ...far });

  // someone who isn't an admin
  ctx.db.accounts.setAdmin(session.account.id, false);
  p.send({ t: 'chat', ch: 'say', text: `/goto ${other}` });
  await until('refused', () => sys(/Only an admin/));
  assert.equal(session.area, area);
});
