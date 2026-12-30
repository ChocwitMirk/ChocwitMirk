import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { checkServer } from '../shared/protocol.mjs';
import { loadConfig } from '../src/config.mjs';
import { addFields } from '../src/fields.mjs';
import { change, inventoryOf, sendStats } from '../src/inventory.mjs';
import { startServer } from '../src/main.mjs';
import { checkMove, place } from '../src/players.mjs';
import { spared } from '../src/pvp.mjs';
import { asClass } from './as-class.mjs';

const GOLD = 2148, HELMET = 2461, STONE = 1294, WILD = [-120, -160];

test('who may fight where is still the game\'s pvpLocked()', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), at = page.indexOf('\nfunction pvpLocked(say, other) {');
  assert.ok(at > 0);
  const body = page.slice(at, page.indexOf('\n}\n', at)).replace(/\/\/.*$/gm, '').replace(/\s+/g, '');
  assert.equal(crypto.createHash('sha256').update(body).digest('hex').slice(0, 16), 'b4f3ecdeeaac6f7b', 'pvpLocked() in the game changed: change spared() in src/pvp.mjs the same way, then this number');
});

test('fights between players, over real connections', { timeout: 60000 }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-pvp-')), errors = [];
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
      // everyone faces away from Cecilia, so a sweep meant for one doesn't hit her too
      p.to = (x, z, area = 'rookgaard') => { place(ctx, p.me, { area, ...ctx.world.standSpot(area, x, z), yaw: Math.PI }); p.me.motion.first = false; p.me.safeUntil = 0; p.me.wakes = false; };   // the safe seconds after dying are over too
      p.hit = (other, kind = 'melee', move) => { p.me.lastBlow = p.me.lastShot = 0; p.send({ t: 'attack', target: { player: other.id }, kind, ...(move && { move }) }); };
      p.bye = async () => { p.me.battleAt = 0; p.send({ t: 'bye' }); await until(name + ' leaves', () => p.closed && !ctx.players.has(id)); };
      return p;
    } };
  }
  const A = await person('Anna', '1.1.1.1'), B = await person('Bertil', '2.2.2.2'), C = await person('Cecilia', '3.3.3.3', 'sorcerer');
  let a = await A.join();
  const b = await B.join(), c = await C.join(), hp = (p) => p.me.character.hp, full = hp(b);
  const refused = (p, other, re) => { assert.match(spared(ctx, p.me, other.me), re); assert.equal(ctx.pvp.foe(p.me, other.id), null); assert.ok(!ctx.pvp.foes(p.me).some((r) => r.player === other.me)); };

  // not at home, not in town, not below level 10, not through a wall
  a.to(...[a.me.pos.x, a.me.pos.z], 'island'); b.to(a.me.pos.x + 1, a.me.pos.z, 'island');
  refused(a, b, /no-PvP area/);
  a.hit(b); await until('Anna is told why', () => a.said(/no-PvP area/));
  assert.equal(hp(b), full);
  a.to(20, 0); b.to(21, 0);
  refused(a, b, /protection zone/);
  a.to(...WILD); b.to(WILD[0] + 1, WILD[1]); c.to(WILD[0], WILD[1] + 2);
  const { exp } = b.inv.L; b.inv.L.exp = 4200; b.me.character.level = 8;
  refused(a, b, /below level 10/);
  b.inv.L.exp = exp; b.me.character.level = 11;
  // P7: nor more than 40 levels apart, by the class they play now, whoever strikes, with whatever, friends who spar too
  const level = (p, lv) => { change(ctx, [p.me], () => { p.inv.L.exp = ctx.game['app/game/inventory.js'].expForLevel(lv); }); sendStats(ctx, p.me); };
  const { party } = ctx, spar = (on) => { ctx.party = on ? { ...party, same: (x, y) => x !== y, friendlyFire: () => true } : party; };
  c.got.length = 0; level(a, 11); level(b, 52);
  await until('whoever sees him hears his new level', () => c.got.some((m) => m.t === 'join' && m.id === b.id && m.level === 52));
  refused(a, b, /^Bertil is level 52\. At level 11 you can only fight players from level 10 to 51\.$/); refused(b, a, /^Anna is level 11\. At level 52 you can only fight players from level 12 to 92\.$/);
  spar(true); refused(a, b, /level 52/); spar(false);
  b.got.length = 0; const annas = hp(a); let tries = 0;   // (the clock put forward holds until the next tick: a blow that comes later goes unanswered, so he tries again, L220)
  await until('Bertil is told why', () => { if (tries++ % 25 === 0) { ctx.tick.now += 4000; b.hit(a); } return b.said(/Anna is level 11/); }); assert.equal(hp(a), annas); assert.equal(b.me.eyes, undefined);
  addFields(ctx, 'rookgaard', [{ x: a.me.pos.x, z: a.me.pos.z }], 'fire', a.me.pos.y, b.me); a.me.fieldCd = 0;
  await new Promise((r) => setTimeout(r, 300)); assert.ok(hp(a) >= annas, 'his fire does not burn her'); ctx.fields.clear();
  level(b, 51); assert.equal(spared(ctx, a.me, b.me), null);
  // the class they play now counts, not the highest one
  b.inv.data.legends.druid = { ...structuredClone(b.inv.L), exp: 5e7, bag: [], stack: {}, equip: {} }; assert.equal(spared(ctx, a.me, b.me), null); delete b.inv.data.legends.druid;
  // from level 100 on, anybody who got there too
  level(a, 103); level(b, 197); assert.equal(spared(ctx, a.me, b.me), null); assert.equal(spared(ctx, b.me, a.me), null);
  level(a, 99); refused(b, a, /At level 197 you can only fight players from level 100 up/); refused(a, b, /from level 59 to 139/);
  change(ctx, [a.me, b.me], () => { a.inv.L.exp = b.inv.L.exp = exp; }); sendStats(ctx, a.me); sendStats(ctx, b.me); a.got.length = b.got.length = c.got.length = 0;
  a.me.character.hp = hp(b); b.me.character.hp = full;
  const { hidden } = ctx.world; ctx.world.hidden = () => true;
  assert.equal(ctx.pvp.foe(a.me, b.id), null);
  // L78: he ran behind something just now, and on Anna's screen he is still in front of it; not when he has been there for a while
  ctx.world.hidden = (area, p, q) => q.x > WILD[0] + 0.5;
  const ran = (secs) => { b.me.trail = [{ t: Date.now() / 1000 - secs - 0.5, ...b.me.pos, x: WILD[0] - 1 }, { t: Date.now() / 1000 - secs, ...b.me.pos }]; return ctx.pvp.foe(a.me, b.id); };
  assert.equal(ran(0.2)?.player, b.me); assert.equal(ran(0.8), null);
  // a head over a wall can be shot at, and not reached with a sword
  ctx.world.hidden = (area, p, q) => q.y < b.me.pos.y + 1.5;
  assert.equal(ctx.pvp.foe(a.me, b.id), null); assert.equal(ctx.pvp.foe(a.me, b.id, 26)?.player, b.me);
  ctx.world.hidden = hidden;
  assert.equal(a.me.eyes, undefined);

  // the first blow marks the one who started it, and only them
  a.hit(b);
  await until('Bertil is hurt', () => hp(b) < full);
  const blow = await until('everyone sees it', () => c.got.find((m) => m.t === 'hit' && m.to.player === b.id));
  assert.equal(blow.from.player, a.id);
  assert.deepEqual((({ eyes, left }) => [eyes, left > 890])(await until('white eyes', () => a.got.find((m) => m.t === 'marks'))), ['white', true]);
  await until('the others see them', () => c.got.some((m) => m.t === 'join' && m.id === a.id && m.eyes === 'white'));
  b.hit(a);
  await until('Anna is hurt', () => hp(a) < full);
  assert.equal(b.me.eyes, undefined);
  // L144: every blow starts the time again, and her page has to hear of it, or it opens a door the server still keeps shut
  const { clock } = ctx.game['app/game/clock.js'], marks = () => a.got.filter((m) => m.t === 'marks').at(-1);
  clock.play += 20; a.got.length = 0; b.me.character.hp = 150; a.hit(b);
  assert.deepEqual((({ eyes, left, lock }) => [eyes, left > 898, lock > 58])(await until('told again', marks)), ['white', true, true]);
  assert.equal(ctx.pvp.barred(a.me), true); assert.equal(ctx.pvp.barred(b.me), false, 'hitting back shuts no door');
  // a stone and a spell hit players as well
  change(ctx, [b.me], () => b.inv.give(STONE, 20));
  let was = hp(a); await until('a stone hits', () => { b.hit(a, 'ranged', 'stoneThrow'); return hp(a) < was; });
  const bolt = Object.entries(ctx.game['app/data/spells.js'].SPELLS).find(([id, s]) => s.group === 'attack' && s.shape === 'missile' && (s.lvl || 1) <= 11 && ctx.game['app/data/spells.js'].CLASS_WHEEL.sorcerer.includes(id))[0];
  c.me.character.mana = 500; was = hp(a); c.send({ t: 'cast', spell: bolt, target: { player: a.id } });
  await until('the spell hits', () => hp(a) < was);
  assert.equal(c.me.eyes, undefined, 'marked players are fair game');
  // the magic shield takes it out of the mana, and they hear how much
  a.me.buffs = { manaShield: { until: 1e12 } }; a.me.character.mana = 400; was = hp(a); a.got.length = 0; c.me.magic = null; c.me.character.mana = 500;
  c.send({ t: 'cast', spell: bolt, target: { player: a.id } });
  const soaked = await until('the shield takes it', () => a.got.find((m) => m.t === 'hit' && m.to.player === a.id && m.soak));   // a stone thrown before may still be on its way
  assert.ok(soaked.soak > 0); assert.equal(soaked.dmg, 0); assert.ok(hp(a) >= was); assert.ok(a.me.character.mana < 400);
  a.me.buffs = {};
  // L86: an area rune aimed at a player goes off where they stand; and nobody loses mana or a wait to a wall they couldn't know of
  const { RUNES } = ctx.game['app/data/runes.js'], gfb = RUNES.find((r) => r.id === 'gfb'); change(ctx, [c.me], () => { c.inv.L.mlvl = 20; c.inv.L.exp = Math.max(c.inv.L.exp, 700000); c.inv.give(gfb.item, 5); c.inv.changed(); });
  a.me.character.hp = 150; was = hp(a); c.me.magic = null; c.send({ t: 'rune', rune: 'gfb', target: { player: a.id }, x: a.me.pos.x, z: a.me.pos.z });
  await until('the great fireball hits', () => hp(a) < was);
  // and up a stair from her, by the height it lands at (a moment later: so much magic at once is held back)
  await new Promise((r) => setTimeout(r, 500));
  const up = a.me.pos.y; a.me.pos.y += 3.6; const { heightAt } = ctx.world; ctx.world.heightAt = (area, x, z, y) => (y > up + 3 ? up + 3.6 : heightAt(area, x, z, y));
  a.me.character.hp = 150; was = hp(a); c.me.magic = null; c.send({ t: 'rune', rune: 'gfb', target: { player: a.id }, x: a.me.pos.x, y: a.me.pos.y, z: a.me.pos.z });
  await until('the great fireball hits up there', () => hp(a) < was); ctx.world.heightAt = heightAt; a.me.pos.y = up;
  ctx.world.hidden = () => true; const { wallBetween } = ctx.world.get('rookgaard').world; ctx.world.get('rookgaard').world.wallBetween = () => true;
  a.me.character.hp = 150; c.me.magic = null; c.me.character.mana = 500; c.got.length = 0;
  c.send({ t: 'cast', spell: bolt, target: { player: a.id } });
  await until('Cecilia is told', () => c.said(/Something is in the way/)); await until('and gets it back', () => c.got.some((m) => m.t === 'unspent' && m.spell === bolt) && c.got.some((m) => m.t === 'stats' && m.mana === c.me.character.mana));
  assert.ok(c.me.character.mana >= 500); assert.ok(hp(a) >= 150);
  ctx.world.hidden = hidden; ctx.world.get('rookgaard').world.wallBetween = wallBetween;

  // marked eyes stay out of town and off the ship
  place(ctx, a.me, { area: 'rookgaard', ...ctx.world.standSpot('rookgaard', 10, 5) });
  await until('put outside', () => !ctx.world.inSafeZone('rookgaard', a.me.pos.x, a.me.pos.z) && a.said(/protection zone/));
  const edge = { x: 0, z: 48.5 }; a.me.pos = { ...a.me.pos, ...edge }; a.me.motion.first = false;
  assert.equal(checkMove(ctx, a.me, { ...a.me.pos, area: 'rookgaard', z: 47.5 }, Date.now()), 'zone');
  a.to(...WILD);

  // murder: red eyes, wanted, a bounty
  await until('Anna sees Bertil', () => a.me.sees?.has(b.me));
  b.me.character.hp = 1; a.hit(b);
  await until('Bertil dies', () => b.got.some((m) => m.t === 'died' && m.by === 'Anna'));
  const fell = await until('Anna sees it', () => a.got.find((m) => m.t === 'fell'));
  assert.ok(fell && fell.id === b.me.character.id && Math.hypot(fell.x - WILD[0] - 1, fell.z - WILD[1]) < 3, 'Anna sees him fall where he stood, not in his bed');
  assert.equal((await until('red eyes', () => a.got.find((m) => m.t === 'marks' && m.eyes === 'red'))).bounty, 500);
  await until('Bertil is alive again, in town', () => !b.me.dead && hp(b) > 100 && ctx.world.inSafeZone(b.me.area, b.me.pos.x, b.me.pos.z));
  const again = async () => { b.to(WILD[0] + 1, WILD[1]); b.me.character.hp = 1; b.got.length = 0; a.hit(b); await until('Bertil dies again', () => b.got.some((m) => m.t === 'died')); };
  await again();
  assert.equal(a.me.bounty, 500, 'the same victim again is worth nothing more');

  // logging out doesn't clear it, and the time stands still
  await a.bye();
  const left = A.saved().data.pvp.me.wantedUntil;
  assert.ok(left > 3600 && left <= 3600 * 2.5, String(left));
  ctx.game['app/game/clock.js'].clock.play += 5000;
  a = await A.join();
  assert.equal(a.me.eyes, 'red');
  assert.ok(Math.abs((await until('still wanted', () => a.got.find((m) => m.t === 'marks'))).left - left) < 5);

  // the same address earns nothing, another player gets the bounty once, and Anna loses everything, the safe pocket too
  change(ctx, [a.me], () => { a.inv.give(GOLD, 40); a.inv.L.equip.safe = HELMET; a.inv.changed(); });
  a.to(...WILD); c.to(WILD[0] + 1, WILD[1]);
  c.me.ip = '1.1.1.1';
  const rich = () => c.inv.gold, before = rich();
  a.me.character.hp = 1; c.hit(a, 'melee');
  await until('Cecilia kills Anna', () => c.said(/Anna is dead \(justified\)/));
  assert.equal(rich(), before);
  const L = A.saved().data.inv.legends.knight;
  assert.deepEqual([L.bag, L.equip], [[], {}]);
  c.me.ip = '3.3.3.3'; await until('Anna is up', () => !a.me.dead); a.to(...WILD);
  a.me.character.hp = 1; c.hit(a, 'melee');
  await until('the bounty', () => c.said(/claim the 500 gold bounty/));
  assert.equal(rich(), before + 500);
  assert.equal(A.saved().data.pvp.me.bounty, 0);
  assert.equal(c.me.eyes, undefined);

  // runes: a field laid on someone is an attack, a field they walk into isn't, and protected players can't be burned or walled in
  const far = { x: WILD[0] + 30, z: WILD[1] }, tile = () => [{ x: b.me.pos.x, z: b.me.pos.z }], burns = async (what) => { const now = hp(b); b.me.fieldCd = 0; await until(what, () => hp(b) < now); };
  const calm = async () => { b.me.fieldCd = 0; const now = hp(b); await new Promise((r) => setTimeout(r, 300)); assert.ok(hp(b) >= now); };
  b.to(...WILD); c.to(far.x, far.z); b.me.character.hp = 100;
  addFields(ctx, 'rookgaard', [{ x: WILD[0] + 6, z: WILD[1] }], 'fire', b.me.pos.y, c.me);
  b.me.pos = { ...b.me.pos, x: WILD[0] + 6, y: ctx.fields.get('rookgaard')[0].y, z: WILD[1] };
  await burns('Bertil walks into a fire'); assert.equal(c.me.eyes, undefined);
  ctx.fields.clear(); b.me.character.hp = 100;
  b.inv.L.exp = 4200; b.me.character.level = 8;
  addFields(ctx, 'rookgaard', tile(), 'fire', b.me.pos.y, c.me);
  await calm();
  change(ctx, [c.me], () => { c.inv.L.exp = 2e6; c.inv.L.mlvl = 30; c.inv.give(2272, 5); });
  c.to(b.me.pos.x + 4, b.me.pos.z);
  c.send({ t: 'rune', rune: 'magicprison', x: b.me.pos.x, z: b.me.pos.z });
  await until('Bertil is too low', () => c.said(/below level 10/)); assert.ok(!ctx.walls?.size);
  b.inv.L.exp = exp; b.me.character.level = 11; ctx.fields.clear();
  addFields(ctx, 'rookgaard', tile(), 'fire', b.me.pos.y, c.me);
  await burns('a fire at his feet'); assert.equal(c.me.eyes, 'white');
  ctx.fields.clear(); b.me.character.hp = 150;
  c.send({ t: 'rune', rune: 'magicprison', x: b.me.pos.x, z: b.me.pos.z });
  await until('now he can be locked in', () => ctx.walls?.get('rookgaard')?.length === 8);
  ctx.walls.get('rookgaard').length = 0; ctx.creatures.get('rookgaard').sim.blockers.length = 0;
  c.to(0, 52); c.me.magic.group = {};
  c.send({ t: 'rune', rune: 'magicprison', x: 0, z: 46 });
  await until('not in a town', () => c.said(/can't do that in a protection zone/));
  // L144: laid just outside, they stop at its edge, as across the doorway of a house
  const { protectedAt } = ctx.game['app/game/zones.js'], { RUNES: R } = ctx.game['app/data/runes.js'], bomb = R.find((r) => r.id === 'firebomb');
  const line = [...Array(80).keys()].map((i) => ({ x: 0, y: 0, z: 44 + i * 0.1 })).find((q) => !protectedAt('rookgaard', q)).z;
  change(ctx, [c.me], () => c.inv.give(bomb.item, 2));
  for (const [rune, all, of] of [['firebomb', 9, ctx.fields], ['magicprison', 8, ctx.walls]]) {
    of.clear(); c.to(0, line + 5); c.me.magic = null; c.send({ t: 'rune', rune, x: 0, y: c.me.pos.y, z: line + 0.5 });
    const laid = await until(rune + ' lies there', () => of.get('rookgaard')?.length && of.get('rookgaard'));
    assert.ok(laid.length < all, `${laid.length} of ${all}`); assert.ok(laid.every((o) => !protectedAt('rookgaard', o)));
  }
  ctx.fields.clear(); ctx.walls.get('rookgaard').length = 0; ctx.creatures.get('rookgaard').sim.blockers.length = 0;
  c.to(WILD[0] + 1, WILD[1]);

  // Paralyze (L7): Bertil crawls, his healing ends it, and it's an attack like any other
  b.to(WILD[0], WILD[1] + 1); b.me.character.hp = 100; c.me.eyes = undefined; c.me.magic = null; b.got.length = 0;
  change(ctx, [c.me, b.me], () => { c.inv.give(2278, 2); c.inv.L.mlvl = 30; b.inv.give(2265, 1); b.inv.L.mlvl = 5; b.inv.L.exp = 2e5; b.inv.changed(); });
  c.me.magic = null; b.me.foughtAt = 0;
  c.send({ t: 'rune', rune: 'paralyze', target: { player: b.id } });
  const lame = await until('paralysed', () => b.got.find((m) => m.t === 'buff' && m.kind === 'paralyze'));
  assert.deepEqual([lame.secs, lame.name], [20, 'Cecilia']); assert.ok(b.me.foughtAt > 0); assert.equal(hp(b), 100);
  const run = () => { const P = b.me.pos, now = Date.now(); Object.assign(b.me.motion, { at: now - 1000, budget: 0 }); return checkMove(ctx, b.me, { area: 'rookgaard', x: P.x + 3, y: P.y, z: P.z, yaw: 0 }, now); };
  b.me.buffs.paralyze.from -= 2; assert.equal(run(), 'speed');
  b.send({ t: 'rune', rune: 'ih' }); await until('cured', () => b.got.find((m) => m.t === 'buff' && m.kind === 'paralyze' && m.secs === 0));
  assert.notEqual(run(), 'speed');
  b.to(WILD[0], WILD[1] + 1);

  // holding every message back for 5 s doesn't make 5 s of blows land in one moment, for a chosen target or whoever stands in the way
  for (const target of [() => ({ player: a.id }), (rat) => ({ nid: rat.nid })]) {
    const rat = ctx.creatures.get('rookgaard').add('Rat', WILD[0] + 0.5, WILD[1], 0, a.me.pos.y); rat.hp = 1e6;
    c.to(WILD[0], WILD[1] + 6); a.to(...WILD); b.to(WILD[0] + 1, WILD[1]); b.me.pos.yaw = -Math.PI / 2; b.me.combo = null; b.me.lastBlow = b.me.lastShot = 0;
    a.me.character.hp = 150; c.got.length = 0;
    await new Promise((r) => setTimeout(r, 700));
    b.me.heardAt = Date.now() - 5000;
    for (let i = 0; i < 20; i++) b.send({ t: 'attack', target: target(rat), kind: 'melee', move: 'slashR' });
    await new Promise((r) => setTimeout(r, 300));
    const n = c.got.filter((m) => m.t === 'hit' && m.to.player === a.id).length;
    assert.ok(n >= 1 && n <= 5, `${n} blows in one moment`);
    ctx.creatures.get('rookgaard').remove(rat); a.me.character.hp = 150;
  }
  c.to(WILD[0] + 1, WILD[1]);

  // in a party only with friendly fire on, and without marks; pulling the plug doesn't save anyone
  const say = (p, text) => p.send({ t: 'chat', ch: 'say', text });
  b.to(WILD[0], WILD[1] + 1); say(b, '/party invite Cecilia'); await until('invited', () => c.got.some((m) => m.t === 'pinv')); say(c, '/party join');
  await until('a party', () => ctx.party.same(b.id, c.id));
  refused(b, c, /Friendly fire is off/);
  say(b, '/party ff on'); await until('friendly fire', () => ctx.party.friendlyFire(b.id, c.id));
  c.me.character.hp = 1; b.hit(c);
  await until('Cecilia dies', () => b.said(/your party member/));
  assert.equal(b.me.eyes, undefined);

  config.world.pvp = false; c.to(WILD[0] + 1, WILD[1]);
  refused(b, c, /can't fight each other on this server/);
  await c.bye();   // someone who joins is told, for the status line
  const back = await C.join();
  assert.equal((await until('the welcome', () => back.got.find((m) => m.t === 'welcome'))).pvpOff, true);
});

test('L189: a blow that hits nobody says so when somebody too far from your level stood there', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), at = page.indexOf('\nfunction tooFarApart(p, say) {'), code = page.slice(at, page.indexOf('\nfunction hitNetPlayer(', at));
  const { levelsApart } = loadGameModules().modules['app/game/pvp.js'], said = [], S = { foes: [], party: false, ff: false, locked: false };
  const blow = new Function('S', 'said', 'levelsApart', `const inv = { level: 100 }, inParty = () => S.party, ONLINE = true, net = { party: { friendlyFire: () => S.ff } }, areaKey = '', ctrl = {}, combat = {}, safeFromPlayers = () => null, pvpLocked = () => S.locked, netFoes = () => S.foes, slashTargets = (list) => list.filter((p) => p.near), hud = { toast: (m) => said.push(m) };${code}\nreturn (o) => { tooFarApart.t = 0; said.length = 0; Object.assign(S, { party: false, ff: false, locked: false }, o); blowTooFarApart({}); return said.length; };`)(S, said, levelsApart);
  const low = { level: 20, name: 'Bo', near: true }, equal = { level: 100, name: 'Cy', near: true };
  assert.equal(blow({ foes: [equal, low] }), 1); assert.match(said[0], /^Bo is level 20\. At level 100/);
  assert.equal(blow({ foes: [equal] }), 0); assert.equal(blow({ foes: [{ ...low, near: false }] }), 0, 'out of reach');
  assert.equal(blow({ foes: [low], locked: true }), 0, 'in town nobody can fight anyway');
  assert.equal(blow({ foes: [low], party: true }), 0, 'nor friends who don\'t spar'); assert.equal(blow({ foes: [low], party: true, ff: true }), 1);
});

test('P7: the page refuses the same players, by the levels they play now, and says why', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), at = page.indexOf('\nfunction tooFarApart(p, say) {'), code = page.slice(at, page.indexOf('\nfunction hitNetPlayer(', at));
  const { levelsApart } = loadGameModules().modules['app/game/pvp.js'], said = [], S = { inv: { level: 100 }, party: false };
  const may = new Function('S', 'said', 'levelsApart', `const inv = S.inv, inParty = () => S.party, ONLINE = true, net = { party: { friendlyFire: () => true } }, areaKey = '', ctrl = {}, safeFromPlayers = () => null, pvpLocked = () => false, hud = { toast: (m) => said.push(m) };${code}\nreturn canHitPlayer;`)(S, said, levelsApart);
  const row = (mine, others) => { S.inv.level = mine; return others.map((level) => may({ level, name: 'Bo' }, false)); };
  for (const party of [false, true]) {
    S.party = party;
    assert.deepEqual(row(100, [59, 60, 140, 141, 300]), [false, true, true, true, true]);
    assert.deepEqual(row(99, [58, 59, 139, 140]), [false, true, true, false]);
    assert.deepEqual(row(130, [89, 90]), [false, true]); assert.deepEqual(row(197, [99, 100, 103]), [false, true, true]); assert.deepEqual(row(90, [130, 131]), [true, false]);
  }
  assert.equal(said.length, 0); S.inv.level = 100; may({ level: 20, name: 'Bo' }, true); assert.deepEqual(said, ['Bo is level 20. At level 100 you can only fight players from level 60 up.']);
  for (let a = 10; a < 210; a += 7) for (let b = 10; b < 210; b += 3) assert.equal(!levelsApart(a, b, ''), !levelsApart(b, a, ''), 'nobody is hit who may not hit back');
});

test('H15: the page of rules names temples and red eyes, and a server without fights still explains logging out', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), at = page.indexOf('\nconst FIGHT_RULES = ['), code = page.slice(at, page.indexOf('\n];\n', at) + 3);
  const rules = new Function('PVP_CONFIG', 'PROTECT_LEVEL', 'SAFE_BEDS', `${code}\nreturn FIGHT_RULES;`)({ levelGap: 40, openLevel: 100 }, 10, 'in a bed');
  assert.match(rules[0][1], /inside temples and houses/); assert.match(rules[0][1], /at most 40 levels above or below you.*From level 100 on/); assert.match(rules.find(([k]) => k === 'If you murder')[1], /red for an hour/);
  assert.equal(rules.at(-1)[0], 'Logging out'); assert.match(page, /\.\.\.FIGHT_RULES\.slice\(-1\)\]/);
});

test("a Knight's hits reach a player weaker, and in full from weapon skill 80 (L188)", { timeout: 60000 }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-knight-')), { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island', 'rookgaard'], log: { info() {}, warn() {}, error() {} } }), { ctx } = server, sockets = [];
  t.after(async () => { for (const w of sockets) w.close(); await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (where, body, token) => (await fetch(`http://localhost:${server.port}${where}`, { method: 'POST', body: JSON.stringify(body), headers: token ? { Authorization: `Bearer ${token}` } : {} })).json();
  const join = async (name, vocation) => {
    await post('/api/register', { account: name, password: 'a long password' });
    const { token } = await post('/api/login', { account: name, password: 'a long password' });
    const { character: { id } } = asClass(ctx, await post('/api/characters', { name, look: {} }, token), vocation), ws = new WebSocket(`ws://localhost:${server.port}/ws`); sockets.push(ws);
    ws.on('open', () => ws.send(JSON.stringify({ t: 'enter', token, characterId: id, protocol: 1, gameVersion: '1' })));
    for (let i = 0; i < 500 && !ctx.players.get(id); i++) await new Promise((r) => setTimeout(r, 20));
    const s = ctx.players.get(id); assert.ok(s, name); return s;
  };
  const kim = await join('Kim', 'knight'), rob = await join('Rob', 'paladin'), sue = await join('Sue', 'sorcerer');
  for (const s of [kim, rob, sue]) place(ctx, s, { area: 'rookgaard', ...ctx.world.standSpot('rookgaard', ...WILD) });
  const C = ctx.creatures.get('rookgaard'), R = ctx.game['app/sim/combat-rules.js'], { low, high } = R.PVP.knight, inv = (s) => inventoryOf(ctx, s);
  inv(sue).L.equip = {}; inv(sue).changed();
  const hit = (by, opts) => { sue.dead = false; sue.character.hp = 1e6; return C.sim.hit(ctx.pvp.standIn(sue), 1000, by.pos.x, by.pos.z, { element: 'physical', blockArmor: true, by, ...opts }); };
  const trained = (s, lv) => { for (const k of ['sword', 'axe', 'club', 'fist', 'distance']) inv(s).L.skills[k] = lv; };
  const all = 1000 * R.PVP_SHARE, near = (n, want) => assert.ok(Math.abs(n - want) <= 1, `${n}, not ${want}`);
  trained(kim, 40); trained(rob, 40);
  near(hit(kim), all * low); near(hit(rob), all);
  near(hit(kim, { element: 'fire', blockArmor: false }), all); near(hit(kim, { blockArmor: false }), all);
  trained(kim, 80); near(hit(kim), all * high);
});
