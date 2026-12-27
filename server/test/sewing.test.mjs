// The first clothes online: nothing on at the start, then sewn on the Home Island from fiber, as in single player.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { loadGameModules } from '../shared/game-modules.mjs';
import { check, checkServer } from '../shared/protocol.mjs';
import { openDb } from '../src/db/index.mjs';
import { openInventory } from '../src/characters.mjs';
import * as bags from '../src/inventory.mjs';
import { messages, MAT } from '../src/decor.mjs';

const game = loadGameModules().modules;

function sewer(t, sewn) {
  const bus = new EventEmitter(), db = openDb(':memory:'); t.after(() => db.close());
  const ctx = { db, game, players: new Map(), config: { world: {} }, log: { info() {}, warn(m) { assert.fail(m); }, error(m, e) { assert.fail(e || m); } }, on: (e, f) => bus.on(e, f), emit: (e, ...a) => bus.emit(e, ...a) };
  const account = db.accounts.create({ name: 'Dee', passHash: 'x' }), data = { inv: { ...(sewn && { sewn }) } };
  openInventory(ctx, data.inv, 'none');
  const { id } = db.characters.create({ accountId: account.id, name: 'Dee', vocation: 'none', level: 1, xp: 0, area: 'island', x: 0, y: 0, z: 0, yaw: 0, hp: 100, mana: 10, look: {}, data });
  const s = { account, character: db.characters.byId(id), area: 'island', pos: { x: 0, y: 0, z: 0, yaw: 0 }, sees: new Set(), got: [], send(m) { const r = checkServer(m); assert.ok(r.ok, r.error); s.got.push(m); } };
  ctx.players.set(id, s);
  const inv = bags.inventoryOf(ctx, s);
  return { s, inv, saved: () => db.characters.byId(id).data.inv, fiber: () => (inv.L.bag.includes(MAT.fiber) ? inv.count(MAT.fiber) : 0),
    give: (n) => bags.change(ctx, [s], () => assert.ok(inv.give(MAT.fiber, n))),
    sew: (part) => { const r = check({ t: 'sew', part }); assert.ok(r.ok, r.error); s.got.length = 0; messages.sew(s, r.msg, ctx); return s.got.find((m) => m.t === 'sys').text; } };
}

test('sewing takes the fiber once, is saved, and only works on the Home Island', (t) => {
  const p = sewer(t, {});
  assert.match(p.sew('shirt'), /^You need 10 fiber \(you have 0\)/);
  p.give(21);
  p.s.area = 'rookgaard'; assert.match(p.sew('shirt'), /Home Island/); assert.equal(p.fiber(), 21);
  p.s.area = 'island'; assert.equal(p.sew('shirt'), 'You sewed a shirt!');
  assert.deepEqual([p.fiber(), p.saved().sewn], [11, { shirt: true }]);
  assert.match(p.sew('shirt'), /already have a shirt/); assert.equal(p.fiber(), 11);
  p.sew('pants'); assert.match(p.sew('shoes'), /^You need 6 fiber \(you have 1\)/);
  assert.deepEqual([p.fiber(), p.saved().sewn], [1, { shirt: true, pants: true }]);
  assert.equal(check({ t: 'sew', part: '__proto__' }).ok, false);
});

test('a character from before has all three and pays for none', (t) => {
  const p = sewer(t); p.give(20);
  assert.match(p.sew('pants'), /already have trousers/); assert.equal(p.fiber(), 20);
});
