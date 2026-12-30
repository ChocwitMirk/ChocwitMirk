// "A Home of Your Own" (S45), the main quest that unlocks Settler's Isle, as the game's main script has it since v0.7.328
// (hqTalk, hqKill, hqContext and the rest there; they draw, so they can't run here). State per character in the class's
// record, L.homeQuest = { step, boss, chart, camps, lit, cave, tasks }, as in the game, so it reaches the game in `invset`.
//
//   step 0  Registrar Quill (Lootalulu), level 10: hears of the island (step 1)
//   step 1  level 15, 2 of Grizzly Adams' missions, the trainers' trial, then 5,000 gold for the deed (step 2)
//   step 2  First Mate Gully (Kyra), level 20: fetch his sea chart (step 3)
//   step 3  the chart's chest on the Rolling Hills caves' bottom floor, in the tunnel before a Giant Spider's nest: `hq { act: 'chart' }`
//           opens it. The spider needn't die (killing it gives a trophy). Gully takes the chart (step 4)
//   step 4  level 25: Gully sails you to Settler's Isle; clear the three camps (spawned for you when you arrive), then
//           `hq { act: 'light' }` at the lighthouse (step 5)
//   step 5  Old Hester: your own foundation, 3 walls, a door, a bed and 4 crops on the island (step 6). From step 5 Gully and
//           Harbourmaster Tobias sail you there, and `hq { act: 'cave' }` opens the lighthouse cave's chest once its guards are dead
//   step 6  done: the house chest by Hester's campfire opens your depot (inventory.mjs asks ctx.homeChest)
//
// Gully also sends you for the captain's old helmet of the deep (F161): the game's own app/game/old-helmet.js, with its chest on Pirate
// Island opened by `hq { act: 'helmet' }`.
//
// The numbers are the game's (test/hq.test.mjs fails if the game changes them).

import { change, inventoryOf } from './inventory.mjs';
import { missionsDone } from './quests.mjs';
import { place } from './players.mjs';

// the same words as the page's (chart-way.test.mjs compares them)
const HQ_CAVES = 'The way in is 215 metres south of the hilltop. The first ladder down is at the north end, the second back at the south end, and the chest is far to the north.';

export const HQ = { lvl: [10, 15, 20, 25], deed: 5000, missions: 2 };
export const HQ_NPCS = [
  ['lootalulu', 'Registrar Quill', 26.5, -64],
  ['lootalulu', 'Harbourmaster Tobias', -84, 266],
  ['lootalulu', 'Captain Seahorse', -92, 270],
  ['newisland', 'First Mate Gully', 61, 236],
  ['homestead', 'Old Hester', -3.5, 11],
];
export const HQ_HOUSE_CHEST = { x: -7.5, z: 12 };
export const HQ_HOUSE_FAR = 16;
export const HQ_CHART = { x: 65, z: -151, y: -51.2, boss: 'Giant Spider', bx: 41, bz: -166 };
export const HQ_CAMPS = [
  ['smugglers', "the smugglers' camp", [['Pirate Marauder', 2], ['Pirate Cutthroat', 1]], 38, 28],
  ['bears', 'the bear den', [['Bear', 2]], -27, -27],
  ['trolls', 'the troll den', [['Troll', 2], ['Swamp Troll', 1]], 14, -20],
];
export const HQ_LIGHT = { x: 30, z: -35 };
export const HQ_CAVE = { x: 29, z: -38.5, y: -6.1, guards: [['Cave Rat', 3, 26, -36], ['Poison Spider', 2, 31, -36]] };
const HQ_TASKS = [['foundation', 'a foundation', 1, (k) => k === 'foundation' || k === 'tri'], ['walls', 'walls', 3, (k) => k === 'wall' || k === 'window' || k === 'doorframe'], ['door', 'a door', 1, (k) => k === 'door'], ['bed', 'a bed or sleeping bag', 1, (k) => k === 'bed' || k === 'sleepbag'], ['crops', 'crops planted', 4, null]];
const SAIL_DELAY = 1400;   // ms: "Hoist the sails!", then off

const campTotal = (c) => c[2].reduce((a, [, n]) => a + n, 0);
export function hqState(inv) {
  const L = inv.L, s = L.homeQuest || (L.homeQuest = { step: 0, boss: false, chart: false, camps: {}, lit: false });
  s.camps = s.camps || {};
  return s;
}
const campsLeft = (s) => HQ_CAMPS.filter((c) => (s.camps[c[0]] || 0) < campTotal(c));
const say = (session, text, kind = 'info') => session.send({ t: 'sys', kind, text });
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- chapter 5's tasks: what this character has standing and growing on the island

function taskCounts(ctx, session, s) {
  const out = s.tasks || (s.tasks = {}), me = session.character.id;
  if (session.area !== 'homestead') return out;
  const mine = (ctx.buildings?.pieces?.('homestead') ?? []).filter((q) => q.owner === me && !q.dead);
  for (const [id, , , test] of HQ_TASKS) if (test) out[id] = mine.filter((q) => test(q.kind)).length;
  out.crops = (ctx.crops?.list?.('homestead') ?? []).filter((q) => q.crop && q.owner === me).length;
  return out;
}
const tasksLeft = (c) => HQ_TASKS.filter(([id, , n]) => (c[id] || 0) < n);
const taskList = (c) => HQ_TASKS.map(([id, what, n]) => `${what} ${Math.min(n, c[id] || 0)}/${n}`).join(', ');

// ---------- the talk (main.js hqTalk), answered through ctx.npcInfo

function sail(ctx, session) {
  setTimeout(() => {
    if (![...ctx.players.values()].includes(session)) return;   // logged out on the way
    const h = (ctx.world.get('homestead').meta.harbors || []).find((q) => q.from === 'any') || ctx.world.get('homestead').meta.harbors?.[0];
    const at = h ? ctx.world.standSpot('homestead', h.x, h.z, { y: h.y + 0.1, maxR: 6 }) : ctx.world.spawnPoint('homestead');
    try { place(ctx, session, { area: 'homestead', ...at, yaw: h?.facing ?? 0 }); } catch (e) { ctx.log.warn(`sailing to Settler's Isle: ${e.message}`); }
  }, SAIL_DELAY);
}

export function hqTalk(ctx, session, name, topic) {
  const inv = inventoryOf(ctx, session), s = hqState(inv), lv = inv.level, yes = topic.endsWith('-yes');
  const trial = () => (inv.data.train && inv.data.train.q) === 'done';
  if (topic === 'hq-care') {
    if (s.step < 5) return { text: 'This island waits for whoever lights the old lighthouse. Clear the island and light it, dear.' };
    if (s.step > 5) return { text: 'Your home is coming along nicely. Your house chest is by the campfire: it opens your depot.' + (s.cave ? '' : ' And the old keeper left a chest in the cave under the lighthouse. Mind the spiders and rats.') + ' Decorate it in build mode with L: every Grizzly Adams mission earns you a new trophy, and the Decor Book shows the rest.' };
    const c = taskCounts(ctx, session, s);
    if (tasksLeft(c).length) return { text: `Welcome home! Let's make it one. Press B to build: a foundation, at least 3 walls, a door and a bed. Then dig and plant 4 crops in the field with the scarecrow, east of the path. Farmer John in Lootalulu's dwarven city sells hoes and seeds. So far: ${taskList(c)}.` };
    s.step = 6;
    return { text: 'A house, a bed and a field. You\'ve put down roots! I set a house chest by the campfire for you: it opens your depot, so everything you own can come home. And make it yours: in build mode press L to decorate with furniture, paintings, your trophies and your best loot. (2 quest points earned.)' };
  }
  if (topic.startsWith('hq-sail')) {
    const gully = name === 'First Mate Gully';
    const ok = s.step >= 5 || (gully && s.step === 4 && lv >= HQ.lvl[3]);
    if (!ok) return { text: gully && s.step === 4 ? `The island's overrun, and I won't land a weakling there. Come back at level ${HQ.lvl[3]}, and I'll take you over.` : gully ? 'Sail where? Only my old chart knows the way to the island, and I lost it. Ask me about the chart.' : 'The big ship at the end of the pier sails to Kyra. Settler\'s Isle? Nobody can find it. They say only an old first mate in Kyra knows the way.' };
    if (!yes) return { ask: true, text: s.step >= 5 ? 'To Settler\'s Isle? Your own island, your own shore. Shall we?' : 'You\'re ready. The island\'s crawling with smugglers, bears and trolls, mind. And settlers farm: Farmer John in Lootalulu sells hoes and seeds. Sail now?' };
    if (ctx.pvp?.marked?.(session)) return { text: 'First get rid of those blood stains! You are not going to ruin my vehicle! Come back when your eyes stop glowing.' };
    sail(ctx, session);
    return { text: 'Hoist the sails!' };
  }
  if (topic.startsWith('hq-reg')) {
    if (s.step === 0) {
      if (lv < HQ.lvl[0]) return { text: `Come back when you are level ${HQ.lvl[0]}. The crown doesn't deed land to children.` };
      if (!yes) return { ask: true, text: 'Land, you say? Every hill here has an owner. But there is one island west of here, uncharted, that the crown will deed to a settler who proves themselves. Will you hear what it takes?' };
      s.step = 1;
      return { text: `Splendid. Prove yourself a settler: reach level ${HQ.lvl[1]}, finish ${HQ.missions} of Grizzly Adams' hunting missions on Kyra, and finish the trainers' trial. Then bring me ${HQ.deed.toLocaleString()} gold and the deed is yours. Ask me about Kyra, Grizzly Adams or the trial if you don't know the way. (Quest point earned.)` };
    }
    if (s.step === 1) {
      const need = [], m = missionsDone(ctx, session);
      if (lv < HQ.lvl[1]) need.push(`reach level ${HQ.lvl[1]}`);
      if (m < HQ.missions) need.push(`finish ${HQ.missions - m} more of Grizzly Adams' missions`);
      if (!trial()) need.push('finish the trainers\' trial');
      if (need.length) return { text: 'Not yet. You still need to ' + need.join(', ').replace(/, ([^,]*)$/, ' and $1') + '.' };
      if (!yes) return { ask: true, text: `Your record is in order. The deed costs ${HQ.deed.toLocaleString()} gold. Pay now?` };
      if (inv.gold < HQ.deed) return { text: `${HQ.deed.toLocaleString()} gold, please. You have ${inv.gold.toLocaleString()}.` };
      inv.spendGold(HQ.deed); s.step = 2;
      return { text: 'Signed and sealed: the deed to Settler\'s Isle. Now, nobody knows the way through its reefs. Except, they say, Captain Seahorse\'s old first mate, Gully, who drinks in Kyra\'s harbour.' };
    }
    return { text: s.step >= 5 ? 'Settler\'s Isle is yours on paper and in fact. Harbourmaster Tobias at the harbour, or First Mate Gully in Kyra, will sail you there.' : 'You hold the deed. Now find First Mate Gully in Kyra\'s harbour.' };
  }
  // First Mate Gully: the chart (chapter 3) and the trip over (chapter 4)
  if (s.step < 2) return { text: 'An island? There\'s an island, sure. But the crown would want a deed before I sail anyone there. Ask the registrar in Lootalulu.' };
  if (s.step === 2) {
    if (lv < HQ.lvl[2]) return { text: `You've got a deed, I see. But the caves where my chart lies would eat you alive. Come back at level ${HQ.lvl[2]}.` };
    if (!yes) return { ask: true, text: 'A deed to Settler\'s Isle! Only my old sea chart shows the way through its reefs, and I lost it running from a giant spider, down on the bottom floor of the Rolling Hills caves. Fetch it?' };
    s.step = 3;
    return { text: 'Take the ladders down to the third floor of the Rolling Hills caves. ' + HQ_CAVES + ' It\'s in the tunnel, just before the spider\'s nest. Grab it and go: that beast kills seasoned heroes, so leave it be or bring friends.' };
  }
  if (s.step === 3) {
    if (!s.chart) return { text: s.boss ? 'The spider\'s dead? Then grab the chart from the chest!' : 'Bottom floor of the Rolling Hills caves. ' + HQ_CAVES + ' It\'s in the tunnel before the spider\'s nest, so don\'t go any further in.' };
    s.step = 4;
    return { text: `My chart! Every reef marked in my own hand. ${lv >= HQ.lvl[3] ? 'Ask me to sail and I\'ll take you over.' : `When you're level ${HQ.lvl[3]}, ask me to sail. The island's overrun, and I won't land a weakling there.`}` };
  }
  if (s.step === 4) return { text: campsLeft(s).length ? 'Clear the smugglers, the bears and the trolls, then light the old lighthouse so ships can find you. Ask me to sail.' : 'Light the old lighthouse on the hill, and ships will find your island.' };
  return { text: 'The lighthouse burns again! Ask me to sail any time, or Harbourmaster Tobias in Lootalulu. Old Hester on the island will help you settle in.' };
}

// ---------- the places: the chart's chest, the camps, the lighthouse, the cave's chest

const spots = new Map();   // 'chart' | 'cave' | 'helmet' -> { x, y, z }: where the game puts the chest (worked out once)
function spotOf(ctx, which) {
  if (spots.has(which)) return spots.get(which);
  if (which === 'helmet') {
    const { area, x, z } = helmet(ctx).OLD_HELMET;
    if (!ctx.world.areas.has(area)) return null;
    const at = ctx.world.standSpot(area, x, z, { maxR: 6 });
    spots.set(which, at);
    return at;
  }
  const [area, c] = which === 'chart' ? ['newisland', HQ_CHART] : ['homestead', HQ_CAVE];
  if (!ctx.world.areas.has(area)) return null;
  const s = ctx.world.standSpot(area, c.x, c.z, { y: c.y + 0.3, keepY: true, inCave: true, allowRoof: true, maxR: which === 'chart' ? 6 : 4 });
  spots.set(which, s);
  return s;
}
const near = (p, c, r, dy) => flat(p, c) < r && Math.abs(p.y - c.y) < dy;

// creatures raised for one character: character id -> { boss, camps: [], cave: [] }
const raised = new WeakMap();
const raisedFor = (ctx, session) => {
  let all = raised.get(ctx);
  if (!all) raised.set(ctx, (all = new Map()));
  const id = session.character.id;
  return all.get(id) ?? all.set(id, { boss: null, camps: [], cave: [] }).get(id);
};
const alive = (C, r) => r && !r.dead && !r.gone && C.all.includes(r);

function raise(ctx, area, kind, x, z, y, facing, tag) {
  const C = ctx.creatures?.get(area);
  if (!C) return null;
  const s = ctx.world.standSpot(area, x, z, y == null ? { maxR: 6 } : { y: y + 0.3, keepY: true, inCave: true, allowRoof: true, maxR: 4 });
  const r = C.add(kind, s.x, s.z, facing, s.y);
  if (r) Object.assign(r, tag);
  return r;
}

/** wake what this player's chapter needs near them (main.js hqOnArea, hqGuardian and hqCaveGuards) */
function wake(ctx, session) {
  const inv = inventoryOf(ctx, session), s = hqState(inv), R = raisedFor(ctx, session), P = session.pos, me = session.character.id;
  const C = ctx.creatures?.get(session.area);
  if (!C) return;
  if (session.area === 'newisland' && s.step === 3 && !s.boss) {
    const c = spotOf(ctx, 'chart');
    if (c && near(P, c, 40, 6) && !alive(C, R.boss)) R.boss = raise(ctx, 'newisland', HQ_CHART.boss, HQ_CHART.bx, HQ_CHART.bz, HQ_CHART.y, 0, { hqBoss: me });
  }
  if (session.area === 'homestead' && s.step === 4 && !R.camps.some((r) => alive(C, r))) {
    R.camps = [];
    for (const c of HQ_CAMPS) {
      let left = campTotal(c) - (s.camps[c[0]] || 0), k = 0;
      for (const [type, n] of c[2]) {
        for (let i = 0; i < n && left > 0; i++, left--, k++) {
          const a = k * 2.1, r = raise(ctx, 'homestead', type, c[3] + Math.cos(a) * 3, c[4] + Math.sin(a) * 3, null, a + Math.PI, { hqCamp: c[0], hqFor: me });
          if (r) R.camps.push(r);
        }
      }
    }
  }
  if (session.area === 'homestead' && s.step >= 5 && !s.cave && !R.cave.length) {
    const c = spotOf(ctx, 'cave');
    if (c && near(P, c, 22, 5)) {
      let k = 0;
      for (const [type, n, gx, gz] of HQ_CAVE.guards) {
        for (let i = 0; i < n; i++, k++) {
          const a = k * 2.3, r = raise(ctx, 'homestead', type, gx + Math.cos(a) * 1.5, gz + Math.sin(a) * 1.5, HQ_CAVE.y, a, { hqCamp: 'cave', hqFor: me });
          if (r) R.cave.push(r);
        }
      }
    }
  }
}

/** a creature died (main.js hqKill): the chart's guardian, or one of the camps. It counts for who it was woken for, also when a friend
 *  helps and gives it the last blow (else it came back, and they had to do it all again), and for a killer who is at the same point */
function killed(ctx, creature, killer) {
  if (!killer?.character || creature.hqCamp === 'cave') return;
  const mine = creature.hqBoss || creature.hqFor; if (!mine) return;
  const owner = [...ctx.players.values()].find((q) => q.character?.id === mine && q.area === killer.area);
  for (const session of new Set([owner, ...(ctx.questers?.(killer) ?? [killer])])) if (session) counts(ctx, creature, session);   // Q59: the party close by too
}
function counts(ctx, creature, session) {
  const inv = inventoryOf(ctx, session), s = hqState(inv);
  if (creature.hqBoss) {
    if (session.area !== 'newisland' || s.step !== 3 || s.boss) return;
    change(ctx, [session], () => { s.boss = true; inv.changed(); });
    say(session, s.chart ? 'The giant spider is dead!' : 'The giant spider is dead! The chart is in the chest in the tunnel.', 'note');
    return;
  }
  const camp = HQ_CAMPS.find((q) => q[0] === creature.hqCamp);
  if (camp && session.area === 'homestead' && s.step === 4) {
    change(ctx, [session], () => { s.camps[camp[0]] = Math.min(campTotal(camp), (s.camps[camp[0]] || 0) + 1); inv.changed(); });
    say(session, campsLeft(s).length ? `${camp[1][0].toUpperCase() + camp[1].slice(1)}: ${s.camps[camp[0]]}/${campTotal(camp)}` : 'The island is clear! Light the old lighthouse on the hill.', 'note');
  }
}

// ---------- the captain's old helmet (F161)

const helmet = (ctx) => ctx.game['app/game/old-helmet.js'];
/** Gully's answer about it, inside a change() */
function helmetTalk(ctx, session, topic) {
  const inv = inventoryOf(ctx, session), r = helmet(ctx).helmetTalk(inv, topic.endsWith('-yes'));
  if (r.exp) {
    const lv = inv.addExp(r.exp);
    say(session, `The Captain's Old Helmet: ${r.exp.toLocaleString('en-US')} exp${lv ? `. You advanced to level ${lv}!` : ''}`, 'note');
  }
  return { text: r.text, ...(r.ask && { ask: true }) };
}
function helmetKilled(ctx, creature, killer) {
  const { OLD_HELMET, helmetKill } = helmet(ctx);
  if (!killer?.character || creature.friend || killer.area !== OLD_HELMET.area || !OLD_HELMET.hunt.some(([name]) => name === creature.def?.name)) return;
  for (const s of ctx.questers?.(killer) ?? [killer]) {   // the party close by too, once party.mjs says who that is (Q59)
    const inv = inventoryOf(ctx, s);
    let text = null;
    change(ctx, [s], () => { text = helmetKill(inv, creature.def.name); if (text) inv.changed(); });
    if (text) say(s, text, 'note');
  }
}

// ---------- the townspeople's hunts (F215): the game's own app/game/town-hunts.js

const hunts = (ctx) => ctx.game['app/game/town-hunts.js'];
/** the answer of whoever gives it, inside a change() */
function huntTalk(ctx, session, name, topic) {
  const inv = inventoryOf(ctx, session), id = hunts(ctx).huntNow(inv, topic.slice(8).replace(/-yes$/, '')), H = hunts(ctx).TOWN_HUNTS[id];
  if (H?.who !== name) return null;
  const r = hunts(ctx).huntTalk(inv, id, topic.endsWith('-yes'));
  if (r.exp) {
    inv.addGold(r.gold);
    const lv = inv.addExp(r.exp);
    say(session, `${H.name}: ${r.exp.toLocaleString('en-US')} exp, ${r.gold.toLocaleString('en-US')} gold${lv ? `. You advanced to level ${lv}!` : ''}`, 'note');
  }
  return { text: r.text, ...(r.ask && { ask: true }) };
}
function huntKilled(ctx, creature, killer) {
  const { huntWants, huntKill } = hunts(ctx), name = creature.def?.name;
  if (!killer?.character || creature.friend || !huntWants(killer.area, name)) return;
  for (const s of ctx.questers?.(killer) ?? [killer]) {
    const inv = inventoryOf(ctx, s);
    let text = null;
    change(ctx, [s], () => { text = huntKill(inv, killer.area, name); if (text) inv.changed(); });
    if (text) say(s, text, 'note');
  }
}

// ---------- hq { act }: what the game's "Open the chest" / "Light the lighthouse" buttons ask for

function act(session, msg, ctx) {
  const inv = inventoryOf(ctx, session), s = hqState(inv), P = session.pos, C = ctx.creatures?.get(session.area);
  const no = (text) => say(session, text, 'warn');
  if (msg.act === 'helmet') {
    const c = session.area === helmet(ctx).OLD_HELMET.area && spotOf(ctx, 'helmet');
    if (!c || !near(P, c, 2.6, 1.8)) return no('There is no chest for you here.');
    let r = null;
    change(ctx, [session], () => { r = helmet(ctx).helmetChest(inv); if (r.got) inv.changed(); });
    return r.got ? say(session, r.text, 'note') : no(r.text);
  }
  if (msg.act === 'chart') {
    const c = session.area === 'newisland' && s.step === 3 && !s.chart && spotOf(ctx, 'chart');
    if (!c || !near(P, c, 2.6, 1.8)) return no('There is no chest for you here.');
    change(ctx, [session], () => { s.chart = true; inv.changed(); });
    return say(session, 'You found Gully\'s old sea chart! Bring it back to him in Kyra\'s harbour.', 'note');
  }
  if (msg.act === 'light') {
    if (session.area !== 'homestead' || s.step !== 4 || flat(P, HQ_LIGHT) >= 6) return no('There is nothing to light here.');
    const left = campsLeft(s);
    if (left.length) return no(`Clear the island first: ${left.map((c) => c[1]).join(', ')}.`);
    change(ctx, [session], () => { s.lit = true; s.step = 5; inv.changed(); });
    return say(session, 'The old lighthouse burns again! Chapter 4 done: Harbourmaster Tobias in Lootalulu and First Mate Gully in Kyra now sail you to Settler\'s Isle. Talk to Old Hester by the campfire.', 'note');
  }
  // the lighthouse cave's chest
  const c = session.area === 'homestead' && s.step >= 5 && !s.cave && spotOf(ctx, 'cave');
  if (!c || !near(P, c, 2.6, 1.8)) return no('There is no chest for you here.');
  wake(ctx, session);   // its guards are there before anybody asks for it (L65)
  if (raisedFor(ctx, session).cave.some((r) => alive(C, r))) return no('Deal with the creatures in the cave first.');
  change(ctx, [session], () => { s.cave = true; inv.changed(); });
  return say(session, 'The old keeper\'s chest! Rare decorations unlocked: the old lighthouse lens and a ship in a bottle. Place them from the Decor tab (L in build mode).', 'note');
}

export const messages = { hq: act };

/** the house chest by Hester's campfire is this character's depot from chapter 5 on (main.js hqHouseChest) */
export function homeChest(ctx, session, reach) {
  if (session.area !== 'homestead' || hqState(inventoryOf(ctx, session)).step < 6) return false;
  return flat(session.pos, HQ_HOUSE_CHEST) < HQ_HOUSE_FAR + reach + 0.5;   // it stands somewhere round here, clear of what's built (main.js hqHouseSpot)
}

let next = 0;
export function tick(ctx) {   // once a second: wake chapter creatures, and take away the ones whose player left
  const now = Date.now();
  if (now < next) return;
  next = now + 1000;
  for (const s of ctx.players.values()) if (s.character && !s.dead) wake(ctx, s);
  const all = raised.get(ctx);
  if (!all) return;
  // L234: two friends clear the camps together, and each had creatures of their own: half of them stayed on an island that was called clear
  for (const s of ctx.players.values()) {
    const R = s.character && all.get(s.character.id); if (!R?.camps.length || s.area !== 'homestead') continue;
    const h = hqState(inventoryOf(ctx, s)), C = ctx.creatures?.get('homestead');
    R.camps = R.camps.filter((r) => { const c = HQ_CAMPS.find((q) => q[0] === r.hqCamp); if (h.step === 4 && (h.camps[c[0]] || 0) < campTotal(c)) return true; if (alive(C, r)) C.remove(r); return false; });
  }
  for (const [id, R] of all) {
    const s = [...ctx.players.values()].find((q) => q.character?.id === id);
    for (const [area, list] of [['newisland', [R.boss]], ['homestead', [...R.camps, ...R.cave]]]) {
      if (s && s.area === area) continue;
      const C = ctx.creatures?.get(area);
      for (const r of list) if (r && C && C.all.includes(r)) C.remove(r);
    }
    if (!s) all.delete(id);
    else if (s.area !== 'newisland') R.boss = null;
    if (s && s.area !== 'homestead') { R.camps = []; R.cave = []; }
  }
}

export function start(ctx) {
  next = 0;
  spots.clear();
  const before = ctx.npcInfo;   // chained after pets.mjs and quests.mjs (they start first)
  ctx.npcInfo = (session, name, topic) => {
    if (!String(topic || '').startsWith('hq-')) return before?.(session, name, topic) ?? null;
    let r = null;
    change(ctx, [session], () => { r = topic.startsWith('hq-helmet') ? helmetTalk(ctx, session, topic) : topic.startsWith('hq-hunt-') ? huntTalk(ctx, session, name, topic) : hqTalk(ctx, session, name, topic); inventoryOf(ctx, session).changed(); });
    return r;
  };
  const others = ctx.homeChest;   // decor.mjs's loot chests
  ctx.homeChest = (session, reach) => homeChest(ctx, session, reach) || !!others?.(session, reach);
  ctx.on('creature:death', (creature, killer) => { killed(ctx, creature, killer); helmetKilled(ctx, creature, killer); huntKilled(ctx, creature, killer); });
}
