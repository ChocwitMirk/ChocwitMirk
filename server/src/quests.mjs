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
// The voyage supplies (main.js voyageQuest): before Captain Seahorse first sails you to the Hunting Island, kill 3 rats on the
// starter island and bring 5 pieces of meat. Rats there always drop at least 2 meat. His 'supplies' answer is the game's
// suppliesText; his boat is a jump (world/ways.mjs, boat 'hunt') that players.mjs asks ctx.boatTrip about, which takes
// the meat on the first trip. State in inv.data.voyageQuest, as in the game. captainTalk is the rest of his talk: what he
// greets you with, the trips he offers here, and when he won't sail.
//
// The skill tree (the constellation, app/data/constellation.js): `star { id }` learns a star with the game's
// Inventory.unlockStar and starBlock rules. Ability points: one per finished mission, the voyage quest, and one for every
// 10th level of level, magic level or a skill (the game's treePoints, which the game's Inventory already adds).

import { change, inventoryOf, Refuse } from './inventory.mjs';
import { CROSSING_Z, mayLeave } from './world/ways.mjs';

/** the highest level of all their classes (maxLevel() in the game's main script) */
export const bestLevel = (ctx, inv) => Math.max(inv.level, ...Object.values(inv.data.legends || {}).map((L) => ctx.game['app/game/inventory.js'].levelFor(L?.exp || 0)));
/** the game's KillingInTheNameOf for this player, its state in their progress. Change it only inside change(). */
export function kitnoOf(ctx, session) {
  const { KillingInTheNameOf } = ctx.game['app/game/kitno.js'], inv = inventoryOf(ctx, session);
  const s = (inv.data.kitno ||= { m: 0, active: false, count: {} });
  s.count ||= {};
  const k = Object.create(KillingInTheNameOf.prototype);
  k.s = s;
  k.save = () => inv.changed();
  k.level = () => inv.level;
  return k;
}

/** would a kill of this creature, here, count for one of this player's quests? (L194) The games' own counters answer it, on a copy */
export function wantsKind(ctx, session, name) {
  const inv = inventoryOf(ctx, session), g = ctx.game, { townHunts, oldHelmet } = inv.data, copy = structuredClone({ data: { townHunts, oldHelmet }, L: { quests: inv.L.quests } });
  const k = kitnoOf(ctx, session); k.s = structuredClone(k.s); k.save = () => {};
  return !!(k.onKill(name) || g['app/game/town-hunts.js'].huntKill(copy, session.area, name)
    || (session.area === g['app/game/old-helmet.js'].OLD_HELMET.area && g['app/game/old-helmet.js'].helmetKill(copy, name))
    || (copy.L.quests?.addons?.on && g['app/data/addon-hunts.js'].huntKill(copy.L, session.character.vocation, name)));
}

/** finished missions, as the game's inventory window counts them for the skill tree */
export const missionsDone = (ctx, session) => { const k = kitnoOf(ctx, session); return Math.min(k.s.m, k.missionCount); };

/** the game's npcs.onReward for a mission, inside a change() */
export function missionReward(ctx, session, r) {
  const inv = inventoryOf(ctx, session);
  if (r.gold) inv.addGold(r.gold);
  const lv = inv.addExp(r.exp || 0);
  session.send({ t: 'sys', kind: 'note', text: `Mission reward: ${r.exp} exp, ${r.gold} gold, and 1 ability point${lv ? `. You advanced to level ${lv}!` : ''}` });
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

/** a level point for the attack skill, as the inventory's "Spend a level point" */
function point(session, msg, ctx) {
  if (!session.character || session.dead) return;
  const inv = inventoryOf(ctx, session);
  if (!(inv.L.points > 0)) { session.send({ t: 'sys', kind: 'warn', text: 'No skill points. Kill creatures to level up.' }); return; }
  change(ctx, [session], () => { inv.spendPoint(); });
  session.send({ t: 'sys', kind: 'info', text: `Attack skill ${inv.L.attackSkill}` });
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
  if (r.give && !inv.giveOrStore(r.give)) r.text += ' Your backpack is full, so it went to your chest.';
  inv.changed();
  return r;
}
/** the Mages' Guild (app/game/mage-guild.js): the game's own guildTalk; its state is in the character's progress, as in the game */
function guildInfo(ctx, session, name, topic) {
  const inv = inventoryOf(ctx, session), r = ctx.game['app/game/mage-guild.js'].guildTalk(inv, name, topic === 'mage-guild-yes' ? 'yes' : 'ask');
  if (r.sealed) inv.changed();
  return r;
}
/** magic damage after the MIRN ring (worn and charged: 90% less), as the game's creatures.onSpell */
export function mirnCut(ctx, session, dmg, element) {
  if (!(dmg > 0) || element === 'physical') return dmg;
  const M = ctx.game['app/game/mirn.js'];
  return M.mirnActive(inventoryOf(ctx, session).L) ? Math.round(dmg * (1 - M.MIRN_CUT)) : dmg;
}

// ---------- the voyage supplies

const MEAT = 2666;
export const voyageOf = (inv) => (inv.data.voyageQuest ||= { rats: 0, completed: false });
const meatOf = (inv) => (inv.bagIndex(MEAT) < 0 ? 0 : inv.count(MEAT));
const onStarterShore = (session) => session.area === 'island' && session.pos.z < CROSSING_Z;
/** whose quests a kill counts for: the killer's, and the party's close by (party.mjs, Q59) */
const questers = (ctx, killer) => ctx.questers?.(killer) ?? [killer];
const ratHere = (creature, killer) => killer?.character && creature.def?.name === 'Rat' && !creature.friend && onStarterShore(killer);
const hintOf = (ctx) => ctx.game['app/sim/island.js'].RAT_HINT;
/** Captain Seahorse's 'supplies' answer (main.js suppliesText) */
export function suppliesText(inv, hint) {
  const v = voyageOf(inv), rats = Math.min(3, v.rats), meat = Math.min(5, meatOf(inv));
  if (v.completed) return 'Your supplies are paid. You can sail with me any time.';
  if (rats >= 3 && meat >= 5) return 'You have everything: 3 rats slain and 5 pieces of meat. Say yes when you want to sail.';
  return `Before your first trip I need supplies: kill 3 rats (${rats}/3) and bring me 5 pieces of meat (${meat}/5). Rats drop meat when you loot them.${rats < 3 ? ` ${hint}` : ''}`;
}
const missing = (inv) => { const v = voyageOf(inv); return !v.completed && (v.rats < 3 || meatOf(inv) < 5); };
/** the same as an answer in a talk: with everything in hand it asks, so a yes sails (npcs.info in the main script) */
const supplies = (ctx, session) => { const inv = inventoryOf(ctx, session); return { text: suppliesText(inv, hintOf(ctx)), ask: !voyageOf(inv).completed && !missing(inv) }; };
/** may the captain's boat take this player ('hunt': to the Hunting Island, 'home': back)? Takes the supplies on the first trip. */
export function boatTrip(ctx, session, boat) {
  const inv = inventoryOf(ctx, session), v = voyageOf(inv);
  const no = (text) => {
    const now = Date.now();
    if (now - (session.boatSaid || 0) > 3000) { session.boatSaid = now; session.send({ t: 'sys', kind: 'warn', text }); }
    return false;
  };
  if (ctx.pvp?.marked?.(session)) return no('First get rid of those blood stains! You are not going to ruin my vehicle! Come back when your eyes stop glowing.');
  if (inv.data.leftTutorial) return no('You left for the Mainland. There is no way back.');
  if (boat !== 'hunt' || v.completed) return true;
  if (v.rats < 3 || meatOf(inv) < 5) return no(suppliesText(inv, hintOf(ctx)));
  change(ctx, [session], () => {
    const L = inv.L, left = meatOf(inv) - 5;
    if (left) L.stack[MEAT] = left;
    else { L.bag.splice(inv.bagIndex(MEAT), 1); delete L.stack[MEAT]; }
    v.completed = true;
    inv.changed();
  });
  session.send({ t: 'sys', kind: 'note', text: 'Voyage Supplies complete. You earned 1 ability point.' });
  return true;
}

const BAG = 1987, TOWNS = new Set(['lootalulu', 'newisland']);
/** The captain's gift the first time you talk (main.js seahorseBag): a bag on your back, or in the backpack or chest. Inside a change(). */
export function captainBag(inv) {
  const { L } = inv;
  if (inv.hadCaptainBag) return '';   // one for all your classes (H13)
  L.seahorseBag = true;
  let where = 'I\'ve put it on your back';
  if (!L.equip.pack) L.equip.pack = BAG;
  else where = inv.giveOrStore(BAG) ? 'It\'s in your backpack' : 'Your backpack\'s full, so I put it in your chest';
  inv.changed();
  return `First, a gift: a sailor needs room for loot. Take this bag, it holds 8 more things. ${where}.`;
}

/** Captain Seahorse's part of a conversation (npcs.mjs), as npcs.greeting, topicVisible and travelBlock in the main script */
export function captainTalk(ctx, session) {
  const outbound = () => onStarterShore(session);
  return {
    greeting(npc) {
      const inv = inventoryOf(ctx, session), gift = captainBag(inv), hello = `Ahoy, |PLAYERNAME|! ${gift && gift + ' '}`;
      if (outbound() && missing(inv)) return { text: hello + suppliesText(inv, hintOf(ctx)), children: [] };
      const trip = npc.def.keywords.find((k) => k.route === (outbound() ? 'hunt' : 'home'));
      return { text: hello + (outbound() ? 'Want to sail to the Hunting Island?' : 'Want to sail back to the Home Island?'), children: trip.children };
    },
    topicVisible(npc, k) {
      if (k.route === 'hunt') return outbound() && !missing(inventoryOf(ctx, session));
      if (k.route === 'home') return !outbound();
      if (k.route === 'mainland') return outbound() && mayLeave(ctx.game, session.character);
      return k.topic !== 'supplies' || (outbound() && missing(inventoryOf(ctx, session)));
    },
    travelBlock({ route }) {
      const inv = inventoryOf(ctx, session);
      if (session.area !== 'island') return "The ships don't sail online yet.";
      if (session.eyes) return 'First get rid of those blood stains! You are not going to ruin my vehicle! Come back when your eyes stop glowing.';
      if (route !== 'mainland' && inv.data.leftTutorial) return 'You left for the Mainland. There is no way back.';
      if (route === 'home') return outbound() ? 'You are already on the Home Island.' : null;
      if (!outbound()) return route === 'hunt' ? 'Take the boat from the Home Island to reach the Hunting Island.' : 'The Mainland ship leaves from the Home Island, not from here.';
      if (route === 'hunt') return missing(inv) ? suppliesText(inv, hintOf(ctx)) : null;
      if (!mayLeave(ctx.game, session.character)) return 'Reach level 10 first, as a Human, Knight, Ranger, Sorcerer or Druid.';
      return ctx.world.has('lootalulu') ? null : "This server doesn't have that area yet.";
    },
  };
}

/** the calling card: the game counts creatures and players killed on it (cardCount in the game's main script) and you pick its design */
export const cardOf = (inv) => (inv.data.card ||= { k: 0, p: 0, d: 'driftwood' });
export function cardCount(ctx, session, key) {
  const inv = inventoryOf(ctx, session);
  change(ctx, [session], () => { const c = cardOf(inv); c[key] = (c[key] || 0) + 1; inv.changed(); });
}
function card(session, { d }, ctx) {
  if (!session.character) return;
  const inv = inventoryOf(ctx, session);
  change(ctx, [session], () => { cardOf(inv).d = d; inv.changed(); });
}

/** L97: a note about a level has been shown (levelNotices in the game's main script): never again for this character */
function noticed(session, msg, ctx) {
  const { data } = session.character, seen = data.notices ||= {};
  if (seen[msg.id] || Object.keys(seen).length >= 20) return;
  seen[msg.id] = Date.now();
  ctx.characters.saveSession(session, ctx);
}

export const messages = { star, point, card, noticed };

export function tick(ctx) {   // the ring's charge runs down while it's worn (saved with the character's next save)
  const M = ctx.game['app/game/mirn.js'], dt = ctx.tick.dt;
  for (const s of ctx.players.values()) {
    if (!s.character || s.dead) continue;
    const L = inventoryOf(ctx, s).L;
    if (L.equip && L.equip.ring === M.MIRN && L.mirn && L.mirn.left > 0) {
      L.mirn.left = Math.max(0, L.mirn.left - dt);
      const left = L.mirn.left, low = !L.mirn.warned && left < 600;
      if (low) L.mirn.warned = true;
      if (!left) s.send({ t: 'sys', kind: 'warn', text: 'Your MIRN ring is drained. Professor Nullius on the Mainland can recharge it.' });
      else if (low) s.send({ t: 'sys', kind: 'warn', text: 'Your MIRN ring is running low: about 10 minutes left.' });
    }
  }
}

export function start(ctx) {
  const before = ctx.npcInfo;   // pets.mjs starts first and puts Captain Seahorse's and Necromancer Mortis' answers there
  ctx.npcInfo = (session, name, topic) => (name === 'Professor Nullius' ? mirnInfo(ctx, session, topic) : null)
    ?? (name === 'Captain Seahorse' && topic === 'supplies' ? supplies(ctx, session) : null)
    ?? (/^mage-guild(-yes)?$/.test(topic) ? guildInfo(ctx, session, name, topic) : null)
    ?? before?.(session, name, topic) ?? null;
  ctx.wantsKind = (session, name) => wantsKind(ctx, session, name);
  ctx.boatTrip = (session, boat) => boatTrip(ctx, session, boat);
  // sailing to the Mainland ends the starter islands (switchArea in the main script): `leftTutorial` starts the home island quest
  ctx.on('player:sailed', (session) => {
    if (!TOWNS.has(session.area)) return;
    const inv = inventoryOf(ctx, session);
    if (inv.data.leftTutorial && inv.data.lastSpot?.area === session.area) return;
    const { x, y, z, yaw } = session.pos;
    change(ctx, [session], () => { Object.assign(inv.data, { leftTutorial: true, mainlandReached: true, lastSpot: { area: session.area, x, y, z, facing: yaw } }); inv.changed(); });
  });
  // the voyage rats: counted, and at least 2 meat on each
  ctx.on('creature:loot', (creature, killer, loot) => {
    if (!ratHere(creature, killer) || questers(ctx, killer).every((s) => voyageOf(inventoryOf(ctx, s)).completed)) return;
    const meat = loot.find((l) => l.id === MEAT);
    if (meat) meat.n = Math.max(2, meat.n); else loot.push({ id: MEAT, n: 2 });
  });
  ctx.on('creature:death', (creature, killer) => {
    if (!ratHere(creature, killer)) return;
    for (const s of questers(ctx, killer)) {
      const inv = inventoryOf(ctx, s), v = voyageOf(inv);
      if (v.completed || v.rats >= 3 || !onStarterShore(s)) continue;
      change(ctx, [s], () => { v.rats += 1; inv.changed(); });
      s.send({ t: 'sys', kind: 'info', text: `Voyage supplies: ${v.rats}/3 rats.` });
    }
  });
  ctx.on('creature:death', (creature, killer) => {
    if (!killer || !creature.def || creature.friend || !killer.character) return;
    for (const s of questers(ctx, killer)) {
      let said = null;
      try { change(ctx, [s], () => { said = kitnoOf(ctx, s).onKill(creature.def.name);
        if (creature.byPet || s !== killer) return;   // the calling card counts only your own kills
        const inv = inventoryOf(ctx, s), c = cardOf(inv);
        c.k = (c.k || 0) + 1; inv.changed();
      }); } catch (e) { ctx.log.warn(`mission kill for ${s.character.name}: ${e.message}`); }
      if (said) s.send({ t: 'sys', kind: 'note', text: `Mission: ${said}` });
    }
  });
  // the Oracle's outfit hunts (npcs.mjs): the count is in the class's own record, legends[class].quests.addons
  ctx.on('creature:death', (creature, killer) => {
    if (!killer?.character || !creature.def || creature.friend) return;
    const { huntBook, huntKill } = ctx.game['app/data/addon-hunts.js'];
    for (const s of questers(ctx, killer)) {
      const inv = inventoryOf(ctx, s);
      if (!inv.L.quests?.addons || !huntBook(inv.L).on) continue;
      let said = null;
      change(ctx, [s], () => { said = huntKill(inv.L, s.character.vocation, creature.def.name); if (said) inv.changed(); });
      if (said) s.send({ t: 'sys', kind: 'note', text: said });
    }
  });
}
