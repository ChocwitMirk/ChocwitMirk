// A group of bots in one process. Each has the game's own character controller in its own copy of the world, like a real player.
import WebSocket from 'ws';
import { loadGameModules } from '../../shared/game-modules.mjs';
import { createWorld } from '../../src/world/index.mjs';

const SENDS = 15, WORDS = ['hello', 'anyone selling a sword?', 'rats this way', 'brb', 'lol', 'where is the temple'];
const game = loadGameModules().modules;
const { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r2 = (v) => Math.round(v * 100) / 100;
const letters = (n) => { let s = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(97 + ((n - 1) % 26)) + s; return s; };

const zero = () => ({ sent: 0, corrected: 0, bytesIn: 0, updates: 0, chat: 0, dropped: 0, pings: [] });
let stats = zero(), world, bots = [];

async function post(url, body, token, ok = [200]) {
  const r = await fetch(url, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) } });
  const json = await r.json();
  if (!ok.includes(r.status)) throw new Error(`${url}: ${json.message || r.status}`);
  return json;
}

class Bot {
  constructor(n) { this.n = n; this.seq = 0; this.turnIn = 0; this.angle = 0; this.sayIn = 5 + Math.random() * 25; this.pingAt = null; this.closed = false; }

  async login(url, token) {
    if (token) this.token = token;
    else {
      const who = { account: `loadbot_${this.n}`, password: `load test ${this.n} bot` };
      const old = await post(`${url}/api/login`, who, null, [200, 401]);
      if (!old.token) await post(`${url}/api/register`, who);
      const { token: t, characters } = old.token ? old : await post(`${url}/api/login`, who);
      this.token = t; this.id = characters[0]?.id;
    }
    this.id ??= (await post(`${url}/api/characters`, { name: `Tester ${letters(this.n)}`, vocation: ['knight', 'paladin', 'sorcerer', 'druid'][this.n % 4], look: {} }, this.token)).character.id;
  }

  enter(url) {
    return new Promise((yes, no) => {
      const ws = this.ws = new WebSocket(url.replace(/^http/, 'ws') + '/ws');
      ws.on('open', () => this.send({ t: 'enter', token: this.token, characterId: this.id, protocol: 1, gameVersion: 'load test' }));
      ws.on('error', no);
      ws.on('close', (code, why) => { this.closed = true; if (!this.leaving) stats.dropped++; no(new Error(`bot ${this.n} was disconnected: ${code} ${why}`)); });
      ws.on('message', (data) => {
        stats.bytesIn += data.length;
        const m = JSON.parse(data);
        if (m.t === 'st') stats.updates++;
        else if (m.t === 'chat') stats.chat++;
        else if (m.t === 'pong') { stats.pings.push(performance.now() - this.pingAt); this.pingAt = null; }
        else if (m.t === 'fix') { stats.corrected++; this.body.reset({ x: m.x, y: m.y, z: m.z }, this.body.facing); }
        else if (m.t === 'refuse') no(new Error(`bot ${this.n} was refused: ${m.message}`));
        else if (m.t === 'welcome') {
          this.area = m.area;
          this.body = new Controller(world.get(m.area).world, MOVE);
          this.body.reset(m.pos, m.pos.yaw);
          yes();
        }
      });
    });
  }

  send(m) { if (this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }

  /** one fifteenth of a second */
  play() {
    if (this.closed) return;
    const b = this.body;
    if (--this.turnIn <= 0) { this.angle = Math.random() * 7; this.gait = Math.random() < 0.4 ? 'sprint' : 'run'; this.rest = Math.random() < 0.15; this.turnIn = 15 + Math.random() * 45; }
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

async function enter({ url, first, n, logins }) {
  world = await createWorld({ game });
  bots = Array.from({ length: n }, (_, i) => new Bot(first + i));
  // one at a time, because the server only lets a few connections per address wait at the door
  for (const [i, b] of bots.entries()) { await b.login(url, logins && logins[i]); await b.enter(url); }
  playAll();
  return { ready: true };
}

async function play(seconds) {
  stats = zero();
  await sleep(seconds * 1000);
  return { ...stats, online: bots.filter((b) => !b.closed).length };
}

async function leave() {
  clearTimeout(timer);
  for (const b of bots) { b.leaving = true; b.send({ t: 'bye' }); }
  await sleep(300);
  return { gone: true };
}

process.on('message', async (m) => {
  try { process.send(m.enter ? await enter(m.enter) : m.play ? await play(m.play) : await leave()); } catch (e) { process.send({ error: e.message }); }
});
process.on('disconnect', () => process.exit(0));
