// Tools (S48): Farmer John's upgrades, Cipfried's enchanting (Magical Enchantment), and what the pickaxe and the pan find.
// S61: the milk pail (cows) and the shovel on Lootalulu's graves.
// The prices, odds and names are the game's (app/game/farm-tools.js). The talking is toolTalk() in the game's main script, which
// can't run here, so it's copied; test/tools.test.mjs notices when the game changes it.

import { change, inventoryOf, Refuse, giveOrChest } from './inventory.mjs';

const EVERY = { mine: 700, pan: 1400 };   // ms between goes: a swing of the pickaxe, and the pan's own wait in the game
const ready = new WeakMap();              // session -> when the next go is allowed

const saidNothing = new WeakMap();        // session -> what they have been told lately (nothingNews in farm-tools.js)
/** M24: nothing found. The page always gets its answer (it shows the sand fly up), the player reads it only the first time and after ten minutes */
function foundNothing(ctx, session, what, text, kind = 'note') {
  if (!saidNothing.has(session)) saidNothing.set(session, {});
  const news = ctx.game['app/game/farm-tools.js'].nothingNews(saidNothing.get(session), what, Date.now());
  session.send({ t: 'sys', kind: news ? kind : 'quiet', text });
}

const bagCount = (inv, id) => (inv.bagIndex(id) >= 0 ? inv.count(id) : 0);
/** who sells what a player is told they need (test/refusals.test.mjs checks it against the shops) */
export const SELLERS = { hoe: 'Farmer John', 'watering can': 'Farmer John', pickaxe: 'Farmer John', scythe: 'Farmer John', pan: 'Farmer John', 'milk pail': 'Farmer John', shovel: 'Fickle', bucket: 'Fickle', net: 'Captain Seahorse', 'soul shard': 'Xodet' };
export const soldBy = (name) => (SELLERS[name] ? ` ${SELLERS[name]} sells them.` : '');
const take = (inv, id, n) => { for (let i = 0; i < n; i++) { const at = inv.bagIndex(id); if (at < 0) throw new Refuse('That is not in your backpack any more.'); inv.takeOne(at); } };
const give = (inv, id, n) => { if (!inv.give(id, n)) throw new Refuse('Make room in your backpack first.'); };
const list = (names) => names.join(', ');

/** the answer to a topic about tools, or null. Runs inside change() (npcs.mjs). */
export function toolTalk(ctx, session, topic) {
  const FT = ctx.game['app/game/farm-tools.js'], inv = inventoryOf(ctx, session), { L } = inv, { DUST, ORB, DUST_PER_ORB, DUST_FROM_SALVAGE } = FT;
  if (topic === 'dust-x') return { text: `I swap ${DUST_PER_ORB} magical dust for an Orb of Enchantment. You have ${bagCount(inv, DUST)}. Swap?`, ask: true };
  if (topic === 'dust-x-yes') {
    if (bagCount(inv, DUST) < DUST_PER_ORB) return { text: `You need ${DUST_PER_ORB} magical dust, and you have ${bagCount(inv, DUST)}.` };
    take(inv, DUST, DUST_PER_ORB); give(inv, ORB, 1);
    return { text: 'The dust glows and gathers into an Orb of Enchantment.' };
  }
  const m = /^tool-(up|bless|salvage)(-yes)?(?::(\w+))?$/.exec(topic || '');
  if (!m) return null;
  const [, what, yes, kind] = m;
  if (what === 'bless' && !['rookgaard', 'lootalulu'].includes(session.area)) return { text: 'Enchanting is only done on the Mainland.' };
  const owns = (k) => { const id = FT.FARM_TOOLS[k].item; return L.bag.includes(id) || inv.data.chest.includes(id) || Object.values(L.equip).includes(id); };
  const name = (k) => FT.toolName(L, k), enchants = (k) => FT.toolState(L, k).b;
  if (!kind) {
    const owned = Object.keys(FT.FARM_TOOLS).filter(owns);
    if (!owned.length) return { text: what === 'up' ? "You don't have any farm tools yet. Have a look at my shop first!" : 'Bring me a farm tool first.' };
    if (what === 'bless') {
      const can = owned.filter((k) => FT.blessable(k) && !enchants(k).length), orbs = bagCount(inv, ORB);
      if (!can.length) return { text: 'All your tools are enchanted already, and an enchantment can never be redone. Salvage one if you want to start again.' };
      return { text: `With an Orb of Enchantment I can give a tool one or two magical attributes, each from Common to Legendary. It can't be changed after, only salvaged: you keep the tool and get ${DUST_FROM_SALVAGE} magical dust. You have ${orbs} orb${orbs === 1 ? '' : 's'}. Which tool? ${list(can.map(name))}.`, ask: true };
    }
    if (what === 'salvage') {
      const can = owned.filter((k) => enchants(k).length);
      if (!can.length) return { text: 'None of your tools carries an enchantment to salvage.' };
      return { text: `I can draw the enchantment out of a tool: you keep the tool and get ${DUST_FROM_SALVAGE} magical dust. Which one? ${list(can.map(name))}.`, ask: true };
    }
    const lines = owned.map((k) => { const q = FT.upgradeQuote(L, k); return q.no ? `${name(k)} (as good as it gets)` : `${name(k)} → ${q.to}: ${q.cost.gold.toLocaleString('en-US')} gold and ${q.cost.n} ${q.cost.what}`; });
    return { text: 'I can make your tools better, same as any good smith: ' + lines.join('; ') + '. Which one?', ask: true };
  }
  if (!Object.hasOwn(FT.FARM_TOOLS, kind)) return null;
  const def = FT.FARM_TOOLS[kind];
  if (!owns(kind)) return { text: `You don't have ${/^[aeiou]/.test(def.name) ? 'an' : 'a'} ${def.name}.` };
  const s = FT.toolState(L, kind), had = name(kind);
  if (what === 'bless') {
    if (!FT.blessable(kind)) return { text: 'No enchantment takes hold on that tool.' };
    if (s.b.length) return { text: `Your ${had} is enchanted already, and an enchantment can never be redone. Salvage it first if you want a new one.` };
    if (!yes) return { text: `Enchant your ${had} with an Orb of Enchantment? The orb is used up, and what it gives can't be changed, only salvaged for magical dust.`, ask: true };
    if (!bagCount(inv, ORB)) return { text: `You need an Orb of Enchantment in your backpack. They are earned, not sold; I can also swap one for ${DUST_PER_ORB} magical dust.` };
    take(inv, ORB, 1);
    s.b = FT.rollEnchant(kind) || [];
    inv.changed();
    return { text: `The orb shatters into light! It is now your ${name(kind)}. ${s.b.map(FT.attrSays).join('. ')}.` };
  }
  if (what === 'salvage') {
    if (!s.b.length) return { text: `Your ${had} has no enchantment to salvage.` };
    if (!yes) return { text: `Salvage the enchantment of your ${had}? It's gone for good, and you get ${DUST_FROM_SALVAGE} magical dust.`, ask: true };
    s.b = []; give(inv, DUST, DUST_FROM_SALVAGE);
    return { text: `The magic drains out as dust: ${DUST_FROM_SALVAGE} magical dust. Your ${name(kind)} is plain again.` };
  }
  const q = FT.upgradeQuote(L, kind);
  if (q.no) return { text: q.no };
  const { gold, item, n, what: stuff } = q.cost;
  if (!yes) return { text: `Upgrade your ${had} to ${q.to} for ${gold.toLocaleString('en-US')} gold and ${n} ${stuff}?`, ask: true };
  if (bagCount(inv, item) < n) return { text: `I need ${n} ${stuff} for that, and you have ${bagCount(inv, item)}.${FT.furnaceHint(inv, item)}` };
  if (inv.gold < gold) return { text: `That's ${gold.toLocaleString('en-US')} gold. You have ${inv.gold.toLocaleString('en-US')}.` };
  inv.spendGold(gold); take(inv, item, n);
  const first = !FT.upgradedOnce(L);
  s.t = q.next; inv.changed();
  return { text: `There you go: your ${name(kind)}. Treat it well!${first ? FT.furnaceNews(inv) : ''}` };
}

/** the axe as build.mjs gathers with it: useAxe() in the game's main script. null without one. */
export function axeOf(ctx, inv) {
  const FT = ctx.game['app/game/farm-tools.js'], { L } = inv, { item } = FT.FARM_TOOLS.axe;
  if (inv.bagIndex(item) < 0 && !Object.values(L.equip).includes(item)) return null;
  return { weaponType: 'axe', name: FT.toolName(L, 'axe'), axeHits: FT.axeHits(L), axeWood: FT.axeWood(L), plenty: FT.bonus(L, 'axe', 'plenty') };
}

// ---------- digging for ore, and panning

const roll = (table) => { let r = Math.random(); for (const [p, what] of table) { if (r < p) return what; r -= p; } return null; };

function dig(ctx, session, { op, yaw }) {
  const FT = ctx.game['app/game/farm-tools.js'], { itemById } = ctx.game['app/game/inventory.js'], inv = inventoryOf(ctx, session), kind = op === 'pan' ? 'pan' : 'pick', { item } = FT.FARM_TOOLS[kind];
  const { world } = ctx.world.get(session.area), P = session.pos, at = (d) => [P.x + Math.sin(yaw) * d, P.z + Math.cos(yaw) * d], now = Date.now();
  if (inv.bagIndex(item) < 0 && !Object.values(inv.L.equip).includes(item)) throw new Refuse(`You need a ${FT.FARM_TOOLS[kind].name}.${soldBy(FT.FARM_TOOLS[kind].name)}`);
  if (op === 'mine') { const v = veinAhead(ctx, session, yaw); if (v) { if (now < (ready.get(session) ?? 0)) return; ready.set(session, now + EVERY.mine); return mineVein(ctx, session, inv, v); } }
  if (op === 'pan') {
    const shallow = [0, 0.8, 1.4].some((d) => { const [x, z] = at(d), deep = (world.waterAt?.(x, z, P.y + 0.5) ?? -Infinity) - world.terrainHeight(x, z); return deep > 0.05 && deep < 1.4; });
    if (!shallow) throw new Refuse('Stand in shallow water to pan.');
  } else {
    const top = world.surfaceAt(...at(0.7), P.y + 3.6).h;
    if (top !== -Infinity && top - P.y <= 0.6) throw new Refuse('Face a rock wall or cliff to mine it.');
  }
  if (now < (ready.get(session) ?? 0)) return;
  ready.set(session, now + EVERY[op]);
  const luck = op === 'pan' ? FT.panLuck(inv.L) : FT.pickLuck(inv.L);
  const got = roll(op === 'pan' ? FT.PAN_FINDS(luck) : FT.CLIFF_FINDS(luck));
  if (!got) return foundNothing(ctx, session, op, op === 'pan' ? 'Only silt and pebbles.' : 'Only dust. Try again.');
  const id = got, n = got !== 3976 && Math.random() < FT.bonus(inv.L, kind, 'plenty') ? 2 : 1, { name } = itemById(id);
  change(ctx, [session], () => give(inv, id, n));
  session.send({ t: 'sys', kind: 'loot', text: `You found ${n > 1 ? `${n} ${name}s` : (/^[aeiou]/.test(name) ? 'an ' : 'a ') + name}.` });
}

// ---------- ore and gem veins (S61): main.js veinMine, the World Editor's veins in Lootalulu's mines. Face one with a pick:
// each blow can give ore (or gems); a vein gives out after 6 blows and comes back in 10 minutes, for everyone.
export const VEIN_LIBS = { lootalulu_iron_vein: 'iron', lootalulu_gem_vein: 'gem' };
export const VEIN = { blows: 6, back: 10 * 60 * 1000 };
export const VEIN_SMALL = [[2147, 20], [2149, 20], [2146, 20], [2150, 18], [9970, 15], [2145, 7]];
export const VEIN_BIG = [[2154, 25], [2156, 25], [2155, 12], [2158, 12], [2153, 3]];
const pickW = (list) => { let k = Math.random() * list.reduce((a, [, w]) => a + w, 0); for (const [id, w] of list) { k -= w; if (k <= 0) return id; } return list[0][0]; };
const veinMemo = new WeakMap();
export function veinsIn(ctx, area) {
  let M = veinMemo.get(ctx);
  if (!M) veinMemo.set(ctx, M = new Map());
  if (!M.has(area)) {
    const meta = ctx.world.get(area)?.meta;
    M.set(area, ((meta && meta.libraryObjects) || []).filter((o) => VEIN_LIBS[o.lib]).map((o) => ({ kind: VEIN_LIBS[o.lib], x: o.position[0], y: o.position[1], z: o.position[2], n: 0, until: 0 })));
  }
  return M.get(area);
}
/** the vein you face (main.js veinMine), or null */
function veinAhead(ctx, session, yaw) {
  const P = session.pos, fx = Math.sin(yaw), fz = Math.cos(yaw);
  let best = null, bd = 2.6 + 0.4;
  for (const v of veinsIn(ctx, session.area)) {
    if (Math.abs(v.y + 0.6 - P.y) > 2.4) continue;
    const dx = v.x - P.x, dz = v.z - P.z, d = Math.hypot(dx, dz);
    if (d < bd && (d < 0.9 || (dx * fx + dz * fz) / d > 0.3)) { bd = d; best = v; }
  }
  return best;
}
function mineVein(ctx, session, inv, v) {
  const FT = ctx.game['app/game/farm-tools.js'], { itemById } = ctx.game['app/game/inventory.js'], now = Date.now();
  const say = (text, kind = 'note') => session.send({ t: 'sys', kind, text });
  if (v.until > now) return say(`This vein is worked out. Try another, or come back in ${Math.ceil((v.until - now) / 60000)} min.`, 'warn');
  if (++v.n >= VEIN.blows) { v.n = 0; v.until = now + VEIN.back; }
  const luck = FT.pickLuck(inv.L);
  let id = null;
  if (v.kind === 'iron') id = roll([[0.5 + luck * 0.3, 5880], [0.05 + luck * 0.05, 2157], [0.015 + luck * 0.02, 5892]]);
  else { const got = roll([[0.22 + luck * 0.2, 'small'], [0.012 + luck * 0.02, 'big']]); id = got === 'small' ? pickW(VEIN_SMALL) : got === 'big' ? pickW(VEIN_BIG) : null; }
  const last = v.until > now ? ' That was the last of this vein for now.' : '';
  if (!id) {
    const text = v.kind === 'iron' ? 'Only rock dust. Keep at it.' : 'Chips of stone. The glitter is in there somewhere.';
    return last ? say(text + last) : foundNothing(ctx, session, v.kind, text);
  }
  let chest = false;
  change(ctx, [session], () => { chest = !giveOrChest(ctx, inv, id, 1); });
  const { name } = itemById(id);
  say((chest ? `Backpack full: ${name} → chest.` : `You found ${(/^[aeiou]/.test(name) ? 'an ' : 'a ') + name}.`) + last, 'loot');
}

// ---------- the milk pail and the shovel (S61)

/** main.js useMilkPail: the nearest cow, once every 10 minutes each; a "gentle" pail sometimes gives two */
export const MILK = { item: 40205, every: 600, reach: 2.6 };
function milk(ctx, session) {
  const FT = ctx.game['app/game/farm-tools.js'], inv = inventoryOf(ctx, session), P = session.pos, { item } = FT.FARM_TOOLS.pail;
  if (inv.bagIndex(item) < 0 && !Object.values(inv.L.equip).includes(item)) throw new Refuse(`You need a milk pail.${soldBy('milk pail')}`);
  const C = ctx.creatures && ctx.creatures.get(session.area);
  let cow = null, bd = MILK.reach + 0.4;   // a little slack for the connection
  for (const c of C ? C.sim.list : []) { if (c.dead || !c.def || c.def.name !== 'Cow') continue; const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd) { bd = d; cow = c; } }
  if (!cow) throw new Refuse('Stand next to a cow to milk it.');
  const now = Date.now() / 1000;
  if (cow.milkAt && now < cow.milkAt) throw new Refuse(`This cow has no milk right now. Try again in ${Math.ceil((cow.milkAt - now) / 60)} min.`);
  cow.milkAt = now + MILK.every;
  const n = Math.random() < FT.bonus(inv.L, 'pail', 'gentle') ? 2 : 1;
  let chest = false;
  change(ctx, [session], () => { chest = !giveOrChest(ctx, inv, MILK.item, n); });
  session.send({ t: 'sys', kind: 'loot', text: chest ? 'Backpack full: milk → chest' : `+${n} milk` });
}

/** main.js graveDig: the World Editor's Lootalulu graves. Three goes with a shovel; then 25% a skeleton climbs out, 35% gold
 *  (and often a find), else nothing. A dug grave stays open for 20 minutes. Online the graves are everyone's: one digger
 *  opens it for all. */
export const GRAVE_LIBS = new Set(['lootalulu_headstone', 'lootalulu_old_grave', 'lootalulu_grave_cross']);
export const GRAVE = { digs: 3, cooldown: 20 * 60 * 1000, loot: 0.35, skeleton: 0.25 };
export const GRAVE_LOOT = [[2230, 30], [2229, 12], [2147, 6], [2149, 6], [2146, 6], [2196, 8], [2161, 5], [2121, 3], [2170, 3], [2142, 1]];
const graveMemo = new WeakMap();   // ctx -> Map(area -> [grave]) and the dug state
function gravesIn(ctx, area) {
  let M = graveMemo.get(ctx);
  if (!M) graveMemo.set(ctx, M = new Map());
  if (M.has(area)) return M.get(area);
  const meta = ctx.world.get(area)?.meta, list = ((meta && meta.libraryObjects) || []).filter((o) => GRAVE_LIBS.has(o.lib)).map((o) => {
    const yaw = (o.rotation && o.rotation[1]) || 0, f = o.lib === 'lootalulu_headstone' ? 0.9 : 1.05;   // where the earth is: in front of the stone
    return { x: o.position[0] + Math.sin(yaw) * f, y: o.position[1], z: o.position[2] + Math.cos(yaw) * f, n: 0, until: 0 };
  });
  M.set(area, list);
  return list;
}
export const gravesOf = gravesIn;
function grave(ctx, session, { yaw = session.pos.yaw || 0 }) {
  const FT = ctx.game['app/game/farm-tools.js'], { itemById } = ctx.game['app/game/inventory.js'], inv = inventoryOf(ctx, session), P = session.pos;
  void FT;
  const shovel = (id) => id && ['dig', 'multi'].includes(itemById(id)?.use);   // a shovel, a light shovel or a multi-tool
  if (!inv.L.bag.some(shovel) && !Object.values(inv.L.equip).some(shovel)) throw new Refuse(`You need a shovel.${soldBy('shovel')}`);
  const ax = P.x + Math.sin(yaw) * 0.75, az = P.z + Math.cos(yaw) * 0.75;
  let g = null, bd = 1.4 + 0.4;
  for (const q of gravesIn(ctx, session.area)) { if (Math.abs(q.y - P.y) > 1.6) continue; const d = Math.hypot(q.x - ax, q.z - az); if (d < bd) { bd = d; g = q; } }
  const now = Date.now();
  if (!g) return sandDig(ctx, session, inv, ax, az, now);
  if (now < (ready.get(session) ?? 0)) return;
  ready.set(session, now + 600);
  const say = (text, kind = 'info') => session.send({ t: 'sys', kind, text });
  if (g.until > now) return say(`This grave was dug up not long ago. The earth is still loose (about ${Math.ceil((g.until - now) / 60000)} min).`);
  if (++g.n < GRAVE.digs) return say(g.n === 1 ? 'You start digging up the grave...' : 'Deeper... the shovel hits something.');
  g.n = 0; g.until = now + GRAVE.cooldown;
  const r = Math.random();
  if (r < GRAVE.skeleton) {
    const C = ctx.creatures && ctx.creatures.get(session.area);
    if (C) C.add('Skeleton', g.x, g.z, Math.atan2(P.x - g.x, P.z - g.z), g.y);
    return say('The ground heaves... a skeleton claws its way up out of the grave!', 'warn');
  }
  if (r >= GRAVE.skeleton + GRAVE.loot) return say('Nothing but dirt and old bones.');
  const gold = 3 + Math.floor(Math.random() * 28);
  let id = 0;
  if (Math.random() < 0.6) {
    let k = Math.random() * GRAVE_LOOT.reduce((a, [, w]) => a + w, 0);
    id = GRAVE_LOOT[0][0];
    for (const [i, w] of GRAVE_LOOT) { k -= w; if (k <= 0) { id = i; break; } }
  }
  change(ctx, [session], () => { inv.addGold(gold); if (id) giveOrChest(ctx, inv, id, 1); inv.changed(); });
  const it = id && itemById(id);
  say(`You dig up ${gold} gold coins${it ? ` and ${/^[aeiou]/i.test(it.name) ? 'an' : 'a'} ${it.name}` : ''}!`, 'loot');
}

// ---------- digging in sand (S62): main.js useItem 'dig' when no grave is in front of you. Very rare finds (shovel.js sandFind):
// a gold coin, a bone or a worm. Where the sand is: ground.mjs, as the game's shovel reads it.
function sandDig(ctx, session, inv, x, z, now) {
  const { world } = ctx.world.get(session.area), P = session.pos, floor = world.surfaceAt(x, z, P.y + 1);
  const sand = ctx.ground ? ctx.ground.sand(session.area, x, z) : 0;
  if (!['terrain', 'cave'].includes(floor.src?.kind) || Math.abs(floor.h - P.y) > 1 || world.isDeepWater(x, z) || world.isUnder?.(x, z, P.y + 0.4) || !(sand >= 0.5))
    throw new Refuse('Face a diggable hole or a patch of sand.');
  if (now < (ready.get(session) ?? 0)) return;
  ready.set(session, now + 600);
  const got = ctx.game['app/sim/shovel.js'].sandFind(Math.random()), say = (text, kind = 'info') => session.send({ t: 'sys', kind, text });
  if (!got) return foundNothing(ctx, session, 'sand', 'You sift through the sand and find nothing.', 'info');
  if (got === 'gold') { change(ctx, [session], () => { inv.addGold(1); inv.changed(); }); return say('You find a gold coin!', 'loot'); }
  const id = got === 'bone' ? 2230 : 3976, { itemById } = ctx.game['app/game/inventory.js'], { name } = itemById(id);
  change(ctx, [session], () => { giveOrChest(ctx, inv, id, 1); inv.changed(); });
  say(`You found ${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}.`, 'loot');
}

export function start(ctx) {
  const others = ctx.npcInfo;
  ctx.npcInfo = (session, name, topic) => toolTalk(ctx, session, topic) ?? others?.(session, name, topic) ?? null;
  ctx.tools = { dig: (session, msg) => dig(ctx, session, msg), axe: (inv) => axeOf(ctx, inv), milk: (session) => milk(ctx, session), grave: (session, msg) => grave(ctx, session, msg) };
}
