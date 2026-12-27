// L127: the way in for everybody breaks at once, while the server runs on (tools/tunnel.mjs stands in for the real one).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { bitten } from '../src/combat.mjs';
import { startServer } from '../src/main.mjs';
import { startTunnel } from '../tools/tunnel.mjs';

const PASSWORD = 'a long password', HOMES = { anna: '203.0.113.1', ben: '203.0.113.2', cleo: '203.0.113.3' };
const until = async (what, fn, ms = 20000) => { for (const t = Date.now(); Date.now() - t < ms;) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error(`never happened: ${what}`); };

async function open(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-outage-')), said = [];
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.server.behind_proxy = true; config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island'], log: { info: (m) => said.push(m), warn: (m) => said.push(m), error: (m, e) => said.push(`${m} ${e?.stack ?? ''}`) } }), { ctx } = server;
  let who = 'anna';
  const tunnel = await startTunnel({ to: `http://127.0.0.1:${server.port}`, who: () => HOMES[who] ?? who }), version = await ctx.pageVersion();
  t.after(async () => { await tunnel.stop(); await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (at, body, token) => (await fetch(tunnel.url + at, { method: 'POST', headers: token && { authorization: `Bearer ${token}` }, body: JSON.stringify(body) })).json();
  const people = {};
  for (const name of Object.keys(HOMES)) {
    who = name; await post('/api/register', { account: name, password: PASSWORD });
    const { token } = await post('/api/login', { account: name, password: PASSWORD }), { character } = await post('/api/characters', { name: name[0].toUpperCase() + name.slice(1), look: {} }, token);
    const p = people[name] = { id: character.id, got: [], session: () => ctx.players.get(character.id) };
    p.words = () => p.got.filter((m) => m.t === 'sys').map((m) => m.text);
    p.enter = async () => {
      who = name; p.got.length = 0;
      const ws = p.ws = new WebSocket(`${tunnel.url.replace('http', 'ws')}/ws`, { origin: tunnel.url });
      ws.on('error', () => {}); ws.on('message', (d) => p.got.push(JSON.parse(d)));
      ws.on('open', () => ws.send(JSON.stringify({ t: 'enter', token, characterId: character.id, protocol: 1, gameVersion: version })));
      const m = await until(`an answer for ${name}`, () => p.got.find((q) => q.t === 'welcome' || q.t === 'refuse'));
      assert.equal(m.t, 'welcome', m.message);
      p.session().motion.first = false;
      return m;
    };
    await p.enter();
  }
  const all = Object.values(people), bite = (p) => bitten(ctx, { session: p.session(), dmg: 20, kind: 'melee', creature: { nid: 1, kind: 'Orc', def: { name: 'Orc' } } });
  const party = async () => {
    const [a, ...rest] = all;
    for (const p of rest) { ctx.party.command(a.session(), `/party invite ${p.session().character.name}`); ctx.party.command(p.session(), '/party join'); await new Promise((r) => setTimeout(r, 720)); }
    assert.ok(rest.every((p) => ctx.party.same(a.id, p.id)));
  };
  return { ctx, tunnel, said, all, bite, party, ...people };
}

test('nobody from outside is heard any more: nothing hurts them, and they get back in at the first try', { timeout: 90000 }, async (t) => {
  const w = await open(t), { anna, ben, cleo } = w;
  assert.ok(w.bite(anna) > 0, 'an orc hurts her');
  // one line alone goes dead: that one can be hurt, as always
  ben.session().lineAt -= 6000; for (const t0 = Date.now(); Date.now() - t0 < 900;) { ben.session().lineAt = Date.now() - 6000; assert.ok(!ben.session().adrift); await new Promise((r) => setTimeout(r, 10)); }
  assert.ok(w.bite(ben) > 0);
  w.tunnel.quiet(true); w.tunnel.shut(true);
  await until('all are adrift', () => w.all.every((p) => p.session().adrift));
  assert.equal(w.bite(anna), 0);
  const hp = w.all.map((p) => p.session().character.hp);
  // the tunnel comes back in time: the same lines go on, and they can be hurt again
  w.tunnel.quiet(false); w.tunnel.shut(false);
  await until('all are heard', () => w.all.every((p) => !p.session().adrift));
  assert.deepEqual(w.all.map((p) => p.session().character.hp), hp); assert.ok(w.bite(anna) > 0);
  // it stays away: they leave the world before their pages give up, so nobody is told to wait for their own old line
  w.tunnel.quiet(true); w.tunnel.shut(true); const from = Date.now();
  await until('all have left', () => !w.ctx.players.size, 25000);
  assert.ok(Date.now() - from < 16500, `after ${Date.now() - from} ms`);
  assert.equal(w.said.filter((m) => /^Everybody from outside lost the connection/.test(m)).length, 1, w.said.join('\n'));
  w.tunnel.quiet(false); w.tunnel.shut(false);
  for (const p of [cleo, anna, ben]) await p.enter();
  await until('the host reads it', () => w.said.includes('Players from outside get through again.'));
  assert.deepEqual(w.said.filter((m) => /failed|Error/.test(m)), []);
});

test('a party waits for all its members when the way in broke for all of them', { timeout: 90000 }, async (t) => {
  const w = await open(t), { anna, ben, cleo } = w, now = Date.now;
  await w.party();
  w.tunnel.shut(true); w.tunnel.cut();
  await until('all have left', () => !w.ctx.players.size);
  assert.ok(w.said.some((m) => /^Everybody from outside lost the connection/.test(m)));
  let later = 0; Date.now = () => now() + later; t.after(() => { Date.now = now; });
  const wait = async (ms) => {   // in small steps, and whoever is here says something after each: 30 seconds without a word and they'd be gone
    for (; ms > 0; ms -= 20000) { later += Math.min(ms, 20000); for (const p of w.all) if (p.ws.readyState === 1) p.ws.send('{"t":"ping","n":1}'); await new Promise((r) => setTimeout(r, 60)); }
    await new Promise((r) => setTimeout(r, 2200));
  };
  await wait(300000); w.tunnel.shut(false);          // five minutes
  await anna.enter(); assert.ok(w.ctx.party.same(anna.id, ben.id));
  await wait(100000); assert.ok(w.ctx.party.same(anna.id, ben.id), 'the others have two minutes from when the first is back');
  await ben.enter(); assert.deepEqual(ben.words().filter((m) => /no longer/.test(m)), []);
  await wait(30000); assert.ok(!w.ctx.party.same(anna.id, cleo.id)); assert.ok(w.ctx.party.same(anna.id, ben.id));
  await until('Ben reads it', () => ben.words().some((m) => m.startsWith('Cleo was away for two minutes')));
});
