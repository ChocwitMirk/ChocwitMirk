// Decorations and the crafting bench (S52), as the game's main script has them since v0.7.330 and v0.7.363 (decorDefs,
// decorList, craftItem, upgradeItem, benchNear, lootChestNear there; they can't run here, so the catalogue is copied and
// test/decor.test.mjs checks it against the game page).
//
//   decorations   build.mjs places them (`decor` message) with the game's own Build rules, which ask the catalogue below
//                 through setDecorApi. Each one is unlocked by the game's rule: Grizzly Adams' missions for trophies, the
//                 home island quest's chapters, a kit from the bench. A display stand takes a piece of gear from the bag.
//   crafting      `craft { id }` at your own crafting bench (a decoration, w_bench): furniture and loot chest kits, the glider.
//   smelting      `craft { id }` at your own furnace (w_furnace, F162): farm-tools.js SMELT, iron ore and gold nuggets into ingots.
//   upgrades      `craft { slot }` at the bench: +1 to +3 for what you wear or hold, per kind of item for this character
//                 (L.upg[item id], as in the game). The game's inventory.js reads it through upgradeHook (attack, defence,
//                 armour), so the server's own fights count it.
//   sewing        `sew { part }` on the Home Island: a shirt, trousers or shoes from fiber (main.js sewClothes). What was sewn is
//                 kept in inv.sewn, which reaches the game in `invset`; characters.mjs lets nobody wear anything else.
//   loot chests   a wooden or iron-bound loot chest of yours opens your chest storage (inventory.mjs asks ctx.homeChest).

import { change, inventoryOf, Refuse } from './inventory.mjs';
import { kitnoOf } from './quests.mjs';

// ---------- the catalogue (main.js decorDefs)

const TROPHIES = [   // [id, creature, name, Grizzly Adams mission that unlocks it: its number, or its id (app/game/kitno.js)]
  ['rat', 'Rat', 'Rat trophy', 1], ['spider', 'Poison Spider', 'Poison spider trophy', 1], ['wolf', 'Wolf', 'Wolf trophy', 2],
  ['goblin', 'Goblin', 'Goblin trophy', 2], ['orc', 'Orc', 'Orc trophy', 3], ['troll', 'Troll', 'Troll trophy', 4],
  ['minotaur', 'Minotaur', 'Minotaur trophy', 5], ['cyclops', 'Cyclops', 'Cyclops trophy', 5], ['demon', 'Demon', 'Demon trophy', 'demon'],
  ['tarantula', 'Tarantula', 'Tarantula trophy', 'tarantula'], ['wyrm', 'Wyrm', 'Wyrm trophy', 'wyrm'], ['dragon', 'Dragon', 'Dragon trophy', 'dragon'],
];
// ok(u): u = { mission(number or id), hq (L.homeQuest), bag, furnace (one of their classes is level 20) }
const hq = (u) => u.hq || {}, home = (u) => (hq(u).step || 0) >= 6, cave = (u) => !!hq(u).cave;
export const DECOR = [];
for (const [id, , name, mi] of TROPHIES) DECOR.push({ id: 't_' + id, cat: 'Trophies', name, wall: true, h: 0.9, cost: { wood: 10 }, ok: (u) => u.mission(mi) });
DECOR.push({ id: 't_giantspider', cat: 'Trophies', name: 'Giant spider trophy (gold)', wall: true, h: 1.2, cost: { wood: 10 }, ok: (u) => !!hq(u).boss });
DECOR.push({ id: 'a_isle', cat: 'Wall art', name: "Painting: Settler's Isle", wall: true, h: 0.9, cost: { wood: 5, fiber: 5 }, ok: (u) => (hq(u).step || 0) >= 5 });
DECOR.push({ id: 'a_chart', cat: 'Wall art', name: 'Framed sea chart', wall: true, h: 0.8, cost: { wood: 5, fiber: 5 }, ok: (u) => !!hq(u).chart });
DECOR.push({ id: 'a_banner', cat: 'Wall art', name: 'Settler\'s banner', wall: true, h: 1.3, cost: { fiber: 10 }, ok: (u) => (hq(u).step || 0) >= 2 });
const F = (id, name, box, cost, extra) => DECOR.push({ id: 'f_' + id, cat: 'Furniture', name, box, cost, ok: home, ...extra });
F('table', 'Table', [1.4, 0.8, 0.9], { wood: 20 }, { kit: 40310 });
F('chair', 'Chair', [0.5, 0.95, 0.5], { wood: 8 }, { kit: 40311 });
F('shelf', 'Bookshelf', [1.2, 1.9, 0.4], { wood: 25 }, { kit: 40312 });
F('rug', 'Rug', null, { fiber: 15 }, { flat: true, kit: 40313 });
F('lamp', 'Standing lantern', [0.3, 1.6, 0.3], { wood: 6, fiber: 2 }, { kit: 40314 });
F('plant', 'Potted plant', [0.5, 0.9, 0.5], { stone: 4, fiber: 6 }, { kit: 40315 });
const K = (id, cat, name, box, kit) => DECOR.push({ id, cat, name, box, cost: {}, kit, kitOnly: true, ok: (u) => u.bag.includes(kit) });
K('f_stool', 'Furniture', 'Stool', [0.42, 0.5, 0.42], 40316);
K('f_barrel', 'Furniture', 'Barrel', [0.6, 0.85, 0.6], 40317);
K('f_wardrobe', 'Furniture', 'Wardrobe', [1.2, 2.0, 0.6], 40318);
K('f_bench', 'Furniture', 'Long bench', [1.6, 0.48, 0.4], 40319);
K('c_wood', 'Loot chests', 'Wooden loot chest', [0.95, 0.75, 0.6], 40320);
K('c_iron', 'Loot chests', 'Iron-bound loot chest', [1.05, 0.8, 0.65], 40321);
DECOR.push({ id: 'w_bench', cat: 'Workshop', name: 'Crafting bench', box: [1.9, 1.05, 0.95], cost: { wood: 25, stone: 10, fiber: 5 }, ok: () => true });
DECOR.push({ id: 'w_furnace', cat: 'Workshop', name: 'Furnace', box: [1.3, 1.5, 1.1], cost: { stone: 40, wood: 10 }, ok: (u) => u.furnace });   // farm-tools.js FURNACE
DECOR.push({ id: 'r_lens', cat: 'Rare finds', name: 'Old lighthouse lens', box: [0.8, 1.4, 0.8], cost: { stone: 6, wood: 4 }, ok: cave });
DECOR.push({ id: 'r_ship', cat: 'Rare finds', name: 'Ship in a bottle', box: [0.7, 0.4, 0.35], cost: { wood: 3 }, ok: cave });
DECOR.push({ id: 'stand', cat: 'Display', name: 'Display stand', box: [0.7, 1.0, 0.7], cost: { wood: 8, stone: 6 }, ok: home });
const BY_ID = new Map(DECOR.map((D) => [D.id, D]));
export const decorDef = (id) => BY_ID.get(id) ?? null;

/** what decides this character's unlocks */
const unlocks = (ctx, session, inv) => ({ mission: (x) => kitnoOf(ctx, session).has(x), hq: inv.L.homeQuest, bag: inv.L.bag, furnace: ctx.game['app/game/farm-tools.js'].furnaceKnown(inv) });

/** the entry for a decoration this player wants to place, as the game's decorList offers it, or why not.
 *  it: the item for a display stand. A kit in the bag is used first (free); else the materials, once unlocked. */
export function decorChoice(ctx, session, inv, id, it) {
  const D = decorDef(id);
  if (!D) return { why: 'There is no such decoration.' };
  if (D.id === 'stand') {
    if (!D.ok(unlocks(ctx, session, inv))) return { why: 'Put down roots on Settler\'s Isle (Old Hester) first.' };
    const item = it && ctx.game['app/game/inventory.js'].itemById(it);
    if (!item || !inv.L.bag.includes(it) || !(item.weaponType || item.slotType) || (inv.L.stack && inv.L.stack[it] > 1)) return { why: 'Carry a weapon, shield or piece of armor in your backpack to put it on show.' };
    return { D, it };
  }
  if (D.kit && inv.L.bag.includes(D.kit)) return { D, kit: D.kit };
  if (D.kitOnly || !D.ok(unlocks(ctx, session, inv))) return { why: `The ${D.name.toLowerCase()} isn't unlocked yet.` };
  return { D };
}

// ---------- the crafting bench (main.js CRAFT and UPGRADE)

export const MAT = { wood: 5901, thatch: 90010, fiber: 90011, stone: 90012, iron: 5880, gold: 2157 };
export const MAT_NAME = { wood: 'wood', thatch: 'thatch', fiber: 'fiber', stone: 'stone', iron: 'iron ore', gold: 'gold nugget' };
// F196: what goes on a campfire (COOK_MAT and COOK_NAME in the page's inventory.js; test/cooking.test.mjs compares them)
Object.assign(MAT, { meat: 2666, ham: 2671, fish: 2667, perch: 7159, trout: 7158, pike: 2669 });
Object.assign(MAT_NAME, { meat: 'raw meat', ham: 'raw ham', fish: 'raw fish', perch: 'raw green perch', trout: 'raw rainbow trout', pike: 'raw northern pike' });
export const GLIDER_ID = 40301;
export const CRAFT = [
  { tab: 'Furniture', id: 40310, cost: { wood: 20 } },
  { tab: 'Furniture', id: 40311, cost: { wood: 8 } },
  { tab: 'Furniture', id: 40316, cost: { wood: 6 } },
  { tab: 'Furniture', id: 40319, cost: { wood: 14 } },
  { tab: 'Furniture', id: 40312, cost: { wood: 25 } },
  { tab: 'Furniture', id: 40318, cost: { wood: 30, fiber: 6 } },
  { tab: 'Furniture', id: 40317, cost: { wood: 12, fiber: 4 } },
  { tab: 'Furniture', id: 40313, cost: { fiber: 15 } },
  { tab: 'Furniture', id: 40314, cost: { wood: 6, fiber: 2 } },
  { tab: 'Furniture', id: 40315, cost: { stone: 4, fiber: 6 } },
  { tab: 'Loot chests', id: 40320, cost: { wood: 20, fiber: 6 } },
  { tab: 'Loot chests', id: 40321, cost: { wood: 20, stone: 10, iron: 4 } },
  { tab: 'Gear', id: GLIDER_ID, cost: { wood: 15, fiber: 25, thatch: 10 }, one: true },
];
export const UPGRADE = { max: 3, cost: [{ iron: 2, stone: 10 }, { iron: 4, stone: 15, wood: 10 }, { iron: 8, stone: 20, gold: 1 }], slots: ['weapon', 'shield', 'head', 'body', 'legs', 'feet'] };
const BENCH_REACH = 2.3, CHEST_REACH = 2.0;

const matOf = (ctx) => ctx;
const have = (inv, m) => { const id = MAT[m]; return inv.L.bag.includes(id) ? inv.count(id) : 0; };
const missing = (inv, cost) => Object.entries(cost).filter(([m, n]) => have(inv, m) < n).map(([m, n]) => `${n - have(inv, m)} more ${MAT_NAME[m]}`).join(', ');
function pay(inv, cost) {
  const L = inv.L;
  for (const [m, n] of Object.entries(cost)) {
    const id = MAT[m], i = L.bag.indexOf(id);
    if (i < 0) continue;
    const left = inv.count(id) - n;
    if (left > 0) L.stack[id] = left; else { L.bag.splice(i, 1); if (L.stack) delete L.stack[id]; }
  }
  inv.changed();
}

/** your own decoration of these kinds within reach (main.js decorNear) */
export function decorNear(ctx, session, ids, r) {
  const P = session.pos, me = session.character.id;
  let best = null, bd = r;
  for (const q of ctx.buildings?.pieces?.(session.area) ?? []) {
    if (q.kind !== 'decor' || q.gone || !ids.includes(q.d) || (q.owner && q.owner !== me) || Math.abs(P.y - q.y) >= 1.5) continue;
    const d = Math.hypot(q.x - P.x, q.z - P.z);
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}

/** F196: a campfire within reach (the page's cookFireNear, a little further because places arrive late): the map's, Lootalulu's two, and the
 *  Home Island's by the camp, which the page puts on the first free spot there */
export function campfireNear(ctx, session) {
  const a = ctx.world.get(session.area), P = session.pos, { cookFires, COOK_REACH } = ctx.game['app/game/inventory.js'];
  const fires = cookFires(session.area, a.meta).map((f) => ({ ...f, r: COOK_REACH + 0.7 }));
  if (session.area === 'island' && a.world.plan) fires.push({ x: a.world.plan.coop.x + 1, z: a.world.plan.coop.z + 7, r: COOK_REACH + 6 });
  return fires.some((f) => Math.hypot(f.x - P.x, f.z - P.z) < f.r && Math.abs(ctx.world.heightAt(session.area, f.x, f.z) - P.y) < 2);
}

function craft(session, msg, ctx) {
  if (!session.character || session.dead) return;
  const say = (text, kind = 'info') => session.send({ t: 'sys', kind, text });
  try {
    const { SMELT, FURNACE } = ctx.game['app/game/farm-tools.js'], smelt = SMELT.find((q) => q.id === msg.id);
    const { COOK } = ctx.game['app/game/inventory.js'], cook = COOK.find((q) => q.from === msg.id);   // F196: the page sends what goes on the fire
    if (cook && !campfireNear(ctx, session)) throw new Refuse('Stand at a campfire.');
    if (cook) { /* no bench needed */ } else if (smelt ? !decorNear(ctx, session, [FURNACE.id], FURNACE.reach) : !decorNear(ctx, session, ['w_bench'], BENCH_REACH)) throw new Refuse(`Stand at your ${smelt ? 'furnace' : 'crafting bench'}.`);
    const inv = inventoryOf(ctx, session), { itemById, upgradeBonus } = ctx.game['app/game/inventory.js'];
    if (msg.id != null) {   // main.js craftItem
      const r = cook || smelt || CRAFT.find((q) => q.id === msg.id);
      if (!r) throw new Refuse('The bench can\'t make that.');
      const it = itemById(r.id);
      if (r.one && (inv.L.bag.includes(r.id) || inv.data.chest.includes(r.id))) throw new Refuse(`You already have a ${it.name}.`);
      const miss = missing(inv, r.cost); if (miss) throw new Refuse('Needs ' + miss + '.');
      const spent = Object.keys(r.cost).filter((m) => have(inv, m) === r.cost[m]).map((m) => MAT[m]);   // the last of a material frees its place
      if (!inv.roomFor([[r.id, r.n || 1]], spent)) throw new Refuse(inv.fullText());
      change(ctx, [session], () => { pay(inv, r.cost); if (!inv.give(r.id, r.n || 1)) throw new Refuse('Your backpack is full.'); });
      if (cook) return say(`You cook ${r.n ? r.n + ' ' + it.name.replace(/^cooked /, '') + (/fish$/.test(it.name) ? '' : 's') : 'a ' + it.name.replace(/^cooked /, '')}.`);
      return say(`You ${smelt ? 'smelt' : 'craft'} ${/^[aeiou]/.test(it.name) ? 'an' : 'a'} ${it.name}.`);
    }
    // main.js upgradeItem
    if (!UPGRADE.slots.includes(msg.slot)) throw new Refuse('Nothing in that slot.');
    const id = inv.L.equip[msg.slot], it = id && itemById(id);
    if (!it) throw new Refuse('Nothing in that slot.');
    const lv = (inv.L.upg && inv.L.upg[it.id]) || 0;
    if (!upgradeBonus(it, 1)) throw new Refuse(`The ${it.name} can't be upgraded at a bench.`);
    if (lv >= UPGRADE.max) throw new Refuse(`The ${it.name} is fully upgraded.`);
    const cost = UPGRADE.cost[lv], miss = missing(inv, cost); if (miss) throw new Refuse('Needs ' + miss + '.');
    change(ctx, [session], () => { pay(inv, cost); (inv.L.upg ||= {})[it.id] = lv + 1; inv.changed(); });
    return say(`${it.name[0].toUpperCase() + it.name.slice(1)} +${lv + 1}.`);
  } catch (e) {
    if (!(e instanceof Refuse)) { ctx.log.error(`${session.character.name}: crafting failed and was undone`, e); return say("That didn't work. Try again.", 'warn'); }
    return say(e.message, 'warn');
  }
}

// ---------- the first clothes (main.js sewClothes)
function sew(session, msg, ctx) {
  if (!session.character || session.dead) return;
  const say = (text, kind = 'info') => session.send({ t: 'sys', kind, text });
  try {
    const inv = inventoryOf(ctx, session), P = ctx.game['app/view/clothes.js'].CLOTH_PARTS[msg.part], sewn = inv.data.sewn;
    if (!sewn || sewn[msg.part]) throw new Refuse(`You already have ${msg.part === 'shirt' ? 'a shirt' : P.name}.`);   // no `sewn`: a character from before, who has them all
    if (session.area !== 'island') throw new Refuse('You can sew clothes on your Home Island.');
    if (have(inv, 'fiber') < P.fiber) throw new Refuse(`You need ${P.fiber} fiber (you have ${have(inv, 'fiber')}). Pull it from bushes.`);
    change(ctx, [session], () => { inv.data.sewn = { ...sewn, [msg.part]: true }; pay(inv, { fiber: P.fiber }); });
    return say(`You sewed ${{ shirt: 'a shirt', pants: 'a pair of trousers', shoes: 'a pair of shoes' }[msg.part]}!`);
  } catch (e) {
    if (!(e instanceof Refuse)) { ctx.log.error(`${session.character.name}: sewing failed and was undone`, e); return say("That didn't work. Try again.", 'warn'); }
    return say(e.message, 'warn');
  }
}

export const messages = { craft, sew };

// ---------- the game's inventory.js asks how far an item is upgraded (upgradeHook.fn); main.js answers for its one player.
// Here the answer is the inventory that is asking: Inventory's equipped() and stats() say who, while they run.
let asking = null;
function hookUpgrades(game) {
  const { Inventory, upgradeHook } = game['app/game/inventory.js'], P = Inventory.prototype;
  if (!P.__upgHooked) {
    for (const k of ['equipped', 'stats']) {
      const f = P[k];
      P[k] = function (...a) { const was = asking; asking = this; try { return f.apply(this, a); } finally { asking = was; } };
    }
    P.__upgHooked = true;
  }
  upgradeHook.fn = (it) => (asking && asking.L && asking.L.upg && asking.L.upg[it.id]) || 0;
}

export function start(ctx) {
  hookUpgrades(ctx.game);
  const before = ctx.homeChest;   // hq.mjs's house chest; a loot chest of yours opens your chest storage too
  ctx.homeChest = (session, reach) => !!before?.(session, reach) || !!decorNear(ctx, session, ['c_wood', 'c_iron'], CHEST_REACH);
}
