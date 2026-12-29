// The scenery clean-up: caves without holes in their walls, a sea floor that goes on past the edge of a map, and things that hung
// in the air or lay on the sea floor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, { seaShelf, addRookDetail } = game['app/view/scene.js'], { SHELF } = game['app/view/water.js'];
const world = await createWorld({ game, startArea: 'newisland', keys: ['newisland'] }), kyra = world.get('newisland');

test("every piece of a cave's wall looks into the cave", () => {
  const { pos, idx } = game['app/sim/cave-volume.js'].makeCaveVolume(kyra.world.caves.data, () => 1e4).mesh();
  assert.ok(idx.length / 3 > 200000, `${idx.length / 3} faces`);
  // two faces side by side go along the edge between them in opposite ways; when both go the same way, one shows its back: a hole
  const edges = new Map(), n = pos.length / 3;
  for (let i = 0; i < idx.length; i += 3) for (let e = 0; e < 3; e++) { const k = idx[i + e] * n + idx[i + (e + 1) % 3]; edges.set(k, (edges.get(k) || 0) + 1); }
  let holes = 0;
  for (const [k, c] of edges) if (c > 1 && c - (edges.get((k % n) * n + Math.floor(k / n)) || 0) > 1) holes++;
  assert.equal(holes, 0);
});

test('the World Editor makes the same caves', () => {
  const part = (file) => { const s = readFileSync(new URL('../../' + file, import.meta.url), 'utf8'), i = s.indexOf('const quad = (a, b, c, d, turn)'); assert.ok(i > 0, file); return s.slice(i, s.indexOf('vid[cid(i - 1, j, k)], air);', i)); };
  assert.equal(part('tools/world-editor/index.html'), part('games/looting-legends-playtest/index.html'));
});

test("Kyra's lava rocks lie in the volcano's side", () => {
  const rocks = kyra.meta.libraryObjects.filter((o) => o.lib === 'newisland_lava_rock' && Math.abs(kyra.world.terrainHeight(o.position[0], o.position[2]) - o.position[1]) < 6);   // (not those down in the crater's cave)
  assert.ok(rocks.length >= 20, `${rocks.length} rocks`);
  for (const { position: [x, y, z], scale: [k] } of rocks) {
    let low = Infinity;
    for (let a = 0; a < 8; a++) low = Math.min(low, kyra.world.terrainHeight(x + Math.cos(a * Math.PI / 4) * 1.1 * k, z + Math.sin(a * Math.PI / 4) * 1.1 * k));
    const middle = kyra.world.terrainHeight(x, z);
    assert.ok(y - low < 0.35 || middle - y > 1.45 * k - 0.35, `at ${x.toFixed()},${z.toFixed()} it hangs ${(y - low).toFixed(1)} m over the ground`);
    assert.ok(middle - y < 2.07 * k, `at ${x.toFixed()},${z.toFixed()} it still looks out of the ground`);
  }
});

test("nothing stands in a wall, a roof or an obelisk in Kyra's towns", () => {   // F177
  const L = [...kyra.meta.editorObjects, ...kyra.meta.libraryObjects], solid = kyra.world.boxes.filter((b) => b.tag !== 'trunk');
  const at = (id, x, z) => L.filter((o) => (o.assetId || o.lib) === id && Math.hypot(o.position[0] - x, o.position[2] - z) < 1);
  const inside = (o, r) => solid.filter((b) => Math.hypot((b.min[0] + b.max[0]) / 2 - o.position[0], (b.min[2] + b.max[2]) / 2 - o.position[2]) > 0.7 && o.position[0] > b.min[0] - r && o.position[0] < b.max[0] + r && o.position[2] > b.min[2] - r && o.position[2] < b.max[2] + r && b.max[1] > o.position[1] + 0.3).length;
  for (const [id, x, z, X, Z] of [['newisland_well', 90.4, 164, 90.4, 160.6], ['nature.tree_round', 158.2, 227.9, 154.6, 227.9], ['nature.tree_pine', -39.4, 242.5, -45, 243],
    ['biome.palm', -371.5, -79.8, -371.5, -76.8], ['biome.palm', -372, 92.3, -377, 94.6], ['biome.cactus', -196.3, -20.4, -199.5, -21.2]]) {
    assert.equal(at(id, x, z).length, 0, `${id} has gone from ${x}, ${z}`);
    const [o, ...more] = at(id, X, Z); assert.ok(o && !more.length, `${id} stands at ${X}, ${Z}`);
    assert.ok(Math.abs(kyra.world.terrainHeight(X, Z) - o.position[1]) < 0.1, `${id} stands on the ground`);
    assert.equal(inside(o, 0.3), 0, `${id} stands free`);   // (what lies right round its middle is its own)
  }
});

/** a flat sea floor n x n, depth metres under the water, with a bit of grass on the edge */
function floor(n, depth, grass = true) {
  const pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3).fill(0.5), gwt = new Float32Array(n * n * 4);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const land = grass && !j && i > 5 && i < 15; pos.set([i, land ? 1 : -depth, j], k * 3); gwt.set(land ? [1, 0, 0, 0] : [0, 0, 1, 0], k * 4); }
  const land = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('gwt', new THREE.BufferAttribute(gwt, 4)), new THREE.MeshStandardMaterial());
  return seaShelf(pos, col, n, 0, land);
}
test('a map that ends in shallow water has a sea floor that slopes on into the deep, all round', () => {
  const m = floor(65, 2), P = m.geometry.attributes.position, N = m.geometry.attributes.normal, W = m.geometry.attributes.gwt, far = SHELF.steps.at(-1);
  assert.ok(m.geometry.index.count / 3 < 700, `${m.geometry.index.count / 3} triangles`);
  m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
  assert.deepEqual([b.min.x, b.max.x, b.min.z, b.max.z, b.min.y], [-far[0], 64 + far[0], -far[0], 64 + far[0], -far[1]]);
  for (let i = 0; i < P.count; i++) {
    assert.ok(N.getY(i) > 0, 'it looks up');
    const out = Math.max(-P.getX(i), P.getX(i) - 64, -P.getZ(i), P.getZ(i) - 64);
    if (out > 0) { assert.ok(P.getY(i) <= -0.5, 'under the water'); assert.equal(W.getZ(i), 1, 'sand'); }
  }
  // seen from above there is floor everywhere between the map and the deep
  const ray = new THREE.Raycaster(); m.material.side = THREE.DoubleSide;
  for (let a = 0; a < 40; a++) for (const d of [1, 10, 50, 99]) {
    const x = Math.cos(a / 40 * 2 * Math.PI), z = Math.sin(a / 40 * 2 * Math.PI), k = (32 + d) / Math.max(Math.abs(x), Math.abs(z));
    ray.set(new THREE.Vector3(32 + x * k, 50, 32 + z * k), new THREE.Vector3(0, -1, 0));
    assert.ok(ray.intersectObject(m).length, `a gap ${d} m out`);
  }
  assert.equal(floor(65, 9, false), null, 'none where the map ends in deep water');
});

test('water lilies float, and those on wet ground stay', () => {
  const lily = (name) => { const M = new Float32Array(24); [[5, -1.5], [50, 0.02]].forEach(([x, y], i) => M.set([1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, 0], i * 12)); return { name, P: new Float32Array(9), N: new Int8Array(9), vc: 3, inst: 2, M }; };
  const group = new THREE.Group(), m = new THREE.Matrix4();
  addRookDetail(group, { mats: [], meshes: [lily('Tibia_nature_lily'), lily('Tibia_nature_reeds')] }, { terrainHeight: (x) => (x < 20 ? -2 : 0) }, -0.3);
  const y = (o, i) => { o.getMatrixAt(i, m); return +m.elements[13].toFixed(2); };
  assert.deepEqual(group.children.map((o) => [y(o, 0), y(o, 1)]), [[-0.25, 0.02], [-1.5, 0.02]]);
});

test("walls and landing stages have no gaps between their pieces, and Carlin's wall reaches its gate", async () => {
  const other = await createWorld({ game, startArea: 'lootalulu', keys: ['lootalulu'] });
  const E = kyra.meta.editorObjects, wall = E.filter((o) => o.assetId === 'kit.wall.sandstone' && o.scale[0] > 2.3);
  assert.equal(wall.length, 120);
  for (const x of [-495.1, -219.3]) {
    const side = wall.filter((o) => Math.abs(o.position[0] - x) < 0.1).map((o) => [o.position[2] - o.scale[0], o.position[2] + o.scale[0]]).sort((a, b) => a[0] - b[0]);
    const gaps = side.slice(1).map((o, i) => o[0] - side[i][1]).filter((g) => g > 0);
    assert.ok(gaps.length === (x < -400 ? 0 : 1) && !gaps.some((g) => g < 15), `gaps at x ${x}: ${gaps.map((g) => g.toFixed(1))} (one gate on the east side)`);
    assert.ok(Math.abs(side[0][0] - -192.925) < 0.1, 'it meets the wall at the corner');
  }
  for (const [list, n] of [[E, 9], [other.get('lootalulu').meta.editorObjects, 3]]) assert.equal(list.filter((o) => o.assetId === 'kit.floor.wood' && Math.abs(o.scale[2] - 1.52) < 0.01).length, n, 'landing stages');
  const L = other.get('lootalulu').meta.libraryObjects, gate = L.find((o) => o.lib === 'lootalulu_carlin_gate');
  const row = L.filter((o) => o.lib === 'lootalulu_carlin_wall' && !o.rotation[1] && Math.abs(o.position[2] - gate.position[2]) < 1);
  for (const side of [-1, 1]) {
    const at = row.filter((o) => (o.position[0] - gate.position[0]) * side > 0).map((o) => [Math.abs(o.position[0] - gate.position[0]) - 3.05 * o.scale[0], Math.abs(o.position[0] - gate.position[0]) + 3.05 * o.scale[0]]).sort((a, b) => a[0] - b[0]);
    assert.equal(at.length, 4); assert.ok(at[0][0] < 3.8 && at[0][0] > 3.4, 'up to the gate, not into it');
    at.slice(1).forEach((o, i) => assert.ok(o[0] <= at[i][1] + 0.001, 'no gap'));
  }
});

test('no grass where a river or a pond lies over the ground', () => {
  const wet = game['app/view/grass-clear.js'].underRivers([{ position: [100, 2, 0], metadata: { river: { width: 6, pts: [[0, 0, 0], [1, 0, 0], [2, -1, 0]], ponds: [[20, 0, 0, 5]] } } }]);
  assert.deepEqual([wet(100, 2.9, 2), wet(100, 3.2, 2), wet(100, 0, 2.6), wet(123, 3, 2), wet(130, 0, 2), wet(-50, 0, 2)], [true, false, false, true, false, false]);
});

test('stretched floors, stairs, roofs and piers get stones and planks of the right size (F153)', async () => {
  const { houseSkin } = game['app/view/tibia-houses.js'], lootalulu = (await createWorld({ game, startArea: 'lootalulu', keys: ['lootalulu'] })).get('lootalulu');
  for (const list of [kyra.meta.editorObjects, lootalulu.meta.editorObjects]) {
    const tiles = list.filter((o) => /^kit\.floor\.(stone|wood)$/.test(o.assetId)), big = tiles.filter((o) => Math.max(o.scale[0], o.scale[2]) > 1.2);
    assert.ok(big.length > 60, `${big.length} stretched ones`);
    for (const o of big) assert.match(houseSkin(o, list), o.assetId === 'kit.floor.wood' ? /^roof-wood-\d+-\d+$/ : /^roof-(lime)?stone-\d+-\d+$/, o.name);
    for (const o of tiles) if (!big.includes(o) && !/Roof$/.test(o.name)) assert.equal(houseSkin(o, list), '', o.name);
  }
  const part = (file) => { const s = readFileSync(new URL('../../' + file, import.meta.url), 'utf8'), i = s.indexOf('function houseSkin(o, all) {'); assert.ok(i > 0, file); return s.slice(i, s.indexOf('\n}\n', i)); };
  assert.equal(part('tools/world-editor/index.html'), part('games/looting-legends-playtest/index.html'), 'the World Editor shows the same');
});

test("a house's parts keep their brick and stone when they are joined into one", () => {
  const mat = new THREE.MeshStandardMaterial(), box = (wall) => { const g = new THREE.BoxGeometry(); g.clearGroups(); if (wall) g.setAttribute('cmWall', new THREE.Float32BufferAttribute(Array(24).fill([0.5, 0.25, 2, 1]).flat(), 4)); return { geo: g, mat, rel: new THREE.Matrix4(), cast: true }; };
  const { mergeParts } = game['app/view/cull.js'], [one, ...rest] = mergeParts([box(true), box(false)]), w = one.geo.attributes.cmWall;
  assert.equal(rest.length, 0); assert.equal(w.count, 48);
  assert.deepEqual([[...w.array.slice(0, 4)], [...w.array.slice(96, 100)]], [[0.5, 0.25, 2, 1], [0, 0, 0, 1]]);
  assert.equal(mergeParts([box(false), box(false)])[0].geo.attributes.cmWall, undefined, 'nothing extra where there is none');
});

test("street lamps light the traders of Kyra's pyramid bazaar and stand in nobody's way", () => {
  const lamps = kyra.meta.itemProps.filter((o) => o.id === 1479 && Math.hypot(o.position[0] + 250, o.position[2] + 15) < 40).map((o) => o.position);
  assert.equal(lamps.length, 6);
  for (const [name, x, z] of [['the banker', -244.5, -18], ['the magic shop', -236, -16], ['the trainer', -252, -19.4], ['the depot', -240, -15]]) {
    const d = Math.min(...lamps.map(([a, , b]) => Math.hypot(a - x, b - z)));
    assert.ok(d > 2 && d < 9, `${name}: the next lamp is ${d.toFixed(1)} m away`);
  }
  for (const [x, y, z] of lamps) {
    assert.ok(Math.abs(kyra.world.terrainHeight(x, z) - y) < 0.05, 'on the ground');
    // a player still gets past on both sides: whatever else is there leaves 1 m
    const near = kyra.world.boxes.filter((b) => b.max[1] > y + 0.2 && b.min[1] < y + 1.8 && b.min[0] < x + 1 && b.max[0] > x - 1 && b.min[2] < z + 1 && b.max[2] > z - 1 && !(b.min[0] <= x && b.max[0] >= x && b.min[2] <= z && b.max[2] >= z));
    assert.deepEqual(near.map((b) => b.tag), [], `at ${x},${z}`);
  }
});

test('F216: a lamp stands by the people, ships and the bridge you need at night', async () => {
  const loot = (await createWorld({ game, startArea: 'lootalulu', keys: ['lootalulu'] })).get('lootalulu');
  const near = (area, x, z, most = 9) => {
    const L = area.meta.itemProps.filter((o) => o.id === 1479).map((o) => o.position), d = Math.min(...L.map((p) => Math.hypot(p[0] - x, p[2] - z)));
    assert.ok(d > 1 && d < most, `${x},${z}: the next lamp is ${d.toFixed(1)} m away`);
  };
  for (const [x, z] of [[-160, -15], [-141, -15], [41.5, 183], [31.5, 179], [26, 186], [19.6, 184], [36, 180], [71.4, 256.5], [5, -165], [87.4, -273.6]]) near(kyra, x, z);
  for (const [x, z] of [[-280, -185.5], [-272, -184], [-291.4, -180], [-284, -184], [-306.6, 4], [405, 89.6], [-290, -123]]) near(loot, x, z);
  for (const area of [kyra, loot]) for (const { name, position: [x, y, z] } of area.meta.itemProps.filter((o) => o.id === 1479)) {
    if (!/^(Street|Pier) Lamp$/.test(name)) continue;
    assert.ok(y > 0, `${x},${z} stands above the water`);
    const floor = area.world.surfaceAt(x, z, y + 1).h; assert.ok(floor > y - 0.35, `${x},${z} stands on something`);
  }
});
