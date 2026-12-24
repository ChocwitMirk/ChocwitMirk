// Home raids on the server (S66): app/game/raids.js, the game's own Raids class, run for each player who has a base on the
// Home Island. Goblins steal from your stash, trolls take supplies and kick in weak walls, cyclops and frost giants smash,
// Emberfang fire-raiders set wood and thatch alight, and zombies come for you.
//
// CM's rule (2026-12-22): raids only happen while the base's owner is signed in on the server.
//   - At home (on the Home Island): the game's short warning, then the raid itself, wave after wave.
//   - Away (signed in, somewhere else for a while): the game's 15-minute warning. Come home in time and you fight it;
//     stay away and it is worked out without you, as in the game. Sign off before it comes and it is called off.
//   - Signing off during a raid ends it: the raiders leave, and nothing more is taken.
//
// "Your base" is the building pieces you own on the Home Island; the stash is the Home Island's stash chest, with your own
// chest's contents. Farm animals don't exist online (testing menu only), so wolf packs never come.
//
// The raid clock counts the seconds you are signed in (the game counts play time), kept with your inventory as
// data.raids. Raiders are creatures added for the raid (creatures.mjs add()); they don't respawn. What a raider stole is
// on its body when it is killed, and gone if it gets away.
//
// The game's own windows show it: `raid` carries the warning's countdown, what a raider just stole, and the report.
// A raid worked out without you is reported when you get home, as in the game.
//
//   ctx.raids.start(session, type, { away })   start one now (tests, admin): the warning first, as in the game
//   ctx.raids.of(session)                       that player's raid state ({ pending, reports, ... }) and the live raid

import { change, inventoryOf, toChest } from './inventory.mjs';
import { bestLevel } from './quests.mjs';

const HOME = 'island';
const states = new WeakMap();   // session -> { raid: the game's Raids, home: bool, awaySince, dirty }

/** the building pieces this character owns on the Home Island, as the game's raid code wants to see them */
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

function say(session, text, kind = 'warn') { session.send({ t: 'sys', kind, text }); }

/** the Home Island's stash chest, by the campfire (inventory.mjs depotsOf, the game's placeHomeLandmarks). Every raider asks
 *  for it many times a second, so the spot is worked out once a world */
const stashes = new WeakMap();
function stashOf(ctx) {
  const w = ctx.world.get(HOME).world;
  if (!stashes.has(w)) stashes.set(w, w.plan ? ctx.world.standSpot(HOME, w.plan.coop.x + 3.6, w.plan.coop.z + 7.8) : null);
  return stashes.get(w);
}

function stateOf(ctx, session) {
  let S = states.get(session);
  if (S) return S;
  const { Raids } = ctx.game['app/game/raids.js'], inv = inventoryOf(ctx, session), C = ctx.creatures.get(HOME);
  const raid = Object.create(Raids.prototype);
  raid.live = null; raid._t = 0;
  raid.s = { lastRaidPlay: -1e9, play: 0, pending: null, reports: [], done: [], ...structuredClone(inv.data.raids || {}) };
  const left = raid.s.held; delete raid.s.held;
  raid.s.pending = null;                       // a warning from an earlier visit doesn't carry over a sign-off (CM's rule)
  S = { raid, awaySince: null, dirty: true, held: new Map() };
  raid.save = () => { S.dirty = true; };
  raid.ctx = {
    get inv() { return inventoryOf(ctx, session); },
    build: buildFacade(ctx, session), farm: NO_FARM, fx: null, banner: null,
    sfx: () => { if (raid.live) session.send({ t: 'raid', start: true }); },   // the horn as they arrive; `warn` brings its own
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
        if (!C) throw new Error('no creatures on the Home Island');
        const r = C.add(kind, x, z, yaw, ctx.world.heightAt(HOME, x, z));
        if (!r) throw new Error('no such creature: ' + kind);
        r.raidOwner = session.character.id;
        return r;
      },
    },
    player: () => session.pos, area: () => session.area, level: () => inventoryOf(ctx, session).level, maxLevel: () => bestLevel(ctx, inventoryOf(ctx, session)),
    world: () => ctx.world.get(HOME).world,
    stash: () => stashOf(ctx),
    toast: (m) => say(session, m),
    report: (rep, live) => session.send({ t: 'raid', report: { ...rep, unseen: undefined }, live: !!live }),
  };
  // stealing takes from the chest: inside a change(), and the goods stay on the raider (not as loot until it dies)
  const steal = Raids.prototype.steal;
  raid.steal = (r) => {
    if (r.carrying) return;
    try {
      change(ctx, [session], () => {
        steal.call(raid, r);
        if (r.carrying?.id && raid.live) { S.held.set(r, { id: r.carrying.id, n: r.carrying.n }); keep(ctx, session, S); }   // worked out without you, it's gone at once
      });
    } catch (e) { S.held.delete(r); r.carrying = null; throw e; }
    delete r.loot;
    if (r.carrying) session.send({ t: 'raid', stole: { nid: r.nid, id: r.carrying.id, n: r.carrying.n } });
  };
  states.set(session, S);
  if (left?.length) {
    change(ctx, [session], () => { for (const { id, n } of left) toChest(ctx, inv, id, n); keep(ctx, session, S); });
    say(session, 'The server stopped during a raid. What the raiders were carrying off is back in your chest.', 'info');
  }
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
/** someone took it from the raider's body: inside their change() */
function taken(ctx, r) {
  for (const session of ctx.players.values()) {
    const S = states.get(session);
    if (S?.held.delete(r)) change(ctx, [session], () => keep(ctx, session, S));
  }
}

/** take away the raiders that got home with their loot, or are left over when a raid ends */
function sweep(ctx, L) {
  const C = ctx.creatures.get(HOME);
  if (!C || !L) return;
  for (const r of L.list) if (r.removeMe && !r.gone) C.remove(r);
}
function endLive(ctx, S, how) {
  const L = S.raid.live;
  if (!L) return;
  const rep = S.raid.finishLive(how);
  // S69: signed off mid-raid: what was taken by then waits for you, shown when you're next home (it used to be lost)
  if (rep && how === 'left' && (rep.stolen.length || rep.destroyed || rep.damaged)) rep.unseen = true;
  const C = ctx.creatures.get(HOME);
  for (const r of L.list) if (!r.gone && C) C.remove(r);
}

function start(ctx, session, type, { away = false } = {}) {
  const S = stateOf(ctx, session), R = S.raid;
  if (R.live || (R.s.pending && !R.s.pending.resolved)) return 'A raid is already on its way';
  if (away) R.warnAway(type); else R.warnHome(type);
  session.send({ t: 'raid', warn: { type, secs: Math.round((R.s.pending.at - Date.now()) / 1000), away } });
  R.s.lastRaidPlay = R.s.play;
  return null;
}

/** once a second for each player: the raid clock, warnings, and what comes of them (raids.js update(), with CM's rule) */
function second(ctx, session, now) {
  const S = stateOf(ctx, session), R = S.raid, c = session.character;
  const { RAID_CONFIG: K } = ctx.game['app/game/raids.js'];
  if (!c || session.dead) return;
  R.s.play = (R.s.play || 0) + 1;
  if (R.s.play % 60 === 0) S.dirty = true;
  // CM: no raids once you sailed for the Mainland, since you can't go back to defend the island
  if (R.over()) {
    if (R.live) endLive(ctx, S, 'left');
    if (R.s.pending) { R.s.pending = null; S.dirty = true; }
    return;
  }
  const home = session.area === HOME;
  const pend = R.s.pending;
  if (pend && !pend.resolved && now >= pend.at) {
    if (home && !R.live) R.startLive(pend.type, pend.id, true);
    else if (!home) change(ctx, [session], () => { R.resolveOffscreen(pend); keep(ctx, session, S); });
  }
  if (R.live) {
    const L = R.live;
    if (home) R.updateLive(1);
    else { change(ctx, [session], () => { R.updateLive(1); keep(ctx, session, S); }); }   // you left: the rest is worked out without you, from your chest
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
    of: (session) => { const S = stateOf(ctx, session); return { ...S.raid.s, live: S.raid.live }; },
  };
  // what a raider stole is on its body (the game's r.loot)
  ctx.on('creature:loot', (creature, killer, loot) => { if (creature.raid && creature.carrying && creature.carrying.id) loot.push({ id: creature.carrying.id, n: creature.carrying.n, taken: () => taken(ctx, creature) }); });
  // CM's rule: signing off ends a raid or calls off the warning
  ctx.on('player:leave', (session) => {
    const S = states.get(session);
    if (!S) return;
    if (S.raid.live) endLive(ctx, S, 'left');
    if (S.raid.s.pending && !S.raid.s.pending.resolved) S.raid.s.pending = null;
    S.dirty = true; S.held.clear();
    try { persist(ctx, session, S); } catch (e) { ctx.log.error('raids: saving on leave', e); }
    states.delete(session);
  });
};
export { startPiece as start };
