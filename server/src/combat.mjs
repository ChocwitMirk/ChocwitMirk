// S23: fighting on the server. Creatures' bites (creature:hit from S21) lose your hit points after armour and shield, by
// the game's own formula (app/sim/combat-rules.js). Your melee blows (`attack`) are checked here (alive, near enough, not
// too fast, a real move) and their damage is rolled here with the game's formula, then dealt with the game's own
// CreatureSim.hit. A kill gives the monster file's experience and trains the weapon skill, through the game's Inventory.
// Dying sends you back to the area's spawn with full health. See server/WIRING.md.

import { inventoryOf, sendStats, change, dropAll } from './inventory.mjs';
import { maxHp } from './characters.mjs';
import { CLEARS_MS, DEATH_MS, SAFE_MS, nearby, place, roomFor, safe, wakeSpot } from './players.mjs';
import { restsAt } from './hazards.mjs';
import { buffOf } from './spells.mjs';
import { mirnCut } from './quests.mjs';
import { SPEAR, isSpear, throwSpear } from './spears.mjs';
import { shotStart, swing, swingsOf, weaponKind } from './swings.mjs';
import { lands, seen, shaky, soon, waitFor } from './late.mjs';
import { DRAW, FAR, IN_THE_WAY, SLOWEST, arrowKept, arrowReached, blastReaches, clearShot, tooSteep, comesDown, drawn, stoneReached, wandDistance, wandReaches } from './arrows.mjs';

export const SEE = 30;                // metres: other players see the numbers of hits this close
const LAG = 1.2;                      // metres of slack for where the target was when you swung (positions come 15 a second)
const SWEEP_LAG = 0.3;                // and for the others the blow sweeps through
const MAGES = new Set(['sorcerer', 'druid', 'necromancer']);   // app/main.js MAGE_CLASSES

export const tell = (ctx, session, msg) => {
  // what a player's magic shield took of this hit (bitten() here, hurt() in pvp.mjs)
  const hurt = msg.t === 'hit' && msg.to.player !== undefined && ctx.players.get(msg.to.player);
  if (hurt?.soaked) { msg = { ...msg, soak: hurt.soaked }; hurt.soaked = 0; }
  if (hurt?.blocked) { msg = { ...msg, blocked: hurt.blocked }; hurt.blocked = null; }   // and of a player's blow on a raised shield, or one that staggers
  if (hurt?.hard) { msg = { ...msg, hard: true }; hurt.hard = false; }
  session.send(msg);
  for (const s of nearby(ctx, session, SEE)) s.send(msg);
};
/** the `to` of a `hit`: a creature, or the player a stand-in from pvp.mjs is for */
export const whom = (r) => (r.player ? { player: r.player.character.id } : { nid: r.nid });
const warn = (session, text) => session.send({ t: 'sys', kind: 'warn', text });

/** the melee move a player swings: theirs if their class has it for what they hold, else the plain one */
export function meleeMove(game, id, weapon, vocation) {
  const { MOVES } = game['app/data/attacks.js'], { moves } = swingsOf(game, vocation, weapon);
  for (const ids of moves.values()) if (ids.has(id)) return MOVES[id];
  return MOVES[[...(moves.get('L') || [])][0] || 'jab1'];
}

/** what a creature's bite or spell does to a player */
export function bitten(ctx, { session, dmg, kind, creature, thrown = false, flew = false }) {
  const c = session.character;
  if (!c || session.dead || !(c.hp > 0) || safe(session)) return 0;
  const R = ctx.game['app/sim/combat-rules.js'];
  // armour and a shield soak melee (bites); magic goes through, as in the game
  if (kind === 'melee' || kind === 'special') dmg = R.soakBite(dmg, inventoryOf(ctx, session).stats());
  dmg = Math.max(0, Math.round(dmg));
  let blocked = null, shielded = 0;
  if (dmg > 0) {
    // the order of the game's hurt(): the creature-guard perk, Protector, the raised shield, the magic shield, the worn shield
    const inv = inventoryOf(ctx, session), melee = kind === 'melee' || kind === 'special';
    dmg = Math.max(1, Math.round(dmg * (1 - ((inv.perks && inv.perks.creatureGuard) || 0))));
    if (kind !== 'lava') dmg = R.classTakes(c.vocation, dmg);   // lava takes a share of your health from everyone
    const prot = buffOf(ctx, session, 'guard');
    if (prot) dmg = Math.max(1, Math.round(dmg * prot.mul));
    if (melee || thrown) ({ dmg, blocked } = raised(ctx, session, creature, dmg));   // thrown stones, spears and arrows can be blocked, magic can't
    if (!melee && !thrown && creature.nid !== 0) dmg = mirnCut(ctx, session, dmg, kind);   // the MIRN ring stops 90% of magic (quests.mjs); not fields, as in the game
    if (dmg > 0 && buffOf(ctx, session, 'manaShield') && c.mana > 0) { shielded = Math.min(Math.floor(c.mana), dmg); c.mana -= shielded; dmg -= shielded; }
    if (dmg > 0 && !blocked && inv.equipped('shield')) {   // blows taken with a shield on train shielding, and it softens them a little
      const sh = (inv.L.skills && inv.L.skills.shielding) || 10;
      dmg = Math.max(1, Math.round(dmg * (1 - Math.min(0.3, 0.01 * (sh - 10)))));
      try { change(ctx, [session], () => { const up = inv.addSkillTry('shielding', 1); if (up) session.send({ t: 'skill', skill: 'shielding', level: up, pct: 0 }); }); } catch (e) { ctx.log.warn(`shielding: ${e.message}`); }
    }
  }
  if (shielded) { session.soaked = shielded; sendStats(ctx, session); }
  tell(ctx, session, { t: 'hit', from: { nid: creature.nid }, to: { player: c.id }, dmg, kind: thrown ? 'thrown' : flew ? 'flown' : String(kind).slice(0, 40), ...(dmg ? {} : { miss: true }), ...(blocked && { blocked }) });
  if (!dmg) return 0;
  c.hp = Math.max(0, c.hp - dmg);
  if (c.hp <= 0) die(ctx, session, creature.def?.name || creature.kind || 'a creature');
  else sendStats(ctx, session);
  return dmg;
}

/**
 * The game's death penalty (app/game/pvp.js deathCost, the same steps as onPlayerDeath in the game): once one of your classes is level 10 you
 * lose some experience, maybe your backpack with everything in it (and your gold), and maybe each worn item; blessings
 * soften it and are used up. What you lose is left on the ground where you fell. Returns what was lost.
 */
export function deathLosses(ctx, inv, { wanted = false, random = Math.random } = {}) {
  const { deathCost } = ctx.game['app/game/pvp.js'];
  const { isHundreds } = ctx.game['app/game/inventory.js'];
  const L = inv.L, bless = (L.bless || []).length;
  const pen = deathCost(inv, wanted);
  const out = { exp: 0, items: [], blessings: 0, protectedLevel: !!pen.protectedLevel };
  if (pen.protectedLevel) return out;
  if (pen.exp) { out.exp = Math.min(L.exp || 0, pen.exp); L.exp = Math.max(0, (L.exp || 0) - pen.exp); }
  if (pen.all || random() * 100 < pen.containerPct) {
    L.bag.forEach((id, i) => { if (id != null) out.items.push({ id, n: inv.slotCount(i) }); });
    L.bag = []; L.stack = {};
    if (L.equip.pack) { out.items.push({ id: L.equip.pack, n: 1, pack: true }); delete L.equip.pack; }
    if (L.gold) { out.items.push({ id: 2148, n: L.gold }); L.gold = 0; }   // the purse goes with the backpack (PACK_GOLD_WITH_BACKPACK)
    out.backpack = true;
  }
  for (const slot of Object.keys(L.equip)) {
    if (slot === 'pack') continue;
    if ((slot === 'safe' || slot === 'safe2') && !pen.all) continue;   // the safe pockets keep their items, unless you're wanted
    if (isHundreds(L.equip[slot])) continue;   // stones held for throwing are in the backpack
    if (pen.all || random() * 100 < pen.equipPct) { out.items.push({ id: L.equip[slot], n: inv.pocketCount(slot), worn: slot }); if (L.safeN) delete L.safeN[slot]; delete L.equip[slot]; }
  }
  if (bless) { out.blessings = bless; L.bless = []; }
  inv.changed();
  return out;
}

// ---------- blocking (the game's BLOCK and hurt() in main.js): a raised shield, or a two-handed sword, axe or club,
// stops most of a blow from the front; raised just in time (BLOCK.parry seconds) it parries: no damage, the attacker reels.

const BLOCK = { arc: 75, parry: 0.22, parryStun: 1.2, again: 0.6, shieldBase: 0.55, shieldMax: 0.9, weaponBase: 0.3, weaponMax: 0.6, shove: 0.5 };   // main.js BLOCK

/** what a player can block with now: 'shield', 'weapon' (a two-hander) or '' */
export function blockKind(game, vocation, inv) {
  const sh = inv.equipped('shield');
  if (sh && sh.weaponType === 'shield') return 'shield';
  return /^(sword|axe|club)2$/.test(weaponKind(game, vocation, inv.equipped('weapon'))) ? 'weapon' : '';   // one your class can swing
}

/** `block`: the guard goes up or down. `held`: Block itself held (not only aiming with a shield), 20% more */
export function block(session, msg, ctx) {
  if (!session.character || session.dead) return;
  if (!msg.on) { session.guard = null; return; }
  const now = ctx.tick.now / 1000;
  let { since, at } = session.guard || { since: -1e9, at: now };
  // a guard lifted over and over would always be 'just raised': it can parry again only a moment after the last time
  if (!session.guard && now - (session.parryAt ?? -1e9) >= BLOCK.again) since = session.parryAt = now;
  session.guard = { since, at, held: !!msg.held };
}

/** Seconds until a blow at this player is worked out. On a slow connection they see it later, and raise their shield later still (late.mjs) */
export function guardWait(ctx, session) {
  if ((session.rtt || 0) <= 0 || !session.character || !blockKind(ctx.game, session.character.vocation, inventoryOf(ctx, session))) return 0;
  return waitFor(session, !!session.guard && ctx.tick.now / 1000 - session.guard.since > BLOCK.parry);
}

/** what a raised shield or two-hander leaves of a blow from `creature` (or from a player: pvp.mjs) */
export function raised(ctx, session, creature, dmg) {
  const G = session.guard, P = session.pos;
  if (!G || !P) return { dmg, blocked: null };
  const inv = inventoryOf(ctx, session), kind = blockKind(ctx.game, session.character.vocation, inv);
  if (!kind) return { dmg, blocked: null };
  let a = Math.atan2(creature.x - P.x, creature.z - P.z) - (P.yaw || 0); a = Math.atan2(Math.sin(a), Math.cos(a));
  if (Math.abs(a) > BLOCK.arc * Math.PI / 180) return { dmg, blocked: null };
  const shield = kind === 'shield';
  const d = Math.hypot(creature.x - P.x, creature.z - P.z) || 1;
  if (shield) {
    try {
      change(ctx, [session], () => { const up = inv.addSkillTry('shielding', 1); if (up) session.send({ t: 'skill', skill: 'shielding', level: up, pct: 0 }); });
    } catch (e) { ctx.log.warn(`shielding skill for ${session.character.name}: ${e.message}`); }
  }
  if (lands(ctx) - G.since <= BLOCK.parry + shaky(ctx, session)) {
    creature.atkT = Math.max(creature.atkT || 0, BLOCK.parryStun); creature.flinch = 1;
    creature.kx = (creature.x - P.x) / d * 1.2; creature.kz = (creature.z - P.z) / d * 1.2;
    return { dmg: 0, blocked: 'parried' };
  }
  creature.kx = (creature.x - P.x) / d * BLOCK.shove; creature.kz = (creature.z - P.z) / d * BLOCK.shove;
  const it = shield ? inv.equipped('shield') : inv.equipped('weapon'), def = (it && it.defense) || 0;
  const sk = (inv.L.skills && inv.L.skills.shielding) || 10;
  let cut = shield ? Math.min(BLOCK.shieldMax, BLOCK.shieldBase + def / 100 + 0.01 * (sk - 10)) : Math.min(BLOCK.weaponMax, BLOCK.weaponBase + def / 150);
  cut = ctx.game['app/sim/combat-rules.js'].classBlock(session.character.vocation, cut);
  if (shield && G.held) cut = Math.min(0.95, cut * 1.2);
  return { dmg: Math.round(dmg * (1 - cut)), blocked: 'blocked' };
}

/** a player dies: the death penalty, then back to their bed or the spawn with full health. `player`: `by` is a player's name */
export function die(ctx, session, by, { player = false } = {}) {
  const c = session.character, inv = inventoryOf(ctx, session);
  const at = { x: session.pos.x, y: session.pos.y, z: session.pos.z }, area = session.area;
  session.dead = true;
  let rest = at, washed = false;
  try { ({ washed = false, ...rest } = restsAt(ctx, area, at)); } catch (e) { ctx.log.warn(`what ${c.name} lost stays where they died: ${e.message}`); }
  // whoever sees them sees them fall: to the server they are in their bed at once
  for (const s of ctx.players.values()) if (s.sees?.has(session)) s.send({ t: 'fell', id: c.id, ...at, yaw: session.pos.yaw || 0 });
  // your own house, else the nearest temple (wakeSpot): there too from your second death in one raid on (F46)
  const again = !!ctx.raids?.diedAgain?.(session), up = wakeSpot(ctx, c, !!inv.data?.leftTutorial, area, at, again);
  const sp = ctx.buildings?.indoors?.(up.area, up) ? up : { ...up, ...roomFor(ctx, session, up.area, up) };      // friends who fall together wake up beside each other in the temple (L151)
  let lost = { exp: 0, items: [], blessings: 0 }, show = null;
  try {
    const wanted = !!(ctx.pvp && ctx.pvp.wanted && ctx.pvp.wanted(session));   // PvP (S35) can say; until then nobody is
    show = change(ctx, [session], () => {
      lost = deathLosses(ctx, inv, { wanted });
      if (washed && lost.items.length) lost.washed = true;
      // all in one save, so a server that stops right now finds them awake in their bed, not where they fell with nothing left (L25)
      inv.L.body = { area, ...rest, time: Date.now() }; inv.changed();   // for the beacon (spells.mjs)
      c.hp = maxHp(c, ctx);
      Object.assign(session.pos, { x: sp.x, y: sp.y, z: sp.z }); session.area = sp.area;
      return lost;
    }, (l) => dropAll(ctx, area, l.items, c.name, rest));
  } catch (e) { Object.assign(session.pos, at); session.area = area; ctx.log.warn(`${c.name} died but the death penalty failed: ${e.message}`); lost = { exp: 0, items: [], blessings: 0 }; }
  if (typeof show === 'function') show();
  session.send({ t: 'died', by: String(by).slice(0, 80), lost });
  c.hp = maxHp(c, ctx);
  session.area = area;                 // place() tells whoever has to know that they left
  try { place(ctx, session, sp); } catch (e) { ctx.log.warn(`${c.name} died but couldn't be moved to the spawn: ${e.message}`); }
  // the game shows the death screen, then stands you where `area` says: send it even when you wake in the same area
  if (session.area === area) session.send({ t: 'area', area: session.area, pos: session.pos, players: [...(session.sees || [])].map((s) => ctx.characters.playerLook(s)) });
  if (again) session.send({ t: 'sys', kind: 'note', text: 'The raiders are still at the house, so you wake up away from it.' });
  session.dead = false;
  // nothing can hurt them until their screen has cleared and a moment after (L48): the count starts again when their game first moves
  session.wakes = true;
  session.safeUntil = Date.now() + DEATH_MS + CLEARS_MS + SAFE_MS;
  // closing the page before it says what they lost: they hear it when they come back (sleepers.mjs)
  session.fell = { by: String(by).slice(0, 80), player, lost, until: Date.now() + DEATH_MS + CLEARS_MS };
  sendStats(ctx, session);
  ctx.emit('player:died', session, by, lost, { area, ...rest });   // where they fell (spells.mjs: the beacon)
}

/** `attack`: a player swings at a creature, or at another player (S35: ctx.pvp says whether they may) */
export function attack(session, msg, ctx) {
  const c = session.character;
  if (!c || session.dead || !(c.hp > 0)) return;
  arrived(session);
  session.stealth = 0;   // attacking breaks invisibility (main.js damageCreature; spells.mjs: the Stealth rune)
  const C = ctx.creatures && ctx.creatures.get(session.area);
  const r = C && (msg.target.player !== undefined ? ctx.pvp && ctx.pvp.foe(session, msg.target.player, msg.kind === 'wand' ? (o) => wandReaches(ctx, session, o) : msg.kind !== 'ranged' ? 0 : msg.move === 'spearThrow' ? SPEAR.speed[0] : SLOWEST) : C.byNid(msg.target.nid));
  if (!r || r.dead || r.friend || r.pet) return;
  ctx.pets?.getOff(session);   // you don't fight from the saddle (S37)
  if (msg.kind === 'ranged' || msg.kind === 'wand') return shoot(ctx, session, msg, r, C);
  const now = ctx.tick.now / 1000;
  const inv = inventoryOf(ctx, session), weapon = inv.equipped('weapon');
  const move = meleeMove(ctx.game, msg.move, weapon, c.vocation);
  const P = { ...session.pos }, at = seen(session, r, now), d = Math.hypot(at.x - P.x, at.z - P.z) - (r.radius || 0.2);
  if (d > (move.reach || 1.7) + 0.9 + LAG || Math.abs(r.y - P.y) > 2.5) return;
  if (!swing(ctx.game, session, { vocation: c.vocation, weapon, move, now })) return;
  session.guard = null;   // you can't swing from behind a raised guard; the page raises it again after the swing
  const others = swept(ctx, session, C, r, move);
  const wait = r.player ? guardWait(ctx, r.player) : 0;   // another player, who may still raise a shield against it
  const land = () => blow(ctx, session, C, { r, others, move, weapon, P });
  if (!wait) return land();
  soon(ctx, wait, () => { if (ctx.players.get(c.id) === session && session.area === r.player.area && !r.player.dead && ctx.players.get(r.player.character?.id) === r.player) land(); }, r.player);
}
/** what a blow does to `r` and the `others` it swept through */
function blow(ctx, session, C, { r, others, move, weapon, P }) {
  const c = session.character, inv = inventoryOf(ctx, session);
  const R = ctx.game['app/sim/combat-rules.js'], { CLASS_KIT } = ctx.game['app/data/spells.js'];
  const fist = move.trail === 'fist' || move.trail === 'swipe' || !(weapon && ['sword', 'axe', 'club', 'distance'].includes(weapon.weaponType));
  const k = R.meleePower({ weapon, fist, fists: !!(CLASS_KIT[c.vocation] || {}).fists, skills: inv.L.skills, attackSkill: inv.L.attackSkill || 0, mage: MAGES.has(c.vocation) });
  let landed = 0;
  const struck = [r, ...others];
  for (const o of struck) {
    const lost = C.sim.hit(o, R.blowDamage(move, k), P.x, P.z, { special: move.power >= 0.7, blast: !!move.launch, by: session });
    if (lost) landed++;
    const fx = lost && !o.dead && !o.player && !o.asleep ? shaken(C, o, move, fist ? inv.fistStunChance() : 0) : '';
    tell(ctx, session, { t: 'hit', from: { player: c.id }, to: whom(o), dmg: lost, kind: 'melee', ...(lost ? {} : { miss: true }), ...(fx && { fx }) });
  }
  if (!landed && !struck.some((o) => o.dead)) return;
  reward(ctx, session, r, { kills: struck, skill: R.meleeSkill(weapon, fist), tries: landed ? 1 : 0 });
}

/** the others a blow catches besides `r`: everything within its reach and arc (view/combat.js slashTargets), players too where
 *  you may fight them; never pets, summons or sleeping players */
function swept(ctx, session, C, r, move) {
  const up = ctx.game['app/view/combat.js'].STRIKE_UP;   // L231: what stands on a rock beside you
  const now = ctx.tick.now / 1000, P = session.pos, half = (move.arc || 75) * Math.PI / 180, turn = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  const toward = Math.atan2(r.x - P.x, r.z - P.z), f = turn(toward - (P.yaw || 0)) <= half ? P.yaw || 0 : toward;
  return [...C.sim.list, ...(ctx.pvp ? ctx.pvp.foes(session) : [])].filter((o) => {
    if (o === r || (o.player && o.player === r.player) || o.dead || o.friend || o.pet || o.asleep) return false;
    const at = seen(session, o, now), dx = at.x - P.x, dz = at.z - P.z, d = Math.hypot(dx, dz);
    if (d - (o.radius || 0.2) > (move.reach || 1.7) + SWEEP_LAG || Math.abs(o.y - P.y) > 1.2 + (o.height || 0) && (o.player || o.y < P.y || o.y - P.y > up || C.sim._walled(o, P))) return false;
    return d < 0.5 + (o.radius || 0) || turn(Math.atan2(dx, dz) - f) <= half;
  });
}
/** clubs knock back harder and their big blows stun; trained fists may stun small creatures (main.js combat.onHit). Returns the word over it */
function shaken(C, r, move, fistStun) {
  let fx = '';
  if (move.knock) { r.kx *= move.knock; r.kz *= move.knock; }
  if (move.stun) { r.atkT = Math.max(r.atkT || 0, move.stun); r.flinch = 1; fx = 'stunned'; }
  if (fistStun && (r.def?.experience || 0) <= 100 && !(r.stunUntil > C.sim.clock) && Math.random() < fistStun) { C.sim.stun(r, 2); r.flinch = 1; fx = 'stunned'; }
  return fx;
}

/**
 * After a hit: skill tries (and mana spent, for wands) in one save with the experience for a kill, shared by ctx.xpShares,
 * then `creature:death` for loot. `spend(inv)` may take ammo or mana inside the same save, and `lands()` put the ammo
 * down where it fell; what lands() returns is called once that worked.
 */
export function reward(ctx, session, r, { skill, tries = 0, spend = null, lands = null, kills = [r] }) {
  const inv = inventoryOf(ctx, session), rate = Number(ctx.config?.world?.xp_rate) || 1;
  const dead = kills.filter((k) => k.dead && !k.rewarded);
  for (const k of dead) k.rewarded = true;   // a body is only paid for once (splash damage can hit it twice)
  const all = dead.map((k) => {
    const xp = Math.round(k.def?.experience || 0) * rate;
    return { k, shares: xp > 0 ? (ctx.xpShares(session, xp, k) || []).filter(([s, n]) => s && n > 0) : [] };
  });
  const who = [session];
  for (const { shares } of all) for (const [s] of shares) if (!who.includes(s)) who.push(s);
  const show = change(ctx, who, () => {
    if (spend) spend(inv);
    const landed = lands?.();
    if (tries) {
      const up = inv.addSkillTry(skill, tries);
      if (up) session.send({ t: 'skill', skill, level: up, pct: 0 });
    }
    for (const { k, shares } of all) {
      for (const [s, n] of shares) {
        const amount = Math.round(n), lv = inventoryOf(ctx, s).addExp(amount);
        s.send({ t: 'sys', kind: 'info', text: `${s === session ? 'You killed' : 'Your party killed'} ${k.def?.name || k.kind}: ${amount} experience.${lv ? ` You advanced to level ${lv}!` : ''}` });
      }
      ctx.emit('creature:death', k, session);
    }
    return landed;
  });
  show?.();
  for (const s of who) sendStats(ctx, s);
  for (const s of who) if (s !== session) ctx.emit('party:share', s);
}

// ---------- shots: bows, crossbows, small stones and wands (the game's fireShot and shotLands in main.js)

const SLACK = 2;       // metres of extra range for lag
const SMALL_STONE = 1294;   // main.js SMALL_STONE
const SNOWBALL = 2111;      // main.js SNOWBALL (v0.7.315)

/** fighting means your game is there: until then creatures don't see you and players can't hurt you (motion.first, players.mjs) */
export const arrived = (session) => { if (session.motion) session.motion.first = false; };

/** the shot move a player may use with what they hold, or null (main.js shotRange/shotCooldown need the same) */
export function shotMove(game, id, weapon, kind, vocation) {
  const { MOVES } = game['app/data/attacks.js'];
  const m = id && Object.hasOwn(MOVES, id) ? MOVES[id] : null;
  // a class that can't shoot what it holds fights with its fists; for the known wands and rods wandCheck says why not
  if (weaponKind(game, vocation, weapon) === 'fist' && !(m && m.stone) && !game['app/data/wands.js'].WANDS.has(weapon?.id)) return null;
  if (kind === 'wand') {
    if (!weapon || weapon.weaponType !== 'wand') return null;
    return m && m.shot === 'wand' ? m : MOVES.wandBolt;
  }
  if (m && m.stone) return m;   // anyone can throw a small stone
  if (!weapon || weapon.weaponType !== 'distance' || /spear/.test(weapon.name)) return null;   // spears: spears.mjs
  if (m && m.shot === 'bow') return m;
  return game['app/data/ammo.js'].ammoKindOf(weapon) ? MOVES.bowShot : null;
}
export function shotRange(game, move, weapon) {
  const { SHOTS } = game['app/data/attacks.js'], { ammoKindOf, BOW_REACH, reachOf } = game['app/data/ammo.js'];
  if (move.stone) return SHOTS.stone.range;
  if (move.shot === 'throw') return SHOTS.throw.range;
  if (move.shot === 'wand' && weapon) return reachOf(weapon);
  const r = ((weapon && weapon.range) || (move.shot === 'bow' ? 6 : 3)) + 1;
  return move.shot === 'bow' && ammoKindOf(weapon) === 'arrow' ? r * BOW_REACH : r;
}
export function shotCooldown(game, move, weapon) {
  const { SHOTS } = game['app/data/attacks.js'], xb = game['app/data/ammo.js'].ammoKindOf(weapon) === 'bolt';
  if (move.shot === 'bow') return move.heavy ? SHOTS.bow.heavyCd : xb ? SHOTS.bow.xbowCd : SHOTS.bow.cd;
  if (move.shot === 'wand') return move.heavy ? SHOTS.wand.heavyCd : SHOTS.wand.cd;
  return move.stone ? SHOTS.stone.cd : SHOTS.throw.cd;
}
/** main.js loadedAmmo: the chosen ammo, else the first in the bag; the first time, 100 to start with */
function loadedAmmo(ctx, inv, weapon) {
  const { ammoKindOf, AMMO_BY_ID } = ctx.game['app/data/ammo.js'];
  const kind = ammoKindOf(weapon); if (!kind) return null;
  const L = inv.L, pick = L.ammoPick && L.ammoPick[kind];
  if (pick && inv.coins(pick) > 0 && inv.bagIndex(pick) >= 0) return AMMO_BY_ID.get(pick);
  for (const id of L.bag) { const a = AMMO_BY_ID.get(id); if (a && a.ammo === kind && inv.coins(id) > 0) return a; }
  return { gift: kind, id: kind === 'bolt' ? 2543 : 2544 };
}
/** the arrow or bolt for this shot. A character without any gets 100 with the first shot, once for each kind. null: told why not */
function ammoOrGift(ctx, session, inv, weapon) {
  const ammo = loadedAmmo(ctx, inv, weapon), kind = ammo?.gift, L = inv.L;
  if (!kind) return ammo;
  if (L.ammoGift?.[kind]) { warn(session, inv.noAmmo(kind) || `You have no ${kind}s. Durgan Ironbeard on Lootalulu and Scarlet Anne on Kyra sell them.`); return null; }
  let got = false;
  change(ctx, [session], () => { got = inv.give(ammo.id, 100); if (got) { L.ammoGift = { ...L.ammoGift, [kind]: 1 }; inv.changed(); } });
  if (!got) { warn(session, `Make room in your backpack for your first ${kind}s.`); return null; }
  session.send({ t: 'sys', kind: 'note', text: inv.ammoGiftText(kind) });
  return ctx.game['app/data/ammo.js'].AMMO_BY_ID.get(ammo.id);
}

/** what a special arrow or bolt does to the creature it hit (main.js shotLands): poison, fire or cold. Returns the word over it */
function ammoEffect(ctx, C, session, r, ammo, level) {
  if (r.dead || r.player || r.asleep) return '';   // as in the game: creatures only
  const { FX, poisonTotal } = ctx.game['app/data/ammo.js'];
  if (ammo.fx === 'venom' && ctx.poison) { ctx.poison.creature(C, r, poisonTotal(level), session); return 'poisoned'; }
  if (ammo.fx === 'ember') { C.sim.burn(r, FX.emberBurn(level)); r.burnBy = session; r.aggro = true; return 'burning'; }
  if (ammo.fx === 'rime') { C.sim.slow(r, FX.rime.slow, FX.rime.secs); return 'slowed'; }
  return '';
}
/** the others it hurts: a blast everything around the target, a storm the nearest other creature. Returns [{ r, lost }] */
function ammoSplash(ctx, C, session, r, ammo, phys, elem) {
  const { FX } = ctx.game['app/data/ammo.js'], P = session.pos, out = [];
  const others = ammo.fx === 'blast' || ammo.fx === 'storm' && elem ? C.sim.list.filter((o) => o !== r && !o.dead && !o.friend && !o.pet && !o.asleep) : [];
  const hurt = (o, dmg, opts) => {
    const lost = C.sim.hit(o, dmg, P.x, P.z, { ...opts, by: session });
    tell(ctx, session, { t: 'hit', from: { player: session.character.id }, to: whom(o), dmg: lost, kind: 'ranged', ...(lost ? {} : { miss: true }) });
    out.push({ r: o, lost });
  };
  if (ammo.fx === 'blast') {
    for (const o of others) if (Math.hypot(o.x - r.x, o.z - r.z) <= FX.blastRadius + (o.radius || 0.3) && Math.abs(o.y - r.y) <= 2.5) hurt(o, Math.max(1, Math.round(phys * (0.75 + Math.random() * 0.5))), { element: 'physical', blockArmor: true });
  } else {
    let best = null, bd = FX.stormJump;
    for (const o of others) { const d = Math.hypot(o.x - r.x, o.z - r.z); if (d < bd) { bd = d; best = o; } }
    if (best) hurt(best, Math.max(1, Math.round(elem * FX.stormMul)), { element: 'energy', blockArmor: false });
  }
  return out;
}

function shoot(ctx, session, msg, r, C) {
  if (msg.move === 'spearThrow' && isSpear(inventoryOf(ctx, session).equipped('weapon'))) return throwSpear(ctx, session, msg, { r, C });
  const c = session.character, inv = inventoryOf(ctx, session), weapon = inv.equipped('weapon'), G = ctx.game;
  const move = shotMove(G, msg.move, weapon, msg.kind, c.vocation);
  if (!move) return warn(session, msg.kind === 'wand' ? 'You need a wand or rod for that.' : 'You need a bow, a crossbow or small stones for that.');
  const now = ctx.tick.now / 1000;
  const P = session.pos, there = seen(session, r, now), far = shotRange(G, move, weapon) + SLACK, bow = move.shot === 'bow';
  let dist = Math.hypot(there.x - P.x, there.z - P.z);
  if (move.shot === 'wand' && dist - (r.radius || 0.2) > far) dist = wandDistance(ctx, session, r);
  // arrows and bolts really fly: one you aim yourself hits whatever it meets, however far, and walls and rock stop them all
  const aimed = bow && !!msg.aimed;
  if (dist - (r.radius || 0.2) > (aimed ? FAR : far) || (!aimed && tooSteep(ctx, session, r, dist, far))) return;
  if (bow && !clearShot(ctx, session, r)) return warn(session, IN_THE_WAY);
  if (move.shot === 'wand' && !wandReaches(ctx, session, r)) { sendStats(ctx, session); return warn(session, IN_THE_WAY); }   // (the page has taken the mana already)
  const gap = shotCooldown(G, move, weapon) * 0.85, from = move.shot === 'wand' ? shotStart(session, now, gap) : 0;
  if (from === null) return;
  const { SHOTS } = G['app/data/attacks.js'], k = G['app/sim/combat-rules.js'].pointPower(inv.L.attackSkill);

  if (move.shot === 'wand') {
    const { WANDS, wandCheck, rollWand } = G['app/data/wands.js'], { CLASS_KIT } = G['app/data/spells.js'];
    const spec = WANDS.get(weapon.id);
    let dmg, cost = 0;
    if (spec) {
      cost = spec.mana * (move.heavy ? 3 : 1);
      const why = wandCheck(spec, CLASS_KIT[c.vocation] ? c.vocation : 'none', inv.level, c.mana, cost);
      if (why) return warn(session, why);
      const ml = (inv.L.mlvl || 0) + (spec.ml || 0);   // the same magic level as kitFor() in spells.mjs
      dmg = Math.round(rollWand(spec.min, spec.max) * G['app/sim/combat-rules.js'].wandPower(c.vocation, ml));
    } else dmg = 8 + Math.floor(Math.random() * 11) + inv.level;
    if (move.heavy) dmg = Math.round(dmg * SHOTS.wand.heavyMul);
    session.lastShot = from + gap;
    const el = spec ? spec.el : 'energy';
    const lost = C.sim.hit(r, dmg, P.x, P.z, { element: el, blockArmor: false, special: move.power >= 0.7, by: session });
    tell(ctx, session, { t: 'hit', from: { player: c.id }, to: whom(r), dmg: lost, kind: 'wand', ...(lost ? {} : { miss: true }) });
    const kills = [r];
    if (move.heavy) for (const o of [...C.all, ...(ctx.pvp ? ctx.pvp.foes(session, true) : [])]) {
      if (o === r || (o.player && o.player === r.player) || o.dead || o.friend || o.pet || Math.hypot(o.x - r.x, o.z - r.z) >= SHOTS.wand.heavyArea || Math.abs(o.y - r.y) > 3 || !blastReaches(ctx, session, o, { from: r })) continue;
      const l2 = C.sim.hit(o, Math.round(dmg * 0.5), P.x, P.z, { element: el, blockArmor: false, by: session });
      tell(ctx, session, { t: 'hit', from: { player: c.id }, to: whom(o), dmg: l2, kind: 'wand', ...(l2 ? {} : { miss: true }) });
      kills.push(o);
    }
    // the mana is used up and trains magic level, as in the game
    reward(ctx, session, r, { kills, spend: cost ? (iv) => { c.mana = Math.max(0, c.mana - cost); const up = iv.addManaSpent(cost); if (up) session.send({ t: 'skill', skill: 'magic', level: up, pct: 0 }); } : null });
    return;
  }

  const A = G['app/data/ammo.js'], sk = (inv.L.skills && inv.L.skills.distance) || 10, lvl = inv.level;
  const ready = () => drawn(session, now, drawOf(G, move, weapon, msg));
  // main.js fireShot: a held snowball is thrown instead of a stone. It does no harm; a hit trains distance fighting (S65)
  if (move.stone && weapon && weapon.id === SNOWBALL) {
    const si = inv.bagIndex(SNOWBALL);
    if (si < 0) return warn(session, 'You have no snowballs left. Pack more from a pile of snow.');
    const power = ready();
    if (power === null) return;
    tell(ctx, session, { t: 'hit', from: { player: c.id }, to: whom(r), dmg: 0, kind: 'snowball' });
    change(ctx, [session], () => {
      inv.takeOne(si);
      if (!r.dead) { const up = inv.addSkillTry('distance', 1); if (up) session.send({ t: 'skill', skill: 'distance', level: up, pct: 0 }); }
      inv.changed();
    });
    if (!inv.coins(SNOWBALL)) session.send({ t: 'sys', kind: 'note', text: 'That was your last snowball.' });
    return;
  }
  if (move.stone) {
    const stoneId = SMALL_STONE;
    const si = inv.bagIndex(stoneId);
    if (si < 0) return warn(session, 'You have no small stones left.');
    const power = ready();
    if (power === null) return;
    const dmg = Math.max(1, Math.round((1 + Math.random() * (4 + lvl * 0.15)) * (1 + 0.04 * (sk - 10)) * (0.5 + 0.5 * power)));
    const lost = C.sim.hit(r, dmg, P.x, P.z, { element: 'physical', blockArmor: true, by: session });
    tell(ctx, session, { t: 'hit', from: { player: c.id }, to: whom(r), dmg: lost, kind: 'ranged', ...(lost ? {} : { miss: true }) });
    reward(ctx, session, r, { skill: 'distance', tries: 1, spend: (iv) => iv.takeOne(iv.bagIndex(stoneId)), lands: () => stoneReached(ctx, session, stoneId, r) });
    return;
  }

  // bows and crossbows: one arrow or bolt each shot, the game's damage and hit rolls. Below the bow's level it doesn't shoot
  const tooLow = A.bowCheck(weapon, lvl);
  if (tooLow) return warn(session, tooLow);
  const ammo = ammoOrGift(ctx, session, inv, weapon);
  if (!ammo) return;
  const power = ready();
  if (power === null) return;
  const under = lvl < (ammo.level || 0);
  let mul = k * (under ? 0.5 : 1);
  const strong = move.heavy ? SHOTS.bow.heavyMul : SHOTS.bow.soft + (1 - SHOTS.bow.soft) * power;   // 1: drawn all the way
  mul *= SHOTS.bow.mul * strong * G['app/sim/combat-rules.js'].bowPower(c.vocation, lvl);
  const phys = Math.max(1, Math.round(A.rollDamage(lvl, sk, ammo.atk + (weapon.attack || 0)) * mul));
  const elAtk = ammo.el ? ammo.elAtk + (weapon.attack || 0) : 0;
  const elem = elAtk ? Math.max(1, Math.round(A.rollDamage(lvl, sk, elAtk) * mul)) : 0;
  const chance = ammo.hit ? ammo.hit : A.hitChance(sk, dist, ammo.maxHit || 90, (A.BOW_HIT[weapon.id] || 0) + (ammo.hitBonus || 0));
  const hits = aimed || Math.random() * 100 < chance;
  let lost = 0, elLost = 0;
  if (hits) {
    lost = C.sim.hit(r, phys, P.x, P.z, { element: 'physical', blockArmor: ammo.fx !== 'pierce', special: move.power >= 0.7 || ammo.fx === 'heavy', bow: strong * phys / (phys + elem), by: session });
    if (elem && !r.dead) elLost = C.sim.hit(r, elem, P.x, P.z, { element: ammo.el, blockArmor: false, bow: strong * elem / (phys + elem), by: session });
  }   // L79: a miss comes down beside it, as in single player, and it doesn't notice
  const fx = hits ? ammoEffect(ctx, C, session, r, ammo, lvl) : '';
  const { stuck, lands } = arrowReached(ctx, session, ammo, r, hits);
  tell(ctx, session, { t: 'hit', from: { player: c.id }, to: whom(r), dmg: lost + elLost, kind: 'ranged', ...(lost + elLost ? {} : { miss: true }), ...(fx && { fx }), ...(stuck && { stuck: ammo.id }) });
  const also = hits ? ammoSplash(ctx, C, session, r, ammo, phys, elem) : [];
  const ammoId = ammo.id;
  reward(ctx, session, r, { lands, kills: [r, ...also.map((h) => h.r)], skill: 'distance', tries: hits ? A.triesFor(lost + elLost > 0 || also.some((h) => h.lost > 0)) : 1, spend: (iv) => { const i = iv.bagIndex(ammoId); if (i >= 0) iv.takeOne(i); } });
}

/** how a shot is timed: what the page says of how far it was drawn or wound up, and the game's times */
const drawOf = (game, move, weapon, msg) => ({ cd: shotCooldown(game, move, weapon), draw: move.heavy ? 0 : move.stone ? DRAW.stone : DRAW.bow, want: msg.power });

/** `shoot {move, x?, z?}` (S65): a stone, snowball, arrow or bolt thrown or shot at nothing. It uses up one, and lies where it
 *  came down (arrows.mjs). The held weapon and the shot's timing are checked as for `attack`. */
function shootAir(session, msg, ctx) {
  const c = session.character;
  if (!c || session.dead || !(c.hp > 0)) return;
  arrived(session);
  const inv = inventoryOf(ctx, session), weapon = inv.equipped('weapon'), G = ctx.game;
  if (msg.move === 'spearThrow') { if (msg.x !== undefined && msg.z !== undefined) throwSpear(ctx, session, msg, { at: { x: msg.x, z: msg.z } }); return; }
  const move = shotMove(G, msg.move, weapon, weapon?.weaponType === 'wand' ? 'wand' : 'ranged', c.vocation);
  if (!move) return;
  const now = ctx.tick.now / 1000;
  let id, ammo = null;
  if (move.shot === 'wand') return castAir(ctx, session, inv, weapon, move, now);
  if (move.stone) id = weapon && weapon.id === SNOWBALL ? SNOWBALL : SMALL_STONE;
  else {
    const why = G['app/data/ammo.js'].bowCheck(weapon, inv.level);
    if (why) return warn(session, why);
    ammo = ammoOrGift(ctx, session, inv, weapon); if (!ammo) return; id = ammo.id;
  }
  const i = inv.bagIndex(id);
  if (i < 0 || drawn(session, now, drawOf(G, move, weapon, msg)) === null) return;
  const kept = ammo ? arrowKept(ammo) : id === SMALL_STONE;
  change(ctx, [session], () => { inv.takeOne(i); inv.changed(); }, () => (kept ? comesDown(ctx, session, id, msg) : null))?.();
}
/** a wand or rod fired at nothing, or at something that died before it got there: the mana is used up and trains magic level (L5) */
function castAir(ctx, session, inv, weapon, move, now) {
  const { WANDS, wandCheck } = ctx.game['app/data/wands.js'], { CLASS_KIT } = ctx.game['app/data/spells.js'], c = session.character, spec = WANDS.get(weapon.id);
  const gap = shotCooldown(ctx.game, move, weapon) * 0.85, from = shotStart(session, now, gap);
  if (!spec || from === null) return;
  const cost = spec.mana * (move.heavy ? 3 : 1);
  if (wandCheck(spec, CLASS_KIT[c.vocation] ? c.vocation : 'none', inv.level, c.mana, cost)) return;
  session.lastShot = from + gap;
  change(ctx, [session], () => { c.mana = Math.max(0, c.mana - cost); const up = inv.addManaSpent(cost); if (up) session.send({ t: 'skill', skill: 'magic', level: up, pct: 0 }); });
  sendStats(ctx, session);
}
export const messages = { attack, block, shoot: shootAir };

export function start(ctx) {
  ctx.combat = true;   // creatures.mjs leaves telling players about bites to us
  // Who gets the experience for a kill: returns [[session, amount], ...]. Parties (S34) replace this; by default the
  // killer gets it all. Every session listed is saved together with the killer.
  ctx.xpShares ||= (killer, xp) => [[killer, xp]];
  ctx.on('creature:hit', (hit) => {
    const lost = bitten(ctx, hit), melee = hit.kind === 'melee' || hit.kind === 'special';
    // a poisonous creature's bite that drew blood poisons half the time, by the game's rule (main.js creatures.onBite)
    const venom = lost > 0 && melee && ctx.poison ? ctx.game['app/sim/combat-rules.js'].bitePoison(hit.creature.def) : 0;
    if (venom) ctx.poison.give(hit.session, venom);
  });
}

