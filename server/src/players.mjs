// Players in the world (S13): logging in with a character, moving, seeing each other, leaving.
//
// The game sends where it is up to 15 times a second. checkMove() decides whether a person could have got there since the last
// message; if not, the player is told where they really are (`fix`) and nobody else ever sees the wrong position.
//
// For other pieces:
//   nearby(ctx, session, metres)   the other players within that distance, in the same area
//   place(ctx, session, pos)       put a player somewhere (teleport, respawn), also in another area; tells their game
//   session.motion.first           true from arriving somewhere until their game is there too (its map may still be loading)
//   ctx.players                    Map character id -> session, with session.pos { x, y, z, yaw }, session.area, session.anim

import { mayLeave } from './world/ways.mjs';
import { lull, trail } from './late.mjs';

export const SEE = 90, UNSEE = 100;      // metres: a player appears inside the first and disappears outside the second
const SEND_HZ = 15;
const JOINS = 10;                         // a player hears of so many others at a time: 50 arriving at once are all there in a third of a second (L15)
export const DEATH_MS = 4500;            // how long the page says "You died" online before you get up (net.ctx.died in the game's main script)
export const CLEARS_MS = 1600;           // how long its black screen takes to clear then (deathScreen)
export const SAFE_MS = 3000;             // and how long after that nothing can hurt you yet (SAFE_SECS)
const NUDGE = 1.5;                       // the first move after `welcome` may differ this much
const JUMP = 1.7, HANG = 1.2;            // the highest a jump takes your feet, with every perk, and the seconds you may stay up
const FLOAT = 3.6, FLOAT_HANG = 5;       // the same under the sea
const FAST = 17;                         // m/s while going down: sliding (16) and diving with a glider (15)
const FLING = 21;                        // m/s jumping out of a mine cart
const SLACK = 1.08;                      // clocks and rounding
const QUIET_MS = 400;                    // after a `fix`, moves already on their way are dropped without another one
const STUCK_MS = 4000;                   // refused for this long without a break: move them to a clear spot

// ---------- how fast may this character go

/** the fastest this character could move on foot (m/s), from the game's own numbers: sprint, perks and the speed spells they know */
export function topSpeed(game, character) {
  const { MOVE } = game['app/sim/config.js'], { SPELLS, CLASS_WHEEL } = game['app/data/spells.js'];
  const inv = (character.data && character.data.inv) || {};
  const perks = game['app/data/constellation.js'].constellationBonuses(Array.isArray(inv.constellation) ? inv.constellation : []);
  let haste = 1;
  for (const id of CLASS_WHEEL[character.vocation] || []) {
    const s = SPELLS[id];
    if (s && s.buff && s.buff.kind === 'speed' && (s.lvl || 1) <= character.level) haste = Math.max(haste, s.buff.mul);
  }
  const hunter = (perks.huntEye || 0) >= 3 ? 1.15 : 1;     // HUNT_EYE.speed in the game's main script
  return MOVE.sprintSpeed * (1 + (perks.sprint || 0)) * (1 + (perks.stride || 0)) * haste * hunter;
}

const GUARDED = 0.5;                     // BLOCK.speed in the game's main script
const RUN = 4.6 / 7;                     // MOVE.runSpeed to MOVE.sprintSpeed: paralysis is a share of running, topSpeed is sprinting

/** the Paralyze rune (spells.mjs) slows you to this share of topSpeed, once your game has had a second to hear of it */
function crawl(ctx, session) {
  const p = session.buffs?.paralyze, now = p && ctx.tick.now / 1000;
  if (p && now < p.until && now > p.from + 1 + (session.rtt || 0) + lull(session)) return p.mul * RUN;
  return session.guard && ctx.tick.now / 1000 > session.guard.at + 1 + lull(session) ? GUARDED : 1;   // and so does a guard you hold up
}

// ---------- could they have got there

/** nothing can hurt them: they have just died, and their screen hasn't cleared yet or did a moment ago (combat.mjs die) */
const rose = (session) => Date.now() < (session.safeUntil || 0);
/** nothing can hurt them: only just up again, or nobody from outside gets through to the server (outage.mjs) */
export const safe = (session) => rose(session) || !!session.adrift;

const startMoving = (session, now) => { session.motion = { at: now, since: now, budget: 5, groundY: session.pos.y, air: 0, first: true, fixAt: -Infinity, badSince: null, refused: 0 }; };

const ARRIVE_MS = 120000;                // a page that hasn't moved so long after arriving isn't loading its map any more (L65)
/** What only somebody who is there can ask for: whoever does one of these has arrived (L65) */
const THERE = new Set(['shoot', 'chop', 'cast', 'rune', 'makerune', 'hq', 'chest', 'bridge', 'airdrop', 'pluck', 'decor', 'craft', 'train', 'fish', 'pickup', 'build', 'piece', 'gather', 'douse', 'farm', 'loot', 'npc']);
/** main.mjs puts this round every message's function */
export const present = (t, fn) => (!THERE.has(t) ? fn : (session, msg, ctx) => { if (session.motion) session.motion.first = false; return fn(session, msg, ctx); });

/** climbing out of the water onto a steep bank (CLIMB_OUT in app/sim/controller.js): is there land that high close by? */
function bankAbove(w, x, y, z) {
  for (let r = 0.5; r <= 6.5; r += 0.5) for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    if (w.terrainHeight(x + Math.cos(a) * r, z + Math.sin(a) * r) >= y - 0.4) return true;
  }
  return false;
}

const waitWords = (s) => (s > 90 ? `${Math.ceil(s / 60)} minutes` : `${Math.max(1, Math.ceil(s))} seconds`);
const inTown = (ctx, area, p) => !!ctx.game['app/game/zones.js'].protectedAt(area, p) || !!ctx.buildings?.indoors?.(area, p);
/** v0.7.518 (CM): somebody else's house: only its owner and their party get in, whatever door or hole is open. Out of it anybody may go */
const strangers = (ctx, session, from, to) => !!ctx.buildings?.shut?.(session.area, to, session.character.id) && !ctx.buildings.shut(session.area, from, session.character.id);
/** where a character wakes up after dying at `at` (CM, December 27): in their own house, wherever it is; else in the temple of the town nearest to there.
 *  The Home Island has neither rule for whoever sailed away from it, and no temple: a bed there, or where everybody starts. { area, x, y, z, yaw } */
export function wakeSpot(ctx, c, sailed, area, at, away = false) {
  const id = c.id, up = area === 'underwater' && c.data?.dived;
  if (up && ctx.world.has(up.area)) { area = up.area; at = up; }   // back up where they dived
  const W = ctx.world, B = ctx.buildings; let best = null;
  if (!away && B?.homeSpot) for (const a of W.areas.keys()) { if ((a === 'rookgaard' && area !== a) || (a === 'island' && sailed)) continue;   // L251: no ship sails to the old Mainland or away from it
    const h = B.homeSpot(a, id); if (h && (!best || h.home > best.home || (h.home === best.home && a === area))) best = { area: a, ...h }; }
  if (best) return { area: best.area, x: best.x, y: best.y, z: best.z, yaw: best.yaw };
  const bed = area === 'island' && !away && B?.bed?.(area, id); if (bed) return { area, x: bed.x, y: bed.y, z: bed.z };
  const T = ctx.game['app/game/zones.js'].nearestTemple(area, at.x, at.z);
  return T ? { area, ...W.standSpot(area, T.x, T.z, { y: T.y, maxR: 5, allowRoof: true }), yaw: T.yaw } : { area, ...W.spawnPoint(area) };
}
/** null when the move is fine (and the player is there now), or why not: 'area', 'zone', 'speed', 'wall', 'floor', 'ceiling', 'water', 'flying', 'boat' (Captain Seahorse won't sail you yet) */
export function checkMove(ctx, session, to, now) {
  const m = session.motion, before = m.at, why = judge(ctx, session, to, now);
  if (!why) { waded(ctx, session, now); stayed(session, now); return null; }
  if (to.area !== session.area || why === 'zone' || !climbing(ctx, session, to, now)) return why;
  if (ctx.wallAt?.(session.area, to.x, to.y, to.z)) return why;
  Object.assign(m, { at: now, groundY: to.y, air: 0, first: false, badSince: null, budget: Math.max(3, m.budget + Math.min(1.5, (now - before) / 1000)) });
  session.pos = { x: to.x, y: to.y, z: to.z, yaw: to.yaw };
  return null;
}

// Climbing out of the water (climbOut in app/sim/controller.js, L117): whoever pushes into a bank too steep to walk up is lifted onto
// it, and after 2.5 seconds without one, onto the nearest dry land, up to 40 m away and past whatever stands in between. The page
// decides where to with the functions below, so the server asks the same ones.
const SHORE = 1.25, TRAPPED = 1.5, CLIMB_MS = 6000, HOP = 3000, DRY = 600;   // metres over the water that still count as in it; seconds in it before the far way (the page: 2.5); longer than any climb, and than a jump in the water, which doesn't start the waiting again, nor does a roll over a dry spot (L142)
const climbers = new WeakMap();                       // world -> a body of the game's own to ask

/** remember where they last were in the water, and where they last pushed into its bank for a moment: a climb starts from there */
function waded(ctx, session, now) {
  const m = session.motion, P = session.pos, w = ctx.world.get(session.area).world, W = m.wet;
  if (!w.terrain?.heights) return;
  const wl = w.waterAt(P.x, P.z, P.y);
  if ((wl === undefined || P.y > wl + 0.2) && P.y - m.groundY < 0.05) { m.dryFrom ??= now; if (now - m.dryFrom >= DRY) m.dryAt = now; } else m.dryFrom = null;   // on their feet out of the water
  if (wl === undefined || P.y > wl + SHORE) return;
  const still = W && Math.hypot(P.x - W.x, P.z - W.z) < 0.06;
  const up = still && P.y > W.y + 0.05, last = m.wetSpot, same = last && P.x === last.x && P.z === last.z;
  m.wetSpot = { x: P.x, y: P.y, z: P.z };
  if (up && !(same && P.y === last.y)) {   // going up on the spot: that's the climb, and it began where they were just before (L142)
    if (same && P.y > last.y) { if (!W.up) Object.assign(W, last, { up: true, ways: null }); return; }
    if (W.up || Math.hypot(P.x - W.x, P.z - W.z) < 0.35 * (P.y - W.y)) return;
  }
  // (creeping up the bottom, or only up to the surface, is no climb, but one can start from there)
  if (up) { Object.assign(W, { x: P.x, y: P.y, z: P.z, at: now, ways: null, up: false }); return; }
  if (still && now - W.at < 500) { Object.assign(W, { x: P.x, y: P.y, z: P.z, at: now, ways: null }); return; }
  if (W && (W.up || W.at - W.first >= 100)) m.bank = W;
  m.wet = { x: P.x, y: P.y, z: P.z, at: now, first: now, since: W && now - W.at < HOP && !(m.dryAt > W.at) ? W.since : now, ways: null };
}
// L208: out of a pit or a gap between rocks that nobody gets out of, the page lifts you to open ground close by (PIT in app/sim/controller.js),
// after 4 seconds on the same few metres. Whether it is such a pit, and where the way out ends, the server asks the page's own functions
const PIT_NEAR = 3.5, PIT_STAY = 3000, PIT_ASK = 5000;   // metres; how long they must have been there; how often it looks, as that takes up to a tenth of a second
function stayed(session, now) {
  const m = session.motion, P = session.pos, q = m.pit;
  if (!q || Math.hypot(P.x - q.x0, P.z - q.z0) > PIT_NEAR || Math.abs(P.y - q.y0) > PIT_NEAR + 0.5) { if (q && q.at - q.since >= PIT_STAY) m.pitWas = q; m.pit = { x0: P.x, y0: P.y, z0: P.z, since: now, x: P.x, y: P.y, z: P.z, at: now, ways: null, pit: true }; return; }
  if (q.went && now - q.at < CLIMB_MS) return;   // on the way out, which can pass close over the ground
  if (P.y - m.groundY > 0.05 || (P.x === q.x && P.z === q.z && Math.abs(P.y - q.y) > 0.015)) return;   // in the air, or already on the way up or down
  if (P.x !== q.x || P.z !== q.z) { q.x = P.x; q.y = P.y; q.z = P.z; q.ways = null; }
  q.at = now; q.went = false;
}
/** is this a place on the way from the water, or out of a pit, up to where the page would put them? */
const climbing = (ctx, session, to, now) => [session.motion.wet, session.motion.bank, session.motion.pit, session.motion.pitWas].some((f) => f && (!f.pit || f.at - f.since >= PIT_STAY) && climbFrom(f, ctx, session, to, now));
function climbFrom(f, ctx, session, to, now) {
  if (now - f.at > CLIMB_MS + lull(session, now) * 1000) return false;
  const w = ctx.world.get(session.area).world, dx = to.x - f.x, dz = to.z - f.z, far = Math.hypot(dx, dz);
  if (!climbers.has(w)) climbers.set(w, new ctx.game['app/sim/controller.js'].Controller(w, ctx.game['app/sim/config.js'].MOVE));
  const early = 500 + lull(session, now) * 1000;   // moves don't come evenly
  const body = climbers.get(w), back = Math.hypot(session.pos.x - f.x, session.pos.z - f.z), on = (t) => {
    const L = Math.hypot(t.x - f.x, t.z - f.z) || 1, along = (dx * (t.x - f.x) + dz * (t.z - f.z)) / L, aside = Math.sqrt(Math.max(0, far * far - along * along));
    if (along / L > (now - f.at + early) / 1000 / (0.35 + Math.max(0, t.y - f.y) * 0.17 + L * 0.04)) return false;   // no faster than the page lifts them
    return along > -0.05 && along < L + 0.1 && aside < 0.15 && far > back - 0.1 && to.y > Math.min(f.y, t.y) - 0.1 && to.y < Math.max(f.y, t.y) + 0.1;
  };
  body.pos = { x: f.x, y: f.y, z: f.z };
  if (f.pit) {
    if (!f.ways) { if (now - (session.motion.pitAsk ?? -Infinity) < PIT_ASK) return false; session.motion.pitAsk = now; const t = body.inPit(body.pos) && body.pitExit(body.pos); f.ways = t ? [t] : []; }
    return f.ways.some(on) && (f.went = true);
  }
  if (!f.ways) {   // looked for once for each spot in the water
    f.ways = [];
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2, t = body.climbOutTarget(Math.sin(a), Math.cos(a)); if (t) f.ways.push(t); }
    // (the climb may be a few centimetres up already when the first word of it comes, and height counts in what is nearest)
    if (f.at - f.since >= TRAPPED * 1000) for (const down of [0, 0.01, 0.02, 0.03]) {
      body.pos.y = f.y - down;
      const t = body.nearestDryLand(); if (t && !f.ways.some((q) => q.x === t.x && q.z === t.z)) f.ways.push(t);
    }
    body.pos.y = f.y;
  }
  if (f.ways.some(on)) return true;
  if (far < 0.05) return false;
  for (const [x, z] of [[0, 0], [0.02, 0], [-0.02, 0], [0, 0.02], [0, -0.02]]) {   // exactly the way they go. Places come rounded: against a wall that can be just too near
    body.pos.x = f.x + x; body.pos.z = f.z + z;
    for (const turn of [0, 0.02, -0.02, 0.05, -0.05]) {   // (and a hair to either side: a place that only just fits is found from one centimetre and not from the next, L142)
      const a = Math.atan2(dx, dz) + turn, t = body.climbOutTarget(Math.sin(a), Math.cos(a));
      if (t && on(t)) { f.ways.push(t); return true; }
    }
  }
  return false;
}

// Springy mushrooms (updateBouncers in the game's main script): whoever lands on a cap is thrown up, higher than anybody jumps
const PAD_CELL = 4, PAD_NEAR = 0.6, RISE = 22;        // metres; metres past the cap, as moves come a few times a second; config.js gravityUp
const pads = new WeakMap();                           // world -> Map(cell -> its mushrooms)
function padAt(w, from, to) {
  if (!w.bouncers?.length) return null;
  let M = pads.get(w);
  if (!M) {
    pads.set(w, M = new Map());
    for (const b of w.bouncers) { const k = Math.floor(b.x / PAD_CELL) + ',' + Math.floor(b.z / PAD_CELL); if (!M.has(k)) M.set(k, []); M.get(k).push(b); }
  }
  const cx = Math.floor(to.x / PAD_CELL), cz = Math.floor(to.z / PAD_CELL), dx = to.x - from.x, dz = to.z - from.z, L = dx * dx + dz * dz;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of M.get((cx + i) + ',' + (cz + j)) || []) {
    const u = L ? Math.max(0, Math.min(1, ((b.x - from.x) * dx + (b.z - from.z) * dz) / L)) : 0;   // where on the way they were nearest to it
    if (Math.hypot(from.x + dx * u - b.x, from.z + dz * u - b.z) < b.r + PAD_NEAR && Math.min(from.y, to.y) < b.top + 1 && Math.max(from.y, to.y) > b.top - 0.45) return b;
  }
  return null;
}

/** L142: hopping over a crate or along a fence, somebody touches it for a sixtieth of a second and jumps again, and no message comes from
 *  just then: the top of what they came past at the height of their feet, or -Infinity */
function brushed(w, from, to) {
  const lo = Math.min(from.y, to.y) - 0.1, hi = Math.max(from.y, to.y) + 0.1; let top = -Infinity;
  for (const b of w.near(to.x, to.z)) {
    const y = b.max[1]; if (y < lo || y > hi || y <= top) continue;
    for (let i = 0; i <= 4; i++) {
      const x = from.x + (to.x - from.x) * i / 4, z = from.z + (to.z - from.z) * i / 4;
      if (Math.hypot(x - Math.max(b.min[0], Math.min(x, b.max[0])), z - Math.max(b.min[2], Math.min(z, b.max[2]))) < 0.23) { top = y; break; }
    }
  }
  return top;
}

/** L146: out of the world, the page puts you back at the map's spawn (Controller.step's last lines). Refused, they fell again and again */
function fellOut(ctx, area, from, to) {
  const w = ctx.world.get(area).world, end = ctx.game['app/sim/controller.js'].outOfWorldY(w, ctx.game['app/sim/config.js'].MOVE.respawnY), sp = w.spawnPoint || { x: 0, y: 0, z: 2 };
  return from.y < end + 6 && Math.hypot(to.x - sp.x, to.z - sp.z) < 3 && Math.abs(to.y - (sp.y || 0)) < 3 && !(w.surfaceAt(from.x, from.z, from.y + 0.5).h > end);
}

function judge(ctx, session, to, now) {
  const m = session.motion, from = session.pos, area = session.area;
  if (to.area !== area) return 'area';
  if (strangers(ctx, session, from, to)) return 'zone';
  if ((ctx.pvp?.barred ? ctx.pvp.barred(session) : session.eyes || session.pzLock) && inTown(ctx, area, to) && !inTown(ctx, area, from) && !fellOut(ctx, area, from, to)) return 'zone';   // marked eyes (S35), or they have just attacked a player. L239: Settler's Isle begins in a safe place, whoever fell out of the world was turned away there and fell for ever
  if (session.topLevel !== session.character.level) { session.topLevel = session.character.level; session.topSpeed = topSpeed(ctx.game, session.character); }
  const save = Math.max(1.5, lull(session, now) + 0.5);     // seconds of walking that may arrive at once: more after a break in the connection (late.mjs)
  const dt = Math.max(0, Math.min(save, (now - m.at) / 1000));
  const len = Math.hypot(to.x - from.x, to.z - from.z);
  const accept = () => { session.pos = { x: to.x, y: to.y, z: to.z, yaw: to.yaw }; m.at = now; m.first = false; m.badSince = null; return null; };
  const land = (y = to.y) => { m.groundY = y; m.air = 0; m.pad = 0; };

  if (m.first && len <= NUDGE && Math.abs(to.y - from.y) <= NUDGE && !ctx.world.blocked(area, to.x, to.y, to.z, { r: 0.15, soft: false })) { land(); m.budget = Math.max(m.budget, lull(session, now) * session.topSpeed * SLACK); return accept(); }

  // speed: distance is earned with time, and a little can be saved up, so a hiccup in the connection doesn't count against you
  const mine0 = session.topSpeed * (session.swift && now < session.swift.until ? session.swift.mul : 1);   // faster on a mount (S37)
  const mine = mine0 * crawl(ctx, session) * (ctx.slowAt ? ctx.slowAt(area, from) : 1);   // slower wading through swamp water or tar (hazards.mjs)
  const top = SLACK * (len > 0.05 && from.y - to.y > len * 0.05 ? Math.max(FAST, mine) : mine);
  const budget = Math.min(Math.max(top, SLACK * mine0) * save, m.budget + dt * top);
  const far = len > Math.min(budget, top * 1.5);
  let why = far ? 'speed' : ctx.world.step(area, from, to);
  const lev = session.levitate, hover = lev && now < lev.until && Math.hypot(to.x - lev.x, to.z - lev.z) <= 3.5 && Math.abs(to.y - lev.y) <= 4.2;
  if (hover && why === 'water') why = null;
  // walls from runes (fields.mjs): you can't walk into one, though you can walk out of one that rose round you
  if (!why && ctx.wallAt && ctx.wallAt(area, to.x, to.y, to.z) && !ctx.wallAt(area, from.x, from.y, from.z)) why = 'wall';
  // a raised drawbridge (bridges.mjs): its deck is a gap until someone pays the toll; you can still walk off one
  if (!why && ctx.bridgeGap && ctx.bridgeGap(area, to) && !ctx.bridgeGap(area, from)) why = 'bridge';
  // levitating (spells.mjs): up or down one ledge or a hover, near where the spell was cast. Only the height check is skipped,
  // and the one for deep water, as the ledge can be on the other side of some (L146):
  // walls, floors, rune walls and a raised bridge stop you as always
  if (!why && hover && !ctx.world.blocked(area, to.x, to.y + 0.05, to.z, { r: 0.15, soft: false })) { land(); m.budget = budget - len; return accept(); }
  const riding = () => {
    const ride = ctx.world.ride(area, from, to), dist = Math.hypot(len, to.y - from.y);
    if (!ride || dist > Math.min(ride.speed * 1.5, m.budget + dt * ride.speed)) return false;
    land(); m.budget = Math.max(3, budget); m.rideAt = now; if (ride.name === 'turtle') aboard(ctx, session, to); return true;
  };
  if (why || m.rideAt !== undefined) {
    // riding a turtle or a mine cart, or just off one with its speed
    if (riding()) return accept();
    if (now - m.rideAt > 2000) m.rideAt = m.ferry = undefined;
    if (why === 'speed' && m.rideAt !== undefined && len <= m.budget + dt * FLING && !ctx.world.step(area, from, to)) { land(); m.budget = Math.max(3, budget); return accept(); }
  }
  if (why && fellOut(ctx, area, from, to)) { land(); m.budget = Math.max(3, budget); return accept(); }
  if (why) {
    const way = (len > 1 || Math.abs(to.y - from.y) > 1) && (ctx.world.ladder(area, from, to) || ctx.world.way(area, from, to));
    // Captain Seahorse's boat: quests.mjs may refuse it (the voyage supplies) and takes the meat when it sails
    if (way && way.boat && ctx.boatTrip && !ctx.boatTrip(session, way.boat)) return 'boat';
    if (way) {
      land(); m.budget = Math.max(3, budget); accept();
      if (way.boat) { const q = roomFor(ctx, session, area, session.pos); if (q !== session.pos) place(ctx, session, q); }   // friends who sail together (L216)
      return null;
    }
    return why;
  }

  // height: on something, or in the air no higher than a jump from where you last stood, and coming down again
  const { world: w, floaty } = ctx.world.get(area), hang = floaty ? FLOAT_HANG : HANG;
  const high = Math.max(from.y, to.y) + 0.42;
  const water = w.inSwimZone(to.x, to.z) ? w.waterAt(to.x, to.z, to.y) : undefined;
  let floor = Math.max(w.groundUnder(to.x, to.z, 0.38, high).h, water ?? -Infinity);
  if (to.y - floor > 0.6) floor = Math.max(floor, brushed(w, from, to));
  const pad = floaty ? null : padAt(w, from, to);
  if (pad) { land(Math.max(floor, pad.top)); m.pad = pad.power ** 2 / (2 * RISE) + 0.2; }   // from here as high as it throws you
  else if (to.y - floor <= 0.6) land(floor);
  const jump = Math.max(floaty ? FLOAT : JUMP, m.pad || 0);
  if (!pad && to.y - floor > 0.6) {
    const air = m.air + Math.min(dt, 0.2);
    if (to.y > floor + jump && to.y > m.groundY + jump - 1.2 * Math.max(0, air - hang)) {
      const wl = w.waterAt(to.x, to.z, m.groundY);
      // on a cave's rough rock the page stands on edges that a look round at one width misses (L146)
      const rock = w.caves && w.caves.inBox(to.x, to.z) ? Math.max(...[0.1, 0.25, 0.5].map((r) => { const g = w.groundUnder(to.x, to.z, r, high); return g.src?.kind === 'cave' ? g.h : -Infinity; })) : -Infinity;
      if (to.y - rock <= 0.6) { land(rock); m.budget = budget - len; return accept(); }
      if (!(wl !== undefined && m.groundY < wl + 1.3 && bankAbove(w, to.x, to.y, to.z))) return riding() ? accept() : 'flying';   // (up onto a turtle's back from a jump, L146)
    }
    m.air = air;
  }
  m.budget = budget - len;
  return accept();
}

// ---------- who sees whom

export function nearby(ctx, session, metres) {
  const out = [], P = session.pos;
  for (const s of ctx.players.values()) {
    if (s !== session && s.area === session.area && Math.hypot(s.pos.x - P.x, s.pos.z - P.z) <= metres) out.push(s);
  }
  return out;
}

/** send `join` for players who came near and `leave` for those who went away */
function look(ctx, session) {
  const near = new Set(nearby(ctx, session, SEE)), P = session.pos;
  for (const s of session.sees) {
    if (near.has(s)) continue;
    const here = ctx.players.get(s.character.id) === s && s.area === session.area;
    if (here && Math.hypot(s.pos.x - P.x, s.pos.z - P.z) <= UNSEE) continue;
    session.sees.delete(s);
    session.send({ t: 'leave', id: s.character.id });
  }
  let n = 0;
  for (const s of near) if (!session.sees.has(s) && ++n <= JOINS) { session.sees.add(s); session.send({ t: 'join', ...ctx.characters.playerLook(s) }); }
}

const row = (s) => [s.character.id, s.pos.x, s.pos.y, s.pos.z, s.pos.yaw, s.anim, ...(s.movedAt === undefined ? [] : [s.movedAt])];

const send = (ctx, session, seq) => { const { x, y, z } = session.pos; session.send({ t: 'fix', seq, x, y, z }); };

const cm = (v) => Math.round(v * 100) / 100;

/** put a player somewhere: teleports, respawning, being moved out of the way. pos.area may be another area. */
export function place(ctx, session, pos) {
  const now = Date.now(), was = session.area, away = pos.area !== undefined && pos.area !== was;
  if (away) { ctx.world.get(pos.area); session.area = pos.area; }
  session.pos = { x: cm(pos.x), y: cm(pos.y), z: cm(pos.z), yaw: cm(pos.yaw ?? session.pos.yaw) };
  startMoving(session, now);
  session.motion.fixAt = now;
  if (!away) return send(ctx, session, session.seq);
  if (session.area !== 'underwater' && session.character.data?.dived) delete session.character.data.dived;
  // the others in the old area hear `leave` on the next tick, as when someone walks away
  session.sees = new Set(nearby(ctx, session, SEE));
  session.send({ t: 'area', area: session.area, pos: session.pos, players: [...session.sees].map((s) => ctx.characters.playerLook(s)) });
  ctx.emit('player:area', session, was);
}

// ---------- from one area to another

const DIVING_HELMET = 5461;

/** L151: friends who sail together were all set ashore on the same spot, one inside the other. Whoever comes to a taken spot stands beside it:
 *  level with it, clear, and nothing between. Is there no such place, they share it as before */
export function roomFor(ctx, session, area, p) {
  const W = ctx.world, taken = (x, z) => [...ctx.players.values()].some((s) => s !== session && s.area === area && Math.hypot(s.pos.x - x, s.pos.z - z) < 0.8 && Math.abs(s.pos.y - p.y) < 2);
  if (!taken(p.x, p.z)) return p;
  for (const r of [1, 1.8, 2.6]) for (let k = 0; k < 8; k++) {
    const a = (p.yaw || 0) + Math.PI / 2 + k * Math.PI / 4, x = cm(p.x + Math.sin(a) * r), z = cm(p.z + Math.cos(a) * r), h = W.heightAt(area, x, z, p.y);
    if (h === null || Math.abs(h - p.y) > 0.4 || taken(x, z)) continue;
    const q = { ...p, x, y: h, z };
    if (inTown(ctx, area, q) !== inTown(ctx, area, p)) continue;      // not out of a temple's protection
    if (!W.blocked(area, x, h, z, { r: 0.4 }) && !W.step(area, p, q)) return q;
  }
  return p;
}

function wearsHelmet(c) {
  const inv = (c.data && c.data.inv) || {}, L = inv.legends && inv.legends[c.vocation];
  return !!(L && L.equip && L.equip.head === DIVING_HELMET);
}

/** back up to where they dived. The server knows where that was, also after it stopped or the page was loaded again; their game then only guesses (L62) */
function surface(ctx, session) {
  const c = session.character, known = c.data.dived, home = c.data.inv?.leftTutorial && ctx.world.has('lootalulu') ? 'lootalulu' : 'island';
  place(ctx, session, known && ctx.world.has(known.area) ? known : { area: home, ...ctx.world.spawnPoint(home) });
}

const AIR_MS = 15000;      // the page takes whoever has no helmet on back up within seconds, and the server after that (L163)
function breathe(ctx, session, now) {
  if (session.area !== 'underwater' || session.dead || wearsHelmet(session.character)) { session.airless = 0; return; }
  session.airless ||= now;
  if (now - session.airless > AIR_MS) { session.airless = 0; surface(ctx, session); }
}

function travel(session, msg, ctx) {
  const now = Date.now(), { to } = msg, c = session.character, stay = (message) => session.send({ t: 'stay', to, message });
  if (now - (session.travelAt || 0) < 1000) return stay('Wait a second and try again.');
  session.travelAt = now;
  if (session.dead) return stay("You can't travel while you are dead.");
  if (!ctx.world.has(to)) return stay("This server doesn't have that area yet.");
  if (to === session.area) return stay('You are already there.');
  if (session.area === 'underwater') return surface(ctx, session);      // at any moment: the helmet may have come off
  if (session.eyes && to === 'underwater') return stay("You can't dive while your eyes glow. Come back when they stop.");      // (no captain here to talk about his ship, L163)
  if (session.eyes) return stay('First get rid of those blood stains! You are not going to ruin my vehicle! Come back when your eyes stop glowing.');
  const trip = ctx.world.trip(session.area, to, session.pos);
  if (!trip) return stay("You can't get there from here. Go to the ship that sails there.");
  if (trip.level && !mayLeave(ctx.game, c)) return stay(`Reach level ${trip.level} first, as a Human, Knight, Ranger, Sorcerer or Druid.`);
  if (trip.helmet) {
    if (!wearsHelmet(c)) return stay('You need to wear a helmet of the deep to dive here.');
    c.data.dived = { area: session.area, ...session.pos };
  }
  place(ctx, session, { area: to, ...roomFor(ctx, session, to, trip.arrive) });
  ctx.emit('player:sailed', session);
}

// ---------- coming in and leaving

/** M46: on a turtle's back: where it is taking them. Whoever loses the line on the way is at that pier when they come back, as on the ship, and not at the
 *  nearer one while their friends swim on. Between two piers others may lie, so only the two of this ride count once it has begun */
function aboard(ctx, { area, motion: m }, p) {
  const pier = ctx.world.pierAt(area, p), w = ctx.world.get(area).world;
  if (pier && (!m.ferry || [m.ferry.from, m.ferry.to].includes(pier.at))) { m.ferry = { area, from: pier.at, to: pier.to, off: true }; return; }
  if (m.ferry) m.ferry.off = !(p.y > (w.waterAt(p.x, p.z, p.y) ?? Infinity) + 0.3);   // dived off: they swim
}
/** the pier a turtle is taking this player to right now, or null (characters.mjs saves it with the place) */
export const ferryOf = ({ area, pos, motion: m }) => (m?.ferry && !m.ferry.off && m.ferry.area === area && m.rideAt !== undefined ? { area, x: m.ferry.to.x, z: m.ferry.to.z, at: [pos.x, pos.z] } : null);

/** where a character starts: where they logged out if someone can stand there, or the area's spawn */
export function arrival(ctx, c) {
  const W = ctx.world;
  if (!W.has(c.area) || ![c.x, c.y, c.z].every(Number.isFinite)) {
    const area = c.data?.inv?.leftTutorial && W.has('lootalulu') ? 'lootalulu' : W.startArea;   // no ship goes back from the Home Island for whoever sailed (L166)
    return { area, ...W.spawnPoint(area) };
  }
  const h = W.heightAt(c.area, c.x, c.z, c.y), w = W.get(c.area).world, yaw = Number.isFinite(c.yaw) ? c.yaw : 0;
  if (w.inSwimZone(c.x, c.z) && h !== null) return { area: c.area, x: c.x, y: Math.max(h, c.y), z: c.z, yaw };
  const deep = w.isDeepWater(c.x, c.z, c.y) && !(w.isUnder && w.isUnder(c.x, c.z, c.y + 0.5));
  // L214: they stood on air beside a rock, or over the sea, when the walls of rocks were wider than the rocks. The nearest clear ground, not the island's start
  const air = h !== null && c.y - h > 0.2 && c.y - h < 30 && (deep ? c.y > (w.waterAt(c.x, c.z, c.y) ?? Infinity) + 0.2 : W.blocked(c.area, c.x, h, c.z, { soft: false, r: 0.15 })?.rock);
  const ferry = c.data?.ferry; if (ferry && ferry.area === c.area && ferry.at?.[0] === c.x && ferry.at[1] === c.z) { const q = W.offRide(c.area, c, ferry); if (q) return { area: c.area, ...q, ferried: true }; }
  if (air && !W.offRide(c.area, c)) {
    const inCave = !!(w.caves?.inBox(c.x, c.z, 0.5) && w.caves.under(c.x, c.y + 0.6, c.z)), s = W.standSpot(c.area, c.x, c.z, { y: h + 0.2, keepY: inCave, inCave, maxR: 12 });
    if (Math.hypot(s.x - c.x, s.z - c.z) <= 12.1 && s.y - c.y < 3 && s.y - h > -5 && !W.blocked(c.area, s.x, s.y, s.z, { soft: false, r: 0.15 }) && !w.isDeepWater(s.x, s.z, s.y)) return { area: c.area, ...s, yaw };
  }
  if (h === null || deep || c.y - h < -0.6 || c.y - h > 30 || W.blocked(c.area, c.x, h, c.z, { soft: false, r: 0.15 })) return { area: c.area, ...(W.offRide(c.area, c) || W.spawnPoint(c.area)) };
  return { area: c.area, x: c.x, y: h, z: c.z, yaw };
}

const entering = new WeakMap();   // ctx -> how many are logging in right now
const gone = new WeakSet();       // sessions whose connection has closed
const BACK_MS = 120000;           // whoever reloads or loses the connection while getting up keeps what is left of it this long
const rising = new WeakMap();     // ctx -> Map: character id -> { wakes, until, left }, for whoever left while nothing could hurt them

const ALIVE_MS = 5000;             // a page answers every 2 seconds (ws.mjs): heard from this lately, somebody is there
/** why nobody else can come in with the account that `s` plays: { code, message, playing }. playing: that page still answers, so it's no lost connection (L118) */
export function inUse(s) {
  const name = s.character?.name || 'A character of this account', playing = Date.now() - (s.lineAt ?? 0) < ALIVE_MS;
  return { code: 'in_use', playing, message: playing ? `${name} is being played right now, in another window or on another device. Log out there first.`
    : `${name}'s connection was cut a moment ago, and the server keeps the place for half a minute. Try again then.` };
}

const OLD_PAGE = 'The game was updated, and this page still has the old version. Reload the page to go on. Your character is safe.';

async function enter(session, msg, ctx) {
  if (session.entering) return;
  session.entering = true;
  const refuse = (code, message, playing) => { session.send({ t: 'refuse', code, message, ...(playing && { playing }) }); session.close(4000, code); };
  if (msg.protocol !== (ctx.protocolVersion ?? 1)) return refuse('old_version', OLD_PAGE);
  // A page that stayed open while the server was updated still runs the old game, and page and server only fit together in one version.
  // Only for a page from this server: there a reload surely brings the right one.
  const newest = session.page ? await ctx.pageVersion?.() : null, other = newest && msg.gameVersion !== newest;
  if (other && session.page === 'here') return refuse('old_version', OLD_PAGE);
  if (!ctx.characters) return refuse('server_error', "This server can't load characters yet.");
  const count = (d) => entering.set(ctx, (entering.get(ctx) || 0) + d);
  const max = ctx.config.server.max_players;
  let here = 0; for (const s of ctx.players.values()) if (!s.stays) here++;   // (whoever closed the game in a fight needs no place)
  if (here + (entering.get(ctx) || 0) >= max) return refuse('full', `The server is full (${max} players). Try again later.`);
  if (gone.has(session)) return;   // before loading: that takes over the body of whoever closed the game in a fight (L157)
  count(1);
  let r;
  try { r = await ctx.characters.loadForEnter(ctx, { token: msg.token, characterId: msg.characterId }); } catch (e) {
    ctx.log.error('Loading a character failed', e);
    r = { ok: false, code: 'server_error', message: 'Your character could not be loaded. Try again in a moment.' };
  } finally { count(-1); }
  if (gone.has(session)) return;
  if (r.ok || r.code === 'in_use' || r.code === 'in_fight') session.known = true;   // someone with an account here, such as after a lost line, and no stranger (ws.mjs)
  if (!r.ok) return refuse(r.code, r.message, r.playing);
  // someone may have come in with the same character or account while this one was loading
  for (const s of ctx.players.values()) if (s.character.id === r.character.id || s.character.accountId === r.character.accountId) { const u = inUse(s); return refuse(u.code, u.message, u.playing); }

  let { area, ferried, ...at } = arrival(ctx, r.character);
  const start = ctx.world.spawnPoint(area);
  if (Math.hypot(at.x - start.x, at.z - start.z) < 0.05) at = roomFor(ctx, session, area, at);   // friends who begin together stood inside each other (L216)
  session.account = r.account;
  session.character = r.character;
  session.area = area;
  session.pos = { x: cm(at.x), y: cm(at.y), z: cm(at.z), yaw: cm(at.yaw) };
  session.anim = '';
  session.seq = 0;
  session.sees = new Set();
  startMoving(session, Date.now());
  session.exposed = r.stays || 0;   // back in their body in the middle of a fight: until then loading the map protects nobody (L157)
  // back from a reload just after dying: not up yet, then the seconds count from their first move; else only what was left
  const up = rising.get(ctx)?.get(r.character.id);
  rising.get(ctx)?.delete(r.character.id);
  if (up && Date.now() - up.left < BACK_MS) { session.wakes = up.wakes; session.safeUntil = up.until; }
  ctx.players.set(r.character.id, session);
  for (const s of nearby(ctx, session, SEE)) session.sees.add(s);
  session.send({
    t: 'welcome', you: r.character.id, character: r.character, area, pos: session.pos, time: Math.floor(Date.now() / 1000),
    players: [...session.sees].map((s) => ctx.characters.playerLook(s)), ...(ctx.config?.world?.pvp === false && { pvpOff: true }),
  });
  if (other) session.send({ t: 'sys', kind: 'warn', text: `This server has game version ${newest} and your page has ${msg.gameVersion}, so some things may not work. Reload the page if it has been open for long.` });
  if (ferried) session.send({ t: 'sys', kind: 'note', text: 'While your line was gone the turtle swam on and set you down at the other side.' });
  ctx.log.info(`${r.character.name} entered (${ctx.players.size} online)`);
  ctx.emit('player:enter', session);
}

/** the character leaves the world; the promise settles when it's saved */
function leave(ctx, session) {
  gone.add(session);
  const c = session.character;
  if (!c || ctx.players.get(c.id) !== session) return undefined;
  if (rose(session) || session.wakes) { if (!rising.has(ctx)) rising.set(ctx, new Map()); rising.get(ctx).set(c.id, { wakes: !!session.wakes, until: session.safeUntil, left: Date.now() }); }
  const saved = ctx.emit('player:leave', session);
  ctx.players.delete(c.id);
  if (session.back) { for (const s of ctx.players.values()) s.sees.delete(session); session.sees.clear(); return saved; }   // they come in again this very moment: nobody sees them go
  // signed off somewhere safe, not in a bed: those nearby see them vanish in a puff of smoke (sleepers.mjs, CM's rule)
  for (const s of ctx.players.values()) if (s.sees.delete(session)) s.send({ t: 'leave', id: c.id, ...(session.puff && { puff: true }) });
  session.sees.clear();
  ctx.log.info(`${c.name} left (${ctx.players.size} online)`);
  return saved;
}

// ---------- closing the game in a fight (Q100, L157)
//
// CM: "keep the player in the game for 60 seconds so they cant just log out of a fight." Whoever closes the game or loses the connection
// within 60 seconds of a fight with a player, where they could still be attacked, stands there for the rest of those seconds. To
// everything else they are a player as before, only without a line: they are hit, killed and robbed exactly as if they were there.
//   session.stays    until when (ms). Nothing else sets it, so it also says that nobody is at the other end
//   session.back     they come back (characters.mjs loadForEnter): out of the world without a sleeping body, and nobody sees them go

/** the line is gone */
function closed(ctx, session) {
  const c = session.character, ms = !ctx.stopping && c && ctx.players.get(c.id) === session && !session.putOut && !session.adrift ? ctx.fightLeft?.(session) ?? 0 : 0;
  if (!(ms > 0)) return leave(ctx, session);
  const m = session.motion, high = session.pos.y - m.groundY;
  if (high > 0 && high < 2) session.pos = { ...session.pos, y: m.groundY };   // closed in the middle of a jump
  m.first = false;   // closed while the map of another place still loaded: nobody loads it any more, and it would shelter them the whole time
  Object.assign(session, { stays: Date.now() + ms, anim: '', guard: null, nextLook: null });
  ctx.log.info(`${c.name} closed the game in a fight and stays for ${Math.ceil(ms / 1000)} seconds`);
  return ctx.emit('player:stays', session);
}
/** those whose time is over, or who died. `all`: the server stops */
function endStays(ctx, all) {
  for (const s of [...ctx.players.values()]) if (s.stays && (all || Date.now() >= s.stays || !ctx.fightLeft?.(s))) leave(ctx, s);
}
/** their owner signs in again */
export function takeBack(ctx, session) { session.back = true; leave(ctx, session); return session.stays; }

function move(session, msg, ctx) {
  const now = Date.now(), m = session.motion;
  if (msg.seq <= session.seq) return;                     // sequence numbers only go up
  session.seq = msg.seq;
  if (msg.area !== session.area) {
    // Sent before they heard of the new area, or while loading its map: drop it. Else their game went there without asking.
    if (!m.first && now - (session.travelAt || 0) >= 1000) travel(session, { to: msg.area }, ctx);
    return;
  }
  const why = checkMove(ctx, session, msg, now);
  if (!why && session.wakes) { session.wakes = false; session.safeUntil = Math.max(session.safeUntil, now + CLEARS_MS + SAFE_MS); }   // up again: from here on the page's own time counts
  if (!why) { session.anim = msg.anim; session.movedAt = msg.at; return; }
  m.badSince ??= now;
  if (now - m.badSince > STUCK_MS) {
    const s = ctx.world.standSpot(session.area, session.pos.x, session.pos.z, { y: session.pos.y, allowRoof: true });
    ctx.log.warn(`${session.character.name} was stuck (${why}) and moved to a clear spot`);
    place(ctx, session, s);
    return;
  }
  if (now - m.fixAt < QUIET_MS) return;
  m.fixAt = now;
  if (why === 'zone' && now - (session.zoneAt || 0) > 3000) { session.zoneAt = now; session.send({ t: 'sys', kind: 'warn', text: session.eyes ? "This is a safe zone: you can't enter while your eyes glow. Wait until they stop." : "This is a safe zone: you attacked or killed a player, so you can't enter for another " + waitWords(ctx.pvp?.lockLeft?.(session) ?? 60) + '.' }); }
  if (++m.refused % 20 === 0) ctx.log.warn(`${session.character.name}: ${m.refused} moves corrected, the last one: ${why}`);
  send(ctx, session, msg.seq);
}

function changeLook(session, msg, ctx) {
  const now = Date.now();
  if (now - (session.lookAt || 0) < 500) { session.nextLook = msg.look; return; }   // the tick applies the last one
  session.lookAt = now;
  session.nextLook = null;
  session.character.look = ctx.characters.cleanLook(msg.look, session.character, ctx);
  const m = { t: 'join', ...ctx.characters.playerLook(session) };
  for (const s of ctx.players.values()) if (s.sees.has(session)) s.send(m);
}

export const messages = {
  enter,
  move,
  look: changeLook,
  travel,
  bye(session, msg, ctx) {
    const secs = session.character && ctx.battleLeft ? ctx.battleLeft(session) : 0;   // not within 60 seconds of a battle (S73, sleepers.mjs)
    if (secs) session.send({ t: 'battle', secs, stay: true }); else session.close(1000, 'bye');
  },
  ping: (session, msg) => session.send({ t: 'pong', n: msg.n }),
  pong: () => {},
};

let sendIn = 0;
export function tick(ctx) {
  endStays(ctx);
  sendIn -= ctx.tick.dt;
  if (sendIn > 0.001) return;
  sendIn = Math.max(0, sendIn + 1 / SEND_HZ);
  for (const session of ctx.players.values()) {
    if (session.nextLook) changeLook(session, { look: session.nextLook }, ctx);
    breathe(ctx, session, Date.now());
    if (session.motion.first && Date.now() - session.motion.since > ARRIVE_MS) session.motion.first = false;
    trail(session, ctx.tick.now / 1000, session.pos);
    session.row = row(session);            // made once, for everyone who sees them
  }
  for (const session of ctx.players.values()) {
    look(ctx, session);
    if (session.sees.size) session.send({ t: 'st', p: Array.from(session.sees, (s) => s.row) });
  }
}

export async function start(ctx) {
  // the characters piece (S11); a test can hand in its own
  if (!ctx.characters) {
    try { ctx.characters = await import('./characters.mjs'); } catch (e) {
      if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e;
      ctx.log.warn('src/characters.mjs is missing (task S11), so nobody can enter the world yet');
    }
  }
  ctx.on('session:close', (session) => closed(ctx, session));
  ctx.endStays = () => endStays(ctx, true);
}
