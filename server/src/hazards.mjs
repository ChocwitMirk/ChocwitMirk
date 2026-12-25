// Lava on the server (S36 gap), as the game's main script has it since v0.7.296 (hazardAt, updateHazards): a map's zone
// markers set to lava burn about a third of your health every quarter second, so you're dead in under a second. Online the
// server owns your health, so the game's own lava can't hurt you there; this does. The hit goes through combat's bitten()
// (no armour, no shield), so a death in lava is an ordinary death with its usual losses.
//
// Swamp water and tar slow you in the game (main.js: 0.55 and 0.4 of your speed). The movement check takes that off your
// top speed where you wade (S57: players.mjs asks ctx.slowAt), so a cheat that ignores the slowdown is stopped too.

import { bitten } from './combat.mjs';
import { maxHp } from './characters.mjs';

const EVERY = 250, CUT = 0.34;   // ms between burns, share of your health each time (main.js updateHazards)
const near = { lava: 0.5, swamp: 0.45 };
export const SLOW = { swamp: 0.55, tar: 0.4 };   // main.js: the share of your speed left in each

/** the hazard zone at a point, or null (main.js hazardAt; ground(x, z) is the land's height there) */
export function hazardAt(list, P, ground) {
  for (const h of list || []) {
    if (h.path) {   // a stream: a ribbon along its points
      if (Math.hypot(P.x - h.x, P.z - h.z) > h.r + h.w) continue;
      const Q = h.path;
      for (let k = 1; k < Q.length; k++) {
        const ax = Q[k - 1][0], az = Q[k - 1][2], vx = Q[k][0] - ax, vz = Q[k][2] - az, t = Math.max(0, Math.min(1, ((P.x - ax) * vx + (P.z - az) * vz) / (vx * vx + vz * vz || 1)));
        if (Math.hypot(P.x - ax - t * vx, P.z - az - t * vz) >= h.w / 2) continue;
        const g = ground(P.x, P.z);
        if (P.y < g + 0.6 && P.y > g - 3) return h;   // F90: not in a cave below it
      }
      continue;
    }
    const top = h.level + (near[h.kind] ?? 1.0);
    if (h.poly) {   // inside the outline
      if (Math.hypot(P.x - h.x, P.z - h.z) > h.r + 1 || P.y > top || P.y < h.level - 3) continue;
      let inside = false; const Q = h.poly;
      for (let a = 0, b = Q.length - 1; a < Q.length; b = a++) if ((Q[a][1] > P.z) !== (Q[b][1] > P.z) && P.x < (Q[b][0] - Q[a][0]) * (P.z - Q[a][1]) / (Q[b][1] - Q[a][1]) + Q[a][0]) inside = !inside;
      if (inside) return h;
      continue;
    }
    if (Math.hypot(P.x - h.x, P.z - h.z) < h.r && P.y < top && P.y > h.level - 3) return h;
  }
  return null;
}

/** Where the things of someone who died at `at` come to rest (L48): straight down on the ground or whatever is there, on the
 *  water if there is any, and from lava or deep water (L55) to the nearest edge or shore (the game's app/game/lava-edge.js).
 *  `washed`: they came ashore somewhere else. */
export function restsAt(ctx, area, at) {
  const { world, meta } = ctx.world.get(area), top = world.surfaceAt(at.x, at.z, at.y + 0.5), P = { x: at.x, y: at.y, z: at.z };
  if (top.src?.tag === 'trunk') return ctx.world.standSpot(area, at.x, at.z, { maxR: 5 });   // not up in a tree
  if (top.h > -1e3) P.y = top.h;
  const sea = world.waterAt?.(P.x, P.z, P.y);
  if (sea !== undefined && P.y < sea) P.y = Math.max(P.y, Math.min(at.y, sea));   // it floats
  const { lavaEdge, shore } = ctx.game['app/game/lava-edge.js'], beach = shore(world, area, P), list = meta?.hazards;
  if (beach) return { ...beach, washed: true };
  if (!list?.length) return P;
  return lavaEdge(world, area, P, (p) => hazardAt(list, p, (x, z) => world.terrainHeight(x, z))?.kind === 'lava') ?? P;
}

/** how much of your speed is left at P: 1 on dry land, less in swamp water or tar */
export function slowAt(ctx, area, P) {
  const a = ctx.world.areas.get(area), list = a?.meta?.hazards;
  if (!list || !list.length || !P) return 1;
  const h = hazardAt(list, P, (x, z) => a.world.terrainHeight(x, z));
  return (h && SLOW[h.kind]) || 1;
}
export function start(ctx) { ctx.slowAt = (area, P) => slowAt(ctx, area, P); }

export function tick(ctx) {
  const now = Date.now();
  for (const s of ctx.players.values()) {
    const c = s.character, P = s.pos;
    if (!c || !P || s.dead || !(c.hp > 0) || now < (s.lavaAt || 0)) continue;
    const a = ctx.world.areas.get(s.area), list = a?.meta?.hazards;
    if (!list || !list.length) continue;
    const h = hazardAt(list, P, (x, z) => a.world.terrainHeight(x, z));
    if (!h || h.kind !== 'lava') continue;
    s.lavaAt = now + EVERY;
    if (now - (s.lavaWarned || 0) > 3000) { s.lavaWarned = now; s.send({ t: 'sys', kind: 'warn', text: 'LAVA! Get out of it!' }); }
    bitten(ctx, { session: s, dmg: Math.ceil(maxHp(c, ctx) * CUT), kind: 'lava', creature: { nid: 0, x: P.x, y: P.y, z: P.z, def: { name: 'lava' } } });
  }
}
