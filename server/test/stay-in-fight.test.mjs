// L157 (Q100): whoever closes the game within 60 seconds of a fight with a player stays in the world for the rest of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { inventoryOf } from '../src/inventory.mjs';
import { place } from '../src/players.mjs';
import { command } from '../src/admin.mjs';
import { asClass } from './as-class.mjs';

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const until = async (what, fn) => { for (let i = 0; i < 400; i++) { const v = fn(); if (v) return v; await wait(20); } throw new Error('never happened: ' + what); };

async function world(t, areas = ['island', 'lootalulu']) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-stay-')), errors = [];
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e?.stack ?? ''}`) };
  const server = await startServer({ config, areas, log }), { ctx } = server;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); assert.deepEqual(errors, []); });
  const post = async (where, body, token) => (await fetch(`http://localhost:${server.port}${where}`, { method: 'POST', body: JSON.stringify(body), headers: token ? { Authorization: `Bearer ${token}` } : {} })).json();
  const person = async (name, exp) => {
    await post('/api/register', { account: name, password: 'a long password' });
    const { token } = await post('/api/login', { account: name, password: 'a long password' });
    const make = async (called) => (await asClass(ctx, await post('/api/characters', { name: called, look: {} }, token), 'knight')).character.id;
    const id = await make(name), c = ctx.db.characters.byId(id); c.data.inv.legends.knight.exp = exp; assert.ok(ctx.db.characters.save(c));
    const open = (characterId) => {
      const p = { got: [], closed: false }, ws = p.ws = new WebSocket(`ws://localhost:${server.port}/ws`);
      ws.on('message', (d) => p.got.push(JSON.parse(d)));
      ws.on('close', () => { p.closed = true; });
      p.send = (m) => ws.send(JSON.stringify(m));
      p.said = (re) => p.got.find((m) => m.t === 'sys' && re.test(m.text));
      ws.on('open', () => p.send({ t: 'enter', token, characterId, protocol: 1, gameVersion: '1' }));
      return p;
    };
    return { id, make, open, saved: () => ctx.db.characters.byId(id), async join() {
      const p = open(id);
      await until(name + ' is welcomed', () => p.got.find((m) => m.t === 'welcome'));
      p.me = ctx.players.get(id);
      p.at = (area, x, y, z) => { place(ctx, p.me, { area, x, y, z }); p.me.motion.first = false; p.me.safeUntil = 0; p.me.wakes = false; };
      return p;
    } };
  };
  const body = (area, id) => [...ctx.creatures.get(area).all].find((r) => r.asleep?.id === id && !r.dead);
  const hit = (by, id, dmg) => { const s = ctx.players.get(id); assert.equal(ctx.pvp.spared(by.me, s), null); return ctx.creatures.get(s.area).sim.hit(ctx.pvp.standIn(s), dmg, by.me.pos.x, by.me.pos.z, { by: by.me }); };
  const carlin = ctx.world.get('lootalulu').meta.safeAreas.find((z) => z.name === 'Carlin');
  const street = { area: 'lootalulu', ...ctx.world.standSpot('lootalulu', carlin.x, carlin.z) };
  return { server, ctx, person, body, hit, street, spot: (area, x, z) => ({ area, ...ctx.world.standSpot(area, x, z) }) };
}
const put = (p, at, dx = 0) => p.at(at.area, at.x + dx, at.y, at.z);
const pull = async (p) => { p.ws.terminate(); await until('the line is gone', () => p.me.stays || p.closed); await wait(60); };

test('closing the game in a fight with a player: you stand there for the rest of the 60 seconds, wherever players may fight', { timeout: 60000 }, async (t) => {
  const { ctx, person, body, hit, street, spot } = await world(t, ['island', 'lootalulu', 'newisland', 'homestead']), Z = ctx.game['app/game/zones.js'];
  const vera = await person('Vera', 20000), low = await person('Lowell', 4200), hugo = await (await person('Hugo', 60000)).join();
  const ship = ctx.world.spawnPoint('homestead');
  for (const [what, at] of [['a street in Carlin', street], ["Settler's Isle", spot('homestead', ship.x + 40, ship.z)], ['the wild', spot('lootalulu', 200, 200)]]) {
    const v = await vera.join();
    put(v, at); put(hugo, at, 0.8);
    v.me.fightAt = 0; hit(hugo, vera.id, 5);
    v.me.fightAt -= 20000;
    await wait(150); hugo.got.length = 0;   // (they came from somewhere else just now)
    await pull(v);
    assert.equal(ctx.players.get(vera.id), v.me, what);
    assert.ok(Math.abs(v.me.stays - Date.now() - 40000) < 3000, `${what}: the rest of the seconds`);
    assert.ok(hugo.got.filter((m) => m.t === 'leave').every((m) => m.id !== vera.id), 'nobody sees them go');
    assert.ok(!body(at.area, vera.id), 'they are awake');
    assert.ok(hit(hugo, vera.id, 5) > 0, what);
    const till = v.me.stays; hit(hugo, vera.id, 5); await wait(120);
    assert.equal(v.me.stays, till, 'more blows don\'t make it longer');
    v.me.stays = Date.now() - 1;
    await until('time is over', () => !ctx.players.has(vera.id));
    assert.equal(!!body(at.area, vera.id), what === 'the wild', `${what}: then as whoever signs off there`);
  }
  // where nobody can attack them, or without a fight with a player, they go at once as before
  const h = Z.HOUSES.newisland[20], indoors = { area: 'newisland', x: (h[0] + h[2]) / 2, y: h[4] + 0.6, z: (h[1] + h[3]) / 2 };
  for (const [who, at, fight] of [[vera, indoors, true], [vera, spot('island', -23, -348), true], [low, street, true], [vera, street, false]]) {
    const v = await who.join(); put(v, at);
    v.me.battleAt = Date.now(); if (fight) v.me.fightAt = Date.now(); else v.me.fightAt = Date.now() - 61000;
    await pull(v);
    await until('gone', () => !ctx.players.has(who.id));
  }
});

test('killed while they stood there: the same loss as awake, and the killer gets the same marks', { timeout: 60000 }, async (t) => {
  const { ctx, person, hit, street } = await world(t), vera = await person('Vera', 20000), hugo = await (await person('Hugo', 60000)).join();
  let v = await vera.join();
  put(v, street); put(hugo, street, 0.8);
  const { L } = inventoryOf(ctx, v.me), before = L.exp, pen = ctx.game['app/game/pvp.js'].deathPenalty({ level: v.me.character.level, exp: before, blessings: 0, wanted: false });
  hit(hugo, vera.id, 5);
  await pull(v);
  v.me.character.hp = 1; hit(hugo, vera.id, 99);
  await until('she is dead and gone', () => !ctx.players.has(vera.id));
  await until('Hugo hears it', () => hugo.said(/You murdered Vera\. /));
  const c = vera.saved();
  assert.equal(c.data.inv.legends.knight.exp, before - pen.exp);
  assert.ok(pen.exp > 0);
  assert.ok(!c.data.sleep.fate, 'not killed as a sleeper');
  v = await vera.join();
  await until('told', () => v.said(/While you were away you were killed by Hugo\./));
  assert.ok(!v.me.fightAt, 'the fight is over');
});

test('coming back in that time: in their body, with its health, and loading the map is no shelter', { timeout: 60000 }, async (t) => {
  const { ctx, person, body, hit, street } = await world(t), vera = await person('Vera', 20000), hugo = await (await person('Hugo', 60000)).join();
  const other = await vera.make('Verena');
  const v = await vera.join();
  put(v, street); put(hugo, street, 0.8);
  await until('Hugo sees her', () => hugo.me.sees.has(v.me));
  hit(hugo, vera.id, 5);
  await pull(v);
  hit(hugo, vera.id, 20);
  const { hp } = v.me.character, { pos } = v.me;
  const no = vera.open(other);
  const refused = await until('refused', () => no.got.find((m) => m.t === 'refuse'));
  assert.equal(refused.code, 'in_fight'); assert.match(refused.message, /Vera is still in a fight/);
  assert.equal(ctx.players.get(vera.id), v.me, 'she still stands there');
  hugo.got.length = 0;
  const w = await vera.join();
  assert.notEqual(w.me, v.me);
  assert.equal(w.me.character.hp, hp);
  assert.ok(Math.hypot(w.me.pos.x - pos.x, w.me.pos.z - pos.z) < 0.5);
  assert.ok(w.me.motion.first, 'her map still loads');
  assert.ok(ctx.battleLeft(w.me) >= 58, 'the last blow she took counts for signing off');
  assert.ok(hit(hugo, vera.id, 5) > 0);
  assert.ok(!hugo.got.some((m) => m.t === 'leave' && m.id === vera.id));
  assert.ok(!body('lootalulu', vera.id));
  await pull(w);
  assert.ok(ctx.players.get(vera.id)?.stays, 'and closing it again is no way out either');
});

test('an admin puts them out, and a server that stops keeps nobody', { timeout: 60000 }, async (t) => {
  const { server, ctx, person, hit, street } = await world(t), vera = await person('Vera', 20000), hugo = await (await person('Hugo', 60000)).join();
  let v = await vera.join();
  put(v, street); put(hugo, street, 0.8); hit(hugo, vera.id, 5);
  await pull(v);
  await command('kick Vera', ctx);
  await until('out', () => !ctx.players.has(vera.id));
  v = await vera.join();
  put(v, street); hit(hugo, vera.id, 5);
  await pull(v);
  assert.ok(ctx.players.get(vera.id)?.stays);
  await server.stop();
  assert.equal(ctx.players.size, 0);
});

test('when everybody from outside loses the line at once, it is nobody\'s own doing and nobody has to stand there', { timeout: 60000 }, async (t) => {
  const { ctx, person, hit, street } = await world(t), vera = await person('Vera', 20000), hanna = await person('Hanna', 60000);
  const v = await vera.join(), h = await hanna.join();
  put(v, street); put(h, street, 0.8);
  for (const [p, ip] of [[v, '203.0.113.5'], [h, '198.51.100.7']]) { p.me.ip = ip; p.me.home = ip; }   // two homes (addresses for examples)
  hit(h, vera.id, 5);
  await pull(v);
  assert.ok(ctx.players.get(vera.id)?.stays, 'the first might have done it herself');
  h.ws.terminate();
  await until('both are gone', () => !ctx.players.size);
});

test('taking the ship, or any way to another map, and closing the game while it loads is no way out either', { timeout: 60000 }, async (t) => {
  const { ctx, person, body, hit, street, spot } = await world(t, ['island', 'lootalulu', 'newisland']), vera = await person('Vera', 20000), hugo = await (await person('Hugo', 60000)).join();
  const v = await vera.join(), dock = spot('newisland', 68, 143);
  put(v, street); put(hugo, street, 0.8); hit(hugo, vera.id, 5);
  place(ctx, v.me, dock); assert.ok(v.me.motion.first, 'her map loads');
  await pull(v);
  assert.ok(ctx.players.get(vera.id)?.stays);
  put(hugo, dock, 0.8);
  assert.ok(hit(hugo, vera.id, 5) > 0);
  assert.ok(!body('newisland', vera.id));
});
