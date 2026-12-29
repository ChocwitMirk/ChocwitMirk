import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { check, checkServer } from '../shared/protocol.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { openInventory } from '../src/characters.mjs';
import * as bags from '../src/inventory.mjs';
import * as loot from '../src/loot.mjs';

const game = loadGameModules().modules, { MONSTERS } = game['app/data/monsters.js'], { itemById } = game['app/game/inventory.js'];
const { World } = game[Object.keys(game).find((k) => game[k]?.World)];
const GOLD = 2148, MACE = 2398, HELMET = 2461;

function server(t, rate = 1) {
  const world = new World();
  const clock = { now: 1.7e12 }; t.mock.method(Date, 'now', () => clock.now);
  const errors = [], log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e && e.stack}`) }, db = openDb(':memory:');
  const ctx = { db, game, players: new Map(), config: { world: { loot_rate: rate } }, world: { get: () => ({ world }) }, tick: { n: 0 }, log, errors, ...createEvents(log) };
  loot.start(ctx);
  t.after(() => { assert.deepEqual(errors, []); db.close(); });
  const look = () => { ctx.tick.n = 2; loot.tick(ctx); };
  const player = (name, x = 0) => {
    const account = db.accounts.create({ name, passHash: 'x' }), data = { inv: {} };
    openInventory(ctx, data.inv, 'knight').L.exp = 4200;
    const { id } = db.characters.create({ accountId: account.id, name, vocation: 'knight', level: 8, xp: 4200, area: 'rookgaard', x, y: 0, z: 0, hp: 100, mana: 10, look: {}, data });
    const s = { account, character: db.characters.byId(id), area: 'rookgaard', pos: { x, y: 0, z: 0, yaw: 0 }, got: [], send(m) { const r = checkServer(m); assert.ok(r.ok, r.error); s.got.push(structuredClone(m)); } };
    ctx.players.set(id, s);
    s.inv = bags.inventoryOf(ctx, s);
    s.loot = (what) => { const r = check({ t: 'loot', corpse: 7, ...what }); assert.ok(r.ok, r.error); s.got.length = 0; loot.messages.loot(s, r.msg, ctx); return s.got.find((m) => m.t === 'sys')?.text; };
    s.bodies = () => { s.got.length = 0; look(); return s.got.filter((m) => m.t === 'body').map((m) => m.items); };
    s.saved = () => db.characters.byId(id).data.inv.legends.knight;
    return s;
  };
  const kill = (killer, items = [[GOLD, 12], [MACE, 1], [HELMET, 1]], more = {}) => {
    const c = { nid: 7, kind: 'Troll', x: 1, y: 0, z: 0, radius: 0.3, dead: true, def: { loot: items.map(([id]) => ({ id, chance: 100000 })) }, ...more };
    ctx.emit('creature:death', c, killer);
    return c;
  };
  return { ctx, clock, player, kill, look, world };
}

test('the rolls are still the game\'s rollLoot()', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), at = page.indexOf('\nfunction rollLoot(c) {');
  assert.ok(at > 0);
  const body = page.slice(at, page.indexOf('\n}\n', at)).replace(/\/\/.*$/gm, '').replace(/\s+/g, '');
  assert.equal(crypto.createHash('sha256').update(body).digest('hex').slice(0, 16), '164938b32c8d0c25', 'rollLoot() in the game changed: change src/loot.mjs the same way, then this number');
});

test('chances, counts, luck and the server\'s loot rate', () => {
  const share = (def, id, opts) => { let n = 0; for (let i = 0; i < 20000; i++) if (loot.rollLoot(game, def, opts).some((l) => l.id === id)) n++; return n / 20000; };
  const { Troll } = MONSTERS, chance = (id) => Troll.loot.find((l) => l.id === id).chance / 1e5, near = (a, b) => assert.ok(Math.abs(a - b) < 0.015, `${a} is not near ${b}`);
  near(share(Troll, GOLD), chance(GOLD)); near(share(Troll, GOLD, { rate: 0.5 }), chance(GOLD) / 2); assert.equal(share(Troll, GOLD, { rate: 5 }), 1); assert.equal(share(Troll, GOLD, { rate: 0 }), 0);
  near(share(Troll, 2120, { luck: 1 }), chance(2120) * 2); near(share(Troll, GOLD, { luck: 1 }), chance(GOLD));
  for (const def of Object.values(MONSTERS)) for (const l of loot.rollLoot(game, def, { rate: 1e9 })) assert.ok(itemById(l.id) && Number.isInteger(l.n) && l.n >= 1);
  assert.equal(loot.rollLoot(game, Troll, { rate: 1e9, random: () => 0.9999 })[0].n, 12);
});

test('the killer first, everyone after ten seconds, each thing once', (t) => {
  const s = server(t), a = s.player('Anna'), b = s.player('Bertil');
  const troll = s.kill(a);
  assert.deepEqual(a.bodies(), [[[0, GOLD, 1], [1, MACE, 1], [2, HELMET, 1]]]);
  assert.deepEqual(b.bodies(), [], 'not told yet');
  assert.match(b.loot({ all: true }), /whoever killed it, for 10 more/);
  assert.equal(a.loot({ slot: 1 }), 'You loot a mace.');
  assert.deepEqual(a.saved().bag, [MACE], 'saved at once');
  assert.match(a.loot({ slot: 1 }), /faster/);
  assert.deepEqual(a.bodies(), [[[0, GOLD, 1], [2, HELMET, 1]]]); assert.equal(troll.loot.length, 2, 'so the body stays');
  s.clock.now += 10000;
  assert.deepEqual(b.bodies(), [[[0, GOLD, 1], [2, HELMET, 1]]]);
  assert.match(b.loot({ all: true }), /^You loot a gold coin, a leather helmet\.$/);
  s.look();
  assert.deepEqual(a.got.filter((m) => m.t === 'body').at(-1).items, []);
  assert.match(a.loot({ all: true }), /nothing left/); assert.equal(troll.loot.length, 0);
});

test('too far, dead, a full backpack, a failed save', (t) => {
  const s = server(t), a = s.player('Anna', 6);
  s.kill(a);
  assert.match(a.loot({ all: true }), /closer/); a.pos.x = 0; a.pos.y = 5; assert.match(a.loot({ all: true }), /closer/); a.pos.y = 0;
  a.character.hp = 0; assert.match(a.loot({ all: true }), /dead/); a.character.hp = 1;
  while (a.inv.L.bag.length < a.inv.bagSize() - 1) a.inv.give(MACE, 1);
  assert.match(a.loot({ all: true }), /^You loot a gold coin\. Your backpack is full/);
  s.clock.now += 3500;
  assert.match(a.loot({ all: true }), /^Your backpack is full\. Talk to Captain Seahorse/);
  assert.equal(a.bodies()[0].length, 2);
  a.inv.dropFromBag(0);
  const real = s.ctx.db.characters.saveMany; s.ctx.db.characters.saveMany = () => { throw new Error('disk full'); };
  assert.match(a.loot({ slot: 1 }), /didn't work/); s.ctx.db.characters.saveMany = real; assert.equal(s.ctx.errors.splice(0).length, 1);
  assert.equal(a.loot({ slot: 1 }), 'You loot a mace.');
});

test('H13: a body that slid on in the page can still be looted: "Loot" is offered 2.2 m from where it lies there', (t) => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), reach = +page.match(/const LOOT_RANGE = ([\d.]+);/)[1], s = server(t);
  const a = s.player('Anna', 1 + reach + 0.3 + 1.7), b = s.player('Bert', 1 + reach + 0.3 + 2.3);   // 1.7: the farthest of 61 bodies, measured with two pages
  s.kill(a); assert.match(b.loot({ all: true }), /closer/); assert.match(a.loot({ all: true }), /^You loot /);
});

test('M20: a full backpack is said once, not at every body', (t) => {
  const s = server(t), a = s.player('Anna');
  while (a.inv.L.bag.length < a.inv.bagSize()) a.inv.give(MACE, 1);
  a.inv.dropFromBag(0); a.inv.give(GOLD, 1);
  const next = (nid) => { s.clock.now += 5000; s.kill(a, undefined, { nid }); return a.loot({ corpse: nid, all: true }); };
  assert.match(next(7), /^You loot .*gold coin.*backpack is full/);
  for (let i = 8; i < 14; i++) assert.match(next(i), /^You loot [^.]*gold coins?\.$/, 'the gold still fits; the rest was said');
  assert.equal(a.loot({ corpse: 13, all: true }), undefined, 'nothing fits: not at once');
  s.clock.now += 5000; assert.match(a.loot({ corpse: 13, all: true }), /^Your backpack is full/, 'the same body again: they want to know why');
  assert.doesNotMatch(next(14), /full/);
  s.clock.now += 600000; assert.match(next(15), /backpack is full/, 'after ten minutes');
  assert.doesNotMatch(next(16), /full/);
  a.inv.dropFromBag(a.inv.L.bag.indexOf(MACE)); assert.match(next(17), /mace.*backpack is full/, 'a place came free and was filled');
});

test('bodies go away; pets carry nothing; a death counts once', (t) => {
  const s = server(t), a = s.player('Anna');
  const c = s.kill(a); s.look(); s.clock.now += 90000;
  assert.match(a.loot({ all: true }), /nothing left/); assert.deepEqual(a.bodies(), [[]]); assert.deepEqual(c.loot, []);
  s.ctx.emit('creature:death', c, a); assert.deepEqual(a.bodies(), []);
  s.kill(a, undefined, { friend: true }); assert.deepEqual(a.bodies(), []);
});

test('not through a wall or a shut door; over a fence, through a window and past a tree is fine', (t) => {
  const s = server(t), a = s.player('Anna'), { world } = s, all = { all: true };
  s.kill(a, [[GOLD, 1]], { x: 2 });
  const between = (y0, y1, tag = 'build') => { world.boxes.length = 0; world.addBox(0.9, y0, -1.5, 1.15, y1, 1.5, { tag }); return a.loot(all); };
  assert.match(between(0, 3), /in the way/); assert.match(between(0, 2.28), /in the way/, 'a door'); assert.match(between(0, 3, 'wall'), /in the way/);
  assert.equal(a.inv.L.bag.length, 0);
  a.pos.x = 4; assert.match(between(0, 3), /You loot/, 'walked around it');
  // what doesn't stop it, asked of the game's own check
  const free = (from, to, ...boxes) => { world.boxes.length = 0; for (const [y0, y1, tag = 'build'] of boxes) world.addBox(0.9, y0, -1.5, 1.15, y1, 1.5, { tag }); return !world.wallBetween(from, to); };
  const P = { x: 0, y: 0, z: 0 }, C = { x: 2, y: 0, z: 0 };
  assert.ok(free(P, C)); assert.ok(free(P, C, [0, 1.15]), 'a fence'); assert.ok(free(P, C, [0, 1.1], [2.1, 3]), 'a window'); assert.ok(free(P, C, [0, 4, 'trunk']));
  assert.ok(free(P, { ...C, y: 1.6 }, [0, 1.6]), 'on a ledge'); assert.ok(!free(P, { ...C, y: 0.5 }, [0.5, 3.5]), 'a wall on a foundation');
  assert.ok(free({ ...P, x: 1 }, C, [0, 3]), 'you stand in it'); assert.ok(free(P, P, [0, 3]), 'right under you');
});
