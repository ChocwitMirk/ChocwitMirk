// S23: fighting on the server. Creatures' bites (creature:hit from S21) lose your hit points after armour and shield, by
// the game's own formula (app/sim/combat-rules.js). Your melee blows (`attack`) are checked here (alive, near enough, not
// too fast, a real move) and their damage is rolled here with the game's formula, then dealt with the game's own
// CreatureSim.hit. A kill gives the monster file's experience and trains the weapon skill, through the game's Inventory.
// Dying sends you back to the area's spawn with full health. See server/WIRING.md.

import { inventoryOf, sendStats, change } from './inventory.mjs';
import { maxHp } from './characters.mjs';
import { nearby, place } from './players.mjs';

export const SEE = 30;                // metres: other players see the numbers of hits this close
const LAG = 1.2;                      // metres of slack for where the target was when you swung (positions come 15 a second)
const GAP = 0.3;                      // seconds: the fastest one player can land blows (the game's combo gap is 0.4)
const MAGES = new Set(['sorcerer', 'druid', 'necromancer']);   // app/main.js MAGE_CLASSES
const FIST_MOVE = 'jab', BLADE_MOVE = 'cutR';

const tell = (ctx, session, msg) => { session.send(msg); for (const s of nearby(ctx, session, SEE)) s.send(msg); };
const warn = (session, text) => session.send({ t: 'sys', kind: 'warn', text });

/** the melee move a player swings: theirs if it's a real melee blow, else the plain one for what they hold */
export function meleeMove(game, id, weapon) {
  const { MOVES } = game['app/data/attacks.js'];
  const m = id && Object.hasOwn(MOVES, id) ? MOVES[id] : null;
  if (m && Array.isArray(m.dmg) && !m.shot && !m.spell && !m.tool) return m;
  return MOVES[weapon && ['sword', 'axe', 'club'].includes(weapon.weaponType) ? BLADE_MOVE : FIST_MOVE];
}

/** what a creature's bite or spell does to a player */
export function bitten(ctx, { session, dmg, kind, creature }) {
  const c = session.character;
  if (!c || session.dead || !(c.hp > 0)) return 0;
  const R = ctx.game['app/sim/combat-rules.js'];
  // armour and a shield soak melee (bites); magic goes through, as in the game
  if (kind === 'melee' || kind === 'special') dmg = R.soakBite(dmg, inventoryOf(ctx, session).stats());
  dmg = Math.max(0, Math.round(dmg));
  tell(ctx, session, { t: 'hit', from: { nid: creature.nid }, to: { player: c.id }, dmg, kind: String(kind).slice(0, 40), ...(dmg ? {} : { miss: true }) });
  if (!dmg) return 0;
  c.hp = Math.max(0, c.hp - dmg);
  if (c.hp <= 0) die(ctx, session, creature.def?.name || creature.kind || 'a creature');
  else sendStats(ctx, session);
  return dmg;
}

/** a player dies: back to their bed or the spawn with full health (the game's death penalty and blessings are still to come: task S23 notes) */
export function die(ctx, session, by) {
  const c = session.character;
  session.dead = true;
  session.send({ t: 'died', by: String(by).slice(0, 80), lost: {} });
  // your bed (S32) if you have one in this area, else the area's spawn
  const bed = ctx.buildings && ctx.buildings.bed ? ctx.buildings.bed(session.area, c.id) : null;
  const sp = bed || ctx.world.spawnPoint(session.area);
  c.hp = maxHp(c, ctx);
  try { place(ctx, session, sp); } catch (e) { ctx.log.warn(`${c.name} died but couldn't be moved to the spawn: ${e.message}`); }
  session.dead = false;
  sendStats(ctx, session);
  ctx.emit('player:died', session, by);
}

/** `attack`: a player swings at a creature */
export function attack(session, msg, ctx) {
  const c = session.character;
  if (!c || session.dead) return;
  if (msg.kind !== 'melee') return warn(session, 'Only melee fighting works on the server so far.');
  if (msg.target.player !== undefined) return warn(session, 'Fighting other players works on the server soon.');
  const C = ctx.creatures && ctx.creatures.get(session.area);
  const r = C && C.byNid(msg.target.nid);
  if (!r || r.dead || r.friend || r.pet) return;
  const now = ctx.tick.now / 1000;
  if (now - (session.lastBlow || -1e9) < GAP) return;
  const inv = inventoryOf(ctx, session), weapon = inv.equipped('weapon');
  const move = meleeMove(ctx.game, msg.move, weapon);
  const P = session.pos, d = Math.hypot(r.x - P.x, r.z - P.z) - (r.radius || 0.2);
  if (d > (move.reach || 1.7) + 0.9 + LAG || Math.abs(r.y - P.y) > 2.5) return;
  session.lastBlow = now;
  const R = ctx.game['app/sim/combat-rules.js'], { CLASS_KIT } = ctx.game['app/data/spells.js'];
  const fist = move.trail === 'fist' || move.trail === 'swipe' || !(weapon && ['sword', 'axe', 'club', 'distance'].includes(weapon.weaponType));
  const k = R.meleePower({ weapon, fist, fists: !!(CLASS_KIT[c.vocation] || {}).fists, skills: inv.L.skills, attackSkill: inv.L.attackSkill || 0, mage: MAGES.has(c.vocation) });
  const dmg = R.blowDamage(move, k);
  const lost = C.sim.hit(r, dmg, P.x, P.z, { special: move.power >= 0.7, blast: !!move.launch, by: session });
  tell(ctx, session, { t: 'hit', from: { player: c.id }, to: { nid: r.nid }, dmg: lost, kind: 'melee', ...(lost ? {} : { miss: true }) });
  if (!lost && !r.dead) return;
  const skill = R.meleeSkill(weapon, fist);
  const xp = r.dead ? Math.round(r.def?.experience || 0) * (Number(ctx.config?.world?.xp_rate) || 1) : 0;
  const shares = xp > 0 ? (ctx.xpShares(session, xp, r) || []).filter(([s, n]) => s && n > 0) : [];
  const who = [session, ...shares.map(([s]) => s).filter((s) => s !== session)];
  change(ctx, who, () => {
    if (lost) {
      const up = inv.addSkillTry(skill, 1);
      if (up) session.send({ t: 'skill', skill, level: up, pct: 0 });
    }
    if (r.dead) {
      for (const [s, n] of shares) {
        const amount = Math.round(n), lv = inventoryOf(ctx, s).addExp(amount);
        s.send({ t: 'sys', kind: 'info', text: `${s === session ? 'You killed' : 'Your party killed'} ${r.def?.name || r.kind}: ${amount} experience.${lv ? ` You advanced to level ${lv}!` : ''}` });
      }
      ctx.emit('creature:death', r, session);
    }
  });
  for (const s of who) sendStats(ctx, s);
}

export const messages = { attack };

export function start(ctx) {
  ctx.combat = true;   // creatures.mjs leaves telling players about bites to us
  // Who gets the experience for a kill: returns [[session, amount], ...]. Parties (S34) replace this; by default the
  // killer gets it all. Every session listed is saved together with the killer.
  ctx.xpShares ||= (killer, xp) => [[killer, xp]];
  ctx.on('creature:hit', (hit) => bitten(ctx, hit));
}

