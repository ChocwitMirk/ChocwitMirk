// The quest chests (S53), as the game's main script has them since v0.7.106 and v0.7.141 (placeQuestChests,
// openQuestChest there; they draw, so the spots and the rule are copied and test/chests.test.mjs checks them):
//   soul shard     at the foot of the Hunting Island's mountain: one empty soul shard per character (capture.js
//                  openShardChest, state in L.quests.shardChest)
//   cave supplies  a few steps into the tunnel from the Hunting Island to the desert island: a rope and a torch, once per
//                  character (L.caveSupplies)
// The map can move them (meta.questChests: [x, z, y, id, quest, yaw]).
//   treasure       the deep levels under Lootalulu (KAZ_CHESTS, v0.7.369): a few chests a level at a time, in spots from
//                  its list; opened, that slot refills after a while (per character, L.kazChests). The game picks which
//                  spots show; the server takes any spot of a level that has a full slot, and rolls the game's loot.
// `chest {}` opens the one you stand at.

import { change, inventoryOf, giveOrChest } from './inventory.mjs';

export const HUNT_CHEST = { x: -186, z: -112 };
const QUEST_CHEST = 1746;
export const CAVE_SUPPLY_CHEST = [110, 60.8, -13.52, QUEST_CHEST, 'cave-supplies'];
export const CAVE_SUPPLIES = [[2120, 1, 'a rope'], [2050, 1, 'a torch']];
const REACH = 1.9 + 0.7, DY = 1.6 + 0.4;   // the game's reach, and slack for where you were when you pressed
const FULL = 'Your backpack is full. Make room before you open the chest.';

const memo = new WeakMap();   // ctx -> [{ x, y, z, quest }] on the Home Island map
export function questChests(ctx) {
  let list = memo.get(ctx);
  if (list) return list;
  list = [];
  if (ctx.world.areas.has('island')) {
    const a = ctx.world.get('island'), M = a.meta || {};
    const marks = (Array.isArray(M.questChests) && M.questChests.length ? M.questChests : [[HUNT_CHEST.x, HUNT_CHEST.z, null, QUEST_CHEST, 'soul-shard']]).slice();
    if (!marks.some((c) => c[4] === 'cave-supplies')) marks.push(CAVE_SUPPLY_CHEST);
    for (const [x0, z0, y0, , quest] of marks) {
      if (quest !== 'soul-shard' && quest !== 'cave-supplies') continue;
      const sp = y0 == null ? ctx.world.standSpot('island', x0, z0, { maxR: 10 }) : { x: x0, z: z0 };
      const y = y0 == null ? a.world.surfaceAt(sp.x, sp.z, 60).h : y0;
      list.push({ x: sp.x, y, z: sp.z, quest });
    }
  }
  memo.set(ctx, list);
  return list;
}

// [key, level, tier, how many, minutes to refill, spots [x, z, floor]] and the loot tiers: main.js KAZ_CHESTS, KAZ_TIERS
export const KAZ_CHESTS = [
  ['glow', 'the glowing cave', 1, 2, 12, [[8, 98, -16], [40, 124, -16], [30, 74, -16], [-4, 128, -16], [60, 96, -16], [18, 142, -16], [66, 132, -16], [46, 84, -16], [-12, 106, -16]]],
  ['cyclops', 'the Cyclops Hollows', 2, 2, 15, [[24, 86, -40], [52, 112, -40], [12, 130, -40], [36, 103, -40], [42, 116, -40], [8, 120, -40], [28, 98, -40]]],
  ['minotaur', 'the Minotaur Labyrinth', 3, 2, 20, [[9, 85, -56], [49, 85, -56], [9, 125, -56], [49, 125, -56], [29, 85, -56], [49, 105, -56], [29, 125, -56], [19, 95, -56], [39, 115, -56]]],
];
export const KAZ_TIERS = {
  1: { gold: [25, 90], from: ['Cave Rat', 'Dwarf', 'Dwarf Soldier'], items: [1, 2] },
  2: { gold: [90, 260], from: ['Cyclops', 'Dwarf Guard', 'Dwarf Geomancer'], items: [2, 3] },
  3: { gold: [220, 520], from: ['Minotaur', 'Minotaur Guard', 'Minotaur Archer', 'Minotaur Mage'], items: [2, 4], plat: 0.35 },
};
const kazMemo = new WeakMap();   // ctx -> [{ key, x, y, z }]: every spot, where the game would stand its chest
function kazSpots(ctx) {
  let list = kazMemo.get(ctx);
  if (list) return list;
  list = [];
  if (ctx.world.areas.has('lootalulu')) {
    for (const [key, , , , , spots] of KAZ_CHESTS) {
      for (const at of spots) {
        const sp = ctx.world.standSpot('lootalulu', at[0], at[1], { y: at[2] + 0.5, keepY: true, inCave: true, allowRoof: true, maxR: 5 });
        if (Math.abs(sp.y - at[2]) <= 3) list.push({ key, x: sp.x, y: sp.y, z: sp.z });
      }
    }
  }
  kazMemo.set(ctx, list);
  return list;
}
/** main.js kazLoot */
export function kazLoot(ctx, tier, luck = 0, random = Math.random) {
  const T = KAZ_TIERS[tier], out = [], { MONSTERS } = ctx.game['app/data/monsters.js'], { itemById } = ctx.game['app/game/inventory.js'], { RUNES } = ctx.game['app/data/runes.js'];
  const gold = T.gold[0] + Math.floor(random() * (T.gold[1] - T.gold[0] + 1)), pool = [];
  for (const name of T.from) for (const l of (MONSTERS[name] && MONSTERS[name].loot) || []) if (l.id !== 2148 && itemById(l.id)) pool.push(l);
  const want = T.items[0] + Math.floor(random() * (T.items[1] - T.items[0] + 1));
  for (let tries = 0; out.length < want && tries < 60 && pool.length; tries++) {
    const l = pool[Math.floor(random() * pool.length)];
    if (random() * 100000 >= Math.min(100000, (l.chance || 0) * 4 * (1 + luck)) || out.some((o) => o.id === l.id)) continue;
    const it = itemById(l.id), rn = it.kind === 'rune' ? RUNES.find((r) => r.item === l.id) : null;
    out.push({ id: l.id, n: rn ? Math.max(1, rn.charges) : 1 + Math.floor(random() * (l.countmax || 1)) });
  }
  if (T.plat && random() < T.plat) out.push({ id: 2152, n: 1 + Math.floor(random() * 3) });   // platinum coins
  return { gold, items: out };
}
function openKaz(ctx, session, spot, say) {
  const inv = inventoryOf(ctx, session), def = KAZ_CHESTS.find((k) => k[0] === spot.key), [key, , tier, n, minutes] = def, now = Date.now();
  const S = (inv.L.kazChests ||= {}), due = (S[key] = (S[key] || []).slice(0, n));
  while (due.length < n) due.push(0);
  const slot = due.findIndex((t) => t <= now);
  if (slot < 0) return say('The chest is empty. Another turns up somewhere on this level after a while.');
  const L = kazLoot(ctx, tier, inv.perks.lootLuck || 0), { itemById } = ctx.game['app/game/inventory.js'];
  if (!inv.roomFor(L.items.map((o) => [o.id, o.n]))) return say(FULL, 'warn');
  change(ctx, [session], () => { inv.addGold(L.gold); for (const o of L.items) giveOrChest(ctx, inv, o.id, o.n); due[slot] = now + minutes * 60000; inv.changed(); });
  const got = L.items.map((o) => { const nm = itemById(o.id).name; return o.n > 1 ? o.n + ' ' + nm : (/^[aeiou]/i.test(nm) ? 'an ' : 'a ') + nm; });
  return say(`The chest holds ${L.gold} gold${got.length ? ', ' + got.join(', ') : ''}!`);
}

function chest(session, msg, ctx) {
  if (!session.character || session.dead) return;
  const say = (text, kind = 'info') => session.send({ t: 'sys', kind, text }), P = session.pos;
  const here = (q) => Math.hypot(q.x - P.x, q.z - P.z) < REACH && Math.abs(q.y - P.y) < DY;
  if (session.area === 'lootalulu') { const k = kazSpots(ctx).find(here); if (k) return openKaz(ctx, session, k, say); }
  const c = session.area === 'island' && questChests(ctx).find(here);
  if (!c) return say('There is no chest here.', 'warn');
  const inv = inventoryOf(ctx, session), L = inv.L;
  if (c.quest === 'cave-supplies') {
    if (L.caveSupplies) return say('The chest is empty. You already took the rope and the torch.');
    if (!inv.roomFor(CAVE_SUPPLIES.map(([id, n]) => [id, n]))) return say(FULL, 'warn');
    change(ctx, [session], () => { for (const [id, n] of CAVE_SUPPLIES) giveOrChest(ctx, inv, id, n); L.caveSupplies = true; inv.changed(); });
    return say(`You found ${CAVE_SUPPLIES.map(([, , name]) => name).join(' and ')}! The rope pulls you up onto ledges; the torch lights the dark.`);
  }
  const { openShardChest, SOUL_SHARD } = ctx.game['app/data/capture.js'];
  if (!(L.quests && L.quests.shardChest) && !inv.roomFor([[SOUL_SHARD, 1]])) return say(FULL, 'warn');
  let r = null;
  change(ctx, [session], () => { r = openShardChest(L); if (r.give) giveOrChest(ctx, inv, r.give, 1); inv.changed(); });
  return say(r.text);
}

export const messages = { chest };
