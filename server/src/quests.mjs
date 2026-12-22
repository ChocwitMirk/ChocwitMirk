// Quests and the skill tree on the server.
//
// Grizzly Adams' hunting missions (app/game/kitno.js, "Killing in the name of"): the game's own KillingInTheNameOf with its
// state kept in the character's progress (inv.data.kitno: the game keeps it in the browser) instead of the browser. NPC
// talk (npcs.mjs) asks kitnoOf() for it; kills count through `creature:death`; the reward is the game's onReward: experience,
// gold, and (through the mission count) an ability point.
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

export const messages = { star };

export function start(ctx) {
  ctx.on('creature:death', (creature, killer) => {
    if (!killer || !creature.def || creature.friend || !killer.character) return;
    let said = null;
    try { change(ctx, [killer], () => { said = kitnoOf(ctx, killer).onKill(creature.def.name); }); } catch (e) { ctx.log.warn(`mission kill for ${killer.character.name}: ${e.message}`); }
    if (said) killer.send({ t: 'sys', kind: 'info', text: `Mission: ${said}` });
  });
}
