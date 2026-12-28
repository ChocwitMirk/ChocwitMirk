// L51: friends in one house hear of its raids: the warning, the waves, the thefts and the report.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { checkServer } from '../shared/protocol.mjs';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { reward } from '../src/combat.mjs';
import { place } from '../src/players.mjs';
import { asClass } from './as-class.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, fn, n = 1000) { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await sleep(20); } throw new Error('never happened: ' + what); }

async function world(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-raidf-')), errors = [];
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island', 'rookgaard'], log: { info() {}, warn() {}, error(m, e) { errors.push(`${m} ${e?.stack ?? ''}`); } } }), { ctx } = server;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); assert.deepEqual(errors, []); });
  const post = async (url, body, token) => (await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } })).json();
  const join = async (name, back = null) => {       // back: the same player as before, signing in again
    const who = { account: name.toLowerCase(), password: 'a long password' };
    if (!back) await post('/api/register', who);
    const { token } = await post('/api/login', who), made = back ? { character: { id: back.id } } : asClass(ctx, await post('/api/characters', { name, look: {} }, token), 'knight');
    const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { ws, name, got: [], send: (m) => ws.send(JSON.stringify(m)) };
    ws.on('message', (d) => { const m = JSON.parse(d), r = checkServer(m); if (!r.ok) errors.push(`${m.t}: ${r.error}`); p.got.push(m); });
    ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
    await until('welcome', () => p.got.some((m) => m.t === 'welcome'));
    p.s = [...ctx.players.values()].find((s) => s.character.name === name); p.id = p.s.character.id;
    p.s.motion.first = false;
    p.raid = (k) => p.got.filter((m) => m.t === 'raid' && m[k]);
    p.said = (re) => p.got.some((m) => m.t === 'sys' && re.test(m.text));
    p.at = (area, x, z) => { place(ctx, p.s, { area, ...ctx.world.standSpot(area, x, z), yaw: 0 }); p.s.motion.first = false; };
    return p;
  };
  /** a piece put straight into the world, whoever owns it */
  const piece = async (owner, kind, x, y, z) => {
    change(ctx, [owner.s], () => { const inv = inventoryOf(ctx, owner.s), M = ctx.game['app/game/build.js'].BUILD_MATERIALS; for (const m of ['wood', 'thatch', 'fiber', 'stone']) inv.give(M[m], 200); inv.changed(); });
    const before = new Set(ctx.buildings.pieces('island')), n = owner.got.length;
    owner.send({ t: 'build', kind, tier: 'thatch', x, y, z, yaw: 0 });
    return until('a ' + kind, () => { const no = owner.got.slice(n).find((m) => m.t === 'sys' && m.kind === 'warn'); assert.ok(!no, no?.text); return ctx.buildings.pieces('island').find((p) => !before.has(p) && p.owner === owner.id); }, 200);
  };
  return { ctx, join, piece };
}
async function party(lead, ...others) {
  for (const o of others) { lead.send({ t: 'party', op: 'invite', id: o.id }); await until('invited', () => o.got.some((m) => m.t === 'pinv')); o.send({ t: 'party', op: 'accept' }); await until('in the party', () => o.got.some((m) => m.t === 'party' && m.members.length > 1)); }
}
/** a spot on the building shore where a foundation fits */
function shore(ctx) {
  const w = ctx.world.get('island').world;
  for (let i = 0; i < 400; i++) {
    const x = -60 + (i % 20) * 6, z = -260 - Math.floor(i / 20) * 6, s = ctx.world.standSpot('island', x, z), round = [-1.6, 1.5, 4.6].flatMap((a) => [2.4, 4, 5.6].map((b) => [s.x + a, s.z + b])), h = round.map((q) => w.terrainHeight(...q));
    if (s.z <= -240 && Math.hypot(s.x - x, s.z - z) < 1 && round.every(([a, b], k) => !w.isDeepWater(a, b) && !(h[k] < (w.waterAt?.(a, b) ?? -1e9) + 0.3)) && Math.max(...h) - Math.min(...h) < 0.25) return s;
  }
  throw new Error('nowhere to build');
}

/** the raiders stand where they are, however long the rest takes: on a slow computer a thief was home with the loot before its turn came (L103) */
const hold = (ctx, raiders) => { for (const r of raiders) ctx.creatures.get('island').sim.stun(r, 600); };
const letGo = (r) => { r.stunUntil = r.atkT = 0; r.stunStars = null; };

/** thieves are put beside the chest until each has stolen something. They were on their way already, so they forget where they were
 *  going; and they are put back there now and then, less and less often: on a busy computer a blow can take longer than the time between */
async function atChest(what, at, ...thieves) {
  let placed = 0, every = 2000;
  for (const r of thieves) letGo(r);
  await until(what, () => {
    if (Date.now() - placed > every) {
      placed = Date.now(); every *= 1.5;
      for (const r of thieves) if (!r.carrying) Object.assign(r, { x: at.x + 0.6, y: at.y, z: at.z, bumped: null, breach: null, way: null, wayTo: null, wayT: 0, detour: null, giveUp: null, stuckN: 0, aggro: false });
    }
    return thieves.every((r) => r.carrying);
  });
}

test('friends in one house: the party there and whoever owns a piece of it get the raid too; others don\'t', { timeout: 90000 }, async (t) => {
  const { ctx, join, piece } = await world(t);
  const [anna, bertil, cleo, dora] = [await join('Anna'), await join('Bertil'), await join('Cleo'), await join('Dora')], spot = shore(ctx), all = [anna, bertil, cleo, dora];
  for (const p of all) p.at('island', spot.x, spot.z);
  await party(anna, bertil, cleo);
  const f = await piece(anna, 'foundation', spot.x, spot.y, spot.z + 4), g = await piece(anna, 'foundation', f.x + 3, f.y, f.z);
  g.owner = bertil.id;   // from when friends could still build together (F163)
  // Bertil owns a piece but is on Rookgaard and left the party; Cleo is there and owns nothing; Dora is there, but no friend
  bertil.send({ t: 'party', op: 'leave' }); await until('left', () => !ctx.party.same(anna.id, bertil.id));
  bertil.at('rookgaard', ctx.world.spawnPoint('rookgaard').x, ctx.world.spawnPoint('rookgaard').z);
  change(ctx, [anna.s], () => { const inv = inventoryOf(ctx, anna.s); inv.data.chest = [2400, 2376]; inv.changed(); });
  for (const p of all) p.got.length = 0;
  assert.equal(ctx.raids.start(anna.s, 'goblin'), null);
  await until('warned', () => cleo.raid('warn').length && bertil.raid('warn').length);
  assert.deepEqual([cleo, bertil].map((p) => [p.raid('warn')[0].whose, p.raid('warn')[0].warn.type, p.raid('warn')[0].warn.away]), [['Anna', 'goblin', false], ['Anna', 'goblin', true]]);
  assert.ok(cleo.said(/^Goblin raiding party will reach Anna's farm in 25 seconds\. They.re after Anna.s chest\.$/) && bertil.said(/Part of that house is yours/));
  await sleep(1200);
  assert.equal(cleo.raid('warn').length, 1, 'once');
  ctx.raids.of(anna.s).pending.at = 0;
  const live = await until('goblins', () => { const L = ctx.raids.of(anna.s).live; return L?.list.length > 1 && L; });
  live.waves = 1;
  await until('the horn and the wave', () => cleo.raid('start').length && cleo.said(/^RAID! .* attack Anna's farm!$/) && cleo.said(/goblins$/));
  assert.ok(!bertil.raid('start').length && !bertil.said(/goblins$/), 'not the waves, while he is somewhere else');

  // two thieves: Cleo kills one and takes the thing back, the other gets away
  const C = ctx.creatures.get('island'), w = ctx.world.get('island').world, at = ctx.world.standSpot('island', w.plan.coop.x + 3.6, w.plan.coop.z + 7.8), [one, two] = live.list;
  for (const r of live.list) if (r !== one && r !== two) C.remove(r);
  for (const p of [anna, cleo]) p.at('island', at.x + 8, at.z);
  await atChest('both stole', at, one, two);
  hold(ctx, [one, two]);
  await until('Cleo sees both', () => cleo.raid('stole').length === 2);
  const { itemById, countName } = ctx.game['app/game/inventory.js'], thing = countName(1, itemById(one.carrying.id).name);
  // one piece of each falls: the report counts the whole house
  ctx.buildings.damage('island', g.id, 1e6, {}); ctx.buildings.damage('island', f.id, 20, {});
  C.sim.hit(one, 1e6, cleo.s.pos.x, cleo.s.pos.z, { by: cleo.s, blockArmor: false }); reward(ctx, cleo.s, one, {});
  await until('dead, with the thing on it', () => one.dead && one.loot?.length);
  cleo.at('island', one.x, one.z);
  cleo.send({ t: 'loot', corpse: one.nid, all: true });
  await until('looted', () => cleo.said(new RegExp(`${thing} \\(stolen from Anna\\)`)));
  await until('Anna hears it', () => anna.said(new RegExp(`^Cleo got ${thing} back from a raider\\. It was stolen from you\\.$`)));

  Object.assign(two, two.exit); letGo(two);
  const [mine, theirs] = await until('both reports', () => anna.raid('report')[0] && cleo.raid('report')[0] && [anna.raid('report')[0], cleo.raid('report')[0]]);
  assert.equal(mine.whose, undefined); assert.equal(theirs.whose, 'Anna'); assert.equal(theirs.live, true);
  assert.deepEqual(theirs.report, mine.report);
  assert.deepEqual(mine.report.saved, [{ id: one.carrying.id, n: 1, by: 'Cleo' }]);
  assert.deepEqual(mine.report.stolen, [{ id: two.carrying.id, n: 1 }]);
  assert.deepEqual([mine.report.destroyed, mine.report.damaged], [1, 1]);
  // Bertil gets his when he's home, once
  assert.ok(bertil.said(/Anna's farm was raided/) && !bertil.raid('report').length);
  bertil.at('island', spot.x, spot.z);
  const late = await until('his report', () => bertil.raid('report')[0]);
  assert.deepEqual([late.whose, late.live, late.report.destroyed, late.report.whose], ['Anna', false, 1, undefined]);
  await sleep(1500);
  assert.equal(bertil.raid('report').length, 1);
  assert.equal(dora.got.filter((m) => m.t === 'raid').length, 0, 'a stranger hears nothing');
  assert.ok(![bertil, cleo].some((p) => ctx.raids.of(p.s).pending || ctx.raids.of(p.s).live), 'no raid of their own came of it');
});

test('friends: a raid ends when its owner leaves, and they are told', { timeout: 60000 }, async (t) => {
  const { ctx, join, piece } = await world(t), anna = await join('Anna'), cleo = await join('Cleo'), spot = shore(ctx);
  for (const p of [anna, cleo]) p.at('island', spot.x, spot.z);
  await party(anna, cleo);
  await piece(anna, 'foundation', spot.x, spot.y, spot.z + 4);
  // someone who comes while it counts down is warned too
  cleo.at('rookgaard', ctx.world.spawnPoint('rookgaard').x, ctx.world.spawnPoint('rookgaard').z);
  ctx.raids.start(anna.s, 'troll');
  await sleep(1200); assert.equal(cleo.raid('warn').length, 0);
  cleo.at('island', spot.x, spot.z);
  assert.ok((await until('warned', () => cleo.raid('warn')[0])).warn.secs < 25);
  ctx.raids.of(anna.s).pending.at = 0;
  const live = await until('trolls', () => { const L = ctx.raids.of(anna.s).live; return L?.list.length && L; }), list = [...live.list];
  anna.ws.close();
  const { report } = await until('the report', () => cleo.raid('report')[0]);
  assert.equal(report.outcome, 'left');
  assert.ok(cleo.said(/^Anna left, so the raid is over and the raiders are gone\.$/));
  assert.ok(list.every((r) => r.gone));
});

test('friends: a warning is called off when the owner leaves; a raid while the owner is away is reported to who is there', { timeout: 60000 }, async (t) => {
  const { ctx, join, piece } = await world(t), anna = await join('Anna'), cleo = await join('Cleo'), spot = shore(ctx);
  for (const p of [anna, cleo]) p.at('island', spot.x, spot.z);
  await party(anna, cleo);
  await piece(anna, 'foundation', spot.x, spot.y, spot.z + 4);
  anna.at('rookgaard', ctx.world.spawnPoint('rookgaard').x, ctx.world.spawnPoint('rookgaard').z);
  ctx.raids.start(anna.s, 'cyclops', { away: true });
  await until('15 minutes', () => cleo.said(/Cyclops.* will reach Anna's farm in 15 minutes\. They want to smash Anna.s house\.$/i));
  ctx.raids.of(anna.s).pending.at = 0;
  const m = await until('the report', () => cleo.raid('report')[0]);
  assert.deepEqual([m.whose, m.live], ['Anna', false]);
  assert.equal(anna.raid('report').length, 0, 'she sees it when she is home');
  ctx.raids.start(anna.s, 'cyclops', { away: true });
  await until('warned again', () => cleo.raid('warn').length === 2);
  anna.ws.close();
  await until('off', () => cleo.raid('off')[0]?.whose === 'Anna' && cleo.said(/^Anna left, so the raid on Anna's farm is off\.$/));
});

// L57
test('friends: who comes in the middle of a raid is told, and who signs off before its end finds the report later', { timeout: 90000 }, async (t) => {
  const { ctx, join, piece } = await world(t), anna = await join('Anna'), spot = shore(ctx), rook = ctx.world.spawnPoint('rookgaard');
  let cleo = await join('Cleo'); const dora = await join('Dora');
  for (const p of [anna, cleo, dora]) p.at('island', spot.x, spot.z);
  await party(anna, cleo, dora);
  const f = await piece(anna, 'foundation', spot.x, spot.y, spot.z + 4); (await piece(anna, 'foundation', f.x + 3, f.y, f.z)).owner = cleo.id;
  change(ctx, [anna.s], () => { const inv = inventoryOf(ctx, anna.s); inv.data.chest = [2400]; inv.changed(); });
  dora.at('rookgaard', rook.x, rook.z);
  ctx.raids.start(anna.s, 'goblin');
  await until('Cleo is warned', () => cleo.raid('warn').length);
  ctx.raids.of(anna.s).pending.at = 0;
  const live = await until('goblins', () => { const L = ctx.raids.of(anna.s).live; return L?.list.length > 1 && L; });
  live.waves = 1;
  hold(ctx, live.list);
  await until('the horn', () => cleo.raid('start').length);
  assert.equal(dora.raid('start').length, 0);
  // Dora comes home while they are here
  dora.at('island', spot.x, spot.z);
  await until('Dora hears it', () => dora.raid('start').length && dora.said(/^RAID! Goblin raiding party attack Anna's farm! Wave 1 of 1, \d raiders? left\.$/));
  // Cleo signs off, and back on: a new page has heard nothing yet
  cleo.ws.close(); await until('Cleo is gone', () => !ctx.players.has(cleo.id));
  cleo = await join('Cleo', cleo);
  await until('Cleo hears it again', () => cleo.raid('start').length && cleo.said(/^RAID! .* Anna's farm!/));
  await sleep(1200);
  assert.deepEqual([anna, cleo, dora].map((p) => p.raid('start').length), [1, 1, 1], 'once each');
  // ... and off for good. Anna kills the thief and takes her sword back
  cleo.ws.close(); await until('Cleo is gone again', () => !ctx.players.has(cleo.id));
  // (on a busy computer one of them may have the sword by now, and then it's that one: there is only one sword to steal)
  const C = ctx.creatures.get('island'), w = ctx.world.get('island').world, at = ctx.world.standSpot('island', w.plan.coop.x + 3.6, w.plan.coop.z + 7.8), one = live.list.find((r) => r.carrying) ?? live.list[0];
  for (const r of live.list) if (r !== one) C.remove(r);
  anna.at('island', at.x + 8, at.z);
  await atChest('it stole', at, one);
  hold(ctx, [one]);
  assert.ok(!one.escaped, 'and it is still here');
  // (held back until Anna has it, or the raid is over the moment its last raider dies)
  live.waves = 2; live.nextWave = Infinity;
  C.sim.hit(one, 1e6, anna.s.pos.x, anna.s.pos.z, { by: anna.s, blockArmor: false }); reward(ctx, anna.s, one, {});
  await until('dead, with the sword on it', () => one.dead && one.loot?.length);
  anna.at('island', one.x, one.z);
  anna.send({ t: 'loot', corpse: one.nid, all: true });
  await until('looted', () => anna.said(/^You loot .*magic sword/));
  live.waves = 1;
  const { report } = await until('the report', () => anna.raid('report')[0]);
  assert.deepEqual([report.stolen, report.saved], [[], [{ id: 2400, n: 1, owner: true }]]);
  assert.ok(!anna.said(/back from a raider/), 'not told about herself');
  // Cleo owns a piece of that house: the report is there when she is
  cleo = await join('Cleo', cleo);
  const late = await until('Cleo\'s report', () => cleo.raid('report')[0]);
  assert.deepEqual([late.whose, late.live, late.report.live, late.report.outcome, late.report.saved], ['Anna', false, true, 'won', report.saved]);
  await sleep(1200);
  assert.equal(cleo.raid('report').length, 1, 'once');
});

test('friends: the owner goes away or drops out in the middle of a raid, and everyone hears why the raiders are gone', { timeout: 60000 }, async (t) => {
  const { ctx, join, piece } = await world(t), cleo = await join('Cleo'), spot = shore(ctx), rook = ctx.world.spawnPoint('rookgaard');
  let anna = await join('Anna');
  for (const p of [anna, cleo]) p.at('island', spot.x, spot.z);
  await party(anna, cleo);
  await piece(anna, 'foundation', spot.x, spot.y, spot.z + 4);
  const raid = async () => {
    assert.equal(ctx.raids.start(anna.s, 'cyclops'), null);
    ctx.raids.of(anna.s).pending.at = 0;
    await until('cyclopes', () => ctx.raids.of(anna.s).live?.list.length);
  };
  await raid();
  anna.at('rookgaard', rook.x, rook.z);
  await until('Cleo hears it', () => cleo.said(/^Anna went away, so the raiders have gone too\./) && cleo.raid('report').length === 1);
  anna.at('island', spot.x, spot.z);
  await until('Anna\'s report', () => anna.raid('report').length === 1);
  // her connection breaks for a moment, before anything is lost: she still learns that it's over
  await raid();
  anna.ws.terminate(); await until('gone', () => !ctx.players.has(anna.id));
  anna = await join('Anna', anna);
  const m = await until('the report', () => anna.raid('report')[0]);
  assert.deepEqual([m.live, m.report.live, m.report.outcome], [false, true, 'left']);
});

test('from your second death in one raid you wake up at the beach, not in the bed the raiders stand round (F46)', { timeout: 60000 }, async (t) => {
  const { die } = await import('../src/combat.mjs');
  const { ctx, join, piece } = await world(t), anna = await join('Anna'), dora = await join('Dora'), spot = shore(ctx), beach = ctx.world.spawnPoint('island');
  for (const p of [anna, dora]) p.at('island', spot.x, spot.z);
  const f = await piece(anna, 'foundation', spot.x, spot.y, spot.z + 4); await piece(anna, 'sleepbag', f.x, f.y, f.z);
  const wakes = (p) => { die(ctx, p.s, 'a goblin'); p.s.motion.first = false; const d = (q) => Math.hypot(p.s.pos.x - q.x, p.s.pos.z - q.z); return d(f) < 4 ? 'bed' : d(beach) < 4 ? 'beach' : 'elsewhere'; };
  assert.deepEqual([wakes(anna), wakes(anna)], ['bed', 'bed'], 'no raid: always the bed');
  const raid = async () => { ctx.raids.start(anna.s, 'goblin'); ctx.raids.of(anna.s).pending.at = 0; await until('goblins', () => ctx.raids.of(anna.s).live?.list.length); };
  await raid();
  assert.deepEqual([wakes(anna), wakes(anna), wakes(anna)], ['bed', 'beach', 'beach']);
  // L72: they don't follow her there, until she hits one from where she stands; Dora's blows don't count
  const live = ctx.raids.of(anna.s).live, C = ctx.creatures.get('island'), hit = (p) => { const r = live.list.find((q) => !q.dead); C.sim.hit(r, 1, p.s.pos.x, p.s.pos.z, { by: p.s, blockArmor: false }); };
  await until('they look for her', () => live.fell?.from != null);
  hit(dora); assert.ok(live.fell); hit(anna); assert.equal(live.fell, null);
  await until('Anna is told why', () => anna.said(/raiders are still at the house/));
  assert.deepEqual([wakes(dora), wakes(dora)], ['beach', 'beach']); assert.ok(!dora.said(/raiders are still/), 'a stranger to that house hears nothing');
});
