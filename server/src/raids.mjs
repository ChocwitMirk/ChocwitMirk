// Home raids on the server (S66): app/game/raids.js, the game's own Raids class, run for each player who has a home on
// Settler's Isle (Q3, CM 2026-12-27: only once you're on the Mainland, from level 20 (the highest of all your classes, P2), and its quest is done; never on the Home Island).
// Goblins steal from your house chest, trolls take supplies and kick in weak walls, cyclops and frost giants smash,
// Emberfang fire-raiders set wood and thatch alight, and zombies come for you.
//
// P6 (CM, 2026-12-29): switched off for now, by RAIDS_ON in the game page (app/data/switches.js): no raid starts, here or in single player.
//
// CM's rule (2026-12-22): raids only happen while the base's owner is signed in on the server.
//   - At home (on Settler's Isle): the game's short warning, then the raid itself, wave after wave.
//   - Away (signed in, somewhere else for a while): the game's 15-minute warning. Come home in time and you fight it;
//     stay away and it is worked out without you, as in the game. Sign off before it comes and it is called off.
//   - A connection that went quiet during the warning: the raid waits. Back on it in time, it comes; else it is called off (M17).
//   - Signing off during a raid ends it: the raiders leave, and nothing more is taken. What a killed one still had on its body is back in the chest (L178).
//   - A broken connection counts as signing off, but the words say so, and who comes back hears that the raid was called off (L178).
//
// "Your base" is the building pieces you own on Settler's Isle; the stash is your house chest there (hq.mjs), with your own
// chest's contents. Farm animals don't exist online (testing menu only), so wolf packs never come.
//
// The raid clock counts the seconds you are signed in (the game counts play time), kept with your inventory as
// data.raids. Raiders are creatures added for the raid (creatures.mjs add()); they don't respawn. What a raider stole is
// on its body when it is killed, and gone if it gets away.
//
// The game's own windows show it: `raid` carries the warning's countdown, what a raider just stole, and the report.
// A raid worked out without you is reported when you get home, as in the game.
//
// Friends (L51): whoever owns a piece of the house, and the owner's party members who are there, hear of the raid too: the
// warning, the horn, the waves, what is stolen and the report (`whose` says whose farm it is). "The house" is the owner's
// pieces and every piece that touches them. Raiders still come for the owner's pieces and chest, and as often as before.
//
//   ctx.raids.start(session, type, { away })   start one now (tests, admin): the warning first, as in the game
//   ctx.raids.chest(session)                    where their house chest stands
//   ctx.raids.of(session)                       that player's raid state ({ pending, reports, ... }) and the live raid

import { change, inventoryOf, toChest, undoWith } from './inventory.mjs';
import { HQ_HOUSE_CHEST, HQ_HOUSE_FAR } from './hq.mjs';
import { npcsIn } from './npcs.mjs';

const HOME = 'homestead';
const states = new WeakMap();   // session -> { raid: the game's Raids, home: bool, awaySince, dirty }

/** the building pieces this character owns on Settler's Isle, as the game's raid code wants to see them */
function buildFacade(ctx, session) {
  const me = session.character.id, mine = () => (ctx.buildings?.pieces(HOME) || []).filter((p) => p.owner === me && !p.gone);
  const flat = (a, x, z) => Math.hypot(a.x - x, a.z - z);
  return {
    get pieces() { return mine(); },
    savedPieces: () => mine(),
    nearestPiece(x, z, maxD = 3, filter = null) {
      let best = null, bd = maxD;
      for (const p of mine()) { const d = flat(p, x, z); if (d < bd && (!filter || filter(p))) { bd = d; best = p; } }
      return best;
    },
    damage: (p, dmg, how) => ctx.buildings.damage(HOME, p.id, dmg, how),
    ignite: (p) => ctx.buildings.ignite(HOME, p.id),
    // L82: signing off ends the raid, and its fires with it, also where they spread to: what stands near the house
    quench() {
      const house = states.get(session)?.house?.pieces.map(([p]) => p) || mine(), all = ctx.buildings.pieces(HOME).filter((p) => p.fire);
      ctx.buildings.quench(HOME, all.filter((p) => house.some((q) => flat(q, p.x, p.z) < 12)));
    },
    damageSaved(area, id, dmg, how) {
      const before = (ctx.buildings.pieces(area) || []).find((p) => p.id === id);
      if (!before) return null;
      const d = ctx.buildings.damage(area, id, dmg, how);
      if (!d) return null;
      if (how?.fire && !before.gone) before.burnt = true;      // it burnt while you were away: charred
      return before.gone ? 'destroyed' : 'damaged';
    },
  };
}
const NO_FARM = { area: null, animals: [], summary: () => ({ animals: [] }), preyFor: () => null, hurtAnimal() {}, removeSaved: () => [], removeAnimal() {} };

const TELL_MS = 15 * 60000;       // whose connection broke while a raid was on its way hears that it was called off, if they're back so soon (the longest warning)
const TOUCH = 4.5;                // metres between the middles of two pieces of one house (a cell is 3 m)
const THERE = 60;                 // metres from the house or the stash: a party member here is in on the raid

/** the owner's pieces and all that touch them, whoever built those: { pieces: [[piece, hurt so far]], owners: Set of ids } */
function houseOf(ctx, session) {
  const cells = new Map(), key = (x, z) => `${x},${z}`, cell = (v) => Math.floor(v / TOUCH), me = session.character.id;
  const house = [], owners = new Set();
  for (const p of ctx.buildings?.pieces(HOME) || []) {
    if (p.gone) continue;
    if (p.owner === me) { house.push(p); continue; }
    const k = key(cell(p.x), cell(p.z));
    if (cells.has(k)) cells.get(k).push(p); else cells.set(k, [p]);
  }
  for (let i = 0; i < house.length; i++) {
    const q = house[i];
    owners.add(q.owner);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const k = key(cell(q.x) + a, cell(q.z) + b), near = cells.get(k);
      if (!near) continue;
      cells.set(k, near.filter((p) => Math.hypot(p.x - q.x, p.z - q.z) > TOUCH || !house.push(p)));
    }
  }
  return { pieces: house.map((p) => [p, p.hurt || 0]), owners };
}
/** the friends who are told about this player's raid */
function friends(ctx, session, S) {
  const id = session.character.id, st = stashOf(ctx, S), close = (P, o) => Math.hypot(P.x - o.x, P.z - o.z) < THERE;
  return [...ctx.players.values()].filter((s) => {
    if (s === session || !s.character || !inventoryOf(ctx, s).data.leftTutorial) return false;   // who hasn't sailed can't come and help
    if (S.house?.owners.has(s.character.id)) return true;
    return s.area === HOME && !!ctx.party?.same(id, s.character.id) && ((st && close(s.pos, st)) || !!S.house?.pieces.some(([p]) => close(s.pos, p)));
  });
}
const there = (ctx, session, S) => friends(ctx, session, S).filter((s) => s.area === HOME);

/** warn the friends who weren't warned yet, also those who come while it counts down */
function warnFriends(ctx, session, S) {
  const { RAID_TYPES, raidAim } = ctx.game['app/game/raids.js'], { type, at, away } = S.raid.s.pending, T = RAID_TYPES[type], whose = session.character.name;
  const aim = raidAim(type, whose, away);
  const secs = Math.max(0, Math.round((at - Date.now()) / 1000));
  for (const s of friends(ctx, session, S)) {
    if (S.told.has(s)) continue;
    S.told.add(s); S.heard.add(s.character.id);
    s.send({ t: 'raid', warn: { type, secs, away: s.area !== HOME }, whose });
    say(s, `${T.name} will reach ${whose}'s farm in ${secs > 90 ? `${Math.round(secs / 60)} minutes` : `${secs} seconds`}.${aim && ' ' + aim}${S.house?.owners.has(s.character.id) ? ' Part of that house is yours.' : ''}`);
  }
}
/** friends who come while the raiders are here (signed in just now, came home, walked up): the horn, and how far it is (L57) */
function greetLate(ctx, session, S) {
  const L = S.raid.live, alive = L.list.filter((r) => !r.dead).length;
  for (const s of there(ctx, session, S)) {
    if (S.here.has(s) || s.motion?.first) continue;       // (not before their map has loaded)
    S.here.add(s); S.heard.add(s.character.id);
    s.send({ t: 'raid', start: true });
    say(s, `RAID! ${L.T.name} at ${session.character.name}'s farm!${alive ? ` Wave ${L.wave} of ${L.waves}, ${alive} raider${alive === 1 ? '' : 's'} left.` : ''}`);
  }
}
/** someone dies while raiders are at a house they defend: have they died in this raid before? Then they don't wake up in the bed the raiders stand round (F46) */
function diedAgain(ctx, session) {
  if (session.area !== HOME) return false;
  const id = session.character.id;
  let again = false;
  for (const owner of ctx.players.values()) {
    const S = states.get(owner);
    if (!S?.raid.live || (owner !== session && !friends(ctx, owner, S).includes(session))) continue;
    if (owner === session) S.raid.fell();      // L72: they don't follow you to where you wake up
    if (S.fallen.has(id)) again = true; else S.fallen.add(id);
  }
  return again;
}
/** the warning is over, or the raid itself: the owner is gone */
function callOff(ctx, session, S) {
  const whose = session.character.name, live = !!S.raid.live, left = session.dropped ? 'lost the connection' : 'left';
  for (const s of live ? there(ctx, session, S) : S.told) {
    if (ctx.players.get(s.character?.id) !== s) continue;
    s.send({ t: 'raid', off: true, whose });
    say(s, live ? `${whose} ${left}, so the raid is over and the raiders are gone.` : `${whose} ${left}, so the raid on ${whose}'s farm is off.`, 'note');
  }
  S.told.clear();
}
/** the report for the friends; who isn't on Settler's Isle gets it when they're next there, as the owner does */
function reportFriends(ctx, session, S, rep, live) {
  if (!rep) return;
  const whose = session.character.name, mine = { ...rep, unseen: undefined };
  for (const s of friends(ctx, session, S)) {
    if (s.area === HOME && !s.motion?.first) { s.send({ t: 'raid', report: mine, live, whose }); continue; }
    const F = stateOf(ctx, s);
    F.raid.s.reports = [...F.raid.s.reports, { ...rep, whose, unseen: true }].slice(-12);
    F.dirty = true;
    if (s.area !== HOME) say(s, `${whose}'s farm was raided. Part of that house is yours: you'll find out how bad when you get home.`);
  }
  // who heard of it, owns a piece and signed off before it was over: when they're next home (L57)
  for (const id of S.heard) if (S.house?.owners.has(id) && id !== session.character.id && !ctx.players.has(id)) {
    const c = ctx.db.characters.byId(id), data = c?.data.inv;
    if (!data?.leftTutorial) continue;
    data.raids = { ...data.raids, reports: [...(data.raids?.reports || []), { ...rep, whose, unseen: true }].slice(-12) };
    if (!ctx.db.characters.save(c)) ctx.log.warn(`${c.name} won't see the report of the raid on ${whose}'s farm: they were changed elsewhere`);
  }
}

function say(session, text, kind = 'warn') { session.send({ t: 'sys', kind, text }); }

/** the house chest, where the page puts it (hqHouseSpot in the game's main script): by Hester's campfire, clear of what's built. Every raider
 *  asks for it many times a second, so it is looked up again only every half minute, and not while a raid is on */
function stashOf(ctx, S) {
  const now = Date.now();
  if (S.chest && (S.raid.live || now - S.chestAt < 30000)) return S.chest;
  S.chestAt = now;
  const built = ctx.buildings?.pieces(HOME).filter((p) => !p.gone) || [], people = [...(npcsIn(ctx, HOME)?.values() || [])];
  const near = (x, z, maxR) => ctx.world.standSpot(HOME, x, z, { maxR, allowRoof: false }), clear = (q) => !built.some((b) => Math.hypot(b.x - q.x, b.z - q.z) < 2.8);
  const usual = near(HQ_HOUSE_CHEST.x, HQ_HOUSE_CHEST.z, 4);
  if (clear(usual)) return S.chest = usual;
  for (let r = 3; r <= HQ_HOUSE_FAR; r++) for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, q = near(HQ_HOUSE_CHEST.x + Math.cos(a) * r, HQ_HOUSE_CHEST.z + Math.sin(a) * r, 0.1);
    if (!q.fallback && clear(q) && !people.some((n) => Math.hypot(n.x - q.x, n.z - q.z) < 1.8)) return S.chest = q;
  }
  return S.chest = usual;
}

function stateOf(ctx, session) {
  let S = states.get(session);
  if (S) return S;
  const { Raids } = ctx.game['app/game/raids.js'], inv = inventoryOf(ctx, session), C = ctx.creatures.get(HOME);
  const raid = Object.create(Raids.prototype);
  raid.live = null; raid._t = 0;
  raid.s = { lastRaidPlay: -1e9, play: 0, pending: null, reports: [], done: [], ...structuredClone(inv.data.raids || {}) };
  const left = raid.s.held; delete raid.s.held;
  const { off } = raid.s; delete raid.s.off;
  raid.newHome();
  raid.s.pending = null;                       // a warning from an earlier visit doesn't carry over a sign-off (CM's rule)
  S = { raid, awaySince: null, dirty: true, held: new Map(), house: null, told: new Set(), heard: new Set(), here: new Set(), fallen: new Set(), goods: [] };   // fallen: ids of who has died in this raid; told: sessions that were warned; heard: ids of friends who know of this raid; here: sessions that heard the horn; goods: what raiders of the last raid took: { r, id, n, by, said, owner: the owner took it back }
  raid.save = () => { S.dirty = true; };
  raid.ctx = {
    get inv() { return inventoryOf(ctx, session); },
    build: buildFacade(ctx, session), farm: NO_FARM, fx: null, banner: null,
    sfx: () => { if (raid.live) for (const s of [session, ...there(ctx, session, S)]) s.send({ t: 'raid', start: true }); },   // the horn as they arrive; `warn` brings its own
    // who a raider sees: anyone right in front of it, else the one whose house it is
    foe: (r) => {
      let near = null, bd = 3.2;
      for (const o of C?.sim.others || []) { const d = Math.hypot(o.x - r.x, o.z - r.z); if (o.alive && d < bd) { near = o; bd = d; } }
      return near || C?.targetOf(session) || null;
    },
    creatures: {
      sim: C?.sim,
      // with the ones that just got away: they leave the area at once, but the raid (once a second here) hasn't counted them yet
      get list() { return C ? [...C.sim.list, ...(raid.live ? raid.live.list.filter((r) => r.escaped && !r.counted) : [])] : []; },
      spawn: async (kind, x, z, yaw) => {
        if (!C) throw new Error('no creatures on Settler\'s Isle');
        // finding a dry place for one raider can take 50 ms by the sea, and a wave has up to a dozen: everything else gets a turn before each (L177)
        const L = raid.live;
        await new Promise(setImmediate);
        if (raid.live !== L) return null;          // over meanwhile: the game's spawnWave stops
        const r = C.add(kind, x, z, yaw, ctx.world.heightAt(HOME, x, z));
        if (!r) throw new Error('no such creature: ' + kind);
        r.raidOwner = session.character.id; r.raidOf = session.character.name;
        return r;
      },
    },
    player: () => session.pos, area: () => session.area, level: () => inventoryOf(ctx, session).topLevel,
    world: () => ctx.world.get(HOME).world,
    stash: () => stashOf(ctx, S),
    toast: (m) => {
      say(session, m);
      if (raid.live) for (const s of there(ctx, session, S)) say(s, m.replace('your farm', `${session.character.name}'s farm`));   // "RAID!" and each wave
    },
    report: (rep, live) => {
      const { whose, unseen, ...report } = rep;     // whose: a friend's farm, kept until this player came home
      session.send({ t: 'raid', report, live: !!live, ...(whose && { whose }) });
      if (live) reportFriends(ctx, session, S, rep, true);
    },
  };
  raid.startLive = (...args) => {
    S.house = houseOf(ctx, session); S.told.clear(); S.goods = [];
    Raids.prototype.startLive.apply(raid, args);
    S.here = new Set(there(ctx, session, S));
    for (const s of S.here) S.heard.add(s.character.id);
  };
  // the report counts the whole house, friends' pieces too, and what killed raiders had taken
  raid.finishLive = (how) => {
    const L = raid.live;
    if (L) {
      if (S.house) {
        L.had = null;
        L.lost.pieces = Math.max(L.lost.pieces, S.house.pieces.filter(([p]) => p.gone).length);
        L.lost.damaged = S.house.pieces.filter(([p, hurt]) => !p.gone && (p.hurt || 0) > hurt).length;
      }
      const saved = S.goods.filter((g) => g.r.dead && !g.r.escaped).map((g) => ({ id: g.id, n: g.n, ...(g.by && { by: g.by }), ...(g.owner && { owner: true }), ...(g.chest && { chest: true }) }));
      if (saved.length) L.saved = saved;
    }
    return Raids.prototype.finishLive.call(raid, how);
  };
  // L82: worked out without you, the report counts what fell with a smashed piece too, such as the door in its doorframe
  raid.resolveOffscreen = (pend) => {
    const rep = Raids.prototype.resolveOffscreen.call(raid, pend);
    if (rep && S.house) {
      const hurt = S.house.pieces.filter(([p, h]) => !p.gone && (p.hurt || 0) > h).length;
      rep.destroyed = Math.max(rep.destroyed, S.house.pieces.filter(([p]) => p.gone).length);
      rep.burned = Math.min(rep.burned, hurt); rep.damaged = hurt - rep.burned;
    }
    return rep;
  };
  // stealing takes from the chest: inside a change(), and the goods stay on the raider (not as loot until it dies)
  const steal = Raids.prototype.steal;
  raid.steal = (r) => {
    if (r.carrying) return;
    try {
      change(ctx, [session], () => {
        steal.call(raid, r);
        if (r.carrying?.n && raid.live) { S.held.set(r, { id: r.carrying.id, n: r.carrying.n }); keep(ctx, session, S); }   // worked out without you, it's gone at once
      });
    } catch (e) { S.held.delete(r); r.carrying = null; throw e; }
    delete r.loot;
    if (!r.carrying) return;
    const { id, n } = r.carrying;
    S.goods.push({ r, id, n });
    for (const s of [session, ...there(ctx, session, S)]) s.send({ t: 'raid', stole: { nid: r.nid, id, n } });
  };
  states.set(session, S);
  if (left?.length) {
    change(ctx, [session], () => { for (const { id, n } of left) toChest(ctx, inv, id, n); keep(ctx, session, S); });
    say(session, 'The server stopped during a raid. What the raiders were carrying off is back in your chest.', 'info');
  }
  if (off && Date.now() - off < TELL_MS) say(session, 'Your connection broke, so the raid on your farm was called off.');
  return S;
}

/** The raid state goes with the inventory, inside a change(). `held`: what raiders carry, or have on their body, right now. They
 *  aren't kept when the server stops, so if it dies the owner gets it back (stateOf, L25) */
function keep(ctx, session, S) {
  const s = { ...S.raid.s, pending: S.raid.s.pending ? { ...S.raid.s.pending } : null, ...(S.held.size && { held: [...S.held.values()] }) };
  inventoryOf(ctx, session).data.raids = structuredClone(s);
}
function persist(ctx, session, S) {
  for (const r of S.held.keys()) if (r.dead ? !r.loot?.some((l) => l.taken) : r.gone || r.escaped || !S.raid.live?.list.includes(r)) { S.held.delete(r); S.dirty = true; }
  if (!S.dirty) return;
  change(ctx, [session], () => keep(ctx, session, S));
  S.dirty = false;
}
/** `by` took it from the raider's body: inside their change() */
function taken(ctx, r, by) {
  for (const session of ctx.players.values()) {
    const S = states.get(session), g = S?.goods.find((q) => q.r === r);
    if (g) { const was = { ...g }; undoWith(() => { delete g.owner; delete g.by; Object.assign(g, was); }); }
    if (g && by === session) g.owner = true; else if (g && by) g.by = by.character.name;
    const had = S?.held.get(r);
    if (had) undoWith(() => S.held.set(r, had));
    if (S?.held.delete(r)) change(ctx, [session], () => keep(ctx, session, S));
  }
}

/** a friend took back something of yours: you hear who has it */
function tellSaved(ctx, session, S) {
  const { countName, itemById } = ctx.game['app/game/inventory.js'];
  for (const g of S.goods) if (g.by && !g.said) { g.said = true; say(session, `${g.by} got ${countName(g.n, itemById(g.id).name)} back from a raider. It was stolen from you.`, 'note'); }
}

/** take away the raiders that got home with their loot, or are left over when a raid ends */
function sweep(ctx, L) {
  const C = ctx.creatures.get(HOME);
  if (!C || !L) return;
  for (const r of L.list) if (r.removeMe && !r.gone) C.remove(r);
}
function endLive(ctx, S, how, cut) {
  const L = S.raid.live;
  if (!L) return;
  const rep = S.raid.finishLive(how);
  // S69: signed off mid-raid: what was taken by then waits for you, shown when you're next home (it used to be lost). L57: also
  // when nothing was taken, or whose connection broke for a moment finds the raiders gone and never hears why
  if (rep && how === 'left') { rep.unseen = true; if (cut) rep.cut = true; }
  const C = ctx.creatures.get(HOME);
  for (const r of L.list) if (!r.gone && C) C.remove(r);
  return rep;
}

/** L178: the owner is gone and the bodies go with the raid. What the killed raiders had taken and nobody picked up yet is back in the chest, as
 *  in single player and when the server stops: a line that broke for a second cost what you had just won back */
function clearBodies(ctx, session, S) {
  const lie = [...S.held].filter(([r]) => r.dead && !r.escaped && r.loot?.some((l) => l.taken));
  if (!lie.length) return;
  try { change(ctx, [session], () => {
    for (const [r, had] of lie) {
      const g = S.goods.find((q) => q.r === r);
      toChest(ctx, inventoryOf(ctx, session), had.id, had.n);
      S.held.delete(r); if (g) g.chest = true;
      undoWith(() => { S.held.set(r, had); if (g) delete g.chest; });
    }
    keep(ctx, session, S);
  }); } catch (e) { ctx.log.error('raids: what lay on the bodies', e); S.stuck = true; }   // it stays in `held`, and is back in the chest next time
}

/** you signed off, or play a class that has no home here: a warning is called off, and a raid ends. Your friends hear it */
function leave(ctx, session, S) {
  const { live, s } = S.raid;
  if (live || (s.pending && !s.pending.resolved)) callOff(ctx, session, S);
  if (live) { clearBodies(ctx, session, S); reportFriends(ctx, session, S, endLive(ctx, S, 'left', session.dropped), true); }
  else if (s.pending && !s.pending.resolved && session.dropped) s.off = Date.now();
  s.pending = null; S.dirty = true;
}

function start(ctx, session, type, { away = false } = {}) {
  const S = stateOf(ctx, session), R = S.raid;
  if (!ctx.game['app/game/raids.js'].RAID_CONFIG.on) return 'Raids are switched off';
  if (R.live || (R.s.pending && !R.s.pending.resolved)) return 'A raid is already on its way';
  if (away) R.warnAway(type); else R.warnHome(type);
  session.send({ t: 'raid', warn: { type, secs: Math.round((R.s.pending.at - Date.now()) / 1000), away } });
  R.s.lastRaidPlay = R.s.play;
  S.house = houseOf(ctx, session); S.told.clear(); S.heard.clear(); S.fallen.clear();
  warnFriends(ctx, session, S);
  return null;
}

/** once a second for each player: the raid clock, warnings, and what comes of them (raids.js update(), with CM's rule) */
function second(ctx, session, now) {
  const S = stateOf(ctx, session), R = S.raid, c = session.character;
  const { RAID_CONFIG: K } = ctx.game['app/game/raids.js'];
  if (!c) return;
  tellSaved(ctx, session, S);
  if (session.dead) return;
  R.s.play = (R.s.play || 0) + 1;
  if (R.s.play % 60 === 0) S.dirty = true;
  // CM (Q3): only on Settler's Isle, once it is this class's home
  if (R.over()) {
    if (R.live || R.s.pending) leave(ctx, session, S);
    if (!K.on && session.area === HOME && !session.motion?.first) R.showUnseen();   // what a raid did before they were switched off is still told
    return;
  }
  const home = session.area === HOME;
  const pend = R.s.pending;
  if (pend && !pend.resolved && now >= pend.at) {
    // M17: whoever closed the game counts as here until their dead connection is noticed. So it comes at the first sign of life
    // after the warning (pings are 2 s apart), and if there is none, leave() calls it off
    if ((session.lineAt ?? now) < pend.at) return;
    if (home && !R.live) R.startLive(pend.type, pend.id, true);
    else if (!home) {
      let rep;
      S.house = houseOf(ctx, session); S.told.clear();
      change(ctx, [session], () => { rep = R.resolveOffscreen(pend); keep(ctx, session, S); });
      reportFriends(ctx, session, S, rep, false);
    }
  } else if (pend && !pend.resolved) warnFriends(ctx, session, S);
  if (R.live) {
    const L = R.live;
    if (home) { greetLate(ctx, session, S); R.updateLive(1); }
    else { for (const s of there(ctx, session, S)) say(s, `${c.name} went away, so the raiders have gone too. The report says what they managed.`, 'note'); change(ctx, [session], () => { R.updateLive(1); keep(ctx, session, S); }); reportFriends(ctx, session, S, R.s.reports.at(-1), false); }   // you left: the rest is worked out without you, from your chest
    sweep(ctx, L);
    return;
  }
  if (home && !session.motion?.first) R.showUnseen();   // what happened while you were away, once you're home and your map has loaded
  if (home) S.awaySince = null; else if (S.awaySince == null) S.awaySince = R.s.play;
  if (R.s.pending && !R.s.pending.resolved) return;
  if (R.ctx.level() < K.minLevel) return;
  if (R.s.play - (R.s.lastRaidPlay ?? -1e9) <= K.minGapDays * K.activeDaySecs) return;
  const P = R.property(HOME);
  if (!R.developed(P)) return;
  const perSec = 1 / (K.meanActiveDays * K.activeDaySecs);
  const awayLong = !home && S.awaySince != null && R.s.play - S.awaySince > K.minAwaySecs;
  const p = home ? perSec * (1 - K.awayShare) * 1.6 : awayLong ? perSec * K.awayShare * 1.6 : 0;
  if (Math.random() < p) {
    const type = R.pick(P, R.ctx.level());
    if (type) start(ctx, session, type, { away: !home });
  }
}

export function tick(ctx) {
  if (!ctx.creatures) return;
  const now = Date.now();
  if (now - (ctx.raidsAt || 0) < 1000) return;
  ctx.raidsAt = now;
  for (const session of ctx.players.values()) {
    try {
      second(ctx, session, now);
      persist(ctx, session, stateOf(ctx, session));
    } catch (e) { ctx.log.error(`raids: ${session.character?.name}`, e); }
  }
}

const startPiece = (ctx) => {
  ctx.raids = {
    start: (session, type, opts) => start(ctx, session, type, opts),
    diedAgain: (session) => diedAgain(ctx, session),
    /** `by` hit the raider r with a blow from (x, z) */
    struck: (by, r, x, z) => { if (r.raidOwner === by.character?.id) states.get(by)?.raid.struck(x, z); },
    chest: (session) => stashOf(ctx, stateOf(ctx, session)),
    of: (session) => { const S = stateOf(ctx, session); return { ...S.raid.s, live: S.raid.live }; },
  };
  // what a raider stole is on its body (the game's r.loot)
  ctx.on('creature:loot', (creature, killer, loot) => { if (creature.raid && creature.carrying?.n) loot.push({ id: creature.carrying.id, n: creature.carrying.n, from: { id: creature.raidOwner, name: creature.raidOf }, taken: (by) => taken(ctx, creature, by), gone: () => !!creature.kept }); });
  // CM's rule: signing off ends a raid or calls off the warning
  ctx.on('player:leave', (session) => {
    const S = states.get(session);
    if (!S) return;
    // the server stops: as when it dies, what the raiders carry stays in `held`, and is back in the chest next time (L62)
    const held = [...S.held.keys()];
    if (!ctx.stopping) { leave(ctx, session, S); if (!S.stuck) S.held.clear(); }
    try { persist(ctx, session, S); } catch (e) { ctx.log.error('raids: saving on leave', e); for (const r of held) r.kept = true; }   // it stays theirs, so nobody finds it on the raider
    states.delete(session);
  });
};
export { startPiece as start };
