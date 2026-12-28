// Every piece together over real connections: accounts, a character each, walking, chat, leaving and coming back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { startServer } from '../src/main.mjs';
import { place } from '../src/players.mjs';
import { asClass } from './as-class.mjs';

test('two players register, meet, talk, leave and come back where they were', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-together-'));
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
  const until = async (what, fn) => { for (const end = Date.now() + 60000; Date.now() < end;) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  async function account(name, character) {
    await post('/api/register', { account: name, password: 'a long password' });
    const { token } = await post('/api/login', { account: name, password: 'a long password' });
    const made = asClass(server.ctx, await post('/api/characters', { name: character, look: {} }, token), 'knight');
    return async () => {
      const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], closed: false, send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
      ws.on('message', (d) => p.got.push(JSON.parse(d)));
      ws.on('close', () => { p.closed = true; });
      ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.371' }));
      p.welcome = await until('welcome', () => p.of('welcome')[0]);
      return p;
    };
  }
  const joinA = await account('first', 'Anna'), joinB = await account('second', 'Bertil');
  const a = await joinA(), b = await joinB();
  assert.deepEqual(b.welcome.players.map((p) => p.name), ['Anna']);
  await until('Anna sees Bertil', () => a.of('join').some((m) => m.name === 'Bertil'));

  const at = { ...a.welcome.pos, x: Math.round((a.welcome.pos.x + 0.3) * 100) / 100 }, move = (seq, pos) => a.send({ t: 'move', seq, ...pos, vx: 0, vz: 0, anim: 'walk', area: a.welcome.area });
  move(1, at);
  await until('Bertil sees Anna move', () => b.of('st').some((m) => m.p[0][1] === at.x && m.p[0][5] === 'walk'));
  move(2, { ...at, x: at.x + 50 });
  assert.equal((await until('the correction', () => a.of('fix')[0])).x, at.x);
  a.send({ t: 'chat', ch: 'say', text: 'hello' });
  await until('chat', () => b.of('chat').some((m) => m.name === 'Anna' && m.text === 'hello'));

  a.send({ t: 'bye' });
  await until('Anna is gone', () => a.closed && b.of('leave').length === 1);
  const back = await joinA();
  assert.equal(back.welcome.pos.x, at.x);

  const sword = back.welcome.character.data.inv.legends.knight.equip.weapon;
  back.send({ t: 'inv', op: 'unequip', from: 'slot:weapon', item: sword });
  await until('Bertil sees the empty hand', () => b.of('join').some((m) => m.name === 'Anna' && m.look.gear.w === null));
  back.send({ t: 'inv', op: 'drop', from: 'bag:0', item: sword });
  const [gid] = await until('Bertil sees the sword on the ground', () => b.of('items').flatMap((m) => m.add).find((r) => r[1] === sword));
  b.send({ t: 'pickup', gid });
  await until('Bertil has it', () => b.of('invset').some((m) => m.slots.mine?.bag?.includes(sword)));

  // Bertil builds a foundation out in the woods; Anna sees it when she gets there
  const [A, B] = ['Anna', 'Bertil'].map((n) => [...server.ctx.players.values()].find((s) => s.character.name === n)), plot = { area: 'rookgaard', ...server.ctx.world.standSpot('rookgaard', -120, -160) };
  server.ctx.game['app/game/build.js'].Build.prototype.anywhere = true;   // (no house may go there any more, F163)
  const say = (kind) => b.send({ t: 'build', kind, tier: 'thatch', x: plot.x, y: plot.y, z: plot.z + 4, yaw: 0 });
  place(server.ctx, B, plot);
  say('foundation');
  await until('no materials', () => b.of('sys').some((m) => /^Needs /.test(m.text)));
  B.character.data.inv.legends.knight.exp = 4200;
  change(server.ctx, [B], () => { for (const m of [5901, 90010, 90011]) assert.ok(inventoryOf(server.ctx, B).give(m, 10)); });
  say('foundation');
  const mine = await until('Bertil has a foundation', () => b.of('pieces').flatMap((m) => m.add)[0]);
  assert.deepEqual([mine[1], mine[2], mine[9]], ['foundation', 'thatch', true]);
  assert.equal(back.of('pieces').length, 0);
  place(server.ctx, A, plot);
  assert.equal((await until('Anna sees it', () => back.of('pieces').flatMap((m) => m.add)[0]))[9], false);

  // Bertil kills a troll, so for now the loot is Bertil's and not Anna's
  const creatures = server.ctx.creatures.get('rookgaard'), troll = creatures.add('Troll', B.pos.x + 1, B.pos.z, 0, B.pos.y);
  troll.def = { ...troll.def, loot: [{ id: 2148, chance: 100000, countmax: 1 }] };
  troll.hp = 1;
  let swing = 0;   // some blows miss, so keep swinging. With 1 health left it runs away, so Bertil keeps up with it
  const body = await until('Bertil kills it and sees the loot', () => { if (swing++ % 20 === 0) { if (!troll.dead) place(server.ctx, B, { area: 'rookgaard', x: troll.x - 1, y: troll.y, z: troll.z }); b.send({ t: 'attack', target: { nid: troll.nid }, kind: 'melee' }); } return b.of('body')[0]; });
  // a troll with 1 health left runs away between two blows: whoever wants the loot has to walk over to it
  for (const p of [A, B]) place(server.ctx, p, { area: 'rookgaard', x: body.x + (p === A ? 0.5 : -0.5), y: body.y, z: body.z });
  back.send({ t: 'loot', corpse: body.corpse, all: true });
  await until('Anna has to wait', () => back.of('sys').some((m) => /whoever killed it/.test(m.text)));
  b.send({ t: 'loot', corpse: body.corpse, slot: 0 });
  await until('Bertil has the gold', () => b.of('invset').some((m) => m.slots.mine?.stack?.[2148] >= 1));

  server.ctx.db.accounts.setAdmin(server.ctx.db.accounts.byName('second').id, true);
  b.send({ t: 'chat', ch: 'say', text: '/kick anna enough for today' });
  await until('Anna is kicked', () => back.closed && back.of('kick').length === 1);
  await until('the answer', () => b.of('sys').some((m) => m.text === 'Kicked Anna.'));
});
