// L5: a Sorcerer online: every spell on the wheel, wands, mana, magic level, the magic shield and Shapeshift.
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
import { regenStep } from '../src/regen.mjs';
import { asClass } from './as-class.mjs';

test('the sorcerer: spells, wands, mana, magic level, the magic shield and Shapeshift', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-sorcerer-'));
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
  await post('/api/register', { account: 'sorcerer', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'sorcerer', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Merla', look: {} }, token), 'sorcerer');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.425' }));
  const alive = setInterval(() => ws.readyState === ws.OPEN && p.send({ t: 'ping' }), 5000);
  t.after(() => { clearInterval(alive); ws.close(); });
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character, inv = inventoryOf(ctx, session), C = ctx.creatures.get(welcome.area), P = session.pos;
  const { SPELLS, CLASS_WHEEL, CLASS_KIT } = ctx.game['app/data/spells.js'], { WANDS } = ctx.game['app/data/wands.js'], { SHOTS } = ctx.game['app/data/attacks.js'], { expForLevel } = ctx.game['app/game/inventory.js'];
  C.sim._behave = () => {};
  P.yaw = 0;
  const level = (n, ml = 20) => change(ctx, [session], () => { inv.L.exp = expForLevel(n); inv.L.mlvl = ml; inv.changed(); });
  const wear = (weapon) => change(ctx, [session], () => { inv.L.equip = weapon ? { weapon } : {}; inv.changed(); });
  const bear = (x, z) => { const r = C.add('Bear', P.x + x, P.z + z, 0, P.y); r.hp = r.maxHp = 1e6; return r; };
  const near = bear(0, 2), side = bear(1, 2.2), behind = bear(0, -2);
  await until('awake', () => [near, side, behind].every((r) => C.sim.list.includes(r)));
  const places = [near, side, behind].map((r) => [r, r.x, r.z]);
  const fresh = () => {
    c.mana = 5000; c.hp = 50; session.magic = { cd: {}, group: {} }; session.buffs = {}; session.lastShot = -1e9; p.got.length = 0;
    for (const [r, x, z] of places) Object.assign(r, { hp: 1e6, x, z, kx: 0, kz: 0 });
  };
  const used = (n, what) => until(`${what}: ${n} mana`, () => c.mana === 5000 - n);
  const told = (re) => until(String(re), () => p.of('sys').some((m) => re.test(m.text)));
  level(150); wear();

  // every spell on the wheel: the mana it costs, who it hits, and that it can't be cast again at once
  for (const id of CLASS_WHEEL.sorcerer) {
    fresh();
    const sp = SPELLS[id], ask = () => p.send({ t: 'cast', spell: id, target: { nid: near.nid }, x: P.x, z: P.z + (sp.range || 1) });
    ask();
    if (sp.group === 'attack') {
      await until(id, () => near.hp < 1e6);
      assert.equal(side.hp < 1e6, sp.shape === 'wave' || sp.shape === 'area', `${id} and the one beside it`);
      assert.equal(behind.hp < 1e6, sp.shape === 'area', `${id} and the one behind`);
      const [, high] = sp.formula({ level: 150, magic: 20, skill: 10, weaponAttack: 0 }), { dmg } = await until(id, () => p.of('hit').find((m) => m.to.nid === near.nid));
      assert.ok(dmg > 0 && dmg <= high * 1.5, `${id} ${dmg} ${high}`);
    } else if (sp.group === 'healing') await until(id, () => c.hp > 60);
    else await until(id, () => p.of('buff').some((m) => m.kind === sp.buff.kind && m.secs === sp.buff.duration));
    await used(sp.mana, id);
    ask(); await told(/exhausted/);
  }

  const { wandPower } = ctx.game['app/sim/combat-rules.js'];
  // every wand: its mana (3 times as much charged), its damage, always a hit, and the charged pulse's splash
  const wands = [...WANDS.values()].filter((w) => w.kind === 'wand'); assert.ok(wands.length > 8, String(wands.length));
  for (const w of wands) for (const move of ['wandBolt', 'wandPulse']) {
    wear(w.id); fresh();
    const big = move === 'wandPulse';
    p.send({ t: 'attack', target: { nid: near.nid }, kind: 'wand', move });
    const hit = await until(`${w.id} ${move}`, () => p.of('hit').find((m) => m.to.nid === near.nid));
    assert.ok(hit.dmg > 0 && hit.dmg <= w.max * wandPower('sorcerer', (inv.L.mlvl || 0) + (w.ml || 0)) * (big ? SHOTS.wand.heavyMul : 1) * 1.5, `${w.id} ${move} ${hit.dmg}`);
    await used(w.mana * (big ? 3 : 1), `${w.id} ${move}`);
    assert.equal(side.hp < 1e6, big, `${move} and the one beside it`);
  }
  // L154: each hits at its whole reach, and not 4 m beyond it
  const { shotRange } = await import('../src/combat.mjs'), { MOVES } = ctx.game['app/data/attacks.js'], away = bear(-9, 0);
  for (const w of wands) {
    wear(w.id); fresh();
    const reach = shotRange(ctx.game, MOVES.wandBolt, inv.equipped('weapon')), put = (d) => Object.assign(away, { hp: 1e6, x: P.x - d, z: P.z, kx: 0, kz: 0, trail: [] }), ask = () => p.send({ t: 'attack', target: { nid: away.nid }, kind: 'wand', move: 'wandBolt' });
    assert.ok(reach >= 10, `${w.id} ${reach}`);
    put(reach + 4); ask(); put(reach + 4); await new Promise((r) => setTimeout(r, 60)); assert.equal(away.hp, 1e6, `${w.id} too far`); assert.equal(c.mana, 5000);
    put(reach + (away.radius || 0.2)); ask(); await until(`${w.id} at ${reach} m`, () => away.hp < 1e6);
  }
  C.remove(away);
  // fired at nothing, the mana goes too and trains magic level; without the level, the class or the mana nothing happens
  const wand = wands.find((w) => w.level > 10), fire = (move = 'wandBolt') => p.send({ t: 'attack', target: { nid: near.nid }, kind: 'wand', move });
  wear(wand.id); fresh();
  const L0 = JSON.stringify(inv.L); p.send({ t: 'shoot', move: 'wandBolt' }); await used(wand.mana, 'at nothing'); assert.notEqual(JSON.stringify(inv.L), L0);
  level(8); fresh(); fire(); await told(/You need level/);
  level(150); fresh(); c.mana = wand.mana - 1; fire(); await told(/Not enough mana/);
  wear([...WANDS.values()].find((w) => w.kind === 'rod').id); fresh(); fire('rodBolt'); await told(/Only druids/i);
  assert.equal(near.hp, 1e6);

  // mana spent raises the magic level, and mana comes back at the class's rate
  level(60, 0); wear();
  for (let i = 0; i < 100 && !inv.L.mlvl; i++) { fresh(); p.send({ t: 'cast', spell: 'energyWave', target: { nid: near.nid } }); await used(SPELLS.energyWave.mana, 'Energy Wave'); }
  assert.equal(inv.L.mlvl, 1); await until('the news', () => p.of('skill').some((m) => m.skill === 'magic' && m.level === 1));
  c.mana = 0; session.regen = null; for (let i = 0; i < 60; i++) regenStep(ctx, session, 1);
  assert.ok(Math.abs(c.mana - CLASS_KIT.sorcerer.regen * 60) <= 2, String(c.mana));

  // the magic shield: mana first, then health, and the page hears how much
  fresh(); c.mana = 1000; c.hp = 400; session.buffs = { manaShield: { until: 1e12 } };
  const o = C.sim.others.find((x) => x.onSpellHit), burn = (n) => { p.got.length = 0; o.onSpellHit(near, { name: 'fire', range: 7 }, n, 'fire'); return until('it burns', () => p.of('hit').find((m) => m.to.player)); };
  let h = await burn(100); assert.equal(h.soak, 100); assert.equal(h.dmg, 0); assert.equal(c.hp, 400); assert.ok(Math.abs(c.mana - 900) < 5);
  c.mana = 30; h = await burn(100); assert.ok(h.soak >= 30 && h.soak < 35); assert.equal(h.dmg, 100 - h.soak); assert.equal(c.hp, 400 - h.dmg);

  // Shapeshift: mana, then the creature you become, once a cast
  fresh(); c.hp = 400;
  const bearMe = () => p.send({ t: 'dis', d: { k: 'l', n: 'Bear' } });
  bearMe(); await told(/Cast Shapeshift/);
  p.send({ t: 'cast', spell: 'shapeshift' }); await until('it works', () => p.of('buff').some((m) => m.kind === 'shapeshift' && m.secs === 30));
  await used(SPELLS.shapeshift.mana, 'Shapeshift');
  bearMe(); await until('a bear', () => session.disguise?.d.n === 'Bear');
  assert.ok(session.disguise.until - Date.now() > 28000);
  p.send({ t: 'dis', d: null }); await until('you again', () => !session.disguise);
});
