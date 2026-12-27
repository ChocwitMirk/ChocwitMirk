// S59: plants, loose stones and blueberry bushes are gathered by hand through the server (`pluck`), as the game's
// Gather prompt does, and grow back after a while.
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
import { asClass } from './as-class.mjs';

test('gathering by hand: plants, stones and blueberries, gone for everyone until they grow back', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-plants-'));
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
  await post('/api/register', { account: 'opener', password: 'a long password' });
  const { token } = await post('/api/login', { account: 'opener', password: 'a long password' });
  const made = asClass(server.ctx, await post('/api/characters', { name: 'Pandora', look: {} }, token), 'knight');
  const ws = new WebSocket(`ws://localhost:${server.port}/ws`), p = { got: [], send: (m) => ws.send(JSON.stringify(m)), of: (k) => p.got.filter((m) => m.t === k) };
  ws.on('message', (d) => p.got.push(JSON.parse(d)));
  ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
  const welcome = await until('welcome', () => p.of('welcome')[0]);
  const { ctx } = server, session = [...ctx.players.values()][0];
  const { place } = await import('../src/players.mjs'), inv = inventoryOf(ctx, session), sys = (re) => p.of('sys').some((m) => re.test(m.text));
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  const { REGROW, gatherableAt } = await import('../src/plants.mjs');
  assert.ok(page.includes(`const GATHER_REGROW = ${REGROW},`));
  assert.ok(page.includes("try { scatterStones(world, areaGroup, [...areaKey].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)); }"), 'the same seed for the stones');
  const G = ctx.world.get('island').world.gatherables;
  const fern = G.find((g) => g.id !== 'stone' && g.id !== 'smallstone'), stone = G.find((g) => g.id === 'stone');
  assert.ok(fern && stone, 'plants and stones on the island');
  place(ctx, session, { area: 'island', ...ctx.world.spawnPoint('island') });
  if (!gatherableAt(ctx, 'island', session.pos, 2.1)) { p.send({ t: 'pluck', yaw: 0 }); await until('nothing here', () => sys(/nothing here to gather|blueberries/)); }
  const pluckAt = async (g) => {
    place(ctx, session, { area: 'island', x: g.x + 0.3, y: g.y, z: g.z });
    assert.equal(gatherableAt(ctx, 'island', session.pos), g);
    session.pluckAt = 0; const k = p.of('sys').length;
    p.send({ t: 'pluck', yaw: 0 });
    await until('answered', () => p.of('sys').length > k);
  };
  const [id, n] = fern.give[0], had = inv.count ? inv.count(id) : 0;
  await pluckAt(fern);
  assert.ok(sys(/You gather the/), 'gathered');
  assert.ok(inv.L.bag.includes(id));
  await until('gone for everyone', () => p.of('plants').some((m) => m.down.some(([x, z]) => Math.abs(x - fern.x) < 0.01 && Math.abs(z - fern.z) < 0.01)));
  assert.ok(fern.back > Date.now());
  void had; void n;
  await pluckAt(stone);
  assert.ok(inv.L.bag.includes(stone.give[0][0]), 'a stone');
  const shroom = G.find((q) => q.id === 'mushroom');
  assert.ok(shroom, 'wild mushrooms grow here');
  for (const { a: [x, z, , way] } of ctx.world.get('island').world.home.meta.caveWays) assert.ok(!G.some((g) => (g.id === 'mushroom' || way === 430) && Math.hypot(g.x - x, g.z - z) < 2), `a mushroom, or anything at the sewer grate, gets in the way at ${x}, ${z}`);
  await pluckAt(shroom);
  assert.ok(inv.L.bag.includes(shroom.give[0][0]), 'a mushroom');
  // M11: the stone you face, not the fern or mushroom beside or behind you that is nearer (Tim found this on Lootalulu)
  {
    let pair = null;
    for (const st of G) {
      if (st.id !== 'stone' || st.back || pair) continue;
      const o = G.find((q) => q !== st && !q.back && q.id !== 'stone' && Math.abs(q.y - st.y) < 0.5 && Math.hypot(q.x - st.x, q.z - st.z) > 0.9 && Math.hypot(q.x - st.x, q.z - st.z) < 2);
      if (o) pair = [st, o];
    }
    assert.ok(pair, 'a stone with a plant or mushroom near it');
    const [st, o] = pair, D = Math.hypot(st.x - o.x, st.z - o.z), ux = (st.x - o.x) / D, uz = (st.z - o.z) / D;
    const at = { x: o.x + ux * 0.4, y: Math.max(st.y, o.y), z: o.z + uz * 0.4 }, yaw = Math.atan2(ux, uz);
    place(ctx, session, { area: 'island', ...at });
    assert.equal(gatherableAt(ctx, 'island', session.pos), o, 'the other one is nearer');
    assert.equal(gatherableAt(ctx, 'island', session.pos, undefined, yaw), st, 'but the stone is in front');
    session.pluckAt = 0; let k = p.of('sys').length;
    p.send({ t: 'pluck', yaw });
    await until('answered', () => p.of('sys').length > k);
    assert.ok(st.back > Date.now() && !o.back, 'facing the stone gives the stone');
    // the game names the one it showed: that one, even facing away
    st.back = 0; session.pluckAt = 0; k = p.of('sys').length;
    p.send({ t: 'pluck', yaw: Math.atan2(-ux, -uz), at: [Math.round(st.x * 100) / 100, Math.round(st.z * 100) / 100] });
    await until('answered', () => p.of('sys').length > k);
    assert.ok(st.back > Date.now() && !o.back, 'the stone the game showed');
    const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
    assert.ok(page.includes('function nearGatherable(P, yaw = ctrl.facing)') && page.includes('...(g && Number.isFinite(g.x) ? { at: [g.x, g.z] } : {})'), 'the game picks the same way and says which');
  }
  // the stash chest by the Home Island's campfire
  place(ctx, session, { area: 'island', x: 18.1, y: 0.4, z: -336.4 });
  p.send({ t: 'inv', op: 'move', from: `bag:${inv.L.bag.indexOf(shroom.give[0][0])}`, item: shroom.give[0][0], to: 'chest:0' });
  await until('in the chest', () => inv.data.chest.includes(shroom.give[0][0]));
  // it grows back
  fern.back = Date.now() - 1;
  await until('back', () => p.of('plants').some((m) => m.up.some(([x, z]) => Math.abs(x - fern.x) < 0.01)), 200);
  // blueberries, where a map has a bush
  for (const area of ctx.world.areas.keys()) {
    const bush = ctx.buildings.nodes(area).find((q) => q.kind === 'berry' && q.id === 2785);
    if (!bush) continue;
    place(ctx, session, { area, x: bush.x, y: bush.y, z: bush.z - 0.8 });
    session.pluckAt = 0;
    p.send({ t: 'pluck', yaw: 0 });
    await until('berries', () => sys(/\+3 blueberries/));
    assert.ok(inv.L.bag.includes(2677));
    // what the page draws from all the `nodes` so far. (The server looks at the bushes now and then: one that grows back and is picked again
    // between two looks was bare all the time to the page, and no second message comes)
    let bare = false;
    const here = (L) => L.some(([x, z]) => Math.abs(x - bush.x) < 0.01 && Math.abs(z - bush.z) < 0.01);
    ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'nodes') bare = here(m.down) || (bare && !here(m.up)); });
    for (const m of p.of('nodes')) bare = here(m.down) || (bare && !here(m.up));
    // pressed on the way there: the server still has them a step behind, and goes by the bush the page showed
    const pick = async (gap, at) => {
      Object.assign(bush, { id: 2785, berryBack: 0 }); place(ctx, session, { area, x: bush.x, y: bush.y, z: bush.z - bush.r - gap }); session.pluckAt = 0; p.got.length = 0;
      p.send({ t: 'pluck', yaw: 0, ...(at && { at: [bush.x, bush.z] }) });
      return (await until('an answer', () => p.of('sys')[0])).text;
    };
    assert.match(await pick(2.1, true), /\+3 blueberries/);
    assert.doesNotMatch(await pick(2.6, true), /blueberries/, 'not from any distance');
    const room = inv.roomFor; inv.roomFor = () => false;
    assert.doesNotMatch(await pick(0.5, true), /nothing here/, 'a full backpack says so');
    assert.equal(bush.id, 2785, 'and the berries stay on the bush');
    inv.roomFor = room; await pick(0.5, true);
    assert.notEqual(bush.id, 2785, 'picked');
    await until('the bush is bare for everyone', () => bare);
    break;
  }
  ws.close();
});
