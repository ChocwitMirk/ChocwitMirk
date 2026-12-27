import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { check, checkServer } from '../shared/protocol.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { createWorld } from '../src/world/index.mjs';
import { maxHp, openInventory } from '../src/characters.mjs';
import { messages, start, tick, inventoryOf, change, giveOrChest, Refuse } from '../src/inventory.mjs';

const game = loadGameModules().modules, world = await createWorld({ game, keys: [] });
const { itemById, isHundreds, findItem, CATALOG } = game['app/game/inventory.js'];
const ARROW = 2544, GOLD = 2148, POTION = 7618, SPEAR = findItem('spear').id, STONE = 1294, SWORD = findItem('sword').id;

function server(t, db = openDb(':memory:')) {
  const errors = [], log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e && e.stack}`) };
  const ctx = { db, game, world, players: new Map(), config: { world: { start_area: 'rookgaard' } }, tick: { n: 0 }, log, ...createEvents(log) };
  start(ctx);
  t.after(() => { assert.deepEqual(errors, []); return db.close(); });
  const look = () => { ctx.tick.n = 5; tick(ctx); };
  const player = (name, vocation = 'knight') => {
    const account = db.accounts.create({ name, passHash: 'x' }), at = world.spawnPoint(), data = { inv: {} };
    openInventory(ctx, data.inv, vocation).L.exp = 4200;
    const { id } = db.characters.create({ accountId: account.id, name, vocation, level: 8, xp: 4200, area: 'rookgaard', ...at, hp: 100, mana: 10, look: {}, data });
    const s = { account, character: db.characters.byId(id), area: 'rookgaard', pos: at, sees: new Set(), got: [], send(m) { const r = checkServer(m); assert.ok(r.ok, r.error); s.got.push(structuredClone(m)); } };
    ctx.players.set(id, s);
    ctx.emit('player:enter', s);
    s.inv = inventoryOf(ctx, s);
    s.give = (item, n = 1) => { assert.ok(s.inv.give(item, n)); change(ctx, [s], () => {}); look(); };
    s.say = (m) => { const r = check(m); assert.ok(r.ok, r.error); s.got.length = 0; messages[m.t](s, r.msg, ctx); return s.got.find((x) => x.t === 'sys')?.text; };
    s.do = (op, from, item, more = {}) => s.say({ t: 'inv', op, from, item, ...more });
    s.saved = () => db.characters.byId(id).data.inv;
    return s;
  };
  return { ctx, player, look };
}
/** how many of each item a player has anywhere */
function owned(inv, into = {}) {
  const L = inv.L, add = (id, n) => { into[id] = (into[id] || 0) + n; };
  L.bag.forEach((id, i) => add(id, isHundreds(id) || L.bag.indexOf(id) === i ? inv.slotCount(i) : 1));
  inv.data.chest.forEach((id, i) => add(id, isHundreds(id) || inv.data.chest.indexOf(id) === i ? inv.chestSlotCount(i) : 1));
  for (const [slot, id] of Object.entries(L.equip)) if (!isHundreds(id)) add(id, inv.pocketCount(slot));
  return into;
}

test('wear, take off, and the client hears exactly what changed', (t) => {
  const { player } = server(t), a = player('Anna'), b = player('Bertil');
  b.sees.add(a);
  a.give(SWORD); a.got.length = 0; b.got.length = 0;
  assert.equal(a.do('equip', 'bag:0', SWORD), undefined);
  const set = a.got.find((m) => m.t === 'invset').slots;
  assert.equal(set.mine.equip.weapon, SWORD); assert.deepEqual(set.mine.bag, []); assert.equal(set.mine.exp, undefined); assert.equal(set.shared, undefined);
  assert.equal(b.got.find((m) => m.t === 'join').look.gear.w, SWORD, 'others see it');
  assert.equal(a.saved().legends.knight.equip.weapon, SWORD);
  assert.match(a.do('move', 'slot:weapon', SWORD, { to: 'slot:head' }), /can't be done/);
  assert.equal(a.do('unequip', 'slot:weapon', SWORD), undefined);
  assert.match(a.do('move', 'bag:0', SWORD, { to: 'slot:head' }), /goes in the/);
  assert.match(a.do('move', 'bag:0', SWORD, { to: 'slot:nothing' }), /no such slot/);
  assert.match(a.do('unequip', 'slot:constructor', 5), /no such slot/);
});

test('another item than the one meant is never touched', (t) => {
  const { player } = server(t), a = player('Anna');
  a.give(SWORD);
  for (const [op, from] of [['drop', 'bag:0'], ['use', 'bag:7'], ['equip', 'bag:99999'], ['unequip', 'slot:head']]) assert.match(a.do(op, from, POTION), /not there any more/);
  assert.deepEqual(a.inv.L.bag, [SWORD]);
});

test('drop part of a stack, someone else picks it up once, and it is all in the database', (t) => {
  const { ctx, player, look } = server(t), a = player('Anna'), b = player('Bertil');
  a.give(GOLD, 80);
  assert.equal(a.do('drop', 'bag:0', GOLD, { count: 30 }), 'You put down 30 × gold coin.');
  assert.equal(a.saved().legends.knight.stack[GOLD], 50);
  look();
  const [gid, item, n] = b.got.find((m) => m.t === 'items').add[0];
  assert.deepEqual([item, n], [GOLD, 30]);
  assert.equal(ctx.db.worldObjects.forArea('rookgaard').length, 1);
  assert.equal(b.say({ t: 'pickup', gid }), undefined);
  assert.match(a.say({ t: 'pickup', gid }), /faster/);
  assert.equal(b.saved().legends.knight.stack[GOLD], 30);
  assert.equal(ctx.db.worldObjects.forArea('rookgaard').length, 0);
  look();
  assert.deepEqual(a.got.find((m) => m.t === 'items').gone, [gid]);
});

test('too far away, a full backpack or being dead', (t) => {
  const { ctx, player, look } = server(t), a = player('Anna'), b = player('Bertil');
  a.give(SWORD); a.do('drop', 'bag:0', SWORD); look();
  const gid = b.got.find((m) => m.t === 'items').add[0][0], home = b.pos;
  b.pos = { ...home, x: home.x + 5 };
  assert.match(b.say({ t: 'pickup', gid }), /closer/);
  b.pos = home;
  while (b.inv.give(SWORD)) ;
  assert.match(b.say({ t: 'pickup', gid }), /full/);
  assert.equal(ctx.db.worldObjects.forArea('rookgaard').length, 1);
  a.character.hp = 0;
  assert.match(a.say({ t: 'pickup', gid }), /dead/);
});

test('items on the ground are still there after a restart, and the oldest go when there are too many', (t) => {
  const db = openDb(':memory:'), one = server(t, db), a = one.player('Anna');
  a.give(SWORD); a.do('drop', 'bag:0', SWORD);
  const two = server(t, db), b = two.player('Bertil'); two.look();
  const first = b.got.find((m) => m.t === 'items').add[0];
  assert.equal(first[1], SWORD);
  b.give(GOLD, 300);
  const left = () => db.worldObjects.forArea('rookgaard');
  for (let i = 0; i < 199; i++) db.worldObjects.create({ area: 'rookgaard', kind: 'item', data: { item: GOLD, n: 1, x: 0, y: 0, z: 0 } });
  const three = server(t, db), c = three.player('Cilla');
  c.give(SWORD); c.do('drop', 'bag:0', SWORD);
  assert.equal(left().length, 200);
  assert.ok(!left().some((r) => r.id === first[0]));
});

test('if saving fails, everything is as it was', (t) => {
  const { ctx, player } = server(t), a = player('Anna'), log = ctx.log.error, many = ctx.db.characters.saveMany;
  a.give(GOLD, 80);
  ctx.log.error = () => {}; ctx.db.characters.saveMany = () => { throw new Error('disk full'); };
  assert.match(a.do('drop', 'bag:0', GOLD), /didn't work/);
  ctx.log.error = log; ctx.db.characters.saveMany = many;
  assert.equal(inventoryOf(ctx, a).coins(GOLD), 80);
  assert.equal(ctx.db.worldObjects.forArea('rookgaard').length, 0);
  assert.equal(a.do('drop', 'bag:0', GOLD), 'You put down 80 × gold coin.', 'and it works again afterwards');
  assert.equal(a.saved().legends.knight.stack[GOLD], undefined);
});

test('potions heal up to the maximum, with a pause between; class and level count', (t) => {
  const { ctx, player } = server(t), a = player('Anna');
  a.character.hp = 1; a.give(POTION, 5);
  assert.equal(a.do('use', 'bag:0', POTION), undefined);
  const s = a.got.find((m) => m.t === 'stats');
  assert.ok(s.hp > 1 && s.hp <= s.maxHp); assert.equal(s.maxHp, maxHp(a.character, ctx)); assert.equal(s.cap, a.inv.bagSize());
  assert.match(a.do('use', 'bag:0', POTION), /too soon/);
  assert.equal(a.inv.count(POTION), 4);
  const great = 7590; a.give(great);   // great mana potion: mages only
  const b = player('Berit'); b.give(great);
  assert.match(b.do('use', 'bag:0', great), /can only be drunk/);
  const c = player('Carl', 'paladin'); c.give(ARROW, 10); c.do('use', 'bag:0', ARROW);
  assert.equal(c.saved().legends.paladin.ammoPick.arrow, ARROW);
});

test('food fills you up, and only so far', (t) => {
  const { player } = server(t), a = player('Anna'), meat = findItem('meat') || CATALOG.find((i) => i.kind === 'food');
  a.give(meat.id, 50);
  let said; for (let i = 0; i < 40 && !said; i++) { said = a.do('use', 'bag:0', meat.id); if (/too soon/.test(said || '')) { const until = Date.now() + 620; while (Date.now() < until && i < 1) ; said = undefined; break; } }
  assert.ok(a.inv.fullSeconds() > 0);
  a.inv.L.fullUntil = Date.now() + 1200_000;
  const b = player('Berit'); b.give(meat.id); b.inv.L.fullUntil = Date.now() + 1200_000;
  assert.equal(b.do('use', 'bag:0', meat.id), 'You are full. Eat again later.');
  assert.equal(b.inv.count(meat.id), 1);
});

test('the chest only opens at a depot', (t) => {
  const { player } = server(t), a = player('Anna'), home = a.pos;
  a.give(SWORD);
  a.pos = { ...home, x: home.x + 30 };
  assert.match(a.do('move', 'bag:0', SWORD, { to: 'chest' }), /depot/);
  a.pos = home;
  assert.equal(a.do('move', 'bag:0', SWORD, { to: 'chest' }), undefined);
  assert.deepEqual(a.saved().chest, [SWORD]);
  assert.equal(a.do('move', 'chest:0', SWORD, { to: 'bag' }), undefined);
  assert.deepEqual(a.inv.L.bag, [SWORD]);
});

test('nothing a player sends in any order makes or loses an item', (t) => {
  const { ctx, player, look } = server(t), all = [player('Anna'), player('Bertil', 'paladin')];
  let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
  const kinds = [SWORD, SPEAR, STONE, GOLD, ARROW, 2111, POTION, findItem('backpack').id, findItem('bag').id, findItem('wooden shield').id, findItem('leather helmet').id, findItem('bow').id, findItem('two handed sword')?.id ?? SWORD, 2120];
  for (const s of all) s.inv.L.equip.pack = findItem('backpack').id;
  for (const s of all) for (const id of kinds) if (s.inv.roomFor([[id, isHundreds(id) ? 150 : itemById(id).stack ? 4 : 1]])) s.give(id, isHundreds(id) ? 150 : itemById(id).stack ? 4 : 1);
  const ground = () => ctx.db.worldObjects.forArea('rookgaard');
  const total = () => { const n = {}; for (const s of all) owned(inventoryOf(ctx, s), n); for (const r of ground()) for (const [id, k] of [[r.data.item, r.data.n], ...(r.data.inside || [])]) n[id] = (n[id] || 0) + k; return n; };
  const start_ = total(), did = {}, why = {};
  const clock = t.mock.method(Date, 'now'); let now = 1e12; clock.mock.mockImplementation(() => now);
  for (let k = 0; k < 6000; k++) {
    now += 200;
    const s = all[rnd(2)], inv = inventoryOf(ctx, s), L = inv.L;
    const slots = Object.keys(L.equip), bag = `bag:${rnd(L.bag.length + 1)}`, chest = `chest:${rnd(inv.data.chest.length + 1)}`, slot = `slot:${slots[rnd(slots.length)] || 'head'}`;
    const at = (p) => { const [b, i] = p.split(':'); return (b === 'bag' ? L.bag[i] : b === 'chest' ? inv.data.chest[i] : L.equip[i]) ?? 1; };
    const to = ['slot:safe', 'slot:weapon', 'slot:shield', 'slot:pack', 'chest'][rnd(5)];
    const m = [['equip', bag], ['move', bag, { to }], ['unequip', slot], ['move', slot, { to: 'bag' }], ['move', chest, { to: 'bag' }], ['drop', bag, rnd(2) ? { count: 1 + rnd(120) } : {}], ['pickup'], ['drop', 'slot:pack']][rnd(8)];
    const g = ground();
    let said = m[0] === 'pickup' ? (g.length ? s.say({ t: 'pickup', gid: g[rnd(g.length)].id }) : 'none') : s.do(m[0], m[1], at(m[1]), m[2]);
    if (/^You put down (?!your)/.test(said)) said = undefined;   // it worked (M35)
    if (said) why[`${m[0]}: ${said}`] = (why[`${m[0]}: ${said}`] || 0) + 1;
    if (!said) did[m[0]] = (did[m[0]] || 0) + 1;
    if (k % 50 === 0) look();
    assert.deepEqual(total(), start_, `after step ${k}: ${JSON.stringify(m)}`);
    assert.deepEqual(s.saved(), JSON.parse(JSON.stringify(inv.data)));
  }
  assert.ok(Object.values(did).every((n) => n > 50) && Object.keys(did).length === 5, JSON.stringify([did, why]));
  for (const said of ['drop: You put down your', 'pickup: You put on', 'pickup: You take what fits', 'pickup: You empty']) assert.ok(Object.keys(why).some((w) => w.startsWith(said)), `never happened: ${said}`);
});

test('stones in hand never make another stone, and stacks keep their number in the safe pockets', (t) => {
  const { player } = server(t), a = player('Anna'), { Inventory } = game['app/game/inventory.js'];
  a.give(STONE, 10); a.give(SWORD); a.give(SPEAR, 3);
  const at = (id) => 'bag:' + a.inv.L.bag.indexOf(id), had = owned(a.inv);
  // the game's own class, as in single player: the server doesn't take the mark away first
  const solo = new Inventory(); solo.save = () => {}; solo.data = structuredClone(a.inv.data); solo.setLegend('knight');
  for (const id of [STONE, SWORD, STONE, SPEAR, STONE, SWORD, SPEAR, STONE]) { assert.equal(solo.equipFromBag(solo.bagIndex(id)), null); assert.deepEqual(owned(solo), had); }
  assert.equal(a.do('equip', at(STONE), STONE), undefined); assert.equal(a.do('equip', at(SWORD), SWORD), undefined);
  assert.deepEqual(owned(a.inv), had);

  a.give(POTION, 5);
  assert.equal(a.do('move', at(POTION), POTION, { to: 'slot:safe' }), undefined);
  assert.deepEqual([a.inv.L.bag.includes(POTION), a.inv.pocketCount('safe'), a.saved().legends.knight.safeN], [false, 5, { safe: 5 }]);
  a.give(POTION, 2);
  assert.equal(a.do('move', at(SPEAR), SPEAR, { to: 'slot:safe' }), undefined);   // they change places
  assert.deepEqual([a.inv.count(POTION), a.inv.pocketCount('safe')], [7, 3]);
  assert.equal(a.do('unequip', 'slot:safe', SPEAR), undefined);
  assert.deepEqual([a.inv.count(SPEAR), a.inv.L.safeN], [3, {}]);

  // a save from before: the number was left behind in the backpack's counts
  const old = { legends: { knight: { ...structuredClone(a.inv.L), bag: [], equip: { safe: POTION }, stack: { [POTION]: 9 }, safeN: undefined } }, chest: [] };
  const inv = openInventory({ game }, old, 'knight');
  assert.deepEqual([inv.pocketCount('safe'), inv.L.stack[POTION]], [9, undefined]);
});

test('a whole backpack: put down, taken by someone else, and gone after a week in the game', (t) => {
  const { ctx, player, look } = server(t), a = player('Anna'), b = player('Bertil'), PACK = findItem('backpack').id;
  assert.match(a.do('drop', 'slot:pack', PACK), /not there any more/);
  a.inv.L.equip.pack = PACK; a.give(SWORD); a.give(GOLD, 250); a.give(POTION, 3);
  const inside = a.inv.L.bag.length;
  assert.match(a.do('drop', 'slot:pack', PACK), new RegExp(`with ${inside} things in it`));
  assert.deepEqual([a.inv.L.bag, a.inv.L.equip.pack, a.inv.gold, a.saved().legends.knight.bag], [[], undefined, 0, []]);
  look();
  const seen = b.got.findLast((m) => m.t === 'items'), gid = seen.packs[0][0];
  assert.deepEqual(seen.packs, [[gid, inside, 'Anna']]);

  // Bertil's own backpack is nearly full: he takes what fits, and the rest stays in it
  b.inv.L.equip.pack = PACK;
  while (b.inv.L.bag.length < b.inv.bagSize() - 1) b.inv.L.bag.push(SWORD);
  assert.match(b.say({ t: 'pickup', gid }), /You take what fits/);
  b.got.length = 0; look();
  const again = b.got.find((m) => m.t === 'items');
  assert.ok(again.gone.includes(gid) && again.packs[0][0] === gid && again.packs[0][1] === inside - 1, 'everyone hears how much is left');
  // Anna wears nothing on her back: she puts it on
  assert.match(a.say({ t: 'pickup', gid }), /^You put on the backpack\.$/);
  assert.equal(a.inv.L.equip.pack, PACK); assert.equal(a.inv.L.bag.length, inside - 1);
  assert.match(b.say({ t: 'pickup', gid }), /faster/);

  // nobody takes it: it's gone after a week in the game (and not before)
  a.do('drop', 'slot:pack', PACK);
  const real = Date.now, week = 7 * 9900 * 1000, later = (ms) => { Date.now = () => real() + ms; ctx.tick.n = 100; tick(ctx); };
  t.after(() => { Date.now = real; });
  later(week - 60000); assert.equal(ctx.db.worldObjects.forArea('rookgaard').length, 1);
  later(week + 60000); assert.equal(ctx.db.worldObjects.forArea('rookgaard').length, 0);
});

test('what does not fit goes to the chest, on its stack', () => {
  const game = loadGameModules().modules, inv = new game['app/game/inventory.js'].Inventory(), ctx = { game };
  inv.save = () => {}; inv.give = () => false; inv.data.chest = []; inv.data.chestStack = {};
  for (let i = 0; i < 3; i++) assert.equal(giveOrChest(ctx, inv, 2667), false);
  giveOrChest(ctx, inv, 2461); giveOrChest(ctx, inv, 2461);
  assert.deepEqual([inv.data.chest, inv.data.chestStack], [[2667, 2461, 2461], { 2667: 3 }]);
});
