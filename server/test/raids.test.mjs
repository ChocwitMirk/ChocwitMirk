// S66: home raids on the server (the game's raids.js), only while the base's owner is signed in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadGameModules } from '../shared/game-modules.mjs';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { becomeClass, classChanged, inventoryOf, change } from '../src/inventory.mjs';
import { asClass } from './as-class.mjs';
import { ISLE, plot, settle } from './settled.mjs';

async function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-raids-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island', ISLE, 'rookgaard'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 1500) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  const join = async (name, again) => {
    if (!again) await post('/api/register', { account: name.toLowerCase(), password: 'a long password' });
    const { token } = await post('/api/login', { account: name.toLowerCase(), password: 'a long password' });
    const made = again ? { character: { id: again } } : asClass(server.ctx, await post('/api/characters', { name, look: {} }, token), 'knight');
    const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { ws, got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
    ws.on('message', (d) => p.got.push(JSON.parse(d)));
    ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
    await until('welcome', () => p.of('welcome')[0]);
    p.session = [...server.ctx.players.values()].find((s) => s.character.name === name);
    return p;
  };
  return { server, ctx: server.ctx, until, join };
}

/** a foundation of Anna's on Settler's Isle, with her standing beside it */
async function base(ctx, p, until) {
  const { place } = await import('../src/players.mjs'), s = p.session, inv = inventoryOf(ctx, s);
  const { BUILD_MATERIALS: MAT } = ctx.game['app/game/build.js'];
  change(ctx, [s], () => { for (const [m, n] of Object.entries({ wood: 2000, thatch: 1000, fiber: 1000, stone: 1000 })) inv.give(MAT[m], n); inv.changed(); });
  settle(ctx, s);
  const spot = plot(ctx);
  place(ctx, s, { area: ISLE, ...spot, yaw: 0 });
  p.send({ t: 'build', kind: 'foundation', tier: 'thatch', x: spot.x, y: spot.y, z: spot.z + 4, yaw: 0 });
  const piece = await until('a foundation', () => ctx.buildings.pieces(ISLE).find((q) => q.owner === s.character.id), 200);
  return { spot, piece };
}

test('raids: the game\'s rules are the ones the server runs', () => {
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.ok(page.includes("fire: { name: 'Emberfang fire-raiders', creature: 'Emberfang', wants: 'burn', level: 40, weight: 1.5 },"));
  assert.match(page, /\n  raids\.update = \(\) => \{\n    if \(!raidWarns/, 'the page turns its own raids off online');
});

test('raids: none below level 20, zombies from 30 and fire from 40 (CM)', () => {
  const { Raids, RAID_CONFIG } = loadGameModules().modules['app/game/raids.js'], R = Object.create(Raids.prototype);
  assert.equal(RAID_CONFIG.minLevel, 20);
  RAID_CONFIG.on = true;   // (P6)
  const P = { chest: [1], animals: [1], pieces: [{ kind: 'wall', tier: 'wood' }] }, at = (lvl) => R.eligibleTypes(P, lvl).map(([k]) => k).sort();
  assert.deepEqual(at(20), ['cyclops', 'goblin', 'troll', 'wolf']);
  assert.deepEqual(at(29), at(20));
  assert.deepEqual(at(30), ['cyclops', 'giant', 'goblin', 'troll', 'wolf', 'zombie']);
  assert.deepEqual(at(39), at(30));
  assert.ok(at(40).includes('fire'));
  // the game page's own clock: level 19 never gets one, level 20 does, once the class has its home on Settler's Isle (Q3)
  const tries = (lvl, { sailed = true, step = 6 } = {}) => { let n = 0; const random = Math.random; Math.random = () => 0; try {
    Object.assign(R, { ctx: { inv: { data: { leftTutorial: sailed }, L: { homeQuest: { step } } }, level: () => lvl, area: () => ISLE }, s: { lastRaidPlay: -1e9, pending: null }, live: null, _t: 5, save() {}, property: () => ({ ...P, pieces: [1, 2, 3] }), pick: () => 'goblin', warnHome() { n++; } });
    R.update(1); } finally { Math.random = random; } return n; };
  assert.equal(RAID_CONFIG.home, ISLE);
  assert.equal(tries(19), 0); assert.equal(tries(20), 1);
  assert.equal(tries(20, { step: 5 }), 0, 'none before the quest is done');
  assert.equal(tries(20, { sailed: false }), 0, 'none before you sailed for the Mainland');
});

test('raids: coins taken from the chest leave the slots of what is left', () => {
  const { Raids } = loadGameModules().modules['app/game/raids.js'];
  const data = { chest: [2148, 2148, 2148, 2148, 2148], chestStack: { 2148: 500 } }, R = Object.create(Raids.prototype);
  R.ctx = { inv: { data, chestCount: (id) => data.chestStack[id] || 1 } };
  R.live = { T: { wants: 'valuables' }, stolen: [] };
  const r = {};
  R.steal(r);
  assert.equal(r.carrying.n + data.chestStack[2148], 500);
  assert.equal(data.chest.length, Math.ceil(data.chestStack[2148] / 100));
  let took = r.carrying.n;
  for (let i = 0; i < 100 && data.chest.length; i++) { const q = {}; R.steal(q); took += q.carrying.n; }
  assert.equal(took, 500);
  assert.deepEqual([data.chest, data.chestStack], [[], {}]);
});

test('raids: a fire raid at home burns your base; signing off ends it', async (t) => {
  const { ctx, until, join } = await setup(t);
  const a = await join('Anna');
  const { piece } = await base(ctx, a, until);
  const k = a.got.length;
  assert.equal(ctx.raids.start(a.session, 'fire'), null);
  await until('warned', () => a.got.slice(k).some((m) => m.t === 'sys' && /spotted approaching/.test(m.text)));
  // the warning is 25 s in the game: make it now
  ctx.raids.of(a.session).pending.at = 0;
  const S = ctx.raids.of(a.session);
  void S;
  await until('the raid starts', () => a.got.some((m) => m.t === 'sys' && /RAID!/.test(m.text)), 300);
  assert.equal(a.of('raid').filter((m) => m.start).length, 1, 'the horn sounds, once');
  await until('raiders arrive', () => ctx.raids.of(a.session).live?.list.length > 0, 600);
  const raiders = ctx.raids.of(a.session).live.list;
  assert.ok(raiders.every((r) => r.kind === 'Emberfang' || r.def?.name === 'Emberfang'), 'Emberfang');
  // walk one up to the base: it sets it alight
  const r = raiders[0];
  r.x = piece.x + 1.8; r.z = piece.z;
  await until('alight', () => piece.fire || piece.burnt || piece.gone, 1500);
  // signing off: the raid ends, the raiders go, and the fires go out (L82), those on the same house only
  const add = (id, dx, owner) => { const q = { ...piece, id, owner, x: piece.x + dx, hp: 1e6, maxHp: 1e6, hurt: 0, gone: false, fire: null, burnt: false, boxes: [], ramps: [] }; ctx.buildings.pieces(ISLE).push(q); ctx.buildings.ignite(ISLE, id); return q; };
  const near = add('near', 6, a.session.character.id), far = add('far', 40, 'somebody else');
  assert.ok(near.fire && far.fire);
  a.ws.close();
  await until('raiders gone', () => raiders.every((q) => q.gone || q.dead), 300);
  await until('the fires are out', () => !near.fire && !piece.fire, 50);
  assert.ok(far.fire, 'the other one burns on');
});

test('raids: an away raid is called off when you sign off before it comes', async (t) => {
  const { ctx, until, join } = await setup(t);
  const a = await join('Bertil');
  await base(ctx, a, until);
  const { place } = await import('../src/players.mjs');
  place(ctx, a.session, { area: 'rookgaard', ...ctx.world.spawnPoint('rookgaard') });
  assert.equal(ctx.raids.start(a.session, 'goblin', { away: true }), null);
  await until('warned', () => a.got.some((m) => m.t === 'sys' && /15 minutes/.test(m.text)));
  const inv = inventoryOf(ctx, a.session);
  a.ws.close();
  await until('saved', () => !ctx.players.size);
  assert.equal(inv.data.raids.pending, null, 'no raid waits for when you come back');
});

test('raids: a connection that goes dead during the warning holds the raid back: called off if they stay away, on if they are back (M17)', async (t) => {
  const { ctx, until, join } = await setup(t), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const a = await join('Cilla'), b = await join('Doris');
  await base(ctx, a, until);
  const warn = () => { assert.equal(ctx.raids.start(a.session, 'goblin'), null); };
  const over = async () => { await wait(300); ctx.raids.of(a.session).pending.at = Date.now(); };   // the warning is over now; what was on its way has arrived

  // the line hangs without closing, as when a computer loses its internet, and works again
  warn();
  a.ws.pause();
  await over();
  await wait(3500);
  assert.ok(ctx.players.has(a.session.character.id), 'the server still counts them as here');
  assert.equal(ctx.raids.of(a.session).live, null, 'no raid on somebody who may be gone');
  a.ws.resume();
  await until('the raid comes once they are heard again', () => ctx.raids.of(a.session).live, 400);
  assert.equal(ctx.raids.of(b.session).live, null);

  // the same, but they never come back
  ctx.raids.of(a.session).live.list.length = 0;
  a.ws.close();
  await until('left', () => !ctx.players.has(a.session.character.id));
  const c = await join('Cilla', a.session.character.id), k = c.got.length;
  assert.equal(ctx.raids.start(c.session, 'goblin'), null);
  c.ws.pause();
  await wait(300);
  ctx.raids.of(c.session).pending.at = Date.now();
  const inv = inventoryOf(ctx, c.session);
  await wait(3500);
  assert.equal(ctx.raids.of(c.session).live, null);
  c.session.close(1001, 'No message for too long');   // what ws.mjs does after 30 quiet seconds
  await until('left', () => !ctx.players.has(c.session.character.id));
  assert.equal(inv.data.raids.pending, null, 'called off');
  assert.ok(!c.got.slice(k).some((m) => m.t === 'raid' && m.start), 'the horn never sounded');
  c.ws.terminate();
});

// (the second time two Destroy Magic Wall runes: they are item 0, which looked like nothing, so they were lost for good)
for (const things of [[2400, 2376], [0, 0]]) test(`raids: goblins steal from the chest; a dead one gives it back, one that gets away keeps it, and the report says so (${things})`, async (t) => {
  const { ctx, until, join } = await setup(t), { place } = await import('../src/players.mjs');
  const a = await join('Cecil'), s = a.session, C = ctx.creatures.get(ISLE), chest = () => inventoryOf(ctx, s).data.chest;
  await base(ctx, a, until);
  assert.equal(ctx.raids.start(s, 'goblin'), null);
  const { warn } = await until('the countdown', () => a.of('raid').find((m) => m.warn));
  assert.deepEqual({ type: warn.type, away: warn.away }, { type: 'goblin', away: false });
  assert.ok(warn.secs > 20 && warn.secs <= 25, `${warn.secs}`);
  ctx.raids.of(s).pending.at = 0;
  const live = await until('goblins arrive', () => { const L = ctx.raids.of(s).live; return L && L.list.length > 1 && !L.placing && L; });
  live.waves = 1;
  // far away on the same island: the raid goes on (they used to fall asleep, which counted as beaten)
  const all = [...live.list], far = ctx.world.spawnPoint(ISLE);
  place(ctx, s, { area: ISLE, ...far, yaw: 0 });
  await new Promise((r) => setTimeout(r, 3000));
  assert.equal(ctx.raids.of(s).live, live, 'still on');
  assert.ok(all.every((r) => C.sim.list.includes(r)), 'the raiders are awake');
  // two of them at the chest, with two things in it
  change(ctx, [s], () => { const inv = inventoryOf(ctx, s); inv.data.chest = [...things]; inv.changed(); });
  const at = ctx.raids.chest(s), [one, two] = all;
  place(ctx, s, { area: ISLE, ...ctx.world.standSpot(ISLE, at.x + 8, at.z), yaw: 0 });
  // a raid can bring a third goblin, which would take one of the two things first
  for (const r of live.list) if (r !== one && r !== two) C.remove(r);
  // and one that had walked into the base goes back to break its wall before it steals, so both forget that
  for (const r of [one, two]) Object.assign(r, { x: at.x + 0.6, y: at.y, z: at.z, bumped: null, breach: null, way: null, wayTo: null, wayT: 0, detour: null, giveUp: null, stuckN: 0 });
  await until('both have something', () => one.carrying && two.carrying);
  assert.equal(chest().length, 0, 'gone from the chest');
  await until('written down, for when the server dies', () => inventoryOf(ctx, s).data.raids?.held?.length === 2);
  await until('told', () => [one, two].every((r) => a.of('raid').some((m) => m.stole && m.stole.nid === r.nid && m.stole.id === r.carrying.id)));
  // the first is killed: what it took is on its body
  const loot = [];
  ctx.emit('creature:loot', one, s, loot);
  assert.deepEqual(loot.map(({ id, n }) => ({ id, n })), [{ id: one.carrying.id, n: 1 }]);
  one.dead = true;
  // the second gets home with it
  Object.assign(two, two.exit);
  await until('it got away', () => two.gone);
  assert.ok(!a.of('cgone').some((m) => m.nid === two.nid && m.dead), 'it left, it did not die');
  for (const r of ctx.raids.of(s).live?.list || []) r.dead = true;
  const { report, live: there } = await until('the report', () => a.of('raid').find((m) => m.report));
  assert.ok(there);
  assert.equal(report.outcome, 'won');
  assert.deepEqual(report.stolen, [{ id: two.carrying.id, n: 1 }]);
});

test('raids: one that was worked out without you is reported when you get home', async (t) => {
  const { ctx, until, join } = await setup(t), { place } = await import('../src/players.mjs');
  const a = await join('Doris'), s = a.session;
  await base(ctx, a, until);
  change(ctx, [s], () => { const inv = inventoryOf(ctx, s); inv.data.chest = [2400, 2376]; inv.changed(); });
  place(ctx, s, { area: 'rookgaard', ...ctx.world.spawnPoint('rookgaard'), yaw: 0 });
  assert.equal(ctx.raids.start(s, 'goblin', { away: true }), null);
  ctx.raids.of(s).pending.at = 0;
  await until('raided', () => inventoryOf(ctx, s).data.chest.length < 2);
  assert.ok(!a.of('raid').some((m) => m.report), 'not yet');
  place(ctx, s, { area: ISLE, ...ctx.world.spawnPoint(ISLE), yaw: 0 });
  a.send({ t: 'move', seq: 1, ...s.pos, anim: 'idle' });
  s.motion.first = false;
  const m = await until('the report', () => a.of('raid').find((q) => q.report));
  assert.equal(m.live, false);
  assert.ok(m.report.stolen.length > 0);
});

test('raids: worked out without you, a door that falls with its doorframe is in the report (L82)', async (t) => {
  const { ctx, until, join } = await setup(t), { place } = await import('../src/players.mjs');
  const a = await join('Frida'), s = a.session, { piece } = await base(ctx, a, until), all = () => ctx.buildings.pieces(ISLE);
  const build = async (kind) => { a.send({ t: 'build', kind, tier: 'wood', x: piece.x, y: piece.y, z: piece.z - 1.5, yaw: Math.PI }); return until(kind, () => all().find((q) => q.kind === kind), 300); };
  const frame = await build('doorframe'), leaf = await build('door');
  place(ctx, s, { area: 'rookgaard', ...ctx.world.spawnPoint('rookgaard'), yaw: 0 });
  // giants, whose one blow brings the doorframe down
  const damage = ctx.buildings.damage;
  ctx.buildings.damage = (area, id, d, how) => (id === frame.id ? damage(area, id, 1e6, how) : null);
  assert.equal(ctx.raids.start(s, 'giant', { away: true }), null);
  ctx.raids.of(s).pending.at = 0;
  const rep = await until('raided', () => ctx.raids.of(s).reports.at(-1));
  assert.ok(frame.gone && leaf.gone, 'both are gone');
  assert.equal(rep.destroyed, 2);
  assert.equal(rep.damaged + rep.burned, 0);
});

test('raids: signing off mid-raid, you are told what was stolen when you are next home', async (t) => {
  const { ctx, until, join } = await setup(t);
  const a = await join('Edgar'), s = a.session, id = s.character.id;
  await base(ctx, a, until);
  change(ctx, [s], () => { const inv = inventoryOf(ctx, s); inv.data.chest = [2400, 2376]; inv.changed(); });
  assert.equal(ctx.raids.start(s, 'goblin'), null);
  ctx.raids.of(s).pending.at = 0;
  const live = await until('goblins arrive', () => { const L = ctx.raids.of(s).live; return L && L.list.length && !L.placing && L; });
  const at = ctx.raids.chest(s), [one] = live.list;
  Object.assign(one, { x: at.x + 0.6, y: at.y, z: at.z });
  await until('one took something', () => live.list.some((r) => r.carrying));   // (on a busy computer the others can empty the chest before the one beside it)
  a.ws.close();
  await until('signed off', () => !ctx.players.size);
  const b = await join('Edgar', id), s2 = b.session;
  assert.equal(s2.area, ISLE);
  b.send({ t: 'move', seq: 1, ...s2.pos, anim: 'idle' });
  s2.motion.first = false;
  const m = await until('the report', () => b.of('raid').find((q) => q.report));
  assert.equal(m.report.outcome, 'left');
  // on a slow computer another one may have got at the chest too before Edgar was gone
  const byId = (p, q) => p.id - q.id; assert.ok(m.report.stolen.length); assert.deepEqual([...m.report.stolen].sort(byId), live.list.filter((r) => r.carrying?.id).map((r) => ({ id: r.carrying.id, n: 1 })).sort(byId));
  await new Promise((r) => setTimeout(r, 1500));
  assert.equal(b.of('raid').filter((q) => q.report).length, 1, 'once');
});

test('raids: they come by the highest level of all your classes, whichever you play (P2)', async (t) => {
  const { ctx, until, join } = await setup(t);
  const a = await join('Sigrid'), { session } = a, { expForLevel } = ctx.game['app/game/inventory.js'];
  await base(ctx, a, until);
  const inv = inventoryOf(ctx, session), knight = (lv) => change(ctx, [session], () => { inv.data.legends.knight.exp = expForLevel(lv); inv.changed(); });
  change(ctx, [session], () => { for (const id of [2376, 2461, 1988]) inv.putAway(id, 1); becomeClass(ctx, session, 'druid'); }); classChanged(ctx, session);
  assert.deepEqual([session.character.vocation, session.character.level], ['druid', 8]);
  knight(19);
  const { random } = Math; t.after(() => { Math.random = random; });
  Math.random = () => 0;   // every second would bring one
  try {
    const from = ctx.raids.of(session).play || 0;
    await until('three seconds', () => ctx.raids.of(session).play >= from + 3);
    assert.equal(ctx.raids.of(session).pending, null, 'none while no class is level 20');
    knight(80);
    await until('a raid on its way', () => ctx.raids.of(session).pending);
  } finally { Math.random = random; }
  ctx.raids.of(session).pending.type = 'goblin'; ctx.raids.of(session).pending.at = Date.now();
  const live = await until('raiders', () => ctx.raids.of(session).live);
  assert.ok(live.per >= 7, `as many as for level 80: ${live.per}`);
});

test('raids: a class without a home on the isle has none: one on its way is called off, one going on ends (Q3)', async (t) => {
  const { ctx, until, join } = await setup(t);
  const a = await join('Dagny');
  await base(ctx, a, until);
  const inv = inventoryOf(ctx, a.session), step = (n) => change(ctx, [a.session], () => { inv.L.homeQuest.step = n; inv.changed(); });
  assert.equal(ctx.raids.start(a.session, 'goblin', { away: true }), null);
  assert.ok(ctx.raids.of(a.session).pending);
  step(5);
  await until('called off', () => !ctx.raids.of(a.session).pending);
  // and one already going on ends without taking anything more
  step(6);
  assert.equal(ctx.raids.start(a.session, 'goblin'), null);
  ctx.raids.of(a.session).pending.at = Date.now();
  await until('raiders', () => ctx.raids.of(a.session).live);
  const chest = JSON.stringify(inv.data.chest);
  step(5);
  await until('over', () => !ctx.raids.of(a.session).live);
  assert.equal(JSON.stringify(inv.data.chest), chest);
});

test('raids: a save from when they came to the Home Island: its warning is off and its old reports stay quiet (Q3)', () => {
  const { Raids } = loadGameModules().modules['app/game/raids.js'], R = Object.create(Raids.prototype);
  R.s = { pending: { id: 'x', area: 'island' }, reports: [{ id: 'r', unseen: true }] };
  R.newHome(); assert.equal(R.s.pending, null); assert.equal(R.s.reports[0].unseen, false);
  R.s.pending = { id: 'y' }; R.s.reports.push({ id: 'q', unseen: true });
  R.newHome(); assert.ok(R.s.pending && R.s.reports[1].unseen, 'only once');
});

test('raids: raiders come for the one whose house it is, not for whoever is on the island first', async (t) => {
  const { ctx, until, join } = await setup(t), { place } = await import('../src/players.mjs');
  const first = await join('Dora'), a = await join('Edda'), s = a.session;
  const { spot } = await base(ctx, a, until);
  place(ctx, first.session, { area: ISLE, ...ctx.world.standSpot(ISLE, spot.x + 60, spot.z + 60), yaw: 0 });
  for (const p of [first.session, s]) p.motion.first = false;
  assert.equal(ctx.raids.start(s, 'zombie'), null);
  ctx.raids.of(s).pending.at = 0;
  const live = await until('zombies', () => { const L = ctx.raids.of(s).live; return L?.list.length && !L.placing && L; });
  const C = ctx.creatures.get(ISLE), z = live.list[0];
  Object.assign(z, { x: s.pos.x + 12, z: s.pos.z, y: ctx.world.heightAt(ISLE, s.pos.x + 12, s.pos.z), carrying: null });
  for (const r of live.list) if (r !== z) C.remove(r);
  await until('it heads for Edda', () => Math.hypot(z.huntX - s.pos.x, z.huntZ - s.pos.z) < 14);
  // whoever stands right in front of it is fair game too
  place(ctx, first.session, { area: ISLE, x: z.x + 0.8, y: z.y, z: z.z, yaw: 0 }); first.session.motion.first = false;
  await until('it turns on Dora', () => Math.hypot(z.huntX - first.session.pos.x, z.huntZ - first.session.pos.z) < 0.5 || first.got.some((m) => m.t === 'hit'));
});

test('raids: a wave arrives one raider at a time, so nobody waits for all of them, and none stays when the raid ends meanwhile (L177)', async (t) => {
  const { ctx, until, join } = await setup(t), anna = await join('Anna');
  await base(ctx, anna, until);
  const C = ctx.creatures.get(ISLE), { add, sim } = C, turns = []; let turn = 0, on = true, leave = false;
  (function next() { turn++; if (on) setImmediate(next); })();
  t.after(() => { on = false; });
  C.add = (...a) => { const r = add.apply(C, a); if (a[0] === 'Goblin') { turns.push(turn); if (leave) anna.ws.close(); } return r; };
  const raid = () => { assert.ok(!ctx.raids.start(anna.session, 'goblin')); ctx.raids.of(anna.session).pending.at = 0; };
  raid();
  await until('the first wave', () => { const L = ctx.raids.of(anna.session).live; return L && L.wave === 1 && !L.placing && L.list.length; });
  const { live } = ctx.raids.of(anna.session);
  assert.ok(live.list.length > 1 && live.list.length === turns.length, `${live.list.length} raiders`);
  assert.equal(new Set(turns).size, turns.length, 'each in a turn of its own');
  assert.ok(live.list.every((r) => r.raid === live && r.raidOwner === anna.session.character.id));
  // she signs off as the next wave comes in
  turns.length = 0; leave = true; live.waves = 2; live.wave = 1; for (const r of [...live.list]) sim.hit(r, 1e6, r.x, r.z, { by: anna.session, blockArmor: false });
  await until('she has left', () => turns.length && !ctx.players.size);
  await new Promise((r) => setTimeout(r, 300));
  assert.equal([...sim.list].filter((r) => r.raidOwner && !r.dead && !r.gone).length, 0, 'no raider without a raid');
});

test('raids switched off (P6): none starts, one under way is over, a warning is off, and what an earlier raid did is still told', async (t) => {
  const { ctx, until, join } = await setup(t);
  const a = await join('Olga'), s = a.session, K = ctx.game['app/game/raids.js'].RAID_CONFIG;
  await base(ctx, a, until);
  assert.equal(ctx.raids.start(s, 'goblin'), null); ctx.raids.of(s).pending.at = 0;
  const live = await until('raiders', () => { const L = ctx.raids.of(s).live; return L?.list.length && !L.placing && L; });
  K.on = false;
  await until('the raid is over', () => !ctx.raids.of(s).live && live.list.every((r) => r.gone || r.dead), 200);
  assert.equal(ctx.raids.of(s).pending, null);
  assert.equal(ctx.raids.start(s, 'goblin'), 'Raids are switched off');
  await until('the report', () => a.of('raid').some((m) => m.report), 200);
  // a warning that was already counting down
  K.on = true; assert.equal(ctx.raids.start(s, 'goblin', { away: true }), null); K.on = false;
  await until('the warning is off', () => !ctx.raids.of(s).pending, 200);
  assert.equal(ctx.raids.of(s).live, null);
});
