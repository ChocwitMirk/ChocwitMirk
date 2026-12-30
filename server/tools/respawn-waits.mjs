// L255: at which places does a party stand about waiting for creatures to come back, and what would a shorter wait change for somebody alone?
//
//   node tools/respawn-waits.mjs [part of a name] [--runs 5] [--minutes 40] [--shorter 1,0.67,0.5] [--players 3,1] [--dps 1] [--json file]
//
// The server's own creatures (src/creatures.mjs) on the real maps with a fast clock, as in hunt-times.mjs (L196), whose places and guesses it uses.
// There a quest ends when it is done. Here everybody stays at the place for a while, so that only the place counts. A party spreads out, each
// member to a creature of their own; who finds none helps the nearest friend, and only when nothing lives there any more do they step away.
// `--shorter` changes the time in this simulation only: nothing in the game does.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import * as creatures from '../src/creatures.mjs';
import { AROUND, DPS, DT, HUNTS, LOOT, REST, SPEED, inPlace } from './hunt-times.mjs';

const at = (area, x, z, r, floor = 'up') => ({ area, x, z, r, floor });
/** places no quest sends you to, but players of these levels go */
const MORE = [
  ['Elementals\' mountain', 50, ['Earth Elemental', 'Energy Elemental', 'Nightstalker', 'Wyrm'], at('newisland', 275, -8, 80, 12)],
  ['Hydras', 55, ['Hydra'], at('lootalulu', 155, -205, 70, -30)],
];
/** [name, level, kinds, place]: every place of the quests once, or twice if the quests there are ten levels and more apart, and all its wanted kinds together */
export const PLACES = [];
for (const [name, level, parts] of HUNTS) {
  const groups = new Map(); for (const [kinds, , g] of parts) groups.set(g, [...(groups.get(g) || []), ...kinds]);
  for (const [g, kinds] of groups) {
    const same = PLACES.find((p) => ['area', 'x', 'z', 'floor'].every((k) => p[3][k] === g[k]) && kinds.every((k) => p[2].includes(k)) && Math.abs(p[1] - level) < 10);
    if (same) { if (level < same[1]) same[1] = level; same[4].push(name); } else PLACES.push([`${name}${groups.size > 1 ? `: ${kinds[0]}` : ''}`, level, kinds, g, [name]]);
  }
}
for (const p of MORE) PLACES.push([...p, []]);

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), NEAR = 30;   // metres: PARTY_NEAR
let kept = null;
const setUp = async () => { if (!kept) { const game = loadGameModules().modules; kept = { game, world: await createWorld({ game, keys: ['island', 'lootalulu', 'newisland'], startArea: 'island' }) }; } return kept; };

/** `players` friends stay `minutes` at a place whose creatures come back after `shorter` times the usual wait.
 *  empty: share of the time nothing they want lives there. exp: experience an hour for each. kills: an hour, all together.
 *  close: how many creatures live within 15 m of a player who fights, the one it fights left out */
export async function stay([, level, kinds, g], players, { minutes = 40, shorter = 1, dps = 1 } = {}) {
  const { game, world } = await setUp(), share = game['app/net/party.js'].partyShare, M = game['app/data/monsters.js'].MONSTERS;
  const ctx = { game, world: { ...world, areas: new Map([[g.area, world.areas.get(g.area)]]), inSafeZone: () => null }, log: { info() {}, warn() {}, error() {} }, players: new Map(), tick: { now: 0, dt: DT, n: 0 }, emit() {}, on() {} };
  await creatures.start(ctx);
  const C = ctx.creatures.get(g.area), slots = C.slots.filter((s) => kinds.includes(s.kind) && inPlace(s, g));
  if (!slots.length) throw new Error('nobody lives there: ' + kinds[0]);
  const usual = [...new Set(slots.map((s) => s.respawn))].sort((a, b) => a - b);
  for (const s of slots) s.respawn *= shorter;
  const clear = slots[0].deck ? 12 : 20, first = slots[0], P = [], hit = DPS(level) * dps * DT;
  for (let i = 0; i < players; i++) { const p = { id: i + 1, area: g.area, pos: { x: first.x + 25 + i, y: first.y, z: first.z, yaw: 0 }, character: { id: i + 1 }, safeUntil: Infinity, send() {}, rest: 0, busy: 0, exp: 0 }; P.push(p); ctx.players.set(p.id, p); }
  const go = (p, to) => { const d = flat(p.pos, to) * AROUND, step = SPEED * DT; if (d <= step) { p.pos.x = to.x; p.pos.z = to.z; return; } const f = step / d; p.pos.x += (to.x - p.pos.x) * f; p.pos.z += (to.z - p.pos.z) * f; };
  const aside = (p) => {   // the nearest spot far enough from every emptied place, as in hunt-times.mjs
    const near = slots.filter((s) => flat(s, p.pos) < 70); let best = null, bd = Infinity;
    for (let a = 0; a < 24; a++) for (let d = 0; d <= 100; d += 4) { const q = { x: p.pos.x + Math.cos(a * Math.PI / 12) * d, z: p.pos.z + Math.sin(a * Math.PI / 12) * d }; if (d < bd && near.every((s) => flat(s, q) > clear + 1)) { best = q; bd = d; break; } }
    return best || p.pos;
  };
  const warm = 300, end = warm + minutes * 60;   // the first five minutes, with the place full, don't count
  let empty = 0, kills = 0, close = 0, fights = 0;
  for (let t = 0; t < end; t += DT) {
    ctx.tick.now += DT * 1000; ctx.tick.n++; creatures.tick(ctx);
    const on = t >= warm, alive = [...C.all].filter((r) => r.slot && !r.dead && slots.includes(r.slot));
    if (on && !alive.length) empty += DT;
    for (const p of P) {
      if (p.on && p.on.dead) p.on = null;
      if (p.busy > 0) { p.busy -= DT; continue; }
      if (p.on) {
        const r = p.on; r.hp -= hit; p.rest += DT * REST(level);
        if (on) { fights++; close += alive.filter((q) => q !== r && !q.dead && flat(q, p.pos) < 15 && Math.abs(q.y - p.pos.y) < 5).length; }
        if (r.hp <= 0) {
          r.hp = 0; r.dead = true; p.on = null; p.busy = LOOT;
          if (on) { kills++; const who = P.filter((q) => flat(q.pos, p.pos) <= NEAR), each = share(M[r.kind].experience, who.length); for (const q of who) q.exp += each; }
        }
        continue;
      }
      const left = alive.filter((r) => !r.dead).sort((a, b) => flat(a, p.pos) - flat(b, p.pos)), pick = left.find((r) => !P.some((q) => q !== p && (q.on === r || q.to === r))) || left[0];
      p.to = pick || null;
      if (!pick) { p.way = false; p.rest = Math.max(0, p.rest - DT); go(p, (p.aside ||= aside(p))); continue; }
      p.aside = null;
      if (p.rest > 40 && !p.way) { p.busy = p.rest; p.rest = 0; continue; }
      p.way = true;
      if (flat(p.pos, pick) < 2.5) { p.pos.y = pick.y; p.way = false; p.on = pick; } else go(p, pick);
    }
  }
  const secs = minutes * 60;
  return { empty: empty / secs, exp: P.reduce((a, p) => a + p.exp, 0) / players * 3600 / secs, kills: kills * 3600 / secs, close: fights ? close / fights : 0, atOnce: slots.reduce((a, s) => a + s.count, 0), usual };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; }, only = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2].toLowerCase() : '';
  const runs = +arg('--runs', 3), minutes = +arg('--minutes', 40), who = arg('--players', '3,1').split(',').map(Number), dps = +arg('--dps', 1), steps = arg('--shorter', '1,0.67,0.5').split(',').map(Number), out = [];
  const mean = (L, k) => L.reduce((a, q) => a + q[k], 0) / L.length;
  for (const place of PLACES.filter((p) => p[0].toLowerCase().includes(only))) {
    const row = { name: place[0], level: place[1], kinds: place[2], quests: place[4], cases: [] };
    for (const players of who) for (const shorter of steps) {
      const L = []; for (let i = 0; i < runs; i++) L.push(await stay(place, players, { minutes, shorter, dps }));
      row.atOnce = L[0].atOnce; row.usual = L[0].usual;
      row.cases.push({ players, shorter, empty: mean(L, 'empty'), low: Math.min(...L.map((q) => q.empty)), high: Math.max(...L.map((q) => q.empty)), exp: mean(L, 'exp'), kills: mean(L, 'kills'), close: mean(L, 'close') });
    }
    out.push(row);
    console.log(`${row.name} (level ${row.level}), ${row.atOnce} at once, back after ${row.usual.join('/')} s`);
    for (const c of row.cases) console.log(`   ${c.players} x${c.shorter}`.padEnd(12), `empty ${Math.round(c.empty * 100)}% (${Math.round(c.low * 100)} to ${Math.round(c.high * 100)})`.padEnd(24), `exp/h ${Math.round(c.exp)}`.padEnd(16), `kills/h ${Math.round(c.kills)}`.padEnd(14), `close ${c.close.toFixed(1)}`);
  }
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(out, null, 1));
  process.exit(0);
}
