// Looting Legends v0.7.369: the dwarven halls inside Lootalulu's mountain, the crater's hole and rope spot, the deep levels
// under the glowing cave (Cyclops Hollows, the Minotaur Labyrinth) and the Kaz mines' spawns.
// node kazordoon_plan.js > plan.json   (apply_kazordoon.py then writes it into assets/areas/Lootalulu.cmworld)
// Every hall is a room burrow (box: [x0, floor, z0, x1, top, z1]); ramps and caves are tube burrows ([x, y, z, r] points).
const R = (v) => Math.round(v * 1000) / 1000;
const plan = { burrows: [], objects: [], modify: {}, remove: [], spawns: [], spawnFix: {}, notes: {} };
let uidN = 0;
const uid = () => 'kaz363_' + String(++uidN).padStart(4, '0');
const room = (name, x0, z0, x1, z1, floor, top) => { plan.burrows.push({ name, box: [x0, floor, z0, x1, top, z1], pts: [] }); return { name, x0, z0, x1, z1, floor, top }; };
const tube = (name, pts, rough = 0.12, flat = 0.5) => plan.burrows.push({ name, pts: pts.map((p) => p.map(R)), rough, flat, fill: false });
// A sloping tunnel as a smooth curve through its points, cut into 1 m pieces: each piece's round end reaches about 2.8 m
// ahead, so with long pieces the floor would come in flat landings and short steep drops; with 1 m pieces it's one even slope.
function road(name, ctrl, rough = 0.06, flat = 0.5, step = 1) {
  const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]], out = [];
  for (let k = 1; k < P.length - 2; k++) {
    const [p0, p1, p2, p3] = [P[k - 1], P[k], P[k + 1], P[k + 2]], L = Math.hypot(p2[0] - p1[0], p2[2] - p1[2]), n = Math.max(1, Math.ceil(L / step));
    for (let i = 0; i < n; i++) { const t = i / n, t2 = t * t, t3 = t2 * t; out.push(p1.map((_, c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3))); }
  }
  out.push(ctrl[ctrl.length - 1]);
  tube(name, out, rough, flat);
}
const obj = (assetId, name, x, y, z, yaw = 0, s = 1, extra = {}) => {
  const sc = Array.isArray(s) ? s : [s, s, s];
  plan.objects.push(Object.assign({ uid: uid(), assetId, name, layer: 'structures', position: [R(x), R(y), R(z)], rotation: [0, R(yaw), 0], scale: sc.map(R), visible: true, snapToGround: false, collision: 'box', metadata: {} }, extra));
};
const PI = Math.PI;

// ---------------------------------------------------------------- level 0: the halls (floor 35, the hall's floor)
const F0 = 35;
// each room is set back from the street behind a rock wall, with a doorway (4-5 m wide, 5 m high) through it
const gate = room('Kazordoon: the Gate Hall', 24, 41.5, 36, 51.5, F0, 42.5);
const street = room("Kazordoon: King's Street", -14, 53, 68, 59, F0, 41.5);
const throne = room('Kazordoon: the Throne Hall', -10, 39, 16, 51.5, F0, 44);
const forge = room('Kazordoon: the Forge Hall', 44, 41.5, 66, 51.5, F0, 42.5);
const temple = room('Kazordoon: the Temple', 2, 60.5, 18, 72, F0, 43);
const market = room('Kazordoon: the Market Hall', 40, 60.5, 58, 72, F0, 42);
const doorway = (name, x0, z0, x1, z1) => room(name, x0, z0, x1, z1, F0, F0 + 5);
doorway('Kazordoon: doorway (Gate Hall)', 27.5, 51, 32.5, 53.5);
doorway('Kazordoon: doorway (Throne Hall)', 0.5, 51, 5.5, 53.5);
doorway('Kazordoon: doorway (Forge Hall)', 52.5, 51, 57.5, 53.5);
doorway('Kazordoon: doorway (Temple)', 7.5, 58.5, 12.5, 61);
doorway('Kazordoon: doorway (Market Hall)', 46.5, 58.5, 51.5, 61);
// level 1: under the crater (floor 50; the crater floor is 62 m)
const F1 = 50;
const upper = room('Kazordoon: the Crater Gate', 28, 96, 44, 112, F1, 56.5);
// the ramp up from King's Street to the Crater Gate (20 degrees)
road('Kazordoon: the ramp to the crater', [[32, F0 + 1.6, 55, 3.2], [32, F0 + 1.6, 59.5, 3.2], [33, F0 + 6.5, 74, 3.2], [33.5, F1 + 1.4, 95, 3.2], [34, F1 + 1.6, 99, 3.2]]);
// the Deep Way: from the west end of King's Street a spiral road two turns down to the glowing cave (about 18 degrees)
const HC = [-26, 73], HR = 13, th0 = Math.atan2(60.5 - 73, -21 + 26), yTop = F0 + 1.4, yBot = -9.4, turns = 2, steps = Math.ceil(turns * 2 * PI * HR / 1.0);
const helix = [];
for (let i = 0; i <= steps; i++) { const t = i / steps, a = th0 + t * turns * 2 * PI; helix.push([HC[0] + HR * Math.cos(a), yTop + (yBot - yTop) * t, HC[1] + HR * Math.sin(a), 3.2]); }
tube('Kazordoon: the Deep Way', helix, 0.06, 0.5);
road('Kazordoon: the Deep Way (top)', [[-8, F0 + 1.6, 56, 3.2], [-13, F0 + 1.6, 57, 3.2], [helix[0][0], yTop, helix[0][2], 3.2], helix[3]]);
road('Kazordoon: the Deep Way (bottom)', [helix[helix.length - 4], helix[helix.length - 1], [-7, -12.6, 76, 3.2], [-3, -14.4, 90, 3.2]]);

// ---------------------------------------------------------------- the deep levels under the glowing cave
// Cyclops Hollows (floor about -40): three caverns in a ring, reached by a ramp down from the glowing cave's south-east cavern
const K = [[20, -34, 92, 11], [46, -34, 108, 11], [16, -34, 124, 11]];
K.forEach((k, i) => tube('Cyclops Hollows ' + (i + 1), [k], 0.35, 0.55));
const KY = -34 - 11 * 0.55 + 4.5 * 0.55;   // the connectors' floor matches the caverns'
tube('Cyclops Hollows: tunnels', [[20, KY, 92, 4.5], [46, KY, 108, 4.5], [16, KY, 124, 4.5], [20, KY, 92, 4.5]], 0.3, 0.55);
road('Cyclops Hollows: the way down', [[58, -14.4, 138, 3.4], [70, -18, 150, 3.4], [78, -22, 145, 3.4], [79, -26, 133, 3.4], [72, -30, 122, 3.4], [60, -35, 115, 3.4], [48, -38.9, 111, 3.4]], 0.1);
// the Minotaur Labyrinth (floor -56): a maze of 4 m corridors on a 5 x 5 grid of 10 m cells, the Minotaur hall in the middle
const FM = -56, TM = -50.5, MX = 4, MZ = 80, CELL = 10, N = 5, W = 2;
let seed = 363; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const seen = new Set(['0,2']), edges = [], stack = [[0, 2]];
while (stack.length) {
  const [i, j] = stack[stack.length - 1];
  const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && !seen.has(a + ',' + b));
  if (!nb.length) { stack.pop(); continue; }
  const [a, b] = nb[Math.floor(rnd() * nb.length)]; seen.add(a + ',' + b); edges.push([[i, j], [a, b]]); stack.push([a, b]);
}
// a few extra openings so it isn't one long corridor
for (const e of [[[1, 1], [1, 2]], [[3, 3], [3, 2]], [[2, 4], [3, 4]], [[0, 0], [1, 0]]]) if (!edges.some(([p, q]) => (p + '' === e[0] + '' && q + '' === e[1] + '') || (p + '' === e[1] + '' && q + '' === e[0] + ''))) edges.push(e);
const cx = (i) => MX + CELL / 2 + i * CELL, cz = (j) => MZ + CELL / 2 + j * CELL;
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!(i === 2 && j === 2)) room('Minotaur Labyrinth', cx(i) - W, cz(j) - W, cx(i) + W, cz(j) + W, FM, TM);
for (const [[i, j], [a, b]] of edges) room('Minotaur Labyrinth', Math.min(cx(i), cx(a)) - W, Math.min(cz(j), cz(b)) - W, Math.max(cx(i), cx(a)) + W, Math.max(cz(j), cz(b)) + W, FM, TM);
room("Minotaur Labyrinth: the Minotaur King's hall", cx(2) - 7, cz(2) - 7, cx(2) + 7, cz(2) + 7, FM, TM + 2.5);
plan.notes.maze = edges;
road('Minotaur Labyrinth: the way down', [[10, -38.4, 128, 3.2], [0, -42, 136, 3.2], [-9, -46.5, 128, 3.2], [-9, -51, 114, 3.2], [-3, FM + 1.6, cz(2), 3.2], [cx(0), FM + 1.6, cz(2), 3.2]], 0.1);

// ---------------------------------------------------------------- what stands in the halls
const { vol, H, map } = require('./geo.js');
const V = vol({ ...map.settings.caves, burrows: map.settings.caves.burrows.concat(plan.burrows) });
const fl = (x, z, y) => { const f = V.floorBelow(x, z, y + 1.5, 4); return Number.isFinite(f) ? f : y; };
const put = (assetId, name, x, z, y, yaw = 0, s = 1, extra = {}) => obj(assetId, name, x, fl(x, z, y), z, yaw, s, extra);
const tiles = (r, size) => { for (let x = r.x0 + size / 2; x < r.x1; x += size) for (let z = r.z0 + size / 2; z < r.z1; z += size) obj('kit.floor.stone', 'Hall Floor', x, r.floor + 0.1, z, 0, [size / 2, 1, size / 2], { collision: 'none' }); };
[gate, throne, forge, temple, market, upper].forEach((r) => tiles(r, 4));
for (let x = street.x0 + 3; x < street.x1; x += 6) obj('kit.floor.stone', 'Hall Floor', x, F0 + 0.1, 56, 0, [3, 1, 3], { collision: 'none' });
const BR = 'lootalulu_brazier', PIL = 'lootalulu_carved_pillar', BAN = 'lootalulu_banner', STA = 'lootalulu_dwarf_statue';
// the Gate Hall: the door in from the hall above, statues either side of the way out to the street
obj('kit.wall_door.stone', 'Door (out to the city)', 30, F0, 41.62, 0, 1, { metadata: { doorway: { link: 'kaz-gate', exit: 0, label: 'the dwarven halls' } } });
put(STA, 'Dwarf Statue (the Gate Hall)', 25.8, 49.6, F0, PI); put(STA, 'Dwarf Statue (the Gate Hall)', 34.2, 49.6, F0, PI);
put(BR, 'Brazier', 25.2, 43, F0); put(BR, 'Brazier', 34.8, 43, F0);
put(BAN, 'Dwarven Banner', 24.12, 46.5, F0, PI / 2, 1, { collision: 'none' }); put(BAN, 'Dwarven Banner', 35.88, 46.5, F0, -PI / 2, 1, { collision: 'none' });
// King's Street: carved pillars along both walls, braziers, banners by each doorway
for (let x = -10; x <= 64; x += 8) { const z1 = 53.75, z2 = 58.25;
  if (![[0.5, 5.5], [27.5, 32.5], [52.5, 57.5]].some(([a, b]) => x > a - 1.2 && x < b + 1.2)) put(PIL, 'Carved Pillar', x, z1, F0, 0);
  if (![[7.5, 12.5], [46.5, 51.5], [28.5, 35.5]].some(([a, b]) => x > a - 1.2 && x < b + 1.2)) put(PIL, 'Carved Pillar', x, z2, F0, PI); }
for (const x of [-6, 14, 40, 62]) put(BR, 'Brazier', x, 56, F0);
for (const [x, z, yaw] of [[-1.2, 53.1, 0], [6.8, 53.1, 0], [26.2, 53.1, 0], [33.8, 53.1, 0], [51.2, 53.1, 0], [58.8, 53.1, 0], [6.2, 58.9, PI], [13.8, 58.9, PI], [45.2, 58.9, PI], [52.8, 58.9, PI]]) put(BAN, 'Dwarven Banner', x, z, F0, yaw, 0.8, { collision: 'none' });
put('lootalulu_signpost', "Signpost (King's Street)", 26, 56.2, F0, 0, 1, { collision: 'none' });
// the Throne Hall: an ancestor's carved head behind the king, statues, two rows of pillars
put('lootalulu_stone_head', 'Stone Head of the First King', 3, 40.9, F0, 0);
put(STA, 'Dwarf Statue (the Throne Hall)', -2.5, 41.3, F0, 0); put(STA, 'Dwarf Statue (the Throne Hall)', 8.5, 41.3, F0, 0);
for (const z of [42.5, 46.5, 50]) { put(PIL, 'Carved Pillar', -6, z, F0, 0); put(PIL, 'Carved Pillar', 12, z, F0, 0); }
put(BR, 'Brazier', -0.5, 45, F0); put(BR, 'Brazier', 6.5, 45, F0);
for (const x of [-8, 14]) put(BAN, 'Dwarven Banner', x, 39.12, F0, 0, 1, { collision: 'none' });
// the Forge Hall: three forges along the back wall, anvils, barrels and crates
for (const x of [48, 55, 62]) { put('lootalulu_forge', 'Dwarven Forge', x, 42.4, F0, 0); put('tibia.prop.2555', 'Anvil', x, 45.2, F0, 0); }
for (const [x, z] of [[44.8, 49.5], [45.2, 47.8], [65.1, 49.6]]) put('tibia.prop.1770', 'Barrel', x, z, F0, 0);
put('lootalulu_crates', 'Crates', 64.8, 45, F0, -PI / 2); put(BR, 'Brazier', 51.5, 50.3, F0); put(BR, 'Brazier', 58.5, 50.3, F0);
// the Temple: a statue at the far end, benches facing it, braziers
put(STA, 'Dwarf Statue (the Temple)', 10, 70.8, F0, PI);
put(BR, 'Brazier', 6.3, 69.8, F0); put(BR, 'Brazier', 13.7, 69.8, F0);
for (const z of [63.2, 65.6]) for (const x of [6, 14]) put('lootalulu_bench', 'Bench', x, z, F0, 0);
for (const [x, z] of [[2.9, 61.4], [17.1, 61.4], [2.9, 71.1], [17.1, 71.1]]) put(PIL, 'Carved Pillar', x, z, F0, 0);
// the Market Hall: stalls along the walls, a fountain in the middle
put('lootalulu_fountain', 'Fountain (the Market Hall)', 49, 66.8, F0, 0);
for (const z of [63.5, 69]) { put('lootalulu_market_stall', 'Market Stall', 41.2, z, F0, PI / 2); put('lootalulu_market_stall', 'Market Stall', 56.8, z, F0, -PI / 2); }
put('lootalulu_crates', 'Crates', 44, 71, F0, 0); put('lootalulu_clay_pots', 'Clay Pots', 54, 71.1, F0, 0); put('tibia.prop.1770', 'Barrel', 41, 71, F0, 0);
put(BR, 'Brazier', 44.5, 66.8, F0); put(BR, 'Brazier', 53.5, 66.8, F0);
// the Crater Gate: the stairs up to the valley between two statues
put(STA, 'Dwarf Statue (the Crater Gate)', 31, 109.6, F1, PI); put(STA, 'Dwarf Statue (the Crater Gate)', 41, 109.6, F1, PI);
put(BR, 'Brazier', 30, 98.5, F1); put(BR, 'Brazier', 42, 98.5, F1);
put(BAN, 'Dwarven Banner', 28.12, 104, F1, PI / 2, 1, { collision: 'none' }); put(BAN, 'Dwarven Banner', 43.88, 104, F1, -PI / 2, 1, { collision: 'none' });
// lanterns and timber frames along the ramp and the Deep Way (no collision: you walk through the frames)
const along = (name, every, off) => { const b = plan.burrows.find((q) => q.name === name), P = b.pts; let acc = 0;
  for (let i = 1; i < P.length; i++) { acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]); if (acc < every) continue; acc = 0;
    const dx = P[i][0] - P[i - 1][0], dz = P[i][2] - P[i - 1][2], L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L, yaw = Math.atan2(dx, dz), y = P[i][1] - 1.6;
    put('lootalulu_mine_lantern', 'Mine Lantern', P[i][0] + nx * off, P[i][2] + nz * off, y, 0, 1, { collision: 'none' });
    put('lootalulu_mine_support', 'Mine Support', P[i][0], P[i][2], y, yaw + PI / 2, 1.05, { collision: 'none' }); } };
along('Kazordoon: the ramp to the crater', 12, 2.1);
along('Kazordoon: the Deep Way', 14, -2.2);
along('Cyclops Hollows: the way down', 16, 2.2);

// ---------------------------------------------------------------- spawns (cave: true; y is the floor)
const crs = new Map((map.creatures || []).map((c) => [c.name, c.id]));
plan.creaturesAdd = [];
const cid = (name) => { if (!crs.has(name)) { const id = 'cr_lootalulu_' + name.toLowerCase().replace(/ /g, '_'); crs.set(name, id); plan.creaturesAdd.push({ id, name, color: 9127187, assetId: '', notes: 'Lootalulu (v0.7.369): the game matches creatures by name.' }); } return crs.get(name); };
let spn = 0;
const spawn = (name, x, z, y, r, list) => plan.spawns.push({ uid: 'sp_kaz363_' + String(++spn).padStart(3, '0'), name, position: [R(x), R(fl(x, z, y)), R(z)], radius: r,
  entries: list.map(([c, n, t]) => ({ creatureId: cid(c), count: n, respawn: t || 90 })), visible: true, metadata: { cave: true } });
// the glowing cave: cave rats everywhere, wild dwarves
for (const [x, z] of [[8, 100], [38, 120], [28, 80], [4, 132], [58, 104], [-8, 110]]) spawn('Cave Rat spawn (the glowing cave)', x, z, -15.5, 5, [['Cave Rat', 3, 60]]);
for (const [x, z] of [[48, 92], [20, 126], [60, 128], [36, 70]]) spawn('Dwarf spawn (the glowing cave)', x, z, -15.5, 5, [['Dwarf', 2, 90]]);
spawn('Dwarf Soldier spawn (the glowing cave)', 54, 112, -15.5, 4, [['Dwarf Soldier', 2, 120]]);
spawn('Dwarf Soldier spawn (the glowing cave)', 16, 90, -15.5, 4, [['Dwarf Soldier', 1, 120], ['Dwarf', 1, 90]]);
spawn('Dwarf Guard spawn (the glowing cave)', 62, 138, -15.5, 3, [['Dwarf Guard', 1, 180]]);
spawn('Dwarf Geomancer spawn (the glowing cave)', -2, 118, -15.5, 3, [['Dwarf Geomancer', 1, 240]]);
// Cyclops Hollows
for (const [x, z, n] of [[20, 92, 2], [46, 108, 2], [16, 124, 2], [33, 100, 1], [31, 116, 1]]) spawn('Cyclops spawn (the Cyclops Hollows)', x, z, -39.5, 5, [['Cyclops', n, 180]]);
spawn('Cave Rat spawn (the Cyclops Hollows)', 76, 140, -24, 4, [['Cave Rat', 2, 90]]);
// the Minotaur Labyrinth
for (const [i, j, list] of [[1, 2, [['Minotaur', 2, 150]]], [0, 0, [['Minotaur', 2, 150]]], [4, 0, [['Minotaur Archer', 2, 180]]], [0, 4, [['Minotaur', 1, 150], ['Minotaur Archer', 1, 180]]],
  [4, 4, [['Minotaur Guard', 2, 200]]], [3, 1, [['Minotaur Mage', 1, 200], ['Minotaur', 1, 150]]], [1, 3, [['Minotaur Guard', 1, 200]]], [2, 2, [['Minotaur Guard', 2, 240], ['Minotaur Mage', 1, 240]]]])
  spawn('Minotaur spawn (the Labyrinth)', cx(i), cz(j), FM + 0.5, i === 2 && j === 2 ? 5 : 2.5, list);
// the Kaz mines: put the old spawns on the mine floor (they were at the height of the mountain above, so they never filled)
// and add many more dwarves along the tunnel and in the chambers
plan.spawnFix = {};
for (const s of map.spawns) { const [x, y, z] = s.position; if (s.metadata && s.metadata.cave && x > 60 && x < 140 && z > 50 && z < 200 && y > 0) { const f = V.floorBelow(x, z, y > 30 ? 30 : y, 60); if (Number.isFinite(f)) plan.spawnFix[s.uid] = R(f); } }
const mineFloor = (x, z, cy) => { for (let y = cy + 6; y > cy - 12; y -= 0.5) { const f = V.floorBelow(x, z, y, 1); if (Number.isFinite(f) && V.under(x, f + 0.8, z)) return f; } return cy; };
const mspawn = (name, x, z, cy, r, list) => plan.spawns.push({ uid: 'sp_kaz363_' + String(++spn).padStart(3, '0'), name, position: [R(x), R(mineFloor(x, z, cy)), R(z)], radius: r,
  entries: list.map(([c, n, t]) => ({ creatureId: cid(c), count: n, respawn: t || 90 })), visible: true, metadata: { cave: true } });
for (const [x, z, cy, list] of [
  [98, 66, 21.7, [['Dwarf', 2]]], [113.8, 78.1, 19.1, [['Dwarf', 1], ['Dwarf Miner', 1]]], [118.3, 90, 16.6, [['Dwarf Soldier', 2]]], [118.5, 102.2, 13.6, [['Dwarf', 2]]],
  [115.2, 113.4, 9, [['Dwarf Miner', 2]]], [108.8, 129.4, 1.6, [['Dwarf', 2], ['Dwarf Soldier', 1]]], [98, 146, -1.2, [['Dwarf Miner', 2]]], [124, 99, 14.1, [['Dwarf Miner', 1]]],
  [130, 100, 16.2, [['Dwarf Miner', 2], ['Dwarf Soldier', 1]]], [100, 166, 2, [['Dwarf Miner', 2], ['Dwarf', 1]]], [86, 172, -1.4, [['Dwarf', 2]]], [70, 182, 2, [['Dwarf', 2], ['Dwarf Miner', 1]]],
  [108, 176, -1.9, [['Dwarf Soldier', 1], ['Dwarf', 1]]], [112, 186, 0.9, [['Dwarf', 2], ['Dwarf Miner', 1]]], [76, 60, 25.2, [['Dwarf Miner', 1]]]])
  mspawn('Dwarf spawn (the Kaz mines)', x, z, cy, 3.5, list.map(([c, n]) => [c, n, c === 'Dwarf Soldier' ? 120 : 90]));

// the hole/rope spot and the crater stairs pair
plan.ropeY = R(V.floorBelow(22, 103, -5, 30));
plan.craterY = R(require('./geo.js').H(36, 120));

module.exports = { plan, gate, street, throne, forge, temple, market, upper, F0, F1, FM, cx, cz, K, obj, uid, R };
if (require.main === module) process.stdout.write(JSON.stringify(plan));
module.exports.V = V;
