// An evening with eight players (L71): two parties of four fight, trade, build, are raided, sail, sleep and lose their connection, over
// real connections to a throwaway server of their own, for as long as you like. A report says what got slower, bigger or went wrong.
//
//   node tools/bots/evening.mjs --minutes 60 --out evening
//   node tools/bots/evening.mjs --minutes 60 --out evening --page      a ninth player watches in a real browser (needs Playwright)
//
//   node tools/bots/evening.mjs --players 30 --minutes 30            a crowd (L90): groups of four hunt, build and trade on every map at once
//   node tools/bots/evening.mjs --players 30,60,90 --minutes 4       the same with more and more of them, so many minutes each
//
//   node tools/bots/evening.mjs --day --minutes 480 --out day         a server nobody stops (L128): two parties of three, and a stranger who
//                                                                    comes once, every round. Every hour a line about the disk as well
//
//   node tools/bots/evening.mjs --brawl --players 30 --minutes 20    all of them against each other in the middle of Carlin (L149), with runes, fire
//                                                                    and energy on the ground. Whoever dies is back after three seconds
//
//   node tools/bots/evening.mjs --together --minutes 60 --out all     everything at once (L160): 20 players in five parties and two real pages that play
//                                                                    too. Also runes, party missions, people who close the game in a fight, and a
//                                                                    restart of the server halfway. Counts whether anything is lost or doubled, and
//                                                                    compares what the pages show with the server the whole time. Since L177 they
//                                                                    also switch between their classes in a temple, and cook at a campfire
//                                                                    and do the quests from level 20 to 60 (L191)
//   --scenes classes,cook      only these, to try them (L177)
//
// To compare two versions, copy the three files evening*.mjs and lag.mjs into the older one's server/tools and run both.
//
// A round is eight scenes. In seven of them each party does something of its own, and in the last all eight fight in one place.
// Then everybody stands still, the server clears out its memory, and it is measured. --out gives evening.txt (to read) and evening.json.
//
//   tick p50, p99, max   milliseconds the server works for one of its 20 ticks a second. It has 50
//   stall                the longest time in which the server could do nothing else. Above 100: how much of it was its own work, or the computer's
//   cpu                  percent of one processor core
//   heap, buffers, rss   megabytes: what the server keeps, its raw data, and what the computer gives it
import { fork } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import WebSocket from 'ws';
import { loadGameModules } from '../../shared/game-modules.mjs';
import { checkServer } from '../../shared/protocol.mjs';
import { createWorld } from '../../src/world/index.mjs';
import { startLag } from '../lag.mjs';

const { values: opt } = parseArgs({ options: { minutes: { type: 'string', default: '60' }, scene: { type: 'string', default: '50' }, out: { type: 'string', default: 'evening' }, page: { type: 'boolean', default: false }, shots: { type: 'string' }, players: { type: 'string' }, day: { type: 'boolean', default: false }, brawl: { type: 'boolean', default: false }, together: { type: 'boolean', default: false }, snapshots: { type: 'string' }, scenes: { type: 'string' } } });
if (!(+opt.scene > 5 && +opt.minutes > 0)) { console.error('--scene is the length of a scene in seconds (more than 5), --minutes how long it all takes'); process.exit(1); }
const STEPS = (opt.players ?? (opt.together ? '20' : opt.brawl ? '30' : opt.day ? '6' : '8')).split(',').map(Number), CROWD = (!!opt.players || opt.brawl) && !opt.together, SIZE = opt.day && !CROWD ? 3 : 4, COUNT = Math.max(...STEPS), SCENE = +opt.scene, SENDS = 15, HOME = 'island', AREAS = ['rookgaard', 'lootalulu', 'homestead', 'newisland'], MAPS = ['rookgaard', 'island', 'lootalulu', 'homestead', 'newisland'], JOBS = ['fight', 'build', 'fight', 'trade'], RAIDS = ['goblin', 'troll', 'cyclops', 'fire', 'giant', 'zombie'];
const SCENES = opt.scenes ? opt.scenes.split(',') : opt.together ? ['fight', 'runes', 'build', 'raid', 'quests', 'quit', 'mission', 'trade', 'sail', 'classes', 'sleep', 'quests', 'cook', 'drop'] : ['fight', 'trade', 'build', 'raid', 'sail', 'sleep', 'drop'], OFFSET = 2;   // the second party is two scenes ahead, so it has built before its raid
const FIGHT = {
  knight: { reach: 1.3, kind: 'melee', every: 0.6, spells: ['berserk', 'groundshaker', 'whirlwindThrow'] },
  paladin: { reach: 7, kind: 'ranged', move: 'bowShot', every: 1.4, spells: ['etherealSpear', 'divineCaldera'] },
  sorcerer: { reach: 2.6, kind: 'wand', move: 'wandBolt', every: 0.7, spells: ['fireWave', 'energyStrike'] },
  druid: { reach: 2.6, kind: 'wand', move: 'wandBolt', every: 0.7, spells: ['iceWave', 'iceStrike'] },
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), r2 = (v) => Math.round(v * 100) / 100, pick = (l) => l[Math.floor(Math.random() * l.length)];
const began = Date.now(), minute = () => ((Date.now() - began) / 60000).toFixed(1).padStart(5);
fs.writeFileSync(`${opt.out}.txt`, '');
const log = (text) => { const line = `${minute()} ${text}`; console.log(line); fs.appendFileSync(`${opt.out}.txt`, line + '\n'); };

// ---------- the server, in its own process
const waiting = new Map(), DIR = opt.together ? fs.mkdtempSync(path.join(os.tmpdir(), 'll-together-')) : undefined;   // together: the same folder before and after the restart
let asked = 0, done = false, restarting = null, child;
if (DIR) process.on('exit', () => fs.rmSync(DIR, { recursive: true, force: true }));
function launch() {
  const c = child = fork(fileURLToPath(new URL('evening-server.mjs', import.meta.url)), [], { execArgv: ['--disable-warning=ExperimentalWarning', '--expose-gc'] });
  c.on('message', (m) => { const w = waiting.get(m.n); waiting.delete(m.n); if (m.error) w.no(new Error(m.error)); else w.yes(m.r); });
  c.on('exit', (code) => {
    if (done || c !== child) return;
    if (!restarting) { log(`THE SERVER STOPPED, exit code ${code}`); process.exit(1); }
    for (const [n, w] of waiting) { waiting.delete(n); w.no(new Error('the server stopped meanwhile')); }
  });
}
launch();
const tell = (name, args) => new Promise((yes, no) => { waiting.set(++asked, { yes, no }); child.send({ n: asked, name, args }); });
const ask = async (name, args) => { while (restarting) await restarting; return tell(name, args); };

// ---------- a player
const game = loadGameModules().modules, { Controller } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'], world = await createWorld({ game });
let BRAWL = null;   // the runes of each class, once the brawl is on
const count = { sent: 0, sentBytes: 0, got: 0, bytes: 0, fixes: 0, broke: 0, back: 0, slowest: 0 }, warned = {}, bad = {}, did = {}, sizes = {}, pings = [];
const add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

const letters = (n) => [...(1000 + n).toString(10)].map((d) => 'abcdefghij'[d]).join('');   // no digits in names

class Player {
  constructor(n, url, token) { Object.assign(this, { n, url, token, party: Math.floor(n / SIZE), seq: 0, on: false, away: false, wild: new Map(), L: {}, mine: new Map(), ground: new Map(), foes: null, angle: 0, turnIn: 0, hitIn: 0, castIn: 0, busy: null, invites: 0 }); }

  async make(base) {
    const r = await fetch(`${base}/api/characters`, { method: 'POST', body: JSON.stringify({ name: `Player ${CROWD || this.n > 7 ? letters(this.n) : 'abcdefgh'[this.n]}`, look: {} }), headers: { Authorization: `Bearer ${this.token}` } }), j = await r.json();
    if (!j.character) throw new Error(JSON.stringify(j));
    this.id = j.character.id;
  }

  /** come in; whoever is still counted as there tries again, as the page does */
  async enter() {
    for (let i = 0; i < (opt.together ? 120 : 40); i++) { const why = await this.try(); if (!why) return; add(bad, `refused: ${why}`); await sleep(why === 'in_use' ? 1500 : 500); }
    throw new Error(`player ${this.n} can't get in any more`);
  }
  try() {
    return new Promise((yes) => {
      const ws = this.ws = new WebSocket(this.url.replace(/^http/, 'ws') + '/ws'), from = Date.now();
      ws.on('open', () => ws.send(JSON.stringify({ t: 'enter', token: this.token, characterId: this.id, protocol: 1, gameVersion: 'evening' })));
      ws.on('error', () => yes('no connection'));
      ws.on('close', () => { yes('closed'); if (ws !== this.ws) return; const was = this.on; this.on = false; if (was && !this.away) { count.broke++; this.enter().then(() => { count.back++; }, (e) => log(String(e))); } });
      ws.on('message', (d) => {
        const m = JSON.parse(d), ok = checkServer(m);
        count.got++; count.bytes += d.length; add(sizes, m.t, d.length);
        if (!ok.ok) add(bad, `not in the protocol: ${m.t}: ${ok.error}`);
        if (m.t === 'refuse') return yes(m.code);
        if (m.t === 'welcome') {
          this.seq = 0; this.L = {}; this.vocation = m.character.vocation; const inv = m.character.data?.inv; Object.assign(this.L, inv?.legends?.[this.vocation]);
          this.arrive(m.area, m.pos); this.mine.clear(); this.ground.clear(); this.on = true; this.away = false; count.slowest = Math.max(count.slowest, Date.now() - from); return yes(null);
        }
        return this.hear(m);
      });
    });
  }
  arrive(area, pos) { this.area = area; this.wild.clear(); this.ground.clear(); this.body = new Controller(world.get(area).world, MOVE); this.body.reset(pos, pos.yaw); }

  hear(m) {
    switch (m.t) {
      case 'fix': count.fixes++; this.body.reset({ x: m.x, y: m.y, z: m.z }, this.body.facing); this.shy = Date.now() + 700; this.angle += 2; break;   // a wall somebody built, which this copy of the world doesn't have: another way round
      case 'area': this.arrive(m.area, m.pos); this.sailed = m.area; break;
      case 'cspawn': this.wild.set(m.nid, { x: m.x, y: m.y, z: m.z, kind: m.kind }); break;
      case 'pet': { const w = this.wild.get(m.nid); if (w) w.pet = true; break; }
      case 'cs': for (const [nid, x, y, z] of m.c) { const w = this.wild.get(nid); if (w) Object.assign(w, { x, y, z }); } break;
      case 'cgone': if (m.dead && this.prey === m.nid) { this.send({ t: 'loot', corpse: m.nid, all: true }); add(did, 'kills'); } this.wild.delete(m.nid); break;
      case 'class': this.vocation = m.vocation; this.L = { ...m.legend }; break;
      case 'invset': for (const [k, v] of Object.entries(m.slots.mine ?? {})) if (v === null) delete this.L[k]; else this.L[k] = v; break;
      case 'pieces': for (const p of m.add) if (p[9]) this.mine.set(p[0], { id: p[0], kind: p[1], x: p[3], y: p[4], z: p[5] }); for (const id of m.gone) this.mine.delete(id); break;
      case 'decor': for (const p of m.add) if (p[8]) this.mine.set(p[0], { id: p[0], kind: 'decor', x: p[2], y: p[3], z: p[4] }); break;
      case 'items': for (const [gid, item, n, x, y, z] of m.add ?? []) this.ground.set(gid, { gid, item, n, x, y, z }); for (const g of m.gone ?? []) this.ground.delete(g); break;
      case 'npcsay': this.talk = m; break;
      case 'pinv': this.send({ t: 'party', op: 'accept' }); break;
      case 'party': this.members = m.members?.length ?? 0; break;
      case 'stay': add(warned, `${m.to}: ${m.message}`); break;
      case 'died': add(did, 'deaths'); this.hp = 1; break;
      case 'stats': this.hp = m.hp / m.maxHp; break;
      case 'raid': for (const k of ['warn', 'start', 'stole', 'report', 'off']) if (m[k]) add(did, `raid ${k}`); if (m.report) add(did, `raid ${m.report.outcome}`); break;
      case 'sys': if (m.kind === 'warn') add(warned, m.text.replace(/\d+/g, '#').replace(/Player \w+/g, 'Player')); break;
      case 'pong': pings.push(performance.now() - this.pingAt); this.pingAt = 0; break;
      default:
    }
  }
  send(m) { if (this.ws?.readyState === WebSocket.OPEN) { const s = JSON.stringify(m); count.sent++; count.sentBytes += s.length; this.ws.send(s); } }

  /** go to the nearest creature and fight it; false when there's none about */
  hunt() {
    const P = this.body.pos, F = FIGHT[this.vocation];
    if (!F) return false;
    let r = null, best = 45;
    for (const [nid, w] of this.wild) { if (w.pet || (this.only && nid !== this.only)) continue; const d = Math.hypot(w.x - P.x, w.z - P.z) + Math.abs(w.y - P.y) * 4; if (d < best && !(w.not > Date.now())) { best = d; r = w; this.prey = nid; } }
    if (!r) return false;
    const d = Math.hypot(r.x - P.x, r.z - P.z);
    this.gait = 'sprint'; this.angle = Math.atan2(r.x - P.x, r.z - P.z); this.rest = d < F.reach;
    if (this.rest || this.nearest !== this.prey || d < (this.near ?? Infinity) - 0.5) { this.near = d; this.nearest = this.prey; this.stuck = 0; } else if (++this.stuck > 45) { r.not = Date.now() + 20000; this.stuck = 0; }
    this.hitIn -= 1 / SENDS; this.castIn -= 1 / SENDS;
    if (!this.rest) return true;
    this.body.facing = this.angle;
    if (this.hitIn <= 0) { this.hitIn = F.every; this.send({ t: 'attack', target: { nid: this.prey }, kind: F.kind, ...(F.move && { move: F.move, power: 0.6 }) }); this.send({ t: 'fx', ar: this.area, o: 's', n: 'swing', a: ['jab1', 0] }); }
    if (this.castIn <= 0) { this.castIn = 2.2; this.send({ t: 'cast', spell: F.spells[this.turn = ((this.turn ?? 0) + 1) % F.spells.length], target: { nid: this.prey } }); }
    return true;
  }

  /** a friendly fight with somebody of the party, who allows it */
  duel(o) {
    const P = this.body.pos, F = FIGHT[this.vocation], d = Math.hypot(o.body.pos.x - P.x, o.body.pos.z - P.z);
    if (!F || !(o.on || o.stands) || o.area !== this.area) return false;
    this.gait = 'run'; this.angle = Math.atan2(o.body.pos.x - P.x, o.body.pos.z - P.z); this.rest = d < F.reach;
    if (this.rest && (this.hitIn -= 1 / SENDS) <= 0) { this.body.facing = this.angle; this.hitIn = F.every; add(did, 'blows at friends'); this.send({ t: 'attack', target: { player: o.id }, kind: F.kind, ...(F.move && { move: F.move, power: 0.6 }) }); }
    return true;
  }

  /** L149: against whoever is nearest, with blows, spells and a rune every two seconds */
  brawl() {
    const P = this.body.pos, F = FIGHT[this.vocation], far = (o) => Math.hypot(o.body.pos.x - P.x, o.body.pos.z - P.z);
    if (!F) return false;
    if (!(this.foe?.on && this.foe.area === this.area && this.foeUntil > Date.now())) {
      this.foe = here.filter((o) => o !== this && o.on && o.area === this.area && far(o) < 60).sort((a, b) => far(a) - far(b))[Math.floor(Math.random() * 3)]; this.foeUntil = Date.now() + 6000;
    }
    const o = this.foe; if (!o) return false;
    const d = far(o), Q = o.body.pos; this.gait = 'sprint'; this.angle = Math.atan2(Q.x - P.x, Q.z - P.z); this.rest = d < F.reach;
    this.hitIn -= 1 / SENDS; this.castIn -= 1 / SENDS; this.runeIn = (this.runeIn ?? Math.random() * 2) - 1 / SENDS; this.healIn = (this.healIn ?? 0) - 1 / SENDS;
    if (this.hp < 0.5 && this.healIn <= 0) { this.healIn = 1.05; add(did, 'healed'); this.send({ t: 'rune', rune: BRAWL[this.vocation][0] }); }
    if (d < 14 && this.runeIn <= 0) { this.runeIn = 2.05; const all = BRAWL[this.vocation].slice(1), rune = pick(all); add(did, 'runes'); this.send({ t: 'rune', rune, ...(['sd', 'hmm', 'icicle', 'paralyze'].includes(rune) ? { target: { player: o.id } } : { x: r2(Q.x), y: r2(Q.y), z: r2(Q.z) }) }); }
    if (!this.rest) return true;
    this.body.facing = this.angle;
    if (this.hitIn <= 0) { this.hitIn = F.every; add(did, 'blows'); this.send({ t: 'attack', target: { player: o.id }, kind: F.kind, ...(F.move && { move: F.move, power: 0.6 }) }); this.send({ t: 'fx', ar: this.area, o: 's', n: 'swing', a: ['jab1', 0] }); }
    if (this.castIn <= 0) { this.castIn = 2.2; add(did, 'spells'); this.send({ t: 'cast', spell: F.spells[this.turn = ((this.turn ?? 0) + 1) % F.spells.length], target: { player: o.id } }); }
    return true;
  }

  /** one fifteenth of a second */
  play() {
    if (!this.on) return;
    const b = this.body;
    if (this.still) this.rest = true;
    else if (this.shy > Date.now()) this.rest = false;
    else if (this.rival && this.duel(this.rival)) this.turnIn = 0;
    else if (BRAWL && this.brawl()) this.turnIn = 0;
    else if (this.fights && this.hunt()) this.turnIn = 0;
    else if (--this.turnIn <= 0) { this.angle = Math.random() * 7; this.gait = Math.random() < 0.4 ? 'sprint' : 'run'; this.rest = Math.random() < 0.3; this.turnIn = 15 + Math.random() * 45; }
    for (let i = 0; i < 4; i++) b.step({ moveX: this.rest ? 0 : Math.sin(this.angle), moveZ: this.rest ? 0 : Math.cos(this.angle), gait: this.gait, jumpPressed: !this.still && Math.random() < 0.005, jumpHeld: true }, 1 / 60);
    this.send({ t: 'move', seq: ++this.seq, x: r2(b.pos.x), y: r2(b.pos.y), z: r2(b.pos.z), yaw: r2(b.facing), vx: r2(b.vel.x), vz: r2(b.vel.z), anim: `${r2(b.horizSpeed)},${b.grounded ? 1 : 0}`, area: this.area });
    if (Math.random() < 1 / SENDS / 25) this.send({ t: 'chat', ch: pick(['say', 'party', 'yell']), text: pick(['hello', 'over here', 'brb', 'nice']) });
    if (Math.random() < 1 / SENDS / 60) this.send({ t: 'emote', id: 'wave' });
    if (!this.pingAt && Math.random() < 1 / SENDS) { this.pingAt = performance.now(); this.send({ t: 'ping', n: this.seq }); }
  }
  async until(fn, ms = 2500) { for (const end = Date.now() + ms; Date.now() < end; await sleep(40)) { const v = fn(); if (v) return v; } return null; }
  /** lose the line for so long */
  async cut(ms) { this.away = true; this.on = false; this.ws.terminate(); add(did, 'lines lost'); await sleep(ms); await this.enter(); }
  async bye(ms) {
    const ws = this.ws; this.away = true; this.send({ t: 'bye' });
    const gone = await this.until(() => ws.readyState === WebSocket.CLOSED, 4000);
    if (!gone) { this.away = false; add(bad, 'could not sign off'); return false; }
    this.on = false; add(did, 'signed off'); await sleep(ms); await this.enter(); return true;
  }
}

// ---------- what a party does; every scene ends by itself before `end`
const alive = (ps) => ps.filter((p) => p.on).map((p) => p.id), left = (end) => end - Date.now();
const DO = {
  async fight(ps, end, round) {
    await ask('fight', { ids: ps.map((p) => p.id), area: CROWD ? MAPS[round % MAPS.length] : AREAS[round % AREAS.length], mortal: [ps[round % ps.length].id, ps[(round + 2) % ps.length].id] });
    for (const p of ps) p.fights = true;
    await sleep(left(end));
  },
  async trade(ps, end, round) {
    const with_ = await ask('trade', { ids: ps.map((p) => p.id), n: round });
    for (const p of ps) p.still = true;
    await sleep(1000);
    await Promise.all(ps.map(async (p, i) => {
      const npc = with_[p.id];
      while (left(end) > 9000 && p.on) {
        p.talk = null; p.send({ t: 'npc', npc, say: 'hi', open: true }); if (!(await p.until(() => p.talk))) break;
        p.talk = null; p.send({ t: 'npc', npc, say: 'trade' }); const T = (await p.until(() => p.talk))?.trade;
        if (T) {
          for (const row of T.buy.slice(0, 4)) if (row.price * row.n < 100) { p.send({ t: 'npc', npc, buy: { item: row.item, n: row.n } }); add(did, 'bought'); await sleep(350); }
          for (const row of T.sell.filter((q) => q.have).slice(0, 3)) { p.send({ t: 'npc', npc, sell: { item: row.item } }); add(did, 'sold'); await sleep(350); }
        }
        p.send({ t: 'npc', npc, say: 'bye' });
        // hand something to the one beside you: on the ground, and they pick it up
        const k = (p.L.bag ?? []).findIndex((id) => id), friend = ps[i ^ 1] ?? ps[0], had = new Set(friend.ground.keys());
        if (k >= 0) {
          const what = p.L.bag[k]; p.send({ t: 'inv', op: 'drop', from: `bag:${k}`, item: p.L.bag[k], count: 1 });
          const g = await friend.until(() => [...friend.ground.values()].find((q) => !had.has(q.gid) && (!opt.together || q.item === what)));
          if (g) { friend.send({ t: 'pickup', gid: g.gid }); if (await friend.until(() => !friend.ground.has(g.gid))) add(did, 'handed over'); else add(bad, 'could not pick it up'); }
        }
        await sleep(1500);
      }
    }));
    await sleep(left(end));
  },
  async build(ps, end) {
    const at = await ask('build', { ids: ps.map((p) => p.id), party: ps[0].party });
    for (const p of ps) p.still = true;
    await sleep(1200);
    const put = async (p, kind, x, y, z, yaw = 0, tier = 'wood') => {
      for (let i = 0; i < 2; i++) { const had = new Set(p.mine.keys()); p.send({ t: 'build', kind, tier, x, y, z, yaw }); const q = await p.until(() => [...p.mine.values()].find((v) => !had.has(v.id) && v.kind === kind), 1200); if (q) { add(did, 'built'); return q; } }
      add(did, `not built: ${kind}`); return null;
    };
    // last time's house down first: every piece of it, from the top
    await Promise.all(ps.map(async (p) => { for (const q of [...p.mine.values()].sort((a, b) => b.y - a.y)) if (p.mine.has(q.id)) { p.send({ t: 'piece', op: 'remove', id: q.id }); add(did, 'taken down'); await sleep(300); } }));
    const first = await put(ps[0], 'foundation', at.x, ps[0].body.pos.y, at.z);
    if (first) {
      const { x, y, z } = first;
      // one builds it all, as only the owner can (F163); a friend uses the door
      const p = ps[0];
      for (let i = 1; i < 4; i++) await put(p, 'foundation', x + i * 3, y, z);
      for (const i of ps.keys()) {
        const X = x + i * 3;
        await put(p, 'foundation', X, y, z + 3); await put(p, 'wall', X, y, z + 4.5, 0, pick(['wood', 'stone', 'thatch']));
        if (i === 1) { await put(p, 'doorframe', X, y, z - 1.5, Math.PI); const d = await put(p, 'door', X, y, z - 1.5, Math.PI); if (d) for (const op of ['open', 'close']) { ps[1].send({ t: 'piece', op, id: d.id }); await sleep(500); } } else await put(p, 'wall', X, y, z - 1.5, Math.PI);
        if (i === 0) await put(p, 'wall', X - 1.5, y, z, Math.PI * 1.5); if (i === 3) await put(p, 'wall', X + 1.5, y, z, Math.PI / 2);
        await put(p, 'ceiling', X, y + 3, z); await put(p, 'ceiling', X, y + 3, z + 3);
        if (i < 2) { const bed = await put(p, 'bed', X, y, z + 3); if (bed) p.send({ t: 'piece', op: 'sleep', id: bed.id }); }
        const q = [...p.mine.values()][0]; if (q) p.send({ t: 'piece', op: 'repair', id: q.id });
      }
    }
    // a small field, and some wood
    await Promise.all(ps.map(async (p) => {
      for (let k = 0; left(end) > 2500 && k < 6; k++) {
        const yaw = Math.PI + (k % 3 - 1) * 0.8;
        p.send({ t: 'farm', op: 'till', yaw }); await sleep(300); p.send({ t: 'farm', op: 'water', yaw }); await sleep(300);
        const x = Math.floor(p.body.pos.x + Math.sin(yaw) * 1.1), z = Math.floor(p.body.pos.z + Math.cos(yaw) * 1.1);
        p.send({ t: 'farm', op: 'plant', id: `${x}_${z}`, item: 2694 }); await sleep(300); p.send({ t: 'farm', op: 'clear', id: `${x}_${z}` });
        p.send({ t: 'gather', yaw }); p.send({ t: 'pluck', yaw }); await sleep(600); add(did, 'dug');
      }
    }));
    await sleep(left(end));
  },
  async raid(ps, end, round) {
    const no = await ask('raid', { ids: ps.map((p) => p.id), party: ps[0].party, type: RAIDS[(round + ps[0].party * 3) % RAIDS.length] });
    if (no) add(bad, `no raid: ${no}`);
    for (const p of ps) p.fights = true;
    await sleep(left(end) - 5000);
    if (await ask('raidOver', { ids: ps.map((p) => p.id) })) add(did, 'raids cut short');
    await sleep(left(end));
  },
  async sail(ps, end, round) {
    for (const p of ps) p.still = true;
    for (let n = round; left(end) > 7000; n++) {
      await sleep(opt.together ? 1800 : 700);      // moves still on their way over the slow line would walk them off again
      const to = await ask('ship', { ids: alive(ps), n });
      await sleep(1300);
      await Promise.all(ps.map(async (p) => { if (!to[p.id] || p.area === to[p.id]) return; p.sailed = null; p.send({ t: 'travel', to: to[p.id] }); if (await p.until(() => p.sailed, 4000)) add(did, 'sailed'); else { add(bad, `did not sail from ${p.area} to ${to[p.id]}`); if (opt.together) log(`SAIL ${p.n} ${JSON.stringify([to[p.id], await ask('stands', { id: p.id }), p.body.pos])}`); } }));
      for (const p of ps) p.still = false;
      await sleep(3000);
      for (const p of ps) p.still = true;
    }
    await sleep(left(end));
  },
  async sleep(ps, end) {
    await ask('sleep', { ids: ps.map((p) => p.id), party: ps[0].party });
    for (const p of ps) p.still = true;
    await sleep(1500);
    await ask('calm', { ids: ps.map((p) => p.id) });
    // all but the last sleep; that one finds the one in the wild and robs them
    await Promise.all(ps.slice(0, -1).map((p) => p.bye(20000)).concat((async () => {
      const p = ps.at(-1); await sleep(2000);
      p.only = await ask('body', { id: ps.at(-2).id }); if (p.only) { add(did, 'bodies found'); p.still = false; p.fights = true; } else add(did, 'no body');
      await sleep(16000); p.only = null; p.fights = false;
    })()));
    for (const p of ps) { p.still = false; p.fights = true; }
    await sleep(left(end));
  },
  async drop(ps, end) {
    await ask('fight', { ids: ps.map((p) => p.id), area: 'rookgaard' });
    for (const p of ps) p.fights = true;
    while (left(end) > 12000) { await sleep(3000); await Promise.all(ps.filter(() => Math.random() < 0.6).map((p) => p.cut(200 + Math.random() * 6000))); }
    await sleep(left(end));
  },
};
// L160
Object.assign(DO, {
  /** blank runes become runes, twice in the same moment too, and go from hand to hand; nothing of it may be lost or doubled. Then they are thrown */
  async runes(ps, end) {
    const { at, can, was } = await ask('runes', { ids: ps.map((p) => p.id) }), calm = Date.now() + left(end) * 0.6;
    for (const p of ps) p.still = true;
    await sleep(1200);
    await Promise.all(ps.map(async (p) => {
      while (Date.now() < calm) {
        await sleep(300 + Math.random() * 500);
        if (!p.on) continue;
        const L = p.L.bag ?? [], i = Math.floor(Math.random() * L.length), make = () => p.send({ t: 'makerune', rune: pick(can[p.vocation]) }), c = Math.random();
        const drop = () => { if (L.length) p.send({ t: 'inv', op: 'drop', from: `bag:${i}`, item: L[i], ...(Math.random() < 0.6 && { count: 1 + Math.floor(Math.random() * 3) }) }); };
        if (c < 0.35) { make(); add(did, 'runes made'); } else if (c < 0.55) { make(); drop(); make(); add(did, 'runes made twice at once'); } else if (c < 0.7) { drop(); add(did, 'runes dropped'); } else { for (const g of [...p.ground.keys()].slice(-5)) p.send({ t: 'pickup', gid: g }); make(); add(did, 'piles picked up'); }
        if (Math.random() < 0.01) await p.cut(500 + Math.random() * 3000);
      }
    }));
    await sleep(1500);
    const now = await ask('ledger', { ids: ps.map((p) => p.id), at, blank: true });
    if (JSON.stringify(now) !== JSON.stringify(was)) { add(bad, 'runes lost or doubled'); log(`RUNES ${JSON.stringify(was)} -> ${JSON.stringify(now)}`); } else add(did, 'rune counts right');
    for (const p of ps) Object.assign(p, { still: false, fights: true });
    while (left(end) > 1500) { await sleep(500); for (const p of ps) { const w = p.wild.get(p.prey); if (p.on && w && Math.hypot(w.x - p.body.pos.x, w.z - p.body.pos.z) < 14) { const rune = pick(can[p.vocation]); p.send({ t: 'rune', rune, ...(['sd', 'hmm', 'lmm', 'icicle'].includes(rune) ? { target: { nid: p.prey } } : ['uh', 'ih'].includes(rune) ? {} : { x: r2(w.x), y: r2(w.y), z: r2(w.z) }) }); add(did, 'runes thrown'); } } }
    await sleep(left(end));
  },
  /** one hunt for the whole party (Q59): a kill counts for everybody close by */
  async mission(ps, end) {
    const ids = ps.map((p) => p.id);
    await Promise.all(ps.map((p) => p.until(() => p.members > 1, 4000)));
    await ask('mission', { ids });
    for (const p of ps) p.fights = true;
    await sleep(left(end) - 4000);
    const r = await ask('missionDone', { ids });
    if (r.wrong.length) { add(bad, 'mission counts wrong', r.wrong.length); log(`MISSION ${JSON.stringify(r)}`); } else add(did, `mission counts right, kills ${r.kills > 0 ? 'made' : 'none'}`);
    await sleep(left(end));
  },
  /** two against two in a town. Some close the game or lose the line in the middle: they stand there, are hit and killed, and come back or not (L157) */
  async quit(ps, end) {
    const ids = ps.map((p) => p.id);
    for (const p of ps) p.send({ t: 'party', op: 'leave' });
    const { at, was } = await ask('duel', { ids });
    await sleep(1500);
    ps.forEach((p, i) => { p.rival = ps[i ^ 1]; });
    await sleep(7000);
    const gone = async (p, ms, bye) => {
      if (!p.on) return;
      const hurt = await ask('stands', { id: p.id });
      if (bye) { p.send({ t: 'bye' }); await sleep(600); if (p.on) add(did, 'could not sign off in a fight'); }
      p.stands = true;
      const back = p.cut(ms); await sleep(700);
      const s = await ask('stands', { id: p.id });
      if (s?.spared) add(did, 'closed the game in a temple');
      else if (hurt?.fight && !s?.stays && !hurt.dead && s?.fell === hurt.fell) { add(bad, 'vanished out of a fight'); log(`GONE ${JSON.stringify([hurt, s])}`); } else if (s?.stays) add(did, 'stood there after closing the game');
      await back; p.stands = false;
    };
    await Promise.all([gone(ps[0], 9000, true), gone(ps[2], 15000, false)]);
    await sleep(Math.max(0, left(end) - 7000));
    for (const p of ps) { p.rival = null; p.still = true; }
    await sleep(2500);
    const now = await ask('ledger', { ids, at });
    if (JSON.stringify(now) !== JSON.stringify(was)) { add(bad, 'things lost or doubled in a player fight'); log(`FIGHT ${JSON.stringify(was)} -> ${JSON.stringify(now)}`); } else add(did, 'fight counts right');
    await ask('wash', {});
    await sleep(left(end));
  },
});
// L177
Object.assign(DO, {
  /** in a temple, from class to class and to the human, twice at once too, while things go from hand to hand and lines are lost */
  async classes(ps, end) {
    const ids = ps.map((p) => p.id), { at, was, apart } = await ask('classes', { ids }), calm = Date.now() + left(end) - 6000, all = ['none', ...Object.keys(FIGHT)];
    for (const p of ps) p.still = true;
    await sleep(1200);
    await Promise.all(ps.map(async (p) => {
      while (Date.now() < calm) {
        await sleep(500 + Math.random() * 700);
        if (!p.on) continue;
        const to = pick(all.filter((k) => k !== p.vocation)), L = p.L.bag ?? [], i = Math.floor(Math.random() * L.length), c = Math.random();
        const drop = () => { if (L.length) p.send({ t: 'inv', op: 'drop', from: `bag:${i}`, item: L[i], count: 1 }); };
        if (c < 0.15) { p.send({ t: 'playas', vocation: pick(all) }); add(did, 'switched twice at once'); } else if (c < 0.4) { drop(); add(did, 'dropped while switching'); } else if (c < 0.7) for (const g of [...p.ground.keys()].slice(-3)) p.send({ t: 'pickup', gid: g });
        p.send({ t: 'playas', vocation: to });
        if (c > 0.97) await p.cut(300 + Math.random() * 2500); else add(did, await p.until(() => p.vocation === to, 1500) ? 'switched class' : 'class not switched');
      }
    }));
    await sleep(2000);
    const now = await ask('ledger', { ids, at, blank: true }), own = await ask('apart', { ids });
    if (JSON.stringify(now) !== JSON.stringify(was)) { add(bad, 'things lost or doubled while switching class'); log(`CLASSES ${JSON.stringify(was)} -> ${JSON.stringify(now)}`); } else add(did, 'class counts right');
    if (JSON.stringify(own) !== JSON.stringify(apart)) { add(bad, "a class's own level, skills or worn gear changed"); log(`APART ${JSON.stringify(apart)} -> ${JSON.stringify(own)}`); } else add(did, "each class's own things right");
    await sleep(left(end));
  },
  /** round a campfire: every raw thing becomes the roast it should, asked for twice at once too. Then they eat */
  async cook(ps, end) {
    const ids = ps.map((p) => p.id), { at, raw, food, was, hot } = await ask('cook', { ids }), calm = Date.now() + left(end) * 0.7;
    for (const p of ps) p.still = true;
    await sleep(1200);
    await Promise.all(ps.map(async (p) => {
      while (Date.now() < calm) {
        await sleep(300 + Math.random() * 500);
        if (!p.on) continue;
        const has = (p.L.bag ?? []).filter((id) => raw.includes(id)), one = pick(has), c = Math.random(), cook = () => { p.send({ t: 'craft', id: one }); add(did, 'asked to cook'); };
        if (!one) { await sleep(1000); continue; }
        cook();
        if (c < 0.2) cook(); else if (c < 0.3) { p.send({ t: 'inv', op: 'drop', from: `bag:${p.L.bag.indexOf(one)}`, item: one, count: 1 }); cook(); } else if (c < 0.45) for (const g of [...p.ground.keys()].slice(-3)) p.send({ t: 'pickup', gid: g }); else if (c > 0.985) await p.cut(300 + Math.random() * 2500);
      }
    }));
    await sleep(2000);
    const now = await ask('ledger', { ids, at, cook: true }), n = Object.entries(await ask('hot', { ids })).reduce((a, [k, v]) => a + v - hot[k], 0);
    if (n > 0) add(did, 'roasts', n); else add(bad, 'nothing was cooked');
    if (JSON.stringify(now) !== JSON.stringify(was)) { add(bad, 'food lost or doubled while cooking'); log(`COOK ${JSON.stringify(was)} -> ${JSON.stringify(now)}`); } else add(did, 'food counts right');
    for (const p of ps) { const i = (p.L.bag ?? []).findIndex((id) => food.includes(id)); if (i >= 0) { p.send({ t: 'inv', op: 'use', from: `bag:${i}`, item: p.L.bag[i] }); add(did, 'ate a roast'); } }
    await sleep(left(end));
  },
});
// L191
let quest = 0;
Object.assign(DO, {
  /** one of the quests from level 25 to 60, all of it: they ask for it, hunt for it together, and hand it in while lines are lost and things are said twice. Every kill counts, and it is paid once */
  async quests(ps, end) {
    const ids = ps.map((p) => p.id), on = () => ps.filter((p) => p.on);
    await Promise.all(ps.map((p) => p.until(() => p.members > 1, 4000)));
    const { npc, take, pay, id } = await ask('quest', { ids, n: quest++ });
    for (const p of ps) p.still = true;
    await sleep(1200);
    const say = async (p, words) => { for (const [i, w] of ['hi', ...words].entries()) { p.talk = null; p.send({ t: 'npc', npc, say: w, ...(!i && { open: true }) }); if (!(await p.until(() => p.talk, 3000))) return false; } return true; };
    await Promise.all(ps.map(async (p) => { for (let i = 0; i < 3 && !(p.on && await say(p, take)); i++) await sleep(800); }));
    const has = await ask('questHunt', { ids });
    if (has.length < ps.length) { add(bad, 'a quest was not taken', ps.length - has.length); log(`QUEST ${id}: ${has.length} of ${ps.length} took it`); } else add(did, 'quests taken', has.length);
    for (const p of ps) Object.assign(p, { still: false, fights: true });
    const far = left(end) - 17000; await sleep(far * 0.4);
    if (Math.random() < 0.5) await pick(ps).cut(300 + Math.random() * 3000);
    await sleep(Math.max(0, left(end) - 17000));
    for (const p of ps) Object.assign(p, { fights: false, still: true });
    await Promise.all(ps.map((p) => p.until(() => p.on, 4000)));
    const r = await ask('questBack', { ids });
    if (r.wrong.length) { add(bad, 'quest counts wrong', r.wrong.length); log(`QUEST COUNTS ${JSON.stringify(r)}`); } else add(did, `quest counts right, kills ${r.kills ? 'made' : 'none'}`);
    add(did, `quest ${id}`); add(did, 'quest kills', r.kills); add(did, 'quests filled by the hunt alone', r.full);
    await sleep(1200);
    // the reward: said twice at once, the line gone right after it, or just before the answer
    await Promise.all(on().map(async (p) => {
      const c = Math.random(), last = pay.at(-1);
      if (!(await say(p, pay.slice(0, -1)))) return;
      p.talk = null; p.send({ t: 'npc', npc, say: last });
      if (c < 0.35) { p.send({ t: 'npc', npc, say: last }); p.send({ t: 'npc', npc, say: last }); add(did, 'rewards asked for three times at once'); } else if (c < 0.55) { await p.cut(300 + Math.random() * 1500); add(did, 'rewards asked for as the line went'); } else if (c < 0.75) { await sleep(Math.random() * 60); await p.cut(300 + Math.random() * 1500); add(did, 'rewards asked for as the line went'); } else await p.until(() => p.talk, 2500);
    }));
    await sleep(500);
    const once = await ask('questPaid', { ids });
    if (once.wrong.length) { add(bad, 'a quest paid wrongly', once.wrong.length); log(`QUEST PAID ${JSON.stringify(once)}`); }
    // everybody asks again on a good line. Whoever has been paid must not get anything for it (Grizzly may give them his next mission: that is fine)
    await Promise.all(ps.map(async (p) => { for (let i = 0; i < 3 && !(p.on && await say(p, pay)); i++) await sleep(700); }));
    const all = await ask('questPaid', { ids, sure: true });
    if (all.wrong.length) { add(bad, 'a quest not paid exactly once', all.wrong.length); log(`QUEST PAID ${JSON.stringify(all)}`); } else add(did, 'quests paid exactly once', all.paid);
    await sleep(left(end));
  },
});
/** what each player's own copy of their things says, against the server's */
async function sameThings(when) {
  const theirs = await ask('things', { ids: players.map((p) => p.id) });
  for (const p of players) {
    const q = theirs[p.id]; if (!q || !p.on) { add(bad, `${when}: ${q ? 'no line' : 'not in the world'}`); log(`AWAY ${when} ${p.n} on ${p.on} ${!!q}`); continue; }
    for (const k of ['bag', 'equip', 'stack', 'gold', 'exp']) if (JSON.stringify(q[k] ?? null) !== JSON.stringify(p.L[k] ?? null)) { add(bad, `${when}: a player's own ${k} differs`); log(`THINGS ${when} ${p.n} ${k} has ${JSON.stringify(p.L[k])} server ${JSON.stringify(q[k])}`); }
  }
  add(did, 'things compared');
  fs.writeFileSync(`${opt.out}.did.json`, JSON.stringify({ did, bad }, null, 1));
}
/** the server stops in the middle of everything and starts again on the same folder, as after an update */
async function restart() {
  const from = Date.now(); let ready;
  restarting = new Promise((y) => { ready = y; });
  const was = await tell('shut'), old = child;
  await new Promise((y) => { old.once('exit', y); old.disconnect(); });
  launch();
  await tell('start', { count: COUNT, crowd: CROWD, together: true, dir: DIR, port: new URL(url).port, healed: was.healed, crumbled: was.crumbled });
  const is = await tell('saved', { ids: Object.keys(was.players).map(Number) });
  restarting = null; ready();
  const wrong = [];
  for (const [id, a] of Object.entries(was.players)) { const b = is.players[id]; for (const k in a) if (JSON.stringify(a[k]) !== JSON.stringify(b?.[k])) wrong.push([id, k, a[k], b?.[k]]); }
  const lie = (l) => { const o = {}; for (const [, v] of l) o[v] = (o[v] || 0) + 1; return o; }, A0 = lie(was.items), B0 = lie(is.items);   // (an arrow on the ground gets a new number)
  for (const k of new Set([...Object.keys(A0), ...Object.keys(B0)])) if (A0[k] !== B0[k]) wrong.push(['items', k, A0[k], B0[k]]);
  for (const k of ['pieces', 'plots']) { const A = new Map(was[k]), B = new Map(is[k]); for (const [id, v] of A) if (B.get(id) !== v) wrong.push([k, id, v, B.get(id)]); for (const id of B.keys()) if (!A.has(id)) wrong.push([k, id, 'new']); }
  log(`RESTART took ${Date.now() - from} ms: ${Object.keys(was.players).length} players, ${was.pieces.length} pieces, ${was.items.length} things on the ground, ${was.plots.length} plots; ${wrong.length} differ`);
  for (const w of wrong.slice(0, 40)) log(`   ${JSON.stringify(w).slice(0, 600)}`);
  if (wrong.length) add(bad, 'different after the restart', wrong.length);
  for (const end = Date.now() + 40000; Date.now() < end && !players.every((p) => p.on);) await sleep(100);
  await eyes.back();
  log(`   back in: ${players.filter((p) => p.on).length} of ${players.length} after ${Date.now() - from} ms`);
}
/** the leader invites whoever isn't in their party */
async function together(ps) {
  for (const p of ps.slice(1)) if (!(p.members > 1)) { ps[0].send({ t: 'party', op: 'invite', id: p.id }); await p.until(() => p.members > 1, 1500); }
}

async function over() {
  log(`done: ${JSON.stringify(did)}`); log(`told: ${JSON.stringify(warned, null, 1)}`); log(`wrong: ${JSON.stringify(bad, null, 1)}`);
  clearInterval(beat); done = true; for (const p of players) p.away = true;
  log(`the server's log: ${JSON.stringify(await ask('stop'), null, 1)}`);
  process.exit(0);
}

/** L149: the same fight for as long as you like, measured minute by minute; the memory after every second one */
async function brawl() {
  BRAWL = await ask('brawl', { ids: here.map((p) => p.id) });
  await sleep(5000);
  const rows = [], memory = [];
  while ((Date.now() - began) / 60000 < +opt.minutes + 0.5) {
    const before = { ...count }, was = { ...sizes }, at = pings.length, r = await ask('measure', { seconds: SCENE }), P = pings.slice(at).sort((a, b) => a - b), each = (v) => +(v / 1024 / SCENE / here.length).toFixed(2);
    Object.assign(r, { down: each(count.bytes - before.bytes), msgs: Math.round((count.got - before.got) / SCENE / here.length), fixes: count.fixes - before.fixes, broke: count.broke - before.broke, ping: Math.round(P[P.length >> 1] ?? 0), ping95: Math.round(P[Math.floor(P.length * 0.95)] ?? 0), types: Object.fromEntries(Object.entries(sizes).map(([t, v]) => [t, each(v - (was[t] ?? 0))]).sort((a, b) => b[1] - a[1]).slice(0, 7)) });
    rows.push(r);
    log(`tick ${r.mean} mean, ${r.p50} / ${r.p99} / ${r.max} ms, ${r.slow} slow; with messages ${r.load.mean} mean, ${r.load.p99} / ${r.load.max}, ${r.load.slow} slow; stall ${r.stall}, cpu ${r.cpu}%, ${r.deaths} deaths, ${r.lies.fields} fields, ${r.lies.walls} walls, ${r.down} KB/s, ${r.msgs} msg/s, ping ${r.ping} / ${r.ping95}, ${r.fixes} fixes, ${r.broke} lines broke | ${Object.entries(r.pieces).map(([k, v]) => `${k} ${v}`).join(', ')} | ${Object.entries(r.asked).map(([k, q]) => `${k} ${q.n}x ${q.ms} (${q.max})`).join(', ')} | ${Object.entries(r.types).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    if (rows.length % 2) { memory.push({ minute: +minute(), ...(await ask('memory', {})) }); log(`   memory ${JSON.stringify(memory.at(-1))}`); }
    fs.writeFileSync(`${opt.out}.json`, JSON.stringify({ rows, memory, did, warned, bad, count, said: await ask('said') }, null, 1));
  }
}

/** L90: half of the groups hunt, on all maps, the others build and trade, and they change places after every scene */
async function crowd() {
  if (opt.brawl) { await brawl(); return over(); }
  const steps = [];
  log(`${COUNT} players on ${url}`);
  for (const [n, size] of STEPS.entries()) {
    for (const p of players.slice(here.length, size)) { await p.make(url); await p.enter(); here.push(p); }
    const groups = parties.map((ps) => ps.filter((p) => here.includes(p))).filter((ps) => ps.length > 1), rows = [], from = Date.now();
    for (let s = 0; (Date.now() - from) / 60000 < +opt.minutes; s++) {
      for (const p of here) Object.assign(p, { fights: false, still: false, only: null });
      await Promise.all(groups.map(together));
      const before = { ...count }, was = { ...sizes }, at = pings.length, m = ask('measure', { seconds: SCENE - 1 }), end = Date.now() + SCENE * 1000, busy = performance.eventLoopUtilization();
      await Promise.all(groups.map((ps, i) => DO[JOBS[(s + i) % JOBS.length]](ps, end, s + i).catch((e) => add(bad, `${JOBS[(s + i) % JOBS.length]}: ${e.message.split('\n')[0]}`))));
      const P = pings.slice(at).sort((a, b) => a - b), each = (v) => +(v / 1024 / SCENE / here.length).toFixed(2);
      const r = { players: here.length, scene: s, ...(await m), down: each(count.bytes - before.bytes), up: each(count.sentBytes - before.sentBytes), msgs: Math.round((count.got - before.got) / SCENE / here.length), broke: count.broke - before.broke, fixes: count.fixes - before.fixes,
        ping: Math.round(P[P.length >> 1] ?? 0), ping95: Math.round(P[Math.floor(P.length * 0.95)] ?? 0), bots: Math.round(performance.eventLoopUtilization(busy).utilization * 100), types: Object.fromEntries(Object.entries(sizes).map(([t, v]) => [t, each(v - (was[t] ?? 0))]).sort((a, b) => b[1] - a[1]).slice(0, 7)) };
      rows.push(r);
      log(`${String(r.players).padStart(3)} tick ${r.mean} mean, ${r.p50} / ${r.p99} / ${r.max} ms, ${r.slow} slow, stall ${r.stall}, cpu ${r.cpu}%, ${r.down} KB/s down ${r.up} up, ${r.msgs} msg/s, ping ${r.ping} / ${r.ping95}, ${r.kills} kills, ${r.fixes} fixes, ${r.broke} lines broke, scripts ${r.bots}% | ${Object.entries(r.pieces).map(([k, v]) => `${k} ${v}`).join(', ')} | ${Object.entries(r.types).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    }
    for (const p of here) Object.assign(p, { fights: false, still: true });
    await sleep(2000);
    const mean = (k) => +(rows.reduce((a, r) => a + r[k], 0) / rows.length).toFixed(2);
    steps.push({ players: size, ...Object.fromEntries(['mean', 'p50', 'p99', 'stall', 'cpu', 'down', 'up', 'msgs', 'ping', 'ping95', 'bots'].map((k) => [k, mean(k)])), max: Math.max(...rows.map((r) => r.max)), slow: rows.reduce((a, r) => a + r.slow, 0), ticks: rows.reduce((a, r) => a + r.n, 0), memory: await ask('memory', {}), rows });
    log(`   ${size} players: ${JSON.stringify({ ...steps[n], rows: undefined })}`);
    fs.writeFileSync(`${opt.out}.json`, JSON.stringify({ steps, did, warned, bad, count, said: await ask('said') }, null, 1));
  }
  return over();
}

// ---------- the evening
const { url, logins } = await ask('start', { count: COUNT, crowd: CROWD, together: opt.together, dir: DIR }), slow = await startLag({ to: url, ping: [100, 300], every: [40, 90], gap: [1, 4] });
const players = logins.map((token, i) => new Player(i, i % 4 === 3 ? slow.url : url, token)), parties = Array.from({ length: Math.ceil(COUNT / SIZE) }, (_, i) => players.slice(i * SIZE, i * SIZE + SIZE)), here = players.slice(0, STEPS[0]);
for (const p of here) { await p.make(url); await p.enter(); }
let due = performance.now(), k = 0;
const beat = setInterval(() => { for (const now = performance.now(); due <= now; due += 1000 / SENDS / here.length) here[k = (k + 1) % here.length].play(); }, 4);
const eyes = opt.together ? await (await import('./together-pages.mjs')).play({ log, ask, urls: [url, slow.url], bad: (k, n) => add(bad, k, n), did: (k) => add(did, k), shots: opt.shots }) : null;
const eye = opt.page && !eyes ? await (await import('./evening-page.mjs')).watch({ url, log, shots: opt.shots }) : null;
if (CROWD) await crowd();
log(`${COUNT} players on ${url}${eye ? ', and a page that watches' : ''}`);

/** somebody new opens the game, looks around for a minute, and never comes back */
let strangers = 0;
async function stranger() {
  for (const file of ['/', '/app/main.js', '/api/status']) await fetch(url + file).then((r) => r.arrayBuffer());
  const p = new Player(COUNT + 2 + strangers++, url, await ask('stranger', { n: strangers }));
  await p.make(url); await p.enter(); here.push(p); add(did, 'strangers');
  await sleep(60000);
  here.splice(here.indexOf(p), 1); p.away = true;
  if (strangers % 2) p.send({ t: 'bye' }); else p.ws.terminate();   // one signs off, the next one just closes the page
}

let restarted = false;
const scenes = [], rounds = [], hours = [], start = Date.now();
async function scene(name, round, play) {
  const before = { ...count }, at = pings.length; for (const p of players) Object.assign(p, { fights: false, still: false, only: null, rival: null });
  const m = ask('measure', { seconds: SCENE - 1 }).catch((e) => { if (name !== 'restart') throw e; return {}; }), end = Date.now() + SCENE * 1000, page = eyes ? eyes.follow(parties[scenes.length % parties.length], end, name, name === 'restart' ? 'runes' : name.split('+')[scenes.length % parties.length]) : eye?.follow(ask, players, end);
  await play(end).catch((e) => { add(bad, `scene ${name}: ${e.message.split('\n')[0]}`); log(`scene ${name}: ${e.stack}`); });
  const r = { round, name, ...(await m), kb: +((count.bytes - before.bytes) / 1024 / SCENE / COUNT).toFixed(1), msgs: Math.round((count.got - before.got) / SCENE / COUNT), fixes: count.fixes - before.fixes, ping: +(pings.slice(at).sort((a, b) => a - b)[Math.floor((pings.length - at) / 2)] ?? 0).toFixed(0), page: await page };
  scenes.push(r);
  log(`${String(round).padStart(2)} ${name.padEnd(14)} tick ${r.p50} / ${r.p99} / ${r.max} ms, stall ${r.stall}${r.stall > 100 && r.gap ? ` (worked ${r.gap.cpu} of ${r.gap.ms} ms)` : ''}, cpu ${r.cpu}%, ${r.kb} KB/s, ${r.msgs} msg/s, ${r.fixes} fixes, ${r.kills} kills, ${r.deaths} deaths${r.page ? `, page ${JSON.stringify(r.page)}` : ''}`);
}
for (let round = 0; (Date.now() - start) / 60000 < +opt.minutes; round++) {
  if (opt.day) stranger().catch((e) => add(bad, `a stranger: ${e.message}`));
  for (let s = 0; s < SCENES.length; s++) {
    const names = parties.map((_, i) => SCENES[(s + OFFSET * i) % SCENES.length]);
    await Promise.all(parties.map(together));
    if (opt.together && !restarted && Date.now() - start > +opt.minutes * 30000) {
      restarted = true;
      await scene('restart', round, async (end) => { const all = Promise.allSettled(parties.map((ps, i) => DO[['build', 'runes', 'raid', 'quit', 'fight'][i % 5]](ps, end + 20000, round))); await sleep(17000); await restart(); for (const r of await all) if (r.reason) log(`   a party's scene across the restart: ${r.reason.message.split('\n')[0]}`); });
      await Promise.all(parties.map(together));
    }
    await scene(names.join('+'), round, (end) => Promise.all(parties.map((ps, i) => DO[names[i]](ps, end, round).catch((e) => { throw new Error(`${names[i]}: ${e.message}`); }))));
  }
  await scene('all in one', round, async (end) => { await ask('square', { ids: players.map((p) => p.id) }); for (const p of players) p.fights = true;
    await sleep(left(end) * 0.6);
    for (const ps of parties) { ps[0].send({ t: 'party', op: 'ff', on: true }); await sleep(500); ps.forEach((p, i) => { p.rival = ps[i ^ 1] ?? ps[0]; }); }
    await sleep(left(end) - 2500);
    for (const p of players) p.rival = null;
    await sleep(1500);      // blows on their way over the slow line still land among friends
    for (const ps of parties) ps[0].send({ t: 'party', op: 'ff', on: false });
    await sleep(left(end)); });
  for (const p of players) Object.assign(p, { fights: false, still: true });
  await sleep(3000);
  if (eyes) { await sameThings(`round ${round}`); await eyes.still(`round ${round}`); }
  const m = { round, minute: +minute(), ...(await ask('memory', { snapshot: opt.snapshots && (round === 1 || (round > 1 && round % 6 === 0)) ? `${opt.snapshots}-${round}.heapsnapshot` : null })), page: await (eyes ?? eye)?.measure() };
  rounds.push({ ...m, left: eye?.left }); log(`   memory ${JSON.stringify(m)}`);
  if (opt.day && (!hours.length || (Date.now() - start) / 3600000 >= hours.length)) {
    const mine = scenes.slice(hours.at(-1)?.scenes ?? 0), mean = (k) => +(mine.reduce((a, r) => a + r[k], 0) / mine.length).toFixed(2), { creatures, pieces, rows, heap, buffers, rss } = m;
    hours.push({ hour: hours.length, minute: m.minute, scenes: scenes.length, p50: mean('p50'), p99: mean('p99'), max: Math.max(...mine.map((r) => r.max)), slow: mine.reduce((a, r) => a + r.slow, 0), stall: Math.max(...mine.map((r) => r.stall)), cpu: mean('cpu'), heap, buffers, rss, creatures, pieces, rows, ...(await ask('disk')) });
    log(`   HOUR ${JSON.stringify(hours.at(-1))}`);
  }
  fs.writeFileSync(`${opt.out}.json`, JSON.stringify({ hours, scenes, rounds, did, warned, bad, count, said: await ask('said'), page: (eyes ?? eye)?.errors }, null, 1));
}
log(`done: ${JSON.stringify(did)}`); log(`told: ${JSON.stringify(warned, null, 1)}`); log(`wrong: ${JSON.stringify(bad, null, 1)}`); log(`count: ${JSON.stringify(count)}`);
if (eyes) { log(`the pages: ${JSON.stringify(eyes.errors, null, 1)}`); await eyes.stop(); }
clearInterval(beat); done = true; for (const p of players) p.away = true;
log(`the server's log: ${JSON.stringify(await ask('stop'), null, 1)}`);
if (eye) { log(`shapes the page keeps that nothing uses: ${JSON.stringify({ lost: eye.left.lost, kept: eye.left.kept }, null, 1)}`); log(`the page's errors: ${JSON.stringify(eye.errors, null, 1)}`); await eye.stop(); }
process.exit(0);
