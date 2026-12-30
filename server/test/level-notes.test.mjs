// The notes open alone as they do online: in a quiet moment, one after the other.
// L97: the notes about level 8, 9 and 10 open online too, once for each character and not in the middle of a fight.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { loadConfig } from '../src/config.mjs';
import { startServer } from '../src/main.mjs';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8');
const code = page.slice(page.indexOf('const NOTE_QUIET = '), page.indexOf('setInterval(noticeStep, 1000);'));

/** levelNotices() of the page itself, with a pretend game around it */
function game({ online = true, level = 1, cls = 'none' } = {}) {
  const W = { shown: [], told: [], stored: 0, left: 0, kept: {}, W: null };
  const env = {
    window: {},
    ONLINE: online, net: { on: true, chatInput: { hidden: true }, request: (m) => W.told.push(m.id) }, hud: { started: true, toast() {} }, health: { dead: false }, areaLoading: false,
    battleLeft: () => W.left, STAM: { fight: 60 }, reportEl: { hidden: true }, menu: {}, invUI: {}, craftUI: {}, wheel: {}, build: {}, npcs: {}, voyage: null, askEl: null, petUi: {}, sleepState: {}, cartRide: null,
    ctrl: { pos: { x: 0, y: 0, z: 0 } }, creatures: { list: [] }, inv: { level, data: {}, L: {} }, JOIN_WAITS: 'joinWaits', JOINED: 'joined522', saveNotices: () => { W.stored++; }, petLabel: (r) => r.kind, escHtml: (x) => x, joinRows: (w) => [['', JSON.stringify(w)]], oracleWay: () => 'stairs', notices: {}, NOTICE_KEY: 'n', localStorage: { setItem: (k, v) => { W.stored++; W.kept[k] = v; }, getItem: (k) => W.kept[k] ?? null, removeItem: (k) => { delete W.kept[k]; } }, CLASS_LEVEL: 8, PROTECT_LEVEL: 10, PVP_CONFIG: { levelGap: 40, openLevel: 100 },
    RAID_CONFIG: { minLevel: 20, on: true }, classKey: () => cls, raids: { over: () => false }, setTimeout: () => {},
    showReport: (title) => { W.shown.push(title); env.reportEl.hidden = false; },
  };
  W.env = env;
  const F = new Function('env', `with (env) { ${code}\nreturn { step: noticeStep, late: () => { noteQuiet = 0; }, joinedOnline, joinKeep }; }`)(env);
  W.joined = F.joinedOnline; W.before = () => F.joinKeep();
  W.step = F.step; W.levelUp = F.late; W.look = () => { for (let i = 0; i < 3; i++) W.step(); };
  W.ok = () => { env.reportEl.hidden = true; };
  return W;
}

test('online the notes open at level 8 and 9, each once, and the server hears of it', () => {
  const g = game({ level: 7 });
  g.look(); assert.deepEqual(g.shown, []);
  g.env.inv.level = 8; g.look(); g.look(); g.ok(); g.look();
  assert.deepEqual(g.shown, ['LEVEL 8: CLASSES UNLOCKED']);
  g.env.inv.level = 9; g.look(); g.ok(); g.look();
  assert.deepEqual(g.shown.slice(1), ['LEVEL 9: ONE MORE LEVEL TO GO']);
  g.env.inv.level = 10; g.look();
  assert.equal(g.shown.length, 2); assert.deepEqual(g.told, ['classes8', 'pvpSoon10', 'pvpOn516', 'pvpOn10']); assert.equal(g.stored, 0, 'nothing is kept in the browser');
});

test('two notes at once come one after the other, and somebody with a class is not told to choose one', () => {
  const g = game({ level: 10 });
  g.look(); assert.equal(g.shown.length, 1); g.look(); assert.equal(g.shown.length, 1);
  g.ok(); g.left = 60; g.look(); assert.equal(g.shown.length, 1, 'a fight has started');
  g.left = 0; g.look(); assert.deepEqual(g.shown, ['LEVEL 8: CLASSES UNLOCKED', 'LEVEL 10: THE WORLD GETS DANGEROUS']);
  const k = game({ level: 9, cls: 'knight' }); k.look();
  assert.deepEqual(k.shown, ['LEVEL 9: ONE MORE LEVEL TO GO']); assert.ok(k.told.includes('classes8'));
});

test('F147: who had the note before the rules changed is told the new ones, once', () => {
  const g = game({ level: 9, cls: 'knight' }); g.env.notices = { classes8: 1, pvpSoon10: 1 };
  g.look(); assert.deepEqual(g.shown, [], 'not before they count');
  g.env.inv.level = 10; g.look(); g.ok(); g.look();
  assert.deepEqual(g.shown, ['NEW RULES FOR FIGHTS']); assert.ok(g.told.includes('pvpOn516'));
  const off = game({ level: 12, cls: 'knight' }); off.env.notices = { classes8: 1, pvpSoon10: 1, pvpOn10: 1 }; off.env.net.pvpOff = true;
  off.look(); assert.deepEqual(off.shown, [], 'nobody can fight on that server');
  const alone = game({ online: false, level: 12, cls: 'knight' }); alone.env.notices = { classes8: 1, pvpSoon10: 1, pvpOn10: 1 };
  alone.look(); assert.deepEqual(alone.shown, []);
});

test('L221: alone the note tells what a death costs, not how players rob and murder each other', () => {
  const rows = (online, on, data = {}) => {
    const g = game({ online, level: 9, cls: 'knight' }), told = []; g.env.net = on === null ? null : { on, request() {}, chatInput: { hidden: true } }; g.env.inv.data = data;
    const show = g.env.showReport; g.env.showReport = (t, r) => { told.push(...r); show(t); };
    g.look(); return told;
  };
  const heads = (...a) => rows(...a).map(([h]) => h), alone = rows(false, null);
  assert.deepEqual(alone.map(([h]) => h).slice(0, 2), ['Dying', 'Boats']); assert.ok(!/wanted|murder|asleep/i.test(JSON.stringify(alone)));
  assert.ok(!heads(false, false, { leftTutorial: true }).includes('Boats'), 'on the Mainland the captain is behind you');
  for (const a of [[true, true], [false, true]]) assert.ok(heads(...a).includes('Player vs player') && heads(...a).includes('Logging out'));
});

test('F147: nothing says any more that you are safe in a town', () => {
  const src = ['players', 'pvp', 'sleepers'].map((f) => fs.readFileSync(new URL(`../src/${f}.mjs`, import.meta.url), 'utf8'));
  for (const text of [page, ...src]) for (const old of ['in a town and on your own', 'in a bed, in a town', 'log out somewhere safe', 'You are in the wilderness']) assert.ok(!text.includes(old), old);
});

test('not in a fight, near something hostile, dead, or with a window open', () => {
  const g = game({ level: 8 }), E = g.env, no = (why) => { g.look(); assert.deepEqual(g.shown, [], why); assert.deepEqual(g.told, [], why); };
  g.left = 60; no('just hit'); g.left = 51; no('9 seconds ago'); g.left = 0;
  const rat = { x: 6, y: 0, z: 0, def: { flags: { hostile: 1 } } }; E.creatures.list = [rat]; no('a rat close by'); rat.dead = true;
  E.health.dead = true; no('dead'); E.health.dead = false;
  for (const w of ['menu', 'invUI', 'craftUI']) { E[w].open = true; no(w); E[w].open = false; }
  E.npcs.talking = {}; no('talking'); E.npcs.talking = null;
  E.net.chatInput.hidden = false; no('typing'); E.net.chatInput.hidden = true;
  E.net.on = false; no('no line'); E.net.on = true;
  E.creatures.list.push({ x: 2, y: 0, z: 0, def: { flags: {} } });   // a deer doesn't matter
  g.left = 50; g.look(); assert.equal(g.shown.length, 1);
});

test('a kill in one blow: the note waits until the server has told of the fight', () => {
  const g = game({ level: 7 }); g.look(); g.look();
  g.env.inv.level = 8; g.levelUp(); g.step(); assert.deepEqual(g.shown, []);
  g.left = 60; g.look(); assert.deepEqual(g.shown, []); g.left = 50; g.look(); assert.equal(g.shown.length, 1);
  assert.ok(page.includes('if (v.level > was.level) { noteQuiet = 0;'));
});

test('single player: not in a fight, one after the other, kept in the browser', () => {
  const g = game({ online: false, level: 8 }); g.left = 60; g.look(); g.look();
  assert.deepEqual(g.shown, [], 'the fight goes on'); assert.equal(g.stored, 0);
  g.left = 0; g.look(); assert.deepEqual(g.shown, ['LEVEL 8: CLASSES UNLOCKED']);
  g.env.inv.level = 10; g.look(); assert.equal(g.shown.length, 1, 'the first is still open');
  g.ok(); g.look(); assert.deepEqual(g.shown.slice(1), ['LEVEL 10: THE WORLD GETS DANGEROUS']); assert.equal(g.stored, 3); assert.deepEqual(g.told, []);
  const k = game({ online: false, level: 9, cls: 'knight' }); k.look();
  assert.deepEqual(k.shown, ['LEVEL 9: ONE MORE LEVEL TO GO'], 'a Knight is not told to choose a class');
});

test('the server keeps them with the character, also when it starts again', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-notes-'));
  const { config } = loadConfig(path.join(dir, 'server.ini'), fileURLToPath(new URL('../server.example.ini', import.meta.url)));
  config.server.port = 0; config.database.file = path.join(dir, 'world.db');
  const run = () => startServer({ config, areas: ['island'], log: { info() {}, warn() {}, error(m, e) { console.error(m, e); } } });
  let server = await run();
  t.after(async () => { await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = async (url, body, token) => (await fetch(`http://localhost:${server.port}${url}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } })).json();
  const until = async (what, fn) => { for (let i = 0; i < 300; i++) { const v = fn(); if (v) return v; await new Promise((r) => setTimeout(r, 20)); } throw new Error('never happened: ' + what); };
  const enter = async (token, id) => {
    const ws = new WebSocket(`ws://localhost:${server.port}/ws`), got = [];
    ws.on('message', (d) => got.push(JSON.parse(d))); ws.on('open', () => ws.send(JSON.stringify({ t: 'enter', token, characterId: id, protocol: 1, gameVersion: '0.7.494' })));
    const w = await until('welcome', () => got.find((m) => m.t === 'welcome'));
    return { notices: w.character.data.notices, send: (m) => ws.send(JSON.stringify(m)), bye: async () => { ws.close(); await until('gone', () => !server.ctx.players.has(id)); } };
  };
  await post('/api/register', { account: 'reader', password: 'a long password' });
  let { token } = await post('/api/login', { account: 'reader', password: 'a long password' });
  const one = (await post('/api/characters', { name: 'Reader', look: {} }, token)).character.id, two = (await post('/api/characters', { name: 'Second', look: {} }, token)).character.id;
  let p = await enter(token, one); assert.equal(p.notices, undefined);
  p.send({ t: 'noticed', id: 'somethingElse' }); p.send({ t: 'noticed', id: 'classes8' });
  await until('saved', () => server.ctx.db.characters.byId(one).data.notices?.classes8);
  await p.bye();
  p = await enter(token, two); assert.equal(p.notices, undefined, 'another character on the same computer still gets them'); await p.bye();
  await server.stop(); server = await run();
  ({ token } = await post('/api/login', { account: 'reader', password: 'a long password' }));
  p = await enter(token, one); assert.deepEqual(Object.keys(p.notices), ['classes8']); await p.bye();
});

test('F206: the note about the shared backpack waits for a quiet moment and comes once, also for who was joined before it existed', () => {
  const g = game({ online: false, level: 20, cls: 'knight' }); Object.assign(g.env.notices, { classes8: 1, pvpSoon10: 1, pvpOn10: 1, raids20: 1, raidsHere20: 1 });
  g.look(); g.ok(); const others = g.shown.length;
  g.env.notices.joinWaits = { first: true, away: 3 }; g.left = 60; g.look(); assert.equal(g.shown.length, others, 'not in a fight');
  g.left = 0; g.levelUp(); g.look(); assert.deepEqual(g.shown.slice(others), ['ONE SHARED BACKPACK']); assert.ok(!g.env.notices.joinWaits);
  g.ok(); g.env.inv.L.petsRest = [{ kind: 'Bear' }]; g.look(); assert.equal(g.shown.length, others + 1, 'told already');
  const old = game({ online: false, level: 5 }); old.env.inv.L.petsRest = [{ kind: 'Bear' }]; old.look(); old.ok(); old.look(); assert.deepEqual(old.shown, ['ONE SHARED BACKPACK']);
  const on = game({ online: true, level: 5 }); on.env.inv.L.petsRest = [{ kind: 'Bear' }]; on.look(); assert.deepEqual(on.shown, [], 'online the server says it');
});

test('L202: an old friend after the update reads online what became of their things first, and the new rules a little later', () => {
  const g = game({ level: 60, cls: 'knight' }), told = { first: true, away: 71, shards: ['Ash (Wolf)'], rest: [] };
  g.env.net.who = { characterId: 'c1' }; g.env.notices = { classes8: 1, pvpSoon10: 1, pvpOn10: 1, raidsOn520: 1 };
  g.joined(told); assert.deepEqual(g.before(), told, 'kept, if they close the game before they read it');
  g.look(); assert.deepEqual(g.shown, ['ONE SHARED BACKPACK']); assert.equal(g.before(), null, 'once');
  g.look(); g.ok(); for (let i = 0; i < 15; i++) g.step();
  assert.equal(g.shown.length, 1, 'time to look round');
  for (let i = 0; i < 8; i++) g.step(); g.ok(); assert.deepEqual(g.shown.slice(1), ['NEW RULES FOR FIGHTS']);
  for (let i = 0; i < 40; i++) g.step(); assert.equal(g.shown.length, 2);
});
