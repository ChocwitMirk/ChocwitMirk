// What stands on the maps and used to be drawn piece by piece: ice and glass of one material in one go, the mist of a waterfall left out when you look
// away, and water in the fog left out altogether, but nothing that could still be seen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules;
const { mergeParts, ViewCull } = game['app/view/cull.js'];
const { cookFires, COOK_FIRES } = game['app/game/inventory.js'];
const part = (mat, x) => { const geo = new THREE.BoxGeometry(1, 1, 1); geo.clearGroups(); return { geo, mat, rel: new THREE.Matrix4().makeTranslation(x, 0, 0) }; };

test('icicles of one material become one shape, glass that hides what is behind it stays apart', () => {
  const ice = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.85, depthWrite: false }), solid = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.85 });
  const one = mergeParts([part(ice, 0), part(ice, 3), part(ice, 6)]);
  assert.equal(one.length, 1); assert.equal(one[0].geo.index.count, 108);
  one[0].geo.computeBoundingBox(); assert.deepEqual([one[0].geo.boundingBox.min.x, one[0].geo.boundingBox.max.x], [-0.5, 6.5]);
  assert.equal(mergeParts([part(solid, 0), part(solid, 3)]).length, 2);
  assert.equal(mergeParts([part(ice, 0), part(ice.clone(), 3)]).length, 2, 'two materials may each change by themselves');
});

test('a river is left out only where the fog has hidden all of it', () => {
  const scene = new THREE.Scene(), river = new THREE.Group(), water = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 10), new THREE.ShaderMaterial()); river.add(water); river.userData.veil = true; scene.add(river);
  scene.fog = new THREE.Fog(0xffffff, 70, 210);
  const cull = new ViewCull(scene), cam = new THREE.PerspectiveCamera(60, 1.7, 0.1, 400), sun = new THREE.DirectionalLight(); scene.add(sun, sun.target);
  let now = 10000; const at = (z, x = 0) => { river.position.set(x, 0, z); cull.veils.clear(); cull.nextScan = 0; for (let k = 0; k < 2; k++) cull.frame(cam, sun, (now += 6000)); return river.visible; };
  assert.equal(at(-150), true); assert.equal(at(-212), true, 'its near edge still shows'); assert.equal(at(-260), false);
  assert.equal(at(-190, 160), true, 'the fog goes by depth, not by distance');
  assert.equal(at(-260), false); cull.off(); assert.equal(river.visible, true);
});

test('the campfires of a map are the same as before, asked once or a thousand times', () => {
  const meta = { libraryObjects: [{ lib: 'x', position: [1, 2, 3] }, { lib: 'newisland_campfire', position: [4, 5, 6] }] };
  for (let i = 0; i < 3; i++) assert.deepEqual(cookFires('newisland', meta), [{ x: 4, z: 6 }]);
  meta.libraryObjects.push({ lib: 'newisland_campfire', position: [7, 8, 9] });
  assert.equal(cookFires('newisland', meta).length, 2, 'one more was put down');
  assert.equal(cookFires('lootalulu', null).length, COOK_FIRES.lootalulu.length);
});

test('parts that differ only in their color are one shape, each still in its own color', () => {
  const m = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...more }), red = m(0xff0000), green = m(0x00ff00);
  const one = mergeParts([part(red, 0), part(green, 3)]);
  assert.equal(one.length, 1); assert.equal(one[0].mat.vertexColors, true); assert.equal(one[0].mat.color.getHex(), 0xffffff);
  const { position: P, color: C } = one[0].geo.attributes;
  for (let i = 0; i < P.count; i++) assert.deepEqual([C.getX(i), C.getY(i), C.getZ(i)], P.getX(i) < 1.5 ? [1, 0, 0] : [0, 1, 0]);
  assert.equal(red.color.getHex(), 0xff0000); assert.equal(red.vertexColors, false, 'the paint itself is left as it was');
  assert.equal(mergeParts([part(red, 0), part(green, 3)])[0].mat, one[0].mat, 'every model painted like this shares it');
  const boxes = [new THREE.BoxGeometry(), new THREE.BoxGeometry()].map((geo, i) => ({ geo, mat: [red, green][i], rel: new THREE.Matrix4() }));
  assert.equal(mergeParts(boxes).length, 1, 'a box with a group for each side');
});

test('what looks different in more than its color, or may change by itself, stays apart', () => {
  const m = (more) => new THREE.MeshStandardMaterial({ color: 0x336699, roughness: 0.8, ...more }), other = m({ color: 0xff0000 });
  const two = (a) => assert.equal(mergeParts([part(a, 0), part(other, 3)]).length, 2);
  two(m({ roughness: 0.2 })); two(m({ emissive: 0xffaa00 })); two(m({ map: new THREE.Texture() })); two(m({ transparent: true, opacity: 0.4 })); two(m({ name: 'CM_leaf' })); two(m({ side: THREE.DoubleSide }));
  const known = m({}); known.userData.glow = 1; two(known);
  const wall = part(m({}), 0); wall.geo.setAttribute('cmWall', new THREE.BufferAttribute(new Float32Array(24 * 4), 4)); assert.equal(mergeParts([wall, part(other, 3)]).length, 2, 'brick and stone');
});
