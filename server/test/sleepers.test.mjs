import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { checkServer } from '../shared/protocol.mjs';
import { loadConfig } from '../src/config.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { startServer } from '../src/main.mjs';
import { place } from '../src/players.mjs';
import { rested, safeToSleep, battleLeft, staminaMul, STAM } from '../src/sleepers.mjs';
import { asClass } from './as-class.mjs';

const GOLD = 2148, MACE = 2398, HELMET = 2461, WILD = [-120, -160];

test('the numbers are still the game\'s', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), line = (start) => { const at = page.indexOf('\n' + start); assert.ok(at > 0, start); return page.slice(at + 1, page.indexOf('\n', at + 1)).replace(/\s*\/\/.*$/, ''); };
  const text = [line('const STAM = '), line('const SLEEP_HOME = '), line('const SLEEP_VOC = '), line('const sleeperHp = '), line('function staminaMul()')].join('\n');
  assert.equal(crypto.createHash('sha256').update(text).digest('hex').slice(0, 16), '7d01f89b1b55f26c', `the game's stamina or sleeping rules changed: change src/sleepers.mjs the same way, then this number\n${text}`);
});

test('stamina comes back while you are away, slower without a bed', () => {
  assert.equal(rested(1000, 10, true), 1000);                       // nothing in the first 10 minutes
  assert.equal(rested(1000, 10 + 300, true), 1100);                 // 1 for every 3
  assert.equal(rested(1000, 10 + 300, false), 1025);                // a quarter of that
  assert.equal(rested(STAM.green - 10, 10 + 30 + 60, true), STAM.green + 10);   // 1 for every 6 past 40 hours
  assert.equal(rested(0, 1e7, false), STAM.max);
  assert.deepEqual([STAM.max, STAM.top, STAM.green, 0].map(staminaMul), [2, 1.5, 1, 1]);
});

/** a real server and players who join it */
async function world(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-sleep-')), errors = [];
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e?.stack ?? ''}`) };
  const w = { errors, server: await startServer({ config, areas: ['island', 'rookgaard'], log }) };
  t.after(async () => { await w.server.stop(); fs.rmSync(dir, { recursive: true, force: true }); assert.deepEqual(errors, []); });
  Object.defineProperty(w, 'ctx', { get: () => w.server.ctx });
  w.restart = async () => { await w.server.stop(); w.server = await startServer({ config, areas: ['island', 'rookgaard'], log }); };
  const post = async (where, body, token) => (await fetch(`http://localhost:${w.server.port}${where}`, { method: 'POST', body: JSON.stringify(body), headers: token ? { Authorization: `Bearer ${token}` } : {} })).json();
  const until = w.until = async (what, fn) => { for (let i = 0; i < 250; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  /** a character, and a function that brings it into the world */
  w.person = async (name, exp = 20000) => {
    await post('/api/register', { account: name, password: 'a long password' });
    const { token } = await post('/api/login', { account: name, password: 'a long password' });
    const { character: { id } } = asClass(w.server.ctx, await post('/api/characters', { name, look: {} }, token), 'knight');
    const c = w.ctx.db.characters.byId(id); c.data.inv.legends.knight.exp = exp; assert.ok(w.ctx.db.characters.save(c));
    return { id, saved: () => w.ctx.db.characters.byId(id), async join() {
      const p = { got: [], closed: false }, ws = new WebSocket(`ws://localhost:${w.server.port}/ws`);
      ws.on('message', (d) => { const m = JSON.parse(d), r = checkServer(m); if (!r.ok) errors.push(r.error); p.got.push(m); });
      ws.on('close', () => { p.closed = true; });
      ws.on('open', () => p.send({ t: 'enter', token, characterId: id, protocol: 1, gameVersion: '1' }));
      p.send = (m) => ws.send(JSON.stringify(m));
      p.said = (re) => p.got.find((m) => m.t === 'sys' && re.test(m.text));
      p.me = await until(name + ' enters', () => w.ctx.players.get(id));
      p.inv = inventoryOf(w.ctx, p.me);
      p.to = (x, z) => place(w.ctx, p.me, { area: 'rookgaard', ...w.ctx.world.standSpot('rookgaard', x, z) });
      p.bye = async () => { p.send({ t: 'bye' }); await until(name + ' leaves', () => p.closed && !w.ctx.players.has(id)); };
      return p;
    } };
  };
  w.body = (id) => [...w.ctx.creatures.get('rookgaard').all].find((r) => r.asleep?.id === id && !r.dead);
  return w;
}
const carry = (w, p) => change(w.ctx, [p.me], () => { p.inv.give(GOLD, 30); p.inv.give(MACE, 1); p.inv.L.equip.safe = HELMET; p.inv.changed(); });

test('a body in the wild can be killed and robbed; everything it held changes hands once', { timeout: 60000 }, async (t) => {
  const w = await world(t), anna = await w.person('Anna'), bertil = await w.person('Bertil');
  let a = await anna.join();
  carry(w, a); a.to(...WILD);
  const sword = a.inv.L.equip.weapon, before = a.inv.L.exp;
  await a.bye();
  assert.ok(w.body(anna.id));
  assert.ok(anna.saved().data.inv.legends.knight.bag.includes(MACE), 'the things are still the sleeper\'s');

  const b = await bertil.join();
  b.to(WILD[0] + 1, WILD[1]);
  const seen = await w.until('Bertil sees the body', () => b.got.find((m) => m.t === 'cspawn' && m.name));
  assert.deepEqual([seen.kind, seen.name, seen.level], ['Sleeping knight', 'Anna', anna.saved().level]);   // (level: so no rune is wasted on somebody too far apart, L189)
  let r = w.body(anna.id);
  const swing = () => b.send({ t: 'attack', target: { nid: r.nid }, kind: 'melee' });
  assert.equal(r.maxHp, 185 + 5 * anna.saved().level);

  // nobody under level 10, not from behind a wall, and no creature
  const { hidden } = w.ctx.world, exp = b.inv.L.exp;
  b.inv.L.exp = 4200; b.me.character.level = 8; swing();
  await w.until('too low', () => b.said(/until level 10/));
  // P7: nor somebody more than 40 levels above the sleeper
  b.inv.L.exp = 2e6; b.me.character.level = 51; r.asleep.level = 10; const whole = r.hp; let tries = 0;
  // L220: the same words come only every 3 seconds. The clock put forward holds until the next tick, so the blow must come before that, and now and then it didn't: swing again
  await w.until('too far apart', () => { if (tries++ % 25 === 0) { b.me.lastBlow = 0; w.ctx.tick.now += 4000; swing(); } return b.said(/Anna is level 10\. At level 51 you can only fight players from level 11 to 91/); }); assert.equal(r.hp, whole);
  b.send({ t: 'ping', n: 220 }); await w.until('all blows are in', () => b.got.some((m) => m.t === 'pong' && m.n === 220));
  b.inv.L.exp = exp; b.me.character.level = 11; r.asleep.level = anna.saved().level;
  const { sim } = w.ctx.creatures.get('rookgaard');
  w.ctx.world.hidden = () => true;
  assert.equal(sim.hit(r, 500, 0, 0, { by: b.me }), 0);
  w.ctx.world.hidden = hidden;
  assert.equal(sim.hit(r, 500, 0, 0, {}), 0);
  assert.equal(r.hp, r.maxHp);

  // a kill that can't be saved never happened: nothing on the ground, and the body lies there again
  const { save } = w.ctx.db.characters, first = r;
  w.ctx.db.characters.save = (c) => c.id !== anna.id && save(c);
  r.hp = 1;
  let n = 0;
  await w.until('the body is back', () => { if (n++ % 20 === 0 && !first.dead) swing(); r = w.body(anna.id); return first.dead && r; });
  w.ctx.db.characters.save = save;
  assert.match(w.errors.splice(0).join(), /wasn't robbed/);
  assert.deepEqual([w.ctx.db.worldObjects.forArea('rookgaard').filter((o) => o.kind === 'item').length, r.hp], [0, r.maxHp]);
  assert.ok(anna.saved().data.inv.legends.knight.bag.includes(MACE));

  r.hp = 1;
  await w.until('Bertil kills the body', () => { if (n++ % 20 === 0) swing(); return b.said(/Bertil killed Anna in their sleep/); });
  // Q101: as much a murder as any other, and no safe house until 15 minutes after the red eyes (P1)
  assert.ok(b.said(/murdered Anna in their sleep.*RED/)); assert.ok(b.said(/shut to you for 1 hour and 15 minutes, your own house too/));
  const m = b.got.filter((q) => q.t === 'marks').at(-1); assert.equal(m.eyes, 'red'); assert.ok(m.lock > 4490 && m.lock <= 4500);
  assert.equal(w.ctx.db.sleepers.get(anna.id), null);
  const ground = w.ctx.db.worldObjects.forArea('rookgaard').filter((o) => o.kind === 'item').map((o) => o.data)
    .flatMap((g) => [g, ...(g.inside || []).map(([item, n]) => ({ item, n }))]);   // their backpack lies there with their things in it
  for (const item of [sword, MACE]) assert.equal(ground.filter((g) => g.item === item).length, 1);
  assert.equal(ground.filter((g) => g.item === GOLD).reduce((s, g) => s + g.n, 0), 30);
  await w.until('Bertil sees them', () => b.got.filter((m) => m.t === 'items').flatMap((m) => m.add).some((i) => i[1] === sword));
  await w.until('and the full backpack', () => b.got.filter((m) => m.t === 'items').flatMap((m) => m.packs || []).some((p) => p[2] === 'Anna'));
  const L = anna.saved().data.inv.legends.knight;
  assert.deepEqual([L.bag, L.equip, L.gold || 0], [[], { safe: HELMET }, 0]);
  assert.ok(L.exp < before);

  a = await anna.join();
  await w.until('Anna hears of it', () => a.said(/While you slept, Bertil found you/));
  assert.ok(w.ctx.world.inSafeZone('rookgaard', a.me.pos.x, a.me.pos.z), 'they wake up in town');
  assert.equal(anna.saved().data.sleep, undefined);
});

test('an old character robbed before they came back hears what became of the other classes\' things, once (L176)', { timeout: 60000 }, async (t) => {
  const w = await world(t), anna = await w.person('Anna'), bertil = await w.person('Bertil');
  let a = await anna.join(); a.to(...WILD); await a.bye();
  const c = anna.saved(), legends = c.data.inv.legends;   // as v0.7.513 saved them: each class with its own things
  const old = (bag, pets) => ({ exp: 20000, attackSkill: 0, points: 0, equip: {}, bag, gold: 0, bless: [], pets });
  legends.knight.bag = Array(8).fill(MACE); legends.druid = old(Array(20).fill(MACE), ['cat', 'rat']); legends.paladin = old(Array(20).fill(MACE), ['cat', 'rat']);
  assert.ok(w.ctx.db.characters.save(c));
  const b = await bertil.join(); b.to(WILD[0] + 1, WILD[1]);
  const r = await w.until('the body', () => w.body(anna.id)); r.hp = 1; let n = 0;
  await w.until('Bertil kills the body', () => { if (n++ % 20 === 0) b.send({ t: 'attack', target: { nid: r.nid }, kind: 'melee' }); return b.said(/Bertil killed Anna in their sleep/); });
  const inv = anna.saved().data.inv, chest = inv.chest.filter((i) => i === MACE).length;
  const fell = w.ctx.db.worldObjects.forArea('rookgaard').filter((o) => o.kind === 'item').flatMap(({ data: g }) => [[g.item, g.n || 1], ...(g.inside || [])]).filter(([i]) => i === MACE).reduce((s, [, k]) => s + k, 0);
  assert.equal(chest + fell, 48, 'nothing lost');
  a = await anna.join();
  await w.until('Anna hears of the chest', () => a.said(/went to your chest/));
  assert.ok(a.said(/While you slept, Bertil found you/)); assert.ok(a.said(/All your classes/)); assert.ok(a.said(/Three pets can follow you/));
  await a.bye(); a = await anna.join(); await w.until('in again', () => a.said(/Online now/));
  assert.equal(a.said(/went to your chest|All your classes/), undefined, 'only once');
});

test('bodies survive a restart, vanish when you come back, and are never left in safe places', { timeout: 60000 }, async (t) => {
  const w = await world(t), anna = await w.person('Anna'), low = await w.person('Lowell', 4200);
  let a = await anna.join(), l = await low.join();
  l.to(...WILD); await l.bye(); await a.bye();                       // Anna is in town, Lowell is level 8
  assert.deepEqual([w.body(anna.id), w.body(low.id)], [undefined, undefined]);
  assert.deepEqual([['rookgaard', 0, 0, 50], ['rookgaard', -118, 61, 50], ['island', 500, 500, 50], ['rookgaard', ...WILD, 9], ['rookgaard', ...WILD, 10]].map(([area, x, z, lv]) => safeToSleep(w.ctx, area, { x, z }, lv)), [true, true, true, true, false]);

  a = await anna.join(); carry(w, a); a.to(...WILD);
  // all she has; her home quest's blank record may be made at any moment after she arrives (hq.mjs), so it's left out
  const all = (L) => JSON.stringify({ ...L, homeQuest: undefined }), things = all(a.inv.L), { x, z } = a.me.pos;
  await w.restart();                                                 // the server stopped with her outside: nobody lies there, and she is back where she stood
  assert.deepEqual([w.body(anna.id), w.ctx.db.sleepers.get(anna.id)], [undefined, null]);
  a = await anna.join();
  assert.ok(Math.hypot(a.me.pos.x - x, a.me.pos.z - z) < 1);
  assert.equal(all(a.inv.L), things);
  await a.bye(); await w.restart();                                  // she signed off outside herself: her body stays, also when the server stops later
  const r = w.body(anna.id);
  assert.ok(r && Math.hypot(r.x - x, r.z - z) < 0.1);
  // 8 hours later
  const c = anna.saved(); c.data.inv.stamina = { m: 1000 }; c.data.sleep.at -= 490 * 60000 + 500; w.ctx.db.characters.save(c);
  a = await anna.join();
  await w.until('Anna wakes up', () => a.said(/Nobody found you/) && a.said(/without a bed .*\+40 min stamina/));
  assert.ok(Math.hypot(a.me.pos.x - x, a.me.pos.z - z) < 1);
  assert.equal(w.body(anna.id), undefined);
  assert.equal(w.ctx.db.sleepers.get(anna.id), null);
  assert.equal(all(a.inv.L), things);
  const { m } = anna.saved().data.inv.stamina;
  assert.ok(m >= 1040 && m < 1040.1, `${m}`);   // a slow restart is more sleep: 0.1 is 72 seconds of it
});

test('hunting uses stamina up, and full stamina doubles the experience', { timeout: 60000 }, async (t) => {
  const w = await world(t), b = await (await w.person('Bertil')).join(), { ctx } = w;
  b.to(...WILD);
  const data = b.me.character.data.inv, kill = async () => {
    const C = ctx.creatures.get('rookgaard'), r = C.add('Troll', b.me.pos.x + 1, b.me.pos.z, 0, b.me.pos.y), had = b.inv.L.exp;
    r.def = { ...r.def, armor: 0 }; r.hp = 1; b.me.lastBlow = 0;
    let n = 0;
    await w.until('a kill', () => { if (r.dead) return true; if (n++ % 20 === 0) b.send({ t: 'attack', target: { nid: r.nid }, kind: 'melee' }); return false; });
    return Math.round((b.inv.L.exp - had) / r.def.experience * 100) / 100;
  };
  data.stamina = { m: STAM.max }; assert.equal(await kill(), 2);
  data.stamina = { m: STAM.green - 1 }; assert.equal(await kill(), 1);
  data.stamina = { m: STAM.top + 0.005 }; b.me.lastBlow = ctx.tick.now / 1000;
  await w.until('the bonus goes down', () => b.said(/Double experience is used up/));
  assert.ok(b.got.some((m) => m.t === 'stats' && m.stamina < STAM.top));
  b.me.lastBlow = 0;
  const rest = data.stamina.m; await new Promise((ok) => setTimeout(ok, 100));
  assert.ok(rest - data.stamina.m < 0.05);
});

test('CM\'s rules: in a bed nobody can hurt you; somewhere safe you vanish in a puff; old bodies in safe places go', { timeout: 60000 }, async (t) => {
  const w = await world(t), anna = await w.person('Anna'), bertil = await w.person('Bertil'), cora = await w.person('Cora');
  // signing off somewhere safe (in town, or here on the Home Island where she starts), with Bertil beside her: she vanishes
  // in a puff of smoke, and no body stays
  let a = await anna.join();
  const b = await bertil.join();
  a.to(0, 0);
  b.to(1, 0);
  await w.until('they see each other', () => b.me.sees.has(a.me));
  await a.bye();
  const left = await w.until('Bertil sees her go', () => b.got.find((m) => m.t === 'leave' && m.id === anna.id));
  assert.equal(left.puff, true);
  assert.equal(w.body(anna.id), undefined);
  // and 8 hours away like that is no rest at all (S72)
  let c0 = anna.saved(); c0.data.inv.stamina = { m: 1000 }; c0.data.sleep.at -= 490 * 60000; w.ctx.db.characters.save(c0);

  // in a bed in the wild: the body lies there, and nobody can hurt it
  a = await anna.join();
  await w.until('told', () => a.said(/no rest while you were away/));
  assert.equal(anna.saved().data.inv.stamina.m, 1000);
  carry(w, a); a.to(...WILD);
  const bedNear = w.ctx.buildings.bedNear, bed = { kind: 'bed', x: a.me.pos.x, y: a.me.pos.y, z: a.me.pos.z };
  w.ctx.buildings.bedNear = (area, p) => (area === 'rookgaard' && Math.hypot(p.x - bed.x, p.z - bed.z) < 3 ? bed : null);
  b.to(WILD[0] + 1, WILD[1]);
  await w.until('they see each other', () => b.me.sees.has(a.me));
  const k = b.got.length;
  await a.bye();
  w.ctx.buildings.bedNear = bedNear;
  assert.ok(!b.got.slice(k).find((m) => m.t === 'leave' && m.id === anna.id).puff, 'no puff: she lies in the bed');
  const r = w.body(anna.id);
  assert.ok(r && r.asleep.bed);
  b.send({ t: 'attack', target: { nid: r.nid }, kind: 'melee' });
  await w.until('told', () => b.said(/asleep in a bed/));
  assert.equal(w.ctx.creatures.get('rookgaard').sim.hit(r, 1e4, 0, 0, { by: b.me }), 0);
  assert.equal(r.hp, r.maxHp);
  a = await anna.join();
  await w.until('Anna wakes up', () => a.said(/wake up in your bed/));
  assert.equal(w.body(anna.id), undefined);

  // a body from before these rules, lying in town (not in a bed): after the update it is gone, and nothing is lost
  let c = await cora.join(); carry(w, c);
  const things = JSON.stringify({ ...c.inv.L, homeQuest: undefined });
  await c.bye();
  assert.equal(w.body(cora.id), undefined);
  assert.ok(safeToSleep(w.ctx, 'rookgaard', { x: 0, z: 0 }, 99), 'the middle of town');
  w.ctx.db.sleepers.put({ characterId: cora.id, area: 'rookgaard', x: 0, y: 0, z: 0 });
  await w.restart();
  assert.equal(w.body(cora.id), undefined);
  assert.equal(w.ctx.db.sleepers.get(cora.id), null);
  c = await cora.join();
  assert.equal(JSON.stringify({ ...c.inv.L, homeQuest: undefined }), things);
});

test('CM\'s rule: no signing off or sleeping within 60 seconds of a battle, with a creature or a player', { timeout: 60000 }, async (t) => {
  const w = await world(t), anna = await w.person('Anna'), bertil = await w.person('Bertil'), { ctx } = w, C = ctx.creatures.get('rookgaard');
  let a = await anna.join();
  const b = await bertil.join(), later = () => { a.me.battleAt = Date.now() - 60000; };
  a.to(...WILD); b.to(WILD[0] + 1, WILD[1]);
  const refused = async (why) => {
    a.got.length = 0; a.send({ t: 'bye' });
    const m = await w.until(why, () => a.got.find((x) => x.t === 'battle' && x.stay));
    assert.ok(m.secs > 50 && m.secs <= 60, why);
    assert.ok(!a.closed && ctx.players.has(anna.id), why);
  };
  // a blow she gives a creature, one it gives her, and one from a player: each starts the 60 seconds
  const troll = C.add('Troll', a.me.pos.x + 20, a.me.pos.z, 0, a.me.pos.y);
  C.sim.hit(troll, 1, 0, 0, { by: a.me });
  await w.until('her game hears of it', () => a.got.find((m) => m.t === 'battle' && m.secs >= 58));
  await refused('she hit a creature');
  later(); ctx.emit('creature:hit', { session: a.me, dmg: 0, kind: 'melee', creature: troll });
  await refused('a creature hit her');
  later(); ctx.emit('player:fight', b.me, a.me);
  await refused('a player hit her');
  assert.ok(battleLeft(b.me) > 0, 'and whoever hit her');

  // closing the game can't be stopped: a bed doesn't protect her until the 60 seconds are over. (After a fight with a player she would
  // stand there awake first, wherever her bed is: stay-in-fight.test.mjs. Here a creature was the last)
  a.me.fightAt = 0;
  const { bedNear } = ctx.buildings, bed = { kind: 'bed', ...a.me.pos };
  ctx.buildings.bedNear = (area, p) => (area === 'rookgaard' && Math.hypot(p.x - bed.x, p.z - bed.z) < 3 ? bed : null);
  t.after(() => { ctx.buildings.bedNear = bedNear; });
  a.me.ws.terminate();
  let r = await w.until('she lies in the bed', () => w.body(anna.id));
  C.sim.hit(r, 5, 0, 0, { by: b.me, blockArmor: false });   // her armour could swallow all 5
  assert.ok(r.hp < r.maxHp, 'she can be hurt');
  r.asleep.until = Date.now(); const { hp } = r;
  C.sim.hit(r, 50, 0, 0, { by: b.me });
  assert.equal(r.hp, hp, 'and then she is safe');
  // coming back doesn't end the battle either
  a = await anna.join();
  await refused('she came back');
  // a minute after it she signs off, safe in the bed
  later(); await a.bye();
  r = w.body(anna.id);
  assert.ok(r.asleep.bed);
  assert.equal(C.sim.hit(r, 50, 0, 0, { by: b.me }), 0);
  assert.equal(anna.saved().data.sleep.battle, undefined);
});
