// A group of bots in one process. Each has the game's own character controller in its own copy of the world, like a real player.
import WebSocket from 'ws';
import { loadGameModules } from '../../shared/game-modules.mjs';
import { createWorld } from '../../src/world/index.mjs';
import { Houses } from './houses.mjs';

const SENDS = 15, WORDS = ['hello', 'anyone selling a sword?', 'rats this way', 'brb', 'lol', 'where is the temple'];
const game = loadGameModules().modules;
const { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r2 = (v) => Math.round(v * 100) / 100;
const letters = (n) => { let s = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(97 + ((n - 1) % 26)) + s; return s; };

// how the hunters fight: how near they go, their weapon's kind, move and pace (seconds), and the spells they cast in turn
const REST = { wand: ['fireWave', 'energyStrike'], rod: ['iceWave', 'iceStrike'] };
const FIGHT = {
  knight: { reach: 1.3, kind: 'melee', every: 0.6, spells: ['berserk', 'groundshaker', 'whirlwindThrow'] },
  paladin: { reach: 7, kind: 'ranged', move: 'bowShot', every: 1.4, spells: ['etherealSpear', 'divineCaldera'] },
  sorcerer: { reach: 2.6, kind: 'wand', move: 'wandBolt', every: 0.7, spells: REST.wand },
  druid: { reach: 2.6, kind: 'wand', move: 'wandBolt', every: 0.7, spells: REST.rod },
};
const LOOK_FOR = 45, SPELL_EVERY = 2.2;

const zero = () => ({ sent: 0, hits: 0, hitsBy: {}, blows: 0, refused: {}, casts: 0, corrected: 0, bytesIn: 0, updates: 0, chat: 0, dropped: 0, pings: [] });
let stats = zero(), world, houses, bots = [];

async function post(url, body, token, ok = [200]) {
  const r = await fetch(url, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
  const json = await r.json();
  if (!ok.includes(r.status)) throw new Error(`${url}: ${json.message || r.status}`);
  return json;
}

class Bot {
  constructor(n) { this.n = n; this.seq = 0; this.turnIn = 0; this.angle = 0; this.sayIn = 5 + Math.random() * 25; this.pingAt = null; this.closed = false; this.wild = new Map(); this.hitIn = this.castIn = 0; this.stuck = this.aside = 0; }

  async login(url, token) {
    if (token) this.token = token;
    else {
      const who = { account: `loadbot_${this.n}`, password: `load test ${this.n} bot` };
      // a new account first: the server lets nobody fail more than 5 logins a minute. From an earlier run it is there already
      await post(`${url}/api/register`, who, null, [200, 201, 400, 409, 429]);
      const { token: t, characters } = await post(`${url}/api/login`, who);
      this.token = t; this.id = characters[0]?.id;
    }
    this.id ??= (await post(`${url}/api/characters`, { name: `Tester ${letters(this.n)}`, vocation: ['knight', 'paladin', 'sorcerer', 'druid'][this.n % 4], look: {} }, this.token)).character.id;
  }

  enter(url) {
    return new Promise((yes, no) => {
      const ws = this.ws = new WebSocket(url.replace(/^http/, 'ws') + '/ws');
      ws.on('open', () => this.send({ t: 'enter', token: this.token, characterId: this.id, protocol: 1, gameVersion: 'load test' }));
      ws.on('error', no);
      ws.on('close', (code, why) => { this.closed = true; if (!this.leaving) stats.dropped++; if (!this.leaving) stats.refused[`left: ${code} ${why}`] = 1; no(new Error(`bot ${this.n} was disconnected: ${code} ${why}`)); });
      ws.on('message', (data) => {
        stats.bytesIn += data.length;
        const m = JSON.parse(data);
        if (m.t === 'st') stats.updates++;
        else if (m.t === 'chat') stats.chat++;
        else if (m.t === 'pong') { stats.pings.push(performance.now() - this.pingAt); this.pingAt = null; }
        else if (m.t === 'sys' && m.kind === 'warn') { stats.refused[m.text] = (stats.refused[m.text] || 0) + 1; if (/^(Something is in the way|No creature in range)/.test(m.text)) this.giveUp(); }
        else if (m.t === 'fix') { stats.corrected++; this.body.reset({ x: m.x, y: m.y, z: m.z }, this.body.facing); }
        else if (m.t === 'cspawn') this.wild.set(m.nid, { x: m.x, y: m.y, z: m.z, mine: false });
        else if (m.t === 'cs') { for (const [nid, x, y, z] of m.c) { const w = this.wild.get(nid); if (w) { w.x = x; w.y = y; w.z = z; } } }
        else if (m.t === 'cgone') { if (m.dead && this.prey === m.nid) this.send({ t: 'loot', corpse: m.nid, all: true }); this.wild.delete(m.nid); }
        else if (m.t === 'hit') { if (m.from.player === this.id && m.dmg) { stats.hits++; stats.hitsBy[this.fights] = (stats.hitsBy[this.fights] || 0) + 1; } }
        else if (m.t === 'pieces' || m.t === 'decor') houses.hear(this, m);
        else if (m.t === 'area') { houses.forget(this); this.area = m.area; this.wild.clear(); this.body = new Controller(world.get(m.area).world, MOVE); this.body.reset(m.pos, m.pos.yaw); }
        else if (m.t === 'refuse') no(new Error(`bot ${this.n} was refused: ${m.message}`));
        else if (m.t === 'welcome') {
          houses.forget(this);
          this.area = m.area;
          this.body = new Controller(world.get(m.area).world, MOVE);
          this.body.reset(m.pos, m.pos.yaw);
          yes();
        }
      });
    });
  }

  send(m) { if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }

  /** a wall or a tree is in between: walk to one side for a second or two, and leave that creature alone for a while */
  giveUp() {
    if (this.aside > 0) return;
    const w = this.wild.get(this.prey); if (w) w.not = this.seq + 300;
    this.stuck = 0; this.aside = 15 + Math.random() * 20; this.angle += (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random()); this.rest = false; this.gait = 'sprint';
  }

  /** go to the nearest creature and fight it; false when there's none about */
  hunt() {
    if (this.aside > 0) { this.aside--; return true; }
    const P = this.body.pos, F = FIGHT[this.fights];
    let r = null, best = LOOK_FOR;
    for (const [nid, w] of this.wild) { const d = Math.hypot(w.x - P.x, w.z - P.z) + Math.abs(w.y - P.y) * 4; if (d < best && !(w.not > this.seq)) { best = d; r = w; this.prey = nid; } }
    if (!r) return false;
    const d = Math.hypot(r.x - P.x, r.z - P.z), was = this.near ?? Infinity;
    this.gait = 'sprint'; this.angle = Math.atan2(r.x - P.x, r.z - P.z); this.rest = d < F.reach;
    // something is in the way: look for another one for a while
    if (this.rest || this.nearest !== this.prey || d < was - 0.5) { this.near = d; this.nearest = this.prey; this.stuck = 0; } else if (++this.stuck > 30) { this.giveUp(); return true; }
    this.hitIn -= 1 / SENDS; this.castIn -= 1 / SENDS;
    if (!this.rest) return true;
    this.body.facing = this.angle;
    if (this.hitIn <= 0) { this.hitIn = F.every; stats.blows++; this.send({ t: 'attack', target: { nid: this.prey }, kind: F.kind, ...(F.move && { move: F.move, power: 0.6 }) }); }
    if (this.castIn <= 0) { this.castIn = SPELL_EVERY; stats.casts++; this.send({ t: 'cast', spell: F.spells[this.turn = ((this.turn ?? 0) + 1) % F.spells.length], target: { nid: this.prey } }); }
    return true;
  }

  /** one fifteenth of a second */
  play() {
    if (this.closed) return;
    const b = this.body;
    if (this.fights && this.hunt()) this.turnIn = 0;
    else if (--this.turnIn <= 0) { this.angle = Math.random() * 7; this.gait = Math.random() < 0.4 ? 'sprint' : 'run'; this.rest = Math.random() < 0.15; this.turnIn = 15 + Math.random() * 45; }
    for (let i = 0; i < 4; i++) {
      b.step({ moveX: this.rest ? 0 : Math.sin(this.angle), moveZ: this.rest ? 0 : Math.cos(this.angle), gait: this.gait, jumpPressed: Math.random() < 0.005, jumpHeld: true }, 1 / 60);
    }
    stats.sent++;
    this.send({ t: 'move', seq: ++this.seq, x: r2(b.pos.x), y: r2(b.pos.y), z: r2(b.pos.z), yaw: r2(b.facing), vx: r2(b.vel.x), vz: r2(b.vel.z), anim: `${r2(b.horizSpeed)},${b.grounded ? 1 : 0}`, area: this.area });
    if ((this.sayIn -= 1 / SENDS) <= 0) { this.sayIn = 10 + Math.random() * 30; this.send({ t: 'chat', ch: 'say', text: WORDS[Math.floor(Math.random() * WORDS.length)] }); }
    if (this.pingAt === null && Math.random() < 1 / SENDS) { this.pingAt = performance.now(); this.send({ t: 'ping', n: this.seq }); }
  }
}

let timer = null;
function playAll() {
  let due = performance.now(), k = 0;
  // spread over the fifteenth of a second, as real players are
  const step = () => {
    const now = performance.now();
    while (due <= now) { bots[k]?.play(); k = (k + 1) % bots.length; due += 1000 / SENDS / bots.length; }
    timer = setTimeout(step, 2);
  };
  step();
}

async function enter({ url, first, n, logins, hunt }) {
  home = url;
  world = await createWorld({ game });
  houses = new Houses(game, world);
  bots = Array.from({ length: n }, (_, i) => new Bot(first + i));
  if (hunt) for (const b of bots) b.fights = Object.keys(FIGHT)[(b.n - 1) % 4];   // the class server.mjs gives them
  // one at a time, because the server only lets a few connections per address wait at the door
  for (const [i, b] of bots.entries()) { await b.login(url, logins && logins[i]); await b.enter(url); }
  playAll();
  return { ready: true };
}

/** all: go on until each class has landed a blow, for `all` seconds at most. How far the next creature is, is luck */
async function play(seconds, all) {
  stats = zero();
  const end = performance.now() + all * 1000, classes = new Set(bots.map((b) => b.fights).filter(Boolean));
  await sleep(seconds * 1000);
  while (performance.now() < end && [...classes].some((c) => !stats.hitsBy[c])) await sleep(100);
  return { ...stats, online: bots.filter((b) => !b.closed).length };
}

async function leave() {
  clearTimeout(timer);
  for (const b of bots) { b.leaving = true; b.send({ t: 'bye' }); }
  await sleep(300);
  return { gone: true };
}

/** everyone signs off, and then all come back in the same instant */
let home = '';
async function away() { clearTimeout(timer); for (const b of bots) { b.leaving = true; b.ws.terminate(); } await sleep(1500); return { away: true }; }
async function again() {
  await Promise.all(bots.map((b) => { b.leaving = b.closed = false; b.wild.clear(); return b.enter(home); }));
  playAll();
  return { ready: true };
}

process.on('message', async (m) => {
  try { process.send(m.enter ? await enter(m.enter) : m.away ? await away() : m.again ? await again() : m.play ? await play(m.play, m.all || 0) : await leave()); } catch (e) { process.send({ error: e.message }); }
});
process.on('disconnect', () => process.exit(0));
