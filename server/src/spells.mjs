// Spells on the server (S39, first part): `cast` is checked and done here with the game's own spell table and rules
// (app/data/spells.js: SPELLS, CLASS_KIT, spellBlock, rollSpell, GROUP_CD), following castSpell in main.js:
//   attack spells: missile and melee (one target), wave and beam (in front of you), area (round you)
//   healing spells: an instant heal, or regeneration over time (ticked in regen.mjs)
//   conjuring: makes the item (into the backpack, else the chest); ammunition and food only while the backpack has room
// Mana is used up and trains magic level, cooldowns and the group exhaustion are kept per player, kills pay out through
// combat's reward() (experience shared by ctx.xpShares, then `creature:death` for loot).
// Runes (`rune`): healing (yourself), missiles (with burning), paralyse, area blasts, bombs, polymorph and drunk; the rune
// is used up from the backpack and the rune exhaustion kept.
// Support spells with a buff (haste, magic shield, protector, light) set session.buffs; combat's bitten() applies the
// magic shield and protector, and the utility spells rope, levitate, Hunter's Eye and shapeshift (others see it: disguise.mjs). Field runes leave lasting fields (fields.mjs), and the
// Destroy Field, Destroy Magic Wall and Disintegrate runes clear them, walls and bodies. What a rune does to creatures and bodies happens
// when its stone lands (L147); whom an attack rune hits is settled as it is thrown. Antidote cures, Stealth hides you from
// creatures until you attack (creatures.mjs). Convince and animate dead make summons that follow their owner (pets.mjs) for 3 minutes.

import { begun, seen, soon } from './late.mjs';
import { inventoryOf, sendStats, change, giveOrChest } from './inventory.mjs';
import { maxHp } from './characters.mjs';
import { nearby } from './players.mjs';
import { arrived, reward, tell, whom } from './combat.mjs';
import { IN_THE_WAY, blastReaches, boltReaches, castTime } from './arrows.mjs';
import { addFields, addWall, clearFields, clearWalls } from './fields.mjs';

const SLACK = 2;        // metres of extra range for lag
const EYES = 3;         // metres further that a rune can be aimed in first person (traceRay in main.js)
const r2 = (v) => Math.round(v * 100) / 100;
const LAG = 1.2;        // metres: melee-shaped spells

/** the game's currentKit() for a player on the server */
/** a buff of the player's that is still on, or null (the game's buff()) */
export function buffOf(ctx, session, kind) { const b = session.buffs && session.buffs[kind]; return b && ctx.tick.now / 1000 < b.until ? b : null; }

/** the game's currentKit() for a player on the server */
export function kitFor(ctx, c, inv) {
  const { CLASS_KIT, weaponSpells } = ctx.game['app/data/spells.js'], V = ctx.game['app/data/vocations.js'], { WANDS } = ctx.game['app/data/wands.js'];
  const key = CLASS_KIT[c.vocation] ? c.vocation : 'none', base = CLASS_KIT[key] || CLASS_KIT.none, L = inv.L, lv = inv.level;
  const skills = L.skills || {}, ml = (L.mlvl || 0) + ((WANDS.get(L.equip && L.equip.weapon) || {}).ml || 0);
  return { ...base, vocation: key, level: lv, magic: ml, skill: V.mainSkill(key, skills), mana: V.maxManaFor(key, lv), skills, blow: weaponSpells(base, inv.equipped('weapon'), L.attackSkill) };
}

const alive = (r) => r && !r.dead && !r.friend && !r.pet;

function nearest(C, P, range, ok = () => true) {
  let best = null, bd = Infinity;
  for (const r of C.all) {
    if (!alive(r) || Math.abs(r.y - P.y) > 4) continue;
    const d = Math.hypot(r.x - P.x, r.z - P.z) - (r.radius || 0.2);
    if (d <= range + 0.5 && d < bd && ok(r)) { bd = d; best = r; }
  }
  return best;
}

// The utility spells the server takes. Magic rope: the rope spots are cave ways the movement check already allows. The
// beacon (S58) needs your body: where you last died, for as long as the game keeps a body (CORPSE_CONFIG.decayMs), kept
// in L.body. Main.js numbers: LEV, HUNT_EYE, SHAPE_SECS, BEACON_SECS, BODY_MS.
const UTILITY = new Set(['rope', 'levitate', 'huntEye', 'shapeshift', 'beacon']);
export const BEACON_SECS = 180, BODY_MS = 60 * 60e3;
export const LEV = { floor: 3.9, low: 1.3, hover: 1.15, secs: 4, rest: 8 };
export const HUNT_EYE = { secs: 15, range: 40, speed: 1.15 };
export const SHAPE_SECS = 30;

/** The page let it go and the server doesn't: say why, and give the page back the mana and the wait that it has counted already (L86) */
function refuse(ctx, session, what, text) {
  sendStats(ctx, session);
  session.send({ t: 'unspent', ...what });
  if (text) session.send({ t: 'sys', kind: 'warn', text });
}

export function cast(session, msg, ctx) {
  const c = session.character;
  if (!c || session.dead || !(c.hp > 0)) return;
  arrived(session);
  const warn = (text) => session.send({ t: 'sys', kind: 'warn', text });
  const S = ctx.game['app/data/spells.js'], sp = Object.hasOwn(S.SPELLS, msg.spell) ? S.SPELLS[msg.spell] : null;
  if (!sp) return warn('There is no such spell.');
  const inv = inventoryOf(ctx, session), kit = kitFor(ctx, c, inv), id = msg.spell;
  if (kit.vocation === 'none' && !/^practise/.test(id) && !sp.anyone) return warn('A Human only knows Practice Light and Practice Healing.');
  const now = ctx.tick.now / 1000, M = session.magic ||= { cd: {}, group: {} };
  const w = inv.equipped('weapon');
  const why = S.spellBlock(id, kit, { mana: c.mana, now, cd: M.cd, group: M.group, hasWeapon: !!(w && ['sword', 'axe', 'club', 'distance'].includes(w.weaponType)) });
  if (why) return warn({ 'Cooling down': 'Too soon. Wait a moment.', 'Wait a moment': 'Too soon. Wait a moment.', 'Not enough mana': 'You do not have enough mana.' }[why] || `${sp.name}: ${why.toLowerCase()}.`);
  const isAttack = sp.group === 'attack', isHeal = sp.group === 'healing', conjure = sp.utility === 'conjure';
  const isBuff = sp.group === 'support' && !!sp.buff, util = UTILITY.has(sp.utility) ? sp.utility : null;
  if (!isAttack && !isHeal && !conjure && !isBuff && !util) return warn(`${sp.name} doesn't work on the server yet.`);
  if (conjure && !S.conjureFits(sp, inv)) return warn(inv.fullText());   // the Ranger's ammunition, food
  if (util === 'huntEye' && (inv.perks.huntEye || 0) < 3) return warn('Learn Hunter’s Eye rank 3 in the Ability Tree first.');
  if (util === 'levitate' && session.levitate && Date.now() < session.levitate.until) return warn('You are already levitating.');
  if (util === 'beacon') {   // main.js castBeacon
    const B = inv.L.body;
    if (!B || Date.now() > B.time + BODY_MS) return warn('You have no body lying anywhere.');
    if (B.area !== session.area) return warn(`Your body lies on ${B.area === 'island' ? 'the islands' : ctx.world.has(B.area) ? 'the ' + ctx.world.get(B.area).name : 'another map'}. Cast it there.`);
  }

  const C = ctx.creatures && ctx.creatures.get(session.area), P = session.pos;
  let target = null;
  // walls stop spells as they stop arrows. What goes for one target picked it when the cast began, the others look as they go off
  const ago = sp.shape === 'missile' || sp.shape === 'melee' ? castTime(ctx) : 0, no = (text) => refuse(ctx, session, { spell: id }, text);
  const reaches = (r) => (sp.shape === 'missile' ? boltReaches(ctx, session, r, ago) : blastReaches(ctx, session, r, { ago }));
  if (isAttack && (sp.shape === 'missile' || sp.shape === 'melee')) {
    const player = msg.target && msg.target.player;
    if (player !== undefined && !(C && ctx.pvp && (target = ctx.pvp.foe(session, player, reaches)))) return no();   // foe() says why not
    target = target || (msg.target && C ? C.byNid(msg.target.nid) : C ? nearest(C, P, sp.range, reaches) || (sp.needTarget && nearest(C, P, sp.range)) : null);
    if (target && !alive(target)) target = null;
    if (target) {
      const there = seen(session, target, now), d = Math.hypot(there.x - P.x, there.z - P.z) - (target.radius || 0.2);
      if (d > (sp.shape === 'melee' ? 1.6 + LAG : sp.range + SLACK) || Math.abs(target.y - P.y) > 6) target = null;
    }
    if (target && !target.player && !reaches(target)) return no(IN_THE_WAY);   // (foe() has looked already)
    if (sp.needTarget && !target) return no(sp.range <= 1 ? 'Get next to a creature first.' : 'No creature in range.');
  }

  if (isAttack) session.stealth = 0;   // attacking breaks invisibility
  // the mana and the cooldowns are spent now, as in the game
  const from = begun(session, now, Math.max(M.cd[id] || 0, M.group[sp.group] || 0));
  M.cd[id] = from + sp.cooldown; M.group[sp.group] = from + (S.GROUP_CD[sp.group] || 1);
  const spend = (iv) => { c.mana = Math.max(0, c.mana - sp.mana); const up = iv.addManaSpent(sp.mana); if (up) session.send({ t: 'skill', skill: 'magic', level: up, pct: 0 }); };

  if (isBuff) {   // the game's applyBuff: haste, magic shield, protector, light
    const b = sp.buff;
    change(ctx, [session], () => spend(inv));
    (session.buffs ||= {})[b.kind] = { until: now + b.duration, mul: b.mul || 1, name: sp.name };
    session.send({ t: 'buff', kind: b.kind, secs: b.duration, ...(b.mul && { mul: b.mul }), name: sp.name });
    sendStats(ctx, session);
    return;
  }

  if (util) {   // utility spells (main.js castSpell): the game moves you or draws the change; the server spends and allows it
    change(ctx, [session], () => spend(inv));
    if (util === 'levitate') {   // up or down a ledge, or a hover: the movement check lets you leave the ground for a moment
      session.levitate = { until: Date.now() + (LEV.secs + 2) * 1000, x: P.x, y: P.y, z: P.z };
      M.cd.levitate = Math.max(M.cd.levitate || 0, now + LEV.secs + LEV.rest);
      session.send({ t: 'buff', kind: 'levitate', secs: LEV.secs, name: sp.name });
    }
    if (util === 'huntEye') {
      (session.buffs ||= {}).huntEye = { until: now + HUNT_EYE.secs, mul: HUNT_EYE.speed, name: sp.name };
      session.send({ t: 'buff', kind: 'huntEye', secs: HUNT_EYE.secs, mul: HUNT_EYE.speed, name: sp.name });
    }
    if (util === 'beacon') { const B = inv.L.body; session.send({ t: 'buff', kind: 'beacon', secs: BEACON_SECS, name: sp.name }); session.send({ t: 'sys', kind: 'info', text: `A beam of light falls from the sky over your body (${Math.round(Math.hypot(B.x - P.x, B.z - P.z))} m away).` }); }
    if (util === 'shapeshift') {   // the game picks the creature; disguise.mjs shows it to the others
      session.disguiseOk = { until: Date.now() + 10000, secs: SHAPE_SECS, any: false };
      session.send({ t: 'buff', kind: 'shapeshift', secs: SHAPE_SECS, name: sp.name });
    }
    sendStats(ctx, session);
    return;
  }

  if (isHeal || conjure) {
    let got = 0;
    const made = conjure ? S.conjured(sp) : [];
    change(ctx, [session], () => {
      spend(inv);
      if (conjure) { for (const [item, n] of made) giveOrChest(ctx, inv, item, n); return; }
      if (sp.regen) { session.hot = { left: sp.regen.duration, every: sp.regen.every, t: sp.regen.every, amount: sp.regen.amount }; return; }
      const before = c.hp;
      c.hp = Math.min(maxHp(c, ctx), c.hp + Math.round(S.rollSpell(sp, kit) * (1 + ((inv.perks && inv.perks.healing) || 0))));
      got = c.hp - before;
    });
    if (sp.foods) session.send({ t: 'sys', kind: 'note', text: `You summoned ${ctx.game['app/game/inventory.js'].countNames(made)}.` });   // the page can't know which
    if (isHeal) cureParalyze(session);
    if (got) session.send({ t: 'sys', kind: 'info', text: `${sp.name}: +${got}` });
    sendStats(ctx, session);
    if (sp.party && isHeal) healParty(ctx, session, sp, kit, inv);
    return;
  }

  // attack: who it hits
  const hits = [], all = C ? [...C.all, ...(ctx.pvp ? ctx.pvp.foes(session, true) : [])] : [];   // hits: [creature or player, power, blast]
  const f = msg.x !== undefined ? Math.atan2(msg.x - P.x, msg.z - P.z) : target ? Math.atan2(target.x - P.x, target.z - P.z) : (P.yaw || 0);
  if (sp.shape === 'wave' || sp.shape === 'beam') {
    const beam = sp.shape === 'beam';
    for (const r of all) {
      if (!alive(r)) continue;
      const dx = r.x - P.x, dz = r.z - P.z, d = Math.hypot(dx, dz);
      let a = Math.atan2(dx, dz) - f; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const side = Math.sin(a) * d;
      const inside = beam ? (Math.cos(a) > 0 && side < 0.45 + (r.radius || 0.2)) : a < 0.6 + (0.35 + (r.radius || 0)) / Math.max(d, 0.5);
      if (d - (r.radius || 0.2) <= sp.range + 0.4 && inside && Math.abs(r.y - P.y) < 3 && reaches(r)) hits.push([r, 0.45, false]);
    }
  } else if (sp.shape === 'area') {
    const R = sp.range + (sp.rows || 0) * 0.9;
    for (const r of all) {
      if (!alive(r)) continue;
      const d = Math.hypot(r.x - P.x, r.z - P.z);
      if (d - (r.radius || 0.2) <= R + 0.3 && Math.abs(r.y - P.y) < 2 && reaches(r)) hits.push([r, 0.7, !!sp.launch || R >= 3]);
    }
  } else if (id === 'divineMissile' && !target) {
    const x = P.x + Math.sin(f) * 0.9, z = P.z + Math.cos(f) * 0.9;   // the single square in front of you
    for (const r of all) if (alive(r) && Math.hypot(r.x - x, r.z - z) - (r.radius || 0.2) < 0.5 && Math.abs(r.y - P.y) < 1.5 && blastReaches(ctx, session, r)) hits.push([r, 0.6, false]);
  } else if (target) hits.push([target, sp.shape === 'melee' ? 0.9 : id === 'whirlwindThrow' ? 0.7 : 0.6, false]);

  const opts = { element: sp.element, blockArmor: !!sp.blockArmor, by: session };
  for (const [r, power, blast] of hits) {
    if (r.dead) continue;
    const lost = C.sim.hit(r, S.rollSpell(sp, kit), P.x, P.z, { ...opts, ...(power >= 0.7 && { special: true }), ...(blast && { blast: true }) });
    tell(ctx, session, { t: 'hit', from: { player: c.id }, to: whom(r), dmg: lost, kind: 'spell', ...(lost ? {} : { miss: true }) });
  }
  reward(ctx, session, target || (hits[0] && hits[0][0]) || null, { kills: hits.map(([r]) => r), spend });
}

// ---------- runes (the game's useRune in main.js, with app/data/runes.js)

const RUNE_KINDS = new Set(['heal', 'missile', 'area', 'field', 'paralyze', 'polymorph', 'drunk', 'wall', 'prison', 'convince', 'animate', 'chameleon', 'cure', 'stealth', 'destroyfield', 'destroywall', 'disintegrate']);
// main.js: summons last 3 minutes; mages may have 3, others 2; the mana to convince each kind (from the server's monster files)
const STONE_SPEED = 16, BOLT_SPEED = { missile: 22, paralyze: 20, convince: 20 };   // metres a second (main.js throwStone, useRune)
const SUMMON_SECS = 180, MAX_SUMMONS = 2, MAGE_SUMMONS = 3;
const CONVINCE_MANA = { Rat: 200, 'Cave Rat': 250, Rabbit: 220, 'Poison Spider': 270, Skeleton: 300, Ghoul: 450, Orc: 300, Troll: 290, Minotaur: 330, 'Minotaur Guard': 550, 'Minotaur Archer': 390, Monk: 600, Deer: 260, Horse: 350, Cow: 300, Goblin: 290 };
const summonsOf = (C, session) => [...C.all].filter((r) => r.friend && !r.pet && !r.dead && r.owner && r.owner.session === session);
function summon(ctx, C, session, r) {   // the game's makeFriend, following its owner like a pet does (pets.mjs)
  r.friend = true; r.friendUntil = C.sim.clock + SUMMON_SECS; r.aggro = false; r.pending = r.goal = null; r.atkT = 0.8;
  if (ctx.pets && ctx.pets.ownerOf) r.owner = ctx.pets.ownerOf(session);
  const secs = () => Math.max(1, Math.ceil(r.friendUntil - C.sim.clock));   // their game marks it as yours, and doesn't aim at it (L8)
  r.tag = { t: 'pet', nid: r.nid, owner: session.character.id, id: `summon${r.nid}`, name: r.def.name, level: 1, ride: false, get summon() { return secs(); } };
}
/** Paralyze on a player (main.js paralyzeMe): they crawl for 20 s, and any healing spell or rune of theirs ends it */
function paralyzePlayer(ctx, by, victim, r) {
  const now = ctx.tick.now / 1000;
  (victim.buffs ||= {}).paralyze = { from: now, until: now + r.pvpSecs, mul: r.pvpSpeed, name: by.character.name };
  victim.send({ t: 'buff', kind: 'paralyze', secs: r.pvpSecs, mul: r.pvpSpeed, name: by.character.name });
}
/** Mass Healing (healParty in the game): your party members close by are healed as well, each with a roll of their own */
function healParty(ctx, session, sp, kit, inv) {
  const S = ctx.game['app/data/spells.js'], c = session.character, P = session.pos, healed = [], missed = [];
  if (!ctx.party) return;
  for (const s of ctx.players.values()) {
    const o = s.character;
    if (s === session || !s.pos || s.area !== session.area || s.dead || !(o.hp > 0) || !ctx.party.same(c.id, o.id)) continue;
    const why = S.partyReach(sp, P, s.pos, LAG);
    if (why) { if (o.hp < maxHp(o, ctx) * S.HEAL_HURT) missed.push({ name: o.name, why, away: Math.hypot(s.pos.x - P.x, s.pos.z - P.z) }); continue; }
    const before = o.hp;
    o.hp = Math.min(maxHp(o, ctx), o.hp + Math.round(S.rollSpell(sp, kit) * (1 + ((inv.perks && inv.perks.healing) || 0))));
    cureParalyze(s);
    const got = Math.round(o.hp - before);
    if (got) { healed.push(`${o.name} +${got}`); s.send({ t: 'sys', kind: 'info', text: `${c.name}'s ${sp.name}: +${got}` }); }
    sendStats(ctx, s);
    // the green crosses on them, for everyone who sees them and for themselves (F107: the look of the spell, as in a game without a server)
    const show = { t: 'fx', from: c.id, ar: s.area, o: 's', n: 'heal', a: [[r2(s.pos.x), r2(s.pos.y), r2(s.pos.z)], { ...sp.fx, n: 2 }] };
    s.send(show);
    for (const near of nearby(ctx, s, 60)) if (near !== s && (near === session || near.sees.has(s))) near.send(show);
  }
  if (healed.length) session.send({ t: 'sys', kind: 'info', text: `${sp.name}: ${healed.join(', ')}` });
  const text = S.partyMissed(sp, missed);   // L148: the mana is gone, so say why a friend got nothing
  if (text) session.send({ t: 'sys', kind: 'note', text });
}
function cureParalyze(session) {
  if (!session.buffs?.paralyze) return;
  delete session.buffs.paralyze;
  session.send({ t: 'buff', kind: 'paralyze', secs: 0 });
}
/** no walls or fields from runes there: in a safe zone, or in the house of a player who hasn't let you in */
const noRunes = (ctx, session, p) => !!ctx.game['app/game/zones.js'].protectedAt(session.area, p) || !!ctx.buildings?.shut?.(session.area, p, session.character.id);
const runeCdKey = (r) => (r.kind === 'heal' || r.kind === 'cure' ? 'H' : r.kind === 'chameleon' || r.kind === 'stealth' ? 'S' : 'A');

export function rune(session, msg, ctx) {
  const c = session.character;
  if (!c || session.dead || !(c.hp > 0)) return;
  arrived(session);
  const warn = (text) => session.send({ t: 'sys', kind: 'warn', text });
  const RN = ctx.game['app/data/runes.js'], r = RN.RUNES.find((x) => x.id === msg.rune);
  if (!r || r.kind === 'blank') return warn('There is no such rune.');
  const inv = inventoryOf(ctx, session), kit = kitFor(ctx, c, inv);
  if (inv.bagIndex(r.item) < 0) return warn(`You have no ${r.name} in your backpack.`);
  if (kit.level < (r.lvl || 0)) return warn(`${r.name} needs level ${r.lvl} (yours: ${kit.level})`);
  if (kit.magic < r.maglv) return warn(`${r.name} needs magic level ${r.maglv} (yours: ${kit.magic})`);
  if (!RUNE_KINDS.has(r.kind)) return warn(`${r.name} doesn't work on the server yet.`);
  const now = ctx.tick.now / 1000, M = session.magic ||= { cd: {}, group: {} }, key = 'rune' + runeCdKey(r);
  const from = begun(session, now, M.group[key]);
  if (from > now) return warn('Too soon. Wait a moment.');

  const C = ctx.creatures && ctx.creatures.get(session.area), P = session.pos, range = RN.RUNE_RANGE + EYES;
  const no = (text) => refuse(ctx, session, { rune: r.id }, text), single = ['missile', 'paralyze', 'convince'].includes(r.kind);   // (the others can be aimed at a spot)
  let creature = null;
  if (r.kind === 'heal') {   // yourself, or the creature you aim at in first person (healCreature in main.js)
    creature = msg.target?.nid !== undefined && C ? C.byNid(msg.target.nid) : null;
    if (msg.target && (!creature || creature.dead || creature.asleep || Math.hypot(creature.x - P.x, creature.z - P.z) - (creature.radius || 0.2) > range + SLACK || Math.abs(creature.y - P.y) > 6)) return warn('Aim at a creature close by, or at nothing to heal yourself.');
  } else if (msg.target && msg.target.player !== undefined && (single || msg.x === undefined)) {   // (aimed at a player, the others go off where they stood, L86)
    if (r.kind === 'convince') return warn("You can't convince a player.");
    if (!single) return warn('That rune has to be aimed at a spot.');
    if (!(C && ctx.pvp && (creature = ctx.pvp.foe(session, msg.target.player, (o) => boltReaches(ctx, session, o))))) return no();   // foe() says why not
  } else if (msg.target && msg.target.nid !== undefined && C) creature = C.byNid(msg.target.nid);
  if (creature && r.kind !== 'heal' && (!alive(creature) || Math.hypot(creature.x - P.x, creature.z - P.z) - (creature.radius || 0.2) > range + SLACK || Math.abs(creature.y - P.y) > 6)) creature = null;
  const wide = !creature && !msg.target && r.kind === 'missile' && msg.x !== undefined;   // aimed at nothing in first person: it flies past
  if (!creature && !msg.target && r.kind !== 'heal' && C && !wide && (single || msg.x === undefined)) creature = nearest(C, P, RN.RUNE_RANGE, (o) => boltReaches(ctx, session, o)) || nearest(C, P, RN.RUNE_RANGE);
  if (!wide && (r.kind === 'missile' || r.kind === 'paralyze') && !creature) return no('No creature in range.');
  // where an area rune lands: on the creature, at x/z (within range), else 4 m ahead
  let cx, cz, yaw = P.yaw || 0;
  if (creature) { cx = creature.x; cz = creature.z; yaw = Math.atan2(cx - P.x, cz - P.z); }
  else if (msg.x !== undefined && Math.hypot(msg.x - P.x, msg.z - P.z) <= range + SLACK) { cx = msg.x; cz = msg.z; yaw = Math.atan2(cx - P.x, cz - P.z); }
  else { const ahead = r.kind === 'wall' ? 2 : 4; cx = P.x + Math.sin(yaw) * ahead; cz = P.z + Math.cos(yaw) * ahead; }   // walls land 2 m ahead, the rest 4 m
  const cy = creature ? creature.y : msg.y !== undefined && Math.abs(msg.y - P.y) <= 6 ? msg.y : P.y;   // (y: up or down the stairs, L86)
  // what flies at a creature, or goes off at a spot, needs a way there. (Healing, and raising or clearing something, don't ask)
  const spotY = (x, z) => { const h = ctx.world.heightAt?.(session.area, x, z, cy + 1); return Number.isFinite(h) ? h : cy; }, blast = ['area', 'field', 'polymorph', 'drunk'].includes(r.kind);
  if (creature ? (single || blast) && !creature.player && !boltReaches(ctx, session, creature) : blast && !blastReaches(ctx, session, { x: cx, y: spotY(cx, cz), z: cz })) return no(IN_THE_WAY);
  const from0 = { x: cx, y: blast ? spotY(cx, cz) : cy, z: cz }, caught = (o) => blastReaches(ctx, session, o, { from: from0 });   // no closed wall between where it goes off and o

  const flies = Math.hypot(cx - P.x, cz - P.z) / (BOLT_SPEED[r.kind] || STONE_SPEED);   // seconds until the thrown stone lands
  // walls and fields show then. The thrower threw it a little earlier than the server heard of it, and hears back a little later
  const shows = (s) => (s === session ? Math.max(0, flies - (session.rtt || 0)) : flies);
  const area = session.area, here = () => ctx.players.get(c.id) === session && session.area === area;   // whoever left the world or this map in the meantime does nothing here any more
  const onLanding = (go, early = 0) => { const wait = flies - early; if (wait > 0) soon(ctx, wait, go); else go(); };
  const takeRune = () => change(ctx, [session], () => { const i = inv.bagIndex(r.item); if (i >= 0) inv.takeOne(i); });
  if (r.kind === 'cure') {   // main.js useRune: Antidote cures poison (poison.mjs listens for player:cure)
    M.group[key] = from + RN.RUNE_COOLDOWN.heal;
    takeRune();
    ctx.emit('player:cure', session);
    return;
  }
  if (r.kind === 'stealth') {   // custom/invisible.lua: creatures can't see you until it wears off, or you attack
    M.group[key] = from + 2;
    takeRune();
    session.stealth = Date.now() + r.duration * 1000;
    session.send({ t: 'buff', kind: 'stealth', secs: r.duration, name: r.name });
    return;
  }
  if (r.kind !== 'chameleon' && r.kind !== 'heal') session.stealth = 0;   // attacking breaks invisibility
  if (r.kind === 'destroyfield' || r.kind === 'destroywall' || r.kind === 'disintegrate') {   // main.js: the cleaning runes, where they land
    let n = 0;
    if (r.kind === 'destroyfield') n = clearFields(ctx, session.area, cx, cz, 1.6, shows);
    else if (r.kind === 'destroywall') n = clearWalls(ctx, session.area, cx, cz, 1.8, shows);
    else n = ctx.loot?.lies?.(area, cx, cz, 1.6) ? 1 : 0;
    // with nothing there the rune is kept, as Animate Dead does (L37)
    if (!n) return warn(r.kind === 'disintegrate' ? 'There is no body there.' : r.kind === 'destroyfield' ? 'There is no field there.' : 'There is no wall there.');
    M.group[key] = from + RN.RUNE_COOLDOWN.attack;
    takeRune();
    if (r.kind === 'disintegrate') onLanding(() => ctx.loot.crumble(area, cx, cz, 1.6));
    return;
  }
  if (r.kind === 'chameleon') {   // main.js castChameleon: the game picks the look; the server lets you show it (disguise.mjs)
    M.group[key] = from + 2;
    change(ctx, [session], () => { const i = inv.bagIndex(r.item); if (i >= 0) inv.takeOne(i); });
    session.disguiseOk = { until: Date.now() + 10000, secs: r.duration, any: true };
    return;
  }
  if (r.kind === 'convince' || r.kind === 'animate') {
    if (!C) return;
    const most = ['sorcerer', 'druid', 'necromancer'].includes(c.vocation) ? MAGE_SUMMONS : MAX_SUMMONS;
    const full = () => summonsOf(C, session).length + (session.rising || 0) >= most;   // rising: those whose rune is still in the air
    if (full()) return warn('You cannot control more creatures.');
    if (r.kind === 'convince') {
      if (!creature || creature.player) return warn(creature ? "You can't convince a player." : 'Aim at a creature.');
      if (creature.friend) return warn('That one is already on your side.');
      if (creature.wooed > now) return warn('Another rune is already on its way to that one.');
      const cost = CONVINCE_MANA[creature.def.name] || 0, name = creature.def.name.toLowerCase();
      if (!(creature.def.flags && creature.def.flags.convinceable) || !cost) return warn(`You can't convince a ${name}.`);
      if (c.mana < cost) return warn(`Convincing a ${name} takes ${cost} mana.`);
      M.group[key] = from + RN.RUNE_COOLDOWN.attack;
      creature.wooed = now + flies + 0.1;
      change(ctx, [session], () => { c.mana -= cost; const i = inv.bagIndex(r.item); if (i >= 0) inv.takeOne(i); });
      sendStats(ctx, session);
      session.rising = (session.rising || 0) + 1;
      onLanding(() => {
        session.rising--;
        if (!here()) return;
        if (!alive(creature) || creature.gone) return warn(`Your rune came too late for the ${name}.`);
        summon(ctx, C, session, creature);
        session.send({ t: 'sys', kind: 'note', text: `The ${name} follows you now (${SUMMON_SECS / 60} min).` });
      });
      return;
    }
    // animate dead: the nearest body close by rises as a skeleton
    const ax = msg.x !== undefined ? cx : P.x, az = msg.x !== undefined ? cz : P.z;
    let body = null, bd = 3.5;
    for (const o of C.sim.list) if (o.dead && !o.risen && !o.dust) { const d = Math.hypot(o.x - ax, o.z - az); if (d < bd) { bd = d; body = o; } }
    if (!body) return warn('There is no corpse close by.');
    M.group[key] = from + RN.RUNE_COOLDOWN.attack;
    change(ctx, [session], () => { const i = inv.bagIndex(r.item); if (i >= 0) inv.takeOne(i); });
    body.risen = true;   // nobody else can raise it now
    session.rising = (session.rising || 0) + 1;
    const wait = Math.hypot(body.x - P.x, body.z - P.z) / STONE_SPEED;   // (the stone flies to the body)
    soon(ctx, wait, () => {
      session.rising--;
      if (!here()) { body.risen = false; return; }
      if (!body.loot?.length) body.dust = true;   // (with something left in it, it goes on lying there)
      ctx.loot?.dust?.(area, [body]);
      const sk = C.add('Skeleton', body.x, body.z, P.yaw || 0, body.y);
      if (sk) { summon(ctx, C, session, sk); session.send({ t: 'sys', kind: 'note', text: `A skeleton rises to serve you (${SUMMON_SECS / 60} min).` }); }
    });
    return;
  }
  if (['wall', 'prison', 'field'].includes(r.kind) && noRunes(ctx, session, { x: cx, y: cy, z: cz })) return warn("You can't do that in a safe zone.");
  if (r.kind === 'wall' || r.kind === 'prison') {   // the game's addWall: walls, or a prison of eight round the spot
    const near = Math.hypot(cx - P.x, cz - P.z);
    if (r.kind === 'wall' && near < 0.9) return warn('Too close: step back first.');
    if (r.kind === 'prison' && near < 1.8) return warn('Too close: the prison would close on you.');
    for (const s of ctx.pvp ? ctx.players.values() : []) {   // nobody gets walled in by someone who may not fight them
      if (s === session || s.area !== session.area || Math.hypot(s.pos.x - cx, s.pos.z - cz) > (r.kind === 'wall' ? 1.2 : 2.3) || ctx.party?.same(s.character.id, c.id)) continue;
      const no = ctx.pvp.spared(session, s);
      if (no) return warn(no);
    }
    M.group[key] = from + RN.RUNE_COOLDOWN.attack;
    change(ctx, [session], () => { const i = inv.bagIndex(r.item); if (i >= 0) inv.takeOne(i); });
    const spots = r.kind === 'wall' ? [[0, 0]] : [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    for (const [i, j] of spots) {
      const x = cx + i, z = cz + j, h = ctx.world.heightAt ? ctx.world.heightAt(session.area, x, z, cy + 1) : null;
      const y = Number.isFinite(h) ? h : cy;
      if (!noRunes(ctx, session, { x, y, z })) addWall(ctx, session.area, r, x, y, z, shows);   // none inside a house: L144
    }
    return;
  }
  M.group[key] = from + (r.kind === 'heal' ? RN.RUNE_COOLDOWN.heal : RN.RUNE_COOLDOWN.attack);
  const spend = (iv) => { const i = iv.bagIndex(r.item); if (i >= 0) iv.takeOne(i); };
  if (r.kind === 'heal') {
    let got = 0;
    change(ctx, [session], () => {
      spend(inv);
      if (creature) { creature.hp = Math.min(creature.maxHp, creature.hp + RN.rollRune(r, kit)); return; }
      const before = c.hp;
      c.hp = Math.min(maxHp(c, ctx), c.hp + Math.round(RN.rollRune(r, kit) * (1 + ((inv.perks && inv.perks.healing) || 0))));
      got = c.hp - before;
    });
    if (!creature) cureParalyze(session);
    if (got) session.send({ t: 'sys', kind: 'info', text: `${r.name}: +${got}` });
    sendStats(ctx, session);
    return;
  }

  const hits = [];   // [creature, dmg, opts]
  let also = null;   // what it does besides, as it lands
  const by = session;
  if (r.kind === 'missile' && creature) {
    const dmg = RN.rollRune(r, kit);
    if (!r.burn || dmg > 0) hits.push([creature, dmg, { element: r.element, blockArmor: false, by }]);
    if (r.burn && !creature.player) also = () => { if (!alive(creature)) return; C.sim.burn(creature, r.burnTotal(kit.level, kit.magic)); creature.aggro = true; creature.burnBy = session; };
  } else if (r.kind === 'missile') {
    // it hit nothing
  } else if (r.kind === 'paralyze' && creature.player) {
    paralyzePlayer(ctx, session, creature.player, r);
    ctx.pvp.attacked(session, creature.player);
  } else if (r.kind === 'paralyze') {
    also = () => { if (alive(creature)) C.sim.slow(creature, r.slow, r.duration); };
  } else {
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const tiles = RN.areaTiles(r.area).map(([rt, fw]) => ({ x: cx + rt * cs + fw * sn, z: cz - rt * sn + fw * cs }));
    if (r.kind === 'polymorph' || r.kind === 'drunk') {
      also = () => {
        for (const o of C ? [...C.all] : []) {   // creatures only, as in the game, and those that are there when it lands
          if (!alive(o) || Math.abs(o.x - cx) > 1.5 + (o.radius || 0.2) || Math.abs(o.z - cz) > 1.5 + (o.radius || 0.2) || !caught(o)) continue;
          if (r.kind === 'drunk') C.sim.drunk(o, r.duration); else C.sim.polymorph(o, r.duration);
        }
      };
    } else {
      const F = r.kind === 'field' ? RN.FIELDS[r.field] : null;
      for (const o of C ? [...C.all, ...(ctx.pvp ? ctx.pvp.foes(session, true) : [])] : []) {
        if (!alive(o)) continue;
        const rad = o.radius || 0.2;
        const inside = F ? tiles.some((t) => Math.hypot(t.x - o.x, t.z - o.z) < 0.55 + rad * 0.8)
          : tiles.some((t) => Math.hypot(t.x - o.x, t.z - o.z) < 0.55 + rad * 0.8 && Math.abs(from0.y - o.y) < 1.5 + (o.height || (o.player ? 1.7 : 0)));
        if (inside && caught(o)) hits.push([o, F ? F.damage : RN.rollRune(r, kit), { element: F ? F.element : r.element, blockArmor: false, blast: true, special: true, by }]);
      }
    }
  }
  if (r.kind === 'field') {   // fields lie where the rune landed for their duration (fields.mjs); only bombs hurt at once
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    addFields(ctx, session.area, RN.areaTiles(r.area).map(([rt, fw]) => {   // each on the ground under it, on a slope too
      const x = cx + rt * cs + fw * sn, z = cz - rt * sn + fw * cs;
      return { x, z, y: spotY(x, z) };
    }).filter((t) => caught(t) && !noRunes(ctx, session, t)), r.field, cy, session, shows);
    if (r.area !== 'AREA_SQUARE1X1') hits.length = 0;
    for (const [o] of hits) (o.player || o).fieldCd = now + 2 + (o.player ? 0 : flies);   // the bomb is their first hurt from it; the fields go on in 2 s
  }
  const strike = (list) => {
    for (const [o, dmg, opts] of list) {
      if (!alive(o)) continue;
      const lost = C.sim.hit(o, dmg, P.x, P.z, opts);
      tell(ctx, session, { t: 'hit', from: { player: c.id }, to: whom(o), dmg: lost, kind: 'rune', ...(lost ? {} : { miss: true }) });
    }
    return list.map(([o]) => o);
  };
  // other players are hurt at once, as before: who may be hurt has just been asked (pvp.mjs)
  reward(ctx, session, null, { kills: strike(hits.filter(([o]) => o.player)), spend });
  const wild = hits.filter(([o]) => !o.player);
  if (!wild.length && !also) return;
  // The numbers go to the thrower and to those beside them: half of the thrower's line early, so that neither sees them long before or
  // after the stone lands. What the thrower's own page shows by itself as it lands (Polymorph, Drunkenness) is not early for the others
  onLanding(() => {
    if (!here()) return;
    also?.();
    if (wild.length) reward(ctx, session, null, { kills: strike(wild) });
  }, ['polymorph', 'drunk'].includes(r.kind) ? 0 : (session.rtt || 0) / 2);
}

/** L156: a mage turns a blank rune from the backpack into another one, for mana (the game's makeRune in main.js, RUNE_MAKE in app/data/runes.js) */
export function makerune(session, msg, ctx) {
  const c = session.character;
  if (!c || session.dead || !(c.hp > 0)) return;
  arrived(session);
  const warn = (text) => session.send({ t: 'sys', kind: 'warn', text });
  const R = ctx.game['app/data/runes.js'], S = ctx.game['app/data/spells.js'], r = R.RUNES.find((x) => x.id === msg.rune);
  const inv = inventoryOf(ctx, session), kit = kitFor(ctx, c, inv), now = ctx.tick.now / 1000, M = session.magic ||= { cd: {}, group: {} };
  const from = begun(session, now, M.group.support);
  const why = R.runeMakeBlock(r, kit, kit.vocation, { mana: c.mana, blanks: inv.bagIndex(R.BLANK_RUNE) < 0 ? 0 : 1, tired: from > now });
  if (why) return warn(why);
  const { mana } = R.RUNE_MAKE[r.id];
  let up = 0;
  const inBag = change(ctx, [session], () => { c.mana -= mana; up = inv.addManaSpent(mana); const got = R.turnBlank(inv, r); inv.changed(); return got; });
  M.group.support = from + S.GROUP_CD.support;
  if (up) session.send({ t: 'skill', skill: 'magic', level: up, pct: 0 });
  session.send({ t: 'sys', kind: 'note', text: R.runeMade(r, inBag) });
  sendStats(ctx, session);
}

export const messages = { cast, rune, makerune };

/** a burn's tick (every 2 s, up to 10 a time): the game's creatures.onBurn. The sim only counts it down; the damage, the
 *  number over the creature and the kill (experience, loot, missions) are the caster's, as in the game. */
function burnt(ctx, C, r, d) {
  const s = r.burnBy && [...ctx.players.values()].includes(r.burnBy) && r.burnBy.area === C.key ? r.burnBy : null;
  const lost = C.sim.hit(r, d, r.x, r.z, { element: 'fire', blockArmor: false, ...(s && { by: s }) });
  if (!s) return;
  if (lost > 0) tell(ctx, s, { t: 'hit', from: { player: s.character.id }, to: whom(r), dmg: lost, kind: 'burn' });
  if (r.dead) { r.burnBy = null; reward(ctx, s, r, {}); }
}

/** What spells and runes left on somebody whose connection drops: it goes on counting, and they get back what is left of it (L76).
 *  Without this the mana or the rune was gone, and a page that still showed haste ran ahead of the server and was pulled back. */
const KEEP_MS = 120000, KEPT = ['buffs', 'stealth', 'hot', 'magic', 'disguise', 'disguiseOk'];
function keep(ctx, kept, session) {
  const now = Date.now();
  for (const [id, k] of kept) if (now - k.at > KEEP_MS) kept.delete(id);
  if (!session.dead && session.character.hp > 0) kept.set(session.character.id, { at: now, area: session.area, ...Object.fromEntries(KEPT.filter((key) => session[key]).map((key) => [key, session[key]])) });
}
function giveBack(ctx, kept, session) {
  const id = session.character.id, k = kept.get(id), now = ctx.tick.now / 1000;
  kept.delete(id);
  if (!k || Date.now() - k.at > KEEP_MS || k.area !== session.area || !(session.character.hp > 0)) return;
  for (const key of KEPT) if (k[key]) session[key] = k[key];
  for (const [kind, b] of Object.entries(session.buffs || {})) if (b.until > now) session.send({ t: 'buff', kind, secs: r2(b.until - now), ...(b.mul && { mul: b.mul }), name: b.name });
}

export function start(ctx) {
  const kept = new Map();   // character id -> what was on them, and when they left
  ctx.on('player:leave', (session) => { keep(ctx, kept, session); });
  ctx.on('player:enter', (session) => { giveBack(ctx, kept, session); });
  // a class's spells end when you switch to another: no Sorcerer's magic shield on a Knight. (The page does the same: leaveClass)
  ctx.on('player:class', (session) => { for (const k of Object.keys(session.buffs || {})) if (k !== 'paralyze') delete session.buffs[k]; });
  for (const C of ctx.creatures?.values() ?? []) C.sim.onBurn = (r, d) => burnt(ctx, C, r, d);
}
