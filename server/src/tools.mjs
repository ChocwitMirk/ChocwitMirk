// Tools (S48): Farmer John's upgrades, Cipfried's enchanting (Magical Enchantment), and what the pickaxe and the pan find.
// The prices, odds and names are the game's (app/game/farm-tools.js). The talking is toolTalk() in the game's main script, which
// can't run here, so it's copied; test/tools.test.mjs notices when the game changes it.

import { change, inventoryOf, Refuse } from './inventory.mjs';

const EVERY = { mine: 700, pan: 1400 };   // ms between goes: a swing of the pickaxe, and the pan's own wait in the game
const GEMS = [2147, 2149, 2146];
const ready = new WeakMap();              // session -> when the next go is allowed

const bagCount = (inv, id) => (inv.bagIndex(id) >= 0 ? inv.count(id) : 0);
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
  if (what === 'bless' && session.area !== 'rookgaard') return { text: 'Enchanting is only done on the Mainland.' };
  const owns = (k) => { const id = FT.FARM_TOOLS[k].item; return L.bag.includes(id) || inv.data.chest.includes(id) || Object.values(L.equip).includes(id); };
  const name = (k) => FT.toolName(L, k), enchants = (k) => FT.toolState(L, k).b;
  if (!kind) {
    const owned = Object.keys(FT.FARM_TOOLS).filter(owns);
    if (!owned.length) return { text: what === 'up' ? "You don't have any farm tools yet. Have a look at my shop first!" : 'Bring me a farm tool first.' };
    if (what === 'bless') {
      const can = owned.filter((k) => FT.blessable(k) && !enchants(k).length), orbs = bagCount(inv, ORB);
      if (!can.length) return { text: 'All your tools are enchanted already, and an enchantment can never be redone. Salvage one if you want to start again.' };
      return { text: `With an Orb of Enchantment I can give a tool one or two magical attributes, each from Common to Legendary. It can never be changed after. You have ${orbs} orb${orbs === 1 ? '' : 's'}. Which tool? ${list(can.map(name))}.`, ask: true };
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
    if (!yes) return { text: `Enchant your ${had} with an Orb of Enchantment? The orb is used up, and what it gives can't be changed.`, ask: true };
    if (!bagCount(inv, ORB)) return { text: `You need an Orb of Enchantment in your bag. They are earned, not sold; I can also swap one for ${DUST_PER_ORB} magical dust.` };
    take(inv, ORB, 1);
    s.b = FT.rollEnchant(kind) || [];
    inv.changed();
    return { text: `The orb shatters into light! It is now your ${name(kind)}. ${s.b.map(FT.attrLine).join('. ')}.` };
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
  if (bagCount(inv, item) < n) return { text: `I need ${n} ${stuff} for that, and you have ${bagCount(inv, item)}.` };
  if (inv.gold < gold) return { text: `That's ${gold.toLocaleString('en-US')} gold. You have ${inv.gold.toLocaleString('en-US')}.` };
  inv.spendGold(gold); take(inv, item, n);
  s.t = q.next; inv.changed();
  return { text: `There you go: your ${name(kind)}. Treat it well!` };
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
  if (inv.bagIndex(item) < 0 && !Object.values(inv.L.equip).includes(item)) throw new Refuse(`You need a ${FT.FARM_TOOLS[kind].name}.`);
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
  const got = roll(op === 'pan' ? [[0.32 + luck * 0.3, 5880], [0.14 + luck * 0.25, 2157], [0.07 + luck * 0.2, 'gem'], [0.1, 3976]] : [[0.35 + luck * 0.4, 5880], [0.12 + luck * 0.25, 2157], [0.06 + luck * 0.2, 'gem']]);
  if (!got) { session.send({ t: 'sys', kind: 'info', text: op === 'pan' ? 'Only silt and pebbles.' : 'Only dust. Try again.' }); return; }
  const id = got === 'gem' ? GEMS[Math.floor(Math.random() * GEMS.length)] : got, n = got !== 3976 && Math.random() < FT.bonus(inv.L, kind, 'plenty') ? 2 : 1, { name } = itemById(id);
  change(ctx, [session], () => give(inv, id, n));
  session.send({ t: 'sys', kind: 'loot', text: `You found ${n > 1 ? `${n} ${name}s` : (/^[aeiou]/.test(name) ? 'an ' : 'a ') + name}.` });
}

export function start(ctx) {
  const others = ctx.npcInfo;
  ctx.npcInfo = (session, name, topic) => toolTalk(ctx, session, topic) ?? others?.(session, name, topic) ?? null;
  ctx.tools = { dig: (session, msg) => dig(ctx, session, msg), axe: (inv) => axeOf(ctx, inv) };
}
