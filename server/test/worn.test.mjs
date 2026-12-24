// L64: what people wear and hold is drawn in fewer pieces, and looks the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { joinWorn } = modules['app/view/cull.js'], { GEAR } = modules['app/view/rig.js'], { Carry } = modules['app/game/carry.js'];

/** every triangle that is drawn: its three corners, its color and whether it throws a shadow */
function triangles(root) {
  const out = [], v = new THREE.Vector3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const { position } = o.geometry.attributes, x = o.geometry.index, n = x ? x.count : position.count;
    for (let i = 0; i < n; i += 3) {
      const at = [0, 1, 2].map((k) => v.fromBufferAttribute(position, x ? x.getX(i + k) : i + k).applyMatrix4(o.matrixWorld).toArray().map((c) => (Math.round(c * 1e4) / 1e4 || 0)).join());
      out.push(`${at.join(' ')} ${o.material.color.getHexString()} ${o.material.roughness} ${o.castShadow}`);
    }
  });
  return out.sort();
}
const pieces = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh) n++; }); return n; };

test('a backpack is the same triangles in far fewer pieces', () => {
  for (const [name, make, most] of [['backpack', () => GEAR.backpack(), 12], ['green backpack', () => GEAR.backpack(0x4f8f45, 0x8a6a3c), 12]]) {
    const g = new THREE.Group(); g.add(make()); g.rotation.set(0.3, 1, -0.4); g.position.set(3, 1, -2);
    const was = pieces(g), before = triangles(g);
    joinWorn(g);
    assert.ok(pieces(g) <= most && pieces(g) < was, `${name}: ${was} pieces, now ${pieces(g)}`);
    assert.deepEqual(triangles(g), before, name);
  }
});

test('what moves or is looked for by name is left alone', () => {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial(), box = () => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  const string = box(), flame = box(), marked = new THREE.Group(), inside = box(), mirrored = box(), hidden = box();
  string.name = 'bowstring'; flame.onBeforeRender = () => {}; marked.userData.spin = 1; marked.add(inside); mirrored.scale.x = -1; hidden.visible = false;
  g.add(box(), box(), string, flame, marked, mirrored, hidden);
  joinWorn(g);
  assert.equal(pieces(g), 6);
  for (const [o, parent] of [[string, g], [flame, g], [inside, marked], [mirrored, g], [hidden, g]]) assert.equal(o.parent, parent);
});

test('arrows lying about are drawn together, each where it lies, until one is taken or lifted', () => {
  const scene = new THREE.Group(), carry = new Carry({ scene }), tip = new THREE.MeshStandardMaterial({ color: 0x808080 }), wood = new THREE.MeshStandardMaterial({ color: 0x8a5a32 });
  carry.save = () => {};
  carry.attach({ surfaceAt: () => ({ h: 0 }) }, scene, 'island');
  const shaft = new THREE.BoxGeometry(0.02, 0.02, 0.6), point = new THREE.ConeGeometry(0.03, 0.1, 5);
  const drop = (k) => {
    const o = carry.add({ id: `a${k}`, kind: 'item', item: 2544, mesh: new THREE.Group(), x: k, y: 0.5, z: -k }, false), m = new THREE.Group();
    const a = new THREE.Mesh(shaft, wood), b = new THREE.Mesh(point, tip); b.position.z = 0.35; m.add(a, b);
    m.traverse((q) => { q.castShadow = true; }); m.rotation.set(0.4 * k, k, 0.1); m.position.y = 0.02;
    o.mesh.rotation.set(0, 0, 0); o.mesh.add(m);
    return [o, m];
  };
  /** the places of all points drawn, whoever draws them */
  const drawn = () => {
    const out = [], v = new THREE.Vector3(), M = new THREE.Matrix4(); scene.updateMatrixWorld(true);
    (function walk(o) {
      if (!o.visible) return;
      if (o.isMesh) for (let c = 0; c < (o.isInstancedMesh ? o.count : 1); c++) {
        M.copy(o.matrixWorld); if (o.isInstancedMesh) { const I = new THREE.Matrix4(); o.getMatrixAt(c, I); M.multiply(I); }
        const { position } = o.geometry.attributes; for (let i = 0; i < position.count; i++) out.push(v.fromBufferAttribute(position, i).applyMatrix4(M).toArray().map((x) => (Math.round(x * 1e3) / 1e3 || 0)).join());
      }
      o.children.forEach(walk);
    })(scene);
    return out.sort();
  };
  const shown = () => { let n = 0; scene.traverseVisible((o) => { if (o.isMesh) n++; }); return n; };
  const all = [...Array(50).keys()].map(drop), before = drawn();
  assert.equal(shown(), 100);
  for (const [o, m] of all) carry.lay(o, m);
  assert.equal(shown(), 2, 'one for the wood and one for the points');
  assert.deepEqual(drawn(), before);
  carry.pick = Carry.prototype.pick; carry.pick(all[7][0]);
  assert.equal(shown(), 4, 'the one you hold is drawn by itself again');
  assert.deepEqual(drawn(), before);
  for (const [o] of all) carry.remove(o);
  assert.equal(shown(), 0);
  const [o, m] = drop(3); carry.lay(o, m); carry.attach(carry.world, new THREE.Group(), 'island');
  assert.equal(shown(), 0, 'nothing stays behind on a map you left');
});

// L68: what another player holds, in one piece for all its looks
const { onePiece } = modules['app/view/cull.js'];
/** every corner that is drawn: where, which way it faces, its color, how rough, how much like metal, how bright */
function corners(root) {
  const out = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), nm = new THREE.Matrix3(), r = (x, k = 100) => Math.round(x * k) / k || 0;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const { geometry: g, material: m } = o, at = g.attributes, I = g.index, n = I ? I.count : at.position.count, k = m.userData.glow || 0, e = m.emissiveIntensity; nm.getNormalMatrix(o.matrixWorld);
    const p = (i) => new THREE.Vector3().fromBufferAttribute(at.position, I ? I.getX(i) : i).applyMatrix4(o.matrixWorld);
    for (let i = 0; i < n; i++) {
      const q = I ? I.getX(i) : i, c = ['r', 'g', 'b'].map((x, j) => m.color[x] * (m.vertexColors ? at.color.getComponent(q, j) : 1));
      if (m.flatShading) { const t = i - (i % 3); v.copy(p(t)); a.copy(p(t + 1)).sub(v); b.copy(p(t + 2)).sub(v); a.cross(b).normalize(); } else a.fromBufferAttribute(at.normal, q).applyNormalMatrix(nm);
      const look = at.aLook ? [at.aLook.getX(q), at.aLook.getY(q)] : [m.roughness, m.metalness], glow = at.aGlow ? [0, 1, 2].map((j) => at.aGlow.getComponent(q, j)) : ['r', 'g', 'b'].map((x, j) => m.emissive[x] * e + c[j] * k);
      out.push([...p(i).toArray().map((x) => r(x, 1000)), ...a.toArray().map((x) => r(x, 10)), ...c.map((x) => r(x)), ...look.map((x) => r(x)), ...glow.map((x) => r(x, 50)), o.castShadow].join());
    }
  });
  return out.sort();
}
const held = () => {
  const std = (o) => new THREE.MeshStandardMaterial(o), glow = std({ vertexColors: true, roughness: 0.4 }); glow.onBeforeCompile = () => {}; glow.userData.glow = 0.5;
  const colored = new THREE.BoxGeometry(0.1, 0.1, 0.5).toNonIndexed(); colored.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colored.attributes.position.count * 3).map((_, i) => (i % 7) / 7), 3));
  const g = new THREE.Group(), add = (geo, mat, x) => { const m = new THREE.Mesh(geo, mat); m.position.x = x; m.rotation.y = x; m.castShadow = true; g.add(m); return m; };
  add(colored, std({ vertexColors: true, roughness: 0.2, metalness: 0.4 }), 0); add(colored, glow, 0.2); add(new THREE.ConeGeometry(0.1, 0.3, 5), std({ color: 0x40a060, flatShading: true, roughness: 0.6 }), 0.4);
  add(new THREE.SphereGeometry(0.1, 8, 6), std({ color: 0xc02020, emissive: 0x401000, emissiveIntensity: 0.6, roughness: 0.4, metalness: 0.2 }), 0.6);
  return g;
};

test('a weapon of many looks is drawn in one piece and keeps every look', () => {
  const g = held(), before = corners(g); g.position.set(2, 1, 0); g.rotation.set(0.2, 1, 0); const moved = corners(g); assert.notDeepEqual(moved, before);
  onePiece(g);
  assert.equal(pieces(g), 1);
  assert.deepEqual(corners(g), moved);
  const other = onePiece(held()); assert.equal(other.children[0].geometry, g.children[0].geometry, 'two who hold the same share its shape');
});

test('ice, pictures, a string and what is hidden stay as they are', () => {
  const g = held(), extra = (mat, o = {}) => { const m = Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat), o); g.add(m); return m; }, std = (o) => new THREE.MeshStandardMaterial(o);
  const own = std({}); own.onBeforeCompile = () => {};
  const kept = [extra(std({ transparent: true, opacity: 0.9 })), extra(std({ map: new THREE.Texture() })), extra(std({ side: THREE.DoubleSide })), extra(own), extra(std({}), { name: 'bowstring' }), extra(std({}), { visible: false })];
  onePiece(g);
  assert.equal(pieces(g), 1 + kept.length);
  for (const m of kept) assert.equal(m.parent, g);
});
