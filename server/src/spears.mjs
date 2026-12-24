// Thrown spears (L2), as in the game's main script (SPEAR, throwSpear, updateSpears, stickSpear, dropStuckSpears).
//
//   player `attack {target, kind: 'ranged', move: 'spearThrow', power?}`   a spear they threw reached that creature or player
//   player `shoot {move: 'spearThrow', x, z}`                              it came down there instead
//
// The spear leaves their hand and the next one from the backpack takes its place. In a creature it stays until the creature
// dies (or goes), then it falls beside it; anywhere else it lies on the ground for anyone to take. Throws 1 and 2 never break
// it, each of throws 3 to 9 may, and the 10th always does: `wear`, the throws so far, goes with the spear (L.spearWear in the
// backpack, `wear` on the ground). power (0 to 1): how far it was wound up; never more than there was time for.
// The numbers are the game's; test/spears.test.mjs fails if they change there.

import { inventoryOf, change, dropAt, dropUnseen } from './inventory.mjs';
import { reward, tell, whom } from './combat.mjs';
import { clearShot, tooSteep } from './arrows.mjs';
import { early, seen } from './late.mjs';
import { busySince, weaponKind } from './swings.mjs';

export const SPEAR = { minThrows: 3, maxThrows: 10, breakHi: 0.34, breakLo: 0.06, speed: [11, 25] };
export const WIND_UP = 1.1;     // seconds to wind up all the way (CHARGE_T.spear)
const G = 9.8, HITS = 75, SLACK = 2, STUCK = 6;   // gravity on a thrown spear; its best hit chance; metres for lag; spears in one creature
const LEAN = 0.6;               // radians: how steeply one sticks in the ground
const known = new WeakMap();    // ctx -> Map of the creatures with spears or arrows in them -> their area

export const isSpear = (w) => !!w && w.weaponType === 'distance' && /spear/.test(w.name);
export const breakChance = (skill) => SPEAR.breakHi - (SPEAR.breakHi - SPEAR.breakLo) * Math.max(0, Math.min(1, (skill - 10) / 90));

/** remember how often a spear that goes back in the backpack was thrown (main.js putSpearWear) */
export function putWear(L, id, n) {
  if (!(n > 0)) return;
  const pool = (L.spearWear ||= {})[id] ||= [];
  pool.push(n); if (pool.length > 40) pool.shift();
}

/** r: what it reached, or null and it came down at `at` */
export function throwSpear(ctx, session, msg, { r = null, C = null, at = null }) {
  const inv = inventoryOf(ctx, session), w = inv.equipped('weapon'), L = inv.L, P = session.pos, now = ctx.tick.now / 1000;
  const { SHOTS, MOVES } = ctx.game['app/data/attacks.js'], cd = SHOTS.throw.cd;
  if (!isSpear(w) || weaponKind(ctx.game, session.character.vocation, w) !== 'spear') return;
  const from = Math.max(busySince(session), now - cd / 2 - WIND_UP - early(session)), since = now - from;   // a little may be saved up (late.mjs)
  if (since < cd * 0.85) return;
  const power = Math.max(0, Math.min(1, msg.power ?? 0.6, (since - cd / 2) / WIND_UP));
  const speed = SPEAR.speed[0] + (SPEAR.speed[1] - SPEAR.speed[0]) * power, reach = Math.max(SHOTS.throw.range, speed * speed / G) + SLACK;
  const to = r || at, there = r ? seen(session, r, now) : at, dist = to ? Math.hypot(there.x - P.x, there.z - P.z) : Infinity;
  if (dist - (r?.radius || 0) > reach || (r && tooSteep(ctx, session, r, dist, SHOTS.throw.range + 6 + SLACK))) return;   // + 6: throwSpear in main.js
  if (r && !clearShot(ctx, session, r, SPEAR.speed[0])) return session.send({ t: 'sys', kind: 'warn', text: 'Something is in the way. Move until nothing is between you.' });
  session.lastShot = from + Math.max(cd * 0.85, cd / 2 + power * WIND_UP);

  const { rollDamage, hitChance, triesFor } = ctx.game['app/data/ammo.js'], skill = L.skills?.distance || 10;
  const dmg = Math.max(1, Math.round(rollDamage(inv.level, skill, (w.attack || 20) * SHOTS.throw.mul) * ctx.game['app/sim/combat-rules.js'].pointPower(L.attackSkill) * (0.55 + 0.45 * power) * (MOVES.spearThrow.heavy && power >= 1 ? 1.15 : 1)));
  const wear = (L.spearWear?.[w.id]?.[0] || 0) + 1, breaks = wear >= SPEAR.maxThrows || (wear >= SPEAR.minThrows && Math.random() < breakChance(skill));
  const hits = !!r && Math.random() * 100 < hitChance(skill, dist, HITS);
  let lost = 0, stuck = false;
  if (hits) {
    lost = C.sim.hit(r, dmg, P.x, P.z, { element: 'physical', blockArmor: true, by: session });
    stuck = !breaks && !r.dead && !r.player && !r.asleep && holds(r, false, STUCK);
  } else if (r) r.aggro = true;

  // where it lies: beside what it hit, wide of what it missed, or where it came down
  const show = change(ctx, [session], () => {
    const pool = L.spearWear?.[w.id]; if (pool?.length) pool.shift();
    delete L.equip.weapon;
    const next = inv.bagIndex(w.id); if (next >= 0) inv.equipFromBag(next);
    inv.changed();
  }, () => {
    if (breaks) return null;
    return stuck ? stickIn(ctx, r, session.area, { id: w.id, wear }) : lay(ctx, session.area, w.id, wear, r ? beside(r, hits ? (r.radius || 0.4) + 0.2 : 0.8 + Math.random() * 0.6) : at, r ? r.y : P.y, hits ? null : [Math.atan2(to.x - P.x, to.z - P.z), LEAN]);
  });
  show?.();
  if (breaks) session.send({ t: 'sys', kind: 'note', text: `Your ${w.name} broke (after ${wear} throw${wear > 1 ? 's' : ''}).` });
  if (!r) return;
  tell(ctx, session, { t: 'hit', from: { player: session.character.id }, to: whom(r), dmg: lost, kind: 'ranged', ...(lost ? {} : { miss: true }), ...(stuck && { stuck: w.id }) });
  if (hits) reward(ctx, session, r, { skill: 'distance', tries: triesFor(lost > 0) });
}

/** has it room for one more spear, or arrow (`shot`)? */
export const holds = (r, shot, most) => (r.stuck?.filter((s) => !s.shot === !shot).length || 0) < most;
/** A spear or arrow stays in a creature: { id, wear?, shot? }. Creatures aren't kept when the server stops, so it is written down
 *  as lying there, and nobody sees that one: fall() puts another in its place. A server that dies finds it on the ground (L25).
 *  Returns a function, as dropAt: call it once the save has worked */
export function stickIn(ctx, r, area, it) {
  it.row = dropUnseen(ctx, area, it.id, 1, ...spot(ctx, area, it.wear, r, r.y));
  return () => { (r.stuck ||= []).push(it); known.get(ctx).set(r, area); };
}
export const beside = (r, d) => { const a = Math.random() * Math.PI * 2; return { x: r.x + Math.cos(a) * d, z: r.z + Math.sin(a) * d }; };
/** put a spear (or an arrow, with wear 0) on the ground there, on deep water it floats, as dropAt; lean: [yaw, pitch] when it sticks in the ground */
export function lay(ctx, area, id, wear, { x, z }, y, lean) {
  return dropAt(ctx, area, id, 1, ...spot(ctx, area, wear, { x, z }, y, lean));
}
function spot(ctx, area, wear, { x, z }, y, lean) {
  const { world } = ctx.world.get(area), ground = ctx.world.heightAt(area, x, z, y + 1) ?? ctx.world.heightAt(area, x, z) ?? y;
  const water = world.waterAt?.(x, z, y), deep = Number.isFinite(water) && water - ground >= 0.7;
  return [{ x, y: deep ? water - 0.03 : ground, z }, { ...(wear ? { wear } : { shot: 1 }), ...(lean && !deep && { lean }) }];
}
/** the spears and arrows in a creature fall beside it */
function fall(ctx, r, area) {
  const stuck = r.stuck || [];
  r.stuck = null;
  const shows = ctx.db.transaction(() => stuck.map((s) => {
    if (s.row) ctx.db.worldObjects.remove(s.row);
    return lay(ctx, area, s.id, s.wear || 0, beside(r, (r.radius || 0.4) + 0.25), r.y, s.shot ? [Math.random() * Math.PI * 2, 0] : null);
  }));
  for (const show of shows) show();
}

export function start(ctx) { known.set(ctx, new Map()); }
export function tick(ctx) {
  const stuck = known.get(ctx);
  for (const [r, area] of stuck) if (r.dead || !ctx.creatures.get(area)?.sim.list.includes(r)) { stuck.delete(r); fall(ctx, r, area); }
}
/** the server is closing: creatures aren't kept, spears are */
export function stop(ctx) {
  const stuck = known.get(ctx);
  for (const [r, area] of stuck || []) fall(ctx, r, area);
  stuck?.clear();
}
