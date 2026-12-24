// Lights you hold, and the sea (L26): an unlit torch, lamp or candle is lit when you take it in your hand, goes out under
// the sea, and nothing that burns can be held there. The lists and rules are the page's own (LIGHT_ON, UNLIT, isFireItem,
// inv.canEquip and underwaterGear in the game's main script); lights.test.mjs compares them.

export const LIGHT_ON = { 2050: 2051, 2044: 2045, 2041: 2042, 2047: 2048, 18388: 18389 };
export const UNLIT = Object.fromEntries(Object.entries(LIGHT_ON).map(([off, on]) => [on, Number(off)]));
export const LIT_LIGHTS = { 2051: 22, 2045: 18, 2042: 16, 2048: 9, 18389: 20, 9956: 20 };
export const FIRE_NAME = /torch|lamp|candle|lantern|\bfire|flam|burn|blaz|lava|magma|infern|ember|pyro|scorch/i;
const SEA = 'underwater';

export function isFireItem(it) { return !!it && (!it.slot || it.slot === 'weapon' || it.slot === 'shield' || it.slot === 'ammo') && (/fire/i.test(it.element || '') || LIT_LIGHTS[it.id] !== undefined || UNLIT[it.id] !== undefined || FIRE_NAME.test(it.name || '')); }

/** why this can't be worn or held here, or null */
export function noGood(area, inv, it) {
  const skill = inv.L.skills?.fishing || 10;
  if (it.rod?.skill && skill < it.rod.skill) return `You need fishing skill ${it.rod.skill} to use the ${it.name}.`;
  if (area !== SEA) return null;
  if (isFireItem(it)) return `The ${it.name} won't work under the sea.`;
  return it.use === 'fish' || /fishing (rod|pole)/i.test(it.name || '') ? "You can't fish under the sea." : null;
}

/** something was taken in hand. Returns the light that burns now, or null */
export function lightUp(ctx, area, inv, slot) {
  const on = LIGHT_ON[inv.L.equip[slot]];
  if (!on || area === SEA) return null;
  inv.L.equip[slot] = on;
  return ctx.game['app/game/inventory.js'].itemById(on);
}

/** arriving under the sea: lights go out, and what burns (and a rod) goes into the backpack. Returns the words for it */
export function douse(ctx, inv) {
  const { itemById } = ctx.game['app/game/inventory.js'], E = inv.L.equip, out = [];
  for (const slot of Object.keys(E)) {
    const it = itemById(E[slot]);
    if (slot === 'weapon' && it?.use === 'fish') { if (!inv.unequip(slot)) out.push('Your rod is in your backpack'); continue; }
    if (!isFireItem(it) || slot === 'safe' || slot === 'safe2') continue;
    if (UNLIT[it.id]) { E[slot] = UNLIT[it.id]; out.push(`Your ${it.name.replace(/^lit /, '')} went out`); }
    const now = itemById(E[slot]);
    if (!inv.unequip(slot)) out.push(`${now.name[0].toUpperCase() + now.name.slice(1)} put in your backpack`);
  }
  if (out.length) inv.changed();
  return out.length ? out.join('. ') + '.' : '';
}
