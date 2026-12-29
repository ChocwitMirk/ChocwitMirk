// L178: the line breaks in the middle of a raid or a trade.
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
import { reward } from '../src/combat.mjs';
import { place } from '../src/players.mjs';
import { asClass } from './as-class.mjs';
import { ISLE, plot, settle } from './settled.mjs';

async function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-line-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island', ISLE, 'rookgaard'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } }), { ctx } = server;
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => (await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } })).json();
  const until = async (what, fn) => { for (let i = 0; i < 1500; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  const join = async (name, again) => {
    if (!again) await post('/api/register', { account: name.toLowerCase(), password: 'a long password' });
    const { token } = await post('/api/login', { account: name.toLowerCase(), password: 'a long password' });
    const id = again || asClass(ctx, await post('/api/characters', { name, look: {} }, token), 'knight').character.id;
    const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { ws, id, got: [], of: (k) => p.got.filter((m) => m.t === k), said: (re) => p.of('sys').some((m) => re.test(m.text)) };
    ws.on('message', (d) => p.got.push(JSON.parse(d)));
    ws.on('open', () => ws.send(JSON.stringify({ t: 'enter', token, characterId: id, protocol: 1, gameVersion: '0.7.374' })));
    await until('welcome', () => p.of('welcome')[0]);
    p.s = ctx.players.get(id);
    if (!again) { settle(ctx, p.s); place(ctx, p.s, { area: ISLE, ...plot(ctx), yaw: 0 }); }
    p.s.motion.first = false;
    return p;
  };
  const gone = (p) => until('gone', () => !ctx.players.has(p.id));
  return { ctx, until, join, gone };
}

test('a raid on its way, and the owner\'s line breaks: friends read why it is off, and so does the owner when back', async (t) => {
  const { ctx, until, join, gone } = await setup(t), anna = await join('Anna'), cleo = await join('Cleo');
  const say = (p, m) => p.ws.send(JSON.stringify(m));
  say(anna, { t: 'party', op: 'invite', id: cleo.id }); await until('invited', () => cleo.of('pinv').length);
  say(cleo, { t: 'party', op: 'accept' }); await until('party', () => ctx.party.same(anna.id, cleo.id));
  assert.equal(ctx.raids.start(anna.s, 'goblin'), null);
  await until('Cleo is warned', () => cleo.of('raid').some((m) => m.warn));
  anna.ws.terminate(); await gone(anna);
  await until('Cleo reads it', () => cleo.said(/^Anna lost the connection, so the raid on Anna's farm is off\.$/));
  const again = await join('Anna', anna.id), told = () => again.of('sys').filter((m) => /^Your connection broke, so the raid on your farm was called off\.$/.test(m.text)).length;
  await until('Anna reads it', told);
  await new Promise((r) => setTimeout(r, 1300));
  assert.equal(told(), 1, 'once');
  assert.ok(!ctx.raids.of(again.s).pending && !ctx.raids.of(again.s).live);
  again.ws.terminate(); await gone(again);
  const third = await join('Anna', anna.id);
  await new Promise((r) => setTimeout(r, 1300));
  assert.ok(!third.said(/called off/), 'not again the next time');
});

test('the line breaks in a raid: what lay on a killed raider is back in the chest, what a living one carries is gone, nothing is doubled', async (t) => {
  const { ctx, until, join, gone } = await setup(t), a = await join('Edgar'), C = ctx.creatures.get(ISLE);
  change(ctx, [a.s], () => { const inv = inventoryOf(ctx, a.s); inv.data.chest = [2400, 2376]; inv.changed(); });
  ctx.raids.start(a.s, 'goblin'); ctx.raids.of(a.s).pending.at = 0;
  const live = await until('goblins', () => { const L = ctx.raids.of(a.s).live; return L?.list.length > 1 && !L.placing && L; }), at = ctx.raids.chest(a.s), [one, two] = live.list;
  for (const r of live.list.slice(2)) C.remove(r);
  Object.assign(one, { x: at.x + 0.6, y: at.y, z: at.z });
  await until('one took something', () => one.carrying);
  const got = one.carrying.id;
  C.sim.hit(one, 1e6, one.x + 1, one.z, { by: a.s, blockArmor: false }); reward(ctx, a.s, one, {});
  assert.ok(one.loot.some((l) => l.id === got && l.taken), 'it is on the body');
  Object.assign(two, { x: at.x + 0.6, y: at.y, z: at.z });
  await until('the other too', () => two.carrying);
  assert.notEqual(two.carrying.id, got);
  assert.deepEqual(inventoryOf(ctx, a.s).data.chest, []);
  a.ws.terminate(); await gone(a);
  const b = await join('Edgar', a.id), { report } = await until('the report', () => b.of('raid').find((m) => m.report));
  assert.deepEqual(inventoryOf(ctx, b.s).data.chest, [got]);
  assert.deepEqual([report.outcome, report.cut, report.saved, report.stolen.map((g) => g.id)], ['left', true, [{ id: got, n: 1, chest: true }], [two.carrying.id]]);
  assert.ok(one.gone && two.gone);
});

test('a page that gave up a silent line didn\'t log out', async (t) => {
  const { until, join, gone } = await setup(t), a = await join('Anna'), b = await join('Bert');
  a.ws.close(4001); await gone(a);
  await until('Bert reads it', () => b.said(/^Anna lost the connection\.$/));
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  assert.match(page, /NO_ANSWER = 4001;/); assert.match(page, /ws\.close\(NO_ANSWER\)/);
});

test('the page forgets a raid it was warned of when the line breaks, and blows no horn without a line', () => {
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  const cut = (from, to) => { const i = page.indexOf(from); assert.ok(i > 0, from); return page.slice(i, page.indexOf(to, i) + to.length); };
  const update = cut('  raids.update = () => {\n    if (!raidWarns.size)', '\n  };\n'), forget = cut('    if (raidWarns.size) { raidWarns.clear();', '}');
  let horns = 0, shown;
  const net = { welcomed: false }, raids = { noHome: () => false, ctx: { sfx: () => { horns++; } } }, raidWarns = new Map([['', { at: Date.now() - 50 }], ['Bob', { at: Date.now() + 9000 }]]);
  const run = new Function('raids', 'raidWarns', 'raidBanner', 'net', 'areaKey', 'RAID_CONFIG', `${update} return { update: raids.update, forget: () => { ${forget} } };`)(raids, raidWarns, (p) => { shown = p || null; }, net, ISLE, { home: ISLE });
  run.update();
  assert.deepEqual([horns, raidWarns.size, shown === raidWarns.get('Bob')], [0, 2, true]);
  net.welcomed = true; run.update();
  assert.deepEqual([horns, raidWarns.size], [1, 1]);
  run.forget(); assert.deepEqual([raidWarns.size, shown], [0, null]);
});
