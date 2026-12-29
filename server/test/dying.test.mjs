// L48: whoever dies gets up in peace. Nothing hurts them until their screen has cleared and 3 seconds after, what they lost lies
// where it can be reached, and someone who closed the game meanwhile hears what happened.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { bitten, die } from '../src/combat.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { hazardAt, restsAt } from '../src/hazards.mjs';
import { CLEARS_MS, DEATH_MS, SAFE_MS, place, safe } from '../src/players.mjs';
import { fellWords } from '../src/sleepers.mjs';
import { asClass } from './as-class.mjs';
import { walk } from './reachable.mjs';

const PAGE = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');

async function world(t, areas) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-dying-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0;
  config.database.file = path.join(dir, 'world.db');
  const server = await startServer({ config, areas, log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => {
    const r = await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
    assert.equal(r.status, 200, url);
    return r.json();
  };
  const { ctx } = server;
  async function player(name) {
    const account = name.toLowerCase() + 'acct', password = 'a long password';
    await post('/api/register', { account, password });
    const { token } = await post('/api/login', { account, password }), made = asClass(ctx, await post('/api/characters', { name, look: {} }, token), 'knight');
    const p = { got: [], of: (k) => p.got.filter((m) => m.t === k) };
    p.enter = async () => {
      p.got.length = 0;
      p.ws = new WebSocket(`ws://localhost:${server.port}/ws`);
      p.send = (m) => p.ws.send(JSON.stringify(m));
      p.ws.on('message', (d) => p.got.push(JSON.parse(d)));
      p.ws.on('open', () => p.send({ t: 'enter', token, characterId: made.character.id, protocol: 1, gameVersion: '0.7.374' }));
      await until('welcome', () => p.of('welcome')[0]);
      p.session = [...ctx.players.values()].find((s) => s.character.name === name);
      p.session.motion.first = false;
      return p;
    };
    return p.enter();
  }
  return { ctx, player };
}
const until = async (what, fn, n = 300) => { for (let i = 0; i < n; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
/** level 20 with a backpack, so there is something to lose */
function rich(ctx, session) {
  const inv = inventoryOf(ctx, session), { expForLevel } = ctx.game['app/game/inventory.js'];
  change(ctx, [session], () => { inv.L.exp = expForLevel(20); inv.L.equip.pack = 1988; inv.L.bag = [2376]; inv.changed(); })?.();
  return inv;
}

test('the server counts the same seconds as the page', () => {
  assert.ok(PAGE.includes(`setTimeout(res, ${DEATH_MS})`) && PAGE.includes(`const CLEAR_SECS = ${CLEARS_MS / 1000}, SAFE_SECS = ${SAFE_MS / 1000};`));
});

test('nothing hurts you until your screen has cleared and 3 seconds after', async (t) => {
  const { ctx, player } = await world(t, ['newisland']), a = await player('Agda'), { session } = a, c = session.character;
  const C = ctx.creatures.get(session.area), bite = (dmg = 5) => ctx.emit('creature:hit', { creature: { nid: 999, x: session.pos.x, y: session.pos.y, z: session.pos.z + 1, def: { name: 'Zombie' } }, session, dmg, kind: 'melee', area: session.area });
  die(ctx, session, 'Zombie');
  assert.ok(safe(session));
  const full = c.hp;
  bite(9999); bitten(ctx, { session, dmg: 9999, kind: 'lava', creature: { nid: 0, x: 0, y: 0, z: 0, def: { name: 'lava' } } });
  ctx.poison.give(session, 50);
  assert.equal(c.hp, full, 'a bite and lava do nothing');
  assert.equal(ctx.poison.left(session), 0, 'nor does poison');
  // a dragon beside the bed leaves them alone
  const S = ctx.world.standSpot(session.area, session.pos.x + 2, session.pos.z);
  session.motion.first = false;
  const r = C.add('Dragon', S.x, S.z);
  r.aggro = true; await new Promise((ok) => setTimeout(ok, 1500)); assert.equal(c.hp, full, 'the dragon waits');
  assert.equal(a.of('died').length, 1);
  // their game is back late: the seconds count from there
  session.safeUntil = Date.now() + 50;
  a.send({ t: 'move', seq: session.seq + 1, area: session.area, ...session.pos, vx: 0, vz: 0, anim: '0' });
  await until('they got up', () => !session.wakes);
  assert.ok(session.safeUntil - Date.now() > CLEARS_MS + SAFE_MS - 500);
  session.safeUntil = Date.now();
  C.remove(r);
  const h = c.hp; bite(20);
  assert.ok(c.hp < h, 'and then it hurts again');
});

test('after dying, no player can hurt you, unless you attack someone yourself', async (t) => {
  const { ctx, player } = await world(t, ['rookgaard']), a = await player('Anna'), b = await player('Berta');
  for (const [i, p] of [a, b].entries()) { rich(ctx, p.session); place(ctx, p.session, { area: 'rookgaard', ...ctx.world.standSpot('rookgaard', -120 + i, -160) }); p.session.motion.first = false; }
  assert.equal(ctx.pvp.spared(a.session, b.session), null, 'out here they may fight');
  die(ctx, b.session, 'Anna', { player: true });
  place(ctx, b.session, { area: 'rookgaard', ...ctx.world.standSpot('rookgaard', -119, -160) });   // where they fight, as if their bed stood there
  b.session.motion.first = false;
  assert.match(ctx.pvp.spared(a.session, b.session), /only just getting up/);
  assert.equal(ctx.pvp.foe(a.session, b.session.character.id), null);
  assert.ok(ctx.pvp.foe(b.session, a.session.character.id), 'they may attack');
  assert.ok(!safe(b.session) && !b.session.wakes, 'but then they can be hurt too');
  assert.equal(ctx.pvp.spared(a.session, b.session), null);
});

test('what you lost falls to the ground, and washes out of deep water and lava', async (t) => {
  const { ctx, player } = await world(t, ['newisland']), a = await player('Falla'), { session } = a;
  const W = ctx.world.get('newisland'), w = W.world, S = ctx.world.standSpot('newisland', 74, 120);
  place(ctx, session, { area: 'newisland', x: S.x, y: S.y + 25, z: S.z });
  session.pos.y = S.y + 25;
  const inv = rich(ctx, session), random = Math.random;
  Math.random = () => 0;   // lose everything
  try { die(ctx, session, 'Dragon'); } finally { Math.random = random; }
  assert.ok(Math.abs(inv.L.body.y - S.y) < 0.3, `on the ground: ${inv.L.body.y}, not ${S.y + 25}`);
  const pack = ctx.db.worldObjects.forArea('newisland').map((r) => r.data).find((d) => d.item === 1988);
  assert.ok(Math.abs(pack.y - S.y) < 0.3, 'and so is the backpack');
  // the sea
  const sea = { x: S.x, z: S.z };
  while (!w.isDeepWater(sea.x, sea.z)) sea.x += 3;
  // L55: over deep water, whatever height: onto the nearest beach
  place(ctx, session, { area: 'newisland', x: sea.x, y: w.waterLevel + 20, z: sea.z }); session.pos = { ...session.pos, x: sea.x, y: w.waterLevel + 20, z: sea.z };
  rich(ctx, session); a.got.length = 0; Math.random = () => 0;
  try { die(ctx, session, 'Dragon'); } finally { Math.random = random; }
  const B = inv.L.body;
  assert.ok(!w.isDeepWater(B.x, B.z) && Math.hypot(B.x - sea.x, B.z - sea.z) < 150 && Math.abs(B.y - w.waterLevel) < 1.3, `on the beach: ${JSON.stringify([sea, B])}`);
  assert.equal(ctx.world.blocked('newisland', B.x, B.y, B.z), null);
  assert.ok(ctx.db.worldObjects.forArea('newisland').some((r) => r.data.item === 1988 && Math.hypot(r.data.x - B.x, r.data.z - B.z) < 0.1));
  await until('told that they washed up', () => a.of('died').some((m) => m.lost.washed === true));
  // where people can swim, or in shallow water, they stay
  const pool = w.swimZones.map((q) => q.pts ? null : q).find(Boolean) ?? null;
  if (pool) assert.ok(!restsAt(ctx, 'newisland', { x: pool.x, y: 1, z: pool.z }).washed);
  // anywhere in the volcano's lava
  const H = W.meta.hazards, lake = H.find((h) => h.kind === 'lava' && !h.path), lava = (P) => hazardAt(H, P, (x, z) => w.terrainHeight(x, z))?.kind === 'lava';
  let tried = 0;
  for (let i = 0; i < 40; i++) {
    const r = Math.sqrt(i / 40) * lake.r, x = lake.x + Math.cos(i * 2.4) * r, z = lake.z + Math.sin(i * 2.4) * r, P = { x, y: w.terrainHeight(x, z), z };
    if (!lava(P)) continue;
    tried++;
    const e = restsAt(ctx, 'newisland', { ...P, y: P.y + 3 });   // killed in a jump
    assert.ok(!lava(e), `out of the lava from ${x}, ${z}`);
    assert.equal(ctx.world.blocked('newisland', e.x, e.y, e.z), null);
    assert.ok(Math.hypot(e.x - x, e.z - z) < lake.r + 2, 'the nearest edge');
  }
  assert.ok(tried > 10);
});

test('whatever deep water it was, a beach that leads somewhere', async (t) => {
  const { ctx } = await world(t, ['homestead', 'island']), { shore } = ctx.game['app/game/lava-edge.js'];
  for (const key of ['homestead', 'island']) {
    const w = ctx.world.get(key).world, T = w.terrain, V = walk(ctx.world, ctx.game, key);
    let n = 0;
    for (let x = T.x0; x < T.x0 + (T.n - 1) * T.cs; x += 60) for (let z = T.z0; z < T.z0 + (T.n - 1) * T.cs; z += 60) {
      const s = shore(w, key, { x, y: w.waterAt(x, z), z });
      if (!w.isDeepWater(x, z, w.waterAt(x, z)) || w.inSwimZone(x, z)) { assert.equal(s, null, `${key}: ${x}, ${z}`); continue; }
      assert.ok(s && V.near(s.x, s.z, s.y, 1.5), `${key}: from ${x}, ${z} to ${JSON.stringify(s)}`); n++;
    }
    assert.ok(n > 5);
  }
});

test('closing the game while it says "You died": you hear what happened when you come back', async (t) => {
  const { ctx, player } = await world(t, ['newisland']), a = await player('Gerda');
  rich(ctx, a.session);
  die(ctx, a.session, 'a fire field');
  a.ws.close();
  await until('gone', () => !ctx.players.size);
  await a.enter();
  const said = await until('told', () => a.of('sys').find((m) => /Just before you left/.test(m.text)));
  assert.match(said.text, /killed by a fire field\. You lost \d+ experience/);
  a.ws.close();
  await until('gone again', () => !ctx.players.size);
  await a.enter();
  await new Promise((r) => setTimeout(r, 200));
  assert.ok(!a.of('sys').some((m) => /Just before you left/.test(m.text)), 'once');
  // L92: a phone slept through it, and the connection went long after the death screen would have been over
  for (const [moved, tells] of [[false, true], [true, false]]) {
    a.session.motion.first = false; die(ctx, a.session, 'an orc'); a.session.fell.until = Date.now() - 1;
    if (moved) a.session.wakes = false;   // the page showed it, and they walked on
    a.ws.close(); await until('gone', () => !ctx.players.size); await a.enter(); await new Promise((r) => setTimeout(r, 200));
    assert.equal(a.of('sys').some((m) => /^While you were away you were killed by an orc\./.test(m.text)), tells);
  }
  // the words themselves
  const say = (by, lost, player) => fellWords(ctx, { by, player, lost });
  assert.equal(say('Dragon', { exp: 0, items: [], protectedLevel: true }), 'Just before you left you were killed by a dragon. You lost nothing.');
  assert.equal(say('Anna', { exp: 5, items: [{ id: 1988, n: 1, pack: true }, { id: 2376, n: 1 }] }, true), 'Just before you left you were killed by Anna. You lost 5 experience and your backpack with 1 thing in it. It lies on the ground where you fell, and anyone can take it.');
  assert.match(say('lava', { exp: 5, washed: true, items: [{ id: 2376, n: 1 }, { id: 2383, n: 1 }] }), /Your things washed up on the nearest shore, and anyone can take them\.$/);
  assert.equal(say('lava', { exp: 5, items: [{ id: 2376, n: 1 }, { id: 2383, n: 1 }] }), 'Just before you left you were killed by lava. You lost 5 experience and everything you carried (2 things). Your things lie on the ground where you fell, and anyone can take them.');
});

test('reloading while getting up keeps the safe seconds, and reloading again adds none', async (t) => {
  const { ctx, player } = await world(t, ['newisland']), a = await player('Hedda');
  const back = async () => { a.ws.close(); await until('gone', () => !ctx.players.size); await a.enter(); return a.session; };
  rich(ctx, a.session);
  die(ctx, a.session, 'Zombie');
  let s = await back();
  assert.ok(safe(s) && s.wakes, 'still getting up');
  s.safeUntil = Date.now() + 50;   // their game took long to load: the seconds count from their first move
  a.send({ t: 'move', seq: s.seq + 1, area: s.area, ...s.pos, vx: 0, vz: 0, anim: '0' });
  await until('they got up', () => !s.wakes);
  const { safeUntil } = s;
  assert.ok(safeUntil - Date.now() > CLEARS_MS + SAFE_MS - 500);
  s = await back();
  assert.equal(s.safeUntil, safeUntil, 'only what was left');
  assert.ok(!s.wakes);
  s.safeUntil = Date.now() - 1;
  s = await back();
  assert.ok(!safe(s), 'and nothing once it is over');
});

// v0.7.518 (CM): whoever owns a house wakes up in it, also when they fell on another island
test('you wake up at home on another island, saved in the same moment as the death', async (t) => {
  const { ctx, player } = await world(t, ['newisland', 'homestead']), a = await player('Hilda'), { session } = a, id = session.character.id;
  const spot = ctx.world.standSpot('homestead', 20, 0); ctx.buildings.homeSpot = (area, who) => (area === 'homestead' && who === id ? { x: spot.x, y: spot.y, z: spot.z, yaw: 1, home: 1 } : null);
  place(ctx, session, { area: 'newisland', ...ctx.world.spawnPoint('newisland') }); rich(ctx, session); const fell = { ...session.pos }, saves = [], save = ctx.db.characters.save; ctx.db.characters.save = (c) => { const r = save.call(ctx.db.characters, c); if (c.id === id) { const k = ctx.db.characters.byId(id); saves.push([k.area, Math.round(k.x), k.data.inv.legends.knight.body?.area]); } return r; };
  await until('on Kyra', () => a.of('area')[0]); a.got.length = 0; saves.length = 0; die(ctx, session, 'Zombie');
  assert.equal(session.area, 'homestead'); assert.ok(Math.hypot(session.pos.x - spot.x, session.pos.z - spot.z) < 0.1);
  assert.deepEqual(saves[0], ['homestead', Math.round(spot.x), 'newisland'], 'in one save: awake at home, the body where they fell');
  const list = await until('the new area', () => a.of('area')[0] && a.got.filter((m) => ['died', 'area'].includes(m.t)));
  assert.deepEqual(list.map((m) => m.t), ['died', 'area']); assert.equal(list[1].area, 'homestead');
  assert.equal(session.dead, false); assert.ok(safe(session)); assert.notEqual(fell.x, session.pos.x);
  // without the house: the temple nearest to where they fell
  ctx.buildings.homeSpot = () => null; place(ctx, session, { area: 'newisland', x: -200, y: 5.1, z: -10 }); die(ctx, session, 'Zombie');
  assert.match(ctx.game['app/game/zones.js'].protectedAt(session.area, session.pos).name, /pyramid bazaar/);
});
