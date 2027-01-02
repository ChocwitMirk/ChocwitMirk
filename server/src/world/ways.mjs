// Getting around other than on foot (S36): the holes, ladders, stairs and doors of the World Editor's maps, boats, the riding
// turtles and mine carts inside an area, and the ways from one area to another. The distances are the game's own, plus room
// for the metre or so someone walks between two messages.
//
//   ways(game, key, area)       { jumps, rides }: jumps [{ a, b }] take you from spot a to spot b in one go;
//                               rides [{ name, speed, near(p), piers? }] move you faster than you walk, or over water
//   trips(game, key, area, get) [{ to, at(p), arrive(), level?, helmet? }]: from this area to another

const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
/** a spot: within r metres and dy up or down */
const spot = (x, y, z, r, dy) => ({ x, y, z, r, dy });
export const inSpot = (s, p) => flat(s, p) <= s.r && Math.abs(p.y - s.y) <= s.dy;

// CAPTAIN_SPOTS in the game's main script (it can't run without a screen): where Captain Seahorse stands on the old Home
// Island and where he sets you down. test/areas.test.mjs fails if the game's numbers change.
export const CAPTAIN = { x: 42.5, z: -22.6, arrive: { x: 38.4, z: -16, facing: -Math.PI / 2 } };
export const CROSSING_Z = -235;          // north of this line is the small starter island, south of it the Hunting Island
const LEAVE_LEVEL = 10;           // the captain takes you to Lootalulu from this level, as one of LEAVE_CLASSES (the game's main script)
const LEAVE_CLASSES = new Set(['none', 'knight', 'paladin', 'sorcerer', 'druid']);
/** one of their classes is high enough (readyToLeave in the game's main script) */
export const mayLeave = (game, character) => {
  const { levelFor } = game['app/game/inventory.js'], all = character.data?.inv?.legends || {};
  return Object.keys(all).some((k) => LEAVE_CLASSES.has(k) && levelFor(all[k]?.exp || 0) >= LEAVE_LEVEL);
};
const CART_SPEED = 21, CART_SEAT = 0.45;
export const PIER = 14;                  // metres round a pier where you climb on or off the turtle

/** L241: where a cave goes on past its stairs to right under its mouth, as the dragons' does, you come out there too (updateCaveWays in the page):
 *  the highest floor within 5 m of the mouth and 1.8 to 4.2 m below it. Most mouths have only rock there: null */
function underMouth(w, [x, z, y]) {
  let best = null;
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    if (Math.hypot(i, j) > 4.5) continue;
    const f = w.caves.floorBelow(x + i, z + j, y - 0.7, 4.2);
    if (Number.isFinite(f) && y - f > 1.8 && y - f < 4.2 && w.caves.under(x + i, f + 0.65, z + j) && !(best && best.y >= f)) best = { x: x + i, y: f, z: z + j };
  }
  return best;
}

export function ways(game, key, area) {
  const { world: w, meta: M } = area, jumps = [], rides = [];

  // holes, ladders, grates and stairs (placeCaveWays, travelWay)
  const { CAVE_WAYS } = game['app/view/landmarks.js'];
  const list = [...(M.caveWays || [])];
  for (const [x, z, y, id, , yaw] of M.caveProps || []) {
    if (CAVE_WAYS[id]?.role === 'in' && !list.some((q) => q.a?.[0] === x && q.a?.[1] === z)) list.push({ a: [x, z, y, id, yaw] });
  }
  for (const { a, b: exit } of list) {
    if (!Array.isArray(a) || CAVE_WAYS[a[3]]?.role !== 'in') continue;
    let b = exit;
    if (!b && w.caves?.box) {           // no exit placed: the cave floor right below
      const [x, z, y] = a, floor = w.caves.floorBelow(x, z, y - 0.7, Math.max(0, y - w.caves.box.min[1] + 1));
      if (Number.isFinite(floor) && w.caves.under(x, floor + 0.65, z)) b = [x, z, floor];
    }
    if (!b || (exit && CAVE_WAYS[b[3]]?.role !== 'out')) continue;
    // (the page takes you down from 2.8 m into a cave's mouth, and the server hears where you were a moment before: more on a mount under a haste spell, L146. The same at the top of the stairs up)
    jumps.push({ a: spot(a[0], a[2], a[1], 4.6, 3), b: spot(b[0], b[2], b[1], 4, 3) });
    const end = CAVE_WAYS[a[3]].way === 'walk' && w.caves?.box && Math.hypot(a[0] - b[0], a[1] - b[1]) > 8 && underMouth(w, a);
    if (end) jumps.push({ oneWay: true, a: spot(end.x, end.y, end.z, 5, 2.6), b: spot(a[0], a[2], a[1], 4.6, 3) });
  }

  // doorways: pairs with the same link; you come out 1.5 m in front of the other door
  for (const [a, b] of pairs(M.doorways)) jumps.push({ a: spot(a.x, a.y, a.z, 2.4, 2), b: spot(b.x, b.y, b.z, 2.6, 2) });

  // boats inside the area
  for (const [a, b] of pairs(M.ferries)) {
    jumps.push({ a: spot(a.x, a.y, a.z, 4.2, 3), b: spot(b.x, b.y, b.z, 6, 3) });
    if (!a.ride) continue;
    // a turtle that swims there with you on its back: along the water between the two piers, or near either (you can climb on from under the water, L146)
    const speed = (a.ride.scale || 4) >= 6 ? 8 : 5, direct = flat(a, b);
    const reach = (p) => Math.min(flat(p, a), flat(p, b));
    rides.push({
      name: 'turtle', piers: [a, b], speed: (p) => (reach(p) < PIER ? 14 : speed * 1.25),
      near: (p) => p.y > -2.6 && p.y < 7 && (reach(p) < PIER || (flat(p, a) + flat(p, b) < direct + 250 && w.terrainHeight(p.x, p.z) < -0.2)),
    });
  }

  if (key === 'island') {
    // Captain Seahorse's boat between the starter island and the Hunting Island
    const { HUNT_PORT: H } = game['app/sim/island.js'], [x, z] = w.planT(CAPTAIN.arrive.x, CAPTAIN.arrive.z);
    const there = { ...H.arrive, y: w.surfaceAt(H.arrive.x, H.arrive.z, 3).h }, helm = { ...H.helm, y: H.boat.top }, back = { x, z, y: w.surfaceAt(x, z, 3).h };
    for (const c of captains(w, M)) jumps.push({ oneWay: true, boat: 'hunt', a: spot(c.x, c.y, c.z, 9.5, 3), b: spot(there.x, there.y, there.z, 6, 3) });
    jumps.push({ oneWay: true, boat: 'home', a: spot(helm.x, helm.y, helm.z, 9.5, 3), b: spot(back.x, back.y, back.z, 6, 3) });
  }

  // mine carts: along the rails, sitting a little above them
  for (const t of M.cartTracks || []) {
    const box = [0, 1, 2].map((i) => [Math.min(...t.pts.map((p) => p[i])) - 3, Math.max(...t.pts.map((p) => p[i])) + 3]);
    rides.push({
      name: 'cart', speed: () => CART_SPEED * 1.1,
      near: (p) => [p.x, p.y, p.z].every((v, i) => v >= box[i][0] && v <= box[i][1]) && toLine(t.pts, p.x, p.y - CART_SEAT, p.z) < 2.2,
    });
  }
  return { jumps, rides };
}

function pairs(list) {
  const by = new Map();
  for (const d of list || []) by.set(d.link, [...(by.get(d.link) || []), d]);
  return [...by.values()].filter((p) => p.length === 2);
}

/** Captain Seahorse on the starter island: at the helm when his boat is there, else where the map puts him (spawnAreaNpcs in the main script) */
function captains(w, M) {
  const [x, z] = w.planT(CAPTAIN.x, CAPTAIN.z), placed = (M.npcSpawns || []).filter((n) => n.npc === 'Captain Seahorse' && n.z < CROSSING_Z);
  const deck = w.boxes.find((b) => b.tag === 'boat' && x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2]);
  if (deck) return [{ x, z, y: deck.max[1] }];
  return (placed.length ? placed : [{ x, z }]).map((c) => ({ x: c.x, z: c.z, y: w.surfaceAt(c.x, c.z, 6).h }));
}

/** how far a point is from a line of [x, y, z] points */
function toLine(pts, x, y, z) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], d = [0, 1, 2].map((k) => pts[i][k] - a[k]), v = [x - a[0], y - a[1], z - a[2]];
    const t = Math.max(0, Math.min(1, (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1)));
    best = Math.min(best, Math.hypot(v[0] - d[0] * t, v[1] - d[1] * t, v[2] - d[2] * t));
  }
  return best;
}

export function trips(game, key, area, get) {
  const { world: w, meta: M } = area, out = [];
  /** where a ship from here docks (harborFor in the main script) */
  const harbor = (to) => () => {
    const H = get(to).meta.harbors || [], h = H.find((q) => q.from === key) || H.find((q) => q.from === 'any') || H[0];
    return h ? { x: h.x, y: h.y + 0.1, z: h.z, yaw: h.facing } : null;
  };
  for (const s of M.sails || []) out.push({ to: s.area, at: (p) => inSpot(spot(s.x, s.y, s.z, 4.5, 3), p), arrive: harbor(s.area) });
  if (key === 'island') {
    const spots = captains(w, M).map((c) => spot(c.x, c.y, c.z, 7, 3));
    out.push({ to: 'lootalulu', level: LEAVE_LEVEL, at: (p) => spots.some((s) => inSpot(s, p)), arrive: harbor('lootalulu') });
  }
  // diving with the helmet of the deep (spotsFor and spotAt in app/game/diving.js)
  if (key !== 'underwater') {
    const { HOME_DIVE_AREA, diveReach } = game['app/game/diving.js'];
    const marked = M.diveAreas || [], spots = marked.length ? marked : key === 'island' ? [HOME_DIVE_AREA] : [];
    for (const s of spots) {
      const r = diveReach(w, s);
      out.push({
        to: 'underwater', helmet: true, arrive: () => null,
        at: (p) => flat(p, s) < r + 2 && p.y > w.waterLevel - 3 && w.terrainHeight(p.x, p.z) <= w.waterLevel + 0.6 && !(w.isUnder && w.isUnder(p.x, p.z, p.y + 0.5)),
      });
    }
  }
  return out;
}
