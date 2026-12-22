// S21: creatures on the server. The game's own CreatureSim (app/sim/creature-ai.js, task G20) runs every area's creatures
// on the server tick: the same noticing, chasing, fleeing and biting as in the browser. Players near a creature are sent
// cspawn / cs / cgone (PROTOCOL.md); a bite is sent as `hit` and emitted as `creature:hit` for combat (S23) to apply.
// See server/WIRING.md.

export const SEND_HZ = 10;          // creature updates a second (PROTOCOL.md)
export const SEE = 90, UNSEE = 100; // metres, as for players
const RESPAWN_CLEAR = 20;           // a dead creature only comes back when no player is this close to its spawn (Tibia)
const DEFAULT_RESPAWN = 90;         // seconds

/** the game's creature kind for a map spawn's name ("Rat", or Tibia's lower case "cave rat"); null if it has none yet */
export function creatureKind(game, name) {
  const { CREATURE_TYPES } = game['app/data/creature-types.js'], { MONSTERS } = game['app/data/monsters.js'];
  if (CREATURE_TYPES[name] && MONSTERS[name]) return name;
  const want = String(name || '').trim().toLowerCase();
  for (const k in CREATURE_TYPES) if (MONSTERS[k] && k.toLowerCase() === want) return k;
  return null;
}

/** the map's spawn points as { kind, x, z, y?, r, count, respawn } (Tibia points are one creature each) */
export function spawnPlan(game, list) {
  const plan = [], unknown = new Map();
  for (const s of list || []) {
    const name = s.creature || s.name, kind = creatureKind(game, name);
    if (!kind) { unknown.set(name, (unknown.get(name) || 0) + 1); continue; }
    const [x, y, z] = s.pos ? s.pos : [s.x, s.y, s.z];
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    plan.push({ kind, x, z, y: Number.isFinite(y) ? y : null, r: s.r || 0, count: Math.max(1, s.count || 1), respawn: s.respawn || DEFAULT_RESPAWN });
  }
  return { plan, unknown };
}

/** one area's creatures: the game's CreatureSim plus spawn points and who has been told about what */
export function createAreaCreatures(ctx, areaKey) {
  const { CreatureSim } = ctx.game['app/sim/creature-ai.js'];
  const A = ctx.world.get(areaKey);
  const sim = new CreatureSim();
  sim.world = A.world;
  // a town's protection zone: wild creatures don't come in or chase you there (the game sets this per map as keepOut)
  if (ctx.world.inSafeZone) sim.keepOut = (x, z) => ctx.world.inSafeZone(areaKey, x, z);

  // Targets: every player in this area as the object the creature code hunts. onHit / onSpellHit are what the game's
  // multiplayer host uses for other players, so _behave sends bites there.
  const targets = new Map();
  const targetFor = (session) => {
    let o = targets.get(session);
    if (!o) {
      o = {
        session, alive: true,
        onHit: (r, dmg, special) => hitPlayer(r, session, dmg, special ? 'special' : 'melee'),
        onSpellHit: (r, a, dmg, el) => hitPlayer(r, session, dmg, el || 'spell', a && a.name),
      };
      targets.set(session, o);
    }
    const P = session.pos;
    o.x = P.x; o.y = P.y; o.z = P.z; o.alive = !session.dead; o.sneak = !!session.sneak;
    return o;
  };
  sim.net = {
    isHost: true,
    pickTarget(r) {
      let best = null, bd = Infinity;
      for (const o of sim.others || []) {
        if (!o.alive) continue;
        const d = Math.hypot(o.x - r.x, o.z - r.z);
        if (d < bd) { bd = d; best = o; }
      }
      return best;
    },
  };
  // a bite or spell with no target object (the single player path): nobody to hurt on the server
  sim.onBite = () => {};
  sim.onSpell = () => {};

  function hitPlayer(r, session, dmg, kind, spell) {
    if (!(dmg > 0)) return;
    ctx.emit('creature:hit', { creature: r, session, dmg, kind, spell, area: areaKey });
    session.send({ t: 'hit', from: { nid: r.nid }, to: { player: session.character.id }, dmg: Math.round(dmg), kind: String(kind).slice(0, 40) });
  }

  const { plan, unknown } = spawnPlan(ctx.game, ctx.world.creatureSpawns(areaKey));
  let nid = 1;
  const slots = plan.map((s) => ({ ...s, alive: [], due: [] }));
  function spawnOne(slot) {
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * slot.r;
    const x = slot.x + Math.cos(a) * d, z = slot.z + Math.sin(a) * d;
    const r = sim.spawnData(slot.kind, x, z, Math.random() * Math.PI * 2, slot.y);
    r.nid = nid++; r.slot = slot;
    slot.alive.push(r);
    return r;
  }
  for (const s of slots) for (let i = 0; i < s.count; i++) spawnOne(s);

  function respawn(now, sessions) {
    for (const s of slots) {
      for (let i = s.alive.length - 1; i >= 0; i--) {
        const r = s.alive[i];
        if (r.dead || !sim.list.includes(r)) { s.alive.splice(i, 1); s.due.push(now + s.respawn); }
      }
      for (let i = s.due.length - 1; i >= 0; i--) {
        if (s.due[i] > now) continue;
        if (sessions.some((p) => Math.hypot(p.pos.x - s.x, p.pos.z - s.z) < RESPAWN_CLEAR)) continue;
        s.due.splice(i, 1);
        spawnOne(s);
      }
    }
  }

  const r2 = (v) => Math.round(v * 100) / 100;
  const hpPct = (r) => (r.maxHp > 0 ? Math.max(0, Math.min(100, Math.round((r.hp / r.maxHp) * 100))) : 0);
  const seen = new Map();   // session -> Set of creatures it has been told about
  function send(sessions) {
    for (const session of sessions) {
      let known = seen.get(session);
      if (!known) seen.set(session, (known = new Set()));
      const P = session.pos, rows = [];
      for (const r of sim.list) {
        if (!r.nid) continue;
        const d = Math.hypot(r.x - P.x, r.z - P.z);
        if (r.dead) continue;
        if (!known.has(r)) {
          if (d > SEE) continue;
          known.add(r);
          session.send({ t: 'cspawn', nid: r.nid, kind: r.kind, x: r2(r.x), y: r2(r.y), z: r2(r.z) });
        } else if (d > UNSEE) { known.delete(r); session.send({ t: 'cgone', nid: r.nid, dead: false }); continue; }
        rows.push([r.nid, r2(r.x), r2(r.y), r2(r.z), r2(r.yaw), String(r.cur || (r.speed > 0.1 ? 'walk' : 'idle')).slice(0, 120), hpPct(r)]);
      }
      for (const r of known) {
        if (r.dead || !sim.list.includes(r)) { known.delete(r); session.send({ t: 'cgone', nid: r.nid, dead: !!r.dead }); }
      }
      if (rows.length) session.send({ t: 'cs', c: rows });
    }
    for (const s of seen.keys()) if (!sessions.includes(s)) { seen.delete(s); targets.delete(s); }
  }

  let sendIn = 0;
  return {
    key: areaKey, sim, slots, unknown,
    get count() { return sim.list.filter((r) => !r.dead).length; },
    byNid: (n) => sim.list.find((r) => r.nid === n) || null,
    /** one world tick: think and move, bring back the dead, tell nearby players */
    tick(dt, now, sessions) {
      const tg = sessions.map(targetFor);
      sim.others = tg;
      // the update loop's own `player`: the first player here (pets and summons follow it; nobody else uses it), or nobody
      sim.update(dt, tg[0] || { x: 1e6, y: 0, z: 1e6, alive: false });
      respawn(now, sessions);
      sendIn -= dt;
      if (sendIn <= 0.001) { sendIn = Math.max(0, sendIn + 1 / SEND_HZ); send(sessions); }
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
