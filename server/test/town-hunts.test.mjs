// The hunts that townspeople give (F215, app/game/town-hunts.js): Anhur the Sentinel's, in the scarabs' tomb on Kyra.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { check, checkServer } from '../shared/protocol.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { createWorld } from '../src/world/index.mjs';
import { openInventory } from '../src/characters.mjs';
import { change, inventoryOf } from '../src/inventory.mjs';
import { messages as talking, npcsIn, start as startNpcs } from '../src/npcs.mjs';
import { messages as buttons, start as startHq } from '../src/hq.mjs';

const game = loadGameModules().modules, world = await createWorld({ game, keys: ['lootalulu', 'newisland'], startArea: 'lootalulu' });
const { MAP_PLACES } = game['app/data/npcs.js'], { expForLevel } = game['app/game/inventory.js'], H = game['app/game/town-hunts.js'];
const ANHUR = 'Anhur the Sentinel', S = H.TOWN_HUNTS.scarabs, page = fs.readFileSync(GAME_PAGE, 'utf8');

function server(t) {
  const errors = [], log = { info() {}, warn(m) { errors.push(m); }, error: (m, e) => errors.push(`${m} ${e && e.stack}`) }, db = openDb(':memory:');
  const ctx = { db, game, world, players: new Map(), config: { world: { start_area: 'lootalulu' } }, tick: { n: 0 }, log, ...createEvents(log) };
  startNpcs(ctx); startHq(ctx);
  t.after(() => { assert.deepEqual(errors, []); return db.close(); });
  const real = Date.now;   // the limit on talking counts real time; tests talk faster
  let skip = 0;
  Date.now = () => real() + (skip += 300);
  t.after(() => { Date.now = real; });
  const player = (name, level) => {
    const account = db.accounts.create({ name, passHash: 'x' }), data = { inv: {} }, xp = expForLevel(level);
    openInventory(ctx, data.inv, 'knight').L.exp = xp;
    const { id } = db.characters.create({ accountId: account.id, name, vocation: 'knight', level, xp, area: 'lootalulu', ...world.spawnPoint(), hp: 100, mana: 10, look: {}, data });
    const s = { account, character: db.characters.byId(id), area: 'lootalulu', pos: world.spawnPoint(), sees: new Set(), got: [], send(m) { const r = checkServer(m); assert.ok(r.ok, r.error); s.got.push(structuredClone(m)); } };
    ctx.players.set(id, s);
    s.inv = inventoryOf(ctx, s);
    s.inv.L.equip.pack = 1988;
    s.goTo = (area, p) => { s.area = area; s.pos = { ...p, x: p.x + 1 }; };
    s.to = (npc, what) => {
      const r = check({ t: 'npc', npc, ...(typeof what === 'string' ? { say: what } : what) });
      assert.ok(r.ok, r.error);
      s.got.length = 0;
      talking.npc(s, r.msg, ctx);
      s.last = s.got.at(-1);
      return s.last?.text;
    };
    s.kill = (what, n = 1) => { for (let i = 0; i < n; i++) ctx.emit('creature:death', { def: { name: what } }, s); };
    s.saved = () => db.characters.byId(id).data.inv;
    return s;
  };
  return { ctx, player };
}

test('Anhur sends you to the tomb from level 40, and pays once', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 39), at = npcsIn(ctx, 'newisland').get(ANHUR), notes = () => a.got.filter((m) => m.t === 'sys').map((m) => m.text);
  const ask = (w = 'scarabs') => { a.goTo('newisland', at); a.to(ANHUR, { say: 'hi', open: true }); return a.to(ANHUR, w); };
  assert.match(ask(), /Come back at level 40/); a.to(ANHUR, 'yes'); assert.equal(a.inv.data.townHunts, undefined, 'a yes takes nothing');
  a.kill('Scarab'); change(ctx, [a], () => { a.inv.L.exp = expForLevel(40); a.inv.changed(); });
  assert.match(ask(), /50 scarabs and 3 of the ancient ones. Will you go/); assert.match(a.to(ANHUR, 'yes'), /180 metres north/); assert.deepEqual(a.saved().townHunts, { scarabs: { s: 1, k: {} } });
  a.kill('Scarab', 49); assert.match(notes().at(-1), /The Scarabs' Tomb: scarabs 49\/50, ancient scarabs 0\/3/); a.kill('Ancient Scarab', 4); assert.match(ask(), /Not yet. So far: scarabs 49\/50, ancient scarabs 3\/3/);
  a.area = 'lootalulu'; a.kill('Scarab'); assert.equal(a.inv.data.townHunts.scarabs.k.Scarab, 49, 'only on Kyra'); a.area = 'newisland';
  a.got.length = 0; a.kill('Scarab', 3); assert.deepEqual(notes(), ['That was the last one. Tell Anhur the Sentinel!']);
  const gold = a.inv.gold, exp = a.inv.L.exp; assert.match(ask(), /The kings sleep again/); assert.deepEqual([a.inv.gold - gold, a.inv.L.exp - exp], [2500, 25000]); assert.equal(a.saved().townHunts.scarabs.s, 2);
  assert.match(ask(), /as often as you like/); assert.equal(a.inv.L.exp - exp, 25000, 'once');
  assert.match(ask('training'), /Stand at a station/, 'and he is still a trainer');
});

test('a friend\'s kill counts, and another trainer knows nothing of it', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 40), b = player('Ben', 40);
  for (const s of [a, b]) change(ctx, [s], () => { s.inv.data.townHunts = { scarabs: { s: 1, k: {} } }; s.inv.changed(); });
  a.area = b.area = 'newisland'; ctx.questers = () => [a, b]; a.kill('Scarab', 2); assert.equal(b.saved().townHunts.scarabs.k.Scarab, 2);
  assert.equal(ctx.npcInfo(a, 'Kadir the Blade', 'hq-hunt-scarabs'), null); assert.equal(ctx.npcInfo(a, ANHUR, 'hq-hunt-nothing'), null);
});

test('the Quest Log and the corner box lead there', () => {
  const inv = { level: 39, data: {}, L: {} }, row = () => H.huntRows(inv)[0]?.[1];
  assert.equal(row(), undefined); assert.equal(H.huntStep(inv), null);
  inv.level = 40; assert.match(row(), /^Anhur the Sentinel, the trainer in the pyramid bazaar on Kyra, has a hunt for you. Ask about the scarabs/); assert.equal(H.huntStep(inv), 'Next: a hunt from Anhur the Sentinel'); assert.equal(H.huntStep(inv, 'newisland'), null, 'not before you took it');
  inv.level = 39; inv.data.townHunts = { scarabs: { s: 1, k: { Scarab: 12 } } }; assert.match(row(), /scarabs 12\/50, ancient scarabs 0\/3/); assert.equal(H.huntStep(inv, 'newisland'), 'Hunt · scarabs 12/50'); assert.equal(H.huntStep(inv), 'Next: slay the scarabs on Kyra');
  inv.data.townHunts.scarabs.k.Scarab = 50; assert.equal(H.huntStep(inv, 'newisland'), 'Hunt · ancient scarabs 0/3');
  inv.data.townHunts.scarabs.k['Ancient Scarab'] = 3; assert.match(row(), /^Done\. Go back to Anhur/); assert.equal(H.huntStep(inv, 'newisland'), 'Next: back to Anhur the Sentinel'); assert.equal(H.huntStep(inv), 'Next: back to Anhur the Sentinel');
  inv.data.townHunts.scarabs.s = 2; assert.equal(row(), undefined); assert.equal(H.huntStep(inv), null);
});

test('the way he describes is the way there, and enough scarabs live in the tomb', (t) => {
  const { ctx } = server(t), at = npcsIn(ctx, 'newisland').get(ANHUR), A = world.get('newisland'), door = Object.values(A.meta.caveWays).find((w) => w.link === 'ni-scarab-tombs').a, rats = Object.values(A.meta.caveWays).find((w) => w.link === 'ni-desert-cave').a, by = S.by;
  assert.ok(Math.hypot(door[0] - S.x, door[1] - S.z) < 2); assert.ok(Math.abs(at.z - by.z - 180) < 15 && by.x > at.x && Math.abs(by.x - S.x - 300) < 10 && by.z < rats[1] && Math.hypot(by.x - rats[0], by.z - rats[1]) < 50, 'past the rat cave');
  // the two straight legs can be walked, and the straight line from him can't
  const w = A.world, { stepHeight: UP, maxSlopeDeg } = game['app/sim/config.js'].MOVE;
  const leg = (from, to, wide) => { const y0 = w.surfaceAt(from.x, from.z, 50).h, Q = [[from.x, from.z, y0]], seen = new Set(); for (let q = 0; q < Q.length; q++) { const [x, z, y] = Q[q]; if (Math.hypot(x - to.x, z - to.z) < 6) return true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const X = x + a, Z = z + b, k = `${X},${Z}`, L = Math.hypot(to.x - from.x, to.z - from.z), off = Math.abs((X - from.x) * (to.z - from.z) - (Z - from.z) * (to.x - from.x)) / L; if (seen.has(k) || off > wide) continue;
    const s = w.surfaceAt(X, Z, y + UP); if (Math.abs(s.h - y) > 1 || s.slope > maxSlopeDeg * Math.PI / 180 || w.isDeepWater(X, Z, s.h) || world.blocked('newisland', X, s.h + 0.02, Z, { r: 0.3, soft: false })) continue; seen.add(k); Q.push([X, Z, s.h]); } } return false; };
  assert.ok(leg({ x: -215, z: -40 }, by, 25), 'north along the east side'); assert.ok(leg(by, { x: S.x, z: S.z - 3 }, 25), 'and west to the tomb');
  const live = (type) => game['app/game/map-spawns.js'].mapSpawnList({ areaKey: 'newisland', ...A }).filter((s) => s.type === type && s.pos[1] < 0 && Math.hypot(s.pos[0] - S.x, s.pos[2] - S.z) < 80).reduce((n, s) => n + s.count, 0);
  assert.ok(live('Scarab') >= 25); assert.equal(live('Ancient Scarab'), 1, 'one at a time, as he says');
});

test('the corner box shows the way round the bazaar\'s hill', () => {
  const code = page.slice(page.indexOf('function townHuntWay() {'), page.indexOf('function stepWay(task) {'));
  const at = (x, z, y = 5) => new Function('inv', 'areaKey', 'ctrl', 'wayTo', 'townHuntPlace', `${code}; return townHuntWay();`)({ data: { townHunts: { scarabs: { s: 1, k: {} } } } }, 'newisland', { pos: { x, y, z } }, (p) => `${Math.round(Math.hypot(p.x - x, p.z - z))} m`, H.huntPlace);
  assert.equal(at(-252, -15), ' · first to the rat cave, north of the bazaar, 185 m'); assert.equal(at(-214, -190), ' · 297 m'); assert.equal(at(-505, -188), ''); assert.equal(at(-505, -163, -7), '', 'in the tomb');
});
