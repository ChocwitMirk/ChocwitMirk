// The helmet of the deep (F161): Captain Seahorse sells it at Lootalulu's harbour and never sails anybody from there, and First Mate Gully's
// quest for the captain's old one, on the server with the game's own words.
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
import { walk } from './reachable.mjs';

const game = loadGameModules().modules, world = await createWorld({ game, keys: ['lootalulu', 'newisland', 'island'], startArea: 'lootalulu' });
const { NPCS, npcDef } = game['app/data/npcs.js'], { expForLevel } = game['app/game/inventory.js'], H = game['app/game/old-helmet.js'];
const CAP = 'Captain Seahorse', GULLY = 'First Mate Gully', HELMET = 5461;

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
    s.press = () => { s.got.length = 0; buttons.hq(s, { t: 'hq', act: 'helmet' }, ctx); return s.got.filter((m) => m.t === 'sys').at(-1)?.text; };
    s.kill = (what, n = 1) => { for (let i = 0; i < n; i++) ctx.emit('creature:death', { def: { name: what } }, s); };
    s.saved = () => db.characters.byId(id).data.inv;
    return s;
  };
  return { ctx, player };
}

test('at Lootalulu\'s harbour the captain has no trip to offer, whatever you say', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 40), at = npcsIn(ctx, 'lootalulu').get(CAP);
  assert.ok(Math.hypot(at.x + 92, at.z - 270) < 5 && at.y > 0, JSON.stringify(at));
  const def = npcDef(CAP, 'lootalulu'), all = [], collect = (ks) => { for (const k of ks || []) { all.push(k); collect(k.children); } };
  assert.notEqual(def, NPCS[CAP]);
  collect(def.keywords);
  for (const k of all) assert.ok(!['passage', 'travel'].includes(k.action) && !k.route, `he sails: ${k.keywords}`);
  a.goTo('lootalulu', at);
  // every word he knows here or at the helm of his boat, each with a yes and another yes
  collect(NPCS[CAP].keywords);
  const words = new Set([...all.flatMap((k) => k.keywords), 'home', 'home island', 'hunting island', 'mainland', 'sail home', 'take me back to the home island']);
  words.delete('yes');
  for (const w of words) for (const say of [{ say: 'hi', open: true }, w, 'yes', 'yes']) {
    a.to(CAP, say);
    for (const m of a.got) assert.equal(m.sail, undefined, `${w}: he sails to ${m.sail}`);
    assert.equal(a.area, 'lootalulu');
  }
  assert.doesNotMatch(a.to(CAP, { say: 'hi', open: true }), /Home Island|Hunting Island|a gift/);
  assert.match(a.to(CAP, 'home'), /I sail nobody anywhere from here/);
  // at the helm he still sails
  assert.equal(npcDef(CAP, 'island'), NPCS[CAP]);
  assert.ok(NPCS[CAP].keywords.some((k) => k.route === 'home'));
});

test('he sells the helmet of the deep there for 100,000 gold, and not on the starter islands', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 12);
  a.goTo('lootalulu', npcsIn(ctx, 'lootalulu').get(CAP));
  a.to(CAP, 'hi'); a.to(CAP, 'shop');
  assert.deepEqual(a.last.trade.buy, [{ item: HELMET, n: 1, price: 100000 }]);
  a.inv.addGold(99999);
  assert.match(a.to(CAP, { buy: { item: HELMET } }), /don't have enough gold/);
  a.inv.addGold(100001);
  a.to(CAP, { buy: { item: HELMET } });
  assert.deepEqual([a.inv.gold, a.inv.L.bag.filter((i) => i === HELMET).length], [100000, 1]);
  assert.match(a.to(CAP, 'helmet'), /100,000 gold\?.*half your speed/); a.to(CAP, 'yes');
  assert.deepEqual([a.inv.gold, a.saved().legends.knight.bag.filter((i) => i === HELMET).length], [0, 2]);
  assert.match(a.to(CAP, 'quest'), /ask Gully about the helmet/);
  assert.ok(!NPCS[CAP].shopList.some((r) => r.item === HELMET));
  a.goTo('island', npcsIn(ctx, 'island').get(CAP));
  a.to(CAP, 'hi');
  assert.match(a.to(CAP, { buy: { item: HELMET } }), /doesn't trade that/);
});

test('he tells you the right way to dive', () => {
  for (const [key, harbour, east] of [['lootalulu', -88, true], ['newisland', 71, false]]) {
    const [reef] = world.get(key).meta.diveAreas, off = reef.x - harbour;
    assert.ok(off > 0 === east && Math.abs(Math.abs(off) - 260) < 10, `${key} ${off}`);
  }
});

test('The Captain\'s Old Helmet, from Gully\'s secret to his thanks', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 29), S = () => a.inv.data.oldHelmet?.s || 0, gully = npcsIn(ctx, 'newisland').get(GULLY);
  const level = (n) => change(ctx, [a], () => { a.inv.L.exp = expForLevel(n); a.inv.changed(); });
  const ask = (w = 'helmet') => { a.goTo('newisland', gully); a.to(GULLY, { say: 'hi', open: true }); return a.to(GULLY, w); };
  assert.match(ask(), /Come back at level 30/); a.to(GULLY, 'yes'); assert.equal(S(), 0);
  level(30);
  a.inv.L.homeQuest = { step: 3 };
  assert.match(ask(), /First my sea chart/); a.to(GULLY, 'yes'); assert.equal(S(), 0);
  delete a.inv.L.homeQuest;
  a.kill('Pirate Marauder'); assert.equal(S(), 0, 'nothing counts before you say yes');
  const { x, z } = H.OLD_HELMET, chest = world.standSpot('newisland', x, z, { maxR: 6 });
  a.goTo('newisland', chest); assert.match(a.press(), /no chest for you/);
  assert.match(ask(), /Will you go\?/); a.to(GULLY, 'no'); assert.equal(S(), 0);
  ask(); assert.match(a.to(GULLY, 'yes'), /15 Marauders and 10 Cutthroats.*giant turtle.*turtle ferry.*boat to Pirate Island/); assert.equal(S(), 1);

  a.goTo('newisland', chest);
  assert.match(a.press(), /pirates are watching this chest\. Marauders 0\/15, Cutthroats 0\/10/);
  a.kill('Pirate Marauder', 20); a.kill('Pirate Corsair', 9); a.kill('Pirate Cutthroat', 9);
  assert.match(a.press(), /Marauders 15\/15, Cutthroats 9\/10/);
  assert.match(ask(), /Cutthroats 9\/10/);
  a.area = 'homestead'; a.kill('Pirate Cutthroat'); a.area = 'newisland';
  assert.equal(a.inv.data.oldHelmet.k['Pirate Cutthroat'], 9, 'not the smugglers on Settler\'s Isle');
  a.got.length = 0; a.kill('Pirate Cutthroat');
  assert.match(a.got.find((m) => m.t === 'sys').text, /Open the chest between their tents/);
  a.goTo('newisland', { ...chest, x: chest.x + 5 }); assert.match(a.press(), /no chest for you/, 'too far');
  a.goTo('newisland', chest);
  assert.match(a.press(), /old helmet of the deep/);
  const mine = () => a.inv.L.bag.filter((i) => i === HELMET).length;
  assert.deepEqual([S(), mine()], [2, 1]);
  assert.match(a.press(), /no chest for you/); assert.equal(mine(), 1, 'one helmet');
  const xp = a.inv.L.exp;
  assert.match(ask(), /Keep it\. The captain has bought a new one/);
  assert.deepEqual([S(), a.inv.L.exp - xp], [3, 3000]);
  ask(); a.to(GULLY, 'yes'); assert.deepEqual([S(), a.inv.L.exp - xp, mine()], [3, 3000, 1], 'once');
  assert.equal(a.saved().oldHelmet.s, 3, 'saved');
});

test('a full backpack sends the helmet to your chest, and a friend\'s kill counts when the server knows the party', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 30), b = player('Ben', 30);
  const { x, z } = H.OLD_HELMET, chest = world.standSpot('newisland', x, z, { maxR: 6 });
  for (const s of [a, b]) { s.goTo('newisland', chest); change(ctx, [s], () => { s.inv.data.oldHelmet = { s: 1, k: {} }; s.inv.changed(); }); }
  ctx.questers = () => [a, b];
  a.kill('Pirate Marauder', 15); a.kill('Pirate Cutthroat', 10);
  assert.ok(H.helmetReady(a.inv) && H.helmetReady(b.inv));
  while (b.inv.give(2400, 1));
  assert.match(b.press(), /went to your chest/);
  assert.ok(b.saved().chest.includes(HELMET) && !b.inv.L.bag.includes(HELMET));
});

test('the Quest Log and the corner box say the next thing to do', () => {
  const inv = { level: 29, data: {}, L: {} }, row = () => H.helmetRow(inv)?.[1], step = () => H.helmetStep(inv);
  assert.equal(row(), undefined);
  inv.level = 30; assert.match(row(), /Ask him about the helmet/); assert.equal(step(), null);
  inv.L.homeQuest = { step: 3 }; assert.equal(row(), undefined);
  inv.data.oldHelmet = { s: 1, k: { 'Pirate Marauder': 4 } };
  assert.match(row(), /Marauders 4\/15, Cutthroats 0\/10/); assert.equal(step(), 'Pirates · Marauders 4/15, Cutthroats 0/10');
  inv.data.oldHelmet.k = { 'Pirate Marauder': 15, 'Pirate Cutthroat': 10 }; assert.match(row(), /Open the chest/); assert.equal(step(), "Next: open the pirates' chest");
  inv.data.oldHelmet.s = 2; assert.match(row(), /Tell First Mate Gully/); assert.equal(step(), 'Next: tell First Mate Gully');
  inv.data.oldHelmet.s = 3; assert.equal(row(), undefined); assert.equal(step(), null);
});

test('you can walk to the captain and to the pirates\' chest', () => {
  const { near } = walk(world, game, 'newisland'), { x, z } = H.OLD_HELMET, c = world.standSpot('newisland', x, z, { maxR: 6 });
  assert.ok(near(c.x, c.z, c.y, 1.8));
  // L198: six stand in the camp and 25 are wanted, so Gully names the four at the south end too
  const row = H.helmetRow({ level: 30, L: {}, data: { oldHelmet: { s: 1, k: {} } } })[2];
  assert.match(row, /south end of the island, 170 metres from the camp: two more Marauders keep to the west side and two more Cutthroats to the east side/);
  for (const [type, side] of [['Pirate Marauder', -1], ['Pirate Cutthroat', 1]]) {
    const far = game['app/game/map-spawns.js'].mapSpawnList({ areaKey: 'newisland', ...world.get('newisland') }).filter((s) => s.type === type && Math.hypot(s.pos[0] - x, s.pos[2] - z) > 60);
    assert.deepEqual(far.map((s) => s.count), [2], type); const [[fx, fy, fz]] = far.map((s) => s.pos);
    assert.ok(Math.abs(Math.hypot(fx - x, fz - z) - 170) <= 10 && fz - z > 140 && (fx - x) * side > 50, type); assert.ok(near(fx, fz, fy, 3), `you can walk to the ${type}`);
  }
});

test('online every quest button asks for its own thing', () => {
  const act = /t: 'hq', act: (c\.act .*) \}, \(text, kind\)/.exec(fs.readFileSync(GAME_PAGE, 'utf8'))[1], ask = new Function('c', 'areaKey', `return ${act};`);
  assert.equal(ask({ act: 'helmet', label: "Open the pirates' chest" }, 'newisland'), 'helmet');
  assert.equal(ask({ label: 'Open the chest' }, 'newisland'), 'chart');
  assert.equal(ask({ label: 'Light the lighthouse' }, 'homestead'), 'light');
  assert.equal(ask({ label: 'Open the old chest' }, 'homestead'), 'cave');
});

test('the way Gully describes is the way there: 500 metres north to the giant turtle (F169)', (t) => {
  const { ctx } = server(t), { meta } = world.get('newisland'), at = npcsIn(ctx, 'newisland').get(GULLY), pier = meta.ferries.find((f) => /giant turtle to/.test(f.label));
  assert.match(H.helmetRow({ level: 30, L: {}, data: { oldHelmet: { s: 1, k: {} } } })[2], /Walk 500 metres north from Gully to the long pier/);
  assert.ok(Math.abs((at.z - pier.z) - 500) <= 30 && Math.abs(at.x - pier.x) <= 50, `${at.x - pier.x}, ${at.z - pier.z}`);
});
