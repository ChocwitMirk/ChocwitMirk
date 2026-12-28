// Lasting fields on the server (S39): fire, energy and poison fields from runes (app/data/runes.js FIELDS), as in the
// game's updateRunes in main.js. A field lasts its duration (2 minutes). A creature standing in one takes its damage at
// most every 2 seconds, and so does a player (outside a protection zone). Someone else's field only hurts players its maker
// may fight (pvp.mjs). For a player it was laid on or right beside, it counts as the maker's attack, with the marks that
// brings; who walks into one later has only themselves to blame.
// Kills by a field pay its maker, if they are still in the world, through combat's reward().
// Everyone near is told with `field` so their games can draw it, and so is whoever comes near later (L7), with the seconds left.
// Walls (magic wall, wild growth, magic prison): circles nothing walks through for the rune's duration. Creatures get them
// through CreatureSim.blockers; players through ctx.wallAt(), which the movement check (players.mjs) asks. Told as `wall`.
// The Destroy Field and Destroy Magic Wall runes take them away again (clearFields, clearWalls; told as `cleared`).
// All three say how many seconds the thrown stone still flies (`wait`, for each player: L147): it counts at once, but the games show it
// as the stone lands. A field hurts no creature before that (`lands`).
// Wild growth can be cut down (`chop`, L7): three blows, or one with a machete, whoever swings. Poison on players: poison.mjs (S64).

import { reward, bitten, tell, meleeMove } from './combat.mjs';
import { inventoryOf } from './inventory.mjs';

const EVERY = 2;              // seconds between two hurts from fields, per creature or player
const ON = 1.5;               // metres: a field laid this close to a player was meant for them
const SEE = 60;               // metres: players this close are told about a new field

const CUTS = 3;               // blows it takes to cut wild growth down
const CUT_GAP = 0.25;         // seconds between two blows of one player on the same thicket
const CUT_LAG = 1.2;          // metres

const cm = (v) => Math.round(v * 100) / 100;
/** tells everyone near about a field or wall they don't know of yet. Someone still arriving hears once their game is there. */
const NOW = () => 0;   // `wait`: seconds until this player sees the stone land
function show(ctx, area, f, now, wait = NOW) {
  for (const s of ctx.players.values()) {
    if (s.area !== area || !s.pos || s.motion?.first || f.told.has(s) || Math.hypot(s.pos.x - f.x, s.pos.z - f.z) >= SEE) continue;
    f.told.add(s);
    s.send({ ...(f.def ? { t: 'field', kind: f.kind } : { t: 'wall', look: f.look === 'plant' ? 'plant' : 'magic' }), x: cm(f.x), y: cm(f.y), z: cm(f.z), secs: Math.ceil((f.until - now) * 10) / 10, ...(wait(s) > 0 && { wait: cm(wait(s)) }) });
  }
}

// L149: thirty players who fight with runes leave a thousand fields and more. Each list of them therefore has a map of squares (2 m), so
// that a body only looks at the fields round it. `f.n` counts up, so the order is always that of the list.
const CELL = 2, squares = new WeakMap();   // the list of an area -> Map square -> [field]
const cell = (v) => Math.floor(v / CELL), key = (i, j) => i * 65536 + j;   // (the maps are far smaller than that)
let laid = 0;
const squaresOf = (L) => { let S = squares.get(L); if (!S) squares.set(L, S = new Map()); return S; };
function put(L, f) { const S = squaresOf(L), k = key(cell(f.x), cell(f.z)), q = S.get(k); f.n = ++laid; L.push(f); if (q) q.push(f); else S.set(k, [f]); }
/** takes the fields that `gone` picks out of the list; returns them */
function take(L, gone) {
  const out = L.filter(gone);
  if (!out.length) return out;
  const S = squaresOf(L), away = new Set(out);
  let n = 0;
  for (const f of L) if (!away.has(f)) L[n++] = f;
  L.length = n;
  for (const f of out) { const k = key(cell(f.x), cell(f.z)), q = S.get(k); q.splice(q.indexOf(f), 1); if (!q.length) S.delete(k); }
  return out;
}
/** calls each(f) for the fields in the squares within r metres; a little further ones are among them */
function around(L, x, z, r, each) {
  const S = squaresOf(L), i1 = cell(x + r), j0 = cell(z - r), j1 = cell(z + r);
  for (let i = cell(x - r); i <= i1; i++) for (let j = j0; j <= j1; j++) { const q = S.get(key(i, j)); if (q) for (const f of q) each(f); }
}

const fieldsOf = (ctx, area) => { const A = ctx.fields ||= new Map(); let L = A.get(area); if (!L) A.set(area, L = []); return L; };

/** Lays fields on tiles [{ x, z, y? }] at height y, or each at its own. `by` is the session that made them (or null). */
export function addFields(ctx, area, tiles, kind, y, by, wait = NOW) {
  const F = ctx.game['app/data/runes.js'].FIELDS[kind];
  if (!F) return 0;
  const now = ctx.tick.now / 1000, L = fieldsOf(ctx, area);
  const on = new Set();
  for (const [id, s] of ctx.players) if (s !== by && s.area === area && s.pos && Math.abs(s.pos.y - y) < 2 && tiles.some((t) => Math.hypot(s.pos.x - t.x, s.pos.z - t.z) < ON)) on.add(id);
  for (const t of tiles) {
    let old = null;   // a new field replaces one on the same spot, the oldest
    around(L, t.x, t.z, 0.3, (f) => { if (Math.hypot(f.x - t.x, f.z - t.z) < 0.3 && !(old?.n < f.n)) old = f; });
    if (old) take(L, (f) => f === old);
    const f = { x: t.x, y: t.y ?? y, z: t.z, kind, def: F, until: now + F.duration, lands: now + wait(null), by: by ? by.character.id : null, on, told: new Set() };
    put(L, f);
    show(ctx, area, f, now, wait);
  }
  return tiles.length;
}

const wallsOf = (ctx, area) => { const A = ctx.walls ||= new Map(); let L = A.get(area); if (!L) A.set(area, L = []); return L; };

/** Puts up a wall of a wall rune at x, z (ground height y). */
export function addWall(ctx, area, rune, x, y, z, wait = NOW) {
  const now = ctx.tick.now / 1000, w = { x, y, z, r: 0.6, until: now + rune.duration, look: rune.look, hp: rune.look === 'plant' ? CUTS : Infinity, cutAt: new Map(), told: new Set() };
  wallsOf(ctx, area).push(w);
  const C = ctx.creatures && ctx.creatures.get(area);
  if (C) C.sim.blockers.push(w);
  show(ctx, area, w, now, wait);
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
export function clearFields(ctx, area, x, z, r, wait = NOW) {
  const gone = take(fieldsOf(ctx, area), (f) => Math.hypot(f.x - x, f.z - z) <= r), n = gone.length;
  if (n) cleared(ctx, area, gone, { t: 'cleared', what: 'field', x: cm(x), z: cm(z), r }, wait);
  return n;
}
export function clearWalls(ctx, area, x, z, r, wait = NOW) {
  const L = wallsOf(ctx, area), C = ctx.creatures && ctx.creatures.get(area), gone = [];
  for (let i = L.length - 1; i >= 0; i--) {
    if (Math.hypot(L[i].x - x, L[i].z - z) >= r) continue;
    gone.push(L[i]);
    if (C) { const j = C.sim.blockers.indexOf(L[i]); if (j >= 0) C.sim.blockers.splice(j, 1); }
    L.splice(i, 1);
  }
  const n = gone.length;
  if (n) cleared(ctx, area, gone, { t: 'cleared', what: 'wall', x: cm(x), z: cm(z), r }, wait);
  return n;
}
// everyone who was told about one of them hears that it's gone, however far they have walked since
const cleared = (ctx, area, gone, m, wait) => { for (const s of ctx.players.values()) if (s.area === area && gone.some((f) => f.told.has(s))) s.send({ ...m, ...(wait(s) > 0 && { wait: cm(wait(s)) }) }); };

/** `chop`: a blow at the wild growth at x, z (main.js hitWalls): a machete clears it in one cut, anything else takes three */
function chop(session, msg, ctx) {
  if (!session.character || session.dead || !(session.character.hp > 0)) return;
  const P = session.pos, now = ctx.tick.now / 1000, L = ctx.walls?.get(session.area) || [];
  const w = L.find((o) => o.look === 'plant' && o.until > now && Math.hypot(o.x - msg.x, o.z - msg.z) < 0.1);
  if (!w || now - (w.cutAt.get(session.character.id) ?? -1e9) < CUT_GAP) return;
  const weapon = inventoryOf(ctx, session).equipped('weapon'), move = meleeMove(ctx.game, msg.move, weapon, session.character.vocation);
  if (Math.hypot(w.x - P.x, w.z - P.z) > (move.reach || 1.7) + 0.6 + CUT_LAG || Math.abs(w.y - P.y) > 2.5) return;
  w.cutAt.set(session.character.id, now);
  w.hp -= weapon && /machete/.test(weapon.name) ? CUTS : 1;
  if (w.hp <= 0) clearWalls(ctx, session.area, w.x, w.z, 0.1);
}

export const messages = { chop };

export function start(ctx) {
  ctx.wallAt = (area, x, y, z) => wallAt(ctx, area, x, y, z);
  const forget = (session) => { for (const all of [ctx.fields, ctx.walls]) for (const L of all?.values() ?? []) for (const f of L) f.told.delete(session); };
  ctx.on('player:area', forget);      // their game drops what lay in the area they left
  ctx.on('player:leave', forget);
}

export function tick(ctx) {
  const now = ctx.tick.now / 1000;
  if (ctx.tick.n % 10 === 0) for (const all of [ctx.fields, ctx.walls]) for (const [area, L] of all ?? []) {
    if (!L.length) continue;
    let here = 0; for (const s of ctx.players.values()) if (s.area === area) here++;
    for (const f of L) if (f.told.size < here && f.until - now > 0.2) show(ctx, area, f, now);   // (told: only who is in this area)
  }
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
    take(L, (f) => f.until <= now);
    if (!L.length) continue;
    const C = ctx.creatures && ctx.creatures.get(area), met = [];   // [field, creature or player, is it a creature?]
    if (C) for (const r of C.sim.list) {
      if (r.dead || r.friend || r.pet || now < (r.fieldCd || 0)) continue;
      const reach = 0.55 + (r.radius || 0.2) * 0.5;
      around(L, r.x, r.z, reach, (f) => { if (!(f.lands > now) && Math.hypot(r.x - f.x, r.z - f.z) <= reach && Math.abs(r.y - f.y) <= 1) met.push([f, r, true]); });
    }
    for (const s of ctx.players.values()) {
      const P = s.pos;
      if (!s.character || !P || s.area !== area || s.dead || !(s.character.hp > 0) || now < (s.fieldCd || 0)) continue;
      around(L, P.x, P.z, 0.6, (f) => { if (Math.hypot(P.x - f.x, P.z - f.z) < 0.6 && Math.abs(P.y - f.y) < 1) met.push([f, s, false]); });
    }
    met.sort((a, b) => a[0].n - b[0].n || b[2] - a[2]);   // field after field, each first with the creatures and then with the players
    for (const [f, who, wild] of met) {
      if (now < (who.fieldCd || 0) || who.dead) continue;   // another field was first
      if (wild) {
        const r = who;
        r.fieldCd = now + EVERY;
        const maker = f.by != null ? ctx.players.get(f.by) : null;
        C.sim.hit(r, f.def.damage, f.x, f.z, { element: f.def.element, blockArmor: false, ...(maker && { by: maker }) });
        if (r.dead && maker) reward(ctx, maker, r, { kills: [r] });
      } else {
        const s = who, c = s.character, P = s.pos;
        if (!(c.hp > 0) || Math.hypot(P.x - f.x, P.z - f.z) >= 0.6 || Math.abs(P.y - f.y) >= 1) continue;   // died in another one, and was moved
        if (ctx.game['app/game/zones.js'].protectedAt(area, P)) continue;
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
