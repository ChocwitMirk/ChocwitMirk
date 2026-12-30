import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { check, checkServer, parse, CLIENT_TYPES, SERVER_TYPES, MAX_MESSAGE_BYTES, PROTOCOL_VERSION } from '../shared/protocol.mjs';

const move = { t: 'move', seq: 1, x: 1.234, y: 0, z: -5.678, yaw: 1, vx: 0, vz: 4.6, anim: '4.2,0,1,0,Sword_Slash,0', area: 'rookgaard' };
const player = { id: 3, name: 'Bubble', vocation: 'knight', level: 8, look: { height: 1 }, x: 0, y: 0, z: 0, yaw: 0 };
const GOOD = {
  enter: { t: 'enter', token: 'abc_DEF-123', characterId: 4, protocol: 1, gameVersion: '0.7.371' },
  ping: { t: 'ping', n: 1 }, pong: { t: 'pong', n: 1766361600000 }, bye: { t: 'bye' }, move,
  look: { t: 'look', look: { outfit: 'knight', skin: '#ffcc99', hair: { style: 'short', color: '#112233' }, worn: { shirt: null } } },
  travel: { t: 'travel', to: 'lootalulu' },
  attack: { t: 'attack', target: { nid: 7 }, kind: 'melee' },
  shoot: { t: 'shoot', move: 'stoneThrow' }, chop: { t: 'chop', x: 1, z: 2, move: 'slash' },
  block: { t: 'block', on: true, held: false },
  star: { t: 'star', id: 'stride' },
  point: { t: 'point' },
  playas: { t: 'playas', vocation: 'none' },
  card: { t: 'card', d: 'hunter' },
  falcon: { t: 'falcon' },
  noticed: { t: 'noticed', id: 'pvpSoon10' },
  fish: { t: 'fish', caught: true, kind: 2667, x: 3, z: 4, bait: true },
  hq: { t: 'hq', act: 'light' },
  train: { t: 'train', station: 'melee', on: true },
  chest: { t: 'chest' },
  bridge: { t: 'bridge', i: 0 },
  airdrop: { t: 'airdrop' },
  pluck: { t: 'pluck', yaw: 1.5 },
  dis: { t: 'dis', d: { k: 'l', n: 'Wolf' } },
  decor: { t: 'decor', d: 'w_bench', x: 1, y: 0.3, z: 2, yaw: 0 },
  craft: { t: 'craft', slot: 'weapon' },
  sew: { t: 'sew', part: 'shirt' },
  cast: { t: 'cast', spell: 'exori', x: 1, z: 2 },
  makerune: { t: 'makerune', rune: 'sd' },
  rune: { t: 'rune', rune: 'sd', target: { nid: 4 } },
  inv: { t: 'inv', op: 'move', from: 'bag:3', to: 'slot:weapon', item: 2376 },
  pickup: { t: 'pickup', gid: 5 },
  build: { t: 'build', kind: 'wall', tier: 'wood', x: 1.5, y: 0.301, z: 2, yaw: 1.5708 }, piece: { t: 'piece', op: 'open', id: 5 }, gather: { t: 'gather', yaw: 1 }, douse: { t: 'douse' }, farm: { t: 'farm', op: 'plant', id: '-12_3', item: 2684 },
  loot: { t: 'loot', corpse: 12, all: true },
  npc: { t: 'npc', npc: 'Cipfried', say: 'hi', open: true },
  party: { t: 'party', op: 'invite', id: 4 }, pin: { t: 'pin', x: 1, y: 2, z: 3, kind: 'enemy', label: 'Bear' },
  pet: { t: 'pet', op: 'order', order: 'attack', nids: [9], foe: 12 },
  chat: { t: 'chat', ch: 'say', text: 'hello' },
  emote: { t: 'emote', id: 'wave' },
  fx: { t: 'fx', ar: 'rookgaard', o: 's', n: 'missile', a: [[1, 2, 3], [4, 5, 6], 'fire', 16, { arc: 1, trail: null }] },
};
const GOOD_SERVER = {
  welcome: { t: 'welcome', you: 4, character: { inv: {} }, area: 'rookgaard', pos: { x: 0, y: 0, z: 0, yaw: 0 }, time: 5, players: [player] },
  area: { t: 'area', area: 'newisland', pos: { x: 0, y: 0, z: 0, yaw: 0 }, players: [player] },
  stay: { t: 'stay', to: 'lootalulu', message: 'Reach level 10 first.' },
  falcon: { t: 'falcon', to: 'your bed' },
  refuse: { t: 'refuse', code: 'bad_token', message: 'Log in again.' }, ping: GOOD.ping, pong: GOOD.pong,
  kick: { t: 'kick', message: 'Bye' }, fix: { t: 'fix', seq: 3, x: 0, y: 0, z: 0 }, st: { t: 'st', p: [[4, 1, 2, 3, 0.5, 'run']] },
  join: { t: 'join', ...player }, leave: { t: 'leave', id: 4, puff: true }, cs: { t: 'cs', c: [[9, 1, 2, 3, 0, 'run', 50]] },
  cspawn: { t: 'cspawn', nid: 9, kind: 'Rat', x: 0, y: 0, z: 0 }, cgone: { t: 'cgone', nid: 9, dead: true, corpse: 1 }, cpoly: { t: 'cpoly', nid: 9, secs: 20 }, cstun: { t: 'cstun', nid: 9, secs: 9, worn: true }, cdoes: { t: 'cdoes', nid: 9, say: 'Meep!' },
  pet: { t: 'pet', nid: 9, owner: 4, id: 'pabc12', name: 'Nibbles', level: 3, ride: false },
  soul: { t: 'soul', nid: 9, id: 'pabc12', kind: 'Wolf', x: 1, y: 2, z: 3, secs: 600 },
  hit: { t: 'hit', from: { nid: 9 }, to: { player: 4 }, dmg: 5, kind: 'melee' },
  thrown: { t: 'thrown', from: 9, to: 4, look: 'stone', secs: 0.5 },
  stats: { t: 'stats', hp: 1, maxHp: 2, mana: 3, maxMana: 4, xp: 5, level: 6, cap: 7, stamina: 8 },
  battle: { t: 'battle', secs: 60, stay: true }, skill: { t: 'skill', skill: 'sword', level: 11, pct: 40 }, wall: { t: 'wall', look: 'magic', x: 1, y: 0, z: 2, secs: 20, wait: 0.25 }, field: { t: 'field', kind: 'fire', x: 1, y: 0, z: 2, secs: 120 }, buff: { t: 'buff', kind: 'speed', secs: 33, mul: 1.3, name: 'Haste' }, marks: { t: 'marks', eyes: 'red', left: 3600, bounty: 500 }, fell: { t: 'fell', id: 4, x: 1, y: 0, z: 2, yaw: 0.5 }, died: { t: 'died', by: 'a rat', lost: { xp: 5 } },
  class: { t: 'class', vocation: 'knight', legend: { exp: 4200, bag: [], equip: {} }, look: { height: 1 }, fresh: true },
  invset: { t: 'invset', slots: { mine: { bag: [2148], equip: {} }, shared: { chest: [] } } }, items: { t: 'items', add: [[7, 2148, 100, 1, 0, 2]], gone: [3], packs: [[7, 4, 'Anna']] },
  body: { t: 'body', corpse: 9, x: 1, y: 0, z: 2, items: [[0, 2148, 12]] },
  pieces: { t: 'pieces', add: [[5, 'wall', 'wood', 1.5, 0.301, 2, 1.5708, 100, false, true, false, false, false, false]], gone: [4], hits: [[5, 12], [4, 0]] }, dust: { t: 'dust', nids: [12, 13] }, bridge: { t: 'bridge', i: 0, down: true }, raid: { t: 'raid', warn: { type: 'goblin', secs: 25, away: false } }, dis: { t: 'dis', id: 3, d: null, l: 0 }, airdrops: { t: 'airdrops', add: [['island:0:12', 'supply', 2, 1.5, 3.2, -4, 0.5, 1766400000000]], gone: ['phoenix:island:9'], now: 1766400000000 }, decor: { t: 'decor', add: [[6, 'w_bench', 1, 0.3, 2, 0, 0, 100, true, false, false, false, false]] }, nodes: { t: 'nodes', down: [[1.25, 2.125]], up: [] }, plants: { t: 'plants', down: [[3.5, -2]], up: [] }, cleared: { t: 'cleared', what: 'field', x: 1, z: 2, r: 1.6 },
  plots: { t: 'plots', gone: ['4_5'], add: [['-12_3', -11.5, 3.5, 2684, 1, 1200000, 21600000, 0.1, true]] },
  npcsay: { t: 'npcsay', npc: 'Cipfried', text: 'Hello.', choices: ['bye'] },
  pin: { t: 'pin', from: 4, name: 'Bubble', x: 1, y: 2, z: 3, kind: 'enemy', label: 'Bear' },
  party: { t: 'party', leader: 4, ff: false, members: [{ id: 4, name: 'Bubble', vocation: 'knight', level: 8, hpPct: 90, area: 'rookgaard', x: 1, y: 0, z: 2, online: true }] }, pinv: { t: 'pinv', from: 4, name: 'Bubble' },
  chat: { t: 'chat', ch: 'say', from: 4, name: 'Bubble', text: 'hi' }, sys: { t: 'sys', text: 'Saved.', kind: 'info' },
  emote: { t: 'emote', from: 4, id: 'wave' }, fx: { ...GOOD.fx, from: 4 },
  unspent: { t: 'unspent', spell: 'flameStrike' },
};
const no = (m, re) => { const r = check(m); assert.equal(r.ok, false, JSON.stringify(m)); if (re) assert.match(r.error, re); };

test('every message in PROTOCOL.md has a checker, and there are no others', () => {
  const doc = fs.readFileSync(new URL('../PROTOCOL.md', import.meta.url), 'utf8');
  const c = new Set(), s = new Set();
  for (const m of doc.matchAll(/^\| (client → server|server → client|both) \| `(\w+)`(?: \/ `(\w+)`)?/gm)) {
    for (const t of [m[2], m[3]].filter(Boolean)) { if (m[1] !== 'server → client') c.add(t); if (m[1] !== 'client → server') s.add(t); }
  }
  assert.deepEqual([...CLIENT_TYPES].sort(), [...c].sort());
  assert.deepEqual([...SERVER_TYPES].sort(), [...s].sort());
  assert.equal(PROTOCOL_VERSION, 1);
});

for (const t of CLIENT_TYPES) test(`client ${t}: good passes; a missing, extra or wrong field is refused`, () => {
  assert.equal(check(GOOD[t]).ok, true, check(GOOD[t]).error);
  assert.equal(parse(JSON.stringify(GOOD[t])).ok, true);
  no({ ...GOOD[t], cheat: 1 }, /unknown field/);
  for (const k of Object.keys(GOOD[t])) if (k !== 't') no({ ...GOOD[t], [k]: NaN });
});
for (const t of SERVER_TYPES) test(`server ${t}: good passes, an extra field is refused`, () => {
  const r = checkServer(GOOD_SERVER[t]);
  assert.equal(r.ok, true, r.error);
  assert.equal(checkServer({ ...GOOD_SERVER[t], extra: 1 }).ok, false);
});

test('inv: only real places, and "to" only for a move', () => {
  const inv = (o) => ({ t: 'inv', op: 'drop', from: 'bag:0', item: 5, ...o });
  assert.equal(check(inv({ count: 3 })).ok, true);
  assert.equal(check({ t: 'inv', op: 'drop', from: 'bag:0', item: 0 }).ok, true, 'the Destroy Magic Wall rune is item 0');
  assert.equal(checkServer({ t: 'items', add: [[7, 0, 3, 1, 0, 2]], gone: [] }).ok, true, 'and it can lie on the ground');
  for (const from of ['bag:-1', 'bag:1.5', 'slot:__proto__', 'floor:1', 3, '']) no(inv({ from }));
  no(inv({ to: 'bag' })); no(inv({ op: 'move' })); no(inv({ count: 0 })); no(inv({ count: -5 }));
});

test('move: rounded, angle wrapped, ranges and lengths', () => {
  const m = check({ ...move, yaw: Math.PI * 2 + 1 }).msg;
  assert.deepEqual([m.x, m.z, m.yaw], [1.23, -5.68, 1]);
  no({ ...move, x: 1e9 }); no({ ...move, x: '1' }); no({ ...move, x: Infinity }); no({ ...move, seq: 1.5 }); no({ ...move, seq: -1 });
  no({ ...move, anim: 'a'.repeat(121) }); no({ ...move, anim: 'a\nb' }); no({ ...move, area: '../etc' });
  assert.equal(check({ ...move, anim: 'a'.repeat(120) }).ok, true);
});

test('chat: length, hidden characters, who a private message is for', () => {
  assert.equal(check({ t: 'chat', ch: 'say', text: '  a\nb\u202ec ' }).msg.text, 'a b c');
  no({ t: 'chat', ch: 'say', text: ' \n ' }, /empty/); no({ t: 'chat', ch: 'say', text: 'x'.repeat(256) }, /too long/);
  no({ t: 'chat', ch: 'pm', text: 'hi' }); no({ t: 'chat', ch: 'say', text: 'hi', to: 'Bob' }); no({ t: 'chat', ch: 'all', text: 'hi' });
  assert.equal(check({ t: 'chat', ch: 'pm', text: 'hi', to: 'Bob' }).ok, true);
});

test('targets, loot and cast need the right fields together', () => {
  no({ t: 'attack', target: {}, kind: 'melee' }); no({ t: 'attack', target: { nid: 1, player: 2 }, kind: 'melee' });
  no({ t: 'loot', corpse: 1 }); no({ t: 'loot', corpse: 1, slot: 1, all: true }); no({ t: 'loot', corpse: 1, all: false });
  no({ t: 'cast', spell: 'exori', x: 1 });
});

test('free-form fields are bounded and cannot touch a prototype', () => {
  no(JSON.parse('{"t":"look","look":{"__proto__":{"admin":1}}}')); no({ t: 'look', look: { a: { b: { c: { d: { e: 1 } } } } } });
  no({ t: 'look', look: Object.fromEntries(Array.from({ length: 200 }, (_, i) => ['k' + i, 1])) }); no({ t: 'look', look: { a: 'x'.repeat(65) } });
  no({ t: 'look', look: [] });
  const src = { a: { b: 1 } }, r = check({ t: 'look', look: src });
  assert.notEqual(r.msg.look, src); assert.notEqual(r.msg.look.a, src.a);
});

test('things that are not messages', () => {
  for (const m of [null, undefined, 5, 'x', [], {}, { t: 5 }, { t: 'constructor' }, { t: '__proto__' }, { t: 'welcome' }]) no(m);
});

test('raw text: size limits, bad JSON, buffers', () => {
  assert.equal(parse('{').error, 'not JSON');
  assert.equal(parse(Buffer.from(JSON.stringify(move))).ok, true);
  assert.equal(parse(Buffer.from([0xff, 0xfe])).error, 'not JSON');
  assert.match(parse(' '.repeat(MAX_MESSAGE_BYTES) + '{"t":"bye"}').error, /too big/);
  assert.match(parse(' '.repeat(2000) + '{"t":"bye"}').error, /too big/);
  assert.equal(parse(JSON.stringify({ t: 'chat', ch: 'say', text: '世'.repeat(255) })).ok, true);
});

test('npc: exactly one of say, buy and sell', () => {
  const ok = (m) => check({ t: 'npc', npc: 'Xodet', ...m }).ok;
  assert.ok(ok({ buy: { item: 7618, n: 5 } }));
  assert.ok(ok({ sell: { item: 7618, all: true } }));
  assert.ok(!ok({}));
  assert.ok(!ok({ say: 'hi', buy: { item: 7618 } }));
  assert.ok(!ok({ buy: { item: 7618, n: 0 } }));
  assert.ok(!ok({ buy: { item: 7618, price: 1 } }));
});

test('every effect the game page shares gets through, and an arrow in flight stays small',  () => {
  const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
  const strikes = JSON.parse(page.match(/const STRIKES = (\[.*?\]);/)[1].replaceAll("'", '"')), wrapped = [...page.matchAll(/ wrap\((?:spellFx|runeFx), '[sr]', '(\w+)'/g)].map((m) => m[1]);
  assert.ok(strikes.length > 3 && wrapped.length > 5);
  for (const n of [...strikes, ...wrapped, 'castFlash', 'strikeHit', 'swing', 'draw', 'smoke', 'shot', 'sound']) assert.equal(parse(JSON.stringify({ ...GOOD.fx, n })).ok, true, n);
  const shot = JSON.stringify({ t: 'fx', ar: 'rookgaard', o: 's', n: 'shot', a: ['art:enchanted-spear', [-1234.56, 12.34, -1234.56], [-59.12, 12.34, -59.12], 5.39] });
  assert.deepEqual(parse(shot).msg.a, JSON.parse(shot).a); assert.ok(shot.length < 200);
});
