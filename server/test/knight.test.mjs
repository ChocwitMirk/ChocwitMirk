// L3: a Knight online fights as in single player (combat.onHit, hurt and castSpell in the game's main script).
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

test('a knight: sweeps, clubs, fists, every blow and spell, and blocking what creatures throw', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-knight-'));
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
  await post('/api/register', { account: 'knight', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'knight', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Brunhild', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.421' }));
  const alive = setInterval(() => ws.readyState === ws.OPEN && p.send({ t: 'ping' }), 5000);
  t.after(() => { clearInterval(alive); ws.close(); });
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character, inv = inventoryOf(ctx, session), C = ctx.creatures.get(welcome.area), P = session.pos;
  const { MOVES, ATTACK_PROFILES } = ctx.game['app/data/attacks.js'], { SPELLS, CLASS_WHEEL } = ctx.game['app/data/spells.js'], { expForLevel, itemById } = ctx.game['app/game/inventory.js'];
  C.sim._behave = () => {};
  P.yaw = 0;   // facing +z
  const wear = (weapon, shield) => change(ctx, [session], () => { inv.L.equip = { ...(weapon && { weapon }), ...(shield && { shield }) }; inv.changed(); });
  change(ctx, [session], () => { inv.L.exp = expForLevel(150); inv.L.mlvl = 20; inv.changed(); });
  const bear = (x, z) => { const r = C.add('Bear', P.x + x, P.z + z, 0, P.y); r.hp = r.maxHp = 1e6; return r; };
  const clear = (...rs) => { for (const r of rs) C.remove(r); };
  const awake = (...rs) => until('awake', () => rs.every((r) => C.sim.list.includes(r)));
  const strike = async (r, move) => { session.lastBlow = -1e9; p.got.length = 0; p.send({ t: 'attack', target: { nid: r.nid }, kind: 'melee', move }); return until(`${move} lands`, () => p.of('hit').find((m) => m.to.nid === r.nid)); };

  // a wide sweep reaches everything in front, a narrow chop only what it's aimed at, and nothing behind or out of reach
  wear(2386);
  const ahead = bear(0, 1.5), left = bear(1.5, 0.3), behind = bear(0, -1.6), far = bear(0, 5);
  await awake(ahead, left, behind, far);
  await strike(ahead, 'axeSweep');
  await until('the other one', () => p.of('hit').some((m) => m.to.nid === left.nid && m.dmg > 0));
  assert.equal(behind.hp, 1e6); assert.equal(far.hp, 1e6);
  left.hp = 1e6;
  await strike(ahead, 'axeChopC');
  assert.equal(left.hp, 1e6);
  // both kills of one sweep pay
  ahead.hp = left.hp = 1;
  await strike(ahead, 'axeSweep');
  assert.ok(ahead.dead && left.dead);
  await until('two rewards', () => p.of('sys').filter((m) => /^You killed Bear/.test(m.text)).length === 2);
  clear(ahead, left, behind, far);

  // every blow in the knight's tables lands, and clubs push and stun
  const foe = bear(0, 1.5); await awake(foe);
  const held = { sword: 2376, axe: 2386, club: 2398, sword2: 2377, axe2: 2378, club2: 2391, fist: undefined };
  const blows = new Map(Object.keys(held).flatMap((k) => Object.values(ATTACK_PROFILES.knight[k]).flat(3).filter((m) => MOVES[m]).map((m) => [m, held[k]])));
  assert.ok(blows.size > 25, `${blows.size} blows`);
  for (const [id, weapon] of blows) {
    wear(weapon);
    foe.kx = foe.kz = foe.atkT = 0; foe.x = P.x; foe.z = P.z + 1.5;
    const hit = await strike(foe, id);
    assert.ok(hit.dmg > 0, id);
    assert.equal(hit.fx, MOVES[id].stun ? 'stunned' : undefined, id);
    if (MOVES[id].stun) assert.ok(foe.atkT > MOVES[id].stun - 0.3, id);
  }
  clear(foe);
  // trained fists stun small creatures
  wear();
  change(ctx, [session], () => { inv.L.skills = { ...inv.L.skills, fist: 50 }; inv.changed(); });
  const small = C.add('Wolf', P.x, P.z + 1.2, 0, P.y); small.hp = 1e6; await awake(small);
  let stunned = false;   // 15% of the punches that hurt
  for (let i = 0; i < 150 && !stunned; i++) { small.x = P.x; small.z = P.z + 1.2; stunned = (await strike(small, 'jab1')).fx === 'stunned'; }
  assert.ok(stunned);
  assert.ok(small.stunUntil > C.sim.clock);
  clear(small);

  // every spell on the knight's wheel does something
  wear(2376);
  const near = bear(0, 1.5), side = bear(1.6, 0.6); await awake(near, side);
  for (const id of CLASS_WHEEL.knight) {
    c.mana = 5000; c.hp = 50; session.magic = { cd: {}, group: {} }; session.buffs = {}; near.hp = side.hp = 1e6; near.x = P.x; near.z = P.z + 1.5; p.got.length = 0;
    const sp = SPELLS[id];
    p.send({ t: 'cast', spell: id, target: { nid: near.nid } });
    if (sp.group === 'attack') { await until(id, () => near.hp < 1e6); if (sp.shape === 'area') assert.ok(side.hp < 1e6, id); }
    else if (sp.group === 'healing') await until(id, () => c.hp > 60);
    else await until(id, () => p.of('buff').some((m) => m.kind === sp.buff.kind));
    assert.ok(c.mana < 5000 - sp.mana + 20, `${id} takes its mana`);
  }
  clear(near, side);

  // what a creature throws takes time to land; a shield or a two-hander can block or parry it, and magic goes through
  const goblin = C.add('Goblin', P.x, P.z + 6, 0, P.y); await awake(goblin);
  const o = C.sim.others.find((x) => x.onSpellHit), stone = { name: 'physical', range: 7, shootEffect: 'smallstone' };
  const shot = async (a, el, guard) => { c.hp = 600; session.guard = guard && { since: ctx.tick.now / 1000 - guard, held: false }; p.got.length = 0; o.onSpellHit(goblin, a, 200, el); return until('it lands', () => p.of('hit').find((m) => m.from.nid === goblin.nid)); };
  wear(2376, 2509);
  const open = await shot(stone, 'physical', 0);
  assert.equal(open.kind, 'thrown'); assert.equal(open.blocked, undefined);
  const flew = p.of('thrown')[0]; assert.equal(flew.look, 'stone'); assert.ok(Math.abs(flew.secs - 6 / 11) < 0.1, String(flew.secs));
  const blocked = await shot(stone, 'physical', 60);
  assert.equal(blocked.blocked, 'blocked'); assert.ok(blocked.dmg < open.dmg / 1.5, `${blocked.dmg} ${open.dmg}`);
  wear(2377);
  assert.equal(itemById(2377).slotType, 'two-handed');
  assert.equal((await shot(stone, 'physical', 60)).blocked, 'blocked');
  wear(2376, 2509);
  assert.equal((await shot({ name: 'fire', range: 7, shootEffect: 'fire' }, 'fire', 60)).blocked, undefined);
  // the guard goes up while it flies: parried
  session.guard = null; p.got.length = 0; c.hp = 600; o.onSpellHit(goblin, stone, 200, 'physical');
  await until('it flies', () => p.of('thrown')[0]);
  await new Promise((r) => setTimeout(r, flew.secs * 1000 - 130)); p.send({ t: 'block', on: true });
  const parried = await until('it lands', () => p.of('hit').find((m) => m.from.nid === goblin.nid));
  assert.equal(parried.blocked, 'parried'); assert.equal(parried.dmg, 0);
});
