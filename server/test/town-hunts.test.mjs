// The hunts that townspeople give (F215 and F217, app/game/town-hunts.js): Anhur the Sentinel's in the scarabs' tomb and First Mate Gully's on the pirates' ship.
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
import { wantsKind } from '../src/quests.mjs';

const game = loadGameModules().modules, world = await createWorld({ game, keys: ['lootalulu', 'newisland'], startArea: 'lootalulu' });
const { MAP_PLACES } = game['app/data/npcs.js'], { expForLevel } = game['app/game/inventory.js'], H = game['app/game/town-hunts.js'];
const EARLY = { rotworms: { s: 2, k: {} }, desert: { s: 2, k: {} } };   // P13's two, long paid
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
  const PAID = { ...EARLY, turtles: { s: 2, k: {} } }, inv = { level: 39, data: { townHunts: PAID }, L: {} }, row = () => H.huntRows(inv)[0]?.[1];
  assert.equal(row(), undefined); assert.equal(H.huntStep(inv), null);
  inv.level = 40; assert.match(row(), /^Anhur the Sentinel, the trainer in the pyramid bazaar on Kyra, has a hunt for you. Ask about the scarabs/); assert.equal(H.huntStep(inv), 'Next: a hunt from Anhur the Sentinel'); assert.equal(H.huntStep(inv, 'newisland'), null, 'not before you took it');
  inv.level = 39; inv.data.townHunts = { ...PAID, scarabs: { s: 1, k: { Scarab: 12 } } }; assert.match(row(), /scarabs 12\/50, ancient scarabs 0\/3/); assert.equal(H.huntStep(inv, 'newisland'), 'Hunt · scarabs 12/50'); assert.equal(H.huntStep(inv), 'Next: slay the scarabs on Kyra');
  inv.data.townHunts.scarabs.k.Scarab = 50; assert.equal(H.huntStep(inv, 'newisland'), 'Hunt · ancient scarabs 0/3');
  inv.data.townHunts.scarabs.k['Ancient Scarab'] = 3; assert.match(row(), /^Done\. Go back to Anhur/); assert.equal(H.huntStep(inv, 'newisland'), 'Next: back to Anhur the Sentinel'); assert.equal(H.huntStep(inv), 'Next: back to Anhur the Sentinel');
  inv.data.townHunts.scarabs.s = 2; assert.equal(row(), undefined); assert.equal(H.huntStep(inv), null);
});

test('the way he describes is the way there, and enough scarabs live in the tomb', (t) => {
  const { ctx } = server(t), at = npcsIn(ctx, 'newisland').get(ANHUR), A = world.get('newisland'), door = Object.values(A.meta.caveWays).find((w) => w.link === 'ni-scarab-tombs').a, rats = Object.values(A.meta.caveWays).find((w) => w.link === 'ni-desert-cave').a, by = S.by[0];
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

test('Gully sends you to the pirates\' ship from level 45', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 44), GULLY = 'First Mate Gully', at = npcsIn(ctx, 'newisland').get(GULLY), notes = () => a.got.filter((m) => m.t === 'sys').map((m) => m.text);
  const ask = (w = 'pirate ship') => { a.goTo('newisland', at); a.to(GULLY, { say: 'hi', open: true }); return a.to(GULLY, w); };
  assert.match(ask(), /Come back at level 45/); change(ctx, [a], () => { a.inv.L.exp = expForLevel(45); a.inv.changed(); });
  assert.match(ask(), /10 Corsairs and 5 Buccaneers\. Will you go/); assert.match(a.to(GULLY, 'yes'), /giant turtle, then the turtle ferry, then the boat/);
  a.kill('Pirate Corsair', 9); a.kill('Pirate Marauder'); assert.match(notes().at(-1), /The Pirate Ship: Corsairs 9\/10, Buccaneers 0\/5/); a.kill('Pirate Corsair'); a.got.length = 0; a.kill('Pirate Buccaneer', 5); assert.equal(notes().at(-1), 'That was the last one. Tell First Mate Gully!');
  const gold = a.inv.gold, exp = a.inv.L.exp; assert.match(ask(), /Not a sail in sight/); assert.deepEqual([a.inv.gold - gold, a.inv.L.exp - exp], [3000, 30000]); assert.match(ask(), /as often as you like/); assert.equal(a.inv.L.exp - exp, 30000, 'once');
  // his other business keeps its words
  assert.match(ask('helmet'), /secret/); assert.match(ask('chart'), /deed/); assert.match(ask('sail'), /Sail where/); assert.match(ask('pirates'), /secret/);
});

test('with two hunts at once the corner box shows the one to finish first', () => {
  const inv = { level: 45, data: { townHunts: { scarabs: { s: 1, k: { Scarab: 50, 'Ancient Scarab': 3 } }, ship: { s: 1, k: {} } } }, L: {} };
  assert.equal(H.huntStep(inv, 'newisland'), 'Hunt · Corsairs 0/10'); assert.equal(H.huntStep(inv), 'Next: fight the pirates\' ship off Kyra'); assert.equal(H.huntPlace(inv, 'newisland'), H.TOWN_HUNTS.ship);
  inv.data.townHunts.ship.s = 2; assert.equal(H.huntStep(inv, 'newisland'), 'Next: back to Anhur the Sentinel'); inv.data.townHunts = { ship: { s: 1, k: {} } }; assert.equal(H.huntStep(inv), 'Next: fight the pirates\' ship off Kyra', 'the one you took, not the one you could take');
});

test('Kadir sends you to the graveyard from level 50', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 49), KADIR = 'Kadir the Blade', at = npcsIn(ctx, 'lootalulu').get(KADIR), notes = () => a.got.filter((m) => m.t === 'sys').map((m) => m.text);
  const ask = (w = 'graveyard') => { a.goTo('lootalulu', at); a.to(KADIR, { say: 'hi', open: true }); return a.to(KADIR, w); };
  assert.match(ask(), /Come back at level 50/); change(ctx, [a], () => { a.inv.L.exp = expForLevel(50); a.inv.changed(); });
  assert.match(ask(), /20 skeletons and 10 zombies\. Will you do it/); assert.match(a.to(KADIR, 'yes'), /a hole in the desert/);
  a.kill('Skeleton', 25); a.kill('Zombie', 9); assert.match(notes().at(-1), /The Graveyard: skeletons 20\/20, zombies 9\/10/); a.kill('Zombie'); assert.equal(notes().at(-1), 'That was the last one. Tell Kadir the Blade!');
  const gold = a.inv.gold, exp = a.inv.L.exp; assert.match(ask(), /He rests/); assert.deepEqual([a.inv.gold - gold, a.inv.L.exp - exp], [4000, 40000]); assert.match(ask(), /you know the way/); assert.equal(a.inv.L.exp - exp, 40000, 'once');
  assert.match(ask('training'), /Stand at a station/, 'and he is still a trainer');
});

test('the corner box leads to the hole, and to Kadir from Kyra', () => {
  const code = page.slice(page.indexOf('function townHuntWay() {'), page.indexOf('function mainlandStep() {'));
  const at = (areaKey, x, z, task, y = 5) => new Function('inv', 'areaKey', 'ctrl', 'wayTo', 'wayThere', 'townHuntPlace', 'npcs', 'TRAINERS', `${code}; return stepWay(${JSON.stringify(task)});`)({ data: { townHunts: { graveyard: { s: 1, k: {} } } } }, areaKey, { pos: { x, y, z } }, (p) => `${p.x},${p.z}`, (p) => p.name, H.huntPlace, { list: areaKey === 'newisland' ? [{ name: 'First Mate Gully', x: 61, z: 236 }] : [{ name: 'Kadir the Blade', x: 405, z: 92 }] }, []);
  assert.equal(at('lootalulu', 405, 100, 'Hunt · skeletons 0/20'), ' · 300,218'); assert.equal(at('lootalulu', 430, 300, 'Hunt · skeletons 0/20', 11), '', 'among the graves'); assert.equal(at('lootalulu', 340, 250, 'Hunt · skeletons 0/20', -11), '', 'in the tunnel');
  assert.equal(at('lootalulu', 405, 100, 'Next: back to Kadir the Blade'), ', Kadir the Blade'); assert.equal(at('newisland', 0, 0, 'Next: a hunt from Kadir the Blade'), ' on Lootalulu, by ship from the harbour, First Mate Gully');
});

test('the Quest Log names the next hunt before you may take it, one at a time', () => {
  const inv = { level: 36, data: { townHunts: { ...EARLY, turtles: { s: 2, k: {} } } }, L: {} }, names = () => H.huntRows(inv, true).map((r) => r[0]);
  assert.deepEqual(H.huntRows(inv), [], 'not for somebody who is still at the first missions'); assert.deepEqual(names(), ["The Scarabs' Tomb"]); assert.match(H.huntRows(inv, true)[0][1], /^Reach level 40 \(now 36\), then ask Anhur the Sentinel, .*about the scarabs\.$/);
  inv.level = 40; assert.deepEqual(names(), ["The Scarabs' Tomb", 'The Pirate Ship']); assert.match(H.huntRows(inv, true)[0][1], /has a hunt for you/); assert.equal(H.huntAhead(inv).lvl, 45);
  // Anhur's second one only once his first is paid
  inv.level = 46; inv.data.townHunts = { ...EARLY, turtles: { s: 2 }, ship: { s: 2 }, graveyard: { s: 2 } }; assert.equal(H.huntAhead(inv), null); inv.data.townHunts.scarabs = { s: 2 }; assert.equal(H.huntAhead(inv), H.TOWN_HUNTS.kings);
  inv.level = 60; assert.equal(H.huntAhead(inv), null);
});

test('Anhur\'s second hunt: a hundred scarabs from level 50, after the first is paid', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 50), at = npcsIn(ctx, 'newisland').get(ANHUR);
  const ask = () => { a.goTo('newisland', at); a.to(ANHUR, { say: 'hi', open: true }); return a.to(ANHUR, 'scarabs'); }, level = (n) => change(ctx, [a], () => { a.inv.L.exp = expForLevel(n); a.inv.changed(); });
  const row = () => H.huntRows(a.inv).find(([name]) => name === H.TOWN_HUNTS.kings.name)?.[1];
  assert.match(ask(), /50 scarabs and 3 of the ancient/, 'the first one comes first'); assert.equal(row(), undefined);
  change(ctx, [a], () => { a.inv.data.townHunts = { turtles: { s: 2, k: {} }, scarabs: { s: 2, k: {} }, ship: { s: 2, k: {} } }; a.inv.changed(); }); level(49);
  assert.match(ask(), /again at level 50/); a.to(ANHUR, 'yes'); assert.equal(a.inv.data.townHunts.kings, undefined); assert.equal(H.huntStep(a.inv), null); level(50);
  assert.match(row(), /has a hunt for you. Ask about the scarabs/); assert.equal(H.huntStep(a.inv), 'Next: a hunt from Anhur the Sentinel');
  assert.match(ask(), /Slay 100 scarabs/); assert.match(a.to(ANHUR, 'yes'), /near the mouth/); assert.deepEqual(a.saved().townHunts.kings, { s: 1, k: {} });
  a.kill('Ancient Scarab', 2); a.kill('Scarab', 99); assert.deepEqual([a.inv.data.townHunts.scarabs, a.inv.data.townHunts.kings], [{ s: 2, k: {} }, { s: 1, k: { Scarab: 99 } }]); assert.equal(H.huntStep(a.inv, 'newisland'), 'Hunt · scarabs 99/100');
  a.kill('Scarab'); const gold = a.inv.gold, exp = a.inv.L.exp; assert.match(ask(), /A hundred!/); assert.deepEqual([a.inv.gold - gold, a.inv.L.exp - exp], [4000, 40000]);
  assert.match(ask(), /kings sleep/); assert.equal(a.inv.L.exp - exp, 40000, 'once');
});

test('who can\'t hurt what is hunted is told so: a Druid\'s ice and earth, a Sorcerer\'s fire (F219)', () => {
  const { MONSTERS } = game['app/data/monsters.js'], { PREY } = game['app/game/kitno.js'], immune = (name, ...what) => what.every((e) => MONSTERS[name].immunities.includes(e));
  const druid = Object.values(H.TOWN_HUNTS).filter((h) => h.hunt.some(([name]) => immune(name, 'ice', 'earth')));
  assert.deepEqual(druid.map((h) => h.name), ['The Graveyard'], 'the Zombies');
  for (const h of druid) assert.match(h.way, /do nothing to a zombie.*A Druid needs a friend, or about 90 charges of Great Fireball/);
  assert.ok(immune('Dragon', 'fire') && immune('Dragon Lord', 'fire')); assert.match(PREY.dragon.where, /fire does nothing to them.*fire swords.*lava/);
});

test('F225: Gully sends you after the turtles from level 20, a thornback counts as a tortoise, and it pays once', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 19), GULLY = 'First Mate Gully', at = npcsIn(ctx, 'newisland').get(GULLY), notes = () => a.got.filter((m) => m.t === 'sys').map((m) => m.text);
  const ask = (w = 'turtles') => { a.goTo('newisland', at); a.to(GULLY, { say: 'hi', open: true }); return a.to(GULLY, w); };
  assert.match(ask(), /Come back at level 20/); a.to(GULLY, 'yes'); assert.equal(a.inv.data.townHunts, undefined); change(ctx, [a], () => { a.inv.L.exp = expForLevel(20); a.inv.changed(); });
  assert.match(ask(), /20 tortoises and 10 toads\. Will you go/); assert.match(a.to(GULLY, 'yes'), /ride the giant turtle/);
  a.kill('Tortoise', 15); a.kill('Thornback Tortoise', 4); assert.match(notes().at(-1), /Turtle Trouble: tortoises 19\/20, toads 0\/10/); assert.match(ask(), /Not yet\. So far: tortoises 19\/20/);
  a.area = 'lootalulu'; a.kill('Tortoise'); assert.deepEqual(a.saved().townHunts.turtles.k, { Tortoise: 19 }, 'only on Kyra'); a.area = 'newisland';
  a.kill('Thornback Tortoise', 2); a.kill('Toad', 12); assert.deepEqual(a.saved().townHunts.turtles.k, { Tortoise: 20, Toad: 10 }); assert.equal(notes().at(-1), 'That was the last one. Tell First Mate Gully!');
  const gold = a.inv.gold, exp = a.inv.L.exp; assert.match(ask(), /Nobody has been bitten/); assert.deepEqual([a.inv.gold - gold, a.inv.L.exp - exp], [600, 6000]); assert.match(ask(), /as often as you like/); assert.equal(a.inv.L.exp - exp, 6000, 'once');
  // his other business keeps its words
  assert.match(ask('pirate ship'), /level 45/); assert.match(ask('quest'), /deed/); assert.match(ask('mission'), /deed/); assert.match(ask('island'), /deed/); assert.match(ask('pirates'), /captain's old helmet/);
});

test('F226: with the hunt done the corner box leads home by turtle and boat, not across the sea, and it says no way during a ride', () => {
  const A = world.get('newisland'), code = page.slice(page.indexOf('function townHuntWay() {'), page.indexOf('function mainlandStep() {'));
  const at = (p, task = 'Next: back to First Mate Gully') => new Function('inv', 'areaKey', 'ctrl', 'wayTo', 'wayThere', 'townHuntPlace', 'npcs', 'TRAINERS', `${code}; return stepWay(${JSON.stringify(task)});`)({ data: {} }, 'newisland', { pos: p }, (q) => `${q.x},${q.z}`, (q) => q.name, H.huntPlace, { list: [{ name: 'First Mate Gully', x: 61, z: 236 }] }, []);
  const jump = (x, z) => A.jumps.flatMap((j) => [j, { a: j.b, b: j.a }]).find((j) => Math.hypot(j.a.x - x, j.a.z - z) < 2);
  // from Pirate Island: each step's place is where a ride starts, and it ends where the next step begins
  let p = { x: 400, y: 3, z: 120 }; const names = [];
  for (let i = 0; i < 3; i++) { const [, name, x, z] = at(p).match(/^, first to (.*), (\d+),(-?\d+)$/), j = jump(+x, +z); assert.ok(j, name); names.push(name); p = j.b; }
  assert.deepEqual(names, ['the boat to the turtle islands', 'the turtle ferry', 'the giant turtle']); assert.equal(at(p), ', First Mate Gully');
  // beside the ship at Lootalulu's harbour it doesn't send you back to the harbourmaster
  const L = world.get('lootalulu'), sail = L.world.rook.meta.sails.find((q) => q.area === 'newisland'), there = (p) => new Function('inv', 'areaKey', 'ctrl', 'wayTo', 'wayThere', 'townHuntPlace', 'npcs', 'TRAINERS', `${code}; return stepWay('Next: find First Mate Gully');`)({ data: {} }, 'lootalulu', { pos: p }, () => '', (q) => q.name, H.huntPlace, { list: [{ name: 'Harbourmaster Tobias', x: -84, z: 265 }] }, []);
  assert.equal(there({ x: sail.x, y: 1, z: sail.z }), ' on Kyra, by this ship'); assert.equal(there({ x: -88, y: 4, z: 202 }), ' on Kyra, by ship from the harbour, Harbourmaster Tobias');
  assert.match(page, /if \(!tride\) homeTask \+= stepWay\(homeTask\)/);
});

test('F225: from level 20 the corner box offers the turtles instead of "reach level 25"', () => {
  assert.match(page, /const reach = \(n\) => lv < n && \(hunt \|\| townHuntStep\(inv\) \|\|/);
  const inv = { level: 19, data: { townHunts: { ...EARLY } }, L: {} }; assert.equal(H.huntStep(inv), null); assert.match(H.huntRows(inv, true)[0][1], /^Reach level 20 \(now 19\), then ask First Mate Gully, in Kyra's harbour, about the turtles\.$/);
  inv.level = 20; assert.equal(H.huntStep(inv), 'Next: a hunt from First Mate Gully'); inv.data.townHunts = { turtles: { s: 1, k: {} } }; assert.equal(H.huntStep(inv, 'newisland'), 'Hunt · tortoises 0/20'); assert.equal(H.huntStep(inv), 'Next: thin out the turtles off Kyra');
});

test('L194: the server knows which creatures a player still needs, and asking counts nothing', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 60), wants = (name) => wantsKind(ctx, a, name), set = (f) => { change(ctx, [a], () => { f(a.inv); a.inv.changed(); }); };
  a.area = 'newisland';
  for (const n of ['Scarab', 'Wolf', 'Orc', 'Pirate Marauder']) assert.equal(wants(n), false, n);
  set((inv) => { inv.data.townHunts = { scarabs: { s: 1, k: { Scarab: 49 } }, turtles: { s: 1, k: {} } }; });
  assert.ok(wants('Scarab') && wants('Ancient Scarab') && wants('Thornback Tortoise')); assert.equal(inventoryOf(ctx, a).data.townHunts.scarabs.k.Scarab, 49); a.kill('Scarab'); assert.equal(wants('Scarab'), false, 'has them all');
  a.area = 'lootalulu'; assert.equal(wants('Ancient Scarab'), false, 'counts only on Kyra'); a.area = 'newisland';
  set((inv) => { inv.data.kitno = { m: 1, active: true, count: { wolf: 9 } }; }); assert.ok(wants('Wolf')); assert.equal(a.inv.data.kitno.count.wolf, 9);
  set((inv) => { inv.data.kitno.active = false; inv.data.oldHelmet = { s: 1, k: {} }; inv.L.quests = { addons: { done: [], on: ':helmet', n: 9 } }; }); assert.equal(wants('Wolf'), false);
  assert.ok(wants('Pirate Marauder') && wants('Orc')); assert.equal(a.inv.L.quests.addons.n, 9); assert.deepEqual(a.inv.data.oldHelmet.k, {});
});

test('P13: Anhur sends you to the rotworm cave from level 16, Kadir clears the desert road from 18, and each pays once', (t) => {
  const { ctx, player } = server(t), KADIR = 'Kadir the Blade';
  for (const [id, who, area, word, lvl, kills, gold, exp, want, paid] of [
    ['rotworms', ANHUR, 'newisland', 'rotworms', 16, [['Rotworm', 30]], 350, 3500, /Kill 30 of them before my towers sink\. Will you go\?/, /my towers stand/],
    ['desert', KADIR, 'lootalulu', 'desert', 18, [['Scorpion', 15], ['Hyaena', 15]], 450, 4500, /Kill 15 of each\. Will you go\?/, /first caravan/]]) {
    const a = player(`Tess ${word}`, lvl - 1), at = npcsIn(ctx, area).get(who), other = area === 'lootalulu' ? 'newisland' : 'lootalulu', notes = () => a.got.filter((m) => m.t === 'sys').map((m) => m.text);
    const ask = (w = word) => { a.goTo(area, at); a.to(who, { say: 'hi', open: true }); return a.to(who, w); }, k = () => a.saved().townHunts[id].k;
    assert.match(ask(), new RegExp(`Come back at level ${lvl}`)); a.to(who, 'yes'); assert.equal(a.inv.data.townHunts, undefined, 'a yes takes nothing');
    change(ctx, [a], () => { a.inv.L.exp = expForLevel(lvl); a.inv.changed(); });
    assert.match(ask(), want); assert.match(a.to(who, 'no'), /\w/); assert.equal(a.inv.data.townHunts, undefined, 'nor does a no');
    ask(); assert.equal(a.to(who, 'yes'), H.TOWN_HUNTS[id].way, 'the whole way, not cut off'); assert.deepEqual(a.saved().townHunts, { [id]: { s: 1, k: {} } });
    for (const [name] of kills) { assert.ok(wantsKind(ctx, a, name)); a.area = other; a.kill(name); a.area = area; } assert.deepEqual(k(), {}, 'only on its own island');
    for (const [name, n] of kills) a.kill(name, n - 1); assert.match(ask(), /^Not yet\. So far: /);
    a.got.length = 0; for (const [name] of kills) a.kill(name, 2); assert.equal(notes().at(-1), `That was the last one. Tell ${who}!`); assert.deepEqual(k(), Object.fromEntries(kills), 'no more than asked for');
    const g = a.inv.gold, e = a.inv.L.exp; assert.match(ask(), paid); assert.deepEqual([a.inv.gold - g, a.inv.L.exp - e], [gold, exp]); assert.equal(a.saved().townHunts[id].s, 2);
    assert.match(ask(), /as often as you like/); assert.equal(a.inv.L.exp - e, exp, 'once'); assert.match(ask('training'), /Stand at a station/, 'and still a trainer');
  }
});

test('P13: whoever never did the early two gets the later ones at once, and "hunt" means the one that is next', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 50), KADIR = 'Kadir the Blade', ask = (who, w) => { const area = who === ANHUR ? 'newisland' : 'lootalulu'; a.goTo(area, npcsIn(ctx, area).get(who)); a.to(who, { say: 'hi', open: true }); return a.to(who, w); };
  assert.match(ask(ANHUR, 'scarabs'), /Slay 50 scarabs/); assert.match(ask(KADIR, 'graveyard'), /20 skeletons and 10 zombies/); assert.match(ask(ANHUR, 'hunt'), /Kill 30 of them/); assert.match(ask(KADIR, 'hunt'), /Kill 15 of each/);
  assert.ok(a.last.choices.includes('desert') && !a.last.choices.includes('hunt'), 'no button that says the same twice');
  a.to(KADIR, 'yes'); assert.deepEqual(a.saved().townHunts, { desert: { s: 1, k: {} } });
  const set = (h) => change(ctx, [a], () => { a.inv.data.townHunts = h; a.inv.changed(); });
  set({ ...EARLY }); assert.match(ask(ANHUR, 'hunt'), /Slay 50 scarabs/); a.to(ANHUR, 'yes'); assert.equal(a.saved().townHunts.scarabs.s, 1); assert.match(ask(KADIR, 'hunt'), /20 skeletons/);
  set({ scarabs: { s: 1, k: { Scarab: 50, 'Ancient Scarab': 3 } }, rotworms: { s: 1, k: {} } }); assert.match(ask(ANHUR, 'hunt'), /The kings sleep again/, 'the reward first'); assert.match(ask(ANHUR, 'hunt'), /^Not yet\. So far: rotworms 0\/30/);
  set({ ...EARLY, scarabs: { s: 2, k: {} }, kings: { s: 2, k: {} } }); assert.match(ask(ANHUR, 'hunt'), /The kings sleep, and so do I/);
});

test('P13: the corner box offers them from 16 and 18 until 25, and never before what comes later', () => {
  const step = (level, townHunts = {}) => H.huntStep({ level, data: { townHunts }, L: {} }), paid = { s: 2, k: {} };
  assert.equal(step(15), null); assert.equal(step(16), 'Next: a hunt from Anhur the Sentinel'); assert.equal(step(17, { rotworms: paid }), null); assert.equal(step(18, { rotworms: paid }), 'Next: a hunt from Kadir the Blade');
  assert.equal(step(20), 'Next: a hunt from First Mate Gully'); assert.equal(step(24, { turtles: paid }), 'Next: a hunt from Anhur the Sentinel'); assert.equal(step(25, { turtles: paid }), null); assert.equal(step(40, { turtles: paid, scarabs: paid }), null);
  assert.equal(step(30, { turtles: paid, desert: { s: 1, k: {} } }), 'Next: clear the desert road on Lootalulu', 'one you have taken stays');
  const rows = H.huntRows({ level: 30, data: { townHunts: { turtles: paid } }, L: {} }).map((r) => r[0]); assert.deepEqual(rows, ['The Rotworm Cave', 'The Desert Road'], 'and the Quest Log still has them');
  assert.equal(H.huntAhead({ level: 12, data: {}, L: {} }), H.TOWN_HUNTS.rotworms);
});

test('P13: the box leads round the north to the rotworm cave and back, wide of every dragon, and straight to the desert', () => {
  const code = page.slice(page.indexOf('function townHuntWay() {'), page.indexOf('function mainlandStep() {')), A = world.get('newisland'), Q = H.TOWN_HUNTS.rotworms, who = { name: ANHUR, x: -252, z: -17 };
  const box = (areaKey, id, task, x, z, y = 5) => new Function('inv', 'areaKey', 'ctrl', 'wayTo', 'wayThere', 'townHuntPlace', 'npcs', 'TRAINERS', `${code}; return stepWay(${JSON.stringify(task)});`)({ data: { townHunts: { [id]: { s: 1, k: {} } } } }, areaKey, { pos: { x, y, z } }, (p) => `${p.x},${p.z}`, (p) => `${p.x},${p.z}`, H.huntPlace, { list: [who] }, []);
  const dragons = game['app/game/map-spawns.js'].mapSpawnList({ areaKey: 'newisland', ...A }).filter((s) => /Dragon/.test(s.type)); assert.ok(dragons.length >= 3);
  const go = (from, task, to) => { const names = []; let p = from; for (let i = 0; i < 6; i++) { const m = box('newisland', 'rotworms', task, p.x, p.z).match(/(-?[\d.]+),(-?[\d.]+)$/); assert.ok(m, `${p.x}, ${p.z}`); const q = { x: +m[1], z: +m[2] }; names.push(`${q.x},${q.z}`);
    const L = Math.hypot(q.x - p.x, q.z - p.z); for (let d = 0; d <= L; d += 2) for (const s of dragons) assert.ok(Math.hypot(p.x + (q.x - p.x) * d / L - s.pos[0], p.z + (q.z - p.z) * d / L - s.pos[2]) > 60, `a dragon ${s.pos}`);
    p = q; if (Math.hypot(p.x - to.x, p.z - to.z) < 1) return names; } assert.fail(names.join(' ')); };
  assert.deepEqual(go(who, 'Hunt · rotworms 0/30', Q), ['-214,-196', '-510,-232', '-536,-192', '-545.7,140.6']); assert.deepEqual(go({ x: -546, z: 142 }, `Next: back to ${ANHUR}`, who), ['-536,-192', '-510,-232', '-214,-196', '-252,-17']);
  // L238: straight south from the corner was right past the mouth of the scarabs' tomb, and a level 16 lost 219 health to them on one walk
  const T = H.TOWN_HUNTS.scarabs, legs = [[-510, -232], [-536, -192], [Q.x, Q.z]]; for (let i = 0; i < 2; i++) for (let k = 0; k <= 1; k += 0.01) assert.ok(Math.hypot(legs[i][0] + (legs[i + 1][0] - legs[i][0]) * k - T.x, legs[i][1] + (legs[i + 1][1] - legs[i][1]) * k - T.z) > 20, 'wide of the tomb');
  assert.ok(A.world.terrainHeight(-536, -192) > 0.5, 'dry land');
  assert.equal(go({ x: 62, z: 237 }, 'Hunt · rotworms 0/30', Q)[0], '-226,-22', 'from the harbour by the bazaar'); assert.equal(box('newisland', 'rotworms', 'Hunt · rotworms 0/30', -540, 120, -7), '', 'in the cave');
  assert.equal(box('lootalulu', 'desert', 'Hunt · scorpions 0/15', 405, 95), ' · 262,135'); assert.equal(box('lootalulu', 'desert', 'Hunt · scorpions 0/15', 270, 112), '', 'there');
});
