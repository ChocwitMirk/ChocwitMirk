// Lava on the server (S36 gap), as the game's main script has it since v0.7.296 (hazardAt, updateHazards): a map's zone
// markers set to lava burn about a third of your health every quarter second, so you're dead in under a second. Online the
// server owns your health, so the game's own lava can't hurt you there; this does. The hit goes through combat's bitten()
// (no armour, no shield), so a death in lava is an ordinary death with its usual losses.
//
// Swamp water and tar slow you in the game. The server only checks a top speed, so a slower player needs nothing here
// (a cheat that ignores the slowdown isn't stopped yet).

import { bitten } from './combat.mjs';
import { maxHp } from './characters.mjs';

const EVERY = 250, CUT = 0.34;   // ms between burns, share of your health each time (main.js updateHazards)
const near = { lava: 0.5, swamp: 0.45 };

/** the hazard zone at a point, or null (main.js hazardAt; ground(x, z) is the land's height there) */
export function hazardAt(list, P, ground) {
  for (const h of list || []) {
    if (h.path) {   // a stream: a ribbon along its points
      if (Math.hypot(P.x - h.x, P.z - h.z) > h.r + h.w) continue;
      const Q = h.path;
      for (let k = 1; k < Q.length; k++) {
        const ax = Q[k - 1][0], az = Q[k - 1][2], vx = Q[k][0] - ax, vz = Q[k][2] - az, t = Math.max(0, Math.min(1, ((P.x - ax) * vx + (P.z - az) * vz) / (vx * vx + vz * vz || 1)));
        if (Math.hypot(P.x - ax - t * vx, P.z - az - t * vz) < h.w / 2 && P.y < ground(P.x, P.z) + 0.6) return h;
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
    if (now - (s.lavaWarned || 0) > 3000) { s.lavaWarned = now; s.send({ t: 'sys', kind: 'warn', text: 'LAVA!' }); }
    bitten(ctx, { session: s, dmg: Math.ceil(maxHp(c, ctx) * CUT), kind: 'lava', creature: { nid: 0, x: P.x, y: P.y, z: P.z, def: { name: 'lava' } } });
  }
}
