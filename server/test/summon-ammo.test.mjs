// The Ranger's spells that make ammunition, with Tibia's own mana, amounts and levels, and Summon Food for Druids and Rangers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { asClass } from './as-class.mjs';

test('Summon Arrows and the others, and Summon Food', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-summon-'));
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
  await post('/api/register', { account: 'ranger', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'ranger', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Rangy', look: {} }, token), 'paladin');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.422' }));
  const alive = setInterval(() => ws.readyState === ws.OPEN && p.send({ t: 'ping' }), 5000);
  t.after(() => { clearInterval(alive); ws.close(); });
  await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character, inv = inventoryOf(ctx, session);
  const { expForLevel } = ctx.game['app/game/inventory.js'];
  const levelUp = (n) => change(ctx, [session], () => { inv.L.exp = expForLevel(n); inv.changed(); });
  const cast = (spell) => { session.magic = { cd: {}, group: {} }; p.got.length = 0; p.send({ t: 'cast', spell }); };
  const warned = (re) => until(String(re), () => p.of('sys').find((m) => m.kind === 'warn' && re.test(m.text)));

  for (const [spell, id, n, mana, level] of [['summonArrows', 2544, 10, 100, 13], ['summonVenomArrows', 2545, 7, 130, 16], ['summonBolts', 2543, 5, 140, 17],
    ['summonHawkeyeArrows', 7364, 5, 160, 24], ['summonBlastArrows', 2546, 8, 290, 25], ['summonBodkinBolts', 7363, 5, 180, 33], ['summonHeavyBolts', 2547, 10, 700, 50]]) {
    levelUp(level - 1); c.mana = 5000;
    cast(spell); await warned(new RegExp(`needs level ${level}`));
    levelUp(level); c.mana = mana - 50;
    cast(spell); await warned(/not have enough mana/);
    c.mana = 5000;
    const had = inv.coins(id);
    cast(spell); await until(spell, () => inv.coins(id) === had + n);
    assert.ok(c.mana <= 5000 - mana + 20, `${spell} takes its mana`);
    p.got.length = 0; p.send({ t: 'cast', spell }); await warned(/exhausted/);
    assert.equal(inv.coins(id), had + n, 'not twice at once');
  }

  // food: one or two things to eat, and the server says which
  const { SPELLS: S, conjured, CLASS_KIT: KIT, spellBlock: blocked } = ctx.game['app/data/spells.js'], F = S.summonFood, { itemById } = ctx.game['app/game/inventory.js'];
  const eats = () => F.foods.reduce((n, id) => n + (inv.L.bag.includes(id) ? inv.L.bag.reduce((k, x) => k + (x === id ? (itemById(id).stack ? inv.count(id) : 1) : 0), 0) : 0), 0);
  assert.deepEqual([F.lvl, F.mana, F.vocs], [14, 120, ['druid', 'paladin']]);
  for (const id of F.foods) assert.ok(itemById(id).eat > 0, `${id} can be eaten`);
  const ate = eats(); c.mana = 5000; cast('summonFood');
  const said = await until('food', () => p.of('sys').find((m) => /^You summoned /.test(m.text)));
  assert.doesNotMatch(said.text, /(\b[a-z ]+) and \1\.$/);
  assert.equal(eats() - ate, said.text.replace('You summoned ', '').split(' and ').reduce((n, s) => n + (parseInt(s, 10) || 1), 0)); assert.ok(c.mana <= 5000 - 120 + 20);
  const sizes = new Set(), kinds = new Set(); for (let i = 0; i < 400; i++) { const got = conjured(F); sizes.add(got.length); for (const [id, n] of got) { kinds.add(id); assert.equal(n, 1); } }
  assert.deepEqual([[...sizes].sort(), kinds.size], [[1, 2], F.foods.length]);
  for (const cls of Object.keys(KIT)) assert.equal(blocked('summonFood', { ...KIT[cls], vocation: cls, level: 50 }, { mana: 9999, now: 10, cd: {}, group: {}, hasWeapon: true }), ['druid', 'paladin'].includes(cls) ? '' : 'Needs another vocation', cls);

  // a full backpack: nothing is made and no mana is spent; a pile with room still takes them
  change(ctx, [session], () => { inv.give(2544, 95 - inv.coins(2544) % 100); while (inv.L.bag.length < inv.bagSize()) inv.L.bag.push(2456); inv.changed(); });
  const had = inv.coins(2544), chest = JSON.stringify(inv.data.chest);
  c.mana = 5000;
  cast('summonArrows'); await warned(/backpack is full/);
  assert.equal(inv.coins(2544), had); assert.equal(JSON.stringify(inv.data.chest), chest); assert.ok(c.mana >= 5000);
  cast('summonFood'); await warned(/backpack is full/); assert.ok(c.mana >= 5000);
  const bolts = inv.coins(2543);
  cast('summonBolts'); await until('bolts join their pile', () => inv.coins(2543) === bolts + 5);

  // only Rangers
  const { spellBlock, CLASS_KIT, SPELLS } = ctx.game['app/data/spells.js'];
  for (const cls of Object.keys(CLASS_KIT)) for (const s of Object.keys(SPELLS).filter((k) => /^summon(?!Food)/.test(k))) {
    const why = spellBlock(s, { ...CLASS_KIT[cls], vocation: cls, level: 50 }, { mana: 9999, now: 10, cd: {}, group: {}, hasWeapon: true });
    assert.equal(why, cls === 'paladin' ? '' : 'Needs another vocation', `${cls} ${SPELLS[s].name}`);
  }
});
