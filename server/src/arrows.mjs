// Arrows, bolts and small stones after the shot (L4), as in the game's main script (ARROW, arrowLands, arrowInto).
//
//   player `shoot {move, x, z}`   it hit nobody and came down there
//
// 4 in 5 arrows and bolts can be picked up again (a blast never): from the ground where they came down, or out of the creature
// they hit, which drops them when it dies. 7 in 10 small stones fall beside what they hit; one that hit nobody lies where it
// fell. They crumble before anything else when an area is full of dropped things (`shot`, inventory.mjs).
// Also here: is there a wall or rock in the way, and how far the bow was drawn.

import { behind, lately, lull } from './late.mjs';
import { busySince } from './swings.mjs';
import { lay, beside, holds, stickIn } from './spears.mjs';

export const ARROW = { keep: 0.8, inCreature: 10 };
export const STONES_KEPT = 0.7;
export const DRAW = { bow: 1.0, stone: 1.2 };   // seconds to draw a bow or wind up a stone all the way (CHARGE_T)
export const FAR = 90;                          // metres: how far a shot you aim yourself can hit (crosshairPoint)
export const SLOWEST = 26;                       // metres a second: a bow hardly drawn (ARROW_FLY)
const BOLT = 16;                                // the same for the bolt of a wand or rod (fireShot)
const LEAN = 0.35;                              // how steeply an arrow sticks in the ground

export const arrowKept = (ammo) => !!ammo && ammo.fx !== 'blast' && Math.random() < ARROW.keep;
const FLAT = () => [Math.random() * Math.PI * 2, 0];
const lie = (ctx, session, id, at, y, lean = null) => lay(ctx, session.area, id, 0, at, y, lean);

/** it came down at `at` and hit nobody. In deep water it is gone. Returns the function that shows it, as dropAt */
export function comesDown(ctx, session, id, at) {
  const P = session.pos;
  if (at.x === undefined || at.z === undefined || Math.hypot(at.x - P.x, at.z - P.z) > FAR * 1.5) return;
  const { world } = ctx.world.get(session.area), ground = ctx.world.heightAt(session.area, at.x, at.z), water = world.waterAt?.(at.x, at.z, P.y);
  if (ground === null || (Number.isFinite(water) && water - ground >= 0.5)) return;
  return lie(ctx, session, id, at, P.y, ctx.game['app/data/ammo.js'].AMMO_BY_ID.has(id) ? [Math.atan2(at.x - P.x, at.z - P.z), LEAN] : null);
}

/** an arrow or bolt reached r. `stuck`: it stays in it (the page shows it there). `lands()` writes down where it is, in the same
 *  save that takes it from the quiver, so it is never lost or doubled (L25) */
export function arrowReached(ctx, session, ammo, r, hit) {
  if (!arrowKept(ammo)) return {};
  if (!hit) return { lands: () => lie(ctx, session, ammo.id, beside(r, 0.7 + Math.random() * 0.6), r.y, [Math.atan2(r.x - session.pos.x, r.z - session.pos.z), LEAN]) };
  if (r.dead) return { lands: () => lie(ctx, session, ammo.id, beside(r, (r.radius || 0.4) + 0.2), r.y, FLAT()) };
  if (r.player || r.asleep || !holds(r, true, ARROW.inCreature)) return {};
  return { stuck: true, lands: () => stickIn(ctx, r, session.area, { id: ammo.id, shot: true }) };
}
export function stoneReached(ctx, session, id, r) {
  return Math.random() < STONES_KEPT ? lie(ctx, session, id, beside(r, 0.3 + Math.random() * 0.5), r.y) : null;
}

const rules = (ctx) => ctx.game['app/sim/combat-rules.js'], hiddenIn = (ctx, area) => (a, b) => ctx.world.hidden(area, a, b);
/** Nothing between you and r that stops a shot (clearShot in the game's combat-rules.js). L78: the page says so when the shot lands, and
 *  by then either of you may have run behind something: it also counts from where you let it fly, and at where r was on your screen.
 *  `slowest`: metres a second */
export const clearShot = (ctx, session, r, slowest = SLOWEST) => everClear(ctx, session, r, slowest, rules(ctx).clearShot);
/** the same for wands, rods, attack spells and runes (MAGIC_STOPS_AT_WALLS in combat-rules.js switches it off) */
export const boltReaches = (ctx, session, r) => everClear(ctx, session, r, BOLT, rules(ctx).boltReaches);
function everClear(ctx, session, r, slowest, clear) {
  const P = session.pos, now = Date.now() / 1000, hid = hiddenIn(ctx, session.area);
  if (clear(hid, P, r)) return true;
  const then = lately(session, P, now, Math.min(1, Math.hypot(r.x - P.x, r.z - P.z) / slowest)).pop(), spots = [r, ...lately(r, r, now, behind(session, r))];
  return (then ? [P, then] : [P]).some((p) => spots.some((q) => (p !== P || q !== r) && clear(hid, p, { x: q.x, y: q.y, z: q.z, height: r.height, radius: r.radius, player: r.player })));
}
/** no closed wall between where a wave, a blast or a field starts (from) and r */
export const blastReaches = (ctx, area, from, r) => rules(ctx).blastReaches(hiddenIn(ctx, area), ctx.world.get(area).world, from, r);
export const IN_THE_WAY = 'Something is in the way. Move until nothing is between you.';

/** L73: r is too far up or down for a shot of `far` metres that you didn't aim an arrow at yourself. 6 m is as far as the page looks for
 *  a target of its own; what is under the crosshair may be higher, as long as it is near enough (+ 1: you aim at any part of it, from your eyes) and in sight */
export function tooSteep(ctx, session, r, dist, far) {
  const rise = Math.abs(r.y - session.pos.y);
  return rise > 6 && (Math.hypot(dist, rise) - (r.radius || 0.2) > far + 1 || !clearShot(ctx, session, r));
}

/**
 * How far this shot was drawn (0 to 1), or null when it comes too soon. The page tells of a shot when it lands, and a far one
 * lands later than a near one, so two may come together after a pause; over time nobody shoots faster than drawing allows.
 */
export function drawn(session, now, { cd, draw = 0, want = 0.6 }) {
  const full = (cd + draw) * 0.85, free = busySince(session);
  const from = Math.max(free, now - 2 * full - lull(session)), spare = now - from;
  if (spare < cd * 0.85) return null;
  const power = draw ? Math.max(0, Math.min(1, want, (spare / 0.85 - cd) / draw)) : 1;
  session.shotFree = from + (cd + power * draw) * 0.85;
  session.lastShot = session.lastDrawn = now;
  return power;
}
