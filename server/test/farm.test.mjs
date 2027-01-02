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

const game = loadGameModules().modules, HOUR = 3600e3, DAY = 24 * HOUR;
// these try how building works, on the old Mainland's flat ground, where no house may go any more (F163)
game['app/game/build.js'].Build.prototype.anywhere = true;
const HOE = 2552, CAN = 7734, PICK = 2553, SCYTHE = 40201, CARROT = 2684, PEAS = 12639, MELON = 2682;
const FIELD = { x: -120, z: -160 };   // the wolf woods clearing

async function server(t, { db = openDb(':memory:'), clock = { now: 1.7e12 } } = {}) {
  t.mock.method(Date, 'now', () => clock.now);
  const errors = [], log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e && e.stack}`) };
  const world = await createWorld({ game, keys: [], startArea: 'rookgaard' });
  const ctx = { db, game, world, players: new Map(), config: { world: { start_area: 'rookgaard' } }, tick: { n: 0, dt: 0.05 }, log, ...createEvents(log) };
  bags.start(ctx); build.start(ctx); farm.start(ctx);
  t.after(() => assert.deepEqual(errors, []));
  const player = (name, at = FIELD, things = [HOE, CAN, PICK, SCYTHE]) => {
    const account = db.accounts.create({ name, passHash: 'x' }), data = { inv: {} };
    openInventory(ctx, data.inv, 'knight').L.exp = 4200;
    const pos = { ...world.standSpot('rookgaard', at.x, at.z), yaw: 0 };
    const { id } = db.characters.create({ accountId: account.id, name, vocation: 'knight', level: 8, xp: 4200, area: 'rookgaard', ...pos, hp: 100, mana: 10, look: {}, data });
    const s = { account, character: db.characters.byId(id), area: 'rookgaard', pos, seq: 0, sees: new Set(), got: [], send(m) { const r = checkServer(m); assert.ok(r.ok, r.error); s.got.push(structuredClone(m)); } };
    ctx.players.set(id, s); ctx.emit('player:enter', s);
    s.inv = bags.inventoryOf(ctx, s);
    s.give = (item, n = 1) => bags.change(ctx, [s], () => assert.ok(s.inv.give(item, n)));
    s.have = (item) => (s.inv.bagIndex(item) >= 0 ? s.inv.count(item) : 0);
    /** the server's answer: the text of a refusal, or undefined */
    s.farm = (op, o = {}) => { const r = check({ t: 'farm', op, ...o }); assert.ok(r.ok, r.error); clock.now += 1000; s.got.length = 0; farm.messages.farm(s, r.msg, ctx); return s.got.find((m) => m.t === 'sys' && m.kind === 'warn')?.text; };
    s.plots = () => s.got.filter((m) => m.t === 'plots').flatMap((m) => m.add);
    for (const it of things) s.give(it);
    return s;
  };
  const rows = () => db.worldObjects.forArea('rookgaard').filter((r) => r.kind === 'plot');
  const look = () => { for (let i = 0; i < 20; i++) { ctx.tick.n++; farm.tick(ctx); } };
  return { ctx, db, player, rows, look, clock };
}

test('what the tools do is still what the game\'s main script does', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8');
  const text = ['toolCells(kind)', 'useHoe(it, held)', 'useWateringCan(it)', 'useScythe(it)'].map((f) => { const at = page.indexOf(`\nfunction ${f} {`); assert.ok(at > 0, f); return page.slice(at, page.indexOf('\n}\n', at)); }).join('');
  const hash = crypto.createHash('sha256').update(text.replace(/\/\/.*$/gm, '').replace(/\s+/g, '')).digest('hex').slice(0, 16);
  assert.equal(hash, '38f86113d99282af', 'a farming tool in the game changed: change src/farm.mjs the same way if it needs it, then this number');
});

test('dig, plant, water, wait, harvest, break up', async (t) => {
  const s = await server(t), a = s.player('Anna');
  a.give(CARROT, 5);
  assert.equal(a.farm('till', { yaw: 0 }), undefined);
  const [[id, x, z, crop, , , , , mine]] = a.plots();
  assert.equal(id, game['app/game/crops-core.js'].plotId(a.pos.x, a.pos.z + 1.1));
  assert.deepEqual([x, z, crop, mine], [Math.floor(a.pos.x) + 0.5, Math.floor(a.pos.z + 1.1) + 0.5, 0, true]);
  assert.match(a.farm('till', { yaw: 0 }), /already dug/);
  assert.match(a.farm('plant', { id, item: 2148 }), /none of that/);
  assert.equal(a.farm('plant', { id, item: CARROT }), undefined);
  assert.equal(a.have(CARROT), 4);
  assert.match(a.farm('plant', { id, item: CARROT }), /already growing/);
  assert.equal(a.have(CARROT), 4, 'a refused planting costs nothing');
  s.clock.now += 5 * HOUR;
  assert.match(a.farm('harvest', { id }), /Not ripe yet \(1 h more/, 'nothing grows on dry soil');
  assert.equal(a.farm('water', { yaw: 0 }), undefined);
  assert.equal(a.character.data.inv.can, 39);
  assert.equal(a.plots()[0][6], 6 * HOUR);
  s.clock.now += HOUR / 2;
  assert.match(a.farm('harvest', { id }), /Not ripe/);
  s.clock.now += HOUR / 2;
  assert.match(a.farm('clear', { id }), /Harvest it first/);
  assert.equal(a.farm('harvest', { id }), undefined);
  assert.ok(a.have(CARROT) >= 5 && a.have(CARROT) <= 7);
  assert.equal(a.farm('clear', { id }), undefined);
  assert.deepEqual(a.got.find((m) => m.t === 'plots').gone, [id]);
  assert.equal(s.rows().length, 0);
});

test('a plant that grows back is dug up with the pick, at the second swing (L19)', async (t) => {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil');
  a.give(PEAS, 1); a.farm('till', { yaw: 0 }); const [[id]] = a.plots(); a.farm('plant', { id, item: PEAS }); a.farm('water', { yaw: 0 });
  s.clock.now += 3 * HOUR;
  assert.match(a.farm('clear', { id }), /Harvest it first/, 'ripe peas are not lost by a swing');
  a.farm('harvest', { id });
  assert.match(a.farm('clear', { id }), /Swing the pick again to dig up the /);
  s.clock.now -= 800; assert.match(a.farm('clear', { id }), /again/, 'a double click is one swing');
  s.clock.now += 7000; assert.match(a.farm('clear', { id }), /again/, 'and later on it asks again');
  assert.equal(b.farm('clear', { id }), 'That belongs to someone else.');
  assert.equal(a.farm('clear', { id }), undefined);
  assert.equal(a.plots().at(-1)[3], 0, 'the plot is empty');
  assert.equal(s.rows().length, 1); assert.equal(s.rows()[0].data.crop, 0, 'and saved like that');
  assert.equal(a.farm('clear', { id }), undefined);
  assert.equal(s.rows().length, 0);
});

test('it is all still there after a restart, and grew meanwhile', async (t) => {
  const s = await server(t), a = s.player('Anna');
  a.give(PEAS, 1); a.farm('till', { yaw: 0 }); const [[id]] = a.plots(); a.farm('plant', { id, item: PEAS }); a.farm('water', { yaw: 0 });
  s.clock.now += 3 * HOUR;
  const again = await server(t, { db: s.db, clock: s.clock }), b = again.player('Bertil', { x: FIELD.x + 5, z: FIELD.z });
  again.look();
  const [row] = b.plots();
  assert.deepEqual([row[0], row[3], row[4], row[8]], [id, PEAS, 3, false], 'ripe, and not his');
  again.clock.now += 31 * DAY;
  await server(t, { db: s.db, clock: again.clock });
  assert.equal(s.rows().length, 0, 'nobody came back for a month');
});

test('only you and your party can use your plots; anyone can water them', async (t) => {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil');
  b.give(CARROT, 3); a.give(CARROT, 1);
  a.farm('till', { yaw: 0 }); const [[id]] = a.plots();
  for (const [op, o] of [['plant', { id, item: CARROT }], ['harvest', { id }], ['clear', { id }]]) assert.equal(b.farm(op, o), 'That belongs to someone else.');
  a.farm('plant', { id, item: CARROT });
  assert.equal(b.farm('water', { yaw: 0 }), undefined);
  s.clock.now += 2 * HOUR;
  assert.equal(b.farm('reap', { yaw: 0 }), 'Nothing ripe or grassy within reach.');
  s.ctx.party = { same: () => true };
  assert.equal(b.farm('reap', { yaw: 0 }), undefined);
  assert.ok(b.have(CARROT) > 3);
});

test('tools: needed, and better ones reach further', async (t) => {
  const s = await server(t), a = s.player('Anna', FIELD, []);
  for (const [op, why] of [['till', 'a hoe'], ['water', 'a watering can'], ['reap', 'a scythe or sickle']]) assert.equal(a.farm(op, { yaw: 0 }), `You need ${why}. Farmer John sells them.`);
  for (const it of [HOE, CAN]) a.give(it);
  bags.change(s.ctx, [a], () => { a.inv.L.tools = { hoe: { t: 3, b: [{ k: 'fertile', r: 4 }] }, can: { t: 3, b: [{ k: 'flowing', r: 4 }] } }; a.inv.data.can = 1; });
  assert.equal(a.farm('till', { yaw: 0 }), undefined);
  const made = a.plots();
  assert.ok(made.length > 3 && made.length <= 9, `${made.length} plots`);
  assert.ok(made.every((p) => p[7] === 0.3));
  assert.equal(a.farm('water', { yaw: 0 }), undefined);
  assert.equal(a.plots().length, made.length);
  assert.equal(a.plots()[0][6], 11 * HOUR);
  assert.match(a.farm('water', { yaw: 0 }), /can is empty/);
});

test('a can fills only at water', async (t) => {
  const s = await server(t), a = s.player('Anna'), { world } = s.ctx.world.get('rookgaard');
  a.farm('till', { yaw: 0 }); a.farm('water', { yaw: 0 });
  assert.equal(a.character.data.inv.can, 39);
  t.mock.method(world, 'waterAt', () => a.pos.y + 1);
  assert.equal(a.farm('water', { yaw: 0 }), undefined);
  assert.equal(a.character.data.inv.can, 40);
  assert.match(a.farm('till', { yaw: 1.6 }), /dry land/);
});

test('where you can\'t farm', async (t) => {
  const s = await server(t), a = s.player('Anna'), town = s.player('Tom', { x: 3, z: 3 });
  assert.equal(town.farm('till', { yaw: 0 }), "You can't farm in a safe zone. Go further from the town.");
  a.farm('till', { yaw: 0 }); const [[id]] = a.plots();
  a.pos.x += 6;
  assert.equal(a.farm('clear', { id }), 'Go closer first.');
  assert.match(a.farm('clear', { id: '1_1' }), /not there any more/);
  a.pos.y += 5;
  assert.equal(a.farm('till', { yaw: 0 }), 'Stand on the ground you want to dig.');
  a.pos.y -= 5;
  bags.change(s.ctx, [town], () => { for (const n of Object.values(game['app/game/build.js'].BUILD_MATERIALS)) town.inv.give(n, 500); });
  Object.assign(town.pos, s.ctx.world.standSpot('rookgaard', FIELD.x + 6, FIELD.z + 5));
  build.messages.build(town, check({ t: 'build', kind: 'foundation', tier: 'wood', x: town.pos.x, y: town.pos.y, z: town.pos.z + 3, yaw: 0 }).msg, s.ctx);
  assert.equal(a.farm('till', { yaw: 0 }), "That is too close to someone else's building. Stay 12 m away from it, or join their party.");
  assert.equal(town.farm('till', { yaw: 0 }), 'Something is built there.');
  a.character.hp = 0;
  assert.equal(a.farm('till', { yaw: 0 }), 'You are dead.');
});

test('a full backpack or a failed save loses nothing', async (t) => {
  const s = await server(t), a = s.player('Anna');
  a.give(MELON, 1); a.farm('till', { yaw: 0 }); const [[id]] = a.plots(); a.farm('plant', { id, item: MELON });
  a.farm('water', { yaw: 0 }); s.clock.now += 6 * HOUR; a.farm('water', { yaw: 0 }); s.clock.now += 6 * HOUR;
  const { give } = a.inv;
  a.inv.give = () => false;
  assert.equal(a.farm('harvest', { id }), 'Make room in your backpack first.');
  assert.equal(a.farm('reap', { yaw: 0 }), 'Make room in your backpack first.');
  a.inv.give = give;
  const fail = t.mock.method(s.db.worldObjects, 'update', () => { throw new Error('disk full'); }), errors = t.mock.method(s.ctx.log, 'error', () => {});
  assert.equal(a.farm('harvest', { id }), "That didn't work. Try again.");
  assert.equal(errors.mock.callCount(), 1);
  assert.equal(a.have(MELON), 0);
  fail.mock.restore();
  assert.equal(a.farm('harvest', { id }), undefined);
  assert.equal(a.have(MELON), 1);
  assert.match(a.farm('harvest', { id }), /Nothing grows here/, 'never twice');
});

test('at most four actions a second', async (t) => {
  const s = await server(t), a = s.player('Anna');
  a.farm('till', { yaw: 0 });
  let answers = 0;
  for (let i = 0; i < 50; i++) { a.got.length = 0; farm.messages.farm(a, { t: 'farm', op: 'till', yaw: 0 }, s.ctx); answers += a.got.length; }
  assert.ok(answers <= 4, `${answers}`);
});

test('what a tool did is said, as the game says it (L26)', async (t) => {
  const s = await server(t), a = s.player('Anna'), { CROPS } = game['app/game/crops-core.js'];
  const said = () => a.got.filter((m) => m.t === 'sys').map((m) => `${m.kind}: ${m.text}`);
  a.give(PEAS, 1);
  a.farm('till', { yaw: 0 }); const [[id]] = a.plots(); assert.deepEqual(said(), []);
  a.farm('plant', { id, item: PEAS }); assert.deepEqual(said(), [`note: Planted ${CROPS[PEAS].name}: about ${CROPS[PEAS].grow} hours while watered.`]);
  a.farm('water', { yaw: 0 }); assert.deepEqual(said(), ['note: Watered 1 plot for 6 hours · can 39/40']);
  s.clock.now += 5.9 * HOUR; a.farm('water', { yaw: 0 }); s.clock.now += 5.9 * HOUR;
  a.farm('harvest', { id }); assert.match(said().join(), /^loot: Harvested (an? |\d+ )?\S.*\. It will grow more .*s\. Keep it watered\.$/);
  const b = s.player('Bertil', { x: FIELD.x + 12, z: FIELD.z });
  b.farm('till', { yaw: 0 }); const [bid] = b.plots().find((p) => p[8]); b.farm('clear', { id: bid });
  assert.deepEqual(b.got.filter((m) => m.t === 'sys').map((m) => m.text), ['You break up the farm plot.']);
});

test('rain waters every plot, once a shower, and an abandoned plot still goes (L26)', async (t) => {
  const s = await server(t), a = s.player('Anna'), { showerOf, rainAt } = game['app/game/weather.js'], { DAY_SECS } = game['app/view/sky.js'], { WATER_MS } = game['app/game/crops-core.js'];
  a.farm('till', { yaw: 0 }); const [[id]] = a.plots(), plot = () => s.ctx.crops.list('rookgaard').find((p) => p.id === id);
  const rain = () => { do { s.ctx.tick.n++; } while (s.ctx.tick.n % 200); farm.tick(s.ctx); };
  let n = Math.floor(s.clock.now / 1000 / DAY_SECS) + 1; while (!showerOf(n)) n++;
  const S = showerOf(n);
  s.clock.now = (S.start - 60) * 1000; assert.equal(rainAt(s.clock.now / 1000), 0); rain(); assert.equal(plot().wetUntil, 0);
  s.clock.now = (S.start + 30) * 1000; rain(); assert.equal(plot().wetUntil, s.clock.now + WATER_MS);
  const wet = plot().wetUntil, was = s.rows()[0].data; assert.equal(was.wetUntil, wet, 'saved');
  s.clock.now += 60000; rain(); assert.equal(plot().wetUntil, wet, 'once is enough');
  assert.equal(was.left, wet - WATER_MS, 'nobody has touched it since');
  a.farm('water', { yaw: 0 }); assert.equal(s.rows()[0].data.left, undefined);
});

test('a plot nobody touches for 30 days goes while the server runs, not only at a start (L38)', async (t) => {
  const s = await server(t), a = s.player('Anna'), DAYS = (n) => { s.clock.now += n * DAY; };
  const minute = () => { do { s.ctx.tick.n++; } while (s.ctx.tick.n % 1200 !== 100); farm.tick(s.ctx); s.look(); };   // the test has one area, so each minute is its turn
  a.farm('till', { yaw: 0 }); const [[old]] = a.plots();
  DAYS(20); a.pos = { ...a.pos, x: a.pos.x + 4 }; a.farm('till', { yaw: 0 }); const fresh = s.rows().find((r) => r.data.id !== old).data.id;
  minute(); assert.equal(s.rows().length, 2);
  DAYS(11); a.got.length = 0; minute();
  assert.deepEqual(s.rows().map((r) => r.data.id), [fresh]);
  assert.deepEqual(s.ctx.crops.list('rookgaard').map((p) => p.id), [fresh]);
  assert.deepEqual(a.got.filter((m) => m.t === 'plots').flatMap((m) => m.gone), [old], 'whoever sees it is told');
  a.pos = { ...a.pos, x: a.pos.x - 4 }; assert.equal(a.farm('till', { yaw: 0 }), undefined, 'and it can be dug again'); assert.equal(s.rows().length, 2);
});

test('a field nobody touched for 30 days: its owner is told once, when they come in or at once if they are there (M46)', async (t) => {
  const s = await server(t), a = s.player('Anna'), b = s.player('Bertil', { x: FIELD.x + 12, z: FIELD.z }), said = (p) => p.got.filter((m) => m.t === 'sys' && /30 days/.test(m.text)).map((m) => `${m.kind}: ${m.text}`);
  const minute = () => { do { s.ctx.tick.n++; } while (s.ctx.tick.n % 1200 !== 100); farm.tick(s.ctx); };
  a.farm('till', { yaw: 0 }); a.pos = { ...a.pos, x: a.pos.x + 4 }; a.farm('till', { yaw: 0 }); b.farm('till', { yaw: 0 }); assert.equal(s.rows().length, 3);
  s.ctx.players.delete(a.character.id);
  s.clock.now += 31 * DAY; a.got.length = b.got.length = 0; minute(); assert.equal(s.rows().length, 0);
  assert.deepEqual(said(a), []); assert.equal(said(b).length, 1); assert.match(said(b)[0], /^note: Nobody has worked on 1 of your farm plots on .+ for 30 days, so it is plain ground again\./);
  s.ctx.players.set(a.character.id, a); s.ctx.emit('player:enter', a); s.ctx.emit('player:enter', a); s.ctx.emit('player:enter', b);
  assert.equal(said(a).length, 1, 'once'); assert.match(said(a)[0], /^note: Nobody has worked on 2 of your farm plots on .+ so they are plain ground again\./); assert.equal(said(b).length, 1);
  // and a field that went while the server was off
  a.pos = { ...a.pos, x: a.pos.x + 4 }; a.farm('till', { yaw: 0 }); assert.equal(s.rows().length, 1); s.clock.now += 31 * DAY;
  farm.start(s.ctx); assert.equal(s.rows().length, 0); assert.equal(said(a).length, 1);
});

test('the scythe takes the grass and ferns along, but not as a weapon (L26)', async (t) => {
  const s = await server(t), a = s.player('Anna'), W = s.ctx.world.areas.get('rookgaard').world;
  const fern = { id: 'fern', name: 'fern', give: [[90011, 2]], x: a.pos.x, y: a.pos.y, z: a.pos.z + 1, back: 0 }, stone = { ...fern, id: 'stone', name: 'stone' };
  W.gatherables = [fern, stone];
  assert.equal(a.farm('reap', { yaw: 0, swing: true }), 'Nothing ripe or grassy within reach.');
  assert.equal(a.farm('reap', { yaw: 0 }), undefined);
  assert.equal(a.have(90011), 2); assert.ok(fern.back > s.clock.now); assert.equal(stone.back, 0);
  assert.deepEqual(a.got.find((m) => m.t === 'plants').down.length, 1);
  assert.equal(a.farm('reap', { yaw: 0 }), 'Nothing ripe or grassy within reach.');
});
