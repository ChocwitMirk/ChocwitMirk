// Quests and the skill tree on the server.
//
// Grizzly Adams' hunting missions (app/game/kitno.js, "Killing in the name of"): the game's own KillingInTheNameOf with its
// state kept in the character's progress (inv.data.kitno: the game keeps it in the browser) instead of the browser. NPC
// talk (npcs.mjs) asks kitnoOf() for it; kills count through `creature:death`; the reward is the game's onReward: experience,
// gold, and (through the mission count) an ability point.
//
// Professor Nullius and the MIRN ring (app/game/mirn.js): the game's mirnTalk on ctx.npcInfo, with its state in the class's
// progress (L.mirn) as in the game. While the ring is worn and charged, magic hurts 90% less (combat's bitten) and the
// charge runs down (tick below).
//
// The skill tree (the constellation, app/data/constellation.js): `star { id }` learns a star with the game's
// Inventory.unlockStar and starBlock rules. Ability points: one per finished mission, the voyage quest, and one for every
// 10th level of level, magic level or a skill (the game's treePoints, which the game's Inventory already adds).

import { change, inventoryOf, Refuse } from './inventory.mjs';

/** the game's KillingInTheNameOf for this player, its state in their progress. Change it only inside change(). */
export function kitnoOf(ctx, session) {
  const { KillingInTheNameOf } = ctx.game['app/game/kitno.js'], inv = inventoryOf(ctx, session);
  const s = (inv.data.kitno ||= { m: 0, active: false, count: {} });
  s.count ||= {};
  const k = Object.create(KillingInTheNameOf.prototype);
  k.s = s;
  k.save = () => inv.changed();
  return k;
}

/** finished missions, as the game's inventory window counts them for the skill tree */
export const missionsDone = (ctx, session) => { const k = kitnoOf(ctx, session); return Math.min(k.s.m, k.missionCount); };

/** the game's npcs.onReward for a mission, inside a change() */
export function missionReward(ctx, session, r) {
  const inv = inventoryOf(ctx, session);
  if (r.gold) inv.addGold(r.gold);
  const lv = inv.addExp(r.exp || 0);
  session.send({ t: 'sys', kind: 'info', text: `Mission reward: ${r.exp} exp, ${r.gold} gold, and 1 ability point${lv ? `. You advanced to level ${lv}!` : ''}` });
}

function star(session, msg, ctx) {
  if (!session.character || session.dead) return;
  const inv = inventoryOf(ctx, session);
  try {
    change(ctx, [session], () => {
      const why = inv.unlockStar(msg.id, missionsDone(ctx, session));
      if (why) throw new Refuse(why);
    });
  } catch (e) {
    if (!(e instanceof Refuse)) throw e;
    session.send({ t: 'sys', kind: 'warn', text: e.message });
    return;
  }
  const node = ctx.game['app/data/constellation.js'].STAR_BY_ID[msg.id];
  session.send({ t: 'sys', kind: 'info', text: `You learned ${node ? node.name : msg.id}.` });
}

// ---------- Professor Nullius and the MIRN ring

const SMALL_STONE = 1294, SNOWBALL = 2111;
/** the game's mirnCtx for this player (main.js countOf / takeItems) */
function mirnCtx(ctx, inv) {
  const { itemById, isCoin } = ctx.game['app/game/inventory.js'], { MIRN } = ctx.game['app/game/mirn.js'];
  const countOf = (id) => {
    const it = itemById(id); if (!it) return 0;
    if (it.stack || isCoin(id) || id === SMALL_STONE || id === SNOWBALL) return inv.bagIndex(id) < 0 ? 0 : (id === SMALL_STONE || id === SNOWBALL ? inv.coins(id) : inv.count(id));
    return inv.L.bag.filter((x) => x === id).length;
  };
  const take = (id, n) => { for (let k = 0; k < n; k++) { const i = inv.bagIndex(id); if (i < 0) break; inv.takeOne(i); } };
  const L = inv.L;
  return { has: (id, n) => countOf(id) >= n, take, hasRing: () => L.bag.includes(MIRN) || L.equip.ring === MIRN || L.equip.safe === MIRN || L.equip.safe2 === MIRN || (inv.data.chest || []).includes(MIRN) };
}
const MIRN_STEP = { mirn: 'ask', 'mirn-yes': 'accept', 'mirn-recharge': 'recharge', 'mirn-recharge-yes': 'recharge-yes' };
function mirnInfo(ctx, session, topic) {
  const step = MIRN_STEP[topic];
  if (!step) return null;
  const inv = inventoryOf(ctx, session), M = ctx.game['app/game/mirn.js'];
  const r = M.mirnTalk(inv.L, step, mirnCtx(ctx, inv));
  if (!r) return null;
  if (r.give && !inv.give(r.give, 1)) { inv.data.chest.push(r.give); r.text += ' Your backpack is full, so it went to your chest.'; }
  inv.changed();
  return r;
}
/** magic damage after the MIRN ring (worn and charged: 90% less), as the game's creatures.onSpell */
export function mirnCut(ctx, session, dmg, element) {
  if (!(dmg > 0) || element === 'physical') return dmg;
  const M = ctx.game['app/game/mirn.js'];
  return M.mirnActive(inventoryOf(ctx, session).L) ? Math.round(dmg * (1 - M.MIRN_CUT)) : dmg;
}

export const messages = { star };

export function tick(ctx) {   // the ring's charge runs down while it's worn (saved with the character's next save)
  const M = ctx.game['app/game/mirn.js'], dt = ctx.tick.dt;
  for (const s of ctx.players.values()) {
    if (!s.character || s.dead) continue;
    const L = inventoryOf(ctx, s).L;
    if (L.equip && L.equip.ring === M.MIRN && L.mirn && L.mirn.left > 0) {
      L.mirn.left = Math.max(0, L.mirn.left - dt);
      if (L.mirn.left === 0) s.send({ t: 'sys', kind: 'warn', text: 'Your MIRN ring has run out. Professor Nullius can recharge it.' });
    }
  }
}

export function start(ctx) {
  const before = ctx.npcInfo;   // pets.mjs starts first and puts Captain Seahorse's and Necromancer Mortis' answers there
  ctx.npcInfo = (session, name, topic) => (name === 'Professor Nullius' ? mirnInfo(ctx, session, topic) : null) ?? before?.(session, name, topic) ?? null;
  ctx.on('creature:death', (creature, killer) => {
    if (!killer || !creature.def || creature.friend || !killer.character) return;
    let said = null;
    try { change(ctx, [killer], () => { said = kitnoOf(ctx, killer).onKill(creature.def.name); }); } catch (e) { ctx.log.warn(`mission kill for ${killer.character.name}: ${e.message}`); }
    if (said) killer.send({ t: 'sys', kind: 'info', text: `Mission: ${said}` });
  });
}
