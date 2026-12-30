// L192: raiders for tests about what they stole. Left to themselves they pass the chest by, fight you first, or are home with the loot before
// the test looks. That they walk up to the chest and take something is tested in raids.test.mjs ("goblins steal from the chest").

/** the raiders stay where they are: they go for nothing and carry nothing home */
export function hold(raiders) {
  for (const r of raiders) { r.toChest ??= r.objective; r.objective = () => null; }
}

/** a raider that is held is put beside the chest and takes something, just as when it has walked there. `chest`: ctx.raids.chest(session) */
export function rob(r, { x, y, z }) {
  Object.assign(r, { x: x + 0.6, y, z, bumped: null, breach: null, shut: false, way: null, wayTo: { x, z }, wayT: 1, again: false, giveUp: null, stuckN: 0 });   // it has arrived: no way to look for
  r.toChest(r, null, 0.05).onHit(r);     // (null: it sees nobody to fight)
  if (!r.carrying) throw new Error('it took nothing');
  return r.carrying;
}

/** a raider put somewhere else that finds its way anew from there (L199). Otherwise it first walks all the way back to the next stretch of its old one */
export function putAt(r, { x, y, z }) {
  Object.assign(r, { x, y, z, bumped: null, breach: null, shut: false, way: null, wayTo: null, wayT: 0, again: false, detour: null, wayOut: null, giveUp: null, stuckN: 0, huntX: undefined, huntZ: undefined });
}
