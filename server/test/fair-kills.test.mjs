// Who is kept out of the safe places after a kill (P1): not whoever was attacked first, and a murderer from when the red eyes end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { place } from '../src/players.mjs';
import { asClass } from './as-class.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, fn) => { for (let i = 0; i < 250; i++) { const v = fn(); if (v) return v; await wait(20); } throw new Error('never happened: ' + what); };
const WILD = [-120, -160];

async function world(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-fair-')), errors = [];
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island', 'rookgaard'], log: { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e?.stack ?? ''}`) } }), { ctx } = server;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); assert.deepEqual(errors, []); });
  const post = async (where, body, token) => (await fetch(`http://localhost:${server.port}${where}`, { method: 'POST', body: JSON.stringify(body), headers: token ? { Authorization: `Bearer ${token}` } : {} })).json();
  const person = async (name, dx) => {
    await post('/api/register', { account: name, password: 'a long password' });
    const { token } = await post('/api/login', { account: name, password: 'a long password' });
    const { character: { id } } = asClass(ctx, await post('/api/characters', { name, look: {} }, token), 'knight');
    const c = ctx.db.characters.byId(id); c.data.inv.legends.knight.exp = 20000; assert.ok(ctx.db.characters.save(c));
    const p = { id, saved: () => ctx.db.characters.byId(id) };
    p.join = async () => {
      p.got = []; p.closed = false;
      const ws = new WebSocket(`ws://localhost:${server.port}/ws`);
      ws.on('message', (d) => p.got.push(JSON.parse(d))); ws.on('close', () => { p.closed = true; });
      p.send = (m) => ws.send(JSON.stringify(m));
      ws.on('open', () => p.send({ t: 'enter', token, characterId: id, protocol: 1, gameVersion: '1' }));
      p.me = await until(name + ' enters', () => ctx.players.get(id));
      p.go();
    };
    p.go = () => { place(ctx, p.me, { area: 'rookgaard', ...ctx.world.standSpot('rookgaard', WILD[0] + dx, WILD[1]) }); p.me.motion.first = false; p.me.safeUntil = 0; p.me.wakes = false; };
    p.said = (re) => p.got.find((m) => m.t === 'sys' && re.test(m.text));
    p.bye = async () => { p.me.battleAt = 0; p.me.fightAt = 0; p.send({ t: 'bye' }); await until(name + ' leaves', () => p.closed && !ctx.players.has(id)); };
    await p.join();
    return p;
  };
  const hit = (by, to, dmg = 5) => { assert.equal(ctx.pvp.spared(by.me, to.me), null); ctx.creatures.get('rookgaard').sim.hit(ctx.pvp.standIn(to.me), dmg, by.me.pos.x, by.me.pos.z, { by: by.me }); };
  const kill = async (by, to) => { to.me.character.hp = 1; hit(by, to, 99); await until('dead', () => to.got.some((m) => m.t === 'died')); };
  const up = async (p) => { await until('up again', () => !p.me.dead); p.got.length = 0; p.go(); };
  const clock = ctx.game['app/game/clock.js'].clock;
  return { ctx, person, hit, kill, up, clock, body: (id) => [...ctx.creatures.get('rookgaard').all].find((r) => r.asleep?.id === id && !r.dead) };
}

test('online: whoever was attacked first may walk into a safe house right after the kill, also when both came back in between', { timeout: 60000 }, async (t) => {
  const { ctx, person, hit, kill, up } = await world(t), anna = await person('Anna', 0), bert = await person('Bert', 1);
  hit(bert, anna); hit(anna, bert);
  await bert.bye(); await bert.join(); await anna.bye(); await anna.join();   // who began is in Bert's save
  await kill(anna, bert);
  await until('told', () => anna.said(/^Bert is dead \(justified: they attacked you first\)\.$/));
  await wait(100);
  assert.ok(!anna.said(/shut to you/)); assert.equal(ctx.pvp.barred(anna.me), false); assert.ok(!anna.got.some((m) => m.t === 'marks' && m.lock));
  assert.equal(ctx.pvp.barred(bert.me), true, 'only the attacker is punished');
  // the next fight is a new one
  await up(bert); hit(anna, bert); await kill(anna, bert);
  await until('told', () => anna.said(/shut to you for 15 minutes, your own house too/)); assert.equal(ctx.pvp.barred(anna.me), true);
});

test('online: after a murder the red eyes come first and then the 15 minutes, through logging out too', { timeout: 60000 }, async (t) => {
  const { ctx, person, kill, clock } = await world(t), anna = await person('Anna', 0), bert = await person('Bert', 1);
  await kill(anna, bert);
  await until('told', () => anna.said(/shut to you for 1 hour and 15 minutes, your own house too/));
  await anna.bye(); await anna.join();
  const last = () => anna.got.filter((m) => m.t === 'marks').at(-1), m = await until('marks', last);
  assert.equal(m.eyes, 'red'); assert.ok(Math.abs(m.lock - m.left - 900) <= 1, `${m.lock} ${m.left}`);
  clock.play += m.left + 2;
  const calm = await until('normal eyes', () => last().eyes === 'none' && last()); assert.ok(calm.lock > 880 && calm.lock <= 900, String(calm.lock));
  assert.equal(ctx.pvp.marked(anna.me), false); assert.equal(ctx.pvp.barred(anna.me), true);
  clock.play += 900; assert.equal(ctx.pvp.barred(anna.me), false);
});

test('online: an attacker found asleep, and a friend who struck first', { timeout: 60000 }, async (t) => {
  const { ctx, person, hit, kill, up, body } = await world(t), anna = await person('Anna', 0), bert = await person('Bert', 1);
  hit(bert, anna); await bert.bye();
  assert.ok(bert.saved().data.pvp.me.first[anna.id] > 0);
  const r = await until('his body', () => body(bert.id)); r.hp = 1;
  anna.me.pos.yaw = Math.atan2(r.x - anna.me.pos.x, r.z - anna.me.pos.z);
  for (let i = 0; i < 40 && !r.dead; i++) { anna.me.lastBlow = 0; anna.send({ t: 'attack', target: { nid: r.nid }, kind: 'melee' }); await wait(150); }
  await until('killed', () => anna.said(/killed Bert in their sleep/));
  assert.ok(!anna.said(/shut to you/)); assert.equal(ctx.pvp.barred(anna.me), false);
  assert.equal(bert.saved().data.pvp.me.first[anna.id], undefined, 'that fight is over');
  await bert.join();
  const party = ctx.party; ctx.party = { ...party, same: () => true, friendlyFire: () => true };
  hit(bert, anna); await kill(anna, bert); await until('told', () => anna.said(/your party member/));
  assert.ok(!anna.said(/shut to you/));
  await up(bert); hit(anna, bert); await kill(anna, bert); await until('shut', () => anna.said(/shut to you for 15 minutes/));
  ctx.party = party;
});

test('online: a friend who strikes first and then leaves the party is the attacker (L180)', { timeout: 60000 }, async (t) => {
  const { ctx, person, hit, kill, up } = await world(t), anna = await person('Anna', 0), bert = await person('Bert', 1), { party } = ctx;
  const friends = (on) => { ctx.party = on ? { ...party, same: () => true, friendlyFire: () => true } : party; };
  friends(true); hit(bert, anna); assert.equal(ctx.pvp.marked(bert.me), false, 'no eyes within a party');
  friends(false); hit(anna, bert);
  assert.equal(ctx.pvp.marked(anna.me), false, 'hitting back is self-defence');
  await kill(anna, bert); await until('told', () => anna.said(/they attacked you first/));
  assert.ok(!anna.said(/murdered|shut to you/)); assert.equal(ctx.pvp.barred(anna.me), false);
  // the other way round: whoever struck first gets nothing from having left
  await up(bert); friends(true); hit(anna, bert); hit(bert, anna); friends(false); await kill(anna, bert);
  await until('a murder', () => anna.said(/You murdered Bert/));
  ctx.game['app/game/clock.js'].clock.play += 90000;
  // and a kill within the party ends it: the next blow outside is an attack
  await up(bert); friends(true); hit(bert, anna); await kill(anna, bert); friends(false); await up(bert); hit(anna, bert);
  assert.equal(ctx.pvp.marked(anna.me), true);
});

test('the page says so: the rules, and the line with the red eyes', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  const cut = (from, to) => { const at = page.indexOf(from); assert.ok(at > 0, from); return page.slice(at, page.indexOf(to, at) + to.length); };
  const rules = new Function('PVP_CONFIG', 'PROTECT_LEVEL', 'SAFE_BEDS', `${cut('\nconst FIGHT_RULES = [', '\n];')}\nreturn FIGHT_RULES;`)({ levelGap: 40, openLevel: 100 }, 10, '');
  assert.match(rules.find(([k]) => k === 'If you attack')[1], /15 minutes more\. Hitting back is free, and so is killing somebody who attacked you first\./);
  assert.match(rules.find(([k]) => k === 'If you murder')[1], /only start when your eyes are normal again/);
  assert.ok(!page.includes('whoever started it.'));
  const S = { eyes: 'red', red: 3600, lock: 4500 }, el = {};
  const c = vm.createContext({ Math, marksCatchUp() {}, pvpEl: el, PVP_CONFIG: { lockSecs: 60 }, pvp: { eyes: () => S.eyes, lockLeft: () => S.lock, wantedLeft: () => S.red, whiteLeft: () => 0, recs: new Map([['me', { bounty: 500 }]]) } });
  vm.runInContext(cut('\nconst fmtTime = (s) => {', '\n};').replace('const ', 'var ') + cut('\nfunction pvpStatus() {', '\n}\n'), c);
  c.pvpStatus(); assert.match(el.textContent, /RED EYES · WANTED 1:00:00 · bounty 500 gold · then 15:00 more outside safe houses$/);
  Object.assign(S, { eyes: 'none', red: 0, lock: 900 }); c.pvpStatus(); assert.match(el.textContent, /You killed a player: no way into safe houses and temples · 15:00$/);
});
