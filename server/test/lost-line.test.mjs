// L76: the connection drops in the middle of a change. Nothing is lost, doubled or stuck: tools/lost-line.mjs does every kind of
// change and cuts the line around the answer (a few times here; by hand 50 times each), and the page takes up what it missed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { parseConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { LIMITS } from '../src/ws.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { buffOf } from '../src/spells.mjs';
import { loadGameModules } from '../shared/game-modules.mjs';
import { loseTheLine } from '../tools/lost-line.mjs';

test('a line lost around the answer to any kind of change, or a save that fails, loses, doubles and jams nothing', async () => {
  const { table, wrong } = await loseTheLine({ times: 2 });
  assert.deepEqual(wrong, []);
  assert.ok(Object.keys(table).length >= 37, 'every kind of change was played');
});

/** a server with one player in it, who can come back */
async function alone(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-lost-')), { config } = parseConfig('[server]\nport = 0'), limits = { ...LIMITS };
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island'], limits, log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } }), { ctx } = server;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const a = ctx.db.accounts.create({ name: 'dropped', passHash: '-', email: null }), token = crypto.randomBytes(32).toString('base64url');
  ctx.db.sessions.create({ token, accountId: a.id, expiresAt: Date.now() + 1e7, ip: '' });
  const { id } = ctx.db.characters.create({ accountId: a.id, name: 'Dropped', vocation: 'sorcerer', level: 8, xp: 4200, area: 'island', ...ctx.world.spawnPoint('island'), yaw: 0, hp: 100, mana: 100, look: {}, data: { inv: {} } });
  const until = async (what, fn) => { for (let i = 0; i < 400; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 10)); } throw new Error('never happened: ' + what); };
  const enter = async () => {
    const got = [], ws = new WebSocket(`ws://localhost:${server.port}/ws`);
    ws.on('message', (d) => got.push(JSON.parse(d))); ws.on('error', () => {});
    ws.on('open', () => ws.send(JSON.stringify({ t: 'enter', token, characterId: id, protocol: 1, gameVersion: 'test' })));
    await until('welcome', () => got.some((m) => m.t === 'welcome'));
    return { ws, got, session: ctx.players.get(id) };
  };
  return { ctx, id, limits, enter, until, gone: () => until('the server lets go', () => !ctx.players.has(id)) };
}

test('haste, the Stealth rune and a disguise go on after a dropped connection, for what is left of them', async (t) => {
  const { ctx, enter, gone } = await alone(t), one = await enter(), now = ctx.tick.now / 1000;
  one.session.buffs = { speed: { until: now + 20, mul: 1.3, name: 'Haste' }, light: { until: now - 1, mul: 1, name: 'Light' } };
  one.session.stealth = Date.now() + 9000;
  one.session.disguise = { d: { k: 'l', n: 'Rat' }, until: Date.now() + 9000, told: 0 };
  one.ws.terminate(); await gone();
  const two = await enter(), said = two.got.filter((m) => m.t === 'buff');
  assert.equal(buffOf(ctx, two.session, 'speed').mul, 1.3);
  assert.equal(two.session.stealth, one.session.stealth);
  assert.equal(two.session.disguise.d.n, 'Rat');
  assert.deepEqual(said.map((m) => m.kind), ['speed'], 'the page is told, and not of what is over');
  assert.ok(said[0].secs > 15 && said[0].secs <= 20, `it wasn't made longer: ${said[0].secs}`);
  // another class: its spells end, and what somebody else did to them doesn't
  two.session.buffs.paralyze = { from: now, until: now + 5, mul: 0.5 }; two.session.buffs.manaShield = { until: now + 20 };
  ctx.emit('player:class', two.session); assert.deepEqual(Object.keys(two.session.buffs), ['paralyze']);
  // not for somebody who died meanwhile
  two.session.dead = true; two.ws.terminate(); await gone();
  assert.equal((await enter()).session.buffs, undefined);
});

test('a player too far behind to be sent more keeps what they were just given', async (t) => {
  const { ctx, id, limits, enter, gone } = await alone(t), { session } = await enter(), inv = inventoryOf(ctx, session), was = inv.L.exp || 0;
  const { bufferedBytes } = limits;
  change(ctx, [session], () => { inv.addExp(50); limits.bufferedBytes = -1; session.send({ t: 'pong', n: 1 }); });   // the line is cut in the middle of the change
  limits.bufferedBytes = bufferedBytes;
  await gone();
  assert.equal(ctx.db.characters.byId(id).data.inv.legends.sorcerer.exp, was + 50);
});

test('the page, connected again: another class it was never told of, and whoever you were talking to', () => {
  const { ServerItems } = loadGameModules().modules['app/net/server-items.js'], sent = [], classes = [];
  const npcs = { talking: { name: 'Fickle', focused: true }, shopping: true, words: ['shop'], trade: {}, sold: 5, fresh: false, playerSay(w) { sent.push([w, this.fresh]); this.fresh = false; } };
  const items = Object.assign(Object.create(ServerItems.prototype), { inv: { current: 'knight', data: {} }, npcs, _show() {}, otherClass: (m) => classes.push(m.vocation) });
  const c = { vocation: 'knight', data: { inv: { legends: { knight: {}, druid: {} } } } };
  items.enter(c, true);
  assert.deepEqual([sent, classes], [[['hi', true], ['shop', false]], []], 'it says hi again and opens the shop again; the class is the same');
  assert.deepEqual([npcs.words, npcs.trade, npcs.sold], [null, null, null]);
  npcs.talking = null; sent.length = 0;
  items.enter({ ...c, vocation: 'druid' }, true);
  assert.deepEqual([sent, classes], [[], ['druid']]);
  items.enter(c, false);
  assert.deepEqual(classes, ['druid'], 'the first time the page dresses you itself');
});
