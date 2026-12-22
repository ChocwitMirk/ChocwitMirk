// Lasting fields on the server (S39): fire, energy and poison fields from runes (app/data/runes.js FIELDS), as in the
// game's updateRunes in main.js. A field lasts its duration (2 minutes). A creature standing in one takes its damage at
// most every 2 seconds, and so does a player (outside a protection zone). Someone else's field only hurts players its maker
// may fight (pvp.mjs). For a player it was laid on or right beside, it counts as the maker's attack, with the marks that
// brings; who walks into one later has only themselves to blame.
// Kills by a field pay its maker, if they are still in the world, through combat's reward().
// Other players in the area are told with `field` so their games can draw it.
// Walls (magic wall, wild growth, magic prison): circles nothing walks through for the rune's duration. Creatures get them
// through CreatureSim.blockers; players through ctx.wallAt(), which the movement check (players.mjs) asks. Told as `wall`.
// The Destroy Field and Destroy Magic Wall runes take them away again (clearFields, clearWalls; told as `cleared`).
// Not yet: wild growth being cut down (3 hits in the game). Poison on players: poison.mjs (S64).

import { reward, bitten, tell } from './combat.mjs';

const EVERY = 2;              // seconds between two hurts from fields, per creature or player
const ON = 1.5;               // metres: a field laid this close to a player was meant for them
const SEE = 60;               // metres: players this close are told about a new field

const fieldsOf = (ctx, area) => { const A = ctx.fields ||= new Map(); let L = A.get(area); if (!L) A.set(area, L = []); return L; };

/** Lays fields on tiles [{ x, z }] at height y. `by` is the session that made them (or null). */
export function addFields(ctx, area, tiles, kind, y, by) {
  const F = ctx.game['app/data/runes.js'].FIELDS[kind];
  if (!F) return 0;
  const now = ctx.tick.now / 1000, L = fieldsOf(ctx, area);
  const on = new Set();
  for (const [id, s] of ctx.players) if (s !== by && s.area === area && s.pos && Math.abs(s.pos.y - y) < 2 && tiles.some((t) => Math.hypot(s.pos.x - t.x, s.pos.z - t.z) < ON)) on.add(id);
  for (const t of tiles) {
    const old = L.findIndex((f) => Math.hypot(f.x - t.x, f.z - t.z) < 0.3);   // a new field replaces one on the same spot
    if (old >= 0) L.splice(old, 1);
    const f = { x: t.x, y, z: t.z, kind, def: F, until: now + F.duration, by: by ? by.character.id : null, on };
    L.push(f);
    const m = { t: 'field', kind, x: Math.round(f.x * 100) / 100, y: Math.round(y * 100) / 100, z: Math.round(f.z * 100) / 100, secs: F.duration };
    for (const s of ctx.players.values()) if (s.area === area && s.pos && Math.hypot(s.pos.x - f.x, s.pos.z - f.z) < SEE) s.send(m);
  }
  return tiles.length;
}

const wallsOf = (ctx, area) => { const A = ctx.walls ||= new Map(); let L = A.get(area); if (!L) A.set(area, L = []); return L; };

/** Puts up a wall of a wall rune at x, z (ground height y). */
export function addWall(ctx, area, rune, x, y, z) {
  const now = ctx.tick.now / 1000, w = { x, y, z, r: 0.6, until: now + rune.duration, look: rune.look };
  wallsOf(ctx, area).push(w);
  const C = ctx.creatures && ctx.creatures.get(area);
  if (C) C.sim.blockers.push(w);
  const m = { t: 'wall', look: rune.look === 'plant' ? 'plant' : 'magic', x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, z: Math.round(z * 100) / 100, secs: rune.duration };
  for (const s of ctx.players.values()) if (s.area === area && s.pos && Math.hypot(s.pos.x - x, s.pos.z - z) < SEE) s.send(m);
  return w;
}

/** the wall a body standing at x, y, z would be inside, or null (the game pushes you out of walls: updateWalls) */
export function wallAt(ctx, area, x, y, z) {
  const L = ctx.walls && ctx.walls.get(area);
  if (!L) return null;
  const now = ctx.tick.now / 1000;
  for (const w of L) if (w.until > now && Math.hypot(x - w.x, z - w.z) < w.r + 0.3 && Math.abs(y - w.y) < 1.9) return w;
  return null;
}

/** the Destroy Field and Destroy Magic Wall runes (main.js clearFields, clearWalls): how many went. Everyone near is told
 *  with `cleared` so their games take them away too. */
export function clearFields(ctx, area, x, z, r) {
  const L = fieldsOf(ctx, area), n0 = L.length;
  for (let i = L.length - 1; i >= 0; i--) if (Math.hypot(L[i].x - x, L[i].z - z) <= r) L.splice(i, 1);
  const n = n0 - L.length;
  if (n) told(ctx, area, { t: 'cleared', what: 'field', x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r });
  return n;
}
export function clearWalls(ctx, area, x, z, r) {
  const L = wallsOf(ctx, area), C = ctx.creatures && ctx.creatures.get(area), n0 = L.length;
  for (let i = L.length - 1; i >= 0; i--) {
    if (Math.hypot(L[i].x - x, L[i].z - z) >= r) continue;
    if (C) { const j = C.sim.blockers.indexOf(L[i]); if (j >= 0) C.sim.blockers.splice(j, 1); }
    L.splice(i, 1);
  }
  const n = n0 - L.length;
  if (n) told(ctx, area, { t: 'cleared', what: 'wall', x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r });
  return n;
}
const told = (ctx, area, m) => { for (const s of ctx.players.values()) if (s.area === area && s.pos && Math.hypot(s.pos.x - m.x, s.pos.z - m.z) < SEE) s.send(m); };

export function start(ctx) {
  ctx.wallAt = (area, x, y, z) => wallAt(ctx, area, x, y, z);
}

export function tick(ctx) {
  const now = ctx.tick.now / 1000;
  if (ctx.walls) for (const [area, L] of ctx.walls) {
    if (!L.some((w) => w.until <= now)) continue;
    const C = ctx.creatures && ctx.creatures.get(area);
    for (let i = L.length - 1; i >= 0; i--) {
      if (L[i].until > now) continue;
      if (C) { const j = C.sim.blockers.indexOf(L[i]); if (j >= 0) C.sim.blockers.splice(j, 1); }
      L.splice(i, 1);
    }
  }
  if (!ctx.fields) return;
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
        const maker = f.by !== null && f.by !== c.id && ctx.pvp ? ctx.players.get(f.by) : null;
        if (f.by !== null && f.by !== c.id && ctx.pvp && (!maker || ctx.pvp.spared(maker, s))) continue;
        s.fieldCd = now + EVERY;
        if (maker && C && f.on.has(c.id)) {
          const lost = C.sim.hit(ctx.pvp.standIn(s), f.def.damage, f.x, f.z, { element: f.def.element, blockArmor: false, by: maker });
          tell(ctx, maker, { t: 'hit', from: { player: f.by }, to: { player: c.id }, dmg: lost, kind: 'rune' });
          continue;
        }
        bitten(ctx, { session: s, dmg: f.def.damage, kind: f.def.element, creature: { nid: 0, x: f.x, y: f.y, z: f.z, def: { name: `a ${f.kind} field` } } });
        if (f.kind === 'poison') ctx.poison?.give(s, 8);   // main.js: a poison field poisons you too (S64)
      }
    }
  }
}
