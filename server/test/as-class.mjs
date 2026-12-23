// For tests that need a character with a class from the start: online everyone starts as a level 1 human, and the Oracle gives
// the class at level 8. This makes a freshly created character a level 8 one with some first gear, before it enters the world.
import { maxHp, maxMana, openInventory } from '../src/characters.mjs';

const GEAR = {
  knight: ['sword', 'wooden shield', 'backpack', 'leather helmet', 'leather legs', 'leather boots'],
  paladin: ['bow', 'backpack', 'leather helmet', 'leather legs', 'leather boots'],
  sorcerer: ['wand of vortex', 'backpack', 'leather boots'],
  druid: ['snakebite rod', 'backpack', 'leather boots'],
};
const ARROW = 2544;

/** made: what POST /api/characters answered; it is returned again */
export function asClass(ctx, made, vocation) {
  const c = ctx.db.characters.byId(made.character.id), { expForLevel, findItem } = ctx.game['app/game/inventory.js'];
  const inv = openInventory(ctx, c.data.inv = {}, vocation);
  inv.L.exp = expForLevel(8);
  for (const name of GEAR[vocation]) { const it = findItem(name); inv.L.equip[it.slot] = it.id; }
  if (vocation === 'paladin') inv.give(ARROW, 100);
  Object.assign(c, { vocation, level: 8, xp: inv.L.exp, look: { ...c.look, outfit: vocation } });
  c.hp = maxHp(c, ctx); c.mana = maxMana(c, ctx);
  if (!ctx.db.characters.save(c)) throw new Error('the test character was not saved');
  return made;
}
