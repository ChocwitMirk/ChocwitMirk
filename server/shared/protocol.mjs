// The rules for every message in PROTOCOL.md: which fields it has, their types, lengths and ranges.
// Anything else is refused, so the code that handles a message only ever sees clean data.
//
//   parse(raw)        raw WebSocket text (string or Buffer): size limit, JSON, then check()
//   check(msg)        a message from the game (client to server), already parsed
//   checkServer(msg)  a message from the server (server to client), for the tests, the bots and the game page
//
// All three return { ok: true, msg } with a cleaned copy (numbers rounded, text trimmed, never the object that came in),
// or { ok: false, error } with a few words for the log. This file has no Node imports, so a browser can load it too.

export const PROTOCOL_VERSION = 1;
export const MAX_MESSAGE_BYTES = 4096;   // no client message may be bigger
const SMALL = 1024;                      // the limit for every type not listed here
export const MAX_BYTES = { look: 4096, fx: 4096, chat: 2048, npc: 2048 };

// ---------- field rules: each takes a value and returns the clean value, or throws Bad

class Bad extends Error {}
const bad = (why) => { throw new Bad(why); };

const num = (min, max, digits = 2) => (v) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) bad('not a number');
  if (v < min || v > max) bad('out of range');
  const k = 10 ** digits;
  return Math.round(v * k) / k + 0;      // + 0 turns -0 into 0
};
const int = (min, max) => (v) => {
  if (!Number.isInteger(v)) bad('not a whole number');
  if (v < min || v > max) bad('out of range');
  return v;
};
const str = (min, max, re = null) => (v) => {
  if (typeof v !== 'string') bad('not text');
  if (v.length < min) bad('too short');
  if (v.length > max) bad('too long');
  if (re && !re.test(v)) bad('has characters that are not allowed');
  return v;
};
const oneOf = (...list) => (v) => (list.includes(v) ? v : bad('not one of the choices'));
const bool = (v) => (typeof v === 'boolean' ? v : bad('not true or false'));
const either = (...rules) => (v) => {
  for (const r of rules) { try { return r(v); } catch (e) { if (!(e instanceof Bad)) throw e; } }
  return bad('not a kind of value that is allowed');
};
const list = (rule, max) => (v) => {
  if (!Array.isArray(v)) bad('not a list');
  if (v.length > max) bad('too many entries');
  return v.map(rule);
};
/** a row of values; opt() ones at its end may be missing */
const row = (...rules) => (v) => {
  if (!Array.isArray(v) || v.length > rules.length || v.length < rules.filter((r) => !r.optional).length) bad('not a row of ' + rules.length);
  return v.map((x, i) => rules[i](x));
};
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const opt = (rule) => { const r = (v) => rule(v); r.optional = true; return r; };

/** an object with exactly these fields (opt() ones may be missing) */
const shape = (fields) => (v) => {
  if (!isObject(v)) bad('not an object');
  for (const k of Object.keys(v)) if (!Object.hasOwn(fields, k)) bad(`has an unknown field "${k.slice(0, 24)}"`);
  const out = {};
  for (const [k, rule] of Object.entries(fields)) {
    if (!Object.hasOwn(v, k) || v[k] === undefined) { if (rule.optional) continue; bad(`${k} is missing`); }
    try { out[k] = rule(v[k]); } catch (e) { if (e instanceof Bad) bad(`${k}: ${e.message}`); throw e; }
  }
  return out;
};

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
/** any small JSON value: bounded in depth, entries and text length, copied, no keys that could touch a prototype */
const json = ({ depth = 4, entries = 64, text = 64 } = {}) => (v) => {
  let left = entries;
  const walk = (x, d) => {
    if (--left < 0) bad('too many entries');
    if (x === null || typeof x === 'boolean') return x;
    if (typeof x === 'number') return Number.isFinite(x) ? x : bad('not a number');
    if (typeof x === 'string') return x.length <= text ? x : bad('text too long');
    if (typeof x !== 'object') return bad('not JSON');
    if (d <= 0) bad('nested too deep');
    if (Array.isArray(x)) return x.map((y) => walk(y, d - 1));
    const out = {};
    for (const [k, y] of Object.entries(x)) {
      if (k.length > 40 || UNSAFE_KEYS.has(k)) bad('a field name that is not allowed');
      if (y !== undefined) out[k] = walk(y, d - 1);
    }
    return out;
  };
  return walk(v, depth);
};
const jsonObject = (o) => { const r = json(o); return (v) => (isObject(v) ? r(v) : bad('not an object')); };

// ---------- fields used by several messages

const TAU = Math.PI * 2;
const coord = num(-5000, 5000), height = num(-1000, 2000), speed = num(-100, 100);
const yaw = (v) => {                      // any angle, brought back to -pi..pi
  const a = num(-1000, 1000, 6)(v);
  return Math.round((a - TAU * Math.round(a / TAU)) * 100) / 100 + 0;
};
const id = int(1, Number.MAX_SAFE_INTEGER);
const itemId = int(0, Number.MAX_SAFE_INTEGER);   // the Destroy Magic Wall rune is item 0
const seq = int(0, Number.MAX_SAFE_INTEGER);
const clock = int(0, 99999);                      // a player's own clock in ms, starting over
const areaKey = str(1, 32, /^[A-Za-z0-9_-]+$/);
const anim = str(0, 120, /^[\x20-\x7e]*$/);
const word = str(1, 40, /^[^\u0000-\u001f\u007f]+$/);
const code = str(1, 40, /^[a-z0-9_]+$/);
const look = jsonObject({ depth: 4, entries: 120, text: 64 });

// line breaks, control characters and the marks that flip text direction or hide in it become spaces
const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]+/g;
const speech = (max) => (v) => {
  if (typeof v !== 'string') bad('not text');
  if (v.length > max) bad('too long');
  const clean = v.replace(HIDDEN, ' ').trim();
  return clean || bad('empty');
};
const line = str(0, 1000);               // words the server wrote

const target = (v) => {
  const t = shape({ nid: opt(id), player: opt(id) })(v);
  return (t.nid === undefined) === (t.player === undefined) ? bad('needs either nid or player') : t;
};
const place = str(3, 20, /^(?:(?:bag|chest):\d{1,5}|slot:[a-z0-9]{1,12}|bag|chest)$/);   // where an item is: 'bag:3', 'chest:0', 'slot:weapon'

// buildings: the pieces of app/game/build.js (test/build.test.mjs checks that the list is the game's)
export const PIECE_KINDS = Object.freeze(['foundation', 'tri', 'wall', 'doorframe', 'door', 'window', 'ceiling', 'triceil', 'pillar', 'stairs', 'roof', 'fence', 'gate', 'sleepbag', 'bed']);
const pieceKind = oneOf(...PIECE_KINDS), tier = oneOf('thatch', 'wood', 'stone');
const exact = num(-5000, 5000, 3), angle = num(-10, 10, 5);     // pieces snap together, so these keep more digits
const spots = list(row(exact, exact), 5000);

const pinKind = oneOf('enemy', 'loot', 'place', 'player', 'danger');   // what a mark for the party is on (PING_KIND in the game's main script)
const plotId = str(3, 12, /^-?\d{1,4}_-?\d{1,4}$/);   // a farm plot: the metre it's on, 'x_z'

const petId = str(1, 40, /^[a-z0-9]+$/i);
export const PET_ORDERS = Object.freeze(['follow', 'stay', 'wander', 'return', 'goto', 'attack', 'combat', 'dist', 'wanderSize', 'group', 'ignore', 'name', 'recall']);

const LOOK_FIELDS = { id, name: str(1, 40), vocation: str(1, 24), level: int(1, 100000), look, x: coord, y: height, z: coord, yaw, eyes: opt(oneOf('white', 'red')) };
const playerLook = shape(LOOK_FIELDS);
const pos = shape({ x: coord, y: height, z: coord, yaw });

// ---------- client to server

const FX = ['missile', 'burst', 'wave', 'heal', 'darkPuff', 'zaps', 'blast', 'shot', 'brutalStrike', 'physicalStrike', 'spiritHit', 'whirlwind', 'divineBlast', 'castFlash', 'strikeHit', 'swing', 'draw', 'smoke', 'sound', 'eat', 'drink', 'tool'];

const CLIENT = {
  enter: { token: str(1, 200, /^[A-Za-z0-9_-]+$/), characterId: id, protocol: int(0, 1000), gameVersion: str(1, 32, /^[\x20-\x7e]+$/) },
  ping: { n: num(0, Number.MAX_SAFE_INTEGER, 0) },
  pong: { n: num(0, Number.MAX_SAFE_INTEGER, 0) },
  bye: {},
  move: { seq, x: coord, y: height, z: coord, yaw, vx: speed, vz: speed, anim, area: areaKey, at: opt(clock) },
  look: { look },
  travel: { to: areaKey },
  attack: { target, kind: oneOf('melee', 'ranged', 'wand'), move: opt(str(1, 40, /^[A-Za-z0-9_]+$/)), power: opt(num(0, 1)), aimed: opt(bool) },
  shoot: { move: opt(str(1, 40, /^[A-Za-z0-9_]+$/)), power: opt(num(0, 1)), x: opt(coord), z: opt(coord) },
  chop: { x: coord, z: coord, move: opt(str(1, 40, /^[A-Za-z0-9_]+$/)) },
  star: { id: word },
  point: {},
  playas: { vocation: word },   // another of the classes they have been, or the human ('none'), in a safe place
  card: { d: str(1, 20, /^[a-z]+$/) },
  falcon: {},
  noticed: { id: str(1, 20, /^(classes|pvpSoon|pvpOn|raidsOn|party|rune)\d{1,3}$/) },
  hq: { act: oneOf('chart', 'light', 'cave', 'helmet') },
  chest: {},
  bridge: { i: int(0, 1000) },
  airdrop: {},
  pluck: { yaw: angle, at: opt(row(coord, coord)) },   // M11: at, the spot of the plant or stone the game showed
  dis: { d: either((v) => (v === null ? null : bad('not nothing')), jsonObject({ depth: 3, entries: 24, text: 60 })) },
  decor: { d: code, x: exact, y: exact, z: exact, yaw: angle, it: opt(id) },
  craft: { id: opt(id), slot: opt(oneOf('weapon', 'shield', 'head', 'body', 'legs', 'feet')) },
  sew: { part: oneOf('shirt', 'pants', 'shoes') },
  train: { station: oneOf('melee', 'archery', 'spar', 'magic'), on: bool },
  fish: { caught: bool, kind: opt(id), x: coord, z: coord, bait: opt(bool) },
  block: { on: bool, held: opt(bool) },
  cast: { spell: word, target: opt(target), x: opt(coord), z: opt(coord) },
  makerune: { rune: word },
  rune: { rune: word, target: opt(target), x: opt(coord), y: opt(height), z: opt(coord) },
  inv: { op: oneOf('move', 'equip', 'unequip', 'use', 'drop'), from: place, to: opt(place), item: itemId, count: opt(int(1, 1000000)) },
  pickup: { gid: id },
  build: { kind: pieceKind, tier, x: exact, y: exact, z: exact, yaw: angle },
  piece: { op: oneOf('remove', 'repair', 'open', 'close', 'sleep'), id },
  gather: { yaw, axe: opt(bool) },
  douse: {},
  farm: { op: oneOf('till', 'water', 'reap', 'mine', 'pan', 'plant', 'harvest', 'clear', 'milk', 'grave'), yaw: opt(yaw), id: opt(plotId), item: opt(id), swing: opt(bool) },
  loot: { corpse: id, slot: opt(int(0, 999)), all: opt(bool) },
  pet: { op: oneOf('catch', 'feed', 'ride', 'off', 'shard', 'free', 'order'), nid: opt(id), item: opt(id), order: opt(oneOf(...PET_ORDERS)), nids: opt(list(id, 3)), val: opt(either(int(0, 100), str(0, 40), bool)), foe: opt(id), x: opt(coord), y: opt(height), z: opt(coord) },
  npc: { npc: word, say: opt(speech(255)), open: opt(bool), buy: opt(shape({ item: itemId, n: opt(int(1, 1000000)) })), sell: opt(shape({ item: itemId, all: opt(bool) })) },
  party: { op: oneOf('invite', 'accept', 'decline', 'leave', 'kick', 'ff'), id: opt(id), on: opt(bool) },
  pin: { x: coord, y: height, z: coord, kind: pinKind, label: opt(word) },
  chat: { ch: oneOf('say', 'yell', 'party', 'pm'), text: speech(255), to: opt(either(id, word)) },
  emote: { id: word },
  fx: { ar: areaKey, o: oneOf('s', 'r'), n: oneOf(...FX), a: (v) => (Array.isArray(v) ? json({ depth: 4, entries: 600, text: 40 })(v) : bad('not a list')) },
};

// rules that need more than one field
const CLIENT_ALSO = {
  farm: (m) => {
    const swing = ['till', 'water', 'reap', 'mine', 'pan', 'grave'].includes(m.op), alone = m.op === 'milk';
    if (alone ? m.yaw !== undefined || m.id !== undefined : swing !== (m.yaw !== undefined) || swing === (m.id !== undefined)) bad('a swing needs yaw, milk nothing, the others need id');
    if ((m.op === 'plant') !== (m.item !== undefined)) bad('item: only plant has one, and it needs one');
  },
  party: (m) => {
    if ((m.op === 'invite' || m.op === 'kick') && m.id === undefined) bad('id: whom?');
    if ((m.op === 'ff') !== (m.on !== undefined)) bad('on: only ff has one, and it needs one');
  },
  chat: (m) => { if ((m.ch === 'pm') !== (m.to !== undefined)) bad('to: only a private message has one, and it needs one'); },
  cast: (m) => { if ((m.x === undefined) !== (m.z === undefined)) bad('x and z go together'); },
  pet: (m) => {
    if (m.op === 'order') { if (!m.order || (m.order !== 'recall' && !m.nids?.length)) bad('an order needs order and nids'); } else if (m.op !== 'off' && m.nid === undefined) bad('nid: which creature?');
    if (m.op === 'catch' && m.item === undefined) bad('item: which net?');
    if (m.order === 'attack' && m.foe === undefined) bad('foe: attack what?');
    if (m.order === 'goto' && (m.x === undefined || m.y === undefined || m.z === undefined)) bad('goto needs x, y and z');
  },
  rune: (m) => { if ((m.x === undefined) !== (m.z === undefined)) bad('x and z go together'); },
  inv: (m) => { if ((m.op === 'move') !== (m.to !== undefined)) bad('to: only move has one, and it needs one'); },
  npc: (m) => { if ([m.say, m.buy, m.sell].filter((x) => x !== undefined).length !== 1) bad('needs one of say, buy and sell'); },
  loot: (m) => { if ((m.slot === undefined) === (m.all !== true)) bad('needs either slot or all'); },
};

// ---------- server to client

const SERVER = {
  welcome: { you: id, character: isObjectRule, area: areaKey, pos, time: num(0, Number.MAX_SAFE_INTEGER, 3), players: list(playerLook, 1000), pvpOff: opt(bool) },
  refuse: { code, message: line, playing: opt(bool) },
  ping: CLIENT.ping,
  pong: CLIENT.pong,
  kick: { message: line },
  fix: { seq, x: coord, y: height, z: coord },
  area: { area: areaKey, pos, players: list(playerLook, 1000) },
  stay: { to: areaKey, message: line },
  falcon: { to: line },
  st: { p: list(row(id, coord, height, coord, yaw, anim, opt(clock)), 1000) },
  join: LOOK_FIELDS,
  leave: { id, puff: opt(bool) },
  cpoly: { nid: id, secs: num(0, 3600) },
  cstun: { nid: id, secs: num(0, 3600), worn: opt(bool) },
  cs: { c: list(row(id, coord, height, coord, yaw, anim, num(0, 100)), 2000), at: opt(clock) },
  cspawn: { nid: id, kind: word, x: coord, y: height, z: coord, name: opt(str(1, 20)), level: opt(int(1, 100000)) },
  cdoes: { nid: id, say: opt(str(1, 100)), heal: opt(num(0, 1e6)) },
  cgone: { nid: id, dead: bool, corpse: opt(either(id, word)) },
  soul: { nid: id, id: opt(petId), kind: opt(word), name: opt(str(1, 20)), x: opt(coord), y: opt(height), z: opt(coord), secs: int(0, 3600), taken: opt(bool) },
  pet: { nid: id, owner: id, id: petId, name: str(1, 40), level: int(1, 100000), ride: bool, foe: opt(id), summon: opt(int(1, 3600)) },
  hit: { from: either(target, shape({ nid: int(0, 0) })), to: target, dmg: num(0, 1e9), kind: word, crit: opt(bool), miss: opt(bool), blocked: opt(oneOf('blocked', 'parried')), hard: opt(bool), fx: opt(oneOf('poisoned', 'burning', 'slowed', 'stunned')), stuck: opt(id), soak: opt(num(0, 1e9)) },
  thrown: { from: id, to: id, look: oneOf('stone', 'spear', 'arrow', 'eye', 'fire', 'ice', 'earth', 'energy', 'death', 'holy', 'physical', 'lifedrain', 'manadrain'), secs: num(0, 60), big: opt(bool) },
  stats: Object.fromEntries(['hp', 'maxHp', 'mana', 'maxMana', 'xp', 'level', 'cap', 'stamina'].map((k) => [k, num(0, Number.MAX_SAFE_INTEGER)])),
  skill: { skill: word, level: int(0, 100000), pct: num(0, 100) },
  wall: { look: oneOf('magic', 'plant'), x: coord, y: height, z: coord, secs: num(0, 1e6), wait: opt(num(0, 60)) },
  field: { kind: word, x: coord, y: height, z: coord, secs: num(0, 1e6), wait: opt(num(0, 60)) },
  buff: { kind: word, secs: num(0, 1e6), mul: opt(num(0, 100)), name: opt(word) },
  unspent: { spell: opt(word), rune: opt(word) },
  battle: { secs: int(0, 60), stay: opt(bool) },
  marks: { eyes: oneOf('none', 'white', 'red'), left: num(0, 1e6), bounty: int(0, 1e6), lock: opt(int(1, 1e6)) },
  died: { by: str(0, 80), lost: json({ entries: 400 }) },
  fell: { id, x: coord, y: height, z: coord, yaw: num(-10, 10) },
  class: { vocation: str(1, 24), legend: json({ depth: 8, entries: 4000, text: 1000 }), look, fresh: bool },
  invset: { slots: json({ depth: 8, entries: 4000, text: 1000 }) },
  items: { add: list(row(id, itemId, int(1, 1e9), coord, height, coord), 1000), gone: list(id, 1000), packs: opt(list(row(id, int(1, 1000), str(1, 40)), 1000)), leans: opt(list(row(id, num(-10, 10), num(-10, 10)), 1000)) },
  body: { corpse: id, x: coord, y: height, z: coord, items: list(row(int(0, 999), itemId, int(1, 1e9)), 200) },
  pieces: { add: list(row(id, pieceKind, tier, exact, exact, exact, angle, int(1, 100), bool, bool, bool, bool, bool, bool), 1000), gone: list(id, 1000), hits: opt(list(row(id, int(0, 1e6)), 60)) },
  bridge: { i: int(0, 1000), down: bool },
  dis: { id, d: either((v) => (v === null ? null : bad('not nothing')), jsonObject({ depth: 3, entries: 24, text: 60 })), l: int(0, 1e6) },
  airdrops: { add: list(row(str(1, 80, /^[A-Za-z0-9_:-]+$/), oneOf('phoenix', 'supply'), int(0, 5), coord, height, coord, yaw, num(0, Number.MAX_SAFE_INTEGER, 0)), 40), gone: list(str(1, 80), 200), now: num(0, Number.MAX_SAFE_INTEGER, 0) },
  raid: { warn: opt(shape({ type: word, secs: num(0, 1e6), away: bool })), stole: opt(shape({ nid: id, id, n: int(1, 1e9) })), report: opt(json({ depth: 4, entries: 200, text: 100 })), live: opt(bool), start: opt(bool), off: opt(bool), whose: opt(str(1, 40)) },
  decor: { add: list(row(id, code, exact, exact, exact, angle, int(0, Number.MAX_SAFE_INTEGER), int(1, 100), bool, bool, bool, bool, bool), 500) },
  nodes: { down: spots, up: spots },
  plants: { down: spots, up: spots },
  dust: { nids: list(id, 200) },
  cleared: { what: oneOf('field', 'wall'), x: coord, z: coord, r: num(0, 20), wait: opt(num(0, 60)) },
  plots: { gone: list(plotId, 1000), add: list(row(plotId, coord, coord, int(0, 1000000), int(0, 3), int(0, 1e9), int(0, 1e9), num(0, 1), bool), 1000) },
  npcsay: { npc: word, text: line, voice: opt(list(str(1, 60), 12)), choices: list(str(1, 60), 100), asks: opt(bool), end: opt(bool), sail: opt(oneOf('hunt', 'home', 'mainland')), trade: opt(json({ depth: 6, entries: 4000, text: 400 })) },
  party: { leader: int(0, Number.MAX_SAFE_INTEGER), ff: bool, members: list(shape({ id, name: str(1, 40), vocation: str(1, 24), level: int(1, 100000), hpPct: int(0, 100), area: areaKey, x: coord, y: coord, z: coord, online: bool }), 20) },
  pinv: { from: id, name: str(1, 40) },
  pin: { from: id, name: str(1, 40), x: coord, y: height, z: coord, kind: pinKind, label: opt(word) },
  chat: { ch: CLIENT.chat.ch, from: id, name: str(1, 40), text: str(1, 255) },
  sys: { text: line, kind: oneOf('info', 'warn', 'loot', 'note', 'quiet'), re: opt(word), gold: opt(int(0, 1e9)), joined: opt(either(bool, shape({ first: bool, away: int(0, 1e6), shards: list(str(0, 80), 1000), rest: list(str(0, 80), 1000) }))) },
  emote: { from: id, id: word },
  fx: { from: id, ...CLIENT.fx },
};
function isObjectRule(v) { return isObject(v) ? v : bad('not an object'); }

export const CLIENT_TYPES = Object.freeze(Object.keys(CLIENT));
export const SERVER_TYPES = Object.freeze(Object.keys(SERVER));

function build(table) {
  const out = new Map();
  for (const [t, fields] of Object.entries(table)) out.set(t, shape({ t: oneOf(t), ...fields }));
  return out;
}
const clientRules = build(CLIENT), serverRules = build(SERVER);

function run(rules, also, msg) {
  if (!isObject(msg)) return { ok: false, error: 'not an object' };
  const t = Object.hasOwn(msg, 't') ? msg.t : undefined;
  const rule = typeof t === 'string' ? rules.get(t) : undefined;
  if (!rule) return { ok: false, error: 'unknown type ' + JSON.stringify(String(t).slice(0, 24)) };
  try {
    const clean = rule(msg);
    if (also && Object.hasOwn(also, t)) also[t](clean);
    return { ok: true, msg: clean };
  } catch (e) {
    if (e instanceof Bad) return { ok: false, error: `${t}: ${e.message}` };
    throw e;
  }
}

/** a message from the game, already parsed */
export const check = (msg) => run(clientRules, CLIENT_ALSO, msg);
/** a message from the server */
export const checkServer = (msg) => run(serverRules, null, msg);

const encoder = new TextEncoder();
/** raw text from the game: the size limits, JSON, then check() */
export function parse(raw) {
  const isText = typeof raw === 'string';
  const size = isText ? (raw.length > MAX_MESSAGE_BYTES ? raw.length : encoder.encode(raw).length) : raw.byteLength;
  if (size > MAX_MESSAGE_BYTES) return { ok: false, error: `too big (${size} bytes)` };
  let msg;
  try { msg = JSON.parse(isText ? raw : new TextDecoder('utf-8', { fatal: true }).decode(raw)); } catch { return { ok: false, error: 'not JSON' }; }
  const r = check(msg);
  if (r.ok && size > (MAX_BYTES[r.msg.t] ?? SMALL)) return { ok: false, error: `${r.msg.t}: too big (${size} bytes)` };
  return r;
}
