// L168: CM's server goes from game v0.7.513 (server 0.0.204) to a much later version in one step. The world in test/fixtures was played on the
// old one: huts on four islands, one of them built by two friends, a stranger and a murderer who signed off in somebody else's hut, a diver, pets, fields.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { checkServer } from '../shared/protocol.mjs';
import { messages as building } from '../src/build.mjs';
import { die } from '../src/combat.mjs';
import { loadConfig } from '../src/config.mjs';
import { inventoryOf } from '../src/inventory.mjs';
import { startServer } from '../src/main.mjs';
import { checkMove, place } from '../src/players.mjs';

const SAVED = 1798451562482;       // when the old server stopped: the test plays a minute later

/** every row of every table a player's things are in, without the clock of the buildings, which only runs while the server does */
function contents(file) {
  const sql = new DatabaseSync(file), out = {};
  for (const table of ['accounts', 'characters', 'world_objects', 'sleepers']) out[table] = sql.prepare(`SELECT * FROM ${table}`).all().map((r) => ({ ...r }));
  sql.close();
  return out;
}

test('from v0.7.513 to this version in one step: everybody and everything is where it was', { timeout: 180000 }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-step-')), file = path.join(dir, 'world.db'), problems = [], shift = Date.now() - SAVED - 60000, now = Date.now;
  t.mock.method(Date, 'now', () => now() - shift);
  fs.copyFileSync(fileURLToPath(new URL('fixtures/world-0.0.204.sqlite', import.meta.url)), file);
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = file;
  let server, ctx;
  const start = async () => { server = await startServer({ config, log: { info() {}, warn: (m) => { if (!/^Slow tick/.test(m)) problems.push(m); }, error: (m, e) => problems.push(`${m} ${e?.stack ?? ''}`) } }); ctx = server.ctx; };
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); assert.deepEqual(problems, []); });
  const before = contents(file);
  await start(); await server.stop();
  assert.deepEqual(contents(file), before, 'starting and stopping changes nothing');
  await start();

  const until = async (what, fn) => { for (let i = 0; i < 500; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  const enter = async (name) => {
    const c = ctx.db.characters.byName(name), token = `one-step-${name}`.padEnd(43, '0'), got = [];
    ctx.db.sessions.create({ token, accountId: c.accountId, expiresAt: Date.now() + 86400000, ip: '' });
    const ws = new WebSocket(`ws://localhost:${server.port}/ws`);
    ws.on('message', (d) => { const m = JSON.parse(d), r = checkServer(m); if (!r.ok) problems.push(r.error); got.push(m); });
    ws.on('open', () => ws.send(JSON.stringify({ t: 'enter', token, characterId: c.id, protocol: 1, gameVersion: 'one step' })));
    t.after(() => ws.terminate());
    return until(`${name} comes in`, () => ctx.players.get(c.id));
  };
  // every thing, coin and pet of all their classes and the chest, and what each class keeps for itself
  const { itemById, isHundreds } = ctx.game['app/game/inventory.js'], SHARED = ['bag', 'stack', 'equip', 'safeN', 'bank', 'gold', 'pets', 'shardPets', 'deadShards', 'petBodies', 'petsRest', 'upg', 'tools', 'spearWear', 'netUses', 'falconAt', 'body'], CARRIED = ['pack', 'safe', 'safe2'];
  const everything = ({ legends, chest, chestStack }) => {
    const n = { gold: 0 }, pets = [], add = (id, k) => { n[id] = (n[id] || 0) + k; }, pile = (l, st = {}) => { for (const id of new Set(l)) add(id, isHundreds(id) || itemById(id).stack ? st[id] || 1 : l.filter((i) => i === id).length); };
    for (const L of Object.values(legends)) { pile(L.bag, L.stack); for (const s of CARRIED) if (L.equip[s]) add(L.equip[s], L.safeN?.[s] || 1); n.gold += (L.bank || 0) + (L.gold || 0); for (const k of ['pets', 'shardPets', 'deadShards', 'petsRest']) pets.push(...(L[k] || []).map((p) => p.id)); }
    pile(chest, chestStack); return { n, pets: pets.sort() };
  };
  const own = (L) => ({ ...Object.fromEntries(Object.entries(L).filter(([k]) => !SHARED.includes(k))), worn: Object.fromEntries(Object.entries(L.equip).filter(([s]) => !CARRIED.includes(s))) });
  let joined = 0;
  const P = {}, was = Object.fromEntries(before.characters.map((r) => [r.name, r]));
  for (const { name } of before.characters) {
    if (name === 'Erik') continue;                    // he was left inside a hillside when this world was made, and the old server took him to the start as well
    const s = P[name] = await enter(name), old = was[name], data = JSON.parse(old.data);
    assert.equal(s.area, old.area, name);
    assert.ok(Math.hypot(s.pos.x - old.x, s.pos.z - old.z) < 0.01 && Math.abs(s.pos.y - old.y) < 0.6, `${name} comes back where they were: ${JSON.stringify(s.pos)}`);
    assert.equal(s.character.vocation, old.vocation);
    const { raids, stamina, ...inv } = inventoryOf(ctx, s).data, { raids: r1, stamina: s1, ...inv1 } = data.inv;
    if (Object.keys(inv1.legends).length < 2) { assert.deepEqual(inv, inv1, `${name} has everything`); continue; }
    // whoever has more than one class: the backpack, gold and pets are the same for all of them now (Freddy, 2026-12-28), so everything together is still there
    joined++;
    assert.deepEqual(everything(inv), everything(inv1), `${name} has everything`);
    for (const [k, L] of Object.entries(inv1.legends)) assert.deepEqual(own(inv.legends[k]), own(L), `${name} as ${k}`);
    const { legends: _, chest: c1, chestStack: s2, ...rest } = inv, { legends: __, chest: c2, chestStack: s3, ...rest1 } = inv1; assert.deepEqual(rest, rest1, name);
  }
  assert.ok(joined, 'somebody has two classes');
  assert.equal(P.Nora.eyes, 'red', 'a murderer is still one');
  const pets = ctx.creatures.get('lootalulu'); P.Danny.motion.first = false;      // his map is loaded
  await until('the wolf and the bear are with Danny', () => ['Rex', 'Bruno'].every((n) => pets.sim.list.some((r) => r.petRec?.name === n)));
  assert.equal(ctx.crops.list('island').length, 6);

  // the huts, also where nobody can build a new one any more
  const piece = (name, kind) => ctx.buildings.pieces(was[name].area).find((q) => q.owner === was[name].id && q.kind === kind);
  const says = (s, msg) => { const send = s.send, said = []; s.send = (m, ...a) => { if (m.t === 'sys') said.push(m.text); return send.call(s, m, ...a); }; try { building.piece(s, { t: 'piece', ...msg }, ctx); } finally { s.send = send; } return said.join(); };
  for (const name of ['Anna', 'Kim', 'Harry', 'Gustav', 'Faye']) {
    const s = P[name], f = piece(name, 'foundation'), door = piece(name, 'door'), wall = piece(name, 'wall');
    place(ctx, s, { area: was[name].area, x: f.x + 0.5, y: f.y + 0.03, z: f.z + 0.9, yaw: 0 });
    assert.equal(says(s, { op: 'open', id: door.id }), '', `${name}'s door opens`);
    assert.ok(door.open);
    wall.hp -= 60;
    assert.match(says(s, { op: 'repair', id: wall.id }), /^Repaired wall/, `${name} can mend the hut`);
  }

  // Anna's hut has a room that her friend Cara built, and Bobby, whom neither knows, signed off in there
  const door = piece('Anna', 'door'), room = piece('Anna', 'foundation'), inside = { x: door.x, z: room.z + 0.4 }, outside = { x: door.x, z: door.z + 2 };
  const walk = (s, from, to) => {
    place(ctx, s, { area: 'homestead', x: from.x, y: ctx.world.heightAt('homestead', from.x, from.z, room.y + 0.3), z: from.z, yaw: 0 });
    for (let i = 1; i <= 12; i++) {
      const x = from.x + (to.x - from.x) * i / 12, z = from.z + (to.z - from.z) * i / 12, y = ctx.world.heightAt('homestead', x, z, s.pos.y + 0.4) ?? s.pos.y;
      s.motion.at -= 250;
      const why = checkMove(ctx, s, { area: 'homestead', x, y, z, yaw: 0 }, Date.now());
      if (why) return why;
    }
    return 'through';
  };
  for (const [name, comesIn] of [['Anna', 'through'], ['Cara', 'through'], ['Bobby', 'zone']]) {
    assert.equal(walk(P[name], inside, outside), 'through', `${name} walks out`);
    assert.equal(walk(P[name], outside, inside), comesIn, `${name} walks in`);
  }

  // whoever dies wakes up in their own hut, on whatever island it stands, and whoever has none in a temple
  for (const name of ['Bobby', 'Cara', 'Harry', 'Gustav', 'Faye', 'Judy', 'Kim', 'Danny']) {
    const s = P[name]; die(ctx, s, 'Rat');
    const f = ctx.buildings.indoors(s.area, s.pos);
    if (name === 'Danny') assert.ok(!f && ctx.game['app/game/zones.js'].protectedAt(s.area, s.pos), 'Danny wakes up in a temple');
    else { assert.equal(s.area, was[name].area); assert.equal(f?.owner, was[name].id, `${name} wakes up at home`); }
  }
});
