import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { check, checkServer } from '../shared/protocol.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { createWorld } from '../src/world/index.mjs';
import { openInventory } from '../src/characters.mjs';
import * as bags from '../src/inventory.mjs';
import * as build from '../src/build.mjs';
import * as farm from '../src/farm.mjs';
import * as npcs from '../src/npcs.mjs';
import * as tools from '../src/tools.mjs';

const game = loadGameModules().modules, FT = game['app/game/farm-tools.js'], world = await createWorld({ game, keys: ['lootalulu'] });
const HOE = 2552, PICK = 2553, AXE = 40200, PAN = 40202, ORE = 5880;

function server(t) {
  const clock = { now: 1.7e12 }, errors = [], log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e && e.stack}`) }, db = openDb(':memory:');
  t.mock.method(Date, 'now', () => clock.now);
  const ctx = { db, game, world, players: new Map(), config: { world: { start_area: 'rookgaard' } }, tick: { n: 0, dt: 0.05 }, log, ...createEvents(log) };
  ctx.npcInfo = (s, name, topic) => (topic === 'other' ? { text: `${name} knows` } : null);
  for (const p of [bags, build, farm, npcs, tools]) p.start(ctx);
  t.after(() => assert.deepEqual(errors, []));
  const account = db.accounts.create({ name: 'Anna', passHash: 'x' }), data = { inv: {} };
  openInventory(ctx, data.inv, 'knight').L.exp = 4200;
  const pos = { ...world.standSpot('rookgaard', -120, -160), yaw: 0 };
  const { id } = db.characters.create({ accountId: account.id, name: 'Anna', vocation: 'knight', level: 8, xp: 4200, area: 'rookgaard', ...pos, hp: 100, mana: 10, look: {}, data });
  const s = { account, character: db.characters.byId(id), area: 'rookgaard', pos, seq: 0, sees: new Set(), got: [], send(m) { const r = checkServer(m); assert.ok(r.ok, r.error); s.got.push(structuredClone(m)); } };
  ctx.players.set(id, s); ctx.emit('player:enter', s);
  s.inv = bags.inventoryOf(ctx, s);
  s.give = (...things) => bags.change(ctx, [s], () => { for (const [item, n = 1] of things) assert.ok(s.inv.give(item, n)); });
  s.have = (item) => (s.inv.bagIndex(item) >= 0 ? s.inv.count(item) : 0);
  s.say = (m) => { const r = check(m); assert.ok(r.ok, r.error); clock.now += 2000; s.got.length = 0; ({ npc: npcs, farm, gather: build })[m.t].messages[m.t](s, r.msg, ctx); return s.got.findLast((x) => x.text)?.text; };
  s.talk = (npc, ...words) => { const p = npcs.npcsIn(ctx, 'lootalulu').get(npc), home = [s.area, s.pos]; s.area = 'lootalulu'; s.pos = { ...p, x: p.x + 1, yaw: 0 }; let last; for (const say of words) last = s.say({ t: 'npc', npc, say }); [s.area, s.pos] = home; return last; };
  return { ctx, s, db, clock, saved: () => db.characters.byId(id).data.inv.legends.knight };
}

test('the talking and the finds are still the game\'s', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), part = (from, to) => { const at = page.indexOf('\n' + from); assert.ok(at > 0, from); return page.slice(at, page.indexOf(to, at)); };
  const text = part('function toolTalk(k) {', '\n}\n') + part('function usePan(it) {', '\n}\n') + part('function useAxe(it) {', '\n}\n') + part("  if (it.use === 'mine') {", '\n  }\n');
  const hash = crypto.createHash('sha256').update(text.replace(/\/\/.*$/gm, '').replace(/\s+/g, '')).digest('hex').slice(0, 16);
  assert.equal(hash, 'a236aac7f7ece434', 'the game changed its tools: change src/tools.mjs the same way if it needs it, then this number');
});

test('Farmer John upgrades a tool for gold and ore', (t) => {
  const { ctx, s, saved } = server(t), gold = () => s.inv.gold;
  assert.match(s.talk('Farmer John', 'hi', 'upgrade'), /don't have any farm tools/);
  s.give([HOE]);
  assert.match(s.talk('Farmer John', 'upgrade'), /hoe → copper: 2,000 gold and 5 iron ore/);
  assert.match(s.talk('Farmer John', 'hoe'), /Upgrade your hoe to copper for 2,000 gold and 5 iron ore\?/);
  assert.equal(s.talk('Farmer John', 'yes'), 'I need 5 iron ore for that, and you have 0.');
  s.give([ORE, 7]);
  assert.match(s.talk('Farmer John', 'upgrade', 'hoe', 'yes'), /That's 2,000 gold/);
  assert.equal(s.have(ORE), 7);
  bags.change(ctx, [s], () => s.inv.addGold(2500));
  const before = gold();
  assert.match(s.talk('Farmer John', 'upgrade', 'hoe', 'yes'), /There you go: your copper hoe/);
  assert.deepEqual([before - gold(), s.have(ORE), saved().tools.hoe.t], [2000, 2, 1]);
});

test('Cipfried enchants with an orb, salvages, and swaps dust', (t) => {
  const { ctx, s, saved } = server(t);
  s.give([HOE]);
  assert.match(s.talk('Cipfried', 'hi', 'enchant', 'hoe', 'yes'), /You need an Orb/);
  s.give([FT.ORB]);
  assert.match(s.talk('Cipfried', 'orb', 'hoe', 'yes'), /The orb shatters.* It is now your [^.]+\. (Common|Uncommon|Rare|Elite|Legendary): [^.]*/);
  assert.equal(s.have(FT.ORB), 0);
  assert.ok(saved().tools.hoe.b.length >= 1);
  s.give([FT.ORB]);
  assert.match(s.talk('Cipfried', 'enchant'), /All your tools are enchanted already/);
  assert.match(s.talk('Cipfried', 'salvage', 'hoe', 'yes'), /50 magical dust/);
  assert.deepEqual([s.have(FT.DUST), saved().tools.hoe.b], [50, []]);
  assert.match(tools.toolTalk(ctx, s, 'dust-x-yes').text, /You need 100/);
  s.give([FT.DUST, 60]);
  bags.change(ctx, [s], () => assert.match(tools.toolTalk(ctx, s, 'dust-x-yes').text, /Orb/));
  assert.deepEqual([s.have(FT.DUST), s.have(FT.ORB)], [10, 2]);
});

test('other pieces still get their questions', (t) => {
  const { ctx, s } = server(t);
  assert.deepEqual(ctx.npcInfo(s, 'Mortis', 'other'), { text: 'Mortis knows' });
  assert.equal(ctx.npcInfo(s, 'Mortis', 'tool-up:constructor'), null);
});

test('the pickaxe finds things at a rock wall, the pan in shallow water, and not faster than a swing', (t) => {
  const { ctx, s, clock } = server(t), { world: w } = ctx.world.get('rookgaard'), go = (op) => s.say({ t: 'farm', op, yaw: 0 });
  assert.equal(go('mine'), 'You need a pickaxe. Farmer John sells them.');
  s.give([PICK], [PAN]);
  assert.match(go('mine'), /Face a rock wall/);
  assert.match(go('pan'), /shallow water/);
  const y = s.pos.y;
  t.mock.method(w, 'surfaceAt', () => ({ h: y + 2 })); t.mock.method(w, 'waterAt', (x, z) => w.terrainHeight(x, z) + 0.5);
  t.mock.method(Math, 'random', () => 0);
  assert.equal(go('mine'), 'You found an iron ore.');
  assert.equal(go('pan'), 'You found an iron ore.');
  assert.equal(s.have(ORE), 2);
  farm.messages.farm(s, { t: 'farm', op: 'mine', yaw: 0 }, ctx); clock.now += 300; farm.messages.farm(s, { t: 'farm', op: 'mine', yaw: 0 }, ctx);
  assert.equal(s.have(ORE), 2, 'too soon after the pan');
  t.mock.method(Math, 'random', () => 0.999);
  assert.equal(go('mine'), 'Only dust. Try again.');
});

test('M24: a try that finds nothing is said once and again after ten minutes, and the page still gets its answer', (t) => {
  const { ctx, s, clock } = server(t), { world: w } = ctx.world.get('rookgaard'), go = (op) => { s.say({ t: 'farm', op, yaw: 0 }); return s.got.filter((x) => x.t === 'sys').map((x) => `${x.kind}: ${x.text}`).join(); };
  s.give([PICK], [PAN]);
  const y = s.pos.y;
  t.mock.method(w, 'surfaceAt', () => ({ h: y + 2 })); t.mock.method(w, 'waterAt', (x, z) => w.terrainHeight(x, z) + 0.5);
  const luck = t.mock.method(Math, 'random', () => 0.999);
  assert.equal(go('mine'), 'note: Only dust. Try again.');
  assert.equal(go('mine'), 'quiet: Only dust. Try again.');
  assert.equal(go('pan'), 'note: Only silt and pebbles.', 'the pan has its own');
  assert.equal(go('pan'), 'quiet: Only silt and pebbles.');
  luck.mock.mockImplementation(() => 0);
  assert.equal(go('mine'), 'loot: You found an iron ore.', 'a find is said every time');
  assert.equal(go('mine'), 'loot: You found an iron ore.');
  luck.mock.mockImplementation(() => 0.999);
  assert.equal(go('mine'), 'quiet: Only dust. Try again.');
  clock.now += 600000;
  assert.equal(go('mine'), 'note: Only dust. Try again.');
});

test('an upgraded axe needs fewer hits, and only if you have one', (t) => {
  const { ctx, s } = server(t), inv = s.inv;
  assert.equal(ctx.tools.axe(inv), null);
  s.give([AXE]);
  assert.deepEqual([ctx.tools.axe(inv).axeHits, ctx.tools.axe(inv).axeWood], [8, 0]);
  inv.L.tools = { axe: { t: 4, b: [] } };
  assert.deepEqual([ctx.tools.axe(inv).axeHits, ctx.tools.axe(inv).axeWood], [4, 5]);
  const tree = ctx.world.get('rookgaard').world.boxes.filter((b) => b.tag === 'trunk').map((b) => ({ x: (b.min[0] + b.max[0]) / 2, z: b.min[2] - 0.6, y: b.min[1] })).find((p) => Math.hypot(p.x, p.z) > 60);
  s.pos = { ...tree, yaw: 0 };
  let hits = 0;
  while (!/Timber/.test(s.say({ t: 'gather', yaw: 0, axe: true }) || '') && hits < 30) hits++;
  assert.equal(hits + 1, 4);
});
