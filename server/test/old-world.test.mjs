// L67, L102: updating a server. Worlds that servers 0.0.143 and 0.0.186 made and saved (test/fixtures) must come through every later version whole,
// and a page that was open meanwhile must say that it has to reload.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { GAME_PAGE, listModules, loadGameModules } from '../shared/game-modules.mjs';
import { checkServer } from '../shared/protocol.mjs';
import { loadConfig } from '../src/config.mjs';
import { inventoryOf } from '../src/inventory.mjs';
import { startServer } from '../src/main.mjs';
import { place } from '../src/players.mjs';

// when each server stopped: the tests play a minute later, or plots and sleepers would be months old
const SAVED = { '0.0.143': 1798117015451, '0.0.186': 1798168521390 };
const PASSWORD = 'a long password';
const VERSION = /^const VERSION = '([^']+)'/m.exec(fs.readFileSync(GAME_PAGE, 'utf8').split('__M["app/version.js"]')[1])[1];

/** everything in a database that a player would miss, by table and row */
function contents(file) {
  const sql = new DatabaseSync(file), out = {};
  for (const [table, key] of [['accounts', 'id'], ['characters', 'id'], ['world_objects', 'id'], ['sleepers', 'character_id']]) {
    for (const row of sql.prepare(`SELECT * FROM ${table}`).all()) {
      out[`${table} ${row[key]}`] = Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === 'string' && v[0] === '{' ? JSON.parse(v) : v]));
    }
  }
  sql.close();
  return out;
}

async function oldWorld(t, version = '0.0.143', fine = []) {   // fine: warnings that belong to the test
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-old-')), file = path.join(dir, 'world.db'), problems = [], shift = Date.now() - SAVED[version] - 60000, now = Date.now;
  t.mock.method(Date, 'now', () => now() - shift);
  fs.copyFileSync(fileURLToPath(new URL(`fixtures/world-${version}.sqlite`, import.meta.url)), file);
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = file;
  const w = { file, start: async () => { w.server = await startServer({ config, areas: ['island', 'lootalulu'], log: { info() {}, warn: (m) => { if (!/^Slow tick/.test(m)) problems.push(m); }, error: (m, e) => problems.push(`${m} ${e?.stack ?? ''}`) } }); w.ctx = w.server.ctx; } };
  t.after(async () => { await w.server.stop(); fs.rmSync(dir, { recursive: true, force: true }); assert.deepEqual(problems.filter((m) => !fine.some((re) => re.test(m))), []); });
  const until = async (what, fn) => { for (let i = 0; i < 300; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  /** log in as the page does. origin: where the page came from ('here', another address, or none for a program) */
  w.enter = async (account, { origin, gameVersion = VERSION } = {}) => {
    const { token, characters: [c] } = await (await fetch(`http://localhost:${w.server.port}/api/login`, { method: 'POST', body: JSON.stringify({ account, password: PASSWORD }) })).json();
    const p = { got: [], of: (k) => p.got.filter((m) => m.t === k) };
    const ws = new WebSocket(`ws://localhost:${w.server.port}/ws`, { ...(origin && { origin: origin === 'here' ? `http://localhost:${w.server.port}` : origin }) });
    ws.on('message', (d) => { const m = JSON.parse(d), r = checkServer(m); if (!r.ok) problems.push(r.error); p.got.push(m); });
    ws.on('close', (code) => { p.closed = code; });
    ws.on('open', () => ws.send(JSON.stringify({ t: 'enter', token, characterId: c.id, protocol: 1, gameVersion })));
    await until(`${account} gets an answer`, () => p.of('welcome')[0] || p.of('refuse')[0]);
    p.me = w.ctx.players.get(c.id);
    p.sees = (k, n) => until(`${account} sees ${n} ${k}`, () => { const all = p.of(k).flatMap((m) => m.add); return all.length >= n && all; });
    p.send = (m) => ws.send(JSON.stringify(m));
    p.bye = async () => { ws.send(JSON.stringify({ t: 'bye' })); await until(`${account} leaves`, () => p.closed && !w.ctx.players.has(c.id)); };
    return p;
  };
  return w;
}

test('a world from server 0.0.143 is all there on this one', { timeout: 120000 }, async (t) => {
  const w = await oldWorld(t), before = contents(w.file);
  await w.start(); await w.server.stop();
  assert.deepEqual(contents(w.file), before, 'starting and stopping changes nothing');

  await w.start();
  const bodies = [...w.ctx.creatures.get('lootalulu').all].filter((r) => r.asleep).map((r) => [r.asleep.name, r.asleep.bed]).sort();
  assert.deepEqual(bodies, [['Cleo', false], ['Erik', true]], 'both still sleep outside, one of them in a sleeping bag');

  const anna = await w.enter('anna'), bag = inventoryOf(w.ctx, anna.me);
  assert.deepEqual([anna.me.area, anna.me.character.level, bag.data.chest.length], ['island', 15, 301]);
  const pieces = await anna.sees('pieces', 15), decor = await anna.sees('decor', 4);
  assert.deepEqual(pieces.map((r) => r[1]).sort(), ['bed', 'ceiling', 'ceiling', 'door', 'doorframe', 'fence', 'foundation', 'foundation', 'gate', 'sleepbag', 'wall', 'wall', 'wall', 'wall', 'window']);
  assert.ok([...pieces, ...decor].every((r) => r[9] || r[8]), 'and it is hers');
  assert.ok(pieces.find((r) => r[1] === 'door')[8], 'the door still stands open');
  assert.equal(w.ctx.buildings.bed('island', anna.me.character.id).kind, 'sleepbag', 'her last bed is home');
  const [wood] = await anna.sees('items', 1);
  assert.deepEqual(wood.slice(1, 3), [5901, 33], 'the wood she put down');

  const ben = await w.enter('ben');
  assert.deepEqual(inventoryOf(w.ctx, ben.me).L.pets.map((p) => [p.kind, p.name, p.cmd.move]), [['Rabbit', 'Squeaky', 'stay'], ['Sheep', undefined, 'follow']]);
  assert.deepEqual((await ben.sees('plots', 4)).map((r) => r[3]).sort(), [0, 2677, 2680, 2681]);
  const erik = await w.enter('erik'), cleo = await w.enter('cleo'), said = (p, re) => p.of('sys').some((m) => re.test(m.text));
  assert.ok(said(erik, /You wake up in your bed/) && said(cleo, /You wake up where you fell asleep. Nobody found you/));
  const dora = await w.enter('dora');
  assert.deepEqual([dora.me.character.level, dora.me.area], [1, 'island']);
  for (const p of [anna, ben, cleo, erik, dora]) await p.bye();
  await w.server.stop();
  // what they own is the same after they were here
  const after = contents(w.file), owned = (all) => [1, 2, 3, 4, 5].map((id) => { const { raids, stamina, ...inv } = all[`characters ${id}`].data.inv; return inv; });
  assert.deepEqual(owned(after), owned(before));
  await w.start();
});

test('a world from server 0.0.186 is all there: a shared house, things on show, every item in a chest', { timeout: 120000 }, async (t) => {
  const w = await oldWorld(t, '0.0.186'), before = contents(w.file);
  await w.start(); await w.server.stop();
  assert.deepEqual(contents(w.file), before, 'starting and stopping changes nothing');

  await w.start();
  const { itemById } = w.ctx.game['app/game/inventory.js'], ben = await w.enter('ben'), { L, data } = inventoryOf(w.ctx, ben.me);
  assert.deepEqual([ben.me.character.level, ben.me.character.vocation, L.pets.length, L.homeQuest.step, data.can], [14, 'druid', 2, 6, 17]);
  assert.equal(data.chest.length, 1032, 'one of each thing there was then');
  assert.deepEqual(data.chest.filter((id) => !itemById(id)), [], 'and each is still in the game');
  const pieces = await ben.sees('pieces', 24), decor = await ben.sees('decor', 24), rows = Object.values(before).filter((r) => r.kind === 'build' && r.area === 'island');
  assert.deepEqual([...pieces, ...decor].map((r) => r[0]).sort((a, b) => a - b), rows.map((r) => r.id).sort((a, b) => a - b));
  const shown = rows.filter((r) => r.data.d === 'stand');
  assert.deepEqual(shown.map((r) => r.data.it), [2400, 2471, 2520, 2493, 7424, 2376, 2182, 2195, 5461]);
  for (const r of shown) assert.ok(decor.find((d) => d[0] === r.id).includes(r.data.it), `${r.data.it} is on its stand`);
  const lying = (await ben.sees('items', 1)).map((r) => r[1]); assert.ok(lying.length);
  const others = []; for (const who of ['anna', 'cleo', 'erik', 'dora']) others.push(await w.enter(who));
  for (const p of [ben, ...others]) await p.bye();
  await w.server.stop();
  const after = contents(w.file), owned = (all) => [1, 2, 3, 4, 5].map((id) => { const { raids, stamina, ...inv } = all[`characters ${id}`].data.inv; return inv; });
  assert.deepEqual(owned(after), owned(before));
  const objects = (all) => Object.entries(all).filter(([k]) => k.startsWith('world_objects'));
  assert.deepEqual(objects(after), objects(before), 'and so is everything that stands, grows or lies outside');
  await w.start();
});

test('an update that was taken back: what only the later version knows stays until it returns (L166)', { timeout: 120000 }, async (t) => {
  const w = await oldWorld(t, '0.0.186', [/from a newer version/]), sql = new DatabaseSync(w.file), base = { tier: 'wood', a: 0, rep: 0 };
  const change = (name, fn) => { const r = sql.prepare('SELECT id, vocation, data FROM characters WHERE name = ?').get(name), d = JSON.parse(r.data); fn(d.inv, d.inv.legends[r.vocation]); sql.prepare('UPDATE characters SET data = ? WHERE id = ?').run(JSON.stringify(d), r.id); };
  // Ben has things in his backpack, on his head and in his chest that this version never heard of, Cleo stood on an island it doesn't have
  change('Ben', (inv, L) => { L.bag = [49001, 49005, ...L.bag.slice(0, 3)]; (L.stack ||= {})[49001] = 3; L.equip.head = 49002; inv.chest.push(49003); inv.newQuest = { s: 2 }; });
  change('Cleo', (inv) => { inv.leftTutorial = true; });
  sql.exec("UPDATE characters SET area = 'moon', x = 5, y = 5, z = 5 WHERE name = 'Cleo'"); sql.exec("DELETE FROM sleepers WHERE character_id = (SELECT id FROM characters WHERE name = 'Cleo')");
  // and beside his house stand a dome that holds up a wall, a piece of furniture, and a wall of a new material
  const ben0 = sql.prepare("SELECT id FROM characters WHERE name = 'Ben'").get().id, f = JSON.parse(sql.prepare("SELECT data FROM world_objects WHERE kind = 'build' AND area = 'island' AND json_extract(data, '$.kind') = 'foundation'").get().data), row = sql.prepare("INSERT INTO world_objects (area, kind, owner_id, data, updated_at) VALUES ('island', 'build', ?, ?, 0)");
  const ids = [{ kind: 'dome', x: f.x + 30, y: f.y, z: f.z }, { kind: 'wall', x: f.x + 30, y: f.y + 3, z: f.z }, { kind: 'decor', d: 'x_new', x: f.x, y: f.y, z: f.z }, { kind: 'wall', tier: 'crystal', x: f.x + 60, y: f.y, z: f.z }].map((p) => Number(row.run(ben0, JSON.stringify({ ...base, rep: f.rep, ...p })).lastInsertRowid));
  sql.close();
  const before = contents(w.file), had = before[`characters ${ben0}`].data.inv;
  await w.start();
  assert.deepEqual(ids.map((id) => w.ctx.buildings.pieces('island').some((p) => p.id === id)), [false, true, false, false], 'the wall still stands, and nobody sees the others');

  const ben = await w.enter('ben'), inv = inventoryOf(w.ctx, ben.me), chest = inv.data.chest.length, act = async (m) => { ben.got.length = 0; ben.send({ t: 'inv', ...m }); await new Promise((r) => setTimeout(r, 300)); };
  assert.equal(inv.slotCount(0), 3);
  const camp = w.ctx.world.get('island').world.plan.coop; place(w.ctx, ben.me, { area: 'island', ...w.ctx.world.standSpot('island', camp.x + 3.6, camp.z + 9) });   // by the chest
  await act({ op: 'drop', from: 'bag:0', item: 49001 });
  assert.match(ben.of('sys')[0].text, /newer version/);
  await act({ op: 'move', from: 'bag:0', item: 49001, to: 'chest:0' });
  assert.deepEqual([inv.L.bag[0], inv.data.chest.length, inv.data.chestStack[49001]], [49005, chest + 1, 3], 'all three went to the chest');
  await act({ op: 'move', from: `chest:${inv.data.chest.indexOf(49001)}`, item: 49001, to: 'bag:0' });
  assert.deepEqual([inv.L.bag.includes(49001), inv.L.stack[49001], inv.data.chest.length], [true, 3, chest]);
  const cleo = await w.enter('cleo');
  assert.equal(cleo.me.area, 'lootalulu', 'on the Mainland: no ship goes there from the Home Island for whoever sailed');
  for (const p of [ben, cleo]) await p.bye();
  await w.server.stop();

  const after = contents(w.file), has = after[`characters ${ben0}`].data.inv, voc = after[`characters ${ben0}`].vocation;
  assert.deepEqual([has.legends[voc].bag.toSorted(), has.legends[voc].stack[49001], has.legends[voc].equip.head, has.chest, has.newQuest], [had.legends[voc].bag.toSorted(), 3, 49002, had.chest, { s: 2 }]);
  for (const id of ids) assert.deepEqual(after[`world_objects ${id}`], before[`world_objects ${id}`]);
  await w.start();
});

test('a page that stayed open during an update is told to reload', { timeout: 60000 }, async (t) => {
  const w = await oldWorld(t);
  await w.start();
  const old = await w.enter('anna', { origin: 'here', gameVersion: '0.7.447' });
  assert.equal(old.of('refuse')[0].code, 'old_version');
  assert.match(old.of('refuse')[0].message, /Reload the page/);
  assert.ok(!old.me && !old.of('welcome').length);

  const said = (p) => p.of('sys').find((m) => /different|version/.test(m.text))?.text;
  const fresh = await w.enter('anna', { origin: 'here' });
  assert.ok(fresh.me && !said(fresh));
  await fresh.bye();
  // a page from another address may not get a newer one by reloading: it gets in, and hears about it
  const elsewhere = await w.enter('ben', { origin: 'https://example.com', gameVersion: '0.7.447' });
  assert.ok(elsewhere.me);
  assert.match(said(elsewhere), new RegExp(`game version ${VERSION.replaceAll('.', '\\.')} and your page has 0\\.7\\.447`));
  await elsewhere.bye();
  const program = await w.enter('ben', { gameVersion: 'months' });
  assert.ok(program.me && !said(program));
  await program.bye();
});

test('the button to reload waits for a server that is still down, so nobody ends on the browser\'s error page', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const code = listModules(GAME_PAGE).find((m) => m.name === 'app/net/server-net.js').code, { modules } = loadGameModules(); let loads = 0;
  const { ServerNet } = new Function('__M', 'window', 'document', 'location', code)(modules, undefined, {}, { origin: 'http://here:7171', reload: () => loads++ });
  const press = (http, up) => { const net = Object.create(ServerNet.prototype), p = { textContent: 'The server is shutting down.' }, b = {}; Object.assign(net, { addr: { http }, api: async () => { if (!up()) throw new Error('nothing there'); return {}; } }); return { p, b, done: net._reload(p, b) }; };
  const settle = async () => { for (let i = 0; i < 9; i++) await Promise.resolve(); };
  let up = false;
  const { p, b } = press('http://here:7171', () => up); await settle();
  assert.match(p.textContent, /isn't back yet. Your character is safe/); assert.ok(b.hidden && !loads);
  t.mock.timers.tick(3000); await settle(); assert.equal(loads, 0);
  up = true; t.mock.timers.tick(3000); await settle(); assert.equal(loads, 1);
  await press('http://here:7171', () => true).done; assert.equal(loads, 2, 'at once when it is there');
  await press('http://elsewhere:7171', () => false).done; assert.equal(loads, 3, 'a page from another address can always load');
});
