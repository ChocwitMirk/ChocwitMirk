import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { check, checkServer } from '../shared/protocol.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { createWorld } from '../src/world/index.mjs';
import { openInventory } from '../src/characters.mjs';
import { becomeClass, change, inventoryOf, tick as sendItems } from '../src/inventory.mjs';
import { deathLosses } from '../src/combat.mjs';
import { messages, HALLS, npcsIn, ORACLES, start, STANDING, tick } from '../src/npcs.mjs';
import { start as startQuests } from '../src/quests.mjs';
import { hqState, hqTalk } from '../src/hq.mjs';

const game = loadGameModules().modules, world = await createWorld({ game, keys: ['island', 'lootalulu'] }), kyra = await createWorld({ game, keys: ['newisland'] });
const { NPCS } = game['app/data/npcs.js'], { itemById } = game['app/game/inventory.js'];

function server(t) {
  const errors = [], log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e && e.stack}`) }, db = openDb(':memory:');
  const ctx = { db, game, world, players: new Map(), config: { world: { start_area: 'rookgaard' } }, tick: { n: 0 }, log, ...createEvents(log) };
  start(ctx);
  t.after(() => { assert.deepEqual(errors, []); return db.close(); });
  const player = (name, gold = 0) => {
    const account = db.accounts.create({ name, passHash: 'x' }), data = { inv: {} };
    openInventory(ctx, data.inv, 'knight').L.exp = 4200;
    const { id } = db.characters.create({ accountId: account.id, name, vocation: 'knight', level: 8, xp: 4200, area: 'rookgaard', ...world.spawnPoint(), hp: 100, mana: 10, look: {}, data });
    const s = { account, character: db.characters.byId(id), area: 'rookgaard', pos: world.spawnPoint(), sees: new Set(), got: [], send(m) { const r = checkServer(m); assert.ok(r.ok, r.error); s.got.push(structuredClone(m)); } };
    ctx.players.set(id, s);
    s.inv = inventoryOf(ctx, s);
    s.inv.L.equip.pack = 1988;
    if (gold) s.inv.addGold(gold);
    change(ctx, [s], () => {});
    s.goTo = (npc, away = 1) => { const p = npcsIn(ctx, 'rookgaard').get(npc); s.pos = { ...p, x: p.x + away }; };
    /** say or trade; the answer's words, or the refusal */
    s.to = (npc, what) => {
      const r = check({ t: 'npc', npc, ...(typeof what === 'string' ? { say: what } : what) });
      assert.ok(r.ok, r.error);
      s.got.length = 0;
      messages.npc(s, r.msg, ctx);
      s.last = s.got.at(-1);
      return s.last?.text;
    };
    s.saved = () => db.characters.byId(id).data.inv;
    return s;
  };
  // the limit on talking counts real time; tests talk faster
  const real = Date.now;
  let skip = 0;
  Date.now = () => real() + (skip += 300);
  t.after(() => { Date.now = real; });
  return { ctx, player };
}

test('everyone stands where the game puts them', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  for (const [name, x, z, maxR] of STANDING.rookgaard) {
    assert.ok(Object.hasOwn(NPCS, name), name);
    if (page.includes(`['${name}', ${x}, ${z}, `) && ['Pickle', 'Fickle'].includes(name)) continue;      // in a list of two there
    const there = name === 'Captain Seahorse' ? `rookgaard: { x: ${x}, z: ${z},`
      : maxR ? new RegExp(`placed\\.has\\('${name}'\\)\\) \\{ const \\w+ = findStandSpot\\(world, ${x}, ${z}, \\{ area: key, maxR: ${maxR} \\}\\)`) : `npcs.spawn('${name}', ${x}, ${z},`;
    assert.ok(typeof there === 'string' ? page.includes(there) : there.test(page), `the game moved ${name}: update STANDING in src/npcs.mjs`);
  }
});

test('the people of the dwarven halls stand on their floor, and the shops by the depot are there', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), all = npcsIn({ world, game }, 'lootalulu');
  for (const [name, x, z, y] of HALLS.lootalulu) {
    assert.ok(page.includes(`['${name}', ${x}, ${z}, ${y}, `), `the game moved ${name}: update HALLS in src/npcs.mjs`);
    const at = all.get(name);
    assert.ok(at && Math.hypot(at.x - x, at.z - z) <= 4.5 && Math.abs(at.y - y) < 2, `${name} ${JSON.stringify(at)}`);
  }
  assert.equal(HALLS.lootalulu.length, /const KAZ_NPCS = \[\n([^;]+)\];/.exec(page)[1].trim().split('\n').length, 'someone new in the halls');
  for (const name of ['Pickle', 'Fickle']) assert.ok(all.get(name).y > 0, name);
  for (const [name, x, z] of STANDING.lootalulu.filter(([n]) => ['Farmer John', 'Cipfried', 'Professor Nullius'].includes(n))) {
    assert.ok(page.includes(`['${name}', ${x}, ${z}, `), `the game moved ${name}: update STANDING in src/npcs.mjs`);
    const at = all.get(name);
    assert.ok(Math.hypot(at.x - x, at.z - z) < 1 && Math.abs(at.y - 6) < 1 && world.inSafeZone('lootalulu', at.x, at.z), `${name} ${JSON.stringify(at)}`);
  }
});

test('the Oracle and the catalog on the starter island answer, and every statue is one of the game\'s', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  for (const [area, spots] of Object.entries(ORACLES)) for (const [x, z] of spots) assert.match(page, new RegExp(`\\['${area}', .+, ${x}, ${z}, `), `${area} ${x} ${z}`);
  for (const [name] of STANDING.island) assert.ok(Object.hasOwn(NPCS, name), name);
});

test('talking: hi first, only close by, bye ends it, and walking away too', (t) => {
  const { ctx, player } = server(t), a = player('Anna');
  assert.match(a.to('Nobody', 'hi'), /Go closer/);
  a.goTo('Xodet', 4);
  assert.match(a.to('Xodet', 'hi'), /Go closer/);
  a.goTo('Xodet');
  assert.equal(a.to('Xodet', 'job'), undefined, 'no answer before hi');
  assert.match(a.to('Xodet', 'hi'), /Anna/);
  assert.ok(a.last.choices.includes('bye'));
  assert.match(a.to('Xodet', 'hello'), /already talking/);
  a.to('Xodet', 'bye');
  assert.equal(a.last.end, true);
  a.to('Xodet', 'hi');
  a.goTo('Xodet', 7);
  a.got.length = 0; ctx.tick.n = 5; tick(ctx);
  assert.equal(a.got[0].end, true);
});

test('a talk you closed and open again starts over, with its first question', (t) => {
  const { ctx, player } = server(t), a = player('Anna'), at = npcsIn(ctx, 'island').get('Captain Seahorse');
  a.area = 'island'; a.pos = { ...at, x: at.x + 1 };
  change(ctx, [a], () => { a.inv.data.voyageQuest = { rats: 3, completed: false }; a.inv.give(2666, 5); });
  a.to('Captain Seahorse', 'hi');
  assert.match(a.to('Captain Seahorse', 'hi'), /already talking to you/, 'typed again');
  assert.match(a.to('Captain Seahorse', { say: 'hi', open: true }), /Want to sail to the Hunting Island/);
  a.to('Captain Seahorse', 'yes');
  assert.equal(a.last.sail, 'hunt', 'his yes counts');
});

test('"Say yes when you want to sail" is a question: his supplies answer takes a yes (F53)', (t) => {
  const { ctx, player } = server(t), a = player('Anna'), CAP = 'Captain Seahorse', at = npcsIn(ctx, 'island').get(CAP);
  startQuests(ctx);
  a.area = 'island'; a.pos = { ...at, x: at.x + 1 };
  a.to(CAP, 'hi');
  assert.match(a.to(CAP, 'supplies'), /kill 3 rats \(0\/3\)/);
  assert.ok(!a.last.choices.includes('yes') && !a.last.asks, 'nothing to say yes to yet');
  a.to(CAP, 'yes'); assert.equal(a.last.sail, undefined);
  change(ctx, [a], () => { a.inv.data.voyageQuest = { rats: 3, completed: false }; a.inv.give(2666, 5); });
  assert.match(a.to(CAP, 'supplies'), /Say yes when you want to sail/);
  assert.ok(a.last.choices.includes('yes') && a.last.choices.includes('no'), 'with buttons');
  assert.equal(a.last.asks, true, 'and the page is told, for the controller (F171)');
  assert.match(a.to(CAP, 'no'), /when you're ready/); assert.equal(a.last.asks, undefined);
  a.to(CAP, 'supplies'); a.to(CAP, 'yes');
  assert.deepEqual([a.last.sail, a.last.end], ['hunt', true]);
});

test('Harbourmaster Tobias knows the ship to Kyra (F53)', (t) => {
  const { ctx, player } = server(t), a = player('Anna'), TOB = 'Harbourmaster Tobias', at = npcsIn(ctx, 'lootalulu').get(TOB);
  ctx.npcInfo = (s, name, topic) => (topic.startsWith('hq-') ? hqTalk(ctx, s, name, topic) : null);
  a.area = 'lootalulu'; a.pos = { ...at, x: at.x + 1 };
  a.to(TOB, 'hi');
  assert.equal(a.last.choices.filter((c) => c === 'kyra').length, 1, 'a button of its own');
  for (const say of ['kyra', 'sail to kyra', 'ship to kyra']) assert.match(a.to(TOB, say), /^Kyra\? The big ship at the end of the pier sails there/, say);
  assert.match(a.to(TOB, 'ship'), /ship at the end of the pier sails to Kyra/);
  assert.match(a.to(TOB, 'sail'), /ship at the end of the pier sails to Kyra\. Settler's Isle\? Nobody can find it/);
  // the ship is where he says: near him, and it goes to Kyra
  const ship = world.get('lootalulu').meta.sails.find((s) => s.area === 'newisland');
  assert.ok(ship && Math.hypot(ship.x - at.x, ship.z - at.z) < 60, 'the ship lies by him');
  // once the island is yours, 'sail' still means Settler's Isle, and 'kyra' the ship
  change(ctx, [a], () => { hqState(a.inv).step = 5; });
  assert.match(a.to(TOB, 'sail'), /^To Settler's Isle\?/);
  assert.match(a.to(TOB, 'no'), /big ship to Kyra/);
  assert.match(a.to(TOB, 'kyra'), /^Kyra\?/);
  assert.match(a.to(TOB, "a ship to settler's isle"), /^To Settler's Isle\?/);
});

test('the captain hears you from the end of the dock, and sells a torch (L43)', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 10), island = ctx.world.get('island').world;
  a.area = 'island';
  const docks = island.boxes.filter((b) => b.tag === 'dock');
  assert.equal(docks.length, 2);
  for (const [i, D] of docks.entries()) {
    // the end by the boat: the far side of the island's dock, the near side of the Hunting Island's
    const end = i ? D.min[2] + 0.5 : D.max[2] - 0.5;
    for (const x of [(D.min[0] + D.max[0]) / 2, D.max[0] - 0.3]) {
      a.pos = { x, y: D.max[1], z: end };
      a.to('Captain Seahorse', { say: 'hi', open: true });
      assert.ok(a.last.choices?.length, `dock ${i}, ${x}: ${a.last.text}`);
    }
  }
  a.to('Captain Seahorse', { buy: { item: 2050 } });
  assert.equal(a.inv.bagIndex(2050) >= 0, true); assert.equal(a.inv.gold, 8);
  // the boat takes you from wherever he still hears you
  const at = npcsIn(ctx, 'island').get('Captain Seahorse'), boat = ctx.world.get('island').jumps.find((j) => j.boat === 'hunt');
  a.pos = { x: at.x - 9.2, y: at.y, z: at.z }; a.got.length = 0; ctx.tick.n = 5; tick(ctx); assert.equal(a.got.length, 0, 'still talking');
  assert.ok(ctx.world.way('island', a.pos, boat.b), 'and he can sail');
  a.pos = { ...a.pos, x: at.x - 9.5 }; tick(ctx); assert.equal(a.got[0].end, true, 'too far');
  a.pos = { ...a.pos, x: at.x - 8 }; assert.match(a.to('Captain Seahorse', 'hi'), /Go closer/);
});

test('the two shops the page names sell torches, and nobody buys them back', () => {
  for (const [name, n] of Object.entries(NPCS)) for (const r of n.sellList || []) assert.ok(r.item !== 2050, name);
  for (const name of ['Captain Seahorse', 'Fickle']) assert.ok(NPCS[name].shopList.some((r) => r.item === 2050 && r.price === 2), name);
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  assert.match(page, /Captain Seahorse sells them at his boat/); assert.match(page, /Fickle in the dwarven city sells them/);
});

test('two players talk to the same NPC without mixing up', (t) => {
  const { player } = server(t), a = player('Anna', 500), b = player('Bertil', 500);
  for (const p of [a, b]) { p.goTo('Paulie'); p.to('Paulie', 'hi'); }
  a.to('Paulie', 'deposit 100');
  b.to('Paulie', 'deposit 400');
  a.to('Paulie', 'yes');
  assert.deepEqual([a.inv.bank, a.inv.gold, b.inv.bank, b.inv.gold], [100, 400, 0, 500]);
});

test('the bank: money moves, is saved, and none is made', (t) => {
  const { player } = server(t), a = player('Anna', 1000), total = () => a.inv.gold + a.inv.bank;
  a.goTo('Paulie'); a.to('Paulie', 'hi');
  assert.match(a.to('Paulie', 'deposit 5000'), /not have enough/);
  for (const line of ['deposit -5', 'yes', 'deposit 0', 'yes', 'withdraw 1kk', 'yes', 'deposit 600', 'yes', 'yes', 'withdraw 250', 'yes', 'yes', 'change gold', 'all', 'yes', 'change platinum', 'gold', '1', 'yes', 'yes']) {
    a.to('Paulie', line);
    assert.equal(total(), 1000, line);
  }
  assert.equal(a.inv.bank, 355, '"deposit -5" is read as 5, as in the game');
  assert.equal(a.saved().legends.knight.bank ?? a.saved().bank, 355);
});

test('buying: pay the price once, and nothing when poor, full or not on offer', (t) => {
  const { player } = server(t), a = player('Anna', 1000);
  a.goTo('Xodet');
  assert.match(a.to('Xodet', { buy: { item: 7618 } }), /Say hi first/);
  a.to('Xodet', 'hi'); a.to('Xodet', 'shop');
  const row = a.last.trade.buy.find((r) => r.price <= 100 && itemById(r.item).stack), dear = a.last.trade.buy.find((r) => r.price > 1000);
  assert.equal(a.last.trade.gold, 1000);
  a.to('Xodet', { buy: { item: row.item, n: row.n } });
  assert.equal(a.inv.gold, 1000 - row.price);
  assert.equal(a.inv.count(row.item), row.n);
  assert.match(a.to('Xodet', { buy: { item: row.item, n: row.n + 7 } }), /doesn't trade that/);
  a.to('Xodet', 'hi');
  assert.match(a.to('Xodet', { buy: { item: dear.item, n: dear.n } }), /enough gold/);
  assert.match(a.to('Xodet', { sell: { item: row.item } }), /doesn't trade that/);
  // L156: the Destroy Magic Wall rune is item 0, and is sold like any other
  a.to('Xodet', 'hi'); { const zero = a.last.trade?.buy.find((r) => r.item === 0) ?? { n: 1, price: 100 }, had = a.inv.gold; a.to('Xodet', { buy: { item: 0, n: zero.n } }); assert.equal(a.inv.gold, had - zero.price); assert.equal(a.inv.count(0), zero.n); }
  const before = a.inv.gold;
  const other = a.inv.L.bag.length;
  while (a.inv.L.bag.length < a.inv.bagSize()) a.inv.L.bag.push(2190);
  a.to('Xodet', 'hi');
  const wand = game['app/data/npcs.js'].NPCS.Xodet && [2182, 2191].map((id) => ({ id })).find(({ id }) => !a.inv.L.bag.includes(id));
  a.inv.addGold(5000);
  a.to('Xodet', { buy: { item: wand.id } });
  assert.match(a.last.text, /backpack is full|doesn't trade/);
  assert.equal(a.inv.gold, before + 5000);
  assert.ok(other <= a.inv.L.bag.length);
});

test('Fickle sells rods and buys fish on the Mainland, for what the captain asks and pays (M7)', () => {
  const { Fickle, 'Captain Seahorse': captain } = NPCS;
  for (const item of [2580, 40061, 10223]) assert.deepEqual(Fickle.shopList.find((r) => r.item === item), captain.shopList.find((r) => r.item === item), itemById(item).name);
  for (const { item, price } of captain.sellList) assert.equal(Fickle.sellList.find((r) => r.item === item)?.price, price, itemById(item).name);
});

test('selling: tools and stacks are really gone afterwards', (t) => {
  const { ctx, player } = server(t), a = player('Anna');
  const all = npcsIn(ctx, 'rookgaard'), at = all.get('Xodet');
  all.set('Fickle', at); all.set('Pickle', at);
  t.after(() => { all.delete('Fickle'); all.delete('Pickle'); });
  for (const name of ['Fickle', 'Pickle']) {
    a.goTo(name); a.to(name, 'hi');
    for (const { item, price } of NPCS[name].sellList) {
      const it = itemById(item), gold = a.inv.gold;
      assert.match(a.to(name, { sell: { item } }), /don't have any/);
      assert.ok(a.inv.give(item, it.stack ? 3 : 1));
      if (!it.stack) assert.ok(a.inv.give(item));
      const n = it.stack ? 3 : 2;
      a.to(name, { sell: { item } });
      assert.equal(a.inv.gold, gold + price, it.name);
      a.to(name, { sell: { item, all: true } });
      assert.equal(a.inv.gold, gold + price * n, it.name);
      assert.ok(!a.inv.L.bag.includes(item), it.name);
      assert.match(a.to(name, { sell: { item, all: true } }), /don't have any/);
    }
  }
});

test('a gift comes once per character, also after coming back', (t) => {
  const { ctx, player } = server(t), a = player('Anna');
  a.goTo('Xodet');
  const find = (ks, path = []) => { for (const k of ks || []) { const p = [...path, k.keywords[0]]; if (k.action === 'gift') return p; const r = find(k.children, p); if (r) return r; } return null; };
  const words = find(NPCS.Xodet.keywords);
  const ask = () => { a.to('Xodet', 'hi'); for (const w of words) a.to('Xodet', w); return a.last.text; };
  assert.match(ask(), /Take these/);
  assert.deepEqual([2190, 2182].map((id) => a.inv.L.bag.filter((x) => x === id).length), [1, 1]);
  assert.match(ask(), /ALREADY/);
  const again = { ...a, character: ctx.db.characters.byId(a.character.id) };
  assert.ok(inventoryOf(ctx, again).data.gifts, 'it is saved with the character');
  assert.equal(a.inv.L.bag.length, 2);
});

test('every word of every NPC gets an answer the protocol allows', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 100000), all = npcsIn(ctx, 'rookgaard'), here = [...all.keys()];
  t.after(() => { for (const k of all.keys()) if (!here.includes(k)) all.delete(k); });
  for (const name of Object.keys(NPCS)) {
    if (!all.has(name)) all.set(name, all.get('Xodet'));
    a.goTo(name);
    const walk = (ks, path) => {
      for (const k of ks || []) {
        a.to(name, 'hi');
        for (const w of path) a.to(name, w);
        // a question that leads nowhere online yet doesn't offer its answers
        if (path.length && !a.last?.choices.includes(k.keywords[0])) continue;
        a.to(name, k.keywords[0]);
        assert.ok(a.last, `${name}: ${[...path, k.keywords[0]].join(' > ')}`);
        if (path.length < 1) walk(k.children?.slice(0, 3), [...path, k.keywords[0]]);
      }
    };
    walk(NPCS[name].keywords, []);
  }
});

test('someone the game draws but the server has not placed says so and ends the talk', (t) => {
  const { player } = server(t), a = player('Far Away');
  assert.equal(npcsIn({ world, game }, 'rookgaard').has('The Oracle'), false);
  assert.match(a.to('The Oracle', 'hi'), /online yet/);
  assert.equal(a.last.end, true);
  assert.match(a.to('Nobody At All', 'hi'), /closer/);
});

test('Captain Seahorse: a bag, his shop, the voyage supplies and when he sails', async (t) => {
  const { ctx, player } = server(t), a = player('Anna', 1000), CAP = 'Captain Seahorse';
  const at = npcsIn(ctx, 'island').get(CAP), dock = at.also[0], to = (p) => { a.area = 'island'; a.pos = { ...p, x: p.x + 1 }; };
  to(at);
  const bags = () => a.inv.L.bag.filter((i) => i === 1987).length;
  assert.match(a.to(CAP, 'hi'), /^Ahoy, Anna! First, a gift.*backpack\. Before your first trip I need supplies/);
  assert.equal(bags(), 1);
  assert.deepEqual(a.last.choices.filter((c) => /island|mainland|supplies/.test(c)), ['supplies'], 'no Mainland before level 10, and one answer isn\'t offered twice (L226)');
  assert.match(a.to(CAP, 'hunting island'), /kill 3 rats \(0\/3\)/);
  a.to(CAP, 'yes');
  assert.equal(a.last.sail, undefined, 'no supplies, no trip');
  assert.match(a.to(CAP, 'mainland'), /Reach level 10 first/);

  // the shop: the server sells, and takes the gold
  a.to(CAP, 'shop');
  const rod = a.last.trade.buy.find((r) => r.price === 100), gold = a.inv.gold;
  a.to(CAP, { buy: { item: rod.item, n: rod.n } });
  assert.equal(a.inv.gold, gold - 100);
  assert.equal(a.inv.count(rod.item), 1);

  change(ctx, [a], () => { a.inv.data.voyageQuest = { rats: 3, completed: false }; a.inv.give(2666, 5); });
  a.to(CAP, 'bye');
  assert.match(a.to(CAP, 'hi'), /^Ahoy, Anna! Want to sail to the Hunting Island\?$/, 'one bag only');
  assert.equal(bags(), 1);
  a.eyes = 'white';
  assert.match(a.to(CAP, 'yes'), /blood stains/);
  a.eyes = null;
  a.to(CAP, 'hunting island'); a.to(CAP, 'yes');
  assert.deepEqual([a.last.sail, a.last.end], ['hunt', true]);
  assert.equal(a.to(CAP, 'yes'), undefined, 'the talk is over');

  // from the Hunting Island only home; the Mainland from level 10, and nobody comes back from there
  to(dock);
  assert.match(a.to(CAP, 'hi'), /sail back to the Home Island/);
  assert.ok(!a.last.choices.includes('mainland'));
  a.to(CAP, 'yes');
  assert.equal(a.last.sail, 'home');
  to(at); a.inv.L.exp = 10000; change(ctx, [a], () => a.inv.changed()); a.to(CAP, 'hi');
  assert.ok(a.last.choices.includes('mainland'));
  a.to(CAP, 'mainland');
  assert.ok(a.last.text.endsWith('Do you still want to sail to the Mainland?'), 'the whole warning fits');
  assert.match(a.to(CAP, 'yes'), /Last chance/);
  a.to(CAP, 'yes');
  assert.equal(a.last.sail, 'mainland');
});

test('the Oracle\'s outfit hunts: she asks, kills count, and she hands the add-on over', (t) => {
  const { ctx, player } = server(t), a = player('Anna'), at = npcsIn(ctx, 'island').get('The Oracle');
  startQuests(ctx);
  a.area = 'island'; a.pos = { ...at, x: at.x + 1 };
  const kill = (name, more = {}) => ctx.emit('creature:death', { def: { name }, ...more }, a), book = () => a.saved().legends.knight.quests?.addons;
  kill('Orc');
  assert.equal(book(), undefined, 'nothing to count before she asks');
  assert.match(a.to('The Oracle', 'hi'), /Anna.*add-ons/);
  assert.match(a.to('The Oracle', 'add-ons'), /Plumed helmet\. Hunt 10 orcs/);
  assert.match(a.to('The Oracle', 'yes'), /as a Knight/);
  a.got.length = 0;
  kill('Troll'); kill('Orc', { friend: true });
  assert.equal(book().n, 0, 'only orcs, and not your own');
  for (let i = 0; i < 3; i++) kill('Orc');
  assert.deepEqual(a.got.filter((m) => m.t === 'sys').map((m) => m.text), ['Outfit hunt: orcs 1/10', 'Outfit hunt: orcs 2/10', 'Outfit hunt: orcs 3/10']);
  assert.match(a.to('The Oracle', 'add-ons'), /3 of 10 orcs/);
  for (let i = 0; i < 9; i++) kill('Orc');
  assert.match(a.to('The Oracle', 'add-ons'), /earned a new add-on for the Knight: Plumed helmet/);
  assert.deepEqual(book(), { done: [':helmet'], on: '', n: 0 });
  ctx.tick.n = 5; sendItems(ctx);
  assert.deepEqual(a.got.find((m) => m.t === 'invset').slots.mine.quests.addons.done, [':helmet'], 'their game hears about it');
  assert.match(a.to('The Oracle', 'add-ons'), /Shoulder plates and cape/, 'then the next one');
});

test('the Oracle: no class before level 8, then every class has its own level, skills and worn gear, and a failed save changes nothing', (t) => {
  const { ctx, player } = server(t), a = player('Anna'), at = npcsIn(ctx, 'island').get('The Oracle'), c = a.character, { expForLevel } = game['app/game/inventory.js'];
  a.area = 'island'; a.pos = { ...at, x: at.x + 1 };
  // back to how a new character starts
  c.data.inv = {}; c.vocation = 'none'; const inv = a.inv; inv.data = c.data.inv; Object.assign(inv.data, { legends: {}, chest: [], constellation: [] }); inv.setLegend('none');
  c.look = { outfit: 'none', dress: { style: '', hat: 'santa', addons: [], colors: {} } };
  inv.L.exp = expForLevel(7); inv.give(2376, 1);
  change(ctx, [a], () => {});
  sendItems({ ...ctx, tick: { n: 0, now: 0 } });
  assert.match(a.to('The Oracle', 'hi'), /not ready yet, Anna/);
  assert.ok(!a.last.choices.includes('knight'), String(a.last.choices));
  assert.doesNotMatch(a.to('The Oracle', 'knight') ?? '', /wish to become/);
  assert.equal(c.vocation, 'none');
  a.to('The Oracle', 'bye');

  change(ctx, [a], () => { inv.L.exp = expForLevel(9); inv.changed(); });
  assert.match(a.to('The Oracle', 'hi'), /Who will you be/);
  for (const k of ['knight', 'ranger', 'sorcerer', 'druid']) assert.ok(a.last.choices.includes(k), k);
  for (const k of ['monk', 'necromancer']) assert.ok(!a.last.choices.includes(k), k);
  assert.match(a.to('The Oracle', 'knight'), /wish to become a Knight/);
  // the save fails: still the human, in the game and in the database
  const { saveMany } = ctx.db.characters;
  ctx.db.characters.saveMany = () => { throw new Error('disk full'); };
  const was = ctx.log.error; ctx.log.error = () => {};
  a.to('The Oracle', 'yes');
  ctx.db.characters.saveMany = saveMany; ctx.log.error = was;
  assert.deepEqual([c.vocation, inv.current, Object.keys(c.data.inv.legends), c.look.outfit, c.data.dresses, c.level], ['none', 'none', ['none'], 'none', undefined, 9]);
  assert.ok(!a.got.some((m) => m.t === 'class'));

  a.to('The Oracle', 'hi'); a.to('The Oracle', 'knight');
  // S43: not as a way out of a fight between players, or of being wanted
  a.battleAt = Date.now() - 50000; a.to('The Oracle', 'yes'); assert.equal(c.vocation, 'none');   // the same 60 seconds as for "Play as" (L159)
  assert.match(a.got.filter((m) => m.t === 'sys').at(-1).text, /so soon after a battle\. Wait (9|10) seconds/);
  a.battleAt = 0; a.eyes = 'red'; a.to('The Oracle', 'yes'); assert.equal(c.vocation, 'none');
  a.eyes = undefined; a.to('The Oracle', 'bye'); a.to('The Oracle', 'hi'); a.to('The Oracle', 'knight');
  assert.match(a.to('The Oracle', 'yes'), /From now on you are a Knight/);
  const told = a.got.map((m) => m.t);
  assert.ok(told.indexOf('class') >= 0 && told.indexOf('class') < told.indexOf('stats'), String(told));
  const m = a.got.find((x) => x.t === 'class');
  assert.deepEqual([m.vocation, m.fresh, m.legend.exp, m.legend.bag, m.legend.equip, m.look.outfit, m.look.dress.hat], ['knight', true, expForLevel(8), [2376], { weapon: 2380 }, 'knight', 'santa']);
  assert.deepEqual([c.vocation, c.level, c.hp, inv.level], ['knight', 8, 135, 8]);
  // the knight trains; then a sorcerer starts from nothing, and the knight is as they were left
  change(ctx, [a], () => { inv.L.exp = expForLevel(20); inv.L.skills.sword = 40; inv.L.mlvl = 3; inv.give(2376, 1); inv.changed(); });
  c.look.dress = { ...c.look.dress, style: 'evil' };
  a.to('The Oracle', 'sorcerer'); a.to('The Oracle', 'yes');
  assert.deepEqual([c.vocation, c.level, inv.L.skills.sword, inv.L.mlvl, inv.L.bag, c.look.dress.style], ['sorcerer', 8, 10, 0, [2376, 2376], '']);
  assert.ok(c.hp <= 135);
  assert.equal(inv.L.equip.weapon, 2190, 'a wand');
  a.to('The Oracle', 'knight'); a.to('The Oracle', 'yes');
  assert.deepEqual([c.vocation, c.level, inv.L.skills.sword, inv.L.mlvl, inv.L.bag, c.look.dress.style, a.got.find((x) => x.t === 'class').fresh], ['knight', 20, 40, 3, [2376, 2376], 'evil', false]);
  // a class you go back to gets nothing new, and every other new class gets a weapon it can use
  delete inv.L.equip.weapon;
  for (const [say, key, name] of [['ranger', 'paladin', 'bow'], ['druid', 'druid', 'snakebite rod']]) {
    a.to('The Oracle', say); a.to('The Oracle', 'yes');
    assert.deepEqual([c.vocation, inv.equipped('weapon').name], [key, name]);
  }
  a.to('The Oracle', 'knight'); a.to('The Oracle', 'yes');
  assert.equal(inv.L.equip.weapon, undefined);
  const saved = ctx.db.characters.byId(c.id);
  assert.deepEqual([saved.vocation, saved.level, Object.keys(saved.data.inv.legends).sort()], ['knight', 20, ['druid', 'knight', 'none', 'paladin', 'sorcerer']]);
});

test('a blessing from Cipfried covers every class, is saved, and one death uses it up for all of them (P14)', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 40000), inv = a.inv, as = (key) => change(ctx, [a], () => becomeClass(ctx, a, key));
  const at = npcsIn(ctx, 'lootalulu').get('Cipfried'); a.area = 'lootalulu'; a.pos = { ...at, x: at.x + 1 };
  const ask = () => { a.to('Cipfried', 'hi'); a.to('Cipfried', 'first bless'); return a.to('Cipfried', 'yes'); };
  assert.match(ask(), /You have been blessed/); assert.deepEqual([a.saved().legends.knight.bless, inv.gold], [[1], 30000]);
  as('druid'); assert.deepEqual([a.saved().legends.druid.bless, a.saved().legends.knight.bless], [[1], []]);
  assert.match(ask(), /already blessed/); assert.equal(inv.gold, 30000, 'nobody pays twice');
  // an old character: the classes had bought the same one
  a.character.data.inv.legends.knight.bless = [1, 2];
  as('knight'); assert.deepEqual([a.saved().legends.knight.bless, a.saved().legends.knight.blessMore], [[1, 2], [1]]);
  change(ctx, [a], () => { inv.L.exp = game['app/game/inventory.js'].expForLevel(20); });
  let lost; change(ctx, [a], () => { lost = deathLosses(ctx, inv, { random: () => 0.99 }); });
  assert.equal(lost.blessings, 2); assert.deepEqual([a.saved().legends.knight.bless, a.saved().legends.knight.blessMore], [[1], undefined], 'the second one waited');
  a.got.length = 0; ctx.tick.n = 5; sendItems(ctx); assert.deepEqual(a.got.find((m) => m.t === 'invset').slots.mine.bless, [1], 'their game hears about it');
  change(ctx, [a], () => { deathLosses(ctx, inv, { random: () => 0.99 }); });
  as('druid'); assert.deepEqual([inv.L.bless, inv.L.blessMore], [[], undefined]); assert.match(ask(), /You have been blessed/);
});

test('the Oracle\'s outfit hunts: every class has its own, and changing class keeps the count', (t) => {
  const { ctx, player } = server(t), a = player('Anna'), at = npcsIn(ctx, 'island').get('The Oracle');
  startQuests(ctx);
  a.area = 'island'; a.pos = { ...at, x: at.x + 1 };
  const kill = (name, n) => { for (let i = 0; i < n; i++) ctx.emit('creature:death', { def: { name } }, a); }, book = (key) => a.saved().legends[key].quests?.addons;
  const become = (key) => { a.to('The Oracle', key); assert.match(a.to('The Oracle', 'yes'), /From now on you are/); };
  const [first] = game['app/data/addon-hunts.js'].addonHunts('knight'), [magic] = game['app/data/addon-hunts.js'].addonHunts('sorcerer');
  a.to('The Oracle', 'hi'); a.to('The Oracle', 'add-ons'); a.to('The Oracle', 'yes');
  kill(first.kind, 3);
  assert.deepEqual([book('knight').on, book('knight').n], [first.tag, 3]);
  become('sorcerer');
  kill(first.kind, 2);
  assert.equal(book('sorcerer')?.on || '', '', 'a new class has no hunt yet');
  a.to('The Oracle', 'add-ons'); a.to('The Oracle', 'yes');
  kill(magic.kind, magic.n);
  assert.match(a.to('The Oracle', 'add-ons'), /./);
  assert.deepEqual(book('sorcerer').done, [magic.tag]);
  assert.deepEqual([book('knight').on, book('knight').n, book('knight').done], [first.tag, 3, []], 'the knight\'s hunt waits');
  become('knight');
  kill(first.kind, first.n - 3);
  a.to('The Oracle', 'add-ons');
  assert.deepEqual(book('knight').done, [first.tag]);
});

test('the gear shops: both keepers stand in their towns, sell bows and gear, and buy found gear cheaply', async (t) => {
  const { GEAR_SHOPS } = game['app/data/npcs.js'], { GEAR_MOST } = game['app/data/gear-shop.js'];
  for (const [area, name, [x, z]] of GEAR_SHOPS) {
    const at = npcsIn({ world: area === 'lootalulu' ? world : kyra, game }, area).get(name);
    assert.ok(at && Math.hypot(at.x - x, at.z - z) <= 4.5 && at.y > 0, `${name} ${JSON.stringify(at)}`);
  }
  const { ctx, player } = server(t), a = player('Anna', 10000), all = npcsIn(ctx, 'rookgaard'), name = GEAR_SHOPS[0][1];
  all.set(name, all.get('Xodet'));
  t.after(() => all.delete(name));
  a.goTo(name); a.to(name, 'hi'); a.to(name, 'shop');
  assert.ok(a.last.trade.buy.every((r) => r.price > 0 && itemById(r.item)) && a.last.trade.sell.every((r) => r.price > 0 && r.price <= GEAR_MOST && itemById(r.item)));
  a.to(name, { buy: { item: 2456 } });
  assert.deepEqual([a.inv.gold, a.inv.L.bag.includes(2456)], [9700, true], 'a bow is 300 gold');
  a.to(name, 'hi');
  a.to(name, { buy: { item: 2389, n: 5 } });
  assert.deepEqual([a.inv.gold, a.inv.count(2389)], [9650, 5], 'five spears are 50 gold');
  assert.match(a.to(name, { sell: { item: 2456 } }), /doesn't trade that/);
  a.inv.give(2465); a.inv.give(2465);
  a.to(name, 'hi');
  a.to(name, { sell: { item: 2465, all: true } });
  assert.deepEqual([a.inv.gold, a.inv.L.bag.includes(2465)], [9810, false], 'brass armour is worth 80 each');
  a.inv.L.equip.body = 2472;
  assert.match(a.to(name, { sell: { item: 2472 } }), /don't have any/, 'what you wear is safe');
});

test('arrows and bolts: any number from 1 to 100, at the price per piece of the pile', (t) => {
  const { ctx, player } = server(t), a = player('Anna', 1000), all = npcsIn(ctx, 'rookgaard'), ARROW = 2544, QUARTZ = 18304;
  for (const name of ['Durgan Ironbeard', 'Grizzly Adams']) {      // one with a shop list, one who sells by his words
    const had = all.get(name);
    all.set(name, all.get('Xodet')); t.after(() => (had ? all.set(name, had) : all.delete(name)));
    change(ctx, [a], () => { a.inv.L.bag = []; a.inv.L.stack = {}; a.inv.spendGold(a.inv.gold); a.inv.addGold(1000); });
    a.goTo(name); a.to(name, 'hi'); a.to(name, 'shop');
    const row = a.last.trade.buy.find((r) => r.item === ARROW);
    assert.deepEqual(row, { item: ARROW, n: 100, price: 300, upTo: 100 }, name);
    for (const r of a.last.trade.buy.filter((q) => q.upTo)) assert.ok(Number.isInteger(r.price / r.n) && r.upTo === 100, `${itemById(r.item).name}: whole gold for each`);
    let gold = 1000, have = 0;
    for (const n of [1, 25, 37, 100]) {
      a.to(name, { buy: { item: ARROW, n } }); gold -= 3 * n; have += n;
      assert.deepEqual([a.inv.gold, a.inv.count(ARROW)], [gold, have], `${name}: ${n} arrows`);
      assert.ok(a.last.text.includes(`${n} arrow${n > 1 ? 's' : ''}. That's ${3 * n} gold`), a.last.text);
    }
    assert.match(a.to(name, { buy: { item: ARROW, n: 101 } }), /doesn't trade that/);
    a.to(name, 'hi');   // (a refusal ends the talk)
    a.to(name, { buy: { item: QUARTZ, n: 60 } });
    assert.match(a.last.text, /enough gold.*1,200/, '60 of the dearest at 20 each');
    a.to(name, { buy: { item: QUARTZ, n: 3 } });
    assert.deepEqual([a.inv.gold, a.inv.count(QUARTZ)], [gold - 60, 3]);
  }
  a.to('Durgan Ironbeard', 'hi');
  assert.match(a.to('Durgan Ironbeard', { buy: { item: 2389, n: 2 } }), /doesn't trade that/, 'spears still come in fives');
});

test('nobody pays as much for a thing as another shop asks, and the free first weapons are worth nothing at the gear shops', () => {
  const paid = new Map();
  const asks = (n) => {   // every price an NPC asks, from the shop page and from the talk
    const rows = [...(n.shopList || [])], walk = (ks) => { for (const k of ks || []) { if (k.action === 'buy') rows.push(k); walk(k.children); } };
    walk(n.keywords);
    return rows;
  };
  for (const n of Object.values(NPCS)) for (const { item, price } of n.sellList || []) if (price > (paid.get(item)?.price || 0)) paid.set(item, { price, by: n.name });
  for (const n of Object.values(NPCS)) for (const r of asks(n)) {
    const p = paid.get(r.item);
    assert.ok(!p || p.price < r.price / (r.n || 1), `${itemById(r.item)?.name}: ${n.name} asks ${r.price} for ${r.n || 1}, ${p?.by} pays ${p?.price}`);
  }
  const buys = new Set(game['app/data/gear-shop.js'].GEAR_BUYS.map((r) => r.item));
  for (const id of Object.values(game['app/data/oracle.js'].FIRST_WEAPON)) assert.ok(!buys.has(id), itemById(id).name);
  for (const id of game['app/data/ammo.js'].AMMO_BY_ID.keys()) assert.ok(!buys.has(id), itemById(id).name);
});

test('the captain buys fish, Farmer John and his catalog buy crops, and nobody earns by buying and reselling', (t) => {
  const { ctx, player } = server(t), { CROPS } = game['app/game/crops-core.js'], John = NPCS['Farmer John'], captain = NPCS['Captain Seahorse'];
  assert.deepEqual(John.sellList.map((r) => r.item).sort(), Object.keys(CROPS).map(Number).sort());
  assert.equal(NPCS["Farmer's Catalog"].sellList, John.sellList);
  for (const { item, price } of John.sellList) assert.ok(price >= 1 && price <= Math.max(1, CROPS[item].value / 2), itemById(item).name);
  for (const { item, price } of [...John.sellList, ...captain.sellList]) for (const n of Object.values(NPCS)) for (const r of n.shopList || []) if (r.item === item) assert.ok(price <= r.price / (r.n || 1) / 2, `${itemById(item).name} at ${n.name}`);
  const s = player('Fisher');
  s.inv.give(2667, 5); change(ctx, [s], () => {});
  s.goTo('Captain Seahorse'); s.to('Captain Seahorse', 'hi');
  s.to('Captain Seahorse', { sell: { item: 2667 } }); assert.equal(s.inv.gold, 1);
  s.to('Captain Seahorse', { sell: { item: 2667, all: true } }); assert.equal(s.inv.gold, 5); assert.equal(s.inv.coins ? s.inv.coins(2667) : 0, 0);
  s.to('Captain Seahorse', { sell: { item: 2684 } }); assert.equal(s.inv.gold, 5, 'he takes no carrots');
});

test('only Zafir at the pyramid bazaar sells the golden falcon, for a million gold', async (t) => {
  const FALCON = 40300, zafir = 'Zafir the Saffron', sellers = Object.keys(NPCS).filter((k) => (NPCS[k].shopList || []).some((r) => r.item === FALCON));
  assert.deepEqual(sellers, [zafir]);
  assert.ok(npcsIn({ world: kyra, game }, 'newisland').get(zafir), 'he stands on Kyra');
  const { ctx, player } = server(t), a = player('Anna', 1000000), b = player('Bert', 999999), all = npcsIn(ctx, 'rookgaard');
  all.set(zafir, all.get('Xodet'));
  t.after(() => all.delete(zafir));
  for (const s of [a, b]) { s.goTo(zafir); s.to(zafir, 'hi'); s.to(zafir, 'trade'); }
  assert.ok(a.last.trade.buy.some((r) => r.item === FALCON && r.price === 1000000));
  a.to(zafir, { buy: { item: FALCON } });
  assert.deepEqual([a.inv.gold, a.saved().legends?.knight?.bag?.includes(FALCON) ?? a.inv.L.bag.includes(FALCON)], [0, true]);
  b.to(zafir, { buy: { item: FALCON } });
  assert.deepEqual([b.inv.gold, b.inv.L.bag.includes(FALCON)], [999999, false], 'one gold short');
  b.inv.addGold(1); b.to(zafir, 'hi');
  assert.match(b.to(zafir, 'falcon'), /1,000,000 gold/); b.to(zafir, 'yes');
  assert.deepEqual([b.inv.gold, b.inv.L.bag.includes(FALCON)], [0, true], 'by asking for it, too');
});

test('a mage with the seals of all seven magic shops pays half for mana potions (F160)', (t) => {
  const { KEEPERS, guildRow } = game['app/game/mage-guild.js'], { ctx, player } = server(t), a = player('Merlin'), all = npcsIn(ctx, 'rookgaard');
  startQuests(ctx);
  for (const k of KEEPERS) all.set(k.name, all.get('Xodet'));
  t.after(() => { for (const k of KEEPERS) all.delete(k.name); });
  const as = (key) => { a.character.vocation = key; a.inv.current = key; }, talk = (who, ...say) => { a.goTo(who); a.to(who, 'hi'); return say.map((w) => a.to(who, w)).pop(); };
  const MANA = 7620, HEALTH = 7618, shop = (item) => { talk('Azurine', 'trade'); return a.last.trade.buy.find((r) => r.item === item).price; };
  assert.equal(KEEPERS.length, 7);
  as('knight');
  assert.match(talk('Azurine', 'guild'), /for Sorcerers and Druids/); assert.equal(guildRow(a.inv), null);
  as('sorcerer');
  assert.match(guildRow(a.inv)[1], /any magic shop/);
  assert.match(talk('Azurine', 'guild'), /Shall I write yours/); assert.ok(!a.inv.data.mageGuild, 'only asked');
  assert.match(talk('Azurine', 'guild', 'yes'), /1 of 7/); assert.match(talk('Azurine', 'guild'), /My seal is on your letter: 1 of 7/);
  assert.match(guildRow(a.inv)[1], /1\/7.*Emberly Cinderwick in the dwarven city/);
  assert.equal(shop(MANA), 50, 'not yet');
  for (const k of KEEPERS.filter((x) => x.name !== 'Azurine')) talk(k.name, 'guild');
  assert.match(a.saved().mageGuild.seals.join(), /Zafir/); assert.equal(guildRow(a.inv), null, 'done');
  assert.deepEqual([shop(MANA), shop(7589), shop(7590), shop(HEALTH)], [25, 40, 60, 45], 'only mana potions');
  a.inv.L.equip.pack = 1988; a.inv.addGold(1000); const gold = a.inv.gold;   // each class has its own purse
  a.to('Azurine', { buy: { item: MANA } }); assert.equal(gold - a.inv.gold, 25, 'taken off once, from the shop');
  assert.match(talk('Azurine', 'potions', 'mana potion'), /for 25 gold/); a.to('Azurine', 'yes'); assert.equal(gold - a.inv.gold, 50, 'and by asking for it');
  as('druid'); assert.equal(shop(MANA), 25, 'the character is a member, as a Druid too');
  as('paladin'); assert.equal(shop(MANA), 50, 'not as a Ranger');
  // M63: another class while the shop is open, or between the question and the yes: who pays is who you are then
  as('sorcerer'); a.to('Azurine', { buy: { item: MANA } }); let had = a.inv.gold; change(ctx, [a], () => becomeClass(ctx, a, 'knight'));
  a.to('Azurine', { buy: { item: MANA } }); assert.equal(had - a.inv.gold, 50, 'the window is still the sorcerer\'s'); had = a.inv.gold;
  change(ctx, [a], () => becomeClass(ctx, a, 'sorcerer')); a.to('Azurine', 'hi'); a.to('Azurine', 'potions'); a.to('Azurine', 'mana potion'); change(ctx, [a], () => becomeClass(ctx, a, 'knight')); a.to('Azurine', 'yes'); assert.equal(had - a.inv.gold, 50, 'asked as a sorcerer');
  had = a.inv.gold; change(ctx, [a], () => becomeClass(ctx, a, 'sorcerer')); a.to('Azurine', { buy: { item: MANA } }); assert.equal(had - a.inv.gold, 25);
  // nobody buys a potion for more than a member pays
  for (const n of Object.values(NPCS)) for (const r of n.sellList || []) if ([7620, 7589, 7590].includes(r.item)) assert.fail(`${n.name} buys mana potions`);
});

test('in a safe place you switch between the human and the classes you have been; each keeps its level, skills and attack points', (t) => {
  const { ctx, player } = server(t), a = player('Anna'), c = a.character, { inv } = a, { expForLevel } = game['app/game/inventory.js'], Z = game['app/game/zones.js'];
  const say = (vocation) => { a.got.length = 0; messages.playas(a, { t: 'playas', vocation }, ctx); return a.got.filter((m) => m.t === 'sys').at(-1)?.text; };
  const [, x, y, z] = Z.TEMPLES.lootalulu.find(([n]) => n === 'Carlin'), temple = { x, y, z, yaw: 0 }, wild = { x: x + 60, y, z, yaw: 0 };
  Object.assign(inv.data, { legends: {}, chest: [], constellation: [] }); c.vocation = 'none'; inv.setLegend('none');
  Object.assign(inv.L, { exp: expForLevel(9), points: 5, attackSkill: 3, homeQuest: { step: 2, chart: true, camps: { bears: 1 } } });
  change(ctx, [a], () => becomeClass(ctx, a, 'knight'));
  assert.deepEqual([inv.L.points, inv.L.attackSkill], [0, 0], 'they stay with the human');
  assert.deepEqual([inv.L.homeQuest.step, inv.L.homeQuest.chart], [2, true], 'the quest for the island comes along');
  change(ctx, [a], () => { inv.L.exp = expForLevel(20); Object.assign(inv.L.homeQuest, { step: 6, lit: true }); inv.changed(); });
  a.area = 'lootalulu'; a.foughtAt = a.battleAt = 0;

  a.pos = wild; assert.match(say('none'), /in a temple, in your house/); assert.equal(c.vocation, 'knight');
  a.pos = temple;
  assert.match(say('druid'), /Only the Oracle/); assert.match(say('monk'), /Only the Oracle/); assert.match(say('__proto__'), /Only the Oracle/);
  a.battleAt = Date.now(); assert.match(say('none'), /so soon after a battle/); a.battleAt = 0;
  a.eyes = 'red'; assert.match(say('none'), /eyes glow/); a.eyes = undefined;
  assert.equal(c.vocation, 'knight');

  assert.equal(say('none'), undefined);
  assert.deepEqual([c.vocation, c.level, inv.L.points, inv.L.attackSkill, inv.L.homeQuest.step, inv.L.homeQuest.camps.bears], ['none', 9, 5, 3, 6, 1]);
  const m = a.got.find((q) => q.t === 'class'); assert.deepEqual([m.vocation, m.fresh, m.look.outfit], ['none', false, 'none']);
  assert.match(say('none'), /already/);
  say('knight'); assert.deepEqual([c.vocation, c.level], ['knight', 20]);

  // in a house: only where they are let in
  a.pos = wild; const { buildings } = ctx; let shut = true;
  ctx.buildings = { ...buildings, indoors: () => ({}), shut: () => shut };
  assert.match(say('none'), /in a temple/); shut = false; say('none'); assert.equal(c.vocation, 'none');
  ctx.buildings = buildings;
  assert.equal(ctx.db.characters.byId(c.id).vocation, 'none', 'saved');
});

test('an old save in which each class had its own quest for Settler\'s Isle: whoever you are knows the farthest one', () => {
  const inv = new (game['app/game/inventory.js'].Inventory)(); inv.save = () => {};
  inv.data.legends = { none: { exp: 0, bag: [], equip: {} }, knight: { exp: 9e6, bag: [], equip: {}, homeQuest: { step: 6, lit: true, camps: { bears: 2 }, tasks: { walls: 3 } } }, druid: { exp: 9e5, bag: [], equip: {}, homeQuest: { step: 1, boss: true, camps: { trolls: 3 } } } };
  inv.setLegend('druid');
  assert.deepEqual(inv.L.homeQuest, { step: 6, lit: true, boss: true, camps: { bears: 2, trolls: 3 }, tasks: { walls: 3 } });
  assert.equal(inv.data.legends.knight.homeQuest.boss, undefined, 'the others are left as they are until they are played');
  inv.setLegend('none'); assert.equal(inv.L.homeQuest.step, 6);
  // L159: two that got equally far. Going there and back takes nothing away
  inv.data.legends = { none: { exp: 0, bag: [], equip: {}, homeQuest: { step: 5, camps: {}, tasks: { walls: 0, bed: 1 } } }, knight: { exp: 9e6, bag: [], equip: {}, homeQuest: { step: 5, camps: {}, tasks: { walls: 3 } } } };
  for (const k of ['knight', 'none', 'knight']) { inv.setLegend(k); assert.deepEqual(inv.L.homeQuest.tasks, { walls: 3, bed: 1 }, k); }
});

test('L159: asked for twice in the same moment, with orders about things behind it: one switch, and nobody is doubled or loses anything', (t) => {
  const { ctx, player } = server(t), a = player('Anna'), c = a.character, { inv } = a, [, x, y, z] = game['app/game/zones.js'].TEMPLES.lootalulu.find(([n]) => n === 'Carlin');
  Object.assign(inv.data, { legends: {}, chest: [], constellation: [] }); c.vocation = 'none'; inv.setLegend('none');
  change(ctx, [a], () => { inv.give(2148, 90); inv.give(2376, 1); becomeClass(ctx, a, 'knight'); inv.L.bag = []; inv.L.stack = {}; inv.L.equip = {}; inv.give(2148, 40); });
  a.area = 'lootalulu'; a.pos = { x, y, z, yaw: 0 }; a.battleAt = 0;
  const all = () => Object.fromEntries(Object.entries(c.data.inv.legends).map(([k, L]) => [k, [L.bag, L.stack?.[2148]]])), before = structuredClone(all());
  for (const vocation of ['none', 'none', 'knight', 'none', 'knight', 'knight']) messages.playas(a, { t: 'playas', vocation }, ctx);
  assert.deepEqual(all(), before); assert.equal(c.vocation, 'knight'); assert.equal(inv.current, 'knight');
  assert.deepEqual(ctx.db.characters.byId(c.id).data.inv.legends.none.bag, before.none[0], 'saved');
  // the save fails: still who they were, with everything
  const { saveMany } = ctx.db.characters, { error } = ctx.log; ctx.db.characters.saveMany = () => { throw new Error('disk full'); }; ctx.log.error = () => {};
  messages.playas(a, { t: 'playas', vocation: 'none' }, ctx);
  ctx.db.characters.saveMany = saveMany; ctx.log.error = error;
  assert.deepEqual(all(), before); assert.equal(c.vocation, 'knight'); assert.equal(inv.current, 'knight');
});

test('the first two people a newcomer meets know the shops, and nobody is silent at a word they don\'t know', (t) => {   // L250
  const { ctx, player } = server(t), a = player('Anna'), at = npcsIn(ctx, 'lootalulu');
  const says = (npc, word) => { const p = at.get(npc); a.area = 'lootalulu'; a.pos = { x: p.x + 1, y: p.y, z: p.z }; a.talk = null; a.to(npc, 'hi'); return a.to(npc, word); };
  for (const word of ['shops', 'where is the bank?', 'temple', 'potions', 'food', 'heal']) {
    assert.match(says('Registrar Quill', word), /within 20 metres of my desk/, word);
    if (word !== 'food') assert.match(says('Harbourmaster Tobias', word), /The nearest are in the dwarven city/, word);
  }
  const desk = at.get('Registrar Quill'), text = says('Registrar Quill', 'shops'), sells = (npc, kind) => NPCS[npc].shopList.some((r) => kind(itemById(r.item)));
  for (const who of ['Durgan Ironbeard', 'Farmer John', 'Emberly Cinderwick', 'Barnaby Brassbuckle']) {
    assert.ok(text.includes(who)); const p = at.get(who); assert.ok(Math.hypot(p.x - desk.x, p.z - desk.z) <= 20, `${who} ${Math.hypot(p.x - desk.x, p.z - desk.z)}`);
  }
  const [, x, , z] = game['app/game/zones.js'].TEMPLES.lootalulu.find(([, X, , Z]) => Math.hypot(X - desk.x, Z - desk.z) < 40); assert.ok(Math.hypot(x - desk.x, z - desk.z) <= 20, 'the temple');
  assert.ok(sells('Farmer John', (it) => it.kind === 'food') && sells('Durgan Ironbeard', (it) => it.slot === 'weapon') && sells('Durgan Ironbeard', (it) => it.slot === 'body') && NPCS['Durgan Ironbeard'].sellList.length);
  assert.doesNotMatch(says('Registrar Quill', 'island'), /my desk/, 'land and the quest are as before'); assert.match(says('Harbourmaster Tobias', 'city'), /350 metres north/);
  assert.match(says('Emberly Cinderwick', 'dragons'), /^I can't help you with that/); assert.match(says('Farmer John', 'xyzzy'), /^I can't help you with that/);
});
