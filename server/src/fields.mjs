// Lasting fields on the server (S39): fire, energy and poison fields from runes (app/data/runes.js FIELDS), as in the
// game's updateRunes in main.js. A field lasts its duration (2 minutes). A creature standing in one takes its damage at
// most every 2 seconds, and so does a player (outside a protection zone), whoever made the field.
// Kills by a field pay its maker, if they are still in the world, through combat's reward().
// Other players in the area are told with `field` so their games can draw it.
// Not yet: walls (magic wall, wild growth) that block movement, and poison on players.

import { reward, bitten } from './combat.mjs';

const EVERY = 2;              // seconds between two hurts from fields, per creature or player
const SEE = 60;               // metres: players this close are told about a new field

const fieldsOf = (ctx, area) => { const A = ctx.fields ||= new Map(); let L = A.get(area); if (!L) A.set(area, L = []); return L; };

/** Lays fields on tiles [{ x, z }] at height y. `by` is the session that made them (or null). */
export function addFields(ctx, area, tiles, kind, y, by) {
  const F = ctx.game['app/data/runes.js'].FIELDS[kind];
  if (!F) return 0;
  const now = ctx.tick.now / 1000, L = fieldsOf(ctx, area);
  for (const t of tiles) {
    const old = L.findIndex((f) => Math.hypot(f.x - t.x, f.z - t.z) < 0.3);   // a new field replaces one on the same spot
    if (old >= 0) L.splice(old, 1);
    const f = { x: t.x, y, z: t.z, kind, def: F, until: now + F.duration, by: by ? by.character.id : null };
    L.push(f);
    const m = { t: 'field', kind, x: Math.round(f.x * 100) / 100, y: Math.round(y * 100) / 100, z: Math.round(f.z * 100) / 100, secs: F.duration };
    for (const s of ctx.players.values()) if (s.area === area && s.pos && Math.hypot(s.pos.x - f.x, s.pos.z - f.z) < SEE) s.send(m);
  }
  return tiles.length;
}

export function tick(ctx) {
  if (!ctx.fields) return;
  const now = ctx.tick.now / 1000;
  for (const [area, L] of ctx.fields) {
    for (let i = L.length - 1; i >= 0; i--) if (L[i].until <= now) L.splice(i, 1);
    if (!L.length) continue;
    const C = ctx.creatures && ctx.creatures.get(area);
    for (const f of L) {
      if (C) for (const r of C.sim.list) {
        if (r.dead || r.friend || r.pet || now < (r.fieldCd || 0)) continue;
        if (Math.hypot(r.x - f.x, r.z - f.z) > 0.55 + (r.radius || 0.2) * 0.5 || Math.abs(r.y - f.y) > 1) continue;
        r.fieldCd = now + EVERY;
        const maker = f.by != null ? ctx.players.get(f.by) : null;
        C.sim.hit(r, f.def.damage, f.x, f.z, { element: f.def.element, blockArmor: false, ...(maker && { by: maker }) });
        if (r.dead && maker) reward(ctx, maker, r, { kills: [r] });
      }
      for (const s of ctx.players.values()) {
        const c = s.character, P = s.pos;
        if (!c || !P || s.area !== area || s.dead || !(c.hp > 0) || now < (s.fieldCd || 0)) continue;
        if (Math.hypot(P.x - f.x, P.z - f.z) >= 0.6 || Math.abs(P.y - f.y) >= 1) continue;
        if (ctx.world.inSafeZone && ctx.world.inSafeZone(area, P.x, P.z)) continue;
        s.fieldCd = now + EVERY;
        bitten(ctx, { session: s, dmg: f.def.damage, kind: f.def.element, creature: { nid: 0, x: f.x, y: f.y, z: f.z, def: { name: `a ${f.kind} field` } } });
      }
    }
  }
}
