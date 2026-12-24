import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { checkServer } from '../shared/protocol.mjs';
import { createWorld } from '../src/world/index.mjs';
import * as players from '../src/players.mjs';
import * as chat from '../src/chat.mjs';

const game = loadGameModules().modules;
const world = await createWorld({ game, keys: ['rookgaard'] });
const A = 'rookgaard', LV = world.get(A).levels;

let clock = 1e12;
Date.now = () => clock;

/** a server with only these pieces, and characters that need no database */
async function setup({ max = 50, slow = false } = {}) {
  const heard = {}, saved = [];
  const ctx = {
    game, world, players: new Map(), protocolVersion: 1, tick: { now: 0, dt: 0.05, n: 0 },
    config: { server: { max_players: max, motd: 'Hello!' } }, log: { info() {}, warn() {}, error(m, e) { throw e || new Error(m); } },
    on: (e, f) => (heard[e] ||= []).push(f), emit: (e, ...a) => Promise.all((heard[e] || []).map((f) => f(...a))),
    characters: {
      async loadForEnter(c, { token, characterId: id }) {
        if (slow) await new Promise((r) => setTimeout(r, 5));
        if (token === 'bad') return { ok: false, code: 'bad_token', message: 'Log in again.' };
        const s = world.spawnPoint();
        return { ok: true, account: { id }, character: { id, accountId: id, name: 'Player ' + 'abcdefgh'[id], vocation: 'knight', level: 1, area: A, ...s, look: { height: 1 }, data: {}, ...token.at } };
      },
      cleanLook: (l) => l,
      playerLook: (s) => ({ id: s.character.id, name: s.character.name, vocation: s.character.vocation, level: s.character.level, look: s.character.look, ...s.pos }),
    },
  };
  await players.start(ctx); await chat.start(ctx);
  ctx.on('player:leave', (s) => saved.push([s.character.id, { ...s.pos }]));
  const all = { ...players.messages, ...chat.messages };
  ctx.saved = saved;
  ctx.join = async (id, at) => {
    const s = { id, character: null, got: [], closed: null, send(m) { const r = checkServer(JSON.parse(JSON.stringify(m))); assert.ok(r.ok, r.error + JSON.stringify(m)); this.got.push(m); },
      close(code) { if (this.closed) return; this.closed = code; ctx.emit('session:close', this); } };
    s.do = (m) => all[m.t](s, m, ctx);
    s.of = (t) => s.got.filter((m) => m.t === t);
    s.move = (p, dt = 1 / 15) => { clock += dt * 1000; const n = s.of('fix').length; s.do({ t: 'move', seq: ++s.n, vx: 0, vz: 0, anim: 'x', area: A, ...s.pos, ...p }); return s.of('fix').length > n ? 'fix' : 'ok'; };
    s.n = 0;
    await s.do({ t: 'enter', token: at ? { at } : 'good', characterId: id, protocol: 1, gameVersion: '1' });
    return s;
  };
  ctx.beat = (n = 1) => { for (let i = 0; i < n; i++) players.tick(ctx); };
  return ctx;
}

test('entering: welcome, who is there, notices, and leaving saves once', async () => {
  const ctx = await setup(), a = await ctx.join(1), b = await ctx.join(2);
  assert.equal(a.got[0].t, 'welcome');
  assert.deepEqual([a.got[0].you, a.got[0].players.length, b.got[0].players.length], [1, 0, 1]);
  assert.ok(a.of('sys').some((m) => m.text === 'Hello!'));
  assert.ok(b.of('sys').some((m) => /Online now \(2\): Player b, Player c/.test(m.text)));
  assert.ok(a.of('sys').some((m) => m.text === 'Player c joined the game.'));
  ctx.beat(2);
  assert.equal(a.of('join')[0].id, 2);
  assert.equal(b.of('join').length, 0, 'the welcome already had them');
  assert.equal(a.of('st')[0].p[0][0], 2);
  b.do({ t: 'bye' });
  assert.equal(b.closed, 1000);
  b.close(1000);
  assert.equal(ctx.saved.length, 1);
  assert.deepEqual([a.of('leave')[0].id, ctx.players.size], [2, 1]);
});

test('refused: bad login, other version, full, twice, and gone while loading', async () => {
  const code = (s) => [s.of('refuse')[0]?.code, s.closed];
  const ctx = await setup({ max: 2, slow: true });
  const raw = async (m) => { const s = { got: [], send(x) { this.got.push(x); }, close(c) { this.closed = c; ctx.emit('session:close', this); } }; await players.messages.enter(s, { t: 'enter', characterId: 5, protocol: 1, token: 'good', ...m }, ctx); return [s.got[0]?.code, s.closed]; };
  assert.deepEqual(await raw({ token: 'bad' }), ['bad_token', 4000]);
  assert.deepEqual(await raw({ protocol: 2 }), ['old_version', 4000]);
  const both = await Promise.all([ctx.join(1), ctx.join(1)]);
  assert.deepEqual(both.map((s) => code(s)[0]), [undefined, 'in_use']);
  await ctx.join(2);
  assert.deepEqual(code(await ctx.join(3)), ['full', 4000]);
  assert.equal(ctx.players.size, 2);
  const c2 = await setup({ slow: true }), s = { got: [], send(x) { this.got.push(x); }, close() {} };
  const p = players.messages.enter(s, { t: 'enter', characterId: 5, protocol: 1, token: 'good' }, c2);
  c2.emit('session:close', s);
  await p;
  assert.deepEqual([c2.players.size, s.got.length], [0, 0]);
});

test('walking is fine; running too fast, teleporting, sinking and flying are corrected', async () => {
  const ctx = await setup(), s = await ctx.join(1), p = { ...s.pos };
  assert.equal(s.move({ x: p.x + 0.8 }), 'ok', 'the nudge out of a wall on arrival');
  for (let i = 0; i < 20; i++) assert.equal(s.move({ x: s.pos.x + (i % 2 ? 0.4 : -0.4) }), 'ok');
  const here = { ...s.pos };
  assert.equal(s.move({ x: here.x + 60 }), 'fix');
  assert.deepEqual([s.of('fix').at(-1).x, s.pos.x], [here.x, here.x]);
  clock += 1000;
  assert.equal(s.move({ y: here.y - 3 }), 'fix');
  clock += 1000;
  assert.equal(s.move({ y: here.y + 6 }), 'fix');
  clock += 1000;
  assert.equal(s.move({ area: 'thais', x: here.x + 1 }), 'ok');
  assert.deepEqual([s.of('stay').length, s.pos.x], [1, here.x], 'you cannot just be in another area');
  assert.equal(s.move({}), 'ok', 'back where the server says is fine again');
  // twice the sprint speed, back and forth over open ground
  let fixes = 0;
  for (let i = 0; i < 60; i++) if (s.move({ x: here.x + (i % 2 ? 0 : 1) }) === 'fix') fixes++;
  assert.ok(fixes > 2, `${fixes} fixes`);
});

test('hovering is noticed, a jump is not', async () => {
  const ctx = await setup(), s = await ctx.join(1), y = s.pos.y;
  s.move({});
  for (const h of [0.4, 0.8, 1, 1, 0.8, 0.4, 0]) assert.equal(s.move({ y: y + h }), 'ok');
  let r = 'ok', h = 0;
  for (let i = 0; i < 100 && r === 'ok'; i++) { h = Math.min(3, h + 0.4); r = s.move({ y: y + h }); }
  assert.equal(r, 'fix');
  assert.ok(s.pos.y - y <= 1.8);
});

test('moves already on the way after a fix are dropped quietly, and someone stuck is moved to a clear spot', async () => {
  const ctx = await setup(), s = await ctx.join(1);
  s.move({});
  const far = { x: s.pos.x + 80 };
  assert.equal(s.move(far), 'fix');
  assert.equal(s.move(far), 'ok');
  assert.equal(s.of('fix').length, 1);
  s.do({ t: 'move', seq: 1, area: A, anim: '', ...s.pos, x: s.pos.x + 0.1 });          // an old number: ignored
  for (let i = 0; i < 80; i++) s.move(far);
  assert.equal(world.blocked(A, s.pos.x, s.pos.y, s.pos.z), null);
  assert.equal(s.move({}), 'ok');
});

test('ladders take you to the next floor', async () => {
  const t = LV.trans.find((q) => q.type === 'use-down' && q.z === 7);
  const to = game['app/game/zones.js'].findStandSpot(world.get(A).world, t.x, t.zz, { y: LV.fy(8), keepY: true, allowRoof: true, maxR: 4 });
  const ctx = await setup(), s = await ctx.join(1);
  s.pos = { x: t.x, y: t.y, z: t.zz, yaw: 0 };
  s.motion.first = false;
  assert.equal(s.move({ x: to.x, y: to.y, z: to.z }), 'ok');
  assert.ok(s.pos.y < -3);
});

test("the game's own running, sprinting and jumping is never corrected", async () => {
  const { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'], w = world.get(A).world;
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let moves = 0, fixes = 0; const ctx = await setup();
  for (let k = 0; k < 20; k++) {
    const s = await ctx.join(1, k ? world.standSpot(A, rnd() * 400 - 200, rnd() * 400 - 200) : undefined), c = new Controller(w, MOVE);
    c.reset(s.pos, 0);
    let a = 0;
    for (let i = 0; i < 1800; i++) {
      if (i % 60 === 0) a = rnd() * 7;
      c.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait: 'sprint', jumpPressed: rnd() < 0.02, jumpHeld: true, dodgePressed: rnd() < 0.01 }, 1 / 60);
      if (i % 4) continue;
      const r = (v) => Math.round(v * 100) / 100;
      moves++;
      // the connection hiccups now and then: nothing for half a second, then everything at once
      const wait = i % 600 < 28 ? 0 : i % 600 < 32 ? 8 / 15 : 1 / 15;
      if (s.move({ x: r(c.pos.x), y: r(c.pos.y), z: r(c.pos.z) }, wait) === 'fix') { fixes++; c.reset(s.pos, 0); }
    }
    s.close(1000);
  }
  assert.ok(fixes <= moves / 2000, `${fixes} of ${moves}`);
});

test('a character comes back where they left, or at the spawn when nobody could stand there', async () => {
  const ctx = await setup(), p = world.standSpot(A, 40, 60), spawn = world.spawnPoint();
  const at = (c) => { const r = players.arrival(ctx, { area: A, yaw: 1, ...c }); return [r.x, r.z]; };
  assert.deepEqual(at(p), [p.x, p.z]);
  const wall = world.get(A).world.boxes.find((q) => q.tag === 'wall_stone' && q.min[1] < 1 && q.max[1] > 2);
  assert.deepEqual(at({ x: (wall.min[0] + wall.max[0]) / 2, y: 0, z: (wall.min[2] + wall.max[2]) / 2 }), [spawn.x, spawn.z]);
  assert.deepEqual(at({ ...p, area: 'nowhere' }), [spawn.x, spawn.z]);
  assert.deepEqual(at({ ...p, y: -400 }), [spawn.x, spawn.z]);
});

test('top speed follows the perks and the speed spells they know', () => {
  const v = (c) => players.topSpeed(game, { vocation: 'knight', level: 1, data: {}, ...c });
  assert.equal(v({}), 7);
  assert.ok(Math.abs(v({ level: 17 }) - 7 * 1.9) < 1e-9);
  assert.ok(v({ data: { inv: { constellation: ['stride'] } } }) > 7);
});

test('only players near each other see each other; an outfit change is a new join', async () => {
  const ctx = await setup(), a = await ctx.join(1), b = await ctx.join(2);
  ctx.beat(2);
  b.pos = { ...b.pos, x: b.pos.x + 95 }; ctx.beat(2);
  assert.equal(a.of('leave').length, 0, 'between the two distances nothing changes');
  b.pos = { ...b.pos, x: b.pos.x + 50 }; ctx.beat(2);
  assert.equal(a.of('leave').length, 1);
  b.pos = { ...a.pos }; ctx.beat(2);
  assert.equal(a.of('join').length, 2);
  clock += 1000;
  b.do({ t: 'look', look: { height: 1.1 } }); b.do({ t: 'look', look: { height: 1.05 } });
  assert.equal(a.of('join').length, 3);
  clock += 1000; ctx.beat(2);
  assert.equal(a.of('join').at(-1).look.height, 1.05);
});

test('chat: say, yell, private, party, /online, too fast', async () => {
  const ctx = await setup(), a = await ctx.join(1), b = await ctx.join(2), c = await ctx.join(3);
  c.pos = { ...c.pos, x: c.pos.x + 100 };
  a.do({ t: 'chat', ch: 'say', text: 'hi' });
  assert.deepEqual([a, b, c].map((s) => s.of('chat').length), [1, 1, 0]);
  assert.deepEqual(b.of('chat')[0], { t: 'chat', ch: 'say', from: 1, name: 'Player b', text: 'hi' });
  a.do({ t: 'chat', ch: 'yell', text: 'HI' });
  assert.equal(c.of('chat').length, 1);
  a.do({ t: 'chat', ch: 'pm', to: 'player D', text: 'psst' });
  assert.deepEqual([b.of('chat').length, c.of('chat').at(-1).ch, a.of('sys').at(-1).text], [2, 'pm', 'Message sent to Player d.']);
  a.do({ t: 'chat', ch: 'pm', to: 'Nobody', text: 'psst' });
  assert.equal(a.of('sys').at(-1).text, 'Nobody is not online. Type /online to see who is.');
  a.do({ t: 'chat', ch: 'party', text: 'x' });
  a.do({ t: 'chat', ch: 'say', text: '/online' });
  assert.match(a.of('sys').at(-1).text, /Online now \(3\)/);
  a.do({ t: 'chat', ch: 'say', text: 'spam' });
  assert.match(a.of('sys').at(-1).text, /too fast/);
  assert.equal(b.of('chat').length, 2);
});

test('a line that starts with / and is no command is never said out loud (L19)', async () => {
  const ctx = await setup(), a = await ctx.join(1), b = await ctx.join(2);
  for (const [text, answer, ch = 'say'] of [['/w Player b psst', /Write it as \/w Name: message/], ['/tell Player b hi', /Write it as \/w Name: message/], ['/W', /\/w Name/], ['/y', /\/y message/, 'yell'], ['/dance', /no command "\/dance"/]]) {
    a.do({ t: 'chat', ch, text });
    assert.match(a.of('sys').at(-1).text, answer);
  }
  assert.deepEqual([a.of('chat').length, b.of('chat').length], [0, 0]);
});

test('emotes and effects go to players who can see you', async () => {
  const ctx = await setup(), a = await ctx.join(1), b = await ctx.join(2);
  ctx.beat(2);
  a.do({ t: 'emote', id: 'wave' });
  a.do({ t: 'fx', ar: A, o: 's', n: 'burst', a: [[0, 1, 2], 'fire'] });
  a.do({ t: 'fx', ar: 'island', o: 's', n: 'burst', a: [] });
  assert.deepEqual([b.of('emote')[0].from, b.of('fx').length, a.of('emote').length], [1, 1, 0]);
});

test('/help lists what you can type, only for you (L29)', async () => {
  const ctx = await setup(), a = await ctx.join(1), b = await ctx.join(2), heard = b.of('sys').length;
  a.do({ t: 'chat', ch: 'say', text: '/help' });
  const lines = a.of('sys').map((m) => m.text).join('\n');
  for (const word of ['/w Name', '/y message', '/p message', '/party', '/online']) assert.ok(lines.includes(word), word);
  assert.doesNotMatch(lines, /no command/);
  assert.deepEqual([a.of('chat').length, b.of('chat').length, b.of('sys').length], [0, 0, heard]);
});
