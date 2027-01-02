// Q59 (CM, 2026-12-27): "Party quests should count for everyone nearby in the party." A kill counts for the quests of every member on
// the same map within the 30 metres that also share experience, whatever their level.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { openInventory } from '../src/characters.mjs';
import { inventoryOf } from '../src/inventory.mjs';
import * as hq from '../src/hq.mjs';
import * as party from '../src/party.mjs';
import * as pets from '../src/pets.mjs';
import * as quests from '../src/quests.mjs';

const game = loadGameModules().modules;

function server(t) {
  const problems = [], log = { info() {}, warn: (m) => problems.push(m), error: (m, e) => problems.push(`${m} ${e?.stack}`) }, db = openDb(':memory:');
  const ctx = { db, game, players: new Map(), config: { world: {}, server: {} }, tick: { n: 0, now: Date.now(), dt: 0.05 }, log, creatures: new Map(), world: { get: () => null }, ...createEvents(log) };
  for (const p of [pets, quests, hq, party]) p.start(ctx);
  t.after(() => { assert.deepEqual(problems, []); db.close(); });
  const player = (name, level = 20) => {
    const account = db.accounts.create({ name, passHash: 'x' }), data = { inv: {} };
    openInventory(ctx, data.inv, 'knight');
    const { id } = db.characters.create({ accountId: account.id, name, vocation: 'knight', level, xp: 0, area: 'island', x: 0, y: 0, z: 0, hp: 100, mana: 10, look: {}, data });
    const s = { id, account, character: db.characters.byId(id), area: 'island', pos: { x: 0, y: 0, z: -400, yaw: 0 }, sees: new Set(), got: [], send(m) { s.got.push(m); }, sendRaw() {} };
    s.party = (op, more = {}) => party.messages.party(s, { t: 'party', op, ...more }, ctx);
    s.read = () => s.got.splice(0).filter((m) => m.t === 'sys').map((m) => m.text).join(' | ');
    ctx.players.set(id, s); ctx.emit('player:enter', s);
    return s;
  };
  const dies = (name, killer, more = {}) => { const c = { nid: 7, def: { name, experience: 5 }, x: 0, y: 0, z: 0, ...more }, loot = []; ctx.emit('creature:loot', c, killer, loot); ctx.emit('creature:death', c, killer); return loot; };
  return { ctx, player, dies };
}
const three = (t) => {
  const s = server(t), [a, b, c] = [s.player('Anna', 60), s.player('Bertil', 1), s.player('Cecilia')];
  for (const p of [b, c]) { a.party('invite', { id: p.id }); p.party('accept'); }
  return { ...s, a, b, c, all: [a, b, c] };
};

test('Voyage Supplies: a rat counts for the friend close by, not for the one far off', (t) => {
  const { ctx, a, b, c, all, dies } = three(t), rats = () => all.map((p) => quests.voyageOf(inventoryOf(ctx, p)).rats);
  c.pos.x = 31; dies('Rat', a); assert.deepEqual(rats(), [1, 1, 0]);
  assert.doesNotMatch(b.read(), /Voyage supplies/, 'M41: the quest box counts them, the chat repeated it');
  c.pos.x = 30; dies('Rat', b); assert.deepEqual(rats(), [2, 2, 1]);
  b.area = 'huntingisland'; dies('Rat', a); assert.deepEqual(rats(), [3, 2, 2], 'on another map');
  b.area = 'island'; dies('Rat', a); assert.deepEqual(rats(), [3, 3, 3], 'who has three stays at three');
  const done = quests.voyageOf(inventoryOf(ctx, a)); done.completed = true;
  assert.deepEqual(dies('Rat', a), [{ id: 2666, n: 2 }], 'the friend still needs the meat');
  for (const p of [b, c]) quests.voyageOf(inventoryOf(ctx, p)).completed = true;
  assert.deepEqual(dies('Rat', a), [], 'nobody does');
  c.party('leave');
});

test('missions, the rat job, the outfit hunts and the island quest count for the party, the calling card only for the killer', (t) => {
  const { ctx, a, b, c, dies } = three(t), kit = (p) => quests.kitnoOf(ctx, p), inv = (p) => inventoryOf(ctx, p);
  for (const p of [a, b, c]) { kit(p).s.active = true; inv(p).changed(); game['app/data/capture.js'].questState(inv(p).L).net = { s: 'active', n: 0 }; }
  c.pos.z += 31;
  dies('Rat', a);
  assert.deepEqual([a, b, c].map((p) => Object.values(kit(p).s.count)[0] ?? 0), [1, 1, 0]);
  assert.deepEqual([a, b, c].map((p) => game['app/data/capture.js'].questState(inv(p).L).net.n), [1, 1, 0]);
  assert.match(b.read(), /Mission: /);
  assert.deepEqual([a, b].map((p) => ctx.questers(p).length), [2, 2]);
  const cards = [a, b].map((p) => JSON.stringify(inv(p).data).match(/"k":(\d+)/)?.[1] ?? '0'); assert.deepEqual(cards, ['1', '0']);
  // the guardian in Gully's tunnel
  for (const p of [a, b]) { p.area = 'newisland'; Object.assign(inv(p).L.homeQuest ||= {}, { step: 3, boss: false, chart: false, camps: {} }); }
  dies('Giant Spider', a, { hqBoss: a.id });
  assert.deepEqual([a, b].map((p) => inv(p).L.homeQuest.boss), [true, true]);
});

test('without a party only the killer counts', (t) => {
  const s = server(t), a = s.player('Anna'), b = s.player('Bertil');
  s.dies('Rat', a); assert.deepEqual([a, b].map((p) => quests.voyageOf(inventoryOf(s.ctx, p)).rats), [1, 0]);
});

test('friend to friend, without a server, the killer tells the same members, and theirs count', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), at = page.indexOf('function questForParty(c) {'), sent = [];
  assert.ok(at > 0);
  const why = { b: 'level', c: 'far', d: 'map', e: 'away', f: '' };
  const g = vm.createContext({ ONLINE: null, partyWhyNot: (id) => why[id] ?? '', net: { on: true, myId: 'h', party: { mine: () => ({ members: ['h', ...Object.keys(why)] }) }, sendTo: (id, m) => sent.push(id + m.what) } });
  vm.runInContext(page.slice(at, page.indexOf('\n}\n', at) + 2) + '\nquestForParty({ def: { name: "Rat" } });', g);
  assert.deepEqual(sent, ['bRat', 'fRat']);
  assert.match(page, /const SOCIAL = new Set\([^)]*'pquest'/); assert.match(page, /case 'pxp': case 'pquest': try/);
  assert.match(page, /if \(!why \|\| why === 'level'\) questKills\(/);
});

test('the quests from level 25 count for the party too, at any level, and only up to the number asked for (L182)', (t) => {
  const { ctx, a, b, c, dies } = three(t), on = (id) => { const { MISSIONS } = game['app/game/kitno.js']; return MISSIONS.find((m) => m.id === id).kill; };
  const take = (id) => { for (const p of [a, b, c]) { inventoryOf(ctx, p).data.kitno = { m: 5, did: [], on: id, active: true, count: {} }; inventoryOf(ctx, p).changed(); } };
  const counts = () => [a, b, c].map((p) => ({ ...quests.kitnoOf(ctx, p).s.count }));
  take('tarantula'); assert.deepEqual(on('tarantula'), [['tarantula', 20], ['carrionworm', 10]]);
  c.pos.x = 31; for (let i = 0; i < 12; i++) { dies('Tarantula', i % 2 ? a : b); dies('Carrion Worm', a); }
  assert.deepEqual(counts(), [{ tarantula: 12, carrionworm: 10 }, { tarantula: 12, carrionworm: 10 }, {}], 'level 1 or 60, whoever struck; not the friend too far off');
  c.pos.x = 0; for (let i = 0; i < 9; i++) dies('Tarantula', c);
  assert.deepEqual(counts().map((k) => k.tarantula), [20, 20, 9]);
  take('cyclops'); dies('Cyclops', b); dies('Demon', b); assert.deepEqual(counts(), Array(3).fill({ cyclopscave: 1 }));
  take('demon'); dies('Demon', b); dies('Demon', a); assert.deepEqual(counts(), Array(3).fill({ demon: 1 }));
});

test('the page and the server offer the same trophies, however far you are with Grizzly Adams (L182)', async (t) => {
  const { DECOR, decorChoice } = await import('../src/decor.mjs'), s = server(t), a = s.player('Anna', 60), inv = inventoryOf(s.ctx, a);
  const src = fs.readFileSync(GAME_PAGE, 'utf8'), list = vm.runInNewContext(src.match(/var DECOR_TROPHIES = (\[[\s\S]*?\n\]);/)[1]);
  assert.match(src, /for \(const \[id, cr, name, mi\] of DECOR_TROPHIES\)[^\n]*ok: \(\) => kitno\.has\(mi\)/);
  const stages = [{ m: 0 }, { m: 5 }, { m: 5, active: true, count: { cyclops: 3 } }, { m: 6 }, { m: 6, did: ['tarantula'] }, { m: 7, did: ['tarantula', 'cyclops'], on: 'demon', active: true }, { m: 7, did: ['demon', 'tarantula'] }, { m: 8, did: ['demon', 'tarantula', 'cyclops'] }];
  const seen = stages.map((k) => {
    inv.data.kitno = { active: false, count: {}, ...k }; inv.changed();
    const page = [...list].filter(([, , , mi]) => quests.kitnoOf(s.ctx, a).has(mi)).map(([id]) => 't_' + id).sort();
    assert.deepEqual(DECOR.filter((D) => page.includes(D.id) || list.some(([id]) => 't_' + id === D.id)).filter((D) => decorChoice(s.ctx, a, inv, D.id).D).map((D) => D.id).sort(), page, JSON.stringify(k));
    return page.filter((id) => /demon|tarantula/.test(id)).join();
  });
  assert.deepEqual(seen, ['', '', '', 't_demon', 't_tarantula', 't_tarantula', 't_demon,t_tarantula', 't_demon,t_tarantula']);
});

test('the five hunts from level 45 to 60 count for the party too, and only up to the number asked for (L186)', (t) => {
  const { ctx, a, b, c, dies } = three(t), all = [a, b, c], { TOWN_HUNTS } = game['app/game/town-hunts.js'], { MISSIONS, PREY } = game['app/game/kitno.js'];
  // [creature, number], and what each of the three has of it
  const hunts = [...['ship', 'kings', 'graveyard'].map((id) => [id, TOWN_HUNTS[id].area, TOWN_HUNTS[id].hunt.map(([name, , n]) => [name, n]),
    (inv) => { inv.data.townHunts = { [id]: { s: 1, k: {} } }; }, (p, name) => inventoryOf(ctx, p).data.townHunts[id].k[name] || 0]),
  ...['wyrm', 'dragon'].map((id) => [id, 'newisland', MISSIONS.find((m) => m.id === id).kill.map(([prey, n]) => [PREY[prey].names[0], n]),
    (inv) => { inv.data.kitno = { m: 7, did: [], on: id, active: true, count: {} }; }, (p, name) => quests.kitnoOf(ctx, p).s.count[Object.keys(PREY).find((k) => PREY[k].names[0] === name)] || 0])];
  for (const [id, area, prey, take, has] of hunts) {
    for (const p of all) { p.area = area; take(inventoryOf(ctx, p)); inventoryOf(ctx, p).changed(); }
    for (const [name, n] of prey) {
      c.pos.x = 31; dies(name, a); dies(name, b); assert.deepEqual(all.map((p) => has(p, name)), [2, 2, 0], `${id}: ${name}, a friend too far off`);
      c.pos.x = 0; for (let i = 0; i < n - 1; i++) dies(name, all[i % 3]); assert.deepEqual(all.map((p) => has(p, name)), [n, n, n - 1], `${id}: ${name}, no more than ${n}`);
    }
  }
});
