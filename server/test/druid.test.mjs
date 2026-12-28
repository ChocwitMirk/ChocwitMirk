// L6: a Druid online: every spell on the wheel, rods, healing yourself and a creature, conjuring, and poison given and taken.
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
import { asClass } from './as-class.mjs';

test('the druid: spells, rods, healing, conjuring and poison', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-druid-'));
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
  await post('/api/register', { account: 'druid', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'druid', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Eira', look: {} }, token), 'druid');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.427' }));
  const alive = setInterval(() => ws.readyState === ws.OPEN && p.send({ t: 'ping' }), 5000);
  t.after(() => { clearInterval(alive); ws.close(); });
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character, inv = inventoryOf(ctx, session), C = ctx.creatures.get(welcome.area), P = session.pos;
  const { SPELLS, CLASS_WHEEL } = ctx.game['app/data/spells.js'], { WANDS } = ctx.game['app/data/wands.js'], { SHOTS } = ctx.game['app/data/attacks.js'], { RUNES } = ctx.game['app/data/runes.js'], { expForLevel, itemById } = ctx.game['app/game/inventory.js'];
  const random = Math.random; t.after(() => { Math.random = random; });
  C.sim._behave = () => {};
  P.yaw = 0;
  change(ctx, [session], () => { inv.L.exp = expForLevel(150); inv.L.mlvl = 30; inv.changed(); });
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

  // every spell on the wheel
  for (const id of CLASS_WHEEL.druid) {
    fresh();
    const sp = SPELLS[id];
    p.send({ t: 'cast', spell: id, target: { nid: near.nid }, x: P.x, z: P.z + (sp.range || 1) });
    if (sp.group === 'attack') {
      await until(id, () => near.hp < 1e6);
      assert.equal(side.hp < 1e6, sp.shape === 'wave' || sp.shape === 'area', `${id} and the one beside it`);
      assert.equal(behind.hp < 1e6, sp.shape === 'area', `${id} and the one behind`);
    } else if (sp.group === 'healing') {
      await until(id, () => c.hp > 60);
      const [low, high] = sp.formula({ cls: 'Druid', level: 150, magic: 30 }); assert.ok(c.hp - 50 >= Math.floor(low) && c.hp - 50 <= Math.ceil(high), `${id} ${low} ${c.hp - 50} ${high}`);
    } else await until(id, () => p.of('buff').some((m) => m.kind === sp.buff.kind && m.secs === sp.buff.duration));
    await used(sp.mana, id);
  }
  // conjuring: 600 mana, and the rune is in the backpack
  fresh();
  const had = inv.coins(SPELLS.makeChameleon.makes);
  p.send({ t: 'cast', spell: 'makeChameleon' }); await used(SPELLS.makeChameleon.mana, 'Make Chameleon Rune'); assert.equal(inv.coins(SPELLS.makeChameleon.makes), had + 1);

  const { wandPower } = ctx.game['app/sim/combat-rules.js'];
  // every rod, plain and charged
  const rods = [...WANDS.values()].filter((w) => w.kind === 'rod'); assert.ok(rods.length > 8, String(rods.length));
  for (const w of rods) for (const move of ['rodBolt', 'rodPulse']) {
    wear(w.id); fresh();
    const big = move === 'rodPulse';
    p.send({ t: 'attack', target: { nid: near.nid }, kind: 'wand', move });
    const hit = await until(`${w.id} ${move}`, () => p.of('hit').find((m) => m.to.nid === near.nid));
    assert.ok(hit.dmg > 0 && hit.dmg <= w.max * wandPower('druid', (inv.L.mlvl || 0) + (w.ml || 0)) * (big ? SHOTS.wand.heavyMul : 1) * 1.5, `${w.id} ${move} ${hit.dmg}`);
    await used(w.mana * (big ? 3 : 1), `${w.id} ${move}`);
    assert.equal(side.hp < 1e6, big, `${move} and the one beside it`);
  }
  // L154: each hits at its whole reach, and not 4 m beyond it
  const { shotRange } = await import('../src/combat.mjs'), { MOVES } = ctx.game['app/data/attacks.js'], away = bear(-9, 0);
  for (const w of rods) {
    wear(w.id); fresh();
    const reach = shotRange(ctx.game, MOVES.rodBolt, inv.equipped('weapon')), put = (d) => Object.assign(away, { hp: 1e6, x: P.x - d, z: P.z, kx: 0, kz: 0, trail: [] }), ask = () => p.send({ t: 'attack', target: { nid: away.nid }, kind: 'wand', move: 'rodBolt' });
    assert.ok(reach >= 10, `${w.id} ${reach}`);
    put(reach + 4); ask(); put(reach + 4); await new Promise((r) => setTimeout(r, 60)); assert.equal(away.hp, 1e6, `${w.id} too far`); assert.equal(c.mana, 5000);
    put(reach + (away.radius || 0.2)); ask(); await until(`${w.id} at ${reach} m`, () => away.hp < 1e6);
  }
  C.remove(away);

  // healing runes: yourself, or the creature you aim at
  for (const rune of RUNES.filter((r) => r.kind === 'heal')) {
    change(ctx, [session], () => { inv.give(rune.item, 3); inv.changed(); });
    fresh(); let n = inv.coins(rune.item);
    p.send({ t: 'rune', rune: rune.id }); await until(rune.id, () => c.hp > 60); assert.equal(inv.coins(rune.item), --n);
    fresh(); near.hp = 1000;
    p.send({ t: 'rune', rune: rune.id, target: { nid: near.nid } }); await until(`${rune.id} on a creature`, () => near.hp > 1000); assert.equal(c.hp, 50); assert.equal(inv.coins(rune.item), --n);
    fresh(); near.x += 40; p.send({ t: 'rune', rune: rune.id, target: { nid: near.nid } }); await told(/close by/); assert.equal(inv.coins(rune.item), n);
  }

  // poison: an earth hit that hurts poisons you half the time, it fades and never kills, and Antidote cures it. A healing spell doesn't
  const o = C.sim.others.find((x) => x.onSpellHit);
  fresh(); c.hp = 500; session.buffs = {};
  Math.random = () => 0.3; o.onSpellHit(near, { name: 'earth', range: 7 }, 60, 'earth');
  await until('poisoned', () => p.of('buff').some((m) => m.kind === 'poison' && m.secs > 0)); Math.random = random;
  assert.ok(ctx.poison.left(session) >= 15);
  p.send({ t: 'cast', spell: 'lightHealing' }); await used(SPELLS.lightHealing.mana, 'Light Healing'); assert.ok(ctx.poison.left(session) > 0);
  c.hp = 2; await until('it stops at 1', () => c.hp === 1); await new Promise((r) => setTimeout(r, 100)); assert.ok(!session.dead);
  const cure = RUNES.find((r) => r.kind === 'cure');
  change(ctx, [session], () => { inv.give(cure.item, 1); inv.changed(); });
  session.magic = { cd: {}, group: {} }; p.got.length = 0;
  p.send({ t: 'rune', rune: cure.id }); await until('cured', () => p.of('buff').some((m) => m.kind === 'poison' && m.secs === 0)); assert.equal(ctx.poison.left(session), 0);
  assert.ok(itemById(cure.item));
});
