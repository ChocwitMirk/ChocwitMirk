// Raids come to homes on Settler's Isle only (Q3): what a test needs to have one there.
import { change, inventoryOf } from '../src/inventory.mjs';

export const ISLE = 'homestead';
/** raids are switched off in the game for now (P6): a test about them switches them on for itself */
export const raidsOn = (game) => { game['app/game/raids.js'].RAID_CONFIG.on = true; };

/** put a raider beside the chest. It was on its way already, so it forgets where it was going, or it turns round and walks off (L192, L248) */
export const besideChest = (r, at) => Object.assign(r, { x: at.x + 0.6, y: at.y, z: at.z, bumped: null, breach: null, way: null, wayTo: null, wayT: 0, detour: null, giveUp: null, stuckN: 0, aggro: false });
/** a step for a waiting loop: whoever carries nothing is put beside the chest now and then, less and less often. On a busy computer a blow
 *  can take longer than the time between. thieves: a function, since raiders come and go */
export function keepAtChest(at, thieves) {
  let placed = 0, every = 2000;
  return () => {
    if (Date.now() - placed <= every) return;
    const idle = thieves().filter((r) => !r.carrying && !r.dead);
    if (idle.length) { placed = Date.now(); every *= 1.5; for (const r of idle) besideChest(r, at); }
  };
}

/** this character sailed for the Mainland and finished A Home of Your Own */
export function settle(ctx, session) {
  raidsOn(ctx.game);
  change(ctx, [session], () => { const inv = inventoryOf(ctx, session); inv.data.leftTutorial = inv.data.mainlandReached = true; inv.L.homeQuest = { ...inv.L.homeQuest, step: 6 }; inv.changed(); });
}

/** a flat, dry spot on Settler's Isle with room for a foundation or two at z + 4 */
export function plot(ctx) {
  const w = ctx.world.get(ISLE).world;
  for (let i = 0; i < 400; i++) {
    const x = -60 + (i % 20) * 6, z = -40 + Math.floor(i / 20) * 6, s = ctx.world.standSpot(ISLE, x, z), round = [-1.6, 1.5, 4.6].flatMap((a) => [2.4, 4, 5.6].map((b) => [s.x + a, s.z + b])), h = round.map((q) => w.terrainHeight(...q));
    if (Math.hypot(s.x + 7.5, s.z - 12) < 24) continue;      // not round the house chest
    if (Math.hypot(s.x - x, s.z - z) < 1 && round.every(([a, b], k) => !w.isDeepWater(a, b) && !(h[k] < (w.waterAt?.(a, b) ?? -1e9) + 0.3)) && Math.max(...h) - Math.min(...h) < 0.25) return s;
  }
  throw new Error('nowhere to build on Settler\'s Isle');
}
