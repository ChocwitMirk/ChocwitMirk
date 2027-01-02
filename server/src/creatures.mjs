// S21: creatures on the server. The game's own CreatureSim (app/sim/creature-ai.js, task G20) runs every area's creatures
// on the server tick: the same noticing, chasing, fleeing and biting as in the browser. Players near a creature are sent
// cspawn / cs / cgone (PROTOCOL.md); a bite is sent as `hit` and emitted as `creature:hit` for combat (S23) to apply.
// See server/WIRING.md.

import { giveMoves, hasBody, moveOn } from './creature-moves.mjs';
import { CreatureGround, newCreature } from './creature-ground.mjs';
import { guardWait } from './combat.mjs';
import { soon, trail } from './late.mjs';
import { nearby, safe } from './players.mjs';
import { veinsIn } from './tools.mjs';

export const SEND_HZ = 10;          // creature updates a second (PROTOCOL.md)
export const SEE = 90, UNSEE = 100; // metres, as for players
const NEAR = 45;                    // metres: nearer creatures are told of twice as often
const RESPAWN_CLEAR = 20;           // a dead creature only comes back when no player is this close to its spawn (Tibia)
const DECK_CLEAR = 12;              // on a ship, as in single player: she is 30 m long, so two friends aboard would keep the pirates away for good
const FLOOR = 11;                    // metres up or down in a cave: another floor of it (they are 13 and more apart)
const QUIET = 10, QUIET_AGAIN = 600; // seconds: so long it has been due before we say why nothing comes, and how soon we say it again
const DEFAULT_RESPAWN = 90;         // seconds
const START_CLEAR = 25;        // metres between where a new player stands and the home of anything hostile (M40)
const SPOT_TRIES = 6;               // tries to find a creature a free spot before it waits for its next turn
// The game thinks for at most 40 creatures at a time, all near you, and some of its checks compare every creature with every
// other. The server keeps the whole map's creatures, so only those near a player think (the rest would stand still anyway:
// the game pauses creatures over 120 m from everyone). Here they pause at CALM: nobody is told of a creature that far off (UNSEE),
// and with 50 players spread over a map it's a third fewer to think for (L10). Who is awake is worked out again every AWAKE_EVERY seconds.
const CALM = 100;
const KNOWN = 4096, NOTHING = -1e9;   // spots whose ground is remembered (a power of 2), and no ground at all
export const AWAKE = 115, AWAKE_EVERY = 1;
// Many players arriving in one instant (L15): a player hears of so many new creatures at a time, the nearest first, and so many wake up in
// one tick. The nearest are there at once, all of it within about a second.
const NEWS = 16, WAKE = 150;
const HEARD = 25, HEALS = NEAR;       // metres: from how far you hear it talk, and see it heal
const THROWN = { smallstone: 'stone', largerock: 'stone', spear: 'spear', arrow: 'arrow', bolt: 'arrow' };   // a monster attack's shootEffect (main.js creatures.onSpell)

/** the game's creature kind for a map spawn's name ("Rat", or Tibia's lower case "cave rat"); null if it has none yet */
export const creatureKind = (game, name) => game['app/game/map-spawns.js'].mapCreatureType(name);

/** an area's spawn points, the same as in single player: { kind, x, y, z, r, count, respawn, chance?, inCave } */
export function spawnPlan(game, area) {
  const plan = [], unknown = new Map();
  for (const s of game['app/game/map-spawns.js'].mapSpawnList({ areaKey: area.key, world: area.world, meta: area.meta, spawn: area.spawn })) {
    if (!s.type) { unknown.set(s.creature, (unknown.get(s.creature) || 0) + 1); continue; }
    const [x, y, z] = s.pos;
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    plan.push({ from: s, kind: s.type, x, y, z, r: s.r || 10, count: s.count || 1, respawn: s.respawn || DEFAULT_RESPAWN, chance: s.chance, inCave: s.inCave, deck: s.deck });
  }
  return { plan, unknown };
}

// quick looks for _separate and _avoid below: is there anybody at all for them to do something about?
const standsIn = (b, j, a, i) => {
  if (j <= i || Math.abs(a.y - b.y) > 1.5 || b.dead || b.carried || b.ridden) return false;
  const dx = b.x - a.x, dz = b.z - a.z, min = a.radius + b.radius + 0.04;
  return Math.abs(dx) <= min && Math.abs(dz) <= min && Math.hypot(dx, dz) < min;
};
const inTheWay = (c, i, r, nx, nz) => {
  if (c === r || c.dead || Math.abs(c.y - r.y) > 1.5) return false;
  const min = r.radius + c.radius, dx = nx - c.x, dz = nz - c.z;
  return Math.abs(dx) <= min && Math.abs(dz) <= min && Math.hypot(dx, dz) < min;
};

/** nothing is going on with this creature: it stands or wanders about by itself (L96) */
const calm = (r, now) => !r.dead && !r.aggro && !r.pending && !(r.alertUntil > now) && !(r.onceT > 0) && !r.fall && !r.down && !r.air && !r.burn
  && !(r.flinch > 0) && !r.stunUntil && !(r.drunkUntil > now) && !r.poly && !(Math.abs(r.kx) + Math.abs(r.kz) > 0.01)
  && !r.friend && !r.pet && !r.huntPet && !r.raid && !r.objective && !r.asleep && !r.ridden && !r.carried && !r.adventurer && !r.npc;

/**
 * The game's CreatureSim with two of its checks made fast for hundreds of creatures. The game compares every creature with
 * every other to keep them from standing inside each other (_separate) and to step round each other (_avoid); with its 40
 * creatures that's cheap, with a whole map's it isn't. These versions look only at creatures in nearby grid cells, in the
 * same order as the game, so they push and slide exactly the same way (test/creatures.test.mjs compares them).
 * If the game's _separate or _avoid change, change these too.
 */
export function fastSim(CreatureSim) {
  return class ServerCreatureSim extends CreatureSim {
    // Pets (S37). The game has one player, whose pets they all are; here each pet has its own `owner` (src/pets.mjs), and
    // while it thinks, the sim's idea of "you" and "your pets" is that owner.
    petsHere = [];
    get pets() { return this.petsHere.filter((c) => !c.dead && !c.gone && (!this.owner || c.owner === this.owner)); }
    makePet(r, owner) {   // the game's makePet and makeFriend without the gold ring
      r.hp = r.maxHp; r.burn = null; r.slowUntil = r.stunUntil = r.flee = 0;
      r.friend = r.pet = true; r.friendUntil = Infinity; r.aggro = false; r.pending = r.goal = null; r.atkT = 0.8;
      r.owner = owner;
      this.petsHere.push(r);
    }
    _friendThink(r, dt, player) {
      const o = r.owner;
      if (!o) return super._friendThink(r, dt, player);
      this.owner = o;
      this.ownerFacing = o.session.pos.yaw; this._ownerSpeed = o.speed; this.ownerHurt = o.hurt;
      for (const [c, t] of o.hits) c.ownerHitT = t;     // what this owner is fighting
      try { return super._friendThink(r, dt, o.session.pos); } finally {
        for (const c of o.hits.keys()) c.ownerHitT = 0;
        this.owner = this.ownerHurt = null;
      }
    }
    /** which pet it goes for: the game asks all pets, each creature, each tick. Only one within 5 m can turn its head (L90) */
    _petPrey(r, dt) {
      if (r.huntPet) return super._petPrey(r, dt);
      for (const q of this.petsHere) {
        const m = 5.01 + (r.radius || 0.3) + (q.radius || 0.3), dx = q.x - r.x, dz = q.z - r.z;
        if (dx * dx + dz * dz < m * m) return super._petPrey(r, dt);
      }
      return null;
    }
    // Turns (L96): a calm creature with nobody within NEAR of it thinks in every second tick, for the time of both. Players hear of one so
    // far off 5 times a second, so it can't be seen. Half of them go in one tick and half in the next. The moment it isn't calm or
    // somebody comes near, it thinks in every tick again.
    beat = 0;
    update(dt, player) {
      const odd = ++this.beat & 1;
      for (const r of this.list) {
        const quiet = r.nid && this.others && calm(r, this.clock);
        if (quiet && ((r.nid & 1) === odd) && this._alone(r)) { r.turn = 0; r.rested = dt; } else { r.turn = quiet && r.rested ? dt + r.rested : dt; r.rested = 0; }
      }
      super.update(dt, player);
    }
    turnOf(r, dt) { return r.turn ?? dt; }   // the game's update() asks this: how much time it thinks for now, 0 for none
    _alone(r) {
      for (const o of this.others) { const dx = o.x - r.x, dz = o.z - r.z; if (dx * dx + dz * dz <= NEAR * NEAR) return false; }
      return true;
    }
    // its moves: a bite lands part of the way through the attack (creature-moves.mjs)
    _initRecord(r, ...a) { const y = super._initRecord(r, ...a); giveMoves(r); return y; }
    _play(r, name, fade, once, dur) { return (r.model && !r.actions[name]) ? false : super._play(r, name, fade, once, dur || (name === 'flyup' ? r.flyS : 0)); }
    _viewAnimate(r, dt) { moveOn(r, dt); }
    // A blow's push slows down a little every step. The game takes 60 steps a second and the server 20, which would carry it 14% further
    hit(r, ...a) {
      const lost = super.hit(r, ...a), dt = this.step || 0.05, k = (1 - Math.exp(-8 * dt)) / dt / ((1 - Math.exp(-8 / 60)) * 60);
      r.kx *= k; r.kz *= k;
      return lost;
    }
    // The same questions to the world as in the game, answered faster (creature-ground.mjs, L74)
    set world(w) { this._world = w; this.looks = CreatureGround.fits(w) ? new CreatureGround(w) : null; }
    get world() { return this._world; }
    spawnData(type, x, z, facing = 0, atY = null) {
      if (!hasBody(type)) return super.spawnData(type, x, z, facing, atY);
      const r = newCreature();
      this._initRecord(r, type, x, z, facing, atY);
      this.list.push(r);
      return r;
    }
    solidAt(x, z, y) { return this.looks ? this.looks.solid(x, z, y) : super.solidAt(x, z, y); }
    _deep(x, z, y) { return this.looks && this.looks.dry(x, z) ? false : super._deep(x, z, y); }
    _wet(x, z, y) { return this.looks && this.looks.dry(x, z) ? false : super._wet(x, z, y); }
    /** most steps go over open ground: nothing near enough to walk through, nor a crack to slip into */
    _through(r, x, z) {
      const m = 0.0801;   // the game looks 0.08 to each side
      if (this.looks && !this._leap(r) && this.looks.open(Math.min(r.x, x) - m, Math.min(r.z, z) - m, Math.max(r.x, x) + m, Math.max(r.z, z) + m, r.y)) return true;
      return super._through(r, x, z);
    }
    /** the same spot asked for again within half a second has the same ground: most creatures stand still, and moving ones ask
     *  for the same spot two or three times a tick (L10) */
    known = new Float64Array(KNOWN * 5).fill(NaN);
    ground(x, z, y) {
      const K = this.known, i = (((x * 7919 + z * 104729 + y * 1299) | 0) & (KNOWN - 1)) * 5;
      if (K[i] === x && K[i + 1] === z && K[i + 2] === y && this.clock < K[i + 4]) return K[i + 3] === NOTHING ? null : K[i + 3];
      const G = this.looks;
      let h;
      if (G) { h = G.height(x, z, y + 0.4); if (h === -Infinity) h = null; } else h = super.ground(x, z, y);
      K[i] = x; K[i + 1] = z; K[i + 2] = y; K[i + 3] = h ?? NOTHING; K[i + 4] = this.clock + 0.5;
      return h;
    }
    _grid() {
      const L = this.list;
      let rmax = 0.25;
      for (const c of L) if (c.radius > rmax) rmax = c.radius;
      const cs = 2 * rmax + 0.04, cells = new Map();
      for (let i = 0; i < L.length; i++) {
        const c = L[i], k = Math.floor(c.x / cs) * 65536 + Math.floor(c.z / cs);
        let a = cells.get(k); if (!a) cells.set(k, (a = [])); a.push(i);
      }
      return { cs, cells, refs: L.slice() };
    }
    /** does anybody in the 3 x 3 cells round x, z pass `test`? In no order */
    _anyAround(G, x, z, test, a, b, c) {
      const cx = Math.floor(x / G.cs), cz = Math.floor(z / G.cs);
      for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) {
        const C = G.cells.get((cx + p) * 65536 + cz + q);
        if (C) for (const i of C) if (test(G.refs[i], i, a, b, c)) return true;
      }
      return false;
    }
    /** indexes of creatures in the 3 x 3 cells round x, z, in list order */
    _around(G, x, z) {
      const cx = Math.floor(x / G.cs), cz = Math.floor(z / G.cs), out = [];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = G.cells.get((cx + a) * 65536 + cz + b); if (c) for (const i of c) out.push(i); }
      return out.sort((p, q) => p - q);
    }
    _separate(player) {
      const L = this.list;
      if (L.length < 60) return super._separate(player);
      let G = null, moved = true;
      for (let it = 0; it < 3 && moved; it++) {   // once nobody stands in anybody, the next rounds have nothing to do
        G = this._grid(); moved = false;
        for (let i = 0; i < L.length; i++) {
          const a = L[i];
          if (a.dead || a.carried || a.ridden || a.turn === 0) continue;
          // nearly always it stands in nobody, and then nothing below happens (L74)
          if (this._anyAround(G, a.x, a.z, standsIn, a, i)) for (const j of this._around(G, a.x, a.z)) {
            if (j <= i) continue;
            const b = L[j];
            if (b.dead || b.carried || b.ridden || Math.abs(a.y - b.y) > 1.5) continue;
            const dx = b.x - a.x, dz = b.z - a.z, min = a.radius + b.radius + 0.04;
            if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
            const d = Math.hypot(dx, dz);
            if (d >= min) continue;
            moved = true;
            let nx, nz;
            if (d > 1e-4) { nx = dx / d; nz = dz / d; } else { const ang = (i * 2.4 + j) % 6.283; nx = Math.cos(ang); nz = Math.sin(ang); }
            const ma = a.radius * a.radius * (a.friend ? 0.8 : 1), mb = b.radius * b.radius * (b.friend ? 0.8 : 1), push = (min - d) * 0.6;
            let ka = mb / (ma + mb), kb = ma / (ma + mb);
            const aOk = this._canShove(a, a.x - nx * push * ka, a.z - nz * push * ka), bOk = this._canShove(b, b.x + nx * push * kb, b.z + nz * push * kb);
            if (!aOk && bOk) { ka = 0; kb = 1; } else if (aOk && !bOk) { ka = 1; kb = 0; }
            this._nudge(a, -nx * push * ka, -nz * push * ka);
            this._nudge(b, nx * push * kb, nz * push * kb);
          }
          if (player && player.alive && it === 0) {
            const dx = a.x - player.x, dz = a.z - player.z, d = Math.hypot(dx, dz), min = a.radius + this.armsLength;
            if (d < min && d > 1e-4 && Math.abs(a.y - player.y) < 1.5) { moved = true; this._nudge(a, (dx / d) * (min - d), (dz / d) * (min - d)); }
          }
        }
      }
      this._avoidGrid = moved ? this._grid() : G;
    }
    _avoid(r, nx, nz) {
      const G = this._avoidGrid;
      if (this.list.length < 60 || !G) return super._avoid(r, nx, nz);
      if (!this._anyAround(G, nx, nz, inTheWay, r, nx, nz)) return [nx, nz];
      for (const i of this._around(G, nx, nz)) {
        const c = G.refs[i];   // the list can lose a body mid-tick, so not L[i]
        if (c === r || c.dead || Math.abs(c.y - r.y) > 1.5) continue;
        const min = r.radius + c.radius;
        const dx = nx - c.x, dz = nz - c.z;
        if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
        const d = Math.hypot(dx, dz), before = Math.hypot(r.x - c.x, r.z - c.z);
        if (d < min && d < before) {
          const keep = Math.min(min, Math.max(before, d)), ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0;
          nx = c.x + ux * keep; nz = c.z + uz * keep;
        }
      }
      return [nx, nz];
    }
  };
}

const middles = new WeakMap();   // zone -> the same zone with its middle (cx, cz) and size (R)
/** The creature code walks whoever is inside a zone out from its middle, which the game's calmZones() works out this way */
function middleOf(zone) {
  if (!zone) return null;
  let q = middles.get(zone);
  if (!q) {
    q = { ...zone, cx: zone.x, cz: zone.z, R: zone.r };
    if (zone.poly) {
      q.cx = zone.poly.reduce((a, p) => a + p[0], 0) / zone.poly.length; q.cz = zone.poly.reduce((a, p) => a + p[1], 0) / zone.poly.length;
      q.R = Math.max(...zone.poly.map((p) => Math.hypot(p[0] - q.cx, p[1] - q.cz)));
    }
    middles.set(zone, q);
  }
  return q;
}

/** one area's creatures: the game's CreatureSim plus spawn points and who has been told about what */
export function createAreaCreatures(ctx, areaKey) {
  const { CreatureSim } = ctx.game['app/sim/creature-ai.js'];
  const A = ctx.world.get(areaKey);
  const sim = new (fastSim(CreatureSim))();
  sim.world = A.world;
  sim.cullDist = CALM;
  sim.playerRunSpeed = ctx.game['app/sim/config.js'].MOVE.runSpeed;   // as in the game: how fast they run goes by it
  sim.underwater = () => areaKey === 'underwater';                     // fire is weak there
  // a town's protection zone: wild creatures don't come in or chase you there (the game sets this per map as keepOut)
  if (ctx.world.inSafeZone) sim.keepOut = (x, z) => middleOf(ctx.world.inSafeZone(areaKey, x, z));

  // Targets: every player in this area as the object the creature code hunts. onHit / onSpellHit are what the game's
  // multiplayer host uses for other players, so _behave sends bites there.
  const targets = new Map();
  const targetFor = (session) => {
    let o = targets.get(session);
    if (!o) {
      o = {
        session, alive: true,
        onHit: (r, dmg, special) => hitPlayer(r, session, dmg, special ? 'special' : 'melee'),
        onSpellHit: (r, a, dmg, el) => {
          const look = THROWN[a && a.shootEffect], d = Math.hypot(session.pos.x - r.x, session.pos.z - r.z);
          if (el === 'fire' && areaKey === 'underwater') dmg = Math.round(dmg * 0.5);
          if (!(dmg > 0)) return;
          // a stone, spear, arrow, bolt or spell really flies, as in the game (main.js creatures.onSpell), so a shield can go up in time. A
          // spell can't be blocked; a Bonelord's all look like one
          const eye = r.kind === 'Bonelord' || r.kind === 'Beholder', far = a && (a.range || 1) > 1;
          const secs = far ? Math.round(d / (look ? (look === 'stone' ? 11 : 18) : eye ? 15 : 13) * 100) / 100 : 0;
          if (secs) { const m = { t: 'thrown', from: r.nid, to: session.character.id, look: look || (eye ? 'eye' : el || 'physical'), secs, ...(a.shootEffect === 'largerock' && { big: true }) }; session.send(m); for (const s of nearby(ctx, session, 30)) s.send(m); }
          else if (!look) return hitPlayer(r, session, dmg, el || 'spell', a && a.name);
          flying.push({ at: ctx.tick.now + secs * 1000, land: () => { if (session.character && !session.dead && session.area === areaKey && ctx.players.get(session.character.id) === session) hitPlayer(r, session, dmg, el || 'spell', a.name, !!look, secs > 0); } });
        },
      };
      targets.set(session, o);
    }
    const P = session.pos;
    o.x = P.x; o.y = P.y; o.z = P.z; o.alive = !session.dead && !safe(session) && !(session.motion && session.motion.first) && !(session.stealth > Date.now());   // nor while invisible (the Stealth rune)   // not while their map is still loading
    o.sneak = !!session.sneak;
    o.hover = !!session.levitate && session.levitate.until > Date.now();   // too high above it to bite
    return o;
  };
  sim.net = {
    isHost: true,
    pickTarget(r) {
      let best = null, bd = Infinity;
      for (const o of sim.others || []) {
        if (!o.alive) continue;
        const dx = o.x - r.x, dz = o.z - r.z, d = Math.sqrt(dx * dx + dz * dz) + (Math.abs(o.y - r.y) > 12 ? 1000 : 0);      // someone on its own cave floor first
        if (d < bd) { bd = d; best = o; }
      }
      return best;
    },
  };
  // a bite or spell with no target object (the single player path): nobody to hurt on the server
  sim.onBite = () => {};
  sim.onSpell = () => {};
  // what it says, and healing itself: for whoever is near enough
  const does = (r, m, metres) => { if (r.nid) for (const [s, known] of seen) if (known.has(r) && Math.hypot(s.pos.x - r.x, s.pos.z - r.z) < metres) s.send({ t: 'cdoes', nid: r.nid, ...m }); };
  sim.say = (r, text) => does(r, { say: String(text).slice(0, 100) }, HEARD);
  sim.onCreatureHeal = (r, heal) => { if (heal > 0) does(r, { heal }, HEALS); };

  /** someone who could raise a shield against it gets the moment their connection takes (late.mjs) */
  function hitPlayer(r, session, dmg, kind, spell, thrown = false, flew = false) {
    if (!(dmg > 0)) return;
    const wait = thrown || kind === 'melee' || kind === 'special' ? guardWait(ctx, session) : 0;
    if (!wait) return strike(r, session, dmg, kind, spell, thrown, flew);
    soon(ctx, wait, () => { if (!session.dead && session.area === areaKey && ctx.players.get(session.character?.id) === session) strike(r, session, dmg, kind, spell, thrown); }, session);
  }
  function strike(r, session, dmg, kind, spell, thrown, flew) {
    if (safe(session)) return;   // they are only just getting up again (L48)
    ctx.emit('creature:hit', { creature: r, session, dmg, kind, spell, area: areaKey, ...(thrown && { thrown }), ...(flew && { flew }) });
    if (ctx.combat) return;   // combat (S23) takes armour off, applies it and tells the player
    session.send({ t: 'hit', from: { nid: r.nid }, to: { player: session.character.id }, dmg: Math.round(dmg), kind: String(kind).slice(0, 40) });
  }

  const { plan, unknown } = spawnPlan(ctx.game, ctx.world.get(areaKey));
  const flying = [];   // things creatures threw that haven't landed yet: { at, land }
  let nid = 1;
  const all = new Set();   // every creature of the area; sim.list holds the awake ones
  const { floorSpot, overboard, spreads, spreadSpot, caveSpawnBlocked } = ctx.game['app/game/map-spawns.js'], { findStandSpot } = ctx.game['app/game/zones.js'], { CREATURE_TYPES } = ctx.game['app/data/creature-types.js'];
  const slots = plan.map((s) => ({ ...s, spread: !s.inCave && spreads(s.from.creature), alive: [], due: [] }));
  const world = ctx.world.get(areaKey).world;
  sim.decks = plan.filter((s) => s.deck).map((s) => s.from);
  // M40: alone nothing appears within 12 m of you, but here the creatures are placed before anybody is there. The one rat above ground on the Home Island
  // could live where every new player stands for their first minute, and bit them to death while they read
  const START = areaKey === 'island' ? ctx.world.spawnPoint(areaKey) : null;
  const atStart = (slot, s) => !!START && !slot.inCave && !!ctx.game['app/data/monsters.js'].MONSTERS[slot.kind]?.flags?.hostile && Math.hypot(s.x - START.x, s.z - START.z) < START_CLEAR;
  /** a free spot in the spawn circle, as the game's updateMapSpawns picks one: on the cave floor, or on dry land */
  function spotIn(slot, near) {
    if (slot.spread) {   // deer and nomads: anywhere on their island, away from their own kind and from players
      const built = (x, z) => !!ctx.buildings?.onFloor?.(areaKey, x, z), wet = (x, z) => sim._wet(x, z);
      const s = spreadSpot(slot.from, { areaKey, world, stand: findStandSpot, others: [...all], near, wet, built });
      return s && !s.fallback && !near.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < 12) ? { x: s.x, z: s.z, y: null } : null;
    }
    const T = CREATURE_TYPES[slot.kind], water = T.swims || T.float;
    for (let i = 0; i < (slot.from.feet ? 12 : 1) * SPOT_TRIES; i++) {   // by the stairs most of the circle is kept clear (L215: with 4, one fresh start in 200 left one bear in a small cave)
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * slot.r, x = slot.x + Math.cos(a) * d, z = slot.z + Math.sin(a) * d;
      const s = findStandSpot(world, x, z, { area: areaKey, ...floorSpot(slot.from) });
      if (!s.fallback && overboard(world, slot, s) || atStart(slot, s)) continue;
      if (slot.inCave && caveSpawnBlocked(world, veinsIn(ctx, areaKey), s, slot.from)) continue;   // not on an ore vein, a crate or a rock
      if (ctx.buildings && ctx.buildings.onFloor && ctx.buildings.onFloor(areaKey, s.x, s.z)) continue;   // never on a player's building
      if (!s.fallback && (slot.inCave || slot.deck || water || !sim._wet(s.x, s.z))) return { x: s.x, z: s.z, y: slot.inCave || slot.deck ? s.y : null };
    }
    return null;
  }
  /** one more creature for this spawn point; false if a rare one doesn't show up this time, or there's no room */
  function spawnOne(slot, near = []) {
    if (slot.chance != null && Math.random() * 100 >= slot.chance) return false;
    const at = spotIn(slot, near);
    if (!at) return false;
    const r = sim.spawnData(slot.kind, at.x, at.z, Math.random() * Math.PI * 2, at.y);
    r.nid = nid++; r.slot = slot;
    slot.alive.push(r);
    all.add(r);
    return true;
  }
  for (const s of slots) for (let i = 0; i < s.count; i++) if (!spawnOne(s)) s.due.push(ctx.tick.now / 1000 + s.respawn);

  /** F219: friends in the crypt kept the graveyard above them empty. Only who is under ground with it, or up in the open with it, is near.
   *  L194: and in a cave with several floors only who is on the same one */
  const sameSide = (s, p) => !world.caves || (!!s.inCave === !!world.caves.under(p.x, p.y + 0.6, p.z) && !(s.inCave && Math.abs(p.y - s.y) > FLOOR));
  const clearOf = (s) => (s.deck ? DECK_CLEAR : RESPAWN_CLEAR);
  const keepsAway = (s, p) => Math.hypot(p.pos.x - s.x, p.pos.z - s.z) < clearOf(s) && sameSide(s, p.pos);

  /** L194: whoever waited in an emptied place for what a quest of theirs wants waited for ever, and nothing said why. Now we do, once in a while */
  function sayWhy(slot, now, sessions) {
    if (!ctx.wantsKind || slot.alive.length) return;
    const wanted = (p) => ctx.wantsKind(p, ctx.game['app/data/monsters.js'].MONSTERS[slot.kind].name);
    for (const p of sessions) {
      if (p.dead || !p.character || now < (p.quietTold || 0) || !keepsAway(slot, p) || !wanted(p)) continue;
      let more = false;   // others of the kind are close by: nothing to wait for
      for (const r of all) if (r.slot && r.kind === slot.kind && !r.dead && Math.hypot(r.x - p.pos.x, r.z - p.pos.z) < NEAR && sameSide(r.slot, p.pos)) { more = true; break; }
      if (more) continue;
      p.quietTold = now + QUIET_AGAIN;
      p.send({ t: 'sys', kind: 'note', text: `New creatures stay away while somebody stands here. Go ${clearOf(slot)} metres away for a moment, and they come back.` });
    }
  }

  // Finding a free spot takes about a millisecond, so only one creature an area comes back in a tick: after a start or a big
  // fight hundreds can be due in the same instant.
  function respawn(now, sessions) {
    let tried = false;
    for (const s of slots) {
      for (let i = s.alive.length - 1; i >= 0; i--) {
        const r = s.alive[i];
        if (r.dead || r.gone) { s.alive.splice(i, 1); s.due.push(now + s.respawn); }
      }
      for (let i = s.due.length - 1; i >= 0; i--) {
        if (tried || s.due[i] > now) continue;
        if (!s.spread && sessions.some((p) => keepsAway(s, p))) {
          if (now - s.due[i] > QUIET && now > (s.sayAt || 0)) { s.sayAt = now + 5; sayWhy(s, now, sessions); }
          continue;
        }
        tried = true;
        if (spawnOne(s, sessions.map((p) => p.pos))) s.due.splice(i, 1); else s.due[i] = now + s.respawn;
      }
    }
  }

  const r2 = (v) => Math.round(v * 100) / 100;
  const hpPct = (r) => (r.maxHp > 0 ? Math.max(0, Math.min(100, Math.round((r.hp / r.maxHp) * 100))) : 0);
  const seen = new Map();   // session -> Map creature it has been told about -> { tag: the `pet` line it got about it, at: the turn of its last row, again }
  let turn = 0;                // half of the players hear on one tick and half on the next, so no tick is twice as long (L10)
  const rows = new WeakMap();  // creature -> { row: its row in `cs`, turn: when that was worked out, since: when it last changed }
  const rowOf = (r) => {
    let o = rows.get(r);
    if (o && o.turn === turn) return o;
    const row = [r.nid, r2(r.x), r2(r.y), r2(r.z), r2(r.yaw), String(r.cur || (r.speed > 0.1 ? 'walk' : 'idle')).slice(0, 120), hpPct(r)];
    if (!o) rows.set(r, (o = {}));
    if (!o.row || row.some((v, i) => v !== o.row[i])) { o.row = row; o.since = turn; trail(r, ctx.tick.now / 1000, r); }
    o.turn = turn;
    return o;
  };
  // stunned (stars round its head), or worn out so it can be fed. secs 0: over before its time
  const stunOf = (r) => ({ t: 'cstun', nid: r.nid, secs: r2(Math.max(0, r.stunUntil - sim.clock)), ...(r.tame?.calm && { worn: true }) });
  function send(sessions, dt) {
    turn++;
    const parts = dt * SEND_HZ > 0.9 ? 1 : 2;   // 20 ticks a second make 10 sends
    for (const session of sessions) {
      if ((session.character.id + turn) % parts) continue;
      let known = seen.get(session);
      if (!known) seen.set(session, (known = new Map()));
      const P = session.pos, seenRows = [], news = [];
      for (const r of sim.list) {   // the awake ones: everything within SEE of a player is awake
        if (!r.nid || r.dead) continue;
        const dx = r.x - P.x, dz = r.z - P.z, d2 = dx * dx + dz * dz;
        let k = known.get(r);
        if (!k) {
          if (d2 <= SEE * SEE) news.push([d2, r]);
          continue;
        } else if (d2 > UNSEE * UNSEE) { known.delete(r); session.send({ t: 'cgone', nid: r.nid, dead: false }); continue; }
        if (r.tag !== k.tag) { k.tag = r.tag; session.send(r.tag); }   // whose pet it is, its name, ridden or not (S37)
        // Turned into a chicken: everyone near sees it, and so does whoever comes near later
        if (r.poly && r.polyUntil !== k.poly && r.polyUntil > sim.clock) { k.poly = r.polyUntil; session.send({ t: 'cpoly', nid: r.nid, secs: r2(r.polyUntil - sim.clock) }); }
        else if (k.poly && !r.poly) { k.poly = 0; session.send({ t: 'cpoly', nid: r.nid, secs: 0 }); }
        if ((r.stunUntil || 0) !== k.stun) { if (r.stunUntil > sim.clock || k.stun > sim.clock) session.send(stunOf(r)); k.stun = r.stunUntil || 0; }
        // Creatures are nearly all a player downloads, so (L10): the far ones 5 times a second, and only what changed, and once more
        // after that, so their game sees it stand still.
        if (d2 > NEAR * NEAR && k.at >= 0 && ((turn >> 1) + r.nid) % 2) continue;
        const o = rowOf(r), moved = o.since > k.at;
        if (moved || k.again) { seenRows.push(o.row); k.at = turn; k.again = moved; }
      }
      if (news.length > NEWS) news.sort((a, b) => a[0] - b[0]);
      for (const [, r] of news.slice(0, NEWS)) {
        const o = rowOf(r);
        known.set(r, { tag: r.tag, poly: r.poly ? r.polyUntil : 0, stun: r.stunUntil || 0, at: turn, again: true });
        session.send({ t: 'cspawn', nid: r.nid, kind: r.kind, x: r2(r.x), y: r2(r.y), z: r2(r.z), ...(r.asleep && { name: r.asleep.name, level: r.asleep.level }) });
        if (r.tag) session.send(r.tag);
        if (r.poly && r.polyUntil > sim.clock) session.send({ t: 'cpoly', nid: r.nid, secs: r2(r.polyUntil - sim.clock) });
        if (r.stunUntil > sim.clock) session.send(stunOf(r));
        seenRows.push(o.row);
      }
      for (const r of known.keys()) {
        if (r.dead || r.gone) { known.delete(r); session.send({ t: 'cgone', nid: r.nid, dead: !!r.dead && !r.removeMe }); }   // removeMe: a raider that got away
      }
      if (seenRows.length) session.send({ t: 'cs', c: seenRows, at: Math.round(ctx.tick.now) % 100000 });   // at: when they were there, so that the page can draw them walking evenly
    }
    for (const s of seen.keys()) if (!sessions.includes(s)) { seen.delete(s); targets.delete(s); }
  }

  // wake the creatures near players, let the others sleep; the dead stay in the list until their bodies are gone
  let wakeIn = 0;
  function wake(sessions) {
    const list = [...all].filter((r) => r.dead || r.pet || r.friend || r.raid || sessions.some((p) => Math.abs(p.pos.x - r.x) < AWAKE && Math.abs(p.pos.z - r.z) < AWAKE));
    const was = new Set(sim.list);
    let n = 0;
    sim.list = list.filter((r) => was.has(r) || ++n <= WAKE);
    if (n > WAKE) wakeIn = 0;   // the rest with the next tick
  }
  function gone(before) {
    if (sim.list.length === before.length) return;
    const now = new Set(sim.list);
    for (const r of before) if (!now.has(r)) { r.gone = true; all.delete(r); }
  }

  return {
    key: areaKey, sim, slots, unknown,
    get count() { let n = 0; for (const r of all) if (!r.dead) n++; return n; },
    get all() { return [...all]; },
    byNid: (n) => { for (const r of all) if (r.nid === n) return r; return null; },
    /** a player as the creatures see them, once they are in this area */
    targetOf: (session) => targets.get(session),
    /** add a creature (a test, an admin command, a raid): it lives and respawns nowhere */
    newNid: () => nid++,                 // for a body that lies there from before the server started (pets.mjs)
    add(kind, x, z, facing = 0, y = null) { const r = sim.spawnData(kind, x, z, facing, y); r.nid = nid++; all.add(r); return r; },
    /** a wild creature becomes `owner`'s pet: its spawn point makes a new one after a while */
    tame(r, owner, now) {
      if (r.slot) { r.slot.alive.splice(r.slot.alive.indexOf(r), 1); r.slot.due.push(now + r.slot.respawn); r.slot = null; }
      if (owner) sim.makePet(r, owner);
    },
    /** take a creature away, body and all */
    remove(r) {
      r.gone = true; all.delete(r);
      sim.list = sim.list.filter((c) => c !== r);
      sim.petsHere = sim.petsHere.filter((c) => c !== r);
    },
    /** one world tick: think and move, bring back the dead, tell nearby players */
    tick(dt, now, sessions) {
      const tg = sessions.map(targetFor);
      sim.others = tg; sim.step = dt;
      wakeIn -= dt;
      if (wakeIn <= 0) { wakeIn = AWAKE_EVERY; wake(sessions); }
      const before = sim.list.slice();
      // the update loop's own `player`: the first player here (summons follow it; pets have their own owner), or nobody
      for (const f of flying.splice(0)) if (f.at <= ctx.tick.now) f.land(); else flying.push(f);
      sim.update(dt, tg[0] || { x: 1e6, y: 0, z: 1e6, alive: false });
      gone(before);
      respawn(now, sessions);
      send(sessions, dt);
    },
  };
}

export async function start(ctx) {
  ctx.creatures = new Map();
  for (const key of ctx.world.areas.keys()) {
    const t0 = Date.now(), C = createAreaCreatures(ctx, key);
    ctx.creatures.set(key, C);
    const miss = [...C.unknown.entries()].map(([n, k]) => `${n} x${k}`).join(', ');
    ctx.log.info(`creatures: ${C.count} in ${key} from ${C.slots.length} spawn points (${Date.now() - t0} ms)${miss ? `; no game creature yet for: ${miss}` : ''}`);
  }
}

export function tick(ctx) {
  if (!ctx.creatures) return;
  const dt = ctx.tick.dt, now = ctx.tick.now / 1000;
  const by = new Map();
  for (const s of ctx.players.values()) if (s.character && s.pos) { if (!by.has(s.area)) by.set(s.area, []); by.get(s.area).push(s); }
  for (const [key, C] of ctx.creatures) C.tick(dt, now, by.get(key) || []);
}
