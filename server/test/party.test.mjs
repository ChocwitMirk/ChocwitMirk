import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { check, checkServer } from '../shared/protocol.mjs';
import { openDb } from '../src/db/index.mjs';
import { createEvents } from '../src/events.mjs';
import { openInventory } from '../src/characters.mjs';
import * as bags from '../src/inventory.mjs';
import * as chat from '../src/chat.mjs';
import * as combat from '../src/combat.mjs';
import * as loot from '../src/loot.mjs';
import * as party from '../src/party.mjs';

const game = loadGameModules().modules;

function server(t) {
  const clock = { now: 1.7e12 }; t.mock.method(Date, 'now', () => clock.now);
  const errors = [], log = { info() {}, warn() {}, error: (m, e) => errors.push(`${m} ${e && e.stack}`) }, db = openDb(':memory:');
  const rat = { nid: 7, kind: 'Rat', x: 1, y: 0, z: 0, radius: 0.3, def: { name: 'Rat', experience: 100, loot: [{ id: 2148, chance: 100000 }] } };
  const sim = { list: [rat], hit: (r) => { r.dead = true; return 20; } };
  const ctx = { db, game, players: new Map(), config: { world: { xp_rate: 1, loot_rate: 1 }, server: {} }, tick: { n: 0, now: clock.now }, log, world: { get: () => ({ world: { wallBetween: () => false } }) }, creatures: new Map([['rookgaard', { sim, byNid: () => rat }]]), ...createEvents(log) };
  for (const p of [chat, combat, loot, party]) p.start(ctx);
  t.after(() => { assert.deepEqual(errors, []); db.close(); });
  const step = (ms = 1000) => { clock.now += ms; ctx.tick.now = clock.now; ctx.tick.n = 20; party.tick(ctx); };
  const player = (name) => {
    const account = db.accounts.create({ name, passHash: 'x' }), data = { inv: {} };
    openInventory(ctx, data.inv, 'knight').L.exp = 4200;
    const { id } = db.characters.create({ accountId: account.id, name, vocation: 'knight', level: 8, xp: 4200, area: 'rookgaard', x: 0, y: 0, z: 0, hp: 100, mana: 10, look: {}, data });
    const s = { id, name, account, character: db.characters.byId(id), area: 'rookgaard', pos: { x: 0, y: 0, z: 0, yaw: 0 }, sees: new Set(), got: [], send(m) { const r = checkServer(m); assert.ok(r.ok, r.error); s.got.push(structuredClone(m)); } };
    s.enter = () => { ctx.players.set(id, s); ctx.emit('player:enter', s); };
    s.leave = () => { ctx.emit('player:leave', s); ctx.players.delete(id); };
    s.do = (m) => { const r = check(m); assert.ok(r.ok, r.error); clock.now += 1300; s.got.length = 0; const handlers = { ...chat.messages, ...combat.messages, ...loot.messages, ...party.messages }; handlers[m.t](s, r.msg, ctx); return s.got.filter((x) => x.t === 'sys').map((x) => x.text).join(' | '); };
    s.party = (op, more = {}) => s.do({ t: 'party', op, ...more });
    s.says = (text, ch = 'say') => s.do({ t: 'chat', ch, text });
    s.last = () => { const m = s.got.filter((x) => x.t === 'party').at(-1); return m && [m.leader, m.members.map((x) => x.name + (x.online ? '' : '?')).join()]; };
    s.xp = () => bags.inventoryOf(ctx, s).L.exp - 4200;
    s.enter();
    return s;
  };
  return { ctx, clock, rat, step, player };
}

test('invite, join, leave, remove, and who may do what', (t) => {
  const s = server(t), [a, b, c] = ['Anna', 'Bertil', 'Cecilia'].map(s.player);
  assert.match(b.party('accept'), /run out/); assert.match(a.party('leave'), /not in a party/); assert.match(a.party('invite', { id: a.id }), /yourself/); assert.match(a.party('invite', { id: 999 }), /not online/);
  assert.equal(a.party('invite', { id: b.id }), 'You invited Bertil to your party.');
  assert.deepEqual(b.got.find((m) => m.t === 'pinv'), { t: 'pinv', from: a.id, name: 'Anna' });
  assert.match(c.party('invite', { id: b.id }), /another invitation/);
  a.got.length = 0;
  assert.match(b.party('accept'), /Bertil joined Anna's party/);
  assert.deepEqual(a.last(), [a.id, 'Anna,Bertil']); assert.deepEqual(b.last(), [a.id, 'Anna,Bertil']);
  assert.equal(c.got.some((m) => m.t === 'party'), false, 'nobody else hears about it');
  for (const op of ['kick', 'ff']) assert.match(b.party(op, op === 'ff' ? { on: true } : { id: a.id }), /leader/);
  assert.match(b.party('invite', { id: c.id }), /leader/);
  assert.equal(s.ctx.party.friendlyFire(a.id, b.id), false); a.party('ff', { on: true }); assert.equal(s.ctx.party.friendlyFire(a.id, b.id), true);
  a.party('invite', { id: c.id }); assert.match(c.party('decline'), /^$/); assert.match(a.got.at(-1).text, /said no/);
  a.party('invite', { id: c.id }); s.clock.now += 61000; assert.match(c.party('accept'), /run out/);
  a.party('invite', { id: c.id }); c.party('accept');
  assert.match(a.party('kick', { id: b.id }), /Bertil was removed/); assert.deepEqual(b.last(), [0, '']); assert.equal(s.ctx.party.same(a.id, b.id), false);
  assert.match(a.party('leave'), /You left/); assert.deepEqual(c.last(), [0, ''], 'a party of one is over');
});

test('a party holds six, and actions are limited', (t) => {
  const s = server(t), all = ['A1', 'B2', 'C3', 'D4', 'E5', 'F6', 'G7'].map((n) => s.player(n + 'x'));
  for (const p of all.slice(1, 6)) { all[0].party('invite', { id: p.id }); p.party('accept'); }
  assert.match(all[0].party('invite', { id: all[6].id }), /6 at most/);
  all[0].got.length = 0;
  for (let i = 0; i < 30; i++) party.messages.party(all[0], { op: 'ff', on: i % 2 === 0 }, s.ctx);
  assert.equal(all[0].got.filter((m) => /Friendly fire is/.test(m.text)).length, 5, 'one action went into the invitation');
});

test('everything in chat, and party chat', (t) => {
  const s = server(t), [a, b, c] = ['Anna', 'Bertil', 'Cecilia'].map(s.player);
  assert.match(a.says('/party'), /Say "\/party invite/); assert.match(a.says('hi', 'party'), /not in a party/); assert.match(a.says('/party invite Nobody'), /Nobody is not online/);
  assert.match(a.says('/party invite bertil'), /You invited Bertil/); assert.match(b.got.at(-1).text, /Anna invited you to their party/);
  b.says('/party join'); assert.match(a.says('/party'), /Anna \(leader\), Bertil/);
  b.got.length = c.got.length = 0; assert.equal(a.says('psst', 'party'), '');
  assert.equal(b.got.find((m) => m.t === 'chat').text, 'psst'); assert.equal(a.got.find((m) => m.t === 'chat').ch, 'party'); assert.equal(c.got.length, 0);
  assert.match(a.says('/party ff on'), /Friendly fire is ON/); assert.match(a.says('/party ff maybe'), /Say "/); assert.match(a.says('/party remove Cecilia'), /not in your party/);
  assert.match(a.says('/party remove Bertil'), /removed/);
  c.got.length = 0; a.says('/partying'); assert.equal(c.got.find((m) => m.t === 'chat')?.text ?? '/partying', '/partying', 'other words are just words');
});

test('a lost connection keeps the place for two minutes', (t) => {
  const s = server(t), [a, b, c] = ['Anna', 'Bertil', 'Cecilia'].map(s.player);
  for (const p of [b, c]) { a.party('invite', { id: p.id }); p.party('accept'); }
  a.leave(); b.got.length = 0; s.step();
  assert.deepEqual(b.last(), [a.id, 'Anna?,Bertil,Cecilia']);
  s.step(60000); a.got.length = 0; a.enter(); assert.deepEqual(a.last(), [a.id, 'Anna,Bertil,Cecilia']);
  s.step(120000); assert.equal(s.ctx.party.same(a.id, b.id), true);
  a.leave(); b.got.length = 0; s.step(121000);
  assert.deepEqual(b.last(), [b.id, 'Bertil,Cecilia'], 'the next one leads'); assert.equal(b.got.find((m) => m.t === 'sys').text, 'Anna was away for two minutes and is no longer in the party. Bertil leads the party now.');
  const told = (p) => p.got.some((m) => m.t === 'sys' && /you are no longer in the party/.test(m.text));
  a.got.length = 0; a.enter(); assert.ok(told(a), 'and Anna hears it when she comes back'); a.leave(); a.got.length = 0; a.enter(); assert.ok(!told(a), 'once');
  c.got.length = 0; s.step(); assert.equal(c.got.length, 0, 'nothing new, nothing sent');
});

test('while an owner is away, whoever was in their last party is still their friend, until one of them leaves it (F163)', (t) => {
  const s = server(t), [a, b, c] = ['Anna', 'Bertil', 'Cecilia'].map(s.player), home = (o, p) => s.ctx.party.atHome(o.id, p.id);
  a.party('invite', { id: b.id }); b.party('accept'); assert.equal(home(a, b), false, 'she is here');
  a.leave(); assert.equal(home(a, b), true); assert.equal(home(a, c), false);
  s.step(121000); s.step(); assert.equal(s.ctx.party.same(a.id, b.id), false); assert.equal(home(a, b), true, 'the party ended long ago');
  assert.deepEqual(s.ctx.db.kv.get('party.home'), { [a.id]: [b.id] }, 'kept for after a restart');
  a.enter(); s.ctx.emit('save'); a.leave(); assert.equal(home(a, b), true, 'and after an evening alone');
  a.enter(); a.party('invite', { id: b.id }); b.party('accept'); s.ctx.emit('save'); b.party('leave'); a.leave();
  assert.equal(home(a, b), false, 'he left it');
  a.enter(); a.party('invite', { id: b.id }); b.party('accept'); a.party('invite', { id: c.id }); c.party('accept'); a.party('kick', { id: b.id }); a.leave();
  assert.deepEqual([home(a, b), home(a, c)], [false, true], 'removed');
  s.step(121000); s.step(); a.enter(); assert.equal(s.ctx.party.same(a.id, c.id), false);
  a.says('/party'); assert.ok(a.got.some((m) => /can still use your doors.*"\/party leave"/.test(m.text)));
  assert.match(a.party('leave'), /can't use your doors any more/, 'the owner ends it without a party too'); assert.equal(s.ctx.db.kv.get('party.home')[a.id], undefined);
  s.ctx.emit('save'); a.leave(); assert.equal(home(a, c), false);
  a.enter(); assert.match(a.party('leave'), /not in a party/, 'nothing left to end');
});

test('a kill: shared experience in the same area, saved for all, and the party may loot at once', (t) => {
  const s = server(t), [a, b, c, d] = ['Anna', 'Bertil', 'Cecilia', 'David'].map(s.player);
  for (const p of [b, c]) { a.party('invite', { id: p.id }); p.party('accept'); }
  c.area = 'island'; b.got.length = 0;
  a.do({ t: 'attack', target: { nid: 7 }, kind: 'melee' });
  assert.deepEqual([a.xp(), b.xp(), c.xp(), d.xp()], [60, 60, 0, 0], '120% shared by two');
  assert.match(b.got.find((m) => m.t === 'sys').text, /Your party killed Rat: 60 experience/); assert.ok(b.got.some((m) => m.t === 'stats'));
  assert.equal(s.ctx.db.characters.byId(b.id).data.inv.legends.knight.exp, 4260);
  assert.match(d.do({ t: 'loot', corpse: 7, all: true }), /whoever killed it/);
  assert.match(b.do({ t: 'loot', corpse: 7, all: true }), /You loot a gold coin/);
});

test('the others read who died, and see it in the list until they get up', (t) => {
  const s = server(t), [a, b, c, d] = ['Anna', 'Bertil', 'Cecilia', 'David'].map(s.player);
  for (const p of [b, c]) { a.party('invite', { id: p.id }); p.party('accept'); }
  c.area = 'island'; s.step();
  const health = (p) => p.got.filter((m) => m.t === 'party').at(-1)?.members.map((m) => m.hpPct), lines = (p) => p.got.filter((m) => m.t === 'sys').map((m) => m.text);
  const dies = (who, by) => { for (const p of [a, b, c, d]) p.got.length = 0; s.ctx.emit('player:died', who, by); };
  dies(b, 'Orc Warlord');
  assert.deepEqual([a, c].map(lines), [['Bertil was killed by an orc warlord.'], ['Bertil was killed by an orc warlord.']], 'on another map too');
  assert.deepEqual(lines(d), []); assert.ok(!lines(b).some((x) => /was killed/.test(x)));
  assert.equal(health(a)[1], 0); s.step(3000); assert.equal(s.ctx.party.same(a.id, b.id), true);
  a.got.length = 0; s.step(2000); assert.ok(health(a)[1] > 0, 'up again');
  dies(b, 'lava'); assert.deepEqual(lines(a), ['Bertil was killed by lava.']);
  dies(b, 'a fire field'); assert.deepEqual(lines(a), ['Bertil was killed by a fire field.']);
  dies(b, 'David'); assert.deepEqual(lines(a), ['Bertil was killed by David.']);
  dies(b, 'Anna'); assert.deepEqual([lines(a), lines(c)], [[], ['Bertil was killed by Anna.']], 'the one who did it is told by pvp.mjs');
  dies(d, 'Rat'); assert.deepEqual([a, b, c].map(lines), [[], [], []], 'not in the party');
});

test('the lead passes on when the leader leaves, and nobody is told that when somebody else does', (t) => {
  const s = server(t), [a, b, c, d] = ['Anna', 'Bertil', 'Cecilia', 'David'].map(s.player);
  for (const p of [b, c, d]) { a.party('invite', { id: p.id }); p.party('accept'); }
  const said = (p) => p.got.filter((m) => m.t === 'sys').map((m) => m.text);
  b.got.length = 0; d.party('leave'); assert.deepEqual(said(b), ['David left the party.']);
  b.got.length = c.got.length = 0; assert.equal(a.party('leave'), 'You left the party.');
  assert.deepEqual([b, c].map(said), Array(2).fill(['Anna left the party. Bertil leads the party now.'])); assert.deepEqual(c.last(), [b.id, 'Bertil,Cecilia']);
  c.got.length = 0; b.party('leave'); assert.deepEqual(said(c), ['Bertil left the party.'], 'nobody left to lead');
});

test('experience is shared as in Tibia: only close by, and only near each other\'s level', (t) => {
  const s = server(t), [a, b, c] = ['Anna', 'Bertil', 'Cecilia'].map(s.player);
  for (const p of [b, c]) { a.party('invite', { id: p.id }); assert.doesNotMatch(p.party('accept'), /share experience/); }
  const kill = () => { const was = [a, b, c].map((p) => p.xp()); s.rat.dead = s.rat.rewarded = false; s.step(10000); a.do({ t: 'attack', target: { nid: 7 }, kind: 'melee' }); return [a, b, c].map((p, i) => p.xp() - was[i]); };
  const level = (p, n) => { p.character.level = n; };
  c.pos.x = 30; assert.deepEqual(kill(), [47, 47, 47], '30 metres away still counts: 140% for three');
  c.pos.x = 31; b.pos.z = -31; assert.deepEqual(kill(), [100, 0, 0], 'all of it for the one who is there alone');
  b.pos.z = 0; level(b, 12); level(a, 8); assert.deepEqual(kill(), [60, 60, 0], '8 is two thirds of 12');
  level(a, 8); level(b, 14); assert.deepEqual(kill(), [100, 0, 0], 'the friend is too strong');
  level(a, 60); level(b, 1); assert.deepEqual(kill(), [100, 0, 0], 'H6: a level 1 gets nothing from what a level 60 kills');
});

test('levels: 1 and 2 share, 1 and 60 don\'t, and both read so when one joins', (t) => {
  const { partyApart, PARTY_NEAR } = game['app/net/party.js'], at = (level, x = 0, area = 'a') => ({ level, area, x, z: 0 });
  for (const [x, y, ok] of [[1, 1, true], [1, 2, true], [2, 4, true], [1, 4, false], [8, 12, true], [8, 14, false], [20, 30, true], [20, 32, false], [60, 1, false]]) for (const [p, q] of [[x, y], [y, x]]) assert.equal(partyApart(at(p), at(q)), ok ? '' : 'level', `${p} and ${q}`);
  assert.equal(PARTY_NEAR, 30); assert.equal(partyApart(at(8), at(8, 30.5)), 'far'); assert.equal(partyApart(at(8), at(8, 0, 'b')), 'map');
  const s = server(t), [a, b] = ['Anna', 'Bertil'].map(s.player); a.character.level = 60; a.party('invite', { id: b.id });
  a.got.length = 0; assert.match(b.party('accept'), /You and Anna don't share experience/);
  assert.ok(a.got.some((m) => /You and Bertil don't share experience/.test(m.text)));
});

test('L200: with levels too far apart the line on joining says what does work', (t) => {
  const s = server(t), [a, b, c] = ['Anna', 'Bertil', 'Cecilia'].map(s.player), apart = (p) => p.got.filter((m) => /share experience/.test(m.text)).map((m) => m.text);
  const join = (x, y, z) => { [a, b, c].forEach((p, i) => { p.party('leave'); p.character.level = [x, y, z][i] ?? 1; }); a.got.length = b.got.length = c.got.length = 0; for (const p of z ? [b, c] : [b]) { a.party('invite', { id: p.id }); p.party('accept'); } };
  const no = (n) => `You and ${n} don't share experience: your levels are too far apart.`, quests = ' Quest kills still count for everybody close by.', fresh = ' A new class starts at level 8: whoever is higher can play one, and you share.';
  join(40, 10); assert.deepEqual([a, b].map(apart), [[no('Bertil') + quests + fresh], [no('Anna') + quests + fresh]]);
  join(12, 60); assert.deepEqual(apart(b), [no('Anna') + quests + fresh], '8 shares with 12');
  join(40, 20); assert.deepEqual([a, b].map(apart), [[no('Bertil') + quests], [no('Anna') + quests]], 'a new class would not share with level 20 either');
  join(60, 2); assert.deepEqual(apart(b), [no('Anna') + quests], 'nor with level 2');
  join(40, 30, 10); assert.deepEqual([a, b, c].map(apart), [[no('Cecilia') + quests + fresh], [no('Cecilia') + quests + fresh], [no('Anna'), no('Bertil') + quests + fresh]], 'who joins two reads the rest once');
  join(12, 10); assert.deepEqual([a, b].map(apart), [[], []]);
});

/** the party list and window of the game page, for player `me`: feed them the server's `party` message */
function pageList(me) {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), part = (from, to) => { const at = page.indexOf(from), end = page.indexOf(to, at); assert.ok(at > 0 && end > at, from); return page.slice(at, end); };
  const element = () => ({ style: {}, children: [], append(...e) { this.children.push(...e); }, replaceChildren(...e) { this.children = e; }, setAttribute() {} });
  const net = { on: true, myId: me.id, area: me.area, remotes: new Map() }, { PartyNet, partyApart, PARTY_BONUS, PARTY_NEAR } = game['app/net/party.js'];
  net.party = new PartyNet(net);
  const { SPELLS, spellBlock, isLock, partyReach } = game['app/data/spells.js'], clock = { t: 10000, timers: [] };
  const g = { SPELLS, spellBlock, isLock, partyReach, clock, performance: { now: () => clock.t }, setTimeout: (f) => clock.timers.push(f), invUI: { open: true, render() {} },
    syncKit: () => ({ ...game['app/data/spells.js'].CLASS_KIT[me.character.vocation], vocation: me.character.vocation, level: me.character.level }), spellState: () => ({ mana: 0, now: 0, cd: {}, group: {} }),
    net, partyApart, PARTY_BONUS, PARTY_NEAR, areaKey: me.area, CLASS_KIT: { none: { cls: 'Human' }, knight: { cls: 'Knight' } }, AREAS: { island: { name: 'Home Island' } }, ctrl: { pos: me.pos }, rig: { yaw: 0 }, world: {}, hud: { edge() {} }, playerName: () => me.name, setInterval() {}, document: { createElement: element, body: element() } };
  vm.createContext(g);
  vm.runInContext(part('const partyHud = {', "// ---- the party in your inventory") + part('const partyAsk = {', '// ---- the paged wheels') + '\nObject.assign(this, { partyHud, partyList, partyPoint, partyHtml, onPartyAction });', g);
  const S = { party: net.party, ctx: { partyList: g.partyList } };
  let drawn = 0; S.party._changed = () => { drawn++; };
  const body = part('  _party(m) {', '\n  }\n').replace('  _party(m) {', '');
  const take = vm.runInContext(`(function (m) {${body}\n})`, g);
  return {
    g, take(m) { net.area = g.areaKey = me.area; take.call(S, m); },
    words: () => g.partyHud.rows.map((q) => [q.cls.textContent, q.how.textContent]), window: () => g.partyHtml(), drawn: () => drawn,
    shares: () => g.partyHud.list.filter((q, i) => q.id !== me.id && !g.partyHud.rows[i].cls.textContent.startsWith('no exp')).map((q) => q.id),
  };
}

test('L99: "no exp" on the page\'s party list is what the server gives, for everyone and in every case', (t) => {
  const s = server(t), all = ['Anna', 'Bertil', 'Cecilia'].map(s.player), [a, b, c] = all;
  for (const p of [b, c]) { a.party('invite', { id: p.id }); p.party('accept'); }
  const pages = new Map(all.map((p) => [p, pageList(p)])), here = () => all.filter((p) => s.ctx.players.has(p.id));
  const agree = (what) => {
    s.step();
    for (const p of here()) {
      const m = p.got.filter((x) => x.t === 'party').at(-1); if (m) pages.get(p).take(m);
      assert.deepEqual(pages.get(p).shares(), s.ctx.xpShares(p, 100).map(([o]) => o.id).filter((id) => id !== p.id), `${what}: ${p.name}`);
    }
  };
  const A = pages.get(a);
  agree('together'); assert.deepEqual(A.words().map(([k]) => k), ['Knight', 'Knight', 'Knight']); assert.match(A.window(), /\+40% exp/);
  let n = A.drawn();
  b.pos.x = 30; agree('30 m'); assert.equal(A.drawn(), n, 'the window isn\'t drawn again for nothing');
  b.pos.x = 30.01; agree('just over 30 m'); assert.equal(A.words()[1][0], 'no exp: 30 m');
  assert.equal(A.drawn(), n + 1, 'an open party window hears of it'); assert.match(A.window(), /\+20% exp/);
  c.pos.x = -30; agree('a chain: Anna shares with Cecilia, who is 60 m from Bertil');
  b.pos.x = c.pos.x = 0; b.character.level = 12; agree('8 and 12'); b.character.level = 13; agree('8 and 13'); b.character.level = 14; agree('8 and 14'); assert.equal(A.words()[1][0], 'no exp: level');
  b.character.level = 8; b.area = 'island'; agree('another map'); assert.deepEqual(A.words()[1], ['no exp', 'Home Island']); assert.match(A.window(), /Bertil <small>\(another map\)/);
  b.area = 'rookgaard'; agree('back'); assert.equal(A.words()[1][0], 'Knight');
  b.leave(); agree('gone'); assert.deepEqual(A.words()[1], ['no exp', 'away']); assert.match(A.window(), /Bertil <small>\(away\)/);
  b.got.length = 0; b.enter(); agree('here again'); b.party('leave'); agree('left');
});

test('L204: the list says how far off a friend is, which way, on which floor and on which island', (t) => {
  const s = server(t), [a, b] = ['Anna', 'Bertil'].map(s.player); a.party('invite', { id: b.id }); b.party('accept');
  const A = pageList(a), { g } = A, look = () => { s.step(); const m = a.got.filter((x) => x.t === 'party').at(-1); A.take(m); const { cls, dir } = g.partyHud.rows[1]; return [cls.textContent, dir.hidden ? '' : (Number(dir.style.transform.match(/-?\d+/)[0]) + 360) % 360]; };
  Object.assign(a.pos, { x: 0, y: 0, z: 0 }); const at = (x, y, z) => { Object.assign(b.pos, { x, y, z }); return look(); };
  // yaw 0 looks south (+z), so east (+x) is on the left hand
  assert.deepEqual(at(0, 0, 20), ['Knight', '']); assert.deepEqual(at(0, 0, 62), ['no exp: 60 m', 0]); assert.deepEqual(at(83, 0, 0), ['no exp: 85 m', 270]); assert.deepEqual(at(-90, 0, 90), ['no exp: 130 m', 45]);
  g.rig.yaw = Math.PI; g.partyPoint(); assert.match(g.partyHud.rows[1].dir.style.transform, /225/, 'I turn round, and so does the arrow'); g.rig.yaw = 0;
  a.pos.z = 85; g.partyPoint(); assert.equal(g.partyHud.rows[1].cls.textContent, 'no exp: 90 m', 'I walk, and it follows before the server says anything'); a.pos.z = 0;
  assert.deepEqual(at(0, 25, 20), ['Knight', ''], 'up a hill is not another floor');
  g.world = { terrainHeight: () => 0, isUnder: (x, z, y) => y < -1 };
  assert.deepEqual(at(5, 3, 0), ['above', '']); a.pos.y = 3; assert.deepEqual(at(5, 0, 0), ['below', '']); a.pos.y = 0;
  assert.deepEqual(at(5, -8, 0), ['cave', '']); assert.deepEqual(at(0, -8, 200), ['200 m, cave', 0]);
  a.pos.y = -8; assert.deepEqual(at(5, 0, 0), ['outside', '']); assert.deepEqual(at(5, -8, 0), ['Knight', '']); assert.deepEqual(at(5, -20, 0), ['below', '']); a.pos.y = 0;
  g.document.body.classList = { contains: () => true }; assert.deepEqual(at(0, 0, 62), ['60 m', 0], 'shorter on a phone'); delete g.document.body.classList;
  b.character.level = 40; assert.deepEqual(at(0, 0, 5), ['no exp: level', '']); b.character.level = 8;
  b.area = 'island'; assert.deepEqual(look(), ['no exp', '']); assert.deepEqual(A.words()[1][1], 'Home Island');
});

test('L210: a Druid who has Mass Healing sees on the list whom it reaches, and nobody else does', (t) => {
  const s = server(t), [a, b] = ['Anna', 'Bertil'].map(s.player), S = game['app/data/spells.js']; a.party('invite', { id: b.id }); b.party('accept');
  const A = pageList(a), { g } = A, marks = () => { s.step(); A.take(a.got.filter((x) => x.t === 'party').at(-1)); return g.partyHud.rows.map((q) => !q.heals.hidden); };
  Object.assign(a.pos, { x: 0, y: 0, z: 0 }); const at = (x, y, z) => { Object.assign(b.pos, { x, y, z }); return marks()[1]; };
  b.character.level = a.character.level = S.SPELLS.massHealing.lvl; assert.equal(at(1, 0, 0), false, 'a Knight has no such spell');
  a.character.vocation = 'druid'; assert.deepEqual([at(1, 0, 0), marks()[0]], [true, false], 'the friend, not me');
  a.character.level--; assert.equal(marks()[1], false, 'too low for it'); a.character.level++;
  for (const [x, y, z] of [[3.9, 0, 0], [4.1, 0, 0], [0, 2.9, 0], [0, 3.1, 0], [2, 1, 3]]) assert.equal(at(x, y, z), !S.partyReach(S.SPELLS.massHealing, a.pos, b.pos), [x, y, z].join());
  at(4.5, 0, 0); a.pos.x = 1; g.partyPoint(); assert.equal(g.partyHud.rows[1].heals.hidden, false, 'I walk, and it follows before the server says anything'); a.pos.x = 0;
  g.net.remotes.set(b.id, { area: a.area, buf: [{ s: [9, 0, 0] }, { s: [2, 0, 0] }] }); g.partyPoint(); assert.equal(g.partyHud.rows[1].heals.hidden, false, 'where I see them counts, not where they were a second ago'); g.net.remotes.clear();
  at(1, 0, 0); b.character.hp = 0; assert.equal(marks()[1], false, 'who has fallen is not healed'); b.character.hp = 50;
  b.area = 'island'; assert.equal(marks()[1], false, 'on another island');
});

test('L210: "Leave the party" and "Remove" ask once, and a double click is no answer', (t) => {
  const s = server(t), [a, b] = ['Anna', 'Bertil'].map(s.player); a.party('invite', { id: b.id }); b.party('accept'); s.step();
  const A = pageList(a), { g } = A, did = []; A.take(a.got.filter((x) => x.t === 'party').at(-1));
  g.net.party.leave = () => did.push('leave'); g.net.party.kick = (id) => did.push(id);
  const press = (op, after) => { g.clock.t += after; g.onPartyAction(op); return did.splice(0).join(); }, out = 'kick:' + b.id;
  assert.match(A.window(), />Remove<.*>Leave the party</);
  assert.equal(press('leave', 0), ''); assert.match(A.window(), />Remove<.*>Really leave\? Press again</);
  assert.equal(press('leave', 200), '', 'a double click'); assert.equal(press('leave', 400), '', 'a slow one'); assert.equal(press('leave', 200), 'leave'); assert.match(A.window(), />Leave the party</, 'asked anew the next time');
  assert.equal(press(out, 1000), ''); assert.match(A.window(), />Sure\? Press again<.*>Leave the party</);
  assert.equal(press('leave', 1000), '', 'a yes to one is no yes to the other'); assert.equal(press(out, 1000), ''); assert.equal(press(out, 1000), String(b.id));
  assert.equal(press('leave', 1000), ''); g.clock.t += 5020; for (const f of g.clock.timers) f(); assert.match(A.window(), />Leave the party</); assert.equal(press('leave', 0), '', 'too late: it asks again');
});

test('L104: friend to friend, without a server, a party shares by the same rule, and its open window follows', () => {
  const page = fs.readFileSync(GAME_PAGE, 'utf8'), part = (from, to) => { const at = page.indexOf(from), end = page.indexOf(to, at); assert.ok(at > 0 && end > at, from); return page.slice(at, end); };
  const { partyApart, partyShare } = game['app/net/party.js'], paid = [];
  const friend = (level, x, area = 'island') => ({ level, area, buf: [{ s: [x, 0, 0] }] });
  const net = { on: true, myId: 'h', remotes: new Map(), sendTo: (id, m) => paid.push([id, m.t, m.amount]), party: { mine: () => ({ members: ['h', 'b', 'c'] }) } };
  let drawn = 0;
  const g = { ONLINE: null, net, partyApart, partyShare, areaKey: 'island', inv: { level: 20 }, ctrl: { pos: { x: 0, y: 0, z: 0 } }, invUI: { open: true, render() { drawn++; } }, setInterval() {} };
  vm.createContext(g);
  vm.runInContext(`${part('function partyExpSplit(', '\n// ---- L52')}\n${part('const partyHud = {', 'const PARTY_WHY')}\n${part("let partyWas = '';", '// ---- the party in your inventory')}\nObject.assign(this, { partyExpSplit, partyWindow });`, g);
  const kill = (b, c) => { net.remotes = new Map([['b', b], ['c', c]].filter(([, r]) => r)); paid.length = 0; return [g.partyExpSplit(100, null), ...paid.map(([id, t, n]) => { assert.equal(t, 'pxp'); return id + n; })].join(); };
  assert.equal(kill(friend(20, 1), friend(20, 30)), '47,b47,c47');
  assert.equal(kill(friend(20, 1), friend(20, 30.5)), '60,b60', 'too far');
  assert.equal(kill(friend(31, 1), friend(32, 1)), '60,b60', 'two thirds of 31, rounded down, is 20; of 32 it is 21');
  assert.equal(kill(friend(20, 1), friend(20, 1, 'lootalulu')), '60,b60', 'another map');
  assert.equal(kill(friend(20, 1), null), '60,b60', 'gone');
  assert.equal(kill(friend(20, 1), friend(undefined, 1)), '47,b47,c47', 'a page from before this tells no level');
  assert.equal(kill(friend(90, 1), friend(20, 99)), '100', 'alone');
  g.partyWindow(); g.partyWindow(); assert.equal(drawn, 1, 'only when something changed');
  net.remotes.set('b', friend(20, 1)); g.partyWindow(); assert.equal(drawn, 2);
  g.invUI.open = false; net.remotes.set('b', friend(20, 99)); g.partyWindow(); assert.equal(drawn, 2, 'closed: nothing');
});
