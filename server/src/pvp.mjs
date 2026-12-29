// Fights between players (S35): who may hurt whom, white and red eyes, being wanted, and bounties.
//
// The rules and the records are the game's own PvP class (app/game/pvp.js). A record is kept on character.data.pvp in the
// shape of the browser's save. Its times are seconds left to play, so being logged out never clears a mark.
//
// combat.mjs and spells.mjs hit a player the way they hit a creature: foe() and foes() give them a stand-in with a place and a
// size, and CreatureSim.hit on a stand-in ends up in hurt() here.
//
// For other pieces, ctx.pvp:
//   foe(session, id, shot, more)  the player with that character id as something this player may hit now, or null (and they're told why)
//   foes(session)        everyone near whom this player may hit now, for blows and spells that hit an area
//   spared(a, b)         why a can't hurt b now, or null
//   standIn(session)     that player as something CreatureSim.hit can hurt. Ask spared() first
//   attacked(by, victim) an attack that takes no health (Paralyze): the marks, and neither can sign off for a while
//   wanted(session)      true with red eyes: a death costs everything
//   marked(session)      true with white or red eyes
//   barred(session)      true while they can't walk into a protection zone

import { addressKey } from './accounts.mjs';
import { die, raised } from './combat.mjs';
import { maxHp } from './characters.mjs';
import { clearShot } from './arrows.mjs';
import { tell } from './chat.mjs';
import { change, inventoryOf, sendStats } from './inventory.mjs';
import { behind, lately } from './late.mjs';
import { cardCount } from './quests.mjs';
import { nearby, place, safe as gettingUp } from './players.mjs';
import { buffOf } from './spells.mjs';

const FAR = 60;                    // metres: nothing in the game reaches further
const NEAR_END = 1.5;              // seconds before its end that a mark no longer keeps anybody out: their page counts for itself, and must never let them in first (L144)
const WARN_S = 3;                  // seconds between two times of hearing why not
const PARTY_WARN_MS = 600000;     // milliseconds between two times of hearing that friendly fire is off (M20)
const FRIENDLY = 'Friendly fire is off in your party. The leader can type /party ff on.';

const states = new WeakMap();      // ctx -> { P: PvP, dying: [{ victim, killer }], second }
const warned = new WeakMap();      // session -> when (s)
const friendlyTold = new WeakMap(); // session -> when they last heard FRIENDLY (ms)
const idOf = (session) => session.character.id;
const zones = (ctx) => ctx.game['app/game/zones.js'];
const clockOf = (ctx) => ctx.game['app/game/clock.js'].clock;

// ---------- who may hurt whom

/** CM, 2026-12-29: only players at most 40 levels apart can fight, or two of level 100 or more, by the class each plays now. Friends who spar too */
const apart = (ctx, a, b) => ctx.game['app/game/pvp.js'].levelsApart(a.character.level, b.character.level, b.character.name) || null;
/** why `a` can't hurt `b` now, or null */
export function spared(ctx, a, b) {
  const Z = zones(ctx), home = (s) => !!ctx.buildings?.indoors?.(s.area, s.pos), safe = (s) => !!Z.protectedAt(s.area, s.pos) || home(s);
  if (!ctx.config.world.pvp) return "Players can't fight each other on this server.";
  if (b.motion?.first && !(Date.now() < b.exposed)) return `${b.character.name} is just arriving.`;   // their map may still be loading. (exposed: they closed the game in a fight and came back, L157)
  if (gettingUp(b)) return `${b.character.name} is only just getting up again.`;
  if (ctx.party?.same(idOf(a), idOf(b))) {
    if (!ctx.party.friendlyFire(idOf(a), idOf(b))) return FRIENDLY;
    return safe(a) || safe(b) ? "You can't fight in a protection zone." : apart(ctx, a, b);
  }
  if (Z.PEACEFUL.has(a.area)) return 'This is a no-PvP area: nobody can attack another player here.';
  if ([a, b].some((s) => Z.noFightAt(s.area, s.pos) || home(s))) return "You can't fight in a protection zone, such as a temple or a house.";
  const level = ctx.game['app/game/pvp.js'].PVP_CONFIG.protectedLevel;
  if (a.character.level < level) return `You can't attack other players until level ${level}.`;
  if (b.character.level < level) return `${b.character.name} is below level ${level}, so you can't attack them.`;
  return apart(ctx, a, b);
}
/** `at`: where b stands, or stood */
const hidden = (ctx, a, b, at = b.pos) => ctx.world.hidden(a.area, { x: a.pos.x, y: a.pos.y + 1.3, z: a.pos.z }, { x: at.x, y: at.y + 1, z: at.z });
/** L78: could `a` not see `b` on their screen either, which shows where b was a moment ago? A shot may also come over a low wall */
const unseen = (ctx, a, b, shot, more) => (typeof shot === 'function' ? !shot(standIn(b)) : hidden(ctx, a, b) && lately(b, b.pos, Date.now() / 1000, behind(a, { player: b }) + more).every((p) => hidden(ctx, a, b, p)) && !(shot && clearShot(ctx, a, standIn(b), shot)));
const alive = (s) => !s.dead && s.character.hp > 0;
/** what the fighting code works with in place of a creature. `rewarded`: a player is worth no experience and has no loot roll. */
const standIn = (s) => ({ player: s, trail: s.trail, x: s.pos.x, y: s.pos.y, z: s.pos.z, radius: 0.32, dead: false, rewarded: true, def: { name: s.character.name, experience: 0 } });

/** What a break in the connection held up counts all at once (late.mjs), but not against a player: someone could hold it back on
 *  purpose and land seconds of blows in one moment. So many of one player's blows, shots and spells may reach others at a time. */
const AT_ONCE = 3, A_SECOND = 8;   // fists are the fastest, at 5 a second; spells and runes come between them
const paces = new WeakMap();       // session -> { left, at, act, ok }
function paced(ctx, session) {
  const now = Date.now(), act = `${session.heardN} ${ctx.tick.n}`, p = paces.get(session) || { left: AT_ONCE, at: now };
  paces.set(session, p);
  if (p.act === act) return p.ok;   // the same blow asks more than once
  p.left = Math.min(AT_ONCE, p.left + Math.max(0, now - p.at) / 1000 * A_SECOND);
  Object.assign(p, { at: now, act, ok: p.left >= 1 });
  if (p.ok) p.left--;
  return p.ok;
}

/** whoever goes for another player can be hurt again too, even if they have only just got up */
const unsafe = (session) => { session.safeUntil = 0; session.wakes = false; };

/** `shot`: it is shot or thrown, and flies at least so many metres a second. For magic: a function that says whether it reaches them.
 *  `more`: seconds since it picked them, for what follows its target */
function foe(ctx, session, id, shot = 0, more = 0) {
  const other = ctx.players.get(id);
  if (!other || other === session || other.area !== session.area || !alive(other) || !alive(session)) return null;
  const why = spared(ctx, session, other) ?? (unseen(ctx, session, other, shot, more) ? 'Something is in the way. Move until nothing is between you.' : null);
  if (!why) return paced(ctx, session) ? (unsafe(session), standIn(other)) : null;
  if (why === FRIENDLY) {   // shots and spells touch friends all the time in a party: this would push the chat away
    if (Date.now() - (friendlyTold.get(session) ?? -Infinity) >= PARTY_WARN_MS) { friendlyTold.set(session, Date.now()); tell(session, why, 'warn'); }
    return null;
  }
  const now = ctx.tick.now / 1000;
  if (typeof shot === 'function' || now - (warned.get(session) ?? -1e9) > WARN_S) { warned.set(session, now); tell(session, why, 'warn'); }
  return null;
}
/** `magic`: whoever asks looks for walls itself, by the rules for spells (trees and windows stop no blast) */
function foes(ctx, session, magic = false) {
  const F = alive(session) ? nearby(ctx, session, FAR).filter((s) => alive(s) && !spared(ctx, session, s) && (magic || !hidden(ctx, session, s))) : [];
  return F.length && paced(ctx, session) ? (unsafe(session), F.map(standIn)) : [];
}

// ---------- hits and kills

/** the marks an attack brings, unless it's within a party */
function attacked(ctx, by, victim) {
  const st = states.get(ctx);
  if (by === victim) return;
  if (!ctx.party?.same(idOf(by), idOf(victim))) {
    const was = st.P.eyes(idOf(by)), kind = st.P.onHit(idOf(by), idOf(victim), { attacker: by.character.name, victim: victim.character.name });
    if (kind === 'unjust' && was === 'none') tell(by, "You attacked an innocent player: your eyes glow WHITE. Anyone may now attack you, and safe houses and temples are shut to you, your own house too.", 'warn');
    show(ctx, by);
  } else {
    const { P } = st, a = idOf(by), v = idOf(victim);
    P.friendly(a, v); P.lock(a, by.character.name); show(ctx, by);   // as in Tibia, sparring friends stay out too, for a minute
  }
}

/** Damage from one player to another, after foe() or foes() allowed it. As in the game's hurt(), a shield softens it, armour takes its share
 *  of anything physical (L155), and a raised shield or two-hander stops physical blows from the front (L9). `x`, `z`: where the blow comes from */
function hurt(ctx, by, r, dmg, x, z, { element, special, blockArmor, bow } = {}) {
  const victim = r.player, c = victim.character, st = states.get(ctx);
  if (!by?.character || !alive(victim)) { r.dead = !alive(victim); return 0; }
  by.foughtAt = victim.foughtAt = Date.now();   // the golden falcon stays away from a fight
  ctx.emit('player:fight', by, victim);         // and neither can sign off for a while (sleepers.mjs)
  const inv = inventoryOf(ctx, victim);
  const R = ctx.game['app/sim/combat-rules.js'];
  const its = by.character.vocation === 'knight' && inventoryOf(ctx, by), knight = its ? R.knightSkill('knight', its.equipped('weapon'), its.L.skills, { element, blockArmor, bow }) : 0;   // L188
  dmg = R.classTakes(c.vocation, R.playerHit(dmg, { knight, armor: inv.stats().armor, physical: (element || 'physical') === 'physical', pierce: blockArmor === false, health: maxHp(c, ctx), bow }));
  // Protector and the magic shield work against players too (hurt() in the game)
  const guard = buffOf(ctx, victim, 'guard');
  if (guard) dmg = Math.max(1, Math.round(dmg * guard.mul));
  let blocked = null;
  if ((element || 'physical') === 'physical') ({ dmg, blocked } = raised(ctx, victim, { x, z }, dmg));
  if (blocked) victim.blocked = blocked;                                     // tell() in combat.mjs puts these on the `hit`
  if (dmg > 0 && buffOf(ctx, victim, 'manaShield') && c.mana > 0) { const soak = Math.min(Math.floor(c.mana), dmg); victim.soaked = (victim.soaked || 0) + soak; c.mana -= soak; dmg -= soak; }
  if (special && dmg > 0 && !blocked) victim.hard = true;                    // a hard blow staggers them
  if (dmg > 0 && !blocked && inv.equipped('shield')) {
    dmg = Math.max(1, Math.round(dmg * (1 - Math.min(0.3, 0.01 * ((inv.L.skills?.shielding || 10) - 10)))));
    const up = inv.addSkillTry('shielding', 1);
    if (up) victim.send({ t: 'skill', skill: 'shielding', level: up, pct: 0 });
  }
  const lost = Math.min(c.hp, dmg);
  c.hp -= lost;
  attacked(ctx, by, victim);
  if (c.hp > 0) sendStats(ctx, victim);
  else {   // the rest happens in settle(), once the blow itself is finished and saved
    r.dead = victim.dead = true;
    st.dying.push({ victim, killer: by });
  }
  return lost;
}

/** v0.7.519 (CM): every player you kill keeps you out of the safe places for 15 minutes more. Not one who attacked you first, and after a murder they start when the red eyes end (P1) */
// Glowing eyes keep them out as well (H15): say when the door really opens
const shutOut = (ctx, killer) => {
  const { P } = states.get(ctx), k = idOf(killer), mins = Math.ceil((Math.max(P.lockLeft(k), P.wantedLeft(k), P.whiteLeft(k)) - 0.01) / 60);   // a hair less: now + 4500 - now can come out just above 4500, and 75 minutes read 76
  const time = mins < 60 ? `${mins} minutes` : `${Math.floor(mins / 60)} hour${mins < 120 ? '' : 's'}${mins % 60 ? ` and ${mins % 60} minutes` : ''}`;
  tell(killer, `Safe houses and temples are shut to you for ${time}, your own house too.`, 'warn');
};

/** v0.7.519 (CM: "killing a sleeping player should do the glowing eyes and also lock you out of safe houses for 15 minutes for every person you kill"): this runs
 *  inside the killer's save, as the rest of that death does (sleepers.mjs). `c`: the sleeper's character. Nobody earns a bounty from somebody asleep */
function sleeperKilled(ctx, killer, c) {
  const { P } = states.get(ctx), k = idOf(killer);
  let free;
  load(ctx, { character: c });                        // the marks they fell asleep with: a murderer may be killed in their sleep
  if (ctx.party?.same(k, c.id)) { free = partyKill(P, k, c.id, killer.character.name); P.forget(c.id); }
  else {
    const K = P.rec(k, killer.character.name), had = K.bounty, again = K.bountyFrom.includes(c.id);
    P.rec(c.id, c.name).bounty = 0;
    const res = P.onKill(k, c.id, { killer: killer.character.name, victim: c.name });
    free = res.free;
    P.forget(c.id);
    if (res.unjust && again) K.bounty = had;
    if (res.unjust) tell(killer, `You murdered ${c.name} in their sleep. Your eyes burn RED: you are WANTED with a bounty of ${K.bounty} gold. If you die now you lose everything you carry.`, 'warn');
  }
  const F = c.data.pvp?.me?.first;                   // that fight is over for the one asleep as well, whose save is already written
  if (F && k in F) { delete F[k]; if (!ctx.db.characters.save(c)) throw new Error(`${c.name} was changed elsewhere, so they weren't killed`); }
  store(ctx, killer); if (!free) shutOut(ctx, killer); show(ctx, killer);
}

/** friendly fire brings no eyes, but the 15 minutes, unless the friend struck first. Returns whether they did */
function partyKill(P, k, v, name) {
  const free = P.began(v, k);
  if (!free) P.lockForKill(k, name);
  P.fightOver(k, v);
  return free;
}

function killed(ctx, { victim, killer }) {
  const { P } = states.get(ctx), k = idOf(killer), v = idOf(victim), names = { killer: killer.character.name, victim: victim.character.name };
  let free;
  if (ctx.party?.same(k, v)) { free = partyKill(P, k, v, names.killer); store(ctx, killer); store(ctx, victim); tell(killer, `You killed ${names.victim}, your party member (friendly fire).`); }
  else {
    // Two rules for the server, so nobody makes gold with a second account: a bounty is never paid to someone at the same address,
    // and killing the same player again doesn't raise it.
    const K = P.rec(k, names.killer), V = P.rec(v, names.victim), had = K.bounty, again = K.bountyFrom.includes(v), price = V.bounty, from = V.bountyFrom, home = addressKey(killer.ip) === addressKey(victim.ip);
    if (home) V.bounty = 0;
    const res = P.onKill(k, v, names);
    free = res.free;
    if (home) V.bounty = price;
    if (res.unjust && again) K.bounty = had;
    store(ctx, killer); store(ctx, victim);
    if (res.bounty) {
      try {
        change(ctx, [killer, victim], () => inventoryOf(ctx, killer).addGold(res.bounty));   // coins that don't fit go to the chest
      } catch (e) { Object.assign(V, { bounty: price, bountyFrom: from }); store(ctx, victim); res.bounty = 0; ctx.log.error('A bounty could not be paid', e); }
    }
    try { cardCount(ctx, killer, 'p'); } catch (e) { ctx.log.error('A kill could not be counted', e); }
    ctx.db.audit.add('player_killed', { accountId: killer.account?.id ?? null, characterId: k, detail: { victim: names.victim, victimId: v, unjust: res.unjust, bounty: res.bounty } });
    if (res.unjust) tell(killer, `You murdered ${names.victim}. Your eyes burn RED: you are WANTED with a bounty of ${K.bounty} gold. If you die now you lose everything you carry.`, 'warn');
    else if (res.bounty) tell(killer, `${names.victim} was wanted. You claim the ${res.bounty} gold bounty!`);
    else tell(killer, `${names.victim} is dead (justified${free ? ': they attacked you first' : ''}).`);
  }
  if (!free) shutOut(ctx, killer);
  die(ctx, victim, killer.character.name, { player: true });
  show(ctx, killer); show(ctx, victim);
}
function settle(ctx) {
  const st = states.get(ctx);
  while (st.dying.length) {
    const d = st.dying.shift();
    change(ctx, [d.killer, d.victim], () => killed(ctx, d));   // the mark, the bounty and the death in one save (L25)
  }
}

// ---------- the records

const later = (until, now) => Math.max(0, Math.round((until - now) * 10) / 10);
function store(ctx, session) {
  const { P } = states.get(ctx), id = idOf(session), r = P.recs.get(id), now = clockOf(ctx).now();
  if (!r) return;
  const [aggro, first] = [r.aggro, r.first || {}].map((o) => Object.fromEntries(Object.entries(o).filter(([, until]) => until > now).map(([k, until]) => [k, later(until, now)])));
  const claims = Object.fromEntries(Object.entries(P.claims).filter(([k, at]) => k.startsWith(`${id}>`) && Date.now() - at < 864e5));
  if (!r.whiteUntil && !r.wantedUntil && !r.totalUnjust && !P.lockLeft(id) && !Object.keys(first).length && !Object.keys(claims).length) { delete session.character.data.pvp; return; }
  session.character.data.pvp = { v: 1, me: { ...r, whiteUntil: later(r.whiteUntil, now), wantedUntil: later(r.wantedUntil, now), lockUntil: later(r.lockUntil || 0, now), aggro, first }, claims };
}
function load(ctx, session) {
  const { P } = states.get(ctx), c = session.character, now = clockOf(ctx).now(), saved = c.data.pvp;
  P.forget(c.id);
  if (!saved?.me) return;
  const r = Object.assign(P.rec(c.id, c.name), structuredClone(saved.me), { id: c.id, name: c.name });
  r.whiteUntil = r.whiteUntil > 0 ? now + r.whiteUntil : 0;
  r.wantedUntil = r.wantedUntil > 0 ? now + r.wantedUntil : 0;
  r.lockUntil = r.lockUntil > 0 ? now + r.lockUntil : 0;
  for (const o of [r.aggro, r.first ||= {}]) for (const k of Object.keys(o)) o[k] += now;
  Object.assign(P.claims, saved.claims);
}

/** when someone's eyes change, they and everyone who sees them hear of it */
function show(ctx, session) {
  const { P } = states.get(ctx), id = idOf(session), eyes = P.eyes(id), bounty = P.recs.get(id)?.bounty || 0;
  const now = eyes === 'none' ? undefined : eyes, lock = Math.max(0, Math.ceil(P.lockLeft(id) - 0.01));
  // when their page thinks each mark ends. Every blow starts it again, and they have to hear that, or the door opens for them before it does here (L144)
  const ends = Math.max(P.wantedLeft(id), P.whiteLeft(id), P.lockLeft(id)), until = ends && clockOf(ctx).now() + ends, over = !until && session.toldUntil > 0;
  session.pzLock = P.locked(id);                                             // players.mjs keeps them out of protection zones
  const again = until > (session.toldUntil ?? 0) + 0.5 || over;
  if (session.eyes === now && (session.bounty || 0) === bounty && !again) return;
  const looks = session.eyes !== now;
  session.eyes = now; session.bounty = bounty; session.toldUntil = until;
  session.send({ t: 'marks', eyes, left: Math.ceil(eyes === 'red' ? P.wantedLeft(id) : P.whiteLeft(id)), bounty, ...(lock && { lock }) });
  if (!looks) return;
  const m = { t: 'join', ...ctx.characters.playerLook(session) };
  for (const s of ctx.players.values()) if (s.sees?.has(session)) s.send(m);
}

/** nobody with marked eyes stays in the old Mainland's town: put them just outside. Out of a house nobody is thrown, as in Tibia (players.mjs stops them from walking in) */
function putOut(ctx, session) {
  const Z = zones(ctx), { area, pos } = session;
  if (!session.eyes || session.dead || !Z.inSafeZone(area, pos.x, pos.z)) return;
  const at = Z.outsideZone(ctx.world.get(area).world, area, pos.x, pos.z);
  if (!at) return;
  place(ctx, session, { x: at.x, y: at.y, z: at.z });
  tell(session, session.eyes === 'red' ? 'This is a protection zone: WANTED murderers may not enter.' : "This is a protection zone: you can't enter while your eyes glow from attacking a player. Wait until they stop.", 'warn');
}

// ---------- the piece

export function start(ctx) {
  const { PvP } = ctx.game['app/game/pvp.js'], P = new PvP();
  P.save = () => {};               // it would write to the browser's storage
  states.set(ctx, { P, dying: [], second: 0 });
  for (const C of ctx.creatures?.values() ?? []) {
    const { hit } = C.sim;
    C.sim.hit = function (r, dmg, x, z, opts = {}) { return r.player ? hurt(ctx, opts.by, r, dmg, x, z, opts) : hit.call(this, r, dmg, x, z, opts); };
  }
  const mark = (by, victim) => { by.foughtAt = victim.foughtAt = Date.now(); ctx.emit('player:fight', by, victim); attacked(ctx, by, victim); };
  ctx.pvp = { sleeperKilled: (killer, c) => sleeperKilled(ctx, killer, c), lockLeft: (s) => P.lockLeft(idOf(s)), attacked: mark, spared: (a, b) => spared(ctx, a, b), standIn, foe: (s, id, shot, more) => foe(ctx, s, id, shot, more), foes: (s, magic) => foes(ctx, s, magic), wanted: (s) => P.wanted(idOf(s)), marked: (s) => P.isMarked(idOf(s)), barred: (s) => { const id = idOf(s); return Math.max(P.wantedLeft(id), P.whiteLeft(id), P.lockLeft(id)) > NEAR_END; } };
  ctx.on('player:enter', (session) => { load(ctx, session); show(ctx, session); });
  ctx.on('player:leave', (session) => {
    settle(ctx);                   // someone who dies and pulls the plug has still died
    store(ctx, session);
    if (session.character.data.pvp) ctx.characters.saveSession(session, ctx);
    P.forget(idOf(session));
  });
}

export function tick(ctx) {
  const st = states.get(ctx);
  clockOf(ctx).play += ctx.tick.dt;   // the game's play clock, which the marks count on
  settle(ctx);
  st.second += ctx.tick.dt;
  if (st.second < 1) return;
  st.second = 0;
  for (const session of ctx.players.values()) {
    if (!session.eyes && !session.pzLock && !st.P.recs.has(idOf(session))) continue;
    store(ctx, session); show(ctx, session); putOut(ctx, session);
  }
}
