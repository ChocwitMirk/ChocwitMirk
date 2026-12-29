// Cooking at a campfire (F196, Freddy: "add cooking with camp fires"), and the strong creatures moved away from the beginners' ways (F186, F187)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { createWorld } from '../src/world/index.mjs';
import { npcsIn } from '../src/npcs.mjs';
import { regenStep } from '../src/regen.mjs';
import * as bags from '../src/inventory.mjs';
import * as decor from '../src/decor.mjs';

const game = loadGameModules().modules, I = game['app/game/inventory.js'], { COOK, COOK_MAT, COOK_NAME, COOK_FIRES, COOK_REACH, cookFires, itemById, foodText, describe } = I;
const world = await createWorld({ game, keys: ['lootalulu', 'newisland', 'homestead', 'island'], startArea: 'lootalulu' });
const eat = (id) => itemById(id).eat, page = fs.readFileSync(GAME_PAGE, 'utf8');

function start(t) {
  const clock = { now: 1.7e12 }; t.mock.method(Date, 'now', () => clock.now);
  const log = { info() {}, warn() {}, error(m, e) { throw e || new Error(m); } }, db = openDb(':memory:');
  const ctx = { db, game, world, players: new Map(), config: { world: { start_area: 'lootalulu' } }, tick: { n: 0, dt: 0.05 }, log, ...createEvents(log) };
  bags.start(ctx); decor.start(ctx);
  const account = db.accounts.create({ name: 'Cook', passHash: 'x' });
  const c = db.characters.create({ accountId: account.id, name: 'Cook', vocation: 'knight', level: 20, xp: 0, area: 'lootalulu', x: 0, y: 0, z: 0, yaw: 0, hp: 10, mana: 0, look: {}, data: { inv: {} } }), sent = [];
  const s = { id: 1, account, character: db.characters.byId(c.id), area: 'lootalulu', pos: { x: 0, y: 0, z: 0, yaw: 0 }, send: (m) => sent.push(m) };
  ctx.players.set(1, s);
  const inv = bags.inventoryOf(ctx, s);
  return { ctx, s, inv, clock, at(area, x, z) { s.area = area; s.pos = { ...world.standSpot(area, x, z), yaw: 0 }; },
    cook(id) { sent.length = 0; decor.messages.craft(s, { t: 'craft', id }, ctx); return sent.filter((m) => m.t === 'sys').at(-1)?.text; },
    give: (id, n) => bags.change(ctx, [s], () => assert.ok(inv.give(id, n))), have: (id) => (inv.L.bag.includes(id) ? inv.count(id) : 0) };
}

test('page and server cook the same, and what comes off the fire is worth walking to it', () => {
  for (const [k, id] of Object.entries(COOK_MAT)) { assert.equal(decor.MAT[k], id, k); assert.equal(decor.MAT_NAME[k], COOK_NAME[k], k); }
  for (const q of COOK) {
    const raw = eat(q.from), n = q.n || 1;
    assert.ok(eat(q.id) * n >= raw * 1.6 && eat(q.id) * n <= raw * 2.7, `${itemById(q.from).name}: ${raw} raw, ${eat(q.id) * n} cooked`);
    assert.match(describe(itemById(q.from)), /cooked at a campfire/); assert.match(foodText(itemById(q.id)), /twice as fast/);
  }
  assert.doesNotMatch(describe(itemById(2695)), /campfire/, 'an egg by the fire is for hatching');
});

test('cooked food can\'t be sold for more than what went into it', () => {
  const { NPCS } = game['app/data/npcs.js'], pays = (id) => Math.max(0, ...Object.values(NPCS).flatMap((d) => (d.sellList || []).filter((r) => r.item === id).map((r) => r.price)));
  for (const q of COOK) assert.ok(pays(q.id) * (q.n || 1) <= pays(q.from), itemById(q.id).name);
});

test('every island with raw meat has a fire you can stand at, out of everybody\'s way', () => {
  for (const area of ['lootalulu', 'newisland', 'homestead']) {
    const a = world.get(area), fires = cookFires(area, a.meta); assert.ok(fires.length >= 1, area);
    for (const f of fires) { const s = world.standSpot(area, f.x + 1.2, f.z); assert.ok(Math.hypot(s.x - f.x, s.z - f.z) < COOK_REACH, `${area} ${f.x}, ${f.z}`); }
  }
  for (const [x, z] of COOK_FIRES.lootalulu) {
    for (const [name, p] of npcsIn({ game, world, config: { world: {} } }, 'lootalulu')) assert.ok(Math.hypot(p.x - x, p.z - z) > 5, `${name} stands beside it`);
    assert.ok(!world.get('lootalulu').world.isDeepWater(x, z));
  }
});

test('online: only at a fire, one piece at a time, a ham makes two, and nothing is lost with a full backpack', (t) => {
  const g = start(t), [x, z] = COOK_FIRES.lootalulu[0];
  g.inv.L.exp = I.expForLevel(20); g.give(2666, 2); g.give(2671, 1); g.give(2667, 1);
  g.at('lootalulu', x + 12, z); assert.match(g.cook(2666), /Stand at a campfire/); assert.equal(g.have(2666), 2);
  g.at('lootalulu', x + 1.2, z);
  assert.match(g.cook(2666), /You cook a smoked roast/); assert.deepEqual([g.have(2666), g.have(40027)], [1, 1]);
  assert.match(g.cook(2671), /You cook 2 smoked roasts/); assert.deepEqual([g.have(2671), g.have(40027)], [0, 3]);
  assert.match(g.cook(2667), /You cook a fish/); assert.equal(g.have(40340), 1);
  assert.match(g.cook(2667), /Needs 1 more raw fish/); assert.equal(g.have(40340), 1);
  assert.match(g.cook(40027), /can't make|Stand at your/, 'the roast itself is no recipe');
  const f = cookFires('newisland', world.get('newisland').meta)[0]; g.at('newisland', f.x + 1.2, f.z); assert.match(g.cook(2666), /You cook/);
});

test('cooked food gives twice the health for as long as it lasts, then raw food goes on as before', (t) => {
  const g = start(t), { inv, clock, ctx, s } = g, c = s.character; c.level = 20; inv.L.exp = I.expForLevel(20);
  assert.ok(inv.eatFood(itemById(2666))); assert.equal(inv.fedHeal(), 1);
  assert.ok(inv.eatFood(itemById(40027))); assert.equal(inv.fedHeal(), 2);
  assert.equal(Math.round(inv.fullSeconds()), 180 + 360); assert.equal(Math.round(inv.cookedSeconds()), 360);
  c.hp = 10; for (let i = 0; i < 540; i++) { regenStep(ctx, s, 1, inv); clock.now += 1000; }
  assert.ok(Math.abs(c.hp - (10 + 120 + 30)) <= 2, `health ${c.hp}`);
  assert.equal(inv.fedHeal(), 1); const hp = c.hp; for (let i = 0; i < 30; i++) { regenStep(ctx, s, 1, inv); clock.now += 1000; } assert.equal(c.hp, hp, 'hungry again');
  for (let i = 0; i < 3; i++) assert.ok(inv.eatFood(itemById(40027))); assert.equal(inv.eatFood(itemById(40027)), false, 'twenty minutes at most, as with raw food');
  assert.ok(page.includes('Math.floor(magic.foodTick/6)*inv.fedHeal()'), 'single player counts the same');
});

test('F186, F187: no strong creature stands beside the beginners\' ways on Lootalulu any more', () => {
  const { mapSpawnList } = game['app/game/map-spawns.js'], live = mapSpawnList({ areaKey: 'lootalulu', ...world.get('lootalulu') });
  const near = (kind, x, z, r) => live.filter((s) => s.type === kind && !s.inCave && Math.hypot(s.pos[0] - x, s.pos[2] - z) < r).length;
  for (const [kind, x, z] of [['Emerald Hornwing', -60, -110], ['Cyclops', -300, 120], ['Cyclops', -220, 240], ['Nomad', 400, 60]]) assert.equal(near(kind, x, z, 40), 0, `${kind} at ${x}, ${z}`);
  assert.equal(near('Kongra', 27, -68, 150), 0);
  for (const [kind, x, z] of [['Emerald Hornwing', 100, -200], ['Cyclops', -320, 170], ['Cyclops', -290, 200], ['Nomad', 400, 0]]) assert.equal(near(kind, x, z, 1), 1, `${kind} still lives on the island, at ${x}, ${z}`);
  assert.ok(near('Kongra', 190, -170, 60) >= 4, 'the temple keeps its Kongras');
});
