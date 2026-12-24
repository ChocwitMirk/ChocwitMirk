// Training yards and the trainers' trial on the server: training time from kills, training at a station, the trial.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { inventoryOf, change } from '../src/inventory.mjs';
import { TRAIN_CAP, TRAIN_PER_KILL, TRAIN_BONUS, TRAIN_RATE, TRAIN_KINDS, yards, trainState } from '../src/training.mjs';
import { place } from '../src/players.mjs';
import { npcsIn } from '../src/npcs.mjs';
import { asClass } from './as-class.mjs';

test('the game has the same training numbers', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  assert.ok(page.includes(`const TRAIN_CAP = ${TRAIN_CAP}, TRAIN_PER_KILL = ${TRAIN_PER_KILL}, TRAIN_BONUS = ${TRAIN_BONUS}, TRAIN_RATE = ${TRAIN_RATE};`));
  for (const [k, K] of Object.entries(TRAIN_KINDS)) assert.ok(page.includes(`  ${k}: { name: '${K.name}', lx: ${K.lx}, lz: ${K.lz}, stand: ${K.stand}, every: ${Number.isInteger(K.every) ? K.every.toFixed(1) : K.every} },`), k);
  assert.ok(page.includes('function yardPoint(Y, lx, lz) { const c = Math.cos(Y.yaw), s = Math.sin(Y.yaw); return { x: Y.x + lx * c + lz * s, z: Y.z - lx * s + lz * c }; }'));
  assert.ok(page.includes('const tp = yardPoint(Y, 0, -2.4), ts = findStandSpot(world, tp.x, tp.z, { area: key, maxR: 3 });'));
});

test('training time, a station, and the trial', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-train-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 300) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'trainee', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'trainee', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Brokkson', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], inv = inventoryOf(ctx, session), T = () => trainState(inv);
  const sys = (re) => p.of('sys').some((m) => re.test(m.text));
  const ask = (name, topic) => ctx.npcInfo(session, name, topic);

  // every town's trainer stands behind its yard
  const Y = yards(ctx);
  assert.equal(Y.length, ctx.game['app/data/npcs.js'].TRAINERS.length);
  for (const y of Y) assert.ok(npcsIn(ctx, y.area).has(y.name), y.name);

  // no time, no training; a kill earns a minute
  const yard = Y[0], dummy = yard.st.find((s) => s.kind === 'melee');
  const stand = () => place(ctx, session, { area: yard.area, x: dummy.sx, y: dummy.y, z: dummy.sz });
  stand();
  p.send({ t: 'train', station: 'melee', on: true });
  await until('no time', () => sys(/no training time/));
  ctx.emit('creature:death', { nid: 5, def: { name: 'Rat', experience: 5 } }, session);
  assert.equal(T().bank, TRAIN_PER_KILL);

  // the trial: take it, then train; every swing counts for this yard
  assert.ok(ask(yard.name, 'train-quest').ask);
  ask(yard.name, 'train-quest-yes');
  assert.equal(T().q, 'active');
  stand();
  const tries0 = JSON.stringify(inv.L.tries);
  p.send({ t: 'train', station: 'melee', on: true });
  await until('training', () => sys(/^Training /));
  await until('a swing counted', () => (T().yards[yard.name]?.melee || 0) >= 1, 250);
  assert.notEqual(JSON.stringify(inv.L.tries), tries0, 'skill tries');
  assert.ok(T().bank < TRAIN_PER_KILL, 'the clock runs');
  // you can't walk through a station, and training rests your stamina
  assert.ok(ctx.world.blocked(yard.area, dummy.x, dummy.y + 0.05, dummy.z), 'the dummy is solid');
  const st0 = (session.character.data.inv.stamina ||= { m: 30 * 60 }); st0.m = 30 * 60;
  await until('rested', () => session.character.data.inv.stamina.m > 30 * 60, 150);
  // stepping away stops it
  place(ctx, session, { area: yard.area, x: dummy.sx + 3, y: dummy.y, z: dummy.sz });
  await until('stopped', () => !session.training);
  // a round everywhere, then the reward
  assert.match(ask(yard.name, 'train-quest').text, /yards done/);
  change(ctx, [session], () => { for (const y of Y) T().yards[y.name] = Object.fromEntries(Object.keys(TRAIN_KINDS).map((k) => [k, 5])); inv.changed(); });
  assert.match(ask(yard.name, 'train-quest').text, /Two full hours/);
  assert.equal(T().q, 'done');
  assert.equal(T().bonus, TRAIN_BONUS);
  assert.match(ask(yard.name, 'train-time').text ?? ask(yard.name, 'train-time'), /2 hours/);
  // S43: starting again and again is no faster, and the time is still paid for
  stand();
  let swings = 0; const { addSkillTry } = inv; inv.addSkillTry = function (...a) { swings++; return addSkillTry.apply(this, a); };
  const again = async (every, ms) => { for (const end = Date.now() + ms; Date.now() < end;) { p.send({ t: 'train', station: 'melee', on: true }); await new Promise((r) => setTimeout(r, every)); } };
  await again(600, 4000);
  assert.ok(swings >= 1 && swings <= 4, `${swings} swings in 4 seconds, one takes ${TRAIN_KINDS.melee.every}`);
  const left = T().bonus;
  await again(100, 2500);
  assert.ok(left - T().bonus >= 1, 'pressing the button fast still uses up training time');
  ws.close();
});
