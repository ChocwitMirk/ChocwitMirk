// Spells on the server (S39, first part): `cast` is checked and done here with the game's own spell table and rules
// (app/data/spells.js: SPELLS, CLASS_KIT, spellBlock, rollSpell, GROUP_CD), following castSpell in main.js:
//   attack spells: missile and melee (one target), wave and beam (in front of you), area (round you)
//   healing spells: an instant heal, or regeneration over time (ticked in regen.mjs)
//   conjuring: makes the item (into the backpack, else the chest)
// Mana is used up and trains magic level, cooldowns and the group exhaustion are kept per player, kills pay out through
// combat's reward() (experience shared by ctx.xpShares, then `creature:death` for loot).
// Not yet: support spells (haste, magic shield...), utility spells (rope, levitate, beacon...), runes.

import { inventoryOf, sendStats, change } from './inventory.mjs';
import { maxHp } from './characters.mjs';
import { reward, tell, whom } from './combat.mjs';

const SLACK = 2;        // metres of extra range for lag
const EARLY = 0.15;     // seconds a cast may come before its cooldown ends (lag)
const LAG = 1.2;        // metres: melee-shaped spells

/** the game's currentKit() for a player on the server */
export function kitFor(ctx, c, inv) {
  const { CLASS_KIT } = ctx.game['app/data/spells.js'], V = ctx.game['app/data/vocations.js'], { WANDS } = ctx.game['app/data/wands.js'];
  const key = CLASS_KIT[c.vocation] ? c.vocation : 'none', base = CLASS_KIT[key] || CLASS_KIT.none, L = inv.L, lv = inv.level;
  const skills = L.skills || {}, ml = (L.mlvl || 0) + ((WANDS.get(L.equip && L.equip.weapon) || {}).ml || 0);
  return { ...base, vocation: key, level: lv, magic: ml, skill: V.mainSkill(key, skills), mana: V.maxManaFor(key, lv), skills };
}

const alive = (r) => r && !r.dead && !r.friend && !r.pet;

function nearest(C, P, range) {
  let best = null, bd = Infinity;
  for (const r of C.all) {
    if (!alive(r) || Math.abs(r.y - P.y) > 4) continue;
    const d = Math.hypot(r.x - P.x, r.z - P.z) - (r.radius || 0.2);
    if (d <= range + 0.5 && d < bd) { bd = d; best = r; }
  }
  return best;
}

export function cast(session, msg, ctx) {
  const c = session.character;
  if (!c || session.dead || !(c.hp > 0)) return;
  const warn = (text) => session.send({ t: 'sys', kind: 'warn', text });
  const S = ctx.game['app/data/spells.js'], sp = Object.hasOwn(S.SPELLS, msg.spell) ? S.SPELLS[msg.spell] : null;
  if (!sp) return warn('There is no such spell.');
  const inv = inventoryOf(ctx, session), kit = kitFor(ctx, c, inv), id = msg.spell;
  if (kit.vocation === 'none' && !/^practise/.test(id) && !sp.anyone) return warn('A Human only knows Practice Light and Practice Healing.');
  const now = ctx.tick.now / 1000, M = session.magic ||= { cd: {}, group: {} };
  const w = inv.equipped('weapon');
  const why = S.spellBlock(id, kit, { mana: c.mana, now: now + EARLY, cd: M.cd, group: M.group, hasWeapon: !!(w && ['sword', 'axe', 'club', 'distance'].includes(w.weaponType)) });
  if (why) return warn({ 'Cooling down': 'You are exhausted.', Exhausted: 'You are exhausted.', 'Not enough mana': 'You do not have enough mana.' }[why] || `${sp.name}: ${why.toLowerCase()}.`);
  const isAttack = sp.group === 'attack', isHeal = sp.group === 'healing', conjure = sp.utility === 'conjure';
  if (!isAttack && !isHeal && !conjure) return warn(`${sp.name} doesn't work on the server yet.`);

  const C = ctx.creatures && ctx.creatures.get(session.area), P = session.pos;
  let target = null;
  if (isAttack && (sp.shape === 'missile' || sp.shape === 'melee')) {
    const player = msg.target && msg.target.player;
    if (player !== undefined && !(C && ctx.pvp && (target = ctx.pvp.foe(session, player)))) return;   // foe() says why not
    target = target || (msg.target && C ? C.byNid(msg.target.nid) : C ? nearest(C, P, sp.range) : null);
    if (target && !alive(target)) target = null;
    if (target) {
      const d = Math.hypot(target.x - P.x, target.z - P.z) - (target.radius || 0.2);
      if (d > (sp.shape === 'melee' ? 1.6 + LAG : sp.range + SLACK) || Math.abs(target.y - P.y) > 6) target = null;
    }
    if (sp.needTarget && !target) return warn(sp.range <= 1 ? 'Get next to a creature first.' : 'No creature in range.');
  }

  // the mana and the cooldowns are spent now, as in the game
  M.cd[id] = now + sp.cooldown; M.group[sp.group] = now + (S.GROUP_CD[sp.group] || 1);
  const spend = (iv) => { c.mana = Math.max(0, c.mana - sp.mana); const up = iv.addManaSpent(sp.mana); if (up) session.send({ t: 'skill', skill: 'magic', level: up, pct: 0 }); };

  if (isHeal || conjure) {
    let got = 0;
    change(ctx, [session], () => {
      spend(inv);
      if (conjure) { if (!inv.give(sp.makes, 1)) { inv.data.chest.push(sp.makes); inv.changed(); } return; }
      if (sp.regen) { session.hot = { left: sp.regen.duration, every: sp.regen.every, t: sp.regen.every, amount: sp.regen.amount }; return; }
      const before = c.hp;
      c.hp = Math.min(maxHp(c, ctx), c.hp + Math.round(S.rollSpell(sp, kit) * (1 + ((inv.perks && inv.perks.healing) || 0))));
      got = c.hp - before;
    });
    if (got) session.send({ t: 'sys', kind: 'info', text: `${sp.name}: +${got}` });
    sendStats(ctx, session);
    return;
  }

  // attack: who it hits
  const hits = [], all = C ? [...C.all, ...(ctx.pvp ? ctx.pvp.foes(session) : [])] : [];   // hits: [creature or player, power, blast]
  const f = msg.x !== undefined ? Math.atan2(msg.x - P.x, msg.z - P.z) : target ? Math.atan2(target.x - P.x, target.z - P.z) : (P.yaw || 0);
  if (sp.shape === 'wave' || sp.shape === 'beam') {
    const beam = sp.shape === 'beam';
    for (const r of all) {
      if (!alive(r)) continue;
      const dx = r.x - P.x, dz = r.z - P.z, d = Math.hypot(dx, dz);
      let a = Math.atan2(dx, dz) - f; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      const side = Math.sin(a) * d;
      const inside = beam ? (Math.cos(a) > 0 && side < 0.45 + (r.radius || 0.2)) : a < 0.6 + (0.35 + (r.radius || 0)) / Math.max(d, 0.5);
      if (d - (r.radius || 0.2) <= sp.range + 0.4 && inside && Math.abs(r.y - P.y) < 3) hits.push([r, 0.45, false]);
    }
  } else if (sp.shape === 'area') {
    const R = sp.range + (sp.rows || 0) * 0.9;
    for (const r of all) {
      if (!alive(r)) continue;
      const d = Math.hypot(r.x - P.x, r.z - P.z);
      if (d - (r.radius || 0.2) <= R + 0.3 && Math.abs(r.y - P.y) < 2) hits.push([r, 0.7, !!sp.launch || R >= 3]);
    }
  } else if (id === 'divineMissile' && !target) {
    const x = P.x + Math.sin(f) * 0.9, z = P.z + Math.cos(f) * 0.9;   // the single square in front of you
    for (const r of all) if (alive(r) && Math.hypot(r.x - x, r.z - z) - (r.radius || 0.2) < 0.5 && Math.abs(r.y - P.y) < 1.5) hits.push([r, 0.6, false]);
  } else if (target) hits.push([target, sp.shape === 'melee' ? 0.9 : 0.6, false]);

  const opts = { element: sp.element, blockArmor: !!sp.blockArmor, by: session };
  for (const [r, power, blast] of hits) {
    if (r.dead) continue;
    const lost = C.sim.hit(r, S.rollSpell(sp, kit), P.x, P.z, { ...opts, ...(power >= 0.7 && { special: true }), ...(blast && { blast: true }) });
    tell(ctx, session, { t: 'hit', from: { player: c.id }, to: whom(r), dmg: lost, kind: 'spell', ...(lost ? {} : { miss: true }) });
  }
  reward(ctx, session, target || (hits[0] && hits[0][0]) || null, { kills: hits.map(([r]) => r), spend });
}

export const messages = { cast };
