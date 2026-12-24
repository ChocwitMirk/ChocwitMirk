// A server runs for days (L18): whoever has left, and whatever has died, must be let go. Players come in, fight every way there is,
// have pets, poison, spears stuck in things, fields and walls round them, and leave; then the memory is cleared and nothing may be left.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import v8 from 'node:v8';
import vm from 'node:vm';
import { parseConfig } from '../src/config.mjs';
import { loadPieces, startServer } from '../src/main.mjs';
import { change, becomeClass, inventoryOf } from '../src/inventory.mjs';
import { addFields, addWall } from '../src/fields.mjs';
import { nearby, place } from '../src/players.mjs';

const VISITS = 12, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const GEAR = { knight: 2400, paladin: 2389, sorcerer: 2190, druid: 2182 };   // the Ranger throws spears

test('leaks: players who left and creatures that died are let go', async (t) => {
  v8.setFlagsFromString('--expose-gc');
  const gc = vm.runInNewContext('gc'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-leaks-')), { config } = parseConfig('[server]\nport = 0'), errors = [];
  config.database.file = path.join(dir, 'world.db');
  const pieces = await loadPieces(), handle = (t, s, m = {}) => [...pieces.values()].find((p) => p.messages?.[t]).messages[t](s, { t, ...m }, ctx);
  const server = await startServer({ config, areas: ['island'], pieces, log: { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e?.stack ?? ''}`) } }), { ctx } = server;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const logins = await Promise.all([0, 1].map(async (i) => {
    const a = ctx.db.accounts.create({ name: `visitor_${i}`, passHash: '-', email: null }), token = crypto.randomBytes(32).toString('base64url');
    ctx.db.sessions.create({ token, accountId: a.id, expiresAt: Date.now() + 3600_000, ip: '' });
    const r = await fetch(`http://localhost:${server.port}/api/characters`, { method: 'POST', body: JSON.stringify({ name: `Visitor ${'ab'[i]}`, look: {} }), headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } });
    return { token, characterId: (await r.json()).character.id };
  }));
  const { expForLevel } = ctx.game['app/game/inventory.js'], C = ctx.creatures.get('island'), spells = Object.keys(ctx.game['app/data/spells.js'].SPELLS);

  const left = [], dead = [];
  async function visit(n) {
    const both = await Promise.all(logins.map(async (who, i) => {
      const s = { id: 1000 + n * 2 + i, ip: '', account: null, character: null, area: null, pos: null, send() {}, close() { ctx.emit('session:close', s); } };
      await handle('enter', s, { ...who, protocol: ctx.protocolVersion });
      const cls = Object.keys(GEAR)[(n + i) % 4], inv = inventoryOf(ctx, s);
      change(ctx, [s], () => { becomeClass(ctx, s, cls); inv.L.exp = expForLevel(60); inv.L.mlvl = 40; inv.L.equip.weapon = GEAR[cls]; inv.give(2389, 5); inv.changed(); });
      place(ctx, s, { x: 61 + i * 2, y: 0, z: -180 }); s.pos.y = ctx.world.heightAt('island', s.pos.x, s.pos.z); s.motion.first = false;
      left.push(new WeakRef(s));
      return s;
    }));
    const [s, friend] = both, P = s.pos, prey = [0, 1, 2].map((k) => C.add(k ? 'Rat' : 'Wolf', P.x + 1 + k * 0.4, P.z, 0, P.y));
    for (const r of prey) dead.push(new WeakRef(r));
    await sleep(120);
    assert.equal(nearby(ctx, s, 5).length, 1);
    for (const f of both) {
      f.character.hp = f.character.mana = 5000;
      const target = { nid: prey[0].nid }, kind = { knight: 'melee', paladin: 'ranged' }[f.character.vocation] ?? 'wand';
      handle('attack', f, { target, kind, ...(kind === 'ranged' ? { move: 'spearThrow', power: 1 } : kind === 'wand' ? { move: 'wandBolt' } : {}) });
      handle('cast', f, { spell: spells[n % spells.length], target }); handle('block', f, { on: true });
    }
    handle('attack', s, { target: { player: friend.character.id }, kind: 'melee' });
    C.sim.hit(prey[1], 1, P.x, P.z, { by: s }); ctx.poison.creature(C, prey[1], 20, s); ctx.poison.give(friend, 20);
    addFields(ctx, 'island', [{ x: P.x + 1, z: P.z }], 'fire', P.y, s); addWall(ctx, 'island', { duration: 1, look: 'plant' }, P.x + 4, P.y, P.z);
    await sleep(150);
    for (const r of prey) if (!r.dead) C.sim.hit(r, 1e6, P.x, P.z, { by: s, blockArmor: false });
    await sleep(100);
    for (const f of both) f.close();
  }
  for (let n = 0; n < VISITS / 2; n++) await visit(n);
  // bodies lie for a while, and so do fields: not here. (A function of its own, or this test itself would hold the last of them)
  (() => {
    ctx.loot.crumble('island', 62, -180, 60);
    for (const r of C.all) if (r.dead) C.remove(r);
    for (const L of [ctx.fields, ctx.walls]) for (const l of L.values()) for (const f of l) f.until = 0;
  })();
  const held = (L) => L.filter((r) => r.deref()).length;
  for (let i = 0; i < 40 && held(left) + held(dead); i++) { await sleep(100); gc(); }
  assert.equal(ctx.players.size, 0);
  assert.equal(left.length, VISITS);
  assert.equal(held(left), 0, 'players who left are still remembered somewhere');
  assert.equal(held(dead), 0, 'creatures that died are still remembered somewhere');
  assert.deepEqual(errors, []);
});
