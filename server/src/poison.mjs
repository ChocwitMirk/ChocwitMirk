// Poison on players (S64), as main.js poisonPlayer / updatePoison / curePoison: poison spiders and other earth spells poison
// you half the time they hurt you (a third of the hit, at least 3), and a poison field does 8 more. A poisonous creature's bite
// does too, for the poison on its melee attack (combat.mjs). Every 2 s it takes a
// fading bite (Tibia style: a sixth of what's left, at least 1) but never kills: it stops at 1 health. The Antidote rune and
// an antidote potion cure it (player:cure), and so does dying.
//
//   server `buff {kind: 'poison', secs, name}`   you're poisoned: about `secs` seconds of it left; `secs: 0` when it's over
//   server `hit {from: {nid: 0}, to: {player}, dmg, kind: 'poison'}` each bite
//
//   ctx.poison.creature(C, r, total, session)   poison a creature (venom arrows and bolts; main.js poisonCreature): the same
//                                     fading bites, but these can kill, and then `session` is paid for it
//   ctx.poison.give(session, total)   poison someone (keeps the larger of what they had and this)
//   ctx.poison.left(session)          how much is left

import { sendStats } from './inventory.mjs';
import { reward, tell, whom } from './combat.mjs';
import { safe } from './players.mjs';

const EVERY = 2;   // seconds between bites
const NAME = '☠ Poisoned';
const state = new WeakMap();   // session -> { left, t }

/** main.js updatePoison: one bite of what's left */
export const bite = (left) => Math.max(1, Math.min(left, Math.ceil(left / 6)));
/** about how long what's left lasts, in seconds */
function lasts(left) { let s = 0; for (let l = left; l > 0; l -= bite(l)) s += EVERY; return s; }

export function start(ctx) {
  const tellBuff = (session, left) => session.send({ t: 'buff', kind: 'poison', secs: left > 0 ? lasts(left) : 0, name: NAME });
  function give(session, total) {
    const c = session.character;
    if (!c || session.dead || !(c.hp > 0) || !(total > 0) || safe(session)) return;
    const P = state.get(session) || { left: 0, t: 0 }, was = P.left > 0;
    P.left = Math.max(P.left, Math.round(total)); P.t = Math.min(P.t || EVERY, EVERY);
    state.set(session, P);
    if (!was) session.send({ t: 'sys', kind: 'warn', text: 'You are poisoned. An antidote potion or rune cures it.' });
    tellBuff(session, P.left);
  }
  function cure(session, loud) {
    const P = state.get(session);
    if (!P || P.left <= 0) return false;
    P.left = 0; tellBuff(session, 0);
    if (loud) session.send({ t: 'sys', kind: 'info', text: 'You feel better.' });
    return true;
  }
  const beasts = new Map();   // poisoned creatures -> { left, t, C, by }
  function creature(C, r, total, by) {
    const p = beasts.get(r);
    if (p) { p.left = Math.max(p.left, total); p.by = by; } else beasts.set(r, { left: total, t: EVERY, C, by });
    r.aggro = true;
  }
  ctx.poison = { give, creature, beasts, left: (session) => state.get(session)?.left || 0, cure: (session) => cure(session, true) };
  ctx.on('creature:hit', ({ session, dmg, kind }) => { if (kind === 'earth' && dmg > 0 && Math.random() < 0.5) give(session, Math.max(3, Math.round(dmg / 3))); });
  ctx.on('player:cure', (session) => cure(session, true));
  ctx.on('player:died', (session) => cure(session, false));
}

function biteBeasts(ctx, dt) {
  const { beasts } = ctx.poison;
  for (const [r, p] of beasts) {
    if (r.dead || r.gone || r.friend || r.pet || !p.C.sim.list.includes(r)) { beasts.delete(r); continue; }
    p.t -= dt;
    if (p.t > 0) continue;
    p.t = EVERY;
    const d = bite(p.left), here = [...ctx.players.values()].includes(p.by) && p.by.area === p.C.key;
    p.left -= d;
    const lost = p.C.sim.hit(r, d, r.x, r.z, { element: 'earth', blockArmor: false, ...(here && { by: p.by }) });
    if (p.left <= 0 || r.dead) beasts.delete(r);
    if (!here) continue;                     // whoever shot it has gone: it still hurts, and pays nobody
    if (lost > 0) tell(ctx, p.by, { t: 'hit', from: { player: p.by.character.id }, to: whom(r), dmg: lost, kind: 'poison' });
    if (r.dead) reward(ctx, p.by, r, {});
  }
}

export function tick(ctx) {
  const dt = ctx.tick.dt;
  biteBeasts(ctx, dt);
  for (const session of ctx.players.values()) {
    const P = state.get(session);
    if (!P || P.left <= 0) continue;
    const c = session.character;
    if (!c || session.dead || !(c.hp > 0)) { P.left = 0; continue; }
    P.t -= dt;
    if (P.t > 0) continue;
    P.t = EVERY;
    const d = bite(P.left);
    P.left -= d;
    const took = Math.max(0, Math.min(d, c.hp - 1));   // poison alone never kills
    c.hp -= took;
    session.send({ t: 'hit', from: { nid: 0 }, to: { player: c.id }, dmg: took, kind: 'poison', ...(took ? {} : { miss: true }) });
    sendStats(ctx, session);
    if (P.left <= 0) session.send({ t: 'buff', kind: 'poison', secs: 0, name: NAME });
  }
}
