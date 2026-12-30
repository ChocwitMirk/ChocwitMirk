// Sleeping bodies and hunting stamina (S33), as the game has them since v0.7.333 and v0.7.336.
//
// Logging out is falling asleep where you stand. CM's rules (2026-12-23, S71):
//   - in a bed (or sleeping bag), wherever it is: your body lies in it and nobody can hurt it, and you get the bed's full rest;
//   - in a town, a safe zone, on your own islands or below level 10: you vanish in a puff of smoke that those nearby see
//     (`leave` with `puff`), and get no rest while you're away (S72: CM said they don't get the beds' recovery);
//   - nobody signs off or sleeps within 60 seconds of a battle, with a creature or a player (S73): `bye` is refused (players.mjs).
//     Closing the game can't be stopped, so then a bed only protects once those seconds are over, unless nobody could have
//     attacked them there awake either: below level 10, on the Home Island or in a house in a town (L145);
//   - anywhere else your body stays, and a player of level 10 or more can kill it: everything you carried falls to the
//     ground there (the safe pockets keep theirs), and you find out when you come back;
//   - when the server itself stops, nobody chose to leave: whoever is outside leaves no body, as after a crash, and comes back where
//     they stood. In a bed your body lies there as always.
// The things never leave the character while it sleeps. They move in one save when the body is killed, so a crash can't
// copy or lose them. The body in the world is a creature of the game's own kind for this, so every way to hit works on it.
//
// Stamina is character.data.inv.stamina.m, minutes, as in the game. It goes down while you hunt and comes back while you're away.
// The numbers and the class list are STAM, SLEEP_HOME and SLEEP_VOC in the game's main script, which can't load without a
// screen: test/sleepers.test.mjs fails if they change.

import { maxHp, openInventory } from './characters.mjs';
import { tell } from './chat.mjs';
import { change, dropAll, inventoryOf, sayJoined, sendStats } from './inventory.mjs';
import { wakeSpot } from './players.mjs';

export const STAM = { max: 42 * 60, top: 41.5 * 60, green: 40 * 60, double: 2, bonus: 1.5, delay: 10, rate: 1 / 3, greenRate: 1 / 6, noBed: 0.25, hunt: 60 };
const HOME = new Set(['island', 'homestead', 'course', 'arena']);
const VOC = ['knight', 'paladin', 'sorcerer', 'druid', 'monk', 'necromancer'];
const SAFE_POCKETS = new Set(['safe', 'safe2']);
const GOLD = 2148;
const BATTLE_MS = 60000;           // CM (S73): this long after a blow, given or taken, you can't sign off or sleep
const KEEP_MS = 30 * 86400000;     // a body nobody woke or found for this long vanishes, with nothing lost
const STATS_S = 20;                // seconds between telling a hunter their stamina

const states = new WeakMap();      // ctx -> { bodies: Map character id -> { creature, area }, killed: [{ id, body, show }] }
const hunting = new WeakMap();     // session -> { bitten (s), struck (s), told (s) }

// ---------- stamina

export const staminaMul = (m) => (m > STAM.top ? STAM.double : m > STAM.green ? STAM.bonus : 1);
/** minutes of stamina after `away` minutes logged out */
export function rested(m, away, bed) {
  const k = bed ? 1 : STAM.noBed;
  let t = away - STAM.delay;
  if (t > 0 && m < STAM.green) { const use = Math.min(t, (STAM.green - m) / (STAM.rate * k)); m += use * STAM.rate * k; t -= use; }
  if (t > 0 && m < STAM.max) m = Math.min(STAM.max, m + t * STAM.greenRate * k);
  return m;
}
function staminaOf(session) {
  const d = session.character.data.inv ||= {};
  if (!d.stamina || !(d.stamina.m >= 0)) d.stamina = { m: STAM.max };
  return d.stamina;
}
const huntOf = (session) => hunting.get(session) ?? hunting.set(session, { bitten: -1e9, struck: -1e9, told: 0 }).get(session);

function drain(ctx, session, seconds) {
  const now = ctx.tick.now / 1000, h = huntOf(session), S = staminaOf(session);
  const last = Math.max(h.bitten, h.struck);
  if (session.training) {   // training at a yard rests you instead, at the bed speed (main.js v0.7.336)
    if (S.m < STAM.max) S.m = Math.min(STAM.max, S.m + (seconds / 60) * (S.m < STAM.green ? STAM.rate : STAM.greenRate));
    if (now - h.told >= STATS_S) { h.told = now; sendStats(ctx, session); }
    return;
  }
  if (now - last >= STAM.hunt || session.dead || !(S.m > 0)) return;
  const was = staminaMul(S.m);
  S.m = Math.max(0, S.m - seconds / 60);
  const is = staminaMul(S.m);
  if (is !== was) tell(session, is > 1 ? 'Double experience is used up: x1.5 experience for the next hour and a half of hunting.' : 'Your stamina bonus is used up: normal experience until you sleep (best in a bed).');
  if (is !== was || now - h.told >= STATS_S) { h.told = now; sendStats(ctx, session); }
}
const words = (min) => { const m = Math.round(min), h = Math.floor(m / 60), r = m % 60; return [h ? `${h} h` : '', r || !h ? `${r} min` : ''].filter(Boolean).join(' '); };

// ---------- battles (S73)

const inBattle = (session) => { session.battleAt = Date.now(); };
/** whole seconds until this player may sign off or sleep: 0 when no battle was close enough */
export const battleLeft = (session) => (session.dead ? 0 : Math.max(0, Math.ceil(((session.battleAt ?? 0) + BATTLE_MS - Date.now()) / 1000)));
/** L157: milliseconds they still have to stay in the world after closing the game (players.mjs): the rest of the 60 seconds after a fight
 *  with a player (session.fightAt), unless nobody could attack them where they are */
const fightLeft = (ctx, session) => (session.dead || !(session.character.hp > 0) || !ctx.config.world.pvp || spareAwake(ctx, { area: session.area, x: session.pos.x, y: session.pos.y, z: session.pos.z }, session.character) ? 0 : Math.max(0, Math.min(session.fightAt ?? 0, session.battleAt ?? 0) + BATTLE_MS - Date.now()));   // (a fight is a battle too: whoever may sign off has none left)
/** once a second: their game hears of the last blow, for its Log out button and beds */
function tellBattle(session) {
  if (!session.battleAt || session.battleTold === session.battleAt) return;
  session.battleTold = session.battleAt;
  session.send({ t: 'battle', secs: battleLeft(session) });
}

// ---------- where a body stays

const protectedLevel = (ctx) => ctx.game['app/game/pvp.js'].PVP_CONFIG.protectedLevel;
/** true when someone who logs out here vanishes */
export function safeToSleep(ctx, area, { x, y, z }, level) {
  return level < protectedLevel(ctx) || HOME.has(area) || !!ctx.world.inSafeZone(area, x, z) || !!ctx.game['app/game/zones.js'].protectedAt(area, { x, y, z }) || !!ctx.buildings?.indoors?.(area, { x, y, z }) || !!ctx.game['app/game/zones.js'].inNoPvpZone(area, x, z);
}

/** the game's main script makes these kinds when it starts, so the server makes them too */
function bodyKinds(game) {
  const { CREATURE_TYPES } = game['app/data/creature-types.js'], { MONSTERS } = game['app/data/monsters.js'];
  for (const voc of VOC) {
    CREATURE_TYPES[`Sleeping ${voc}`] ??= { puppet: voc, size: { h: 1.75 }, radius: 0.4, hitY: 0.12, clips: { idle: 'Combat_Stance', walk: 'Walking', sleep: 'Sleep_Normally', die: 'Dead' } };
    MONSTERS[`Sleeping ${voc}`] ??= {
      name: 'Sleeping adventurer', description: 'a sleeping adventurer', race: 'blood', experience: 0, speed: 0, health: 200,
      flags: { summonable: 0, attackable: 1, hostile: 0, illusionable: 0, convinceable: 0, pushable: 0, canpushitems: 0, canpushcreatures: 0, targetdistance: 1, staticattack: 100, runonhealth: 0 },
      attacks: [], armor: 4, defense: 0, defenses: [], elements: {}, immunities: [], voices: null, summons: [], loot: [],
    };
  }
}

/** L145: could nobody attack them there if they were awake? Then nobody can hurt their body in a bed either, not even right after a battle */
const spareAwake = (ctx, row, c) => c.level < protectedLevel(ctx) || ctx.game['app/game/zones.js'].noFightAt(row.area, row) || !!ctx.buildings?.indoors?.(row.area, row);

/** put the body of a sleeping character (a row of `sleepers`) into the world */
function lieDown(ctx, row, c) {
  const C = ctx.creatures?.get(row.area);
  if (!C || !c) return;
  wake(ctx, c.id);
  const r = C.add(`Sleeping ${VOC.includes(c.vocation) ? c.vocation : 'knight'}`, row.x, row.z, c.yaw, row.y);
  r.y = row.y;
  r.asleep = { id: c.id, name: c.name, level: c.level, bed: !!c.data.sleep?.bed, until: spareAwake(ctx, row, c) ? 0 : c.data.sleep?.battle ?? 0 };   // in a bed: nobody can hurt it (CM, S71), once a battle is over
  r.hp = r.maxHp = 185 + 5 * Math.max(8, c.level);
  states.get(ctx).bodies.set(c.id, { creature: r, area: row.area });
}
/** take a body out of the world */
function wake(ctx, id) {
  const { bodies } = states.get(ctx), b = bodies.get(id);
  if (!b) return;
  bodies.delete(id);
  if (!b.creature.dead) ctx.creatures.get(b.area).remove(b.creature);
}

// ---------- hitting a body

/** why this player can't hurt that body, or null */
function spared(ctx, session, r) {
  const P = session.pos, level = protectedLevel(ctx);
  if (session.character.level < level) return `You can't attack sleeping players until level ${level}.`;
  const far = ctx.game['app/game/pvp.js'].levelsApart(session.character.level, r.asleep.level, r.asleep.name);
  if (far) return far;
  if (ctx.game['app/game/zones.js'].protectedAt(session.area, P) || ctx.buildings?.indoors?.(session.area, P)) return "You can't attack from inside a protection zone. Step out of it first.";
  if (ctx.world.hidden(session.area, { x: P.x, y: P.y + 1.3, z: P.z }, { x: r.x, y: r.y + 0.4, z: r.z })) return 'Something is in the way. Move until nothing is between you.';
  return null;
}
/** every blow, shot and spell ends in the game's CreatureSim.hit, so this is the one place to stop them */
function guard(ctx, C) {
  const { hit } = C.sim;
  C.sim.hit = function (r, dmg, x, z, opts = {}) {
    if (r.asleep) {
      const by = opts.by, why = r.asleep.bed && Date.now() >= r.asleep.until ? `${r.asleep.name} is asleep in a bed, where nobody can hurt them.` : by?.character ? spared(ctx, by, r) : 'Only players can.';
      if (why) {
        if (by?.character && ctx.tick.now - (huntOf(by).warned ?? 0) > 3000) { huntOf(by).warned = ctx.tick.now; tell(by, why, 'warn'); }
        return 0;
      }
    }
    if (opts.by?.character && !r.dead && !r.friend) {   // a blow its armour stopped is a battle too
      inBattle(opts.by);
      if (!r.asleep && r.def?.experience > 0) huntOf(opts.by).struck = ctx.tick.now / 1000;   // hunting, with whatever you hit it (L9: spells and runes too), but not a player
    }
    return hit.call(this, r, dmg, x, z, opts);
  };
}

/** The body was killed. This runs inside the killer's save, so either all of it happens or none. */
function killed(ctx, r, killer) {
  const { id } = r.asleep, st = states.get(ctx), row = ctx.db.sleepers.get(id), c = ctx.db.characters.byId(id);
  st.killed.push({ id, name: r.asleep.name, by: killer?.character.name ?? 'someone', shows: [] });
  if (!row || !c || ctx.players.has(id)) return;
  const inv = openInventory(ctx, c.data.inv ||= {}, c.vocation), L = inv.L, { levelFor, isHundreds } = ctx.game['app/game/inventory.js'];
  const lost = [], pack = L.equip.pack;
  L.bag.forEach((item, i) => { if (item != null) lost.push([item, inv.slotCount(i)]); });
  L.bag = []; L.stack = {};
  const carried = lost.length;
  for (const [slot, item] of Object.entries(L.equip)) if (item && !SAFE_POCKETS.has(slot)) { if (!isHundreds(item)) lost.push([item, 1]); delete L.equip[slot]; }   // stones held for throwing are in the backpack
  if (L.gold > 0) { lost.push([GOLD, L.gold]); L.gold = 0; }
  const pen = ctx.game['app/game/pvp.js'].deathCost(inv);
  const exp = Math.min(L.exp || 0, pen.exp || 0);
  L.exp = (L.exp || 0) - exp;
  if (L.bless?.length) L.bless = [];
  Object.assign(c, { xp: L.exp, level: levelFor(L.exp), }, wakeSpot(ctx, c, !!inv.data?.leftTutorial, row.area, r));   // in their own house, or in the nearest temple
  c.hp = maxHp(c, ctx);
  const by = killer?.character.name ?? 'Someone';
  const told = inv.joinTold();   // an old character's classes were put together just now (F206): they hear of it when they come back (L176)
  c.data.sleep = { ...c.data.sleep, fate: { by, things: lost.length, exp, ...(told && { told }) } };
  if (!ctx.db.characters.save(c)) throw new Error(`${c.name} was changed elsewhere, so their body wasn't robbed`);
  ctx.db.sleepers.remove(id);
  const fell = lost.map(([item, n], i) => ({ id: item, n, ...(i >= carried && item !== GOLD && (item === pack ? { pack: true } : { worn: true })) }));
  st.killed.at(-1).shows = fell.length ? [dropAll(ctx, row.area, fell, c.name, r)] : [];
  if (killer?.character) ctx.pvp?.sleeperKilled?.(killer, c);
  ctx.db.audit.add('sleeper_killed', { accountId: c.accountId, characterId: id, detail: { by, byId: killer?.character.id ?? null, area: row.area, exp, items: lost } });
}
/** after that save: show what fell and tell everyone. If the save failed, the body is whole again. */
function settle(ctx) {
  const st = states.get(ctx);
  for (const k of st.killed.splice(0)) {
    st.bodies.delete(k.id);
    const row = ctx.db.sleepers.get(k.id);
    if (row) { lieDown(ctx, row, ctx.db.characters.byId(k.id)); continue; }
    for (const show of k.shows) show();
    if (k.shows.length) for (const s of ctx.players.values()) tell(s, `${k.by} killed ${k.name} in their sleep.`);
  }
}

// ---------- falling asleep and waking up

function fallAsleep(ctx, session) {
  const c = session.character, { area } = session, bed = ctx.buildings?.bedNear?.(area, session.pos) ?? null;
  const at = bed && !bed.taken ? { x: bed.x, y: (bed.y || 0) + 0.36, z: bed.z } : { x: session.pos.x, y: session.pos.y, z: session.pos.z };
  // in a bed the body lies there, safe; elsewhere it stays only where it isn't safe to sleep, and otherwise vanishes in a puff
  if (session.stays && !session.back) session.battleAt = session.closedIn;   // blows they took while they stood there don't make it longer
  const stays = !session.back && c.hp > 0 && !session.dead && (bed || !safeToSleep(ctx, area, session.pos, c.level));
  const row = stays && (bed || !ctx.stopping) ? { characterId: c.id, area, ...at } : null;
  const left = battleLeft(session);   // they closed the game in a battle
  const { fell } = session, untold = fell && (session.wakes || fell.until > Date.now());   // they closed the game before the page told them what dying cost them (L48), or their phone slept through it: they haven't moved since (L92)
  c.data.sleep = { at: Date.now(), bed: !!bed, ...(untold && { fell: { by: fell.by, player: fell.player, lost: fell.lost, away: !(fell.until > Date.now()) } }), ...(left && { battle: session.battleAt + BATTLE_MS }), ...(session.back && { fight: session.fightAt }), ...(!stays && { gone: true }), ...(session.dropped && { cut: true }) };   // (gone: no rest. The server stopping doesn't cost anyone theirs)
  session.puff = !stays && !session.back && !session.dead;
  try { change(ctx, [session], () => {}, () => { if (row) ctx.db.sleepers.put(row); }); } catch (e) { ctx.log.error(`${c.name} left without a sleeping body`, e); return; }
  if (row) lieDown(ctx, row, c);
}

/** what someone hears who closed the game while the page still said "You died" */
export function fellWords(ctx, { by, player, lost, away }) {
  const { itemById } = ctx.game['app/game/inventory.js'], items = lost.items || [], pack = items.find((it) => it.pack), inside = items.filter((it) => !it.pack && !it.worn).length, name = (id) => itemById(id)?.name ?? 'thing';
  const who = player || by === 'lava' || /^(an?|the) /i.test(by) ? by : `${/^[aeiou]/i.test(by) ? 'an' : 'a'} ${by.toLowerCase()}`, things = `${inside} thing${inside === 1 ? '' : 's'}`;
  const gone = [...(lost.exp ? [`${lost.exp} experience`] : []), ...(pack ? [`your ${name(pack.id)}${inside ? ` with ${things} in it` : ''}`] : inside ? [`everything you carried (${things})`] : []), ...items.filter((it) => it.worn).map((it) => `your ${name(it.id)}`)];
  const what = gone.length > 1 ? `${gone.slice(0, -1).join(', ')} and ${gone.at(-1)}` : gone[0];
  const one = items.length === (pack ? inside + 1 : 1);
  return `${away ? 'While you were away' : 'Just before you left'} you were killed by ${who}. ${what ? `You lost ${what}.` : 'You lost nothing.'}${items.length ? ` ${lost.washed ? `${one ? 'It' : 'Your things'} washed up on the nearest shore` : `${one ? 'It lies' : 'Your things lie'} on the ground where you fell`}, and anyone can take ${one ? 'it' : 'them'}.` : ''}`;
}

function wakeUp(ctx, session) {
  const c = session.character, S = staminaOf(session), { sleep } = c.data;
  if (sleep?.battle > Date.now() && !sleep.fate) session.battleAt = sleep.battle - BATTLE_MS;   // closing the game and coming back doesn't end a battle
  if (sleep?.fight) session.fightAt = sleep.fight;   // nor a fight with a player (L157)
  const before = S.m, slept = ctx.db.sleepers.get(c.id);
  const from = sleep?.at ?? c.lastSeen, away = from ? Math.max(0, Date.now() - from) / 60000 : 0;   // without `sleep` the server stopped before it could write it
  try {
    // vanished (no body, no bed): no rest at all (CM, S72). A body in a bed rests fully, one in the wild a quarter.
    change(ctx, [session], () => { if (!sleep?.gone) staminaOf(session).m = rested(before, away, !!sleep?.bed); delete c.data.sleep; inventoryOf(ctx, session).changed(); }, () => ctx.db.sleepers.remove(c.id));
  } catch (e) { c.data.sleep = sleep; ctx.log.error(`${c.name} could not wake up properly`, e); return; }
  if (sleep?.fate && sleep.fell) tell(session, fellWords(ctx, sleep.fell), 'warn');   // killed, closed the page on the death screen, and then found asleep: they hear of both (L145)
  wake(ctx, c.id);
  const now = staminaOf(session).m, got = now - before, f = sleep?.fate;
  if (f) tell(session, `While you slept, ${f.by} found you and killed you. Everything you carried is gone (${f.things} thing${f.things === 1 ? '' : 's'}).${f.exp ? ` You lost ${f.exp} experience.` : ''} Next time, log out in a bed, in a temple, in a house in a town or on your own island.`, 'warn');
  else if (sleep?.fell) tell(session, fellWords(ctx, sleep.fell), 'warn');
  else if (slept && sleep?.bed) tell(session, 'You wake up in your bed.');
  else if (slept && !(sleep?.cut && away < 2)) tell(session, 'You wake up where you fell asleep. Nobody found you.');
  if (f?.told) sayJoined(ctx, session, f.told);
  if (sleep?.gone && away >= STAM.delay) tell(session, 'You logged out without a bed, so you got no rest while you were away. Sleep in a bed to get stamina back.');
  if (got >= 1) tell(session, `You slept ${awayWords(away)} ${sleep?.bed ? 'in a bed' : 'without a bed (a quarter of the rest)'}: +${words(got)} stamina (${words(now)} of 42 h).`, 'note');
  sendStats(ctx, session);
}

/** how long you were away: from two days on nobody counts in hours (the page says it the same way) */
const awayWords = (min) => (min >= 2880 ? `${Math.round(min / 1440)} days` : words(min));

/** bodies whose character was deleted, and those nobody came back for */
function clearOld(ctx) {
  const { bodies } = states.get(ctx), old = Date.now() - KEEP_MS;
  for (const id of [...bodies.keys()]) {
    const row = ctx.db.sleepers.get(id);
    if (row && row.since > old) continue;
    if (row) ctx.db.sleepers.remove(id);
    wake(ctx, id);
  }
}

// ---------- the piece

export function start(ctx) {
  bodyKinds(ctx.game);
  states.set(ctx, { bodies: new Map(), killed: [], second: 0 });
  for (const [area, C] of ctx.creatures ?? []) {
    guard(ctx, C);
    for (const row of ctx.db.sleepers.forArea(area)) {
      const c = ctx.db.characters.byId(row.characterId);
      // S71: a body from before CM's rules that lies somewhere safe, not in a bed, goes. Its things never left the character.
      if (c && !c.data.sleep?.bed && safeToSleep(ctx, area, row, c.level)) { ctx.db.sleepers.remove(c.id); continue; }
      lieDown(ctx, row, c);
    }
  }
  const { size } = states.get(ctx).bodies;
  if (size) ctx.log.info(`sleeping players: ${size}`);

  const share = ctx.xpShares ?? ((killer, xp) => [[killer, xp]]);   // parties share first, then everyone's own stamina counts
  ctx.xpShares = (...args) => (share(...args) ?? []).map(([s, n]) => [s, Math.round(n * staminaMul(staminaOf(s).m))]);
  ctx.battleLeft = battleLeft;
  ctx.fightLeft = (session) => fightLeft(ctx, session);
  ctx.on('creature:hit', ({ session }) => { huntOf(session).bitten = ctx.tick.now / 1000; inBattle(session); });
  ctx.on('player:fight', (by, victim) => { inBattle(by); inBattle(victim); by.fightAt = victim.fightAt = Date.now(); });
  ctx.on('player:stays', (session) => { session.closedIn = session.battleAt; });
  ctx.on('party:share', (session) => { huntOf(session).struck = ctx.tick.now / 1000; });   // sharing a party's hunt is hunting, as in the game
  ctx.on('player:died', (session) => { session.battleAt = session.closedIn = session.fightAt = 0; if (session.stays && session.fell) session.fell.until = 0; });   // (killed while they stood there: "while you were away")
  ctx.on('creature:death', (r, killer) => { if (r.asleep) killed(ctx, r, killer); });
  ctx.on('player:leave', (session) => { settle(ctx); fallAsleep(ctx, session); });
  ctx.on('player:enter', (session) => { settle(ctx); wakeUp(ctx, session); });
}

export function tick(ctx) {
  const st = states.get(ctx);
  if (st.killed.length) settle(ctx);
  st.second += ctx.tick.dt;
  if (st.second >= 1) { for (const session of ctx.players.values()) { drain(ctx, session, st.second); tellBattle(session); } st.second = 0; }
  if (ctx.tick.n % 1200 === 0) clearOld(ctx);   // once a minute
}
