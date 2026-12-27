import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { checkServer } from '../shared/protocol.mjs';
import { loadConfig } from '../src/config.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { startServer } from '../src/main.mjs';
import { place } from '../src/players.mjs';
import { asClass } from './as-class.mjs';

const WILD = [-120, -160];

test('players together (L9): shields, hard blows, marks for the party and stamina, over real connections', { timeout: 60000 }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-l9-')), errors = [];
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island', 'rookgaard'], log: { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e?.stack ?? ''}`) } }), { ctx } = server;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); assert.deepEqual(errors, []); });
  const post = async (where, body, token) => (await fetch(`http://localhost:${server.port}${where}`, { method: 'POST', body: JSON.stringify(body), headers: token ? { Authorization: `Bearer ${token}` } : {} })).json();
  const until = async (what, fn) => { for (let i = 0; i < 200; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  async function person(name, ip, vocation = 'knight') {
    await post('/api/register', { account: name, password: 'a long password' });
    const { token } = await post('/api/login', { account: name, password: 'a long password' });
    const { character: { id } } = asClass(server.ctx, await post('/api/characters', { name, look: {} }, token), vocation);
    const c = ctx.db.characters.byId(id); c.data.inv.legends[vocation].exp = 20000; assert.ok(ctx.db.characters.save(c));
    return { id, saved: () => ctx.db.characters.byId(id), async join() {
      const p = { id, got: [], closed: false }, ws = new WebSocket(`ws://localhost:${server.port}/ws`);
      ws.on('message', (d) => { const m = JSON.parse(d), r = checkServer(m); if (!r.ok) errors.push(r.error); p.got.push(m); });
      ws.on('close', () => { p.closed = true; });
      ws.on('open', () => p.send({ t: 'enter', token, characterId: id, protocol: 1, gameVersion: '1' }));
      p.send = (m) => ws.send(JSON.stringify(m));
      p.said = (re) => p.got.find((m) => m.t === 'sys' && re.test(m.text));
      p.me = await until(name + ' enters', () => ctx.players.get(id));
      p.me.ip = ip; p.inv = inventoryOf(ctx, p.me);
      p.to = (x, z, area = 'rookgaard') => { place(ctx, p.me, { area, ...ctx.world.standSpot(area, x, z) }); p.me.motion.first = false; };
      p.hit = (other, kind = 'melee', move) => { p.me.lastBlow = p.me.lastShot = 0; p.send({ t: 'attack', target: { player: other.id }, kind, ...(move && { move }) }); };
      p.bye = async () => { p.me.battleAt = 0; p.send({ t: 'bye' }); await until(name + ' leaves', () => p.closed && !ctx.players.has(id)); };
      return p;
    } };
  }
  const WOODEN_SHIELD = 2512, a = await (await person('Anna', '1.1.1.1')).join(), b = await (await person('Bertil', '2.2.2.2')).join(), c = await (await person('Cecilia', '3.3.3.3', 'sorcerer')).join();
  const hp = (p) => p.me.character.hp, now = () => ctx.tick.now / 1000, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  a.to(...WILD); b.to(WILD[0] + 1, WILD[1]); c.to(WILD[0] + 1, WILD[1] + 2);
  { const C = ctx.creatures.get('rookgaard'); for (const r of [...C.all]) C.remove(r); }   // a wild one that comes by and bites would count as hunting below
  const faces = (p, q) => { p.me.pos.yaw = Math.atan2(q.me.pos.x - p.me.pos.x, q.me.pos.z - p.me.pos.z); };
  const heavy = Object.values(ctx.game['app/data/attacks.js'].MOVES).find((m) => Array.isArray(m.dmg) && m.power >= 0.7 && !m.shot && !m.spell && !m.tool).id;
  const light = Object.values(ctx.game['app/data/attacks.js'].MOVES).find((m) => Array.isArray(m.dmg) && m.power < 0.5 && !m.shot && !m.spell && !m.tool).id;
  const blow = async (move = light) => { await sleep(150); b.me.character.hp = 150; b.got.length = 0; a.hit(b, 'melee', move); return until('a blow', () => b.got.find((m) => m.t === 'hit' && m.to.player === b.id)); };
  change(ctx, [b.me], () => { b.inv.give(WOODEN_SHIELD, 1); b.inv.L.equip.shield = WOODEN_SHIELD; b.inv.changed(); });

  // a raised shield stops most of a blow from the front, none from behind; raised just in time it parries
  faces(b, a); b.me.guard = { since: now() - 5, held: true };
  const front = await blow(heavy);
  assert.equal(front.blocked, 'blocked'); assert.ok(!front.hard, 'and it never staggers');
  b.me.pos.yaw += Math.PI;
  const back = await blow(heavy);
  assert.equal(back.blocked, undefined); assert.ok(back.dmg > front.dmg); assert.equal(back.hard, true, 'a hard blow staggers');
  assert.ok(!(await blow()).hard, 'a light one doesn\'t');
  b.me.pos.yaw += Math.PI; b.me.guard = { since: Infinity, held: true };
  const parry = await blow(heavy);
  assert.deepEqual([parry.blocked, parry.dmg, hp(b) >= 150], ['parried', 0, true]);
  // magic goes through a shield
  b.me.guard = { since: now() - 5, held: true }; faces(b, c);
  const { SPELLS, CLASS_WHEEL } = ctx.game['app/data/spells.js'], bolt = CLASS_WHEEL.sorcerer.find((id) => SPELLS[id].group === 'attack' && SPELLS[id].shape === 'missile' && (SPELLS[id].lvl || 1) <= 11);
  c.me.character.mana = 500; b.me.character.hp = 150; b.got.length = 0; c.send({ t: 'cast', spell: bolt, target: { player: b.id } });
  assert.equal((await until('a spell', () => b.got.find((m) => m.t === 'hit' && m.to.player === b.id))).blocked, undefined);
  b.me.guard = null;

  // marks: the party sees them, in the same area, and nobody else
  const pin = { t: 'pin', x: a.me.pos.x + 5, y: a.me.pos.y, z: a.me.pos.z, kind: 'enemy', label: 'Bear' };
  a.send(pin); await sleep(80);
  a.send({ t: 'party', op: 'invite', id: b.id }); await until('an invitation', () => b.got.some((m) => m.t === 'pinv')); b.send({ t: 'party', op: 'accept' });
  await until('a party', () => ctx.party.same(a.id, b.id));
  assert.ok(![...b.got, ...c.got].some((m) => m.t === 'pin'), 'strangers see none');
  a.send(pin);
  const seen = await until('Bertil sees it', () => b.got.find((m) => m.t === 'pin'));
  assert.deepEqual([seen.from, seen.name, seen.kind, seen.label, seen.x], [a.id, 'Anna', 'enemy', 'Bear', pin.x]);
  a.send({ ...pin, x: pin.x + 400 }); b.got.length = 0; await sleep(80);
  assert.ok(!b.got.some((m) => m.t === 'pin'), 'not that far'); assert.ok(!c.got.some((m) => m.t === 'pin'));

  // party members can't hurt each other until the leader allows it
  b.me.character.hp = 150; a.hit(b); await until('Anna hears why', () => a.said(/Friendly fire is off/)); assert.ok(hp(b) >= 150);
  const heard = () => a.got.filter((m) => /Friendly fire is off/.test(m.text)).length, before = heard();   // M20: once, not at every blow
  for (let i = 0; i < 4; i++) { await sleep(1100); a.hit(b); }
  await sleep(200); assert.equal(heard(), before); assert.ok(hp(b) >= 150);
  a.send({ t: 'party', op: 'ff', on: true }); await until('friendly fire', () => ctx.party.friendlyFire(a.id, b.id));
  a.hit(b); await until('it hurts', () => hp(b) < 150);
  a.send({ t: 'party', op: 'ff', on: false }); await until('no more', () => !ctx.party.friendlyFire(a.id, b.id));

  // hunting uses up stamina: with spells, and by sharing the party's kill; fighting players doesn't
  const C = ctx.creatures.get('rookgaard'), stamina = (p) => p.me.character.data.inv.stamina.m, set = (...ps) => { for (const p of ps) p.me.character.data.inv.stamina = { m: 1000 }; };
  for (const p of [a, b, c]) p.me.character.data.inv.stamina = { m: 1000 };
  await sleep(1200); set(a, b, c); await sleep(1200);
  assert.deepEqual([a, b, c].map(stamina), [1000, 1000, 1000], 'blows between players are no hunt');
  let r = C.add('Bear', c.me.pos.x + 3, c.me.pos.z, 0, c.me.pos.y); r.hp = r.maxHp = 1e6; r.atkT = 1e9;
  c.me.magic = null; c.me.character.mana = 500; c.send({ t: 'cast', spell: bolt, target: { nid: r.nid } });
  await until('Cecilia hunts', () => stamina(c) < 1000);
  C.remove(r); r = C.add('Troll', a.me.pos.x + 1, a.me.pos.z, 0, a.me.pos.y); r.def = { ...r.def, armor: 0 }; r.hp = 1; r.atkT = 1e9; set(b);
  const had = [a, b, c].map((p) => p.inv.L.exp);
  await until('a kill', () => { if (r.dead) return true; a.me.lastBlow = 0; a.send({ t: 'attack', target: { nid: r.nid }, kind: 'melee' }); return false; });
  await until('Bertil hunts too', () => stamina(b) < 1000);
  const got = [a, b, c].map((p, i) => p.inv.L.exp - had[i]);
  assert.ok(got[0] > 0 && got[0] === got[1] && got[2] === 0, `shared evenly: ${got}`);

  // Mass Healing (CM: "Heal the party too"): members close by, not strangers, not those too far off, and nobody comes back from the dead
  const d = await (await person('Dagny', '4.4.4.4', 'druid')).join();
  change(ctx, [d.me], () => { d.inv.L.exp = ctx.game['app/game/inventory.js'].expForLevel(60); d.inv.changed(); });
  a.send({ t: 'party', op: 'invite', id: d.id }); await until('an invitation', () => d.got.some((m) => m.t === 'pinv')); d.send({ t: 'party', op: 'accept' });
  await until('three of them', () => ctx.party.same(b.id, d.id));
  const mass = async (then) => { await sleep(80); for (const p of [a, b, c, d]) { p.me.character.hp = 20; p.got.length = 0; } then?.(); d.me.magic = null; d.me.character.mana = 500; d.send({ t: 'cast', spell: 'massHealing' }); await until('Dagny is healed', () => hp(d) > 25); await sleep(80); };
  a.to(WILD[0] + 1, WILD[1]); d.to(...WILD); c.to(WILD[0], WILD[1] + 1); b.to(WILD[0] + 12, WILD[1]);
  a.me.buffs = { paralyze: { from: 0, until: Infinity, mul: 0.5 } };
  await mass();
  assert.ok(hp(a) > 25, 'Anna is close by'); assert.ok(!a.me.buffs.paralyze, 'and can walk again');
  assert.ok(hp(b) <= 25, 'Bertil is too far off'); assert.ok(hp(c) <= 25, 'Cecilia is not in the party');
  assert.ok(a.said(/Dagny's Mass Healing: \+\d+/)); assert.ok(d.said(/Mass Healing: Anna \+\d+/));
  for (const p of [a, c, d]) assert.ok(p.got.some((m) => m.t === 'fx' && m.n === 'heal' && m.a[1].look === 'heal' && m.a[1].n === 2), 'everyone near sees it, in the look of the spell (F107)');
  // L148: the mana is gone, so the caster reads which hurt member got nothing; not about strangers, the healthy, the dead or those far from here
  const missed = () => d.got.filter((m) => m.t === 'sys' && m.kind === 'note').map((m) => m.text);
  assert.deepEqual(missed(), ['Bertil is too far away for Mass Healing. It reaches 4 metres.']);
  assert.ok(!a.said(/too far/) && !b.said(/too far/), 'only the caster reads it');
  a.to(WILD[0] - 9, WILD[1]); await mass(); assert.deepEqual(missed(), ['Anna and Bertil are too far away for Mass Healing. It reaches 4 metres.']);
  a.to(WILD[0] + 1, WILD[1]); b.to(WILD[0] + 45, WILD[1]); await mass(); assert.deepEqual(missed(), [], '45 metres off, he is not with them');
  b.to(WILD[0] + 12, WILD[1]); await mass(() => { b.me.character.hp = 1e6; }); assert.deepEqual(missed(), [], 'he needs no healing');
  b.to(WILD[0], WILD[1] - 1); await mass(() => { b.me.pos.y += 4; }); assert.deepEqual(missed(), ['Bertil is too far above or below you for Mass Healing. It reaches 4 metres.']);
  b.to(WILD[0], WILD[1] - 1); b.me.dead = true; await mass(); assert.equal(hp(b), 20); assert.deepEqual(missed(), []); b.me.dead = false;
});
