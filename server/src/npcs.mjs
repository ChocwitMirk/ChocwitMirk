// NPCs (S31): talking, shops, the bank, blessings and gifts. The conversations are the game's own (app/game/npc.js and
// bank.js) with the drawing left out, so an NPC says and sells the same things here as in single player.
//
// Each player has their own conversation with an NPC. Everything said runs inside change() (inventory.mjs), so money and
// items are saved together or not at all.

import { tooFast } from './chat.mjs';
import { trainerSpot } from './training.mjs';
import { becomeClass, change, classChanged, inventoryOf, Refuse } from './inventory.mjs';
import { bestLevel, captainTalk, kitnoOf, missionReward } from './quests.mjs';
import { battleLeft } from './sleepers.mjs';

const TALK = 3.2, WALKAWAY = 5.5, FLOOR = 2.6;   // metres, as TALK_RANGE, WALKAWAY and nearest() in the game
const more = (def) => Math.max(0, (def?.reach || 0) - TALK);   // someone you can speak to from further off (L43: the captain, from the end of the dock)
const RATE = { burst: 8, every: 0.25 };          // a player can say this much at once, then one each `every` seconds
const CLASS_LEVEL = 8;                           // CLASS_LEVEL in the game's main script
const NOT_YET = "I can't help you with that online yet.";

// Who the game's main script puts in an area when the map doesn't (spawnAreaNpcs there): [name, x, z, search this far for a
// clear spot]. test/npcs.test.mjs fails if the game moves one of them.
export const STANDING = {
  rookgaard: [['Xodet', 0, 5, 8], ['Paulie', -9, 6, 10], ['Captain Seahorse', -120.5, 59.5, 0]],
  // the home island quest's people (HQ_NPCS in the game's main script, hq.mjs)
  // Pickle and Fickle sell beside the depot
  lootalulu: [['Registrar Quill', 26.5, -64, 5], ['Harbourmaster Tobias', -84, 266, 5], ['Captain Seahorse', -92, 270, 5], ['Pickle', 21.5, -70, 5], ['Fickle', 31.5, -70, 5],
    ['Farmer John', 34, -62, 5], ['Cipfried', 14, -68, 5], ['Professor Nullius', 38, -68, 5]],
  newisland: [['First Mate Gully', 61, 236, 5]],
  homestead: [['Old Hester', -3.5, 11, 5]],
  // by the campfire on the Home Island (placeHomeLandmarks): Farmer John's catalog, and the Oracle's statue on the hilltop
  island: [["Farmer's Catalog", 12.9, -339.1, 0], ['The Oracle', 32.5, -324.2, 0]],
};
// the people of the dwarven halls, inside the mountain (KAZ_NPCS): [name, x, z, floor]
export const HALLS = {
  lootalulu: [['Gatewarden Olaf', 27.5, 47, 35], ['King Brombur Stonehelm', 3, 43.2, 35], ['Hilda Hammerhand', 55, 46, 35],
    ['Brother Gorm', 10, 68, 35], ['Old Brakka', -7.5, 54.5, 35], ['Crater Warden Rurik', 32, 109, 50]],
};
// the Oracle's other statues (TEMPLE_ORACLES)
export const ORACLES = {
  lootalulu: [[13, -77], [-98, -214], [-276, -189], [-328.5, 17.5], [425.5, 94.5]], newisland: [[68.5, 153], [-227, -15]], homestead: [[6, 30]],
};

const placed = new WeakMap();   // an area's world -> Map name -> { x, y, z }
const talks = new WeakMap();    // session -> { talk, npc, left, at }

/** Everyone standing in an area. A marker on the map wins over the game's usual spot, as in single player. */
export function npcsIn(ctx, area) {
  const a = ctx.world.get(area);
  let all = placed.get(a.world);
  if (all) return all;
  placed.set(a.world, all = new Map());
  const { NPCS, TOWN_SHOPS, GEAR_SHOPS } = ctx.game['app/data/npcs.js'], M = a.meta || {};
  const add = (name, x, z, y) => { if (Object.hasOwn(NPCS, name) && !all.has(name)) all.set(name, { x, z, y: y ?? ctx.world.heightAt(area, x, z) ?? 0 }); };
  const near = (name, x, z, maxR, opts = {}) => {
    if (!maxR) return add(name, x, z);
    const s = ctx.world.standSpot(area, x, z, { maxR, ...opts });
    return add(name, s.x, s.z, s.y);
  };
  const marks = Array.isArray(M.npcSpawns) ? M.npcSpawns : (M.points || []).filter((p) => p?.type === 'npc' && !p.hidden);
  for (const p of marks.slice(0, 100)) if (typeof p?.npc === 'string' && Number.isFinite(p.x) && Number.isFinite(p.z)) add(p.npc.trim(), p.x, p.z, Number.isFinite(p.y) ? p.y : undefined);
  // the captain stands at both ends of his boat trip between the starter islands (world/ways.mjs)
  const [boat, ...also] = (a.jumps || []).filter((j) => j.boat).map(({ a: { x, y, z } }) => ({ x, y, z }));
  if (boat) all.set('Captain Seahorse', { ...boat, also });
  for (const [name, x, z, maxR] of STANDING[area] || []) near(name, x, z, maxR);
  for (const [name, x, z, y] of HALLS[area] || []) near(name, x, z, 4, { y: y + 0.5, keepY: true, inCave: true, allowRoof: true });
  const statues = (ORACLES[area] || []).map(([x, z]) => ctx.world.standSpot(area, x, z, { maxR: 4 }));
  if (statues.length) all.set('The Oracle', { ...statues[0], also: statues.slice(1) });
  for (const [key, , name, , at, yaw] of ctx.game['app/data/npcs.js'].TRAINERS || []) {   // behind each town's training yard (training.mjs)
    if (key === area && !all.has(name)) { const s = trainerSpot(ctx, area, at, yaw); add(name, s.x, s.z, s.y); }
  }
  for (const [key, , mage, , banker, , magePos, bankPos, , o] of TOWN_SHOPS) {
    if (key !== area) continue;
    for (const [name, at] of [[mage, magePos], [banker, bankPos]]) near(name, at[0], at[1], 4, o?.y != null ? { y: o.y, keepY: true } : {});
  }
  for (const [key, name, at] of GEAR_SHOPS) if (key === area) near(name, at[0], at[1], 4);
  return all;
}

const reach = (session, at) => (Math.abs(at.y - session.pos.y) > FLOOR ? Infinity : Math.hypot(at.x - session.pos.x, at.z - session.pos.z));
const distance = (session, at) => Math.min(reach(session, at), ...(at.also || []).map((q) => reach(session, q)));

/** Another class has its own level and things, so changing in a fight, or with marked eyes, would be a way out of losing any */
function calm(session) {
  if (session.eyes) throw new Refuse('The Oracle turns away from you while your eyes glow. Come back when they stop.');
  const left = battleLeft(session);   // L159: with the Oracle as with "Play as", and coming back to the game doesn't end it (sleepers.mjs)
  if (left > 0) throw new Refuse(`You can't change your class so soon after a battle. Wait ${left} second${left === 1 ? '' : 's'}.`);
}

// ---------- a conversation: the game's Npcs without the parts that draw

function conversation(ctx, session, name) {
  const { Npcs } = ctx.game['app/game/npc.js'], { npcDef } = ctx.game['app/data/npcs.js'], { BankTalk } = ctx.game['app/game/bank.js'];
  const { itemById, isHundreds } = ctx.game['app/game/inventory.js'];
  const inv = inventoryOf(ctx, session), n = { def: npcDef(name, session.area), name, focused: false, node: null };
  const talk = Object.assign(Object.create(Npcs.prototype), {
    inv, talking: n, log: [], el: { hidden: true }, said: [], trade: null,
    bank: new BankTalk(inv),
    playerName: () => session.character.name,
    render() {}, bubble() {},
    // answers the game works out itself (quests and services); a piece that knows one puts it on ctx.npcInfo: (session, name, topic)
    info: (who, k) => ctx.npcInfo?.(session, who.name, k.topic) ?? null,
    npcSay(_, text, voice) { if (Array.isArray(voice)) this.voice = voice; this.said.push(String(text || NOT_YET).replace(/\|PLAYERNAME\|/g, this.playerName())); },
    travelBlock: () => "The ships don't sail online yet.",
    end() {},
    onTravel(_, route) { this.sail = route; },     // the game sails you there; the boat's jump or `travel` moves you
    itemOk: (id) => !!itemById(id),
    itemName: (id) => itemById(id)?.name ?? '?',
    // these two are in the game's main script: what you carry in the backpack, not what you wear
    countOf(id) {
      const it = itemById(id), { bag } = inv.L;
      if (!it || isHundreds(id)) return 0;
      return it.stack ? (bag.includes(id) ? inv.count(id) : 0) : bag.filter((x) => x === id).length;
    },
    takeFromBag(id, k) {
      if (!(k > 0) || this.countOf(id) < k) return false;
      const { bag } = inv.L, stack = (inv.L.stack ||= {}), i = () => bag.indexOf(id);
      // not inv.takeOne(): that one is for using things, and a tool isn't used up
      if (!itemById(id).stack) for (let j = 0; j < k; j++) bag.splice(i(), 1);
      else if ((stack[id] || 1) > k) stack[id] = (stack[id] || 1) - k;
      else { bag.splice(i(), 1); delete stack[id]; }
      inv.changed();
      return true;
    },
    openShop(tab) {
      Npcs.prototype.openShop.call(this, tab);
      if (!this.shopping) return;
      this.trade = {
        tab: this.shopTab, gold: inv.gold,
        buy: this.shopRows(n).map((r) => ({ item: r.item, n: r.n || 1, price: r.price, ...(r.upTo && { upTo: r.upTo }) })),
        sell: this.sellRows(n).map((r) => ({ item: r.item, price: r.price, have: this.countOf(r.item) })),
      };
    },
    run(who, k) {
      if (k.action === 'kitno') {   // Grizzly Adams' missions (quests.mjs): the game's own talk, the state in the character's progress
        this.kitno = kitnoOf(ctx, session);
        this.onReward = (r) => missionReward(ctx, session, r);
        this.toast = (text) => session.send({ t: 'sys', kind: 'note', text });   // how far you are, when you ask too early
        Npcs.prototype.run.call(this, who, k);
        return;
      }
      if (k.action !== 'gift') { Npcs.prototype.run.call(this, who, k); return; }
      // the game remembers a gift in the browser; here it belongs to the character
      const had = (inv.data.gifts ||= {});
      n.node = null;
      if (had[k.flag]) { this.npcSay(n, k.already); return; }
      had[k.flag] = true;
      for (const [id, c] of k.gift) if (!inv.give(id, c)) throw new Refuse('Make some room in your backpack first.');
      inv.changed();
      this.npcSay(n, k.text);
    },
  });
  if (n.def === ctx.game['app/data/npcs.js'].NPCS['Captain Seahorse']) Object.assign(talk, captainTalk(ctx, session));   // quests.mjs. At Lootalulu's harbour he only sells, and never sails anybody (F161)
  // The Oracle gives you a class from level 8 and changes it whenever you like, and has outfit hunts: the game's own words and
  // rules (app/data/oracle.js, app/data/addon-hunts.js). The hunts' kills are counted in quests.mjs.
  if (name === 'The Oracle') {
    const { oracleTalk, oracleTopic, ORACLE_WAIT } = ctx.game['app/data/oracle.js'], { canUseClass } = ctx.game['app/data/class-access.js'];
    const s = { left: inv.data.leftTutorial, allowed: (key) => canUseClass(key, false), become: (key) => { calm(session); becomeClass(ctx, session, key); }, get current() { return session.character.vocation; }, get open() { return bestLevel(ctx, inv) >= CLASS_LEVEL; } };
    Object.assign(talk, {
      greeting: () => (s.open ? null : { text: ORACLE_WAIT, children: [] }),
      topicVisible: (_, k) => oracleTopic(k, s),
      info(_, k) {
        if (!/^oracle-addons/.test(k.topic || '')) return oracleTalk(k, s);
        const r = ctx.game['app/data/addon-hunts.js'].huntTalk(inv.L, s.current, k.topic === 'oracle-addons-yes' ? 'yes' : 'ask', session.area);
        if (r.changed) inv.changed();
        return r;
      },
    });
  }
  return { talk, npc: n };
}

function answer(session, t, ended = false) {
  const { talk, npc } = t, text = talk.said.join(' ');
  talk.said = []; talk.log = [];
  const trade = talk.trade;
  talk.trade = null;
  const voice = talk.voice;      // F227: a line put together from recorded words (Grizzly Adams)
  talk.voice = null;
  if (!text && !ended) return;
  session.send({
    t: 'npcsay', npc: npc.name, text: text.slice(0, 1000) || '...', choices: ended ? [] : [...new Set(talk.choices())].slice(0, 100), ...(voice?.length && { voice: voice.slice(0, 12) }), ...(trade && { trade }), ...(!ended && npc.node?.children?.some((k) => k.keywords[0] === 'yes') && { asks: true }), ...(ended && { end: true }), ...(talk.sail && { sail: talk.sail }),
  });
}
const farewell = (session, t, text) => { talks.delete(session); t.talk.npcSay(t.npc, text); answer(session, t, true); };

function speak(session, msg, ctx) {
  const at = npcsIn(ctx, session.area).get(msg.npc);
  let t = talks.get(session);
  if (!at && Object.hasOwn(ctx.game['app/data/npcs.js'].NPCS, msg.npc)) {   // the game draws a few the server doesn't place yet
    session.send({ t: 'npcsay', npc: msg.npc, text: NOT_YET, choices: [], end: true });
    return undefined;
  }
  if (!at || distance(session, at) > (t?.npc.name === msg.npc ? WALKAWAY : TALK) + more(ctx.game['app/data/npcs.js'].npcDef(msg.npc, session.area))) throw new Refuse('Go closer to talk.');
  if (session.character.hp <= 0) throw new Refuse('You are dead.');
  // (the captain's def is another one at Lootalulu's harbour: a talk doesn't go on from one place to the other)
  if (t?.npc.name !== msg.npc || t.npc.def !== ctx.game['app/data/npcs.js'].npcDef(msg.npc, session.area) || msg.open) { t = conversation(ctx, session, msg.npc); talks.set(session, t); }
  const { talk, npc } = t;

  if (msg.say !== undefined) {
    if (npc.focused && /(^|\W)(bye|farewell)($|\W)/i.test(msg.say)) return farewell(session, t, npc.def.farewell);
    const was = session.character.vocation;
    change(ctx, [session], () => talk.playerSay(msg.say));
    if (session.character.vocation !== was) classChanged(ctx, session);
    if (talk.sail) { talks.delete(session); return answer(session, t, true); }
  } else {
    if (!npc.focused) throw new Refuse('Say hi first.');
    const { item, n = 1, all = false } = msg.buy || msg.sell;
    const row = msg.buy ? talk.rowFor(npc, item, n) : talk.sellRows(npc).find((r) => r.item === item);
    if (!row) throw new Refuse(`${npc.name} doesn't trade that.`);
    change(ctx, [session], () => (msg.buy ? talk.buy(npc, row) : talk.sell(npc, row, all)));
  }
  return answer(session, t);
}

const rates = new WeakMap();
function allowed(session) {
  const now = Date.now(), r = rates.get(session) || { left: RATE.burst, at: now };
  rates.set(session, r);
  r.left = Math.min(RATE.burst, r.left + Math.max(0, now - r.at) / 1000 / RATE.every);
  r.at = now;
  if (r.left < 1) return false;
  r.left--;
  return true;
}

/** Freddy, 2026-12-28: in a temple, a house they may be in or another protection zone they switch between the human and the classes they have been.
 *  A new class still comes from the Oracle. The words and the rule are the game's own (switchBlock in app/data/oracle.js) */
function playAs(session, msg, ctx) {
  if (!session.character || session.dead || session.character.hp <= 0) return;
  const { switchBlock } = ctx.game['app/data/oracle.js'], { canUseClass } = ctx.game['app/data/class-access.js'], B = ctx.buildings, { area, pos, character: c } = session, key = msg.vocation;
  const safe = !!ctx.game['app/game/zones.js'].protectedAt(area, pos) || !!(B?.indoors?.(area, pos) && !B.shut(area, pos, c.id));
  const why = switchBlock(key, { current: c.vocation, played: canUseClass(key, false) && inventoryOf(ctx, session).hasLegend(key), safe, battle: battleLeft(session), eyes: !!session.eyes });
  if (why) throw new Refuse(why);
  calm(session);
  change(ctx, [session], () => becomeClass(ctx, session, key));
  classChanged(ctx, session);
}

export const messages = {
  playas(session, msg, ctx) {
    if (!allowed(session)) return tooFast(session);
    try { playAs(session, msg, ctx); } catch (e) {
      if (!(e instanceof Refuse)) ctx.log.error(`${session.character.name}: switching class failed and was undone`, e);
      session.send({ t: 'sys', kind: 'warn', text: e instanceof Refuse ? e.message : "That didn't work. Try again." });
    }
    return undefined;
  },
  npc(session, msg, ctx) {
    if (!allowed(session)) return tooFast(session);
    try { speak(session, msg, ctx); } catch (e) {
      talks.delete(session);   // whatever was being agreed on is off
      if (!(e instanceof Refuse)) ctx.log.error(`${session.character.name}: talking to ${msg.npc} failed and was undone`, e);
      session.send({ t: 'sys', kind: 'warn', text: e instanceof Refuse ? e.message : "That didn't work. Try again." });
    }
  },
};

export function tick(ctx) {
  if (ctx.tick.n % 5) return;   // four times a second
  for (const session of ctx.players.values()) {
    const t = talks.get(session);
    if (!t) continue;
    const at = npcsIn(ctx, session.area).get(t.npc.name);
    if (!at) talks.delete(session);
    else if (distance(session, at) > WALKAWAY + more(t.npc.def)) farewell(session, t, t.npc.def.walkaway);
  }
}

export function start(ctx) {
  for (const area of ctx.world.areas.keys()) npcsIn(ctx, area);   // finding the clear spots takes a moment: not while people play
}
