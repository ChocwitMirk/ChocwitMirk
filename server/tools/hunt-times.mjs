// L196: how long does every hunt take online, and how much of it is waiting for creatures to come back?
//
//   node tools/hunt-times.mjs [part of a name] [--runs 5] [--faster 2] [--json file]
//
// The server's own creatures (src/creatures.mjs) on the real maps, with made-up players and a clock that runs fast. A player walks to the nearest
// creature that counts and that nobody else is at, kills it, rests now and then, and when none is left steps away until new ones come, as
// the game tells them to (L194). `together`: a party, every kill counts for all. `apart`: strangers, each needs their own.
// What is a guess: how fast somebody kills (DPS), how long they rest (REST) and how much longer a way is than the straight line (AROUND).
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import * as creatures from '../src/creatures.mjs';

const fi = process.argv.indexOf('--faster'), FASTER = fi < 0 ? 1 : +process.argv[fi + 1];   // --faster 2: everybody kills twice as fast
export const DPS = (level) => FASTER * Math.max(12, 3.1 * (level - 4)), REST = (level) => (level < 20 ? 1.5 : 0.7), AROUND = 1.3, SPEED = 5, LOOT = 1.5, DT = 0.25, CAP = 3 * 3600;
const at = (area, x, z, r, floor = 'up') => ({ area, x, z, r, floor });   // floor: 'up' in the open, or the height of the cave's floor
const RATS = at('newisland', -225, -144, 40, -5), HILLS = at('newisland', 0, -45, 220, -37), DESERT = at('lootalulu', 280, 160, 170), KYRA = at('newisland', 130, -150, 130), CAMP = at('lootalulu', -379, 254, 60),
  TOMB = at('newisland', -506, -151, 80, -7), TURTLES = at('newisland', 455, -140, 130), SHIP = at('newisland', 349, 125, 30), GRAVES = at('lootalulu', 432, 308, 30), BEACH = at('newisland', 433, 92, 60), HUNT = at('island', 80, 80, 420);
/** [name, level, [[creatures that count, how many, where the words send you], ...]] */
export const HUNTS = [
  ['Grizzly 1', 10, [[['Rat', 'Cave Rat'], 10, RATS], [['Poison Spider'], 5, at('lootalulu', 10, -190, 80)]]],
  ['Grizzly 2', 12, [[['Wolf'], 10, at('newisland', 129, -106, 30)], [['Goblin'], 5, KYRA]]],
  ['Grizzly 3', 15, [[['Goblin'], 20, KYRA], [['Orc'], 10, CAMP]]],
  ['Grizzly 4', 18, [[['Troll'], 20, at('newisland', -100, -120, 90)], [['Orc'], 10, CAMP]]],
  ['Grizzly 5', 22, [[['Minotaur', 'Minotaur Guard', 'Minotaur Archer', 'Minotaur Mage'], 20, DESERT], [['Cyclops'], 5, at('lootalulu', -305, 185, 40)]]],
  ['Grizzly: tarantulas', 25, [[['Tarantula'], 20, HILLS], [['Carrion Worm'], 10, HILLS]]],
  ['Grizzly: cyclopes', 35, [[['Cyclops'], 20, at('lootalulu', 29, 108, 60, -40)]]],
  ['Grizzly: wyrms', 55, [[['Wyrm'], 10, at('newisland', 251, -179, 50)]]],
  ['Grizzly: dragons', 60, [[['Dragon'], 5, at('newisland', -415, 180, 110)], [['Dragon Lord'], 3, at('newisland', -410, 186, 40, 0)]]],
  ['Grizzly: demon', 60, [[['Demon'], 1, at('lootalulu', 216, -278, 30)]]],
  ['The Rotworm Cave', 16, [[['Rotworm'], 30, at('newisland', -534, 117, 70, -6)]]],
  ['The Desert Road', 18, [[['Scorpion'], 15, DESERT], [['Hyaena'], 15, DESERT]]],
  ['Turtle Trouble', 20, [[['Tortoise', 'Thornback Tortoise'], 20, TURTLES], [['Toad'], 10, TURTLES]]],
  ['The Captain\'s Old Helmet', 30, [[['Pirate Marauder'], 15, BEACH], [['Pirate Cutthroat'], 10, BEACH]]],
  ['The Scarabs\' Tomb', 40, [[['Scarab'], 50, TOMB], [['Ancient Scarab'], 3, TOMB]]],
  ['The Pirate Ship', 45, [[['Pirate Corsair'], 10, SHIP], [['Pirate Buccaneer'], 5, SHIP]]],
  ['The Kings\' Second Night', 50, [[['Scarab'], 100, TOMB]]],
  ['The Graveyard', 50, [[['Skeleton'], 20, GRAVES], [['Zombie'], 10, GRAVES]]],
  ['Outfit, first island: orcs', 9, [[['Orc'], 10, HUNT]]],
  ['Outfit, first island: minotaurs', 9, [[['Minotaur'], 12, HUNT]]],
  ['Outfit, first island: trolls', 9, [[['Troll'], 15, HUNT]]],
  ['Outfit, first island: skeletons', 9, [[['Skeleton'], 8, HUNT]]],
  ['Outfit, first island: wolves', 9, [[['Wolf'], 15, HUNT]]],
  ['Outfit, first island: snakes', 9, [[['Snake'], 10, HUNT]]],
  ['Outfit, first island: poison spiders', 9, [[['Poison Spider'], 15, HUNT]]],
  ['Outfit, first island: rotworms', 9, [[['Rotworm'], 8, HUNT]]],
  ['Outfit, Mainland: orcs', 14, [[['Orc'], 10, CAMP]]],
  ['Outfit, Mainland: minotaurs', 14, [[['Minotaur'], 12, DESERT]]],
  ['Outfit, Mainland: trolls', 14, [[['Troll'], 15, at('lootalulu', -215, 150, 100)]]],
  ['Outfit, Mainland: skeletons', 14, [[['Skeleton'], 8, GRAVES]]],
  ['Outfit, Mainland: wolves', 14, [[['Wolf'], 15, at('newisland', 129, -106, 30)]]],
  ['Outfit, Mainland: snakes', 14, [[['Snake'], 10, at('lootalulu', -80, -150, 80)]]],
  ['Outfit, Mainland: poison spiders', 14, [[['Poison Spider'], 15, at('lootalulu', 10, -190, 80)]]],
  ['Outfit, Mainland: rotworms', 14, [[['Rotworm'], 8, at('newisland', -534, 117, 70, -6)]]],
];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const inPlace = (s, g) => flat(s, g) <= g.r && (g.floor === 'up' ? !s.inCave : !!s.inCave && Math.abs(s.y - g.floor) < 8);

let kept = null;
async function setUp() {
  if (kept) return kept;
  const game = loadGameModules().modules, keys = ['island', 'lootalulu', 'newisland'], world = await createWorld({ game, keys, startArea: 'island' });
  return (kept = { game, world });
}
/** one hunt from beginning to end. Returns { secs, wait, walk } for the middle one of the players, how long its places stood empty in all (empty)
 *  and how many live there at once */
export async function hunt([, level, parts], players, together) {
  const { game, world } = await setUp(), sum = { empty: 0, secs: 0, wait: 0, walk: 0, parts: [] };
  // several kinds in the same place are hunted at the same time
  const groups = []; for (const [names, n, g] of parts) { const q = groups.find((o) => o.g === g); if (q) q.want.push([names, n]); else groups.push({ g, want: [[names, n]] }); }
  for (const { g, want } of groups) {
    const ctx = { game, world: { ...world, areas: new Map([[g.area, world.areas.get(g.area)]]), inSafeZone: () => null }, log: { info() {}, warn() {}, error() {} }, players: new Map(), tick: { now: 0, dt: DT, n: 0 }, emit() {}, on() {} };
    await creatures.start(ctx);
    const C = ctx.creatures.get(g.area), slots = C.slots.filter((s) => want.some(([names]) => names.includes(s.kind)) && inPlace(s, g)), W = world.get(g.area).world;
    if (!slots.length) throw new Error('nobody lives there: ' + want.map(([names]) => names[0]));
    const clear = slots[0].deck ? 12 : 20, first = slots[0], P = [];
    for (let i = 0; i < players; i++) {
      const p = { id: i + 1, area: g.area, pos: { x: first.x + 25 + i, y: first.y, z: first.z, yaw: 0 }, character: { id: i + 1 }, safeUntil: Infinity, send() {}, sum: { wait: 0, walk: 0 }, got: want.map(() => 0), rest: 0, busy: 0 };
      P.push(p); ctx.players.set(p.id, p);
    }
    const done = (p) => want.every(([, n], k) => p.got[k] >= n), needs = (p, r) => want.some(([names, n], k) => names.includes(r.kind) && p.got[k] < n);
    const go = (p, to) => { const d = flat(p.pos, to) * AROUND, step = SPEED * DT; if (d <= step) { p.pos.x = to.x; p.pos.z = to.z; return true; } const f = step / d; p.pos.x += (to.x - p.pos.x) * f; p.pos.z += (to.z - p.pos.z) * f; return false; };
    /** the nearest spot that leaves the emptied places alone. Under the ground the player is taken out of the cave for that */
    const aside = (p) => {
      const near = slots.filter((s) => flat(s, p.pos) < 70); let best = null, bd = Infinity;
      for (let a = 0; a < 24; a++) for (let d = 0; d <= 100; d += 4) { const q = { x: p.pos.x + Math.cos(a * Math.PI / 12) * d, z: p.pos.z + Math.sin(a * Math.PI / 12) * d }; if (d < bd && near.every((s) => flat(s, q) > clear + 1)) { best = q; bd = d; break; } }
      return best || p.pos;
    };
    let t = 0, empty = 0;
    for (; t < CAP && !P.every(done); t += DT) {
      ctx.tick.now += DT * 1000; ctx.tick.n++;
      creatures.tick(ctx);
      const alive = [...C.all].filter((r) => r.slot && !r.dead && slots.includes(r.slot));
      if (!alive.length) empty += DT;
      for (const p of P) {
        if (p.end) continue;
        if (p.busy > 0) { p.busy -= DT; if (p.busy > 0) continue; if (p.on) {
          const r = p.on; p.on = null; r.hp = 0; r.dead = true;
          for (const q of together ? P : [p]) { const k = want.findIndex(([names]) => names.includes(r.kind)); if (q === p || flat(q.pos, p.pos) <= 30) q.got[k]++; }
          p.rest += p.fight * REST(level); p.busy = LOOT;
        } continue; }
        if (done(p)) { p.end = t; ctx.players.delete(p.id); continue; }
        const pick = alive.filter((r) => !r.dead && needs(p, r) && !P.some((q) => q !== p && (q.on === r || q.to === r))).sort((a, b) => flat(a, p.pos) - flat(b, p.pos))[0];
        p.to = pick || null;
        if (pick) {
          p.aside = null;
          if (p.rest > 40 && !p.onWay) { p.busy = p.rest; p.rest = 0; continue; }   // rests before it goes on
          p.onWay = true;
          if (flat(p.pos, pick) < 2.5 || go(p, pick)) { p.pos.y = pick.y; p.onWay = false; p.on = pick; p.fight = (pick.maxHp || pick.hp) / DPS(level); p.busy = p.fight; } else p.sum.walk += DT;
          continue;
        }
        p.onWay = false; p.rest = Math.max(0, p.rest - DT); p.sum.wait += DT;   // it gets well while it waits
        go(p, (p.aside ||= aside(p)));
      }
    }
    for (const p of P) p.end ??= t;
    const ends = P.map((p) => p.end).sort((a, b) => a - b), mid = P.slice().sort((a, b) => a.end - b.end)[P.length >> 1];
    sum.empty += empty; sum.secs += ends[P.length >> 1]; sum.wait += mid.sum.wait; sum.walk += mid.sum.walk;
    sum.parts.push({ who: want.map(([names]) => names[0]).join(' and '), want: want.map(([, n]) => n), atOnce: want.map(([names]) => slots.filter((s) => names.includes(s.kind)).reduce((a, s) => a + s.count, 0)), respawn: [...new Set(slots.map((s) => s.respawn))], secs: ends[P.length >> 1], wait: mid.sum.wait });
  }
  return sum;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; }, only = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2].toLowerCase() : '';
  const runs = +arg('--runs', 3), out = [], min = (s) => (s / 60).toFixed(1).padStart(6), middle = (L, k) => L.map((q) => q[k]).sort((a, b) => a - b)[L.length >> 1];
  console.log('minutes, and how many of them are waiting'.padEnd(42) + '1 alone'.padStart(15) + '2 together'.padStart(15) + '4 together'.padStart(15) + '2 apart'.padStart(15) + '4 apart'.padStart(15));
  for (const h of HUNTS) {
    if (!h[0].toLowerCase().includes(only)) continue;
    const row = { name: h[0], level: h[1], cases: {} };
    for (const [n, together, key] of [[1, true, 'alone'], [2, true, 'two'], [4, true, 'four'], [2, false, 'twoApart'], [4, false, 'fourApart']]) {
      const L = []; for (let i = 0; i < runs; i++) L.push(await hunt(h, n, together));
      row.cases[key] = { secs: middle(L, 'secs'), wait: middle(L, 'wait'), empty: middle(L, 'empty') }; row.parts ??= L[0].parts;
    }
    out.push(row);
    console.log(h[0].padEnd(42) + Object.values(row.cases).map((c) => `${min(c.secs)} (${min(c.wait).trim()})`.padStart(15)).join('') + '   ' + row.parts.map((q) => `${q.who} ${q.want.join('+')}, at once ${q.atOnce.join('+')}, back after ${q.respawn.join('/')} s`).join('; '));
  }
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(out, null, 1));
  process.exit(0);
}
