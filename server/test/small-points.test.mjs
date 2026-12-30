// L239: five small things that earlier reports had left open
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { checkMove } from '../src/players.mjs';

const { modules: game } = loadGameModules({ screen: true });
const page = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const { Controller, outOfWorldY } = game['app/sim/controller.js'], { MOVE } = game['app/sim/config.js'];

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** a camera at `eye` that looks at `you`, with an avenue of trees round x 0 */
function forest(kind) {
  const { ViewCull } = game['app/view/cull.js'], scene = new THREE.Scene(), cull = new ViewCull(scene), cam = new THREE.PerspectiveCamera(60, 1.7, 0.1, 400), sun = new THREE.DirectionalLight();
  sun.castShadow = true; sun.position.set(5, 40, 5); scene.add(sun, sun.target);
  const geo = new THREE.SphereGeometry(2, 12, 8).translate(0, 4, 0), mat = new THREE.MeshStandardMaterial(), at = [0, 20, 40]; let trees;
  if (kind === 'many') { trees = new THREE.InstancedMesh(geo, mat, 3); at.forEach((z, i) => trees.setMatrixAt(i, new THREE.Matrix4().setPosition(0, 0, z))); trees.castShadow = true; trees.userData.crown = true; scene.add(trees); }
  else { trees = at.map((z) => { const m = new THREE.Mesh(geo, mat); m.position.z = z; m.castShadow = true; m.userData.crown = true; scene.add(m); return m; }); }
  let now = 1000; const look = (eye, you) => { cam.position.copy(eye); cam.lookAt(you); sun.target.position.copy(you); scene.updateMatrixWorld(true); cull.frame(cam, sun, (now += 100), 1080, you); };
  return { cull, trees, look };
}

test('a crown the camera is in, or that you are behind, is not in the picture, and its shadow stays', () => {
  const { cull, trees, look } = forest('many'), s = () => cull.sets.get(trees), gone = () => [...s().off];
  look(V(0, 4, 0), V(0, 1, 6)); assert.deepEqual(gone(), [0], 'the camera is in the first');
  const { v, near } = s().aside; assert.equal(near, 1); assert.equal(v.count, 0, 'not in the picture');
  v.onBeforeShadow(); assert.equal(v.count, 1, 'but in the shadows'); v.onAfterShadow(); assert.equal(v.count, 0);
  look(V(0, 6, 15), V(0, 2.5, 26)); assert.deepEqual(gone(), [1], 'you are behind the second');
  look(V(6, 4, 30), V(6, 1, 36)); assert.deepEqual(gone(), [], 'beside them all are there'); assert.equal(s().aside.near, 0);
  look(V(0, 1, 34), V(0, 1, 30)); assert.deepEqual(gone(), [], 'and what is behind you or ahead of you stays');
});

test('the same for a tree that stands by itself, as on the Home Island', () => {
  const { trees, look } = forest('single'), drawn = (m) => { const g = m.geometry; m.onBeforeRender(null, null, null, g); const n = g.drawRange.count; m.onAfterRender(null, null, null, g); assert.equal(g.drawRange.count, Infinity); return n > 0; };
  look(V(0, 4, 0), V(0, 1, 6)); assert.deepEqual(trees.map(drawn), [false, true, true]);
  look(V(8, 4, 0), V(8, 1, 6)); assert.deepEqual(trees.map(drawn), [true, true, true]);
});

test('every tree and bush of the maps says which part is its crown', () => {
  const { addTreeInstances, addBushInstances, makeTibiaTree } = game['app/view/tree-models.js'], g = new THREE.Group();
  const all = [...addTreeInstances(g, [{ id: 2701, x: 0, y: 0, z: 0 }]), ...addBushInstances(g, [{ x: 0, y: 0, z: 0 }])];
  assert.deepEqual(all.map((m) => [m.name.split(':')[2], m.userData.crown]), [['bark', false], ['leaves', true], ['stems', false], ['leaves', true]]);
  assert.deepEqual(makeTibiaTree(2701, 1).children.map((m) => m.userData.crown), [false, true]);
});

test('Home Island: from everywhere in the hollow between the rocks at 79, -106 one walks away', async () => {
  const world = await createWorld({ game, startArea: 'island', keys: ['island'] }), w = world.get('island').world; let n = 0;
  const leaves = (x, y, z) => { for (let k = 0; k < 24; k++) { const b = new Controller(w, MOVE), a = k / 12 * Math.PI * 2; b.probing = true; b.reset({ x, y: y + 0.02, z }, a);
    for (let t = 0; t < 120; t++) { b.step({ moveX: Math.sin(a), moveZ: Math.cos(a), gait: 'run', jumpPressed: k >= 12 && t % 20 === 4, jumpHeld: true }, 1 / 60); if (Math.hypot(b.pos.x - x, b.pos.z - z) > 4) return true; } } return false; };
  for (let x = 71; x <= 83; x += 0.5) for (let z = -111; z <= -102; z += 0.5) { const y = w.surfaceAt(x, z, 99).h; if (world.blocked('island', x, y + 0.02, z, { r: 0.28 })) continue; n++; assert.ok(leaves(x, y, z), `${x}, ${y}, ${z}`); }
  assert.ok(n > 300, `${n}`);
});

test('glowing eyes: who fell out of the world on Settler\'s Isle is back at its start, and still cannot walk in', async () => {
  const world = await createWorld({ game, startArea: 'homestead', keys: ['homestead'] }), w = world.get('homestead').world, end = outOfWorldY(w, MOVE.respawnY), s = world.spawnPoint('homestead');
  const go = (from) => checkMove({ game, world, pvp: { barred: () => true } }, { area: 'homestead', character: { level: 30, vocation: 'knight', look: {}, data: {} }, topLevel: -1, pos: { ...from, yaw: 0 },
    motion: { at: 0, since: 0, budget: 5, groundY: from.y, air: 0, first: false, fixAt: -Infinity, badSince: null, refused: 0 } }, { area: 'homestead', x: s.x, y: s.y, z: s.z, yaw: 0 }, 1000 / 15);
  assert.equal(go({ x: 5000, y: end + 2, z: 5000 }), null);
  assert.equal(go({ x: s.x + 200, y: s.y, z: s.z }), 'zone');
});

test('the building list and messages over a talk keep out of the way', () => {
  assert.match(page, /@media \(max-height: 800px\) and \(min-width: 900px\) \{ body:not\(\.touch\) #build-bar \{ left: auto; right: 14px;/);
  assert.match(page, /const aside = innerHeight <= 800 && innerWidth >= 900;/, 'the same sizes in the code that lifts it');
  assert.match(page, /\(orientation: landscape\) \{ body\.touch:has\(#npc-chat:not\(\[hidden\]\)\):not\(:has\(#npc-chat \.npc-shop\)\) #toast \{ left:/);
});
