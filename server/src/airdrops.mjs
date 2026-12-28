// Phoenix chests and supply drops on the server (S55), the world events the game's main script runs since v0.7.156 and
// v0.7.352 (updatePhoenix, phoenixSpot, openPhoenixChest; updateSupply, supplySpot, supplyLoot, openSupply).
//
//   phoenix   every 30 minutes (game/phoenix.js dropTime) a phoenix crosses the sky of the Hunting Island side and Rookgaard
//             and drops a chest at a seeded spot. The first player to open it gets what's inside; it stays until the next.
//   supply    four crates on a map at once, each slot a new one every 20 minutes, in a seeded tier (white to red, each with a
//             level to open it). They come down under a parachute for 45 seconds, then stand until opened or replaced.
//
// The game works these out from the clock and a seed, so in the peer-to-peer game every player sees the same ones and a
// player who opens one tells the others (net.packOp). Here the server works out the same drops on its own copy of the map,
// remembers which have been opened (by anyone), and gives the loot (into the depot chest when the backpack is full,
// where the game drops it on the ground). Online the game should take the drops from the server:
//
//   server `airdrops {add: [[id, kind, tier, x, y, z, yaw, t], ...], gone: [id, ...], now}`   drops in your area, from just before
//          each one's moment (t, in ms of the real time) until it's opened or replaced
//   client `airdrop {}`   open the landed chest or crate you stand at; answered in `sys`, the loot in `invset`
//
// Which drops were opened is saved with the loot, so a restart brings back only what nobody had opened.

import { change, inventoryOf, giveOrChest } from './inventory.mjs';
import { CROSSING_Z } from './world/ways.mjs';

// main.js SUPPLY and SUPPLY_LOOT (v0.7.352); the colours are only for drawing and stay in the game
export const SUPPLY = {
  every: 20 * 60e3, slots: 4, jitter: 60e3, alt: 150, fall: 45, reach: 3,
  noAreas: ['course', 'underwater', 'arena'],
  tiers: [
    { key: 'white', name: 'White', level: 1, weight: 34, rolls: [2, 3], gear: 0.35, coins: [40, 120] },
    { key: 'green', name: 'Green', level: 8, weight: 26, rolls: [3, 4], gear: 0.5, coins: [100, 250] },
    { key: 'blue', name: 'Blue', level: 20, weight: 18, rolls: [3, 5], gear: 0.65, coins: [200, 450] },
    { key: 'purple', name: 'Purple', level: 35, weight: 11, rolls: [4, 5], gear: 0.8, coins: [350, 700] },
    { key: 'yellow', name: 'Yellow', level: 50, weight: 7, rolls: [4, 6], gear: 0.9, coins: [600, 1200] },
    { key: 'red', name: 'Red', level: 75, weight: 4, rolls: [5, 6], gear: 1.0, coins: [1000, 2000] },
  ],
};
export const SUPPLY_LOOT = {
  supplies: [
    [8704, 3, 6, 0], [7618, 2, 5, 0], [7620, 2, 5, 0], [2544, 20, 50, 0], [2543, 15, 40, 1],
    [5901, 15, 40, 0], [90011, 10, 30, 0], [90012, 10, 30, 0], [90010, 10, 25, 0],
    [2545, 10, 25, 1], [2546, 5, 15, 2], [7364, 10, 25, 2], [7588, 2, 4, 3], [7589, 2, 4, 3],
  ],
  gear: [
    [2461, 2467, 2649, 2643, 2482, 2512, 2380, 2385, 2382, 2389, 2456],
    [2458, 2464, 2484, 2460, 2478, 2530, 2412, 2394, 2388, 2455, 2397, 2509],
    [2457, 2465, 2463, 2647, 2513, 2525, 2645, 2383, 2429, 2423, 2392, 8855],
    [2476, 2477, 2475, 2491, 2487, 2488, 2519, 2515, 2430, 2434, 2407, 2396, 7438, 2195],
    [2492, 2470, 2498, 2516, 2520, 2400, 7389, 2421, 8851, 8854, 2646],
    [2472, 2466, 2471, 2494, 2495, 2493, 2522, 2523, 2390, 2431, 8852],
  ],
};
const PHOENIX_REACH = 1.8, EARLY = 30e3;   // m to open a phoenix chest (nearPhoenixChest); drops are sent this long before their moment
const EVERY = 1000;                         // ms between looks at the drops

const P = (ctx) => ctx.game['app/game/phoenix.js'];
const seeded = (ctx, n) => P(ctx).seeded(n);

// ---------- the supply schedule (main.js supplyTime, supplyCurrent, supplyRandom, supplyTier, supplyLoot)
export const supplyTime = (ctx, s, k) => k * SUPPLY.every + Math.floor(s * SUPPLY.every / SUPPLY.slots) + Math.floor(seeded(ctx, k * 7919 + s * 104723 + 17)() * SUPPLY.jitter);
export function supplyCurrent(ctx, s, now) {
  let k = Math.floor((now - Math.floor(s * SUPPLY.every / SUPPLY.slots)) / SUPPLY.every);
  if (supplyTime(ctx, s, k) > now) k--;
  return k;
}
export function supplyRandom(ctx, area, s, k, what) {
  let h = 2166136261; for (const c of area + ':' + what) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return seeded(ctx, (k * 2654435761) ^ (s * 40503) ^ (h >>> 0));
}
export function supplyTier(r) {
  let x = r() * SUPPLY.tiers.reduce((a, t) => a + t.weight, 0);
  for (let i = 0; i < SUPPLY.tiers.length; i++) { if ((x -= SUPPLY.tiers[i].weight) <= 0) return i; }
  return 0;
}
export function supplyLoot(ctx, ti, r) {
  const { itemById } = ctx.game['app/game/inventory.js'];
  const T = SUPPLY.tiers[ti], out = [], add = (id, n) => { if (!itemById(id) || n < 1) return; const e = out.find((o) => o.id === id); if (e) e.n += n; else out.push({ id, n }); };
  const between = (a, b) => a + Math.floor(r() * (b - a + 1));
  const coins = between(T.coins[0], T.coins[1]);
  add(2148, coins % 100 || (coins < 100 ? coins : 0)); add(2152, Math.floor(coins / 100));
  const pool = SUPPLY_LOOT.supplies.filter((e) => e[3] <= ti && itemById(e[0]));
  const rolls = between(T.rolls[0], T.rolls[1]);
  for (let i = 0; i < rolls && pool.length; i++) {
    const [id, a, b] = pool[Math.floor(r() * pool.length)];
    add(id, Math.round(between(a, b) * (1 + ti * 0.25)));
  }
  const gear = (t) => (SUPPLY_LOOT.gear[t] || []).filter((id) => itemById(id));
  const pieces = 1 + (ti >= 3 ? 1 : 0) + (ti >= 5 ? 1 : 0);
  for (let i = 0; i < pieces; i++) {
    if (r() > T.gear) continue;
    const up = ti + 1 < SUPPLY.tiers.length && r() < 0.12, list = gear(up ? ti + 1 : ti);
    if (list.length) add(list[Math.floor(r() * list.length)], 1);
  }
  return out;
}

// ---------- where they come down (main.js phoenixSpot, supplySpot, standAtSpot)
function mapBox(world) {
  const T = world.terrain; if (!T) return null;
  const n = T.n || T.nx, nz = T.n || T.nz, x0 = T.x0, z0 = T.z0;
  return { x0, z0, x1: x0 + T.cs * n, z1: z0 + T.cs * nz, sea: world.waterLevel != null ? world.waterLevel : 0 };
}
function standAt(ctx, world, area, x, z) {
  const s = ctx.game['app/game/zones.js'].findStandSpot(world, x, z, { area, maxR: 0.1, notSafe: true });
  return s.moved || s.fallback ? null : s.y;
}
const homeSide = (area, world, z) => area === 'island' && (!world.home || z < CROSSING_Z + 8);   // never the tutorial's home spot
function phoenixSpot(ctx, area, k) {
  const world = ctx.world.get(area).world, B = mapBox(world); if (!B) return null;
  const r = P(ctx).dropRandom(k, area);
  for (let i = 0; i < 400; i++) {
    const x = B.x0 + 8 + r() * (B.x1 - B.x0 - 16), z = B.z0 + 8 + r() * (B.z1 - B.z0 - 16);
    if (homeSide(area, world, z)) continue;
    if (world.terrainHeight(x, z) < B.sea + 0.6) continue;
    if (ctx.world.inSafeZone(area, x, z)) continue;
    const y = standAt(ctx, world, area, x, z); if (y == null) continue;
    return { x, y, z, yaw: r() * Math.PI * 2 };
  }
  return null;
}
function supplySpot(ctx, area, s, k) {
  const world = ctx.world.get(area).world, B = mapBox(world); if (!B) return null;
  const cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
  const r = supplyRandom(ctx, area, s, k, 'spot');
  const turn = r() * Math.PI * 2, slice = (Math.PI * 2) / SUPPLY.slots;
  const ok = (x, z) => !homeSide(area, world, z) && world.terrainHeight(x, z) >= B.sea + 0.6 && !ctx.world.inSafeZone(area, x, z);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 400; i++) {
      const x = B.x0 + 8 + r() * (B.x1 - B.x0 - 16), z = B.z0 + 8 + r() * (B.z1 - B.z0 - 16);
      if (pass === 0) { const a = ((Math.atan2(z - cz, x - cx) - turn) % (Math.PI * 2) + Math.PI * 4) % (Math.PI * 2); if (Math.floor(a / slice) !== s) continue; }
      if (!ok(x, z)) continue;
      const y = standAt(ctx, world, area, x, z); if (y == null) continue;
      return { x, y, z, yaw: r() * Math.PI * 2 };
    }
  }
  return null;
}

// ---------- the drops of an area now
const OPENED = 'airdrops-opened', KEEP = 400;   // server_kv: the ids of the last drops that were opened, so a restart doesn't bring them back
const BEATEN = 3000;   // ms after somebody opened a drop in which the next to try hears that they were beaten to it
const state = new WeakMap();   // ctx -> { spots: Map(id -> drop or null), opened: Set(id), last: the drop opened last }
const stateOf = (ctx) => { let S = state.get(ctx); if (!S) state.set(ctx, S = { spots: new Map(), opened: new Set(ctx.db.kv.get(OPENED, [])) }); return S; };
function remember(S, id, make) {
  if (!S.spots.has(id)) {
    S.spots.set(id, make());
    if (S.spots.size > 400) S.spots.delete(S.spots.keys().next().value);
  }
  return S.spots.get(id);
}
/** the drops in an area from `early` ms before their moment until they're opened or replaced: [{ id, kind, tier, x, y, z, yaw, t, k, s? }] */
export function dropsIn(ctx, area, now = Date.now(), early = EARLY) {
  const out = [], S = stateOf(ctx), a = ctx.world.areas.get(area);
  if (!a || !a.world.terrain) return out;
  const { PHOENIX, currentDrop, dropTime } = P(ctx);
  if (PHOENIX.areas.includes(area)) {
    const k0 = currentDrop(now);
    for (const k of [k0, k0 + 1]) {
      const t = dropTime(k), id = `phoenix:${area}:${k}`;
      if (t - early > now || S.opened.has(id)) continue;
      const d = remember(S, id, () => { const s = phoenixSpot(ctx, area, k); return s && { id, kind: 'phoenix', tier: 0, k, t, ...s }; });
      if (d) out.push(d);
    }
  }
  if (!SUPPLY.noAreas.includes(area)) {
    for (let s = 0; s < SUPPLY.slots; s++) {
      const k0 = supplyCurrent(ctx, s, now);
      for (const k of [k0, k0 + 1]) {
        const t = supplyTime(ctx, s, k), id = `${area}:${s}:${k}`;   // the game's supplyId
        if (t - early > now || S.opened.has(id)) continue;
        const d = remember(S, id, () => { const at = supplySpot(ctx, area, s, k); return at && { id, kind: 'supply', tier: supplyTier(supplyRandom(ctx, area, s, k, 'tier')), s, k, t, ...at }; });
        if (d) out.push(d);
      }
    }
  }
  return out;
}
const sent = new WeakMap();   // session -> Set of ids it has
function show(ctx, session, now = Date.now()) {
  if (!session.area || !session.character) return;
  const had = sent.get(session) || new Set(), list = dropsIn(ctx, session.area, now), ids = new Set(list.map((d) => d.id));
  const add = list.filter((d) => !had.has(d.id)).map((d) => [d.id, d.kind, d.tier, d.x, d.y, d.z, d.yaw, d.t]);
  const gone = [...had].filter((id) => !ids.has(id));
  sent.set(session, ids);
  if (add.length || gone.length) session.send({ t: 'airdrops', add, gone, now });
}

function airdrop(session, msg, ctx) {
  const say = (text, kind = 'info') => session.send({ t: 'sys', kind, text }), now = Date.now(), Q = session.pos;
  if (!Q || session.dead || !(session.character.hp > 0)) return;
  const fall = (d) => (d.kind === 'phoenix' ? P(ctx).PHOENIX.fall : SUPPLY.fall) * 1000;
  const reach = (d) => (d.kind === 'phoenix' ? PHOENIX_REACH : SUPPLY.reach) + 0.4;   // a little slack for the connection
  const d = dropsIn(ctx, session.area, now, 0).filter((d) => now >= d.t + fall(d))
    .map((d) => ({ d, far: Math.hypot(d.x - Q.x, d.z - Q.z) })).filter(({ d, far }) => far < reach(d) && Math.abs(d.y - Q.y) < 2)
    .sort((a, b) => a.far - b.far)[0]?.d;
  const S = stateOf(ctx);
  if (!d) {
    const L = S.last;   // two at the same crate: the slower one hears why it's gone
    const beaten = L && L.by !== session.character.id && now - L.at < BEATEN && L.area === session.area && Math.hypot(L.d.x - Q.x, L.d.z - Q.z) < reach(L.d) && Math.abs(L.d.y - Q.y) < 2;
    return say(beaten ? 'Someone else opened it first.' : 'There is nothing here to open.', 'warn');
  }
  const inv = inventoryOf(ctx, session), { itemById, countName } = ctx.game['app/game/inventory.js'];
  let loot, T = null;
  if (d.kind === 'phoenix') loot = P(ctx).phoenixLoot(d.k, session.area);
  else {
    T = SUPPLY.tiers[d.tier];
    if (session.character.level < T.level) return say(`This ${T.name.toLowerCase()} supply drop needs level ${T.level} to open. You're level ${session.character.level}.`, 'warn');
    loot = supplyLoot(ctx, d.tier, supplyRandom(ctx, session.area, d.s, d.k, 'loot'));
  }
  const got = [];
  let chested = 0;
  change(ctx, [session], () => {
    for (const e of loot) {
      const it = itemById(e.id); if (!it) continue;
      got.push(countName(e.n, it.name));
      if (!giveOrChest(ctx, inv, e.id, e.n)) chested++;
    }
    inv.changed();
  }, () => ctx.db.kv.set(OPENED, [...S.opened, d.id].slice(-KEEP)));
  S.opened.add(d.id);   // only once it's saved
  S.last = { d, area: session.area, by: session.character.id, at: now };
  if (S.opened.size > KEEP) S.opened.delete(S.opened.values().next().value);
  const full = chested ? ` Your backpack is full: ${chested === 1 ? 'one thing went' : chested + ' things went'} to your depot chest.` : '';
  say((T ? `${T.name} supply drop: ` : 'The phoenix chest bursts into flame as you open it: ') + got.join(', ') + '.' + full);
  for (const s of ctx.players.values()) if (s.area === session.area) show(ctx, s, now);   // gone for everyone
}
export const messages = { airdrop };

let lastLook = 0;
export function start(ctx) {
  ctx.on('player:enter', (session) => show(ctx, session));
  ctx.on('player:area', (session) => { sent.delete(session); show(ctx, session); });
}
export function tick(ctx) {
  const now = Date.now();
  if (now - lastLook < EVERY) return;
  lastLook = now;
  for (const s of ctx.players.values()) show(ctx, s, now);
}
