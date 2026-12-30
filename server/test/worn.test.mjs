// L64: what people wear and hold is drawn in fewer pieces, and looks the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { joinWorn } = modules['app/view/cull.js'], { GEAR } = modules['app/view/rig.js'], { Carry } = modules['app/game/carry.js'];

const paint = new THREE.Color(), tint = (o, i) => { paint.copy(o.material.color); if (o.material.vertexColors) paint.multiply(new THREE.Color().fromBufferAttribute(o.geometry.attributes.color, i)); return paint.getHexString(); };   // the color may be in its points
/** every triangle that is drawn: its three corners, its color and whether it throws a shadow */
function triangles(root) {
  const out = [], v = new THREE.Vector3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const { position } = o.geometry.attributes, x = o.geometry.index, n = x ? x.count : position.count;
    for (let i = 0; i < n; i += 3) {
      const at = [0, 1, 2].map((k) => v.fromBufferAttribute(position, x ? x.getX(i + k) : i + k).applyMatrix4(o.matrixWorld).toArray().map((c) => (Math.round(c * 1e4) / 1e4 || 0)).join());
      out.push(`${at.join(' ')} ${tint(o, x ? x.getX(i) : i)} ${o.material.roughness} ${o.castShadow}`);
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
  assert.equal(shown(), 1, 'the wood and the points in one');
  assert.deepEqual(drawn(), before);
  carry.pick = Carry.prototype.pick; carry.pick(all[7][0]);
  assert.equal(shown(), 3, 'the one you hold is drawn by itself again');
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

// L84: things on the ground
test('things that lie still are drawn together, and by themselves as soon as they move, are hidden or are picked up', (t) => {
  t.mock.method(performance, 'now', () => 1);      // L220: a frame lays things for 8 ms and leaves the rest to the next (L116, tested below). On a busy computer four took longer
  const scene = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xffc040, metalness: 0.8, roughness: 0.3 }), red = new THREE.MeshStandardMaterial({ color: 0xc02020 });
  const heap = () => { const g = new THREE.Group(); g.userData.flat = true; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 9), i % 3 ? gold : red); m.position.set(i * 0.02, i * 0.005, 0); m.rotation.y = i; g.add(m); } return g; };
  const carry = new Carry({ scene, artFor: heap }); carry.save = () => {};
  carry.attach({ surfaceAt: () => ({ h: 0 }), nearRect: () => [] }, scene, 'island');
  const id = 2148, you = { x: 9, y: 0, z: 9 }, frame = () => carry.update(0.016, you, 0, false);
  const shown = () => { let n = 0; scene.traverseVisible((o) => { if (o.isMesh) n++; }); return n; };
  /** where the heaps are drawn, in one go or not */
  const places = () => {
    const out = [], M = new THREE.Matrix4(); scene.updateMatrixWorld(true);
    scene.traverseVisible((o) => { if (o.isMesh) for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) { if (o.isInstancedMesh) o.getMatrixAt(i, M); else M.identity(); M.premultiply(o.matrixWorld); out.push([12, 13, 14].map((k) => Math.round(M.elements[k] * 100) / 100 || 0).join()); } });
    return out.sort();
  };
  const all = [0, 1, 2, 3].map((k) => carry.addItem(id, 50, k, 0, { save: false, y: 0 }));
  assert.ok(all.every(Boolean));
  assert.equal(shown(), 4, 'a heap of twelve coins is one piece');
  const before = places();
  frame();
  assert.equal(shown(), 1); assert.deepEqual(places(), before);
  assert.equal(all.filter((o) => o.laid.as.parent === scene).length, 4, 'the grass still finds them');

  all[1].mesh.position.y = 2; frame();
  assert.equal(shown(), 2, 'one that falls is drawn by itself'); assert.ok(places().includes('1,2,0'));
  frame(); assert.equal(shown(), 1); assert.ok(places().includes('1,2,0'), 'and lies where it came down');
  all[2].mesh.visible = false; frame(); assert.equal(places().length, 3, 'a hidden one is not drawn');
  all[2].mesh.visible = true; frame(); assert.equal(places().length, 4);
  assert.ok(carry.pick(all[3])); frame(); assert.equal(all[3].laid, null); assert.equal(shown(), 2);
  carry.reshape(all[0]); frame(); assert.equal(places().length, 4, 'a pile that grew is not drawn twice');

  // a thrown spear puts a model of its own in the mesh
  while (all[0].mesh.children.length) all[0].mesh.remove(all[0].mesh.children[0]);
  all[0].mesh.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), red)); frame(); frame();
  assert.equal(all[0].laid, null); assert.equal(places().length, 4);
  // an arrow is laid by whoever shot it, and stays laid
  const arrow = carry.addItem(id, 1, 5, 5, { save: false, y: 0 }), stick = new THREE.Group(); stick.add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.6), red));
  arrow.mesh.remove(arrow.mesh.children[0]); arrow.mesh.add(stick); carry.lay(arrow, stick); frame(); frame();
  assert.equal(arrow.laid?.m, stick); assert.equal(places().length, 5);
  for (const o of [...all, arrow]) carry.remove(o);
  assert.equal(shown(), 0);
});

// L116: two shapes that are each other's mirror have the same numbers but for their signs
test('things are only drawn together when their shapes are the same, mirrored ones too', () => {
  const { Together } = modules['app/view/cull.js'], scene = new THREE.Group(), T = new Together(scene), mat = new THREE.MeshStandardMaterial();
  const shape = (f) => { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array([1, 2, 3, 4, 5, 6, 7, 8, 10].map(f)), 3)); return g; };
  const add = (geo) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat)); scene.add(g); assert.ok(T.add(g)); return T.kinds.size; };
  assert.equal(add(shape((v) => v)), 1); assert.equal(add(shape((v) => v)), 1, 'two of one shape');
  assert.equal(add(shape((v, i) => (i % 3 ? v : -v))), 2, 'mirrored'); assert.equal(add(shape((v, i) => (i === 0 || i === 3 ? -v : v))), 3); assert.equal(add(shape((v) => -v)), 4, 'turned inside out');
  assert.equal(add(shape((v, i) => v + (i === 8 ? 1e-5 : 0))), 5, 'a hair longer');
  const odd = shape((v) => v); odd.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(9).fill(9), 3, true)); assert.equal(add(odd), 6, 'nine bytes of color'); });

test('L116: when hundreds of things come to lie at once, some are drawn together each frame until all are', () => {
  const scene = new THREE.Group(), mat = new THREE.MeshStandardMaterial(), geo = new THREE.BoxGeometry(1, 1, 1); let slow = true;
  const carry = new Carry({ scene, artFor: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat)); return g; } }); carry.save = () => {};
  carry.attach({ surfaceAt: () => ({ h: 0 }), nearRect: () => [] }, scene, 'island');
  const lay = carry.lay; carry.lay = function (o, m) { const t = performance.now(); while (slow && performance.now() - t < 3); lay.call(carry, o, m); };
  for (let k = 0; k < 30; k++) carry.addItem(2148, 1, k, 0, { save: false, y: 0 });
  const laid = () => carry.objs.filter((o) => o.laid).length, frame = () => carry.update(0.016, { x: 9, y: 0, z: 9 }, 0, false);
  frame(); assert.ok(laid() >= 1 && laid() < 10, `${laid()} in the first frame`);
  slow = false; for (let n = 0; laid() < 30; n++) { frame(); assert.ok(n < 40); }
});
