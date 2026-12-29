// L179: the Destroy Magic Wall rune is item 0, and `if (item)` reads that as "nothing": raiders kept it (1283), the safe pocket lost it (1343).
// Here it goes through the same things as another rune, and everything has to come out the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { deathLosses } from '../src/combat.mjs';
import { rollLoot } from '../src/loot.mjs';

const game = loadGameModules().modules, { Inventory, itemById, expForLevel } = game['app/game/inventory.js'];
const ZERO = 0, OTHER = 2262, THINGS = [2148, 2400, 2666, 2389, 1987, 2461, 2273, 7618];   // Energybomb; coins, a sword, food, spears, a bag, a helmet, two more stacks
/** numbers that look random but are the same each time */
const dice = (s) => () => { let t = s = (s + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function bag() {
  const inv = new Inventory(); inv.save = () => {}; inv.data = { legends: {}, chest: [], constellation: [] }; inv.setLegend('knight');
  inv.perks = { ...inv.perks, safe2: 1 }; inv.L.exp = expForLevel(20); return inv;
}
/** all that somebody has, with the rune's number and name taken out */
function picture(inv, rune) {
  const it = (v) => (v === rune ? 'rune' : v), counts = (o = {}) => Object.entries(o).map(([k, v]) => `${it(Number(k))}: ${v}`).sort();
  return [...Object.entries(inv.data.legends).map(([k, L]) => [k, L.bag.map(it), counts(L.stack), Object.entries(L.equip).map(([s, v]) => `${s}: ${it(v)}`).sort(), { ...L.safeN }]), inv.data.chest.map(it), counts(inv.data.chestStack)];
}
const MOVES = {
  give: (i, r) => i.give(r.item, r.n), store: (i, r) => i.giveOrStore(r.item, r.n), away: (i, r) => i.putAway(r.item, r.n),
  safe: (i, r) => i.toSafe(r.at), safe2: (i, r) => i.toSafe(r.at, 'safe2'), out: (i) => i.unequip('safe'), out2: (i) => i.unequip('safe2'),
  chest: (i, r) => i.toChest(r.at), back: (i, r) => i.fromChest(r.at), use: (i, r) => !!i.takeOne(r.at), drop: (i, r) => i.dropFromBag(r.at),
  wear: (i, r) => i.equipFromBag(r.at), slot: (i, r) => i.equipToSlot(r.at, r.slot), count: (i, r) => [i.count(r.item), i.chestCount(r.item), i.pocketCount('safe'), i.slotCount(r.at)],
  room: (i, r) => i.roomFor([[r.item, r.n], [THINGS[0], 3]]), playAs: (i, r) => i.setLegend(r.who),
};

test('backpack, safe pockets, chest and "Play as": item 0 is moved about like any other', () => {
  const roll = dice(1), pick = (l) => l[Math.floor(roll() * l.length)];
  for (let t = 0; t < 400; t++) {
    const a = bag(), b = bag(), done = [];
    for (let k = 0; k < 40; k++) {
      const move = pick(Object.keys(MOVES)), rune = roll() < 0.5, thing = pick(THINGS), at = Math.floor(roll() * Math.max(1, move === 'back' ? a.data.chest.length : a.L.bag.length));
      const r = { at, n: 1 + Math.floor(roll() * 60), slot: pick(['safe', 'safe2', 'weapon']), who: pick(['none', 'knight', 'druid']) };
      const said = [[a, ZERO], [b, OTHER]].map(([inv, id]) => { const w = MOVES[move](inv, { ...r, item: rune ? id : thing }); return typeof w === 'string' ? w.replaceAll(itemById(id).name, 'rune') : w; });
      done.push(move);
      assert.deepEqual([said[0], picture(a, ZERO)], [said[1], picture(b, OTHER)], `round ${t}: ${done.join(', ')}`);
    }
  }
});

test('a wanted player loses it from the backpack and the safe pocket, and creatures can carry it', () => {
  const lost = (id) => { const inv = bag(); inv.give(id, 9); inv.give(2400, 1); inv.toSafe(0); inv.give(id, 5); return deathLosses({ game }, inv, { wanted: true, random: () => 0 }).items.map((l) => [l.id === id ? 'rune' : l.id, l.n]).sort(); };
  assert.deepEqual(lost(ZERO), lost(OTHER)); assert.equal(lost(ZERO).filter(([id]) => id === 'rune').reduce((s, [, n]) => s + n, 0), 14);
  assert.deepEqual(rollLoot(game, { loot: [{ id: ZERO, chance: 100000 }] }, { random: () => 0 }), [{ id: ZERO, n: 1 }]);
});

test('the grinder knows it, and says why it is refused', () => {
  const { Grinder } = game['app/game/grinder.js'], told = (id) => Grinder.prototype.outputs.call({ level: () => 0 }, { kind: 'item', item: id, n: 3 }).refuse;
  assert.match(told(OTHER), /can't break that down/); assert.match(told(ZERO), /Too/, 'its name has "magic" in it, so it counts as precious');
});
