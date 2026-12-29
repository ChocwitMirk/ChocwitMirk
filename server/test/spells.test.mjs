// S39: over a real connection, a sorcerer's attack spell kills a rat (mana spent, experience gained), casting again at once
// is refused, a healing spell heals, and a knight can't cast a sorcerer's spell.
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
import { bitten } from '../src/combat.mjs';
import { asClass } from './as-class.mjs';

test('spells on the server: attack, exhaustion, healing, vocation', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-spells-'));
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
  await post('/api/register', { account: 'caster', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'caster', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Morgana', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character;
  session.motion && (session.motion.first = false);
  const C = ctx.creatures.get(welcome.area), P = session.pos, inv = inventoryOf(ctx, session);
  ctx.world.inSafeZone = () => null; C.sim.keepOut = null;
  const near = (v, want, what) => assert.ok(v >= want && v <= want + 3, `${what}: ${v}, wanted ${want} (+ a little natural regeneration)`);
  const sys = (re) => p.of('sys').some((m) => re.test(m.text));

  // a knight can't cast a sorcerer's spell
  const { expForLevel } = ctx.game['app/game/inventory.js'];
  change(ctx, [session], () => { inv.L.exp = expForLevel(20); inv.changed(); });
  c.mana = 200;
  p.send({ t: 'cast', spell: 'flameStrike' });
  await until('refused', () => sys(/needs another vocation/i));

  // a sorcerer's Flame Strike kills a rat next to them: mana spent, experience gained
  c.vocation = 'sorcerer';
  const rat = C.add('Rat', P.x + 1.5, P.z, 0, P.y);
  rat.hp = 1;
  const xp0 = inv.L.exp, mana0 = c.mana;
  p.send({ t: 'cast', spell: 'flameStrike', target: { nid: rat.nid } });
  await until('the rat dies', () => rat.dead);
  near(c.mana, mana0 - 20, 'Flame Strike costs 20 mana');
  await until('experience', () => inv.L.exp > xp0);
  await until('the hit was told', () => p.of('hit').some((m) => m.to.nid === rat.nid && m.kind === 'spell'));   // it may still be on its way

  // at once again: exhausted
  p.send({ t: 'cast', spell: 'flameStrike' });
  await until('exhausted', () => sys(/exhausted/i));
  near(c.mana, mana0 - 20, 'no mana for a refused cast');

  // Light Healing heals
  c.hp = 5;
  p.send({ t: 'cast', spell: 'lightHealing' });
  await until('healed', () => c.hp > 5);
  near(c.mana, mana0 - 40, 'Light Healing costs 20 mana');
  assert.ok(p.of('stats').some((m) => m.hp === c.hp), 'stats say so');

  // Magic Shield: mana takes a creature's blow first
  c.mana = 300;
  p.send({ t: 'cast', spell: 'magicShield' });
  const on = await until('the buff', () => p.of('buff').find((m) => m.kind === 'manaShield'));
  assert.equal(on.secs, 200);
  const hp1 = c.hp = 100, m1 = c.mana;
  bitten(ctx, { session, dmg: 30, kind: 'spell', creature: { nid: 999, x: P.x + 1, y: P.y, z: P.z, def: { name: 'Test' } } });
  assert.equal(c.hp, hp1, 'no hit points lost');
  assert.ok(m1 - c.mana >= 29 && m1 - c.mana <= 30, `the mana took it (${m1 - c.mana})`);

  // runes: a light magic missile kills a rat and is used up; another at once is refused; an ultimate healing rune heals
  change(ctx, [session], () => { inv.L.exp = expForLevel(60); inv.L.mlvl = 20; inv.give(2287, 3); inv.give(2273, 1); inv.changed(); });
  const rat2 = C.add('Rat', P.x + 3, P.z, 0, P.y);
  rat2.hp = 1;
  const lmm = inv.count(2287);
  p.send({ t: 'rune', rune: 'lmm', target: { nid: rat2.nid } });
  await until('the rat dies', () => rat2.dead);
  assert.equal(inv.count(2287), lmm - 1, 'one rune used up');
  await until('the hit was told', () => p.of('hit').some((m) => m.to.nid === rat2.nid && m.kind === 'rune'));
  p.send({ t: 'rune', rune: 'lmm' });
  await until('exhausted', () => p.of('sys').filter((m) => /exhausted/i.test(m.text)).length >= 2);
  assert.equal(inv.count(2287), lmm - 1, 'no rune used for a refused try');
  // a fire field rune: the field lasts, a rat walking into it burns, and the player is told where it lies
  change(ctx, [session], () => { inv.give(2301, 1); inv.changed(); });
  await new Promise((r) => setTimeout(r, 2100));   // the attack-rune exhaustion
  p.send({ t: 'rune', rune: 'firefield', x: P.x + 4, z: P.z });
  const fieldMsg = await until('the field', () => p.of('field')[0]);
  assert.equal(fieldMsg.kind, 'fire');
  const walker = C.add('Rat', fieldMsg.x, fieldMsg.z, 0, fieldMsg.y);
  const whp = walker.hp;
  await until('the rat burns', () => walker.hp < whp || walker.dead);

  // a magic wall: creatures and players can't go through it while it stands
  change(ctx, [session], () => { inv.give(2293, 1); inv.changed(); });
  await new Promise((r) => setTimeout(r, 2100));
  p.send({ t: 'rune', rune: 'magicwall', x: P.x, z: P.z + 3 });
  const wallMsg = await until('the wall', () => p.of('wall')[0]);
  assert.equal(wallMsg.look, 'magic');
  assert.equal(wallMsg.secs, 20);
  assert.ok(ctx.wallAt(session.area, wallMsg.x, wallMsg.y, wallMsg.z), 'a body there would be inside the wall');
  assert.ok(C.sim.blockers.some((b) => Math.hypot(b.x - wallMsg.x, b.z - wallMsg.z) < 0.01), 'creatures are blocked too');
  assert.ok(C.sim.blocked ? C.sim.blocked(wallMsg.x, wallMsg.z, wallMsg.y) : true, 'the creature code sees it');

  // convince creature: a rat follows Morgana; animate dead: a body nearby rises as her skeleton
  change(ctx, [session], () => { inv.give(2290, 1); inv.give(2316, 1); inv.changed(); });
  await new Promise((r) => setTimeout(r, 2100));
  c.mana = 500;
  const pet = C.add('Rat', P.x + 2, P.z, 0, P.y);
  p.send({ t: 'rune', rune: 'convince', target: { nid: pet.nid } });
  await until('the rat is convinced', () => pet.friend);
  assert.equal(pet.owner && pet.owner.session, session, 'it follows its owner');
  assert.ok(c.mana <= 500 - 200 + 3, 'convincing a rat costs 200 mana');
  const dead = C.add('Rat', P.x - 1.5, P.z, 0, P.y);
  C.sim.hit(dead, 9999, P.x, P.z, { blockArmor: false });
  assert.ok(dead.dead);
  await new Promise((r) => setTimeout(r, 2100));
  const before = new Set(C.all);
  p.send({ t: 'rune', rune: 'animatedead' });
  const risen = await until('a skeleton rises', () => [...C.all].find((r) => !before.has(r) && r.kind === 'Skeleton'));
  assert.ok(risen.friend && risen.owner && risen.owner.session === session, 'the skeleton serves Morgana');
  // a summon has no pet record: its blows used to throw here, and stopped the area's creatures for that tick
  assert.doesNotThrow(() => C.sim.onFriendHit(risen, pet, 1));

  c.hp = 5;
  p.send({ t: 'rune', rune: 'uh' });
  await until('healed by the rune', () => c.hp > 5);
  assert.ok(inv.bagIndex(2273) < 0, 'the healing rune was used up');   // (count() still remembers a stack size: the game reads bagIndex first too)

  // S60: Destroy Field takes the fire field away, for everyone near; Disintegrate turns a body to dust; Antidote is used up;
  // Stealth hides you from creatures until you attack
  const wait = () => new Promise((r) => setTimeout(r, 2100));
  change(ctx, [session], () => { inv.give(2261, 3); inv.give(2310, 3); inv.give(2266, 1); inv.give(2283, 1); inv.changed(); });
  await wait();
  p.send({ t: 'rune', rune: 'destroyfield', x: fieldMsg.x, z: fieldMsg.z });
  await until('cleared', () => p.of('cleared').some((m) => m.what === 'field'));
  assert.ok(!ctx.fields.get(session.area).some((f) => Math.hypot(f.x - fieldMsg.x, f.z - fieldMsg.z) < 1.6), 'the field is gone');
  await wait();
  const dust = C.add('Rat', P.x + 2, P.z + 2, 0, P.y);
  C.sim.hit(dust, 9999, P.x, P.z, { blockArmor: false });
  p.send({ t: 'rune', rune: 'disintegrate', x: dust.x, z: dust.z });
  await until('dust', () => dust.dust);
  p.send({ t: 'rune', rune: 'antidote' });
  await until('antidote used', () => inv.bagIndex(2266) < 0);
  p.send({ t: 'rune', rune: 'stealth' });
  await until('stealth', () => p.of('buff').some((m) => m.kind === 'stealth'));
  assert.ok(session.stealth > Date.now());
  const { attack } = await import('../src/combat.mjs'), foe = C.add('Rat', P.x + 1, P.z, 0, P.y);
  attack(session, { t: 'attack', target: { nid: foe.nid }, kind: 'melee' }, ctx);
  assert.equal(session.stealth, 0, 'attacking breaks it');
  // Freddy, 2026-12-29: Light and then Great Light: the mana goes, and the buff comes with its own name, which says how far it lights
  for (const [spell, name, secs, mana] of [['light', 'Light', 360, 20], ['greatLight', 'Great Light', 660, 60]]) {
    await new Promise((r) => setTimeout(r, 2100));
    const m = c.mana = 300;
    p.send({ t: 'cast', spell });
    const b = await until(name, () => p.of('buff').find((q) => q.kind === 'light' && q.name === name));
    assert.equal(b.secs, secs); near(c.mana, m - mana, `${name} costs ${mana} mana`);
  }
  ws.close();
});
