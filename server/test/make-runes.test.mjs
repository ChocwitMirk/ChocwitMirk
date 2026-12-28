// L156: a mage turns a blank rune into another one, for mana. The table of runes is CM's to decide, so this test brings its own.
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

test('making runes from blank ones', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-make-runes-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas: ['island'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const until = async (what, fn, n = 300) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  await post('/api/register', { account: 'maker', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'maker', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Runa', look: {} }, token), 'sorcerer');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.518' }));
  const alive = setInterval(() => ws.readyState === ws.OPEN && p.send({ t: 'ping' }), 5000);
  t.after(() => { clearInterval(alive); ws.close(); });
  await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0], c = session.character, inv = inventoryOf(ctx, session);
  const { expForLevel } = ctx.game['app/game/inventory.js'], R = ctx.game['app/data/runes.js'], sd = R.RUNES.find((r) => r.id === 'sd'), was = { ...R.RUNE_MAKE };
  for (const k of Object.keys(R.RUNE_MAKE)) delete R.RUNE_MAKE[k];
  t.after(() => { for (const k of Object.keys(R.RUNE_MAKE)) delete R.RUNE_MAKE[k]; Object.assign(R.RUNE_MAKE, was); });
  Object.assign(R.RUNE_MAKE, { sd: { mana: 490, vocs: ['sorcerer'] }, uh: { mana: 200, vocs: ['druid'] }, chameleon: { mana: 600, vocs: ['sorcerer', 'druid'] } });
  const set = (level, magic, blanks) => change(ctx, [session], () => {
    inv.L.exp = expForLevel(level); inv.L.mlvl = magic; inv.L.manaSpent = 0;
    while (inv.bagIndex(R.BLANK_RUNE) >= 0) inv.takeOne(inv.bagIndex(R.BLANK_RUNE));
    if (blanks) inv.give(R.BLANK_RUNE, blanks); inv.changed();
  });
  const make = (rune) => { p.got.length = 0; p.send({ t: 'makerune', rune }); };
  const says = (kind, re) => until(String(re), () => p.of('sys').find((m) => m.kind === kind && re.test(m.text)));
  const rested = () => { session.magic = { cd: {}, group: {} }; }, blanks = () => inv.count(R.BLANK_RUNE), have = (r) => (inv.bagIndex(r.item) < 0 ? 0 : inv.count(r.item));

  // what is refused costs nothing
  set(60, 25, 3); c.mana = 1000; rested();
  const refused = async (rune, re) => { const m = c.mana, b = blanks(); make(rune); await says('warn', re); assert.ok(c.mana >= m); assert.equal(blanks(), b); assert.equal(have(sd), 0); };
  await refused('uh', /class can't make/); await refused('gfb', /class can't make/); await refused('blank', /no such rune/); await refused('constructor', /no such rune/);
  set(sd.lvl - 1, 25, 3); await refused('sd', new RegExp(`needs level ${sd.lvl}`));
  set(60, sd.maglv - 1, 3); await refused('sd', new RegExp(`needs magic level ${sd.maglv}`));
  set(60, 25, 3); c.mana = 400; await refused('sd', /not have enough mana/);

  // one blank rune becomes a rune with all its charges, and the mana trains the magic level
  c.mana = 1000; const spent = inv.L.manaSpent;
  make('sd'); await says('note', /You made a Sudden Death rune with 3 charges\./);
  assert.equal(have(sd), sd.charges); assert.equal(blanks(), 2); assert.ok(c.mana <= 520 && c.mana >= 510, String(c.mana)); assert.equal(inv.L.manaSpent, spent + 490);
  const { mine } = p.of('invset')[0].slots; assert.ok(mine.bag.includes(sd.item), 'the page hears of it');
  make('sd'); await says('warn', /exhausted/); assert.equal(have(sd), sd.charges);
  rested(); c.mana = 1000; make('sd'); await says('note', /You made/); assert.equal(have(sd), sd.charges * 2);

  // the last blank rune leaves its place, so a full backpack has room for the new one
  const ch = R.RUNES.find((r) => r.id === 'chameleon');
  set(60, 25, 1); change(ctx, [session], () => { while (inv.L.bag.length < inv.bagSize()) inv.L.bag.push(2456); inv.changed(); });
  rested(); c.mana = 1000; make('chameleon'); await says('note', /You made a Chameleon rune\./); assert.equal(have(ch), 1); assert.equal(blanks(), 0);
  rested(); c.mana = 1000; make('chameleon'); await says('warn', /need a blank rune/);
  // with more of them and no room, the rune goes to the chest
  change(ctx, [session], () => { inv.L.bag.length = 0; inv.L.stack = {}; inv.give(R.BLANK_RUNE, 2); while (inv.L.bag.length < inv.bagSize()) inv.L.bag.push(2456); inv.changed(); });
  rested(); c.mana = 1000; make('sd'); await says('note', /went to your chest/); assert.equal(blanks(), 1); assert.ok(inv.data.chest.includes(sd.item));

  // whom the runes are for
  const kit = { level: 99, magic: 99 };
  assert.deepEqual(['sorcerer', 'necromancer', 'druid', 'knight', 'paladin', 'none'].map((v) => R.runesToMake(kit, v).map((r) => r.id).join()), ['sd,chameleon', 'sd,chameleon', 'uh,chameleon', '', '', '']);
});
