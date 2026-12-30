// L145: signing off while players fight (Q16). Who stays lying, who vanishes and who can be robbed, in every kind of place.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { place } from '../src/players.mjs';
import { asClass } from './as-class.mjs';

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const until = async (what, fn) => { for (let i = 0; i < 400; i++) { const v = fn(); if (v) return v; await wait(20); } throw new Error('never happened: ' + what); };

async function world(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-signoff-')), errors = [];
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e?.stack ?? ''}`) };
  const server = await startServer({ config, areas: ['island', 'lootalulu', 'newisland', 'homestead'], log }), { ctx } = server;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); assert.deepEqual(errors, []); });
  const post = async (where, body, token) => (await fetch(`http://localhost:${server.port}${where}`, { method: 'POST', body: JSON.stringify(body), headers: token ? { Authorization: `Bearer ${token}` } : {} })).json();
  const person = async (name, exp) => {
    await post('/api/register', { account: name, password: 'a long password' });
    const { token } = await post('/api/login', { account: name, password: 'a long password' });
    const { character: { id } } = asClass(ctx, await post('/api/characters', { name, look: {} }, token), 'knight');
    const c = ctx.db.characters.byId(id); c.data.inv.legends.knight.exp = exp; assert.ok(ctx.db.characters.save(c));
    return { id, saved: () => ctx.db.characters.byId(id), async join() {
      const p = { got: [], closed: false }, ws = p.ws = new WebSocket(`ws://localhost:${server.port}/ws`);
      ws.on('message', (d) => p.got.push(JSON.parse(d)));
      ws.on('close', () => { p.closed = true; });
      p.send = (m) => ws.send(JSON.stringify(m));
      p.said = (re) => p.got.find((m) => m.t === 'sys' && re.test(m.text));
      ws.on('open', () => p.send({ t: 'enter', token, characterId: id, protocol: 1, gameVersion: '1' }));
      p.me = await until(name + ' enters', () => ctx.players.get(id));
      p.at = (area, x, y, z) => { place(ctx, p.me, { area, x, y, z }); p.me.motion.first = false; p.me.safeUntil = 0; p.me.wakes = false; };
      return p;
    } };
  };
  const body = (area, id) => [...ctx.creatures.get(area).all].find((r) => r.asleep?.id === id && !r.dead);
  const inBed = async (area, at, fn) => { const { bedNear } = ctx.buildings; ctx.buildings.bedNear = (a) => (a === area ? { kind: 'bed', ...at } : null); try { return await fn(); } finally { ctx.buildings.bedNear = bedNear; } };
  return { ctx, person, body, inBed };
}

test('closing the game in a fight: who lies there, and who can be hurt', { timeout: 60000 }, async (t) => {
  const { ctx, person, body, inBed } = await world(t), Z = ctx.game['app/game/zones.js'];
  const vera = await person('Vera', 20000), low = await person('Lowell', 4200), hugo = await (await person('Hugo', 60000)).join();
  const spot = (area, x, z) => ({ area, ...ctx.world.standSpot(area, x, z) }), house = ([a, b, c, d, lo]) => ({ area: 'newisland', x: (a + c) / 2, y: lo + 0.6, z: (b + d) / 2 });
  const carlin = ctx.world.get('lootalulu').meta.safeAreas.find((z) => z.name === 'Carlin');
  const wild = spot('lootalulu', 200, 200), street = spot('newisland', 68, 143), home = spot('island', -23, -348), indoors = house(Z.HOUSES.newisland[20]);
  /** they close the game in the middle of a battle: 'gone', 'hurt' or 'safe' */
  const closes = async (who, at, bed) => {
    const p = await who.join();
    p.at(at.area, at.x, at.y, at.z); hugo.at(at.area, at.x + 0.8, at.y, at.z);
    p.me.battleAt = Date.now();
    p.send({ t: 'bye' });
    await until('told to stay', () => p.got.find((m) => m.t === 'battle' && m.stay));   // signing off properly is refused everywhere
    assert.ok(!p.closed);
    const leaves = async () => { p.ws.terminate(); await until('gone', () => !ctx.players.has(who.id)); };
    await (bed ? inBed(at.area, at, leaves) : leaves());
    const r = body(at.area, who.id);
    if (!r) return 'gone';
    return ctx.creatures.get(at.area).sim.hit(r, 50, hugo.me.pos.x, hugo.me.pos.z, { by: hugo.me, blockArmor: false }) ? 'hurt' : 'safe';
  };
  assert.equal(await closes(vera, wild), 'hurt');
  assert.equal(await closes(vera, wild, true), 'hurt', 'a bed protects only once the battle is over (S73)');
  assert.equal(await closes(vera, street), 'hurt', 'a street in Kyra');
  assert.equal(await closes(vera, indoors), 'gone', 'a house in a town');
  assert.equal(await closes(vera, spot('lootalulu', carlin.x, carlin.z)), 'gone', 'a street in Carlin');
  // where nobody could have attacked them awake, a bed is never worse than none
  assert.equal(await closes(vera, indoors, true), 'safe', 'a house in a town');
  assert.equal(await closes(vera, home, true), 'safe', 'the Home Island');
  assert.equal(await closes(low, wild), 'gone', 'below level 10');
  assert.equal(await closes(low, wild, true), 'safe', 'below level 10');
});

test('killed, closed the page at once, and found asleep: they hear of both', { timeout: 60000 }, async (t) => {
  const { ctx, person, body } = await world(t), vera = await person('Vera', 20000), hugo = await (await person('Hugo', 60000)).join();
  let v = await vera.join();
  const { sim } = ctx.creatures.get('newisland'), sp = ctx.world.spawnPoint('newisland');
  v.at('newisland', sp.x, sp.y, sp.z); hugo.at('newisland', sp.x + 1, sp.y, sp.z);
  v.me.character.hp = 1; sim.hit(ctx.pvp.standIn(v.me), 99, hugo.me.pos.x, hugo.me.pos.z, { by: hugo.me });
  await until('she dies', () => v.got.find((m) => m.t === 'died'));
  v.at('newisland', sp.x, sp.y, sp.z);   // (out of the temple, where her body would vanish)
  v.ws.terminate();
  await until('gone', () => !ctx.players.has(vera.id));
  const r = body('newisland', vera.id); r.hp = 1;
  hugo.at('newisland', r.x + 1, r.y, r.z);
  let n = 0;
  await until('Hugo kills the body', () => { if (n++ % 20 === 0) hugo.send({ t: 'attack', target: { nid: r.nid }, kind: 'melee' }); return vera.saved().data.sleep?.fate; });
  v = await vera.join();
  await until('told of the first', () => v.said(/Just before you left you were killed by Hugo/));
  await until('and of the second', () => v.said(/While you slept, Hugo found you/));
});

test('the page counts as the server does', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), from = (start, chars) => { const at = page.indexOf(start); assert.ok(at > 0, start); return page.slice(at, at + chars); };
  assert.match(from('  async _died(m) {', 200), /this\.battleUntil = 0;/, 'a death ends the battle (sleepers.mjs player:died)');
  assert.match(from('function sleepSpot() {', 300), /x: cm\(ctrl\.pos\.x\)/, 'places reach the server in centimetres');
  assert.match(from('function sleeperLocked(say, body) {', 700), /safeFromPlayers\(areaKey, P\)/, 'nobody attacks a sleeper from inside a house in a town');
});
