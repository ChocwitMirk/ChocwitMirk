// What creatures ask the world all the time, answered faster (L74): how high is the ground here, does something solid stand here, is this
// water. The answers are the game's own (World in app/sim/world.js), to the last decimal: test/lighter-creatures.test.mjs asks both.
// If World's surfaceAt, terrainHeight, _hf, waterAt or isDeepWater change, change these too.
//
// The game looks through every box in a 6 m square and every ramp of the map, and works out the slope each time. Here each square metre
// keeps a list of what is over or under it. Heights are read from the boxes themselves, since the game moves some of them (a gate that
// opens, a tree that is felled). A box or ramp that comes or goes always empties the world's own `_grid`, and that empties these lists.

const MOST = 20000;     // square metres remembered in a map; then it starts afresh
const EDGE = 0.1;       // metres: what reaches so far into a square counts as in it
const NONE = [];

export class CreatureGround {
  constructor(world) { this.world = world; this.cells = new Map(); this.grid = null; }

  /** can this world be read this way? (tests use simple stand-ins) */
  static fits(w) {
    return !!w && Array.isArray(w.boxes) && Array.isArray(w.ramps) && typeof w._buildGrid === 'function' && !['surfaceAt', 'near', 'terrainHeight', '_hf', 'waterAt', 'isDeepWater', 'shoreDistance'].some((k) => Object.hasOwn(w, k));
  }

  /** what is over or under this square metre, in the game's order: { all, floors: all but ceilings, ramps } */
  cell(i, j) {
    const w = this.world;
    if (this.grid !== w._grid || !this.grid) {
      if (!w._grid) w._buildGrid();
      this.grid = w._grid; this.cells.clear();
    }
    const k = i * 100003 + j;
    let c = this.cells.get(k);
    if (c) return c;
    const here = (b) => b.max[0] >= i - EDGE && b.min[0] <= i + 1 + EDGE && b.max[2] >= j - EDGE && b.min[2] <= j + 1 + EDGE;
    const all = w.near(i + 0.5, j + 0.5).filter(here), ramps = w.ramps.filter(here);
    c = { all: all.length ? all : NONE, floors: all.some((b) => b.tag === 'ceiling') ? all.filter((b) => b.tag !== 'ceiling') : all.length ? all : NONE, ramps: ramps.length ? ramps : NONE };
    if (this.cells.size >= MOST) this.cells.clear();
    this.cells.set(k, c);
    return c;
  }

  /** World._hf without the slope */
  land(t, x, z) {
    const n = t.n, fx = (x - t.x0) / t.cs, fz = (z - t.z0) / t.cs;
    const i = Math.max(0, Math.min(n - 2, Math.floor(fx))), j = Math.max(0, Math.min(n - 2, Math.floor(fz)));
    const a = Math.max(0, Math.min(1, fx - i)), b = Math.max(0, Math.min(1, fz - j)), H = t.heights, k = j * n + i;
    return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + n] * (1 - a) + H[k + n + 1] * a) * b;
  }
  hole(x, z) { const w = this.world; return !!(w.holes && w.holes.size && w.holeAt(x, z)) || !!(w.caves && w.caves.holeAt(x, z)); }
  /** World.terrainHeight */
  terrain(x, z) {
    const w = this.world, t = w.terrain;
    if (!t || !t.heights) return w.terrainHeight(x, z);
    return this.hole(x, z) ? -Infinity : this.land(t, x, z);
  }
  /** World.surfaceAt(x, z, maxY).h */
  height(x, z, maxY) {
    const w = this.world, c = this.cell(Math.floor(x), Math.floor(z));
    let best = -Infinity;
    for (const b of c.floors) {
      const h = b.max[1];
      if (h <= maxY && h > best && x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2]) best = h;
    }
    for (const r of c.ramps) {
      if (x < r.min[0] || x > r.max[0] || z < r.min[2] || z > r.max[2]) continue;
      const h = w.rampHeight(r, x, z);
      if (h <= maxY && h > best) best = h;
    }
    if (w.terrain) { const h = this.terrain(x, z); if (h <= maxY && h > best) best = h; }
    if (w.caves) { const h = w.caves.floorBelow(x, z, maxY); if (h !== null && h <= maxY && h > best) best = h; }
    return best;
  }
  /** CreatureSim.solidAt */
  solid(x, z, y) {
    for (const b of this.cell(Math.floor(x), Math.floor(z)).all) {
      if (x < b.min[0] || x > b.max[0] || z < b.min[2] || z > b.max[2]) continue;
      if (b.min[1] < y + 1.2 && b.max[1] > y + 0.35) return b;
    }
    return null;
  }
  /** nothing at a body's height anywhere in this rectangle. False can also mean it is too big to look through */
  open(x0, z0, x1, z1, y) {
    const i0 = Math.floor(x0), i1 = Math.floor(x1), j0 = Math.floor(z0), j1 = Math.floor(z1);
    if (i1 - i0 > 2 || j1 - j0 > 2) return false;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const b of this.cell(i, j).all) {
      if (b.max[0] >= x0 && b.min[0] <= x1 && b.max[2] >= z0 && b.min[2] <= z1 && b.min[1] < y + 1.2 && b.max[1] > y + 0.35) return false;
    }
    return true;
  }
  /** surely no water here, whatever is dug or built: most of the land is */
  dry(x, z) {
    const t = this.world.terrain;
    if (!t || !t.heights || (t.ponds && t.ponds.length)) return false;
    const h = this.land(t, x, z);
    // the second half is the ground lying above the sea; where it has a hole, only the game's own way knows
    return (h - t.waterLevel) * 2 >= t.seaLimit && h >= t.waterLevel - 0.02 && !this.hole(x, z);
  }
}

/** Everything the game and the server ever note about a creature, from the start and in one order. Without this each creature became a
 *  slow kind of object (a lookup table) as its notes were added one by one, and the thinking reads dozens of them for each creature, each
 *  tick. Written out on purpose: added in a loop they'd make the slow kind again. The game fills in the numbers (0.5) right away. */
const U = undefined;
export const newCreature = () => ({
  actions: {},
  kind: U, type: U, def: U, hp: 0.5, maxHp: 0.5, atkT: 0.5, spellT: 0.5, defT: 0.5, voiceT: 0.5, bite: 0.5,
  say: U, dead: U, oneBlow: U, flee: 0.5, kx: 0.5, kz: 0.5, flinch: 0.5, x: 0.5, y: 0.5, z: 0.5, home: U, origin: U, yaw: 0.5, goal: U,
  wait: 0.5, speed: 0.5, phase: 0.5, t: 0.5, radius: 0.5, height: U, flyS: U, model: U, nid: U, slot: U,
  hpSeen: U, calmT: U, want: U, run: U, aggro: U, trail: U, shoreT: U, shoreV: U, dryG: U, homeMiss: U, wayHome: U, lookT: U, turnV: U, stuckT: U, stuckN: U,
  bestD: U, freeT: U, bumped: U, slideSide: U, slideT: U, detour: U, lastDetour: U, giveUp: U, huntX: U, huntZ: U, alertUntil: U, hurtUntil: U,
  alongSide: U, alongT: U, caught: U, wayOut: U, yourWay: U, search: U,
  cur: U, onceT: U, onceN: U, onceName: U, onceDur: U, pending: U, fall: U, down: U, air: U, rag: U, deadT: U, rollDir: U, procDie: U,
  blocked: U, loot: U, lootWait: U, gone: U, removeMe: U,
  stunUntil: U, stunStars: U, slowUntil: U, slowMul: U, drunkUntil: U, polyUntil: U, poly: U, burn: U, burnBy: U, provoked: U, huntPet: U,
  youHit: U, ownerHitT: U, mouthOpen: U, speedMul: U,
  friend: U, friendUntil: U, pet: U, petRec: U, petTarget: U, petSic: U, owner: U, tag: U, raid: U, objective: U, persistent: U, asleep: U,
  ridden: U, carried: U, mirror: U, adventurer: U, npc: U, bar: U, turn: U, rested: 0,
});
