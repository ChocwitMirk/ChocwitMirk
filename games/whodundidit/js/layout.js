// Blackthorn Manor as plain data. No Three.js here: the browser renderer, the match
// rules, the bots, the online server and the tests all read this one description.

export const BOUNDS = { x: 16.65, z: 12.65 };
export const PLAYER_RADIUS = 0.27;
export const START = [[0, 10.7], [-0.9, 9.6], [0.9, 9.6], [-0.9, 8.4], [0.9, 8.4], [0, 8.9]];

export const ROOMS = [
  { name: 'Library', x1: -17, x2: -3.1, z1: -13, z2: -4.2, wall: 0x4d6552, floor: ['wood', '#9b7552', '#a98560'], door: -8.5, map: '#84947e', label: [-7, -5.4], short: 'Library', wing: 'west' },
  { name: 'Billiard Room', x1: -17, x2: -3.1, z1: -4.2, z2: 4.1, wall: 0x2f5b55, floor: ['wood', '#7d5639', '#946d49'], door: 0, map: '#4c756b', label: [-6.2, 2.2], short: 'Billiard', wing: 'west' },
  { name: 'Study', x1: -17, x2: -10.1, z1: 4.1, z2: 13, wall: 0x845d4a, floor: ['wood', '#8c6748', '#a07a58'], map: '#9e775d', label: [-13.4, 10.6], short: 'Study', wing: 'west' },
  { name: 'Drawing Room', x1: -10.1, x2: -3.1, z1: 4.1, z2: 13, wall: 0x875b60, floor: ['wood', '#b08a62', '#9d7856'], door: 8.5, map: '#946e75', label: [-6.6, 8.6], short: 'Drawing', wing: 'west' },
  { name: 'Conservatory', x1: -3.1, x2: 3.1, z1: -13, z2: -7.2, wall: 0x6f8c72, floor: ['tile', '#b9bfa6', '#6f8c7c'], map: '#91a893', label: [0, -8.2], short: 'Conserv.', wing: 'north' },
  { name: 'Grand Gallery', x1: -3.1, x2: 3.1, z1: -7.2, z2: 7.2, wall: 0x937c63, floor: ['tile', '#c2b69c', '#6f746c'], map: '#9c9279', label: [0, 0], short: 'Gallery', wing: 'centre' },
  { name: 'Entrance Hall', x1: -3.1, x2: 3.1, z1: 7.2, z2: 13, wall: 0x9b876b, floor: ['tile', '#c2b69c', '#6f746c'], map: '#9c9279', label: [0, 9.6], short: 'Entry', wing: 'centre' },
  { name: 'Kitchen', x1: 3.1, x2: 17, z1: -13, z2: -4.2, wall: 0x8b8d79, floor: ['tile', '#c0bfab', '#8a9385'], door: -8.5, map: '#9fa893', label: [8.2, -5.4], short: 'Kitchen', wing: 'east' },
  { name: 'Dining Room', x1: 3.1, x2: 17, z1: -4.2, z2: 4.1, wall: 0x8e514d, floor: ['wood', '#a47954', '#b78f66'], door: 0, map: '#a16d63', label: [7, 3.2], short: 'Dining', wing: 'east' },
  { name: 'Ballroom', x1: 3.1, x2: 17, z1: 4.1, z2: 13, wall: 0x5a7080, floor: ['wood', '#b69b6d', '#c4ad7e'], door: 8.5, map: '#7896a4', label: [9.7, 9.4], short: 'Ballroom', wing: 'east' },
];
export const roomOf = (x, z) => ROOMS.find(r => x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2)?.name || 'Manor Grounds';
// Rooms a killer could use, or a card could seal. The hall and gallery stay open so nobody is cut off.
export const CASE_ROOMS = ['Library', 'Billiard Room', 'Study', 'Drawing Room', 'Conservatory', 'Kitchen', 'Dining Room', 'Ballroom'];

// [x1, z1, x2, z2, colour, doorway centres, height]
export const WALLS = [
  [-17, -13, 17, -13, 0x5f6a5c, [], 2.7],
  [-17, 13, 17, 13, 0x6b6a59, [0]],
  [-17, -13, -17, 13, 0x6b6a59, []],
  [17, -13, 17, 13, 0x6b6a59, []],
  ...ROOMS.filter(r => r.door !== undefined).map(r => {
    const x = r.x2 === -3.1 ? -3.1 : 3.1;
    return [x, r.z1, x, r.z2, r.wall, [r.door]];
  }),
  [-3.1, -7.2, 3.1, -7.2, 0x66836d, [0]],
  [-3.1, 7.2, 3.1, 7.2, 0x937c63, [0]],
  [-17, -4.2, -3.1, -4.2, 0x4d6552, []],
  [-17, 4.1, -3.1, 4.1, 0x2f5b55, []],
  [-10.1, 4.1, -10.1, 13, 0x845d4a, [8.5]],
  [3.1, -4.2, 17, -4.2, 0x8b8d79, []],
  [3.1, 4.1, 17, 4.1, 0x8e514d, []],
];
export const DOOR_HALF = 1.02;
export function wallSegments([x1, z1, x2, z2, , doors = []]) {
  const vertical = Math.abs(x1 - x2) < 0.01;
  const lo = vertical ? Math.min(z1, z2) : Math.min(x1, x2);
  const hi = vertical ? Math.max(z1, z2) : Math.max(x1, x2);
  const segs = [];
  let start = lo;
  for (const d of [...doors].sort((a, b) => a - b)) {
    if (d - DOOR_HALF > start) segs.push([start, d - DOOR_HALF]);
    start = d + DOOR_HALF;
  }
  if (start < hi) segs.push([start, hi]);
  return { vertical, line: vertical ? x1 : z1, segs };
}

const R = Math.PI / 2, wood = 0x62402d;
// t: builder in world.js. w/d: footprint before rotation. solid:false means no collision.
const f = (t, x, z, w, d, rot = 0, o = {}) => ({ t, x, z, w, d, rot, ...o });
export const FURNITURE = [
  // Library
  f('rug', -10, -8.5, 7.7, 4.9, 0, { c: 0x4f6b52, solid: false }),
  f('bookcase', -12.9, -12.5, 6.8, 0.65), f('bookcase', -16.5, -8.3, 6, 0.65, R),
  f('desk', -11.9, -8.3, 2.1, 1.1, 0, { decor: 'books' }), f('chair', -11.9, -9.5, 0.68, 0.68, 0, { c: 0x6d5d3f }),
  f('couch', -8.7, -11.7, 2.8, 1.15, 0, { c: 0x47684f }), f('lamp', -6.9, -12.1, 0.4, 0.4),
  f('secret', -5.7, -12.55, 1.5, 0.5), f('plant', -4.1, -12.1, 0.55, 0.55), f('globe', -15.6, -5.2, 0.7, 0.7),
  f('armchair', -5.0, -6.2, 0.95, 0.95, -R, { c: 0x47684f }),
  // Billiard room
  f('rug', -10.8, -0.4, 8.1, 5.6, 0, { c: 0x2c4a3f, solid: false }), f('billiard', -11.1, -0.1, 4, 2),
  f('cabinet', -16.4, 0.3, 3, 0.74, R, { decor: 'bottles' }), f('couch', -10, 3.25, 2.8, 1.15, Math.PI, { c: 0x3b5e56 }),
  f('lamp', -15.7, -3, 0.4, 0.4), f('plant', -4.4, 3.25, 0.55, 0.55), f('cuerack', -7.2, -3.85, 1.4, 0.3),
  // Study
  f('rug', -13.55, 8.6, 4.6, 5.8, 0, { c: 0x8a4f3c, solid: false }), f('desk', -14.2, 6.2, 2.6, 1.25, 0, { decor: 'papers' }),
  f('chair', -14.2, 5.12, 0.68, 0.68, 0, { c: 0x884e39 }), f('bookcase', -16.5, 9, 3.6, 0.65, R),
  f('fireplace', -14, 12.5, 2.3, 0.85, Math.PI), f('lamp', -11.1, 12.2, 0.4, 0.4), f('safe', -10.8, 5.0, 0.8, 0.8),
  // Drawing room
  f('rug', -6.6, 8.7, 4.2, 4.8, 0, { c: 0x7a5264, solid: false }), f('couch', -7.4, 5, 2.8, 1.15, 0, { c: 0x8a5a58 }),
  f('chair', -8.8, 10.8, 0.68, 0.68, R, { c: 0x8a5a58 }), f('table', -6.7, 10.9, 1.7, 0.83, 0, { decor: 'tea' }),
  f('plant', -4, 12, 0.55, 0.55), f('secret', -4.6, 4.42, 1.4, 0.4), f('lamp', -9.5, 12.2, 0.4, 0.4),
  // Conservatory
  f('rug', 0, -10.4, 2.15, 3.4, 0, { c: 0x5a7a5f, solid: false }),
  ...[-2.45, 2.45].flatMap(x => [-10.4, -11.4, -12.3].map((z, i) => f('plant', x, z, 0.5, 0.5, 0, { s: 0.95 + (i % 2) * 0.2 }))),
  f('table', 0, -12.15, 1.5, 0.85, 0, { c: 0x68866d, decor: 'pots' }), f('chair', 0, -11.1, 0.68, 0.68, Math.PI, { c: 0x87976f }),
  // Gallery and hall
  f('rug', 0, 0, 2.65, 10.6, 0, { c: 0x7e3b36, solid: false }), f('rug', 0, 10.2, 3.6, 4.2, 0, { c: 0x7e3b36, solid: false }),
  f('stairs', -2.33, 3.6, 1.26, 3.4), f('outline', 0.5, 5.7, 1, 1, 0, { solid: false }),
  f('plant', -2.55, 6.6, 0.4, 0.4, 0, { s: 0.7 }), f('plant', 2.55, 6.6, 0.4, 0.4, 0, { s: 0.7 }),
  f('plant', -2.55, -5.2, 0.4, 0.4, 0, { s: 0.7 }), f('plant', 2.55, -5.2, 0.4, 0.4, 0, { s: 0.7 }),
  f('clock', 2.72, 3.4, 0.62, 0.45, -R), f('armour', 2.6, -2.5, 0.6, 0.6, -R), f('armour', -2.6, -2.5, 0.6, 0.6, R),
  f('cabinet', -2.62, 10.75, 1.75, 0.62, R, { decor: 'candles' }), f('cabinet', 2.62, 10.75, 1.75, 0.62, -R, { decor: 'candles' }),
  f('lamp', -2.65, 12.3, 0.4, 0.4), f('lamp', 2.65, 12.3, 0.4, 0.4), f('frontdoor', 0, 13, 2.04, 0.26),
  // Kitchen
  ...[5, 7, 9, 11, 13, 15].map(x => f('cabinet', x, -12.43, 1.94, 0.87, 0, { c: 0x5f7a6c, decor: x === 9 ? 'sink' : 'kitchen' })),
  f('cabinet', 16.35, -9.4, 4.6, 0.93, -R, { c: 0x5f7a6c }), f('table', 10.2, -8.8, 4.8, 1.85, 0, { c: 0xc5b39a, decor: 'food' }),
  f('stove', 14.95, -5.25, 2.6, 0.94, Math.PI), f('barrel', 4, -12.1, 0.75, 0.75), f('barrel', 4, -5.0, 0.75, 0.75), f('crate', 5, -4.85, 0.8, 0.8),
  // Dining room
  f('rug', 10.6, -0.1, 9.1, 5.4, 0, { c: 0x74403b, solid: false }), f('table', 10.8, 0, 5.35, 2.1, 0, { c: 0x6a3c2c, decor: 'dinner' }),
  ...[8.8, 10.8, 12.8].flatMap(x => [f('chair', x, -1.74, 0.68, 0.68, 0, { c: 0x8d4a45 }), f('chair', x, 1.74, 0.68, 0.68, Math.PI, { c: 0x8d4a45 })]),
  f('chair', 7.5, 0, 0.68, 0.68, R, { c: 0x8d4a45 }), f('chair', 14.2, 0, 0.68, 0.68, -R, { c: 0x8d4a45 }),
  f('cabinet', 16.4, 0, 4, 0.63, -R, { decor: 'silver' }), f('lamp', 4.1, 3.4, 0.4, 0.4), f('lamp', 16.2, -3.5, 0.4, 0.4),
  // Ballroom
  f('rug', 9.7, 9.4, 7.9, 4.8, 0, { c: 0x4c6379, solid: false }), f('piano', 15.1, 10.8, 2.4, 2.5), f('chair', 15.1, 12.4, 0.68, 0.5, Math.PI, { c: 0x566d79 }),
  f('couch', 8.3, 4.95, 2.8, 1.15, 0, { c: 0x5b758a }), f('couch', 12.1, 4.95, 2.8, 1.15, 0, { c: 0x5b758a }),
  f('plant', 4.1, 12.2, 0.55, 0.55), f('plant', 16.2, 5, 0.55, 0.55), f('lamp', 16.2, 7.2, 0.4, 0.4), f('lamp', 10.2, 4.7, 0.4, 0.4), f('gramophone', 6.2, 12.3, 0.7, 0.6, Math.PI),
];
export const LAMPS = FURNITURE.filter(o => o.t === 'lamp').map(o => [o.x, 1.5, o.z])
  .concat([[-14, 0.7, 11.6], [15, 1.4, -6.2], [10.8, 1.6, 0], [0, 1.8, -5.6], [0, 1.9, 2], [10.2, 1.9, -8.6], [0, 1.7, -11.6], [-11.1, 1.9, 0], [-2.4, 1.6, 10.7], [2.4, 1.6, 10.7]]);

// Two-way hidden passage. `to` is a safe standing place beside the other panel.
export const PASSAGES = [
  { id: 'secretA', kind: 'passage', x: -5.7, z: -12.2, y: 0.9, range: 1.6, room: 'Library', title: 'loose bookcase', to: [-4.6, 5.5] },
  { id: 'secretB', kind: 'passage', x: -4.6, z: 4.7, y: 0.9, range: 1.4, room: 'Drawing Room', title: 'hollow wall panel', to: [-5.7, -11.2] },
];
// Places generated evidence may appear: [x, z, height of the surface].
export const SPOTS = {
  'Library': [[-11.4, -8.2, 0.94], [-8.9, -10.8, 0.12], [-5.6, -9.6, 0.12]],
  'Billiard Room': [[-7.1, 0.8, 0.14], [-16.2, 0.3, 1.27], [-13.6, 2.6, 0.12]],
  'Study': [[-13.6, 6.3, 0.94], [-14, 11.4, 0.14], [-11.6, 6.6, 0.12]],
  'Drawing Room': [[-6.9, 10.8, 0.94], [-8.9, 7.2, 0.12]],
  'Conservatory': [[1.2, -9.3, 0.12], [0.4, -12.1, 0.94]],
  'Grand Gallery': [[1.35, 5.2, 0.12], [-1.2, -5.9, 0.12]],
  'Entrance Hall': [[2.5, 10.6, 1.27], [-1.4, 8.3, 0.12]],
  'Kitchen': [[9.6, -8.1, 0.94], [6, -6.6, 0.12], [13.6, -10.6, 0.12]],
  'Dining Room': [[10.2, 0.7, 0.96], [5.2, -2.4, 0.12]],
  'Ballroom': [[7.4, 11.4, 0.12], [14.0, 10.6, 1.2], [13, 7.3, 0.12]],
};
export const NPC_SPOTS = {
  'Library': [-6.2, -8.2], 'Billiard Room': [-7.4, -2.2], 'Study': [-12.2, 8.9], 'Drawing Room': [-5.2, 9.4], 'Conservatory': [-1.35, -9.8],
  'Grand Gallery': [0.95, -4.3], 'Entrance Hall': [-1.4, 11.6], 'Kitchen': [7, -6.2], 'Dining Room': [5.6, 2.2], 'Ballroom': [10.2, 7.3],
};

export function buildColliders() {
  const out = [];
  const add = (x, z, w, d) => out.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2 });
  for (const w of WALLS) {
    const { vertical, line, segs } = wallSegments(w);
    for (const [a, b] of segs) vertical ? add(line, (a + b) / 2, 0.26, b - a) : add((a + b) / 2, line, b - a, 0.26);
  }
  for (const o of FURNITURE) {
    if (o.solid === false) continue;
    const c = Math.abs(Math.cos(o.rot)), s = Math.abs(Math.sin(o.rot));
    add(o.x, o.z, c * o.w + s * o.d, c * o.d + s * o.w);
  }
  return out;
}
export const COLLIDERS = buildColliders();

export function blocked(x, z, r = PLAYER_RADIUS, people = []) {
  if (Math.abs(x) > BOUNDS.x || Math.abs(z) > BOUNDS.z) return true;
  for (const c of COLLIDERS) {
    const dx = x - Math.max(c.x1, Math.min(x, c.x2)), dz = z - Math.max(c.z1, Math.min(z, c.z2));
    if (dx * dx + dz * dz < r * r) return true;
  }
  return people.some(p => Math.hypot(p.x - x, p.z - z) < r + 0.3);
}
// Moves a circle and slides it along walls, furniture corners and people. Mutates pos.
export function moveCircle(pos, dx, dz, people = [], r = PLAYER_RADIUS) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1));
  for (let s = 0; s < steps; s++) {
    const ox = pos.x, oz = pos.z;
    pos.x += dx / steps; pos.z += dz / steps;
    for (let pass = 0; pass < 3; pass++) {
      for (const c of COLLIDERS) {
        if (pos.x + r < c.x1 || pos.x - r > c.x2 || pos.z + r < c.z1 || pos.z - r > c.z2) continue;
        const nx = Math.max(c.x1, Math.min(pos.x, c.x2)), nz = Math.max(c.z1, Math.min(pos.z, c.z2));
        const ex = pos.x - nx, ez = pos.z - nz, d = Math.hypot(ex, ez);
        if (d >= r) continue;
        if (d > 1e-6) { pos.x = nx + (ex / d) * r; pos.z = nz + (ez / d) * r; }
        else { pos.x = ox; pos.z = oz; }
      }
      for (const p of people) {
        const ex = pos.x - p.x, ez = pos.z - p.z, d = Math.hypot(ex, ez), m = r + 0.3;
        if (d < m && d > 1e-6) { pos.x = p.x + (ex / d) * m; pos.z = p.z + (ez / d) * m; }
      }
      pos.x = Math.max(-BOUNDS.x, Math.min(BOUNDS.x, pos.x));
      pos.z = Math.max(-BOUNDS.z, Math.min(BOUNDS.z, pos.z));
    }
    if (blocked(pos.x, pos.z, r - 0.02)) { pos.x = ox; pos.z = oz; return; }
  }
}

// Grid pathfinding for rival detectives and for the reachability tests.
const CELL = 0.25, NX = 135, NZ = 103;
const gx = x => Math.round(x / CELL) + 67, gz = z => Math.round(z / CELL) + 51;
let grid = null;
function navGrid() {
  if (grid) return grid;
  grid = new Uint8Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) grid[j * NX + i] = blocked((i - 67) * CELL, (j - 51) * CELL, 0.3) ? 1 : 0;
  return grid;
}
// Returns waypoints to the closest walkable place within `range` of the goal, in the goal's room. Null if unreachable.
export function findPath(from, goal, range = 0.4, people = []) {
  const g = navGrid(), room = roomOf(goal.x, goal.z), prev = new Int32Array(NX * NZ).fill(-1);
  const busy = (x, z) => people.some(p => Math.hypot(p.x - x, p.z - z) < 0.62);
  let s = -1, best = 9;
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
    const a = gx(from.x) + i, b = gz(from.z) + j, d = Math.hypot(i, j);
    if (a >= 0 && b >= 0 && a < NX && b < NZ && !g[b * NX + a] && d < best) { best = d; s = b * NX + a; }
  }
  if (s < 0) return null;
  const q = [s]; prev[s] = s;
  let hit = -1;
  for (let h = 0; h < q.length; h++) {
    const n = q[h], i = n % NX, j = (n / NX) | 0, x = (i - 67) * CELL, z = (j - 51) * CELL;
    if (Math.hypot(x - goal.x, z - goal.z) <= range && roomOf(x, z) === room) { hit = n; break; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const u = i + a, v = j + b, m = v * NX + u;
      if (u < 0 || v < 0 || u >= NX || v >= NZ || prev[m] >= 0 || g[m] || (a && b && (g[j * NX + u] || g[v * NX + i])) || busy((u - 67) * CELL, (v - 51) * CELL)) continue;
      prev[m] = n; q.push(m);
    }
  }
  if (hit < 0) return null;
  const path = [];
  for (let n = hit; n !== s; n = prev[n]) path.push({ x: (n % NX - 67) * CELL, z: (((n / NX) | 0) - 51) * CELL });
  return path.reverse();
}
