// The world on the server (S12). start(ctx) builds the areas and puts these on ctx.world; positions are the player's feet,
// in metres, and `area` is a key such as 'rookgaard':
//
//   startArea                       where new characters begin (server.ini start_area)
//   has(area), get(area), areas     get() returns { key, name, world, meta, levels, spawn }; world is the game's own World
//   spawnPoint(area?)               { x, y, z, yaw }: a clear spot to stand by the area's spawn
//   standSpot(area, x, z, opts?)    { x, y, z }: the nearest clear spot to stand (opts as the game's findStandSpot)
//   heightAt(area, x, z, y?)        the floor there: the highest one you could step onto from y, or the land without y.
//                                   null when there is none
//   blocked(area, x, y, z, opts?)   the box or 'rock' a body standing there would be inside, or null
//   hidden(area, a, b)              true when walls or land stand between two points (line of sight, for S23)
//   step(area, from, to)            may a body go from one point to the other in one small move? null, or why not
//   ladder(area, from, to)          true when that is a ladder, trapdoor, grate or hole you can use from there
//   way(area, from, to)             the same for holes, stairs and doors on the island maps, and boats inside an area:
//                                   the jump { a, b, oneWay?, boat? } or null (boat: 'hunt' or 'home', Captain Seahorse's)
//   ride(area, from, to)            the turtle or mine cart that could be carrying someone there: { name, speed } or null
//   trip(area, to, pos)             the way from that spot to another area: { to, arrive, level?, helmet? }, or null.
//                                   arrive is a clear spot { x, y, z, yaw } there
//   inSafeZone(area, x, z)          the protection zone or the map's safe zone there, or null
//   creatureSpawns(area)            [{ name, x, z, ... }] from the map (for S21)

import path from 'node:path';
import { GAME_PAGE } from '../../shared/game-modules.mjs';
import { AREAS, swimZones } from './areas.mjs';
import { inSpot, PIER, trips, ways } from './ways.mjs';

// Things a player may have cut down or picked in the game while the server still has them, so moving through them is allowed.
const BODY = [0.1, 0.5, 1];   // metres above the feet
export const SOFT = new Set(['trunk', 'bush', 'rock', 'prop', 'berry', 'drawbridge']);
const PRESSED = 0.1, THIN = 0.15;          // half the body's radius: positions arrive rounded and a few times a second, so corners get cut
const BEND = 0.25;          // metres: how far a jump or a step up can be from the straight line between two places
const LIFT = 0.2;           // metres: how far your feet may be under the top of what you stand on
const SINK = 0.6;           // how far feet may be under a floor before it counts as going through it
const ROUND = 0.02;          // metres: what rounding a place to a centimetre can shift it
const DEEP = 0.6;           // the same for how far past the edge of deep water you may be

/** the areas and the checks. game: the game's modules (loadGameModules().modules); dir: the game's folder */
export async function createWorld({ game, dir = path.dirname(GAME_PAGE), startArea = 'rookgaard', keys = Object.keys(AREAS) }) {
  if (!Object.hasOwn(AREAS, startArea)) throw new Error(`start_area "${startArea}" is not an area this server has: ${Object.keys(AREAS).join(', ')}`);
  const { MOVE } = game['app/sim/config.js'];
  const zones = game['app/game/zones.js'];
  const areas = new Map();
  for (const key of new Set([startArea, ...keys])) {
    const def = AREAS[key], a = await def.load(game, dir);
    a.world.swimZones = swimZones(def, a.meta);
    areas.set(key, { key, name: def.name, world: a.world, meta: a.meta, levels: a.world.levels || null, spawn: a.spawn, floaty: !!def.floaty, missing: a.missing || [] });
  }
  const get = (area) => { const a = areas.get(area); if (!a) throw new Error('no such area: ' + area); return a; };

  for (const a of areas.values()) Object.assign(a, ways(game, a.key, a), { trips: trips(game, a.key, a, get).filter((t) => areas.has(t.to)) });
  for (const a of areas.values()) zones.setSwimZones(a.key, a.world.swimZones, (area, x, z) => areas.has(area) && !!get(area).world.inSwimZone(x, z));
  zones.setCalmZones((area, x, z) => !!calmAt(area, x, z));

  const standSpot = (area, x, z, opts = {}) => { const s = zones.findStandSpot(get(area).world, x, z, { area, maxR: 60, ...opts }); return { x: s.x, y: s.y, z: s.z }; };

  const starts = new Map();
  function spawnPoint(area = startArea) {
    if (!starts.has(area)) { const s = get(area).spawn; starts.set(area, { ...standSpot(area, s.x, s.z, { y: s.y }), yaw: s.facing || 0 }); }
    return { ...starts.get(area) };
  }

  function heightAt(area, x, z, y) {
    const w = get(area).world;
    const h = y === undefined ? w.terrainHeight(x, z) : w.surfaceAt(x, z, y + MOVE.stepHeight).h;
    return Number.isFinite(h) ? h : null;
  }

  // The body from feet y to head: boxes you can't step onto, and cave rock. r: the body's radius.
  function solidAt(w, x, y, z, o) { for (const b of solidsAt(w, x, y, z, o)) return b; return null; }
  /** all of them: one you may pass must not hide the next one (L143) */
  function* solidsAt(w, x, y, z, { r = MOVE.radius, soft = true, step = MOVE.stepHeight, head = MOVE.height } = {}) {
    for (const b of w.near(x, z)) {
      if (b.tag === 'ceiling' || b.max[1] <= y + step || b.min[1] >= y + head - 0.02 || (!soft && SOFT.has(b.tag))) continue;
      const dx = x - Math.max(b.min[0], Math.min(x, b.max[0])), dz = z - Math.max(b.min[2], Math.min(z, b.max[2]));
      if (dx * dx + dz * dz < r * r) yield b;
    }
    const C = w.caves;
    if (C && C.inBox(x, z) && C.solid(x, y + 1, z) && C.under(x, y + 1, z)) yield 'rock';
  }
  /** opts.r: radius (0.3); opts.soft false: ignore trees, bushes, rocks and loose things (SOFT) */
  const blocked = (area, x, y, z, opts) => solidAt(get(area).world, x, y, z, opts);

  function hidden(area, a, b) {
    return game['app/sim/combat-rules.js'].hidden(get(area).world, a, b);   // the page's rule too
  }

  /** is somebody at P already in this box (or in cave rock)? P can be in several at once: the big rocks overlap (L119) */
  const inside = (w, hit, P, r = THIN) => (hit === 'rock' ? solidAt({ near: () => [], caves: w.caves }, P.x, P.y, P.z) === hit : solidAt({ near: () => [hit] }, P.x, P.y, P.z, { r, soft: false, step: MOVE.stepHeight + 0.05 }) === hit);

  /** L142: between a wall and a bush, a bank or the edge of the water the page presses you a little nearer to the wall than THIN. As
   *  long as you stay outside it, that's no way through. In a slit, with something close on the other side too, it stays forbidden */
  function pressed(w, x, y, z, o) {
    if (solidAt(w, x, y, z, { ...o, r: PRESSED })) return false;
    const sides = w.near(x, z).filter((b) => solidAt({ near: () => [b] }, x, y, z, o)).map((b) => [x - Math.max(b.min[0], Math.min(x, b.max[0])), z - Math.max(b.min[2], Math.min(z, b.max[2]))]);
    return !sides.some((p) => sides.some((q) => p[0] * q[0] + p[1] * q[1] < 0));
  }

  /** L119: stepping off a rock or a deck out at sea, or sliding along its side. The page brings you toward the shore from there, but not in a straight line */
  function offRock(w, from, to) {
    if (w.shoreDistance(from.x, from.z) < w.terrain.seaLimit && !w.isDeepWater(from.x, from.z, from.y)) return true;
    if (w.surfaceAt(from.x, from.z, from.y + 0.1).h > Math.max(w.terrainHeight(from.x, from.z), w.terrain.waterLevel ?? 0) + 0.3) return true;   // jumping off one nearer to the shore (L142)
    const r = MOVE.radius + 0.1;
    return w.near(to.x, to.z).some((b) => !SOFT.has(b.tag) && b.tag !== 'ground' && b.max[1] > to.y - 2 && b.min[1] < to.y + MOVE.height &&   // (2: over it, in the middle of a jump, L146)
      to.x > b.min[0] - r && to.x < b.max[0] + r && to.z > b.min[2] - r && to.z < b.max[2] + r);
  }

  /** in water you can swim in. Places come rounded to a centimetre, so along its edge that can be just outside */
  const swims = (w, x, z) => !!(w.inSwimZone(x, z) || w.inSwimZone(x + ROUND, z) || w.inSwimZone(x - ROUND, z) || w.inSwimZone(x, z + ROUND) || w.inSwimZone(x, z - ROUND));

  function step(area, from, to) {
    const w = get(area).world;
    const top = Math.max(from.y, to.y), low = Math.min(from.y, to.y);
    // Walls between the two points. At each spot on the way you can be a little higher or lower than on a straight line, and what you'd
    // touch at every one of those heights is in the way. Where you end up, you stand: there it is your whole body (L143)
    const len = Math.hypot(to.x - from.x, to.z - from.z), n = Math.max(1, Math.ceil(len / 0.1));
    for (let i = 1; i <= n + 1; i++) {
      const k = Math.min(1, i / n), x = from.x + (to.x - from.x) * k, z = from.z + (to.z - from.z) * k, y = from.y + (to.y - from.y) * k;
      const hi = i > n ? to.y : Math.min(top, y + BEND), lo = i > n ? to.y : Math.max(low, y - BEND);
      const o = { r: THIN, soft: false, step: MOVE.stepHeight + 0.05, head: MOVE.height - 0.3 - (hi - lo) };
      for (const hit of solidsAt(w, x, hi, z, o)) {
        // already inside it (something was built or loaded over you): let you out. Whoever is only pressed against it can go along it and
        // away from it, no nearer: they aren't inside, or everybody could walk through a wall in two steps (L142)
        if (inside(w, hit, from, PRESSED)) continue;
        if (inside(w, hit, from) ? solidAt(w, x, hi, z, { ...o, r: PRESSED }) : !pressed(w, x, hi, z, o)) return 'wall';
      }
      // over a wall you're on top of it, not with your feet in it: the page lifts you onto a step at once, and in the air it stops you (L143)
      for (const b of solidsAt(w, x, hi, z, { r: 1e-3, soft: false, step: LIFT, head: MOVE.stepHeight + 0.1 })) {
        if (b !== 'rock' && b.max[1] > from.y + LIFT && Math.min(x - b.min[0], b.max[0] - x, z - b.min[2], b.max[2] - z) > ROUND && !inside(w, b, from, 1e-3)) return 'wall';
      }
    }
    // sinking out of a cave's air into its rock, from the feet to the chest (L139). The chest alone counts for nothing, nor does a jump:
    // on a slope under a low roof the page lets you in a little, and from some low corners a jump is the way out
    const C = w.caves, deep = (p) => BODY.every((h) => C.solid(p.x, p.y + h, p.z));
    if (C && to.y < from.y && C.inBox(to.x, to.z) && deep(to) && !deep(from) && BODY.some((h) => C.under(from.x, from.y + h, from.z))) return 'wall';
    // up through a floor above you
    if (to.y - from.y > 0.3) {
      for (const b of w.near(to.x, to.z)) {
        if (SOFT.has(b.tag) || b.min[1] < from.y + 1 || b.min[1] > to.y + 1) continue;
        // a level's roof that your head is in already doesn't stop you in the page: where the land over it is lower, at the edge of the water (L142)
        if (b.tag === 'ceiling' && to.y < b.min[1] && from.y + MOVE.height > b.min[1] + 0.1 && from.x > b.min[0] && from.x < b.max[0] && from.z > b.min[2] && from.z < b.max[2]) continue;
        if (to.x > b.min[0] + THIN && to.x < b.max[0] - THIN && to.z > b.min[2] + THIN && to.z < b.max[2] - THIN) return 'ceiling';
      }
    }
    // down through the floor or the land
    const f = w.surfaceAt(to.x, to.z, top + 0.1);
    // (the page lets you in under a flight of stairs from behind: whoever was lower than it before didn't fall through it, L142)
    const R = f.src && f.src.kind === 'ramp' ? f.src : null, into = (v, k) => Math.max(R.min[k], Math.min(v, R.max[k]));
    const behind = R && w.rampHeight(R, into(from.x, 0), into(from.z, 2)) - from.y > SINK;
    if (f.h - to.y > SINK && !behind && !(f.src && SOFT.has(f.src.tag))) return 'floor';
    // out into deep water where you can't swim
    if (w.terrain && w.shoreDistance(to.x, to.z) < w.terrain.seaLimit - DEEP && w.isDeepWater(to.x, to.z, to.y) && !swims(w, to.x, to.z) &&
      !(w.isUnder && w.isUnder(to.x, to.z, to.y + 0.5)) && w.shoreDistance(to.x, to.z) < w.shoreDistance(from.x, from.z) - 0.02 &&
      !offRock(w, from, to) && !(to.y > w.terrain.waterLevel + 0.2 && swims(w, from.x, from.z))) return 'water';   // (a jump over the ropes: in the air the page only drifts you back)
    return null;
  }

  // The game's levelWay / changeFloor / floorSpot: from within 1.7 m of a ladder (3 here: you may have run on a metre since your last message, L146) you land within 3 tiles of it, one floor on.
  function ladder(area, from, to) {
    const LV = get(area).levels;
    if (!LV) return false;
    for (const t of LV.trans) {
      if (t.type !== 'use-up' && t.type !== 'use-down') continue;
      if (Math.abs(from.y - t.y) > 2 || Math.hypot(from.x - t.x, from.z - t.zz) > 3) continue;
      const z = t.type === 'use-up' ? t.z - 1 : t.z + 1, dy = to.y - LV.fy(z);
      if (Math.abs(to.x - t.x) > 3.6 * LV.T || Math.abs(to.z - t.zz) > 4.6 * LV.T) continue;
      if (z === 7 ? dy < -1.4 || dy > 4.3 : Math.abs(dy) > 1) continue;
      const h = heightAt(area, to.x, to.z, to.y);
      if (h !== null && to.y - h < 0.6 && !blocked(area, to.x, to.y, to.z, { r: THIN, soft: false })) return true;
    }
    return false;
  }

  // Only the two spots count: the game itself sometimes puts you down against a wall (the entrance of Lootalulu's mine).
  const way = (area, from, to) => get(area).jumps.find(({ a, b, oneWay }) => (inSpot(a, from) && inSpot(b, to)) || (!oneWay && inSpot(b, from) && inSpot(a, to))) ?? null;

  function ride(area, from, to) {
    for (const r of get(area).rides) if (r.near(from) && r.near(to)) return { name: r.name, speed: r.speed(to) };
    return null;
  }

  /** where to get off for someone whose line broke on a ride (L141): the nearest turtle's pier out at sea, or beside a mine cart's
   *  rails where its tunnel is too low to stand in. null: not on a ride, or nowhere near. to: the pier the turtle was taking them to (M46) */
  function offRide(area, p, to = null) {
    const { rides, world: w } = get(area), on = rides.filter((r) => r.near(p)), piers = on.flatMap((r) => r.piers || []);
    if (!on.length) return null;
    if (piers.length) {
      const [near] = piers.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), q = (to && get(area).rides.flatMap((r) => r.piers || []).find((a) => Math.hypot(a.x - to.x, a.z - to.z) < 1)) || near;
      return { ...standSpot(area, q.x, q.z, { y: q.y }), yaw: q.facing || 0 };
    }
    const inCave = !!(w.caves && w.caves.inBox(p.x, p.z, 0.5) && w.caves.under(p.x, p.y + 0.6, p.z));
    const s = standSpot(area, p.x, p.z, { y: p.y + 0.2, keepY: true, allowRoof: true, inCave, maxR: 12 });
    return Math.abs(s.y - p.y) < 3 && !blocked(area, s.x, s.y, s.z, { soft: false, r: 0.15 }) ? { ...s, yaw: p.yaw || 0 } : null;
  }

  /** M46: the turtle's pier somebody is at, and the one it swims to from there: { at, to } or null */
  function pierAt(area, p) {
    let best = null, d = PIER;
    for (const { piers } of get(area).rides) for (const [i, q] of (piers || []).entries()) { const e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d) { d = e; best = { at: q, to: piers[1 - i] }; } }
    return best;
  }

  function trip(area, to, pos) {
    const t = get(area).trips.find((q) => q.to === to && q.at(pos));
    if (!t) return null;
    const s = t.arrive();
    return { ...t, arrive: s ? { ...standSpot(to, s.x, s.z, { y: s.y }), yaw: s.yaw } : spawnPoint(to) };
  }

  /** the box round a zone: every creature awake asks for the zones it's in twice a tick */
  const boxes = new WeakMap();
  function boxOf(q) {
    let b = boxes.get(q);
    if (!b) { const xs = q.poly.map((p) => p[0]), zs = q.poly.map((p) => p[1]); boxes.set(q, b = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]); }
    return b;
  }

  /** the map's own safe zones: no wild creatures, and no fights between players who aren't in a party together */
  function calmAt(area, x, z) {
    for (const q of (areas.has(area) && get(area).meta.safeAreas) || []) {
      if (!q.poly) { if (Math.hypot(x - q.x, z - q.z) < q.r) return q; continue; }
      const b = boxOf(q);
      if (x < b[0] || z < b[1] || x > b[2] || z > b[3]) continue;
      let inside = false;
      for (let i = 0, j = q.poly.length - 1; i < q.poly.length; j = i++) {
        const [ax, az] = q.poly[i], [bx, bz] = q.poly[j];
        if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
      }
      if (inside) return q;
    }
    return null;
  }

  return {
    startArea, areas, has: (area) => areas.has(area), get, spawnPoint, standSpot, heightAt, blocked, hidden, step, ladder, way, ride, offRide, pierAt, trip,
    inSafeZone: (area, x, z) => zones.inSafeZone(area, x, z) || calmAt(area, x, z),
    creatureSpawns: (area) => get(area).meta.spawns || [],
  };
}

export async function start(ctx) {
  const t = performance.now();
  const startArea = (ctx.config && ctx.config.world && ctx.config.world.start_area) || 'rookgaard';
  ctx.world = await createWorld({ game: ctx.game, dir: ctx.gameDir, startArea, keys: ctx.onlyAreas });
  ctx.log.info(`world built: ${[...ctx.world.areas.values()].map((a) => a.name).join(', ')} (${Math.round(performance.now() - t)} ms)`);
  for (const a of ctx.world.areas.values()) if (a.missing.length) ctx.log.warn(`${a.name}: these models are missing, so players can walk through them: ${a.missing.join(', ')}`);
}
