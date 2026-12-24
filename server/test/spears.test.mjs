// L2: thrown spears online, by the rules of throwSpear in the game's main script.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { SPEAR, WIND_UP, breakChance } from '../src/spears.mjs';
import { asClass } from './as-class.mjs';

test("spears: the game's numbers", () => {
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes(`const SPEAR = { minThrows: ${SPEAR.minThrows}, maxThrows: ${SPEAR.maxThrows}, breakHi: ${SPEAR.breakHi}, breakLo: ${SPEAR.breakLo}, tap: 0.18, speed: [${SPEAR.speed}`.replace(/,(\d)/, ', $1')));
  assert.ok(page.includes(`spear: ${WIND_UP} };`));
  assert.ok(page.includes('(w.attack || 20) * SHOTS.throw.mul) * k * (0.55 + 0.45 * power) * (move && move.heavy && power >= 1 ? 1.15 : 1)'));
  assert.ok(page.includes('const breaks = wear >= SPEAR.maxThrows || (wear >= SPEAR.minThrows && Math.random() < spearBreakChance(sk));'));
  assert.equal(breakChance(10), 0.34); assert.ok(Math.abs(breakChance(100) - 0.06) < 1e-9);
});

test('spears: thrown, stuck, dropped, taken back, worn and broken', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-spears-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  const random = Math.random; let stopped = false;
  t.after(async () => { Math.random = random; if (!stopped) await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 500) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'thrower', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'thrower', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Speara', look: {} }, token), 'paladin');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.420' }));
  const alive = setInterval(() => ws.readyState === ws.OPEN && p.send({ t: 'ping' }), 5000);
  t.after(() => { clearInterval(alive); ws.close(); });
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], inv = inventoryOf(ctx, session), C = ctx.creatures.get(welcome.area), P = session.pos;
  const ID = 2389, onGround = () => ctx.db.worldObjects.forArea(session.area).filter((o) => o.kind === 'item' && o.data.item === ID && !o.data.unseen);
  C.sim._behave = () => {};
  const pull = (r) => { for (const s of r.stuck || []) ctx.db.worldObjects.remove(s.row); r.stuck = null; };
  const held = () => (inv.L.equip.weapon === ID ? 1 : 0) + inv.coins(ID);
  const give = (n) => change(ctx, [session], () => { inv.L.spearWear = {}; delete inv.L.equip.weapon; inv.give(ID, n); inv.equipFromBag(inv.bagIndex(ID)); inv.changed(); });
  const throwIt = async (m, roll) => { session.lastShot = -1e9; p.got.length = 0; Math.random = () => roll; p.send(m); };
  const bear = C.add('Bear', P.x + 4, P.z, 0, P.y); bear.hp = bear.maxHp = 5000;
  await until('awake', () => C.sim.list.includes(bear));
  const at = (r, power = 1) => ({ t: 'attack', target: { nid: r.nid }, kind: 'ranged', move: 'spearThrow', power });

  give(2); assert.equal(held(), 2);
  await throwIt(at(bear), 0.5);
  const hit = await until('it hits', () => p.of('hit').find((m) => m.to.nid === bear.nid));
  assert.ok(hit.dmg > 0); assert.equal(hit.stuck, ID);
  assert.equal(held(), 1); assert.equal(inv.L.equip.weapon, ID, 'the next one is in your hand');
  assert.equal(bear.stuck.length, 1); assert.equal(onGround().length, 0);

  // wound up all the way hurts more than a tap, but only if there was time to
  const dmg = async (power, since) => { pull(bear); give(1); Math.random = () => 0.5; p.got.length = 0; session.lastShot = ctx.tick.now / 1000 - since; p.send(at(bear, power)); return (await until('a hit', () => p.of('hit').find((m) => m.to.nid === bear.nid))).dmg; };
  const full = await dmg(1, 60), soft = await dmg(0, 60), hasty = await dmg(1, 0.95);
  assert.ok(full > soft * 1.5, `${full} ${soft}`); assert.ok(hasty < full, `${hasty} ${full}`);

  // a miss lies beside it; a throw at nothing lies where it came down, leaning; too far is refused
  pull(bear); give(1);
  await throwIt(at(bear), 0.99);
  await until('a miss', () => p.of('hit').some((m) => m.miss));
  await until('it lies there', () => onGround().length === 1);
  let g = onGround()[0].data;
  assert.equal(held(), 0); assert.equal(g.wear, 1); assert.ok(Math.hypot(g.x - bear.x, g.z - bear.z) < 1.6);
  give(1);
  await throwIt({ t: 'shoot', move: 'spearThrow', power: 1, x: P.x, z: P.z + 200 }, 0.5);
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(held(), 1, 'nobody throws 200 m');
  await throwIt({ t: 'shoot', move: 'spearThrow', power: 1, x: P.x, z: P.z + 2 }, 0.5);
  await until('it came down', () => onGround().length === 2);
  assert.ok((await until('told', () => p.of('items').find((m) => m.leans))).leans[0].length === 3);
  g = onGround().find((o) => Math.hypot(o.data.x - P.x, o.data.z - P.z) < 2.5); assert.ok(g.data.lean); assert.ok(Math.abs(g.data.z - P.z - 2) < 0.02);

  // taking it: back in the empty hand, and it remembers its throws
  Math.random = random;
  p.send({ t: 'pickup', gid: g.id });
  await until('in the hand', () => inv.L.equip.weapon === ID);
  assert.deepEqual(inv.L.spearWear[ID], [1]);

  // the 10th throw breaks it, the 2nd never does
  await throwIt({ t: 'shoot', move: 'spearThrow', x: P.x, z: P.z + 2 }, 0);
  await until('thrown again', () => onGround().some((o) => o.data.wear === 2));
  give(1); change(ctx, [session], () => { inv.L.spearWear = { [ID]: [9] }; inv.changed(); });
  const lying = onGround().length;
  await throwIt({ t: 'shoot', move: 'spearThrow', x: P.x, z: P.z + 2 }, 0.99);
  await until('broken', () => p.of('sys').some((m) => /Your spear broke \(after 10 throws\)/.test(m.text)));
  assert.equal(held(), 0); assert.equal(onGround().length, lying);

  // it falls beside the body when the creature dies, and is kept when the server closes
  give(2); await throwIt(at(bear), 0.5); await until('stuck', () => bear.stuck?.length === 1);
  C.sim.hit(bear, 1e6, P.x, P.z, { by: session }); assert.ok(bear.dead);
  await until('it fell', () => onGround().length === lying + 1);
  const wolf = C.add('Bear', P.x + 4, P.z + 1, 0, P.y); wolf.hp = wolf.maxHp = 5000;
  await until('awake', () => C.sim.list.includes(wolf));
  await throwIt(at(wolf), 0.5); await until('stuck again', () => wolf.stuck?.length === 1);
  Math.random = random;
  const { DatabaseSync } = await import('node:sqlite');
  ws.close(); await server.stop(); stopped = true;
  const db = new DatabaseSync(config.database.file);
  const n = db.prepare("select count(*) n from world_objects where kind = 'item' and data like '%\"item\":2389%'").get().n; db.close();
  assert.equal(n, lying + 2);
});
