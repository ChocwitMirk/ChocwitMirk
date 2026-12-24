// Hoods and wizard hats stay off the face when the head bows (L42, L75), measured on the outfits' own models.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const { HOOD_TILT, hoodTilt, hoodSkeleton, OUTFITS } = loadGameModules().modules['app/view/outfits.js'];
const HEAD = 1.3, DEG = Math.PI / 180;      // metres up to the middle of the head, on the standing model

/** the points of a head piece, and how much each follows the head */
function piece(file) {
  let d = readFileSync(new URL(`../../games/looting-legends-playtest/assets/outfits/${file}.glb`, import.meta.url));
  if (d[0] === 0x1f && d[1] === 0x8b) d = gunzipSync(d);
  const n = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + n)), bin = 28 + n, at = j.meshes[0].primitives[0].attributes;
  const read = (i) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], k = { VEC3: 3, VEC4: 4 }[a.type], [size, get] = { 5126: [4, 'readFloatLE'], 5123: [2, 'readUInt16LE'], 5121: [1, 'readUInt8'] }[a.componentType];
    const o = bin + (v.byteOffset || 0) + (a.byteOffset || 0), step = v.byteStride || size * k;
    return Array.from({ length: a.count }, (_, p) => Array.from({ length: k }, (_, c) => d[get](o + p * step + c * size) / (a.normalized ? 2 ** (8 * size) - 1 : 1)));
  };
  const joints = JSON.stringify(j).match(/"joints":(\["[^\]]*\])/), names = JSON.parse(joints[1]).map((x) => x.replace(/\./g, '')), P = read(at.POSITION), J = read(at.JOINTS_0), W = read(at.WEIGHTS_0);
  return P.map((p, i) => ({ p, head: J[i].reduce((s, b, k) => s + (names[b] === 'spine005' ? W[i][k] : 0), 0) }));
}

/** a body of two bones with the head bowed by so many degrees, and the skeleton a head piece gets on it */
function bowed(file, deg) {
  const root = new THREE.Bone(), head = new THREE.Bone(); root.name = 'spine'; head.name = 'spine005'; head.position.y = HEAD - 0.2; root.add(head); root.updateMatrixWorld(true);
  const body = { skeleton: new THREE.Skeleton([root, head]) };
  head.rotation.x = deg * DEG; root.updateMatrixWorld(true); body.skeleton.update();
  const sk = hoodSkeleton(body, file); if (sk !== body.skeleton) sk.update();
  const M = (s) => new THREE.Matrix4().fromArray(s.boneMatrices, 16);
  return { own: sk !== body.skeleton, hood: M(sk), head: M(body.skeleton) };
}

/** how far above the eyes the rim in front of the face hangs, as seen from straight ahead (metres) */
function rimOverEyes(pts, m) {
  const eyes = new THREE.Vector3(0, HEAD - 0.05, 0.4).applyMatrix4(m.head);
  const front = pts.filter((q) => q.head > 0.9 && Math.abs(q.p[0]) < 0.08 && q.p[2] > 0.3).map((q) => new THREE.Vector3(...q.p).applyMatrix4(m.hood));
  assert.ok(front.length > 10, 'the piece reaches out in front of the face');
  return Math.min(...front.map((v) => v.y)) - eyes.y;
}

test('the rim of a hood or wizard hat hangs no lower over the eyes with the head bowed than standing', () => {
  for (const file of Object.keys(HOOD_TILT)) {
    const pts = piece(file), stand = rimOverEyes(pts, bowed(file, 0));
    for (const deg of [16, 24, 32, 41, 47]) {      // sneaking, riding and swimming bow it this much; 41 is the look around while sneaking, 47 the swim stroke (L75)
      const m = bowed(file, deg), now = rimOverEyes(pts, m), before = rimOverEyes(pts, { hood: m.head, head: m.head });
      assert.ok(now > stand - 0.03, `${file}, bowed ${deg} degrees: ${now.toFixed(2)} m over the eyes, ${stand.toFixed(2)} standing`);
      assert.ok(now > before + 0.04, `${file}, bowed ${deg} degrees: higher than without the turn (${before.toFixed(2)})`);
    }
  }
});

test('a Ranger\'s hood stays nearly upright as far as sneaking and swimming bow the head (L75)', () => {
  for (const file of ['ranger_hood', 'evilranger_hood']) for (const deg of [16, 32, 41, 47]) {
    const front = new THREE.Vector3(0, 0, 1).transformDirection(bowed(file, deg).hood), down = Math.asin(-front.y) / DEG;
    assert.ok(down < 8, `${file} hangs ${down.toFixed(0)} degrees down with the head bowed ${deg}`);
  }
});

test('a hood sits as it was made while the head is up, and never turns further than its limit', () => {
  for (const [file, { max }] of Object.entries(HOOD_TILT)) {
    for (const deg of [0, -20, -60]) { const m = bowed(file, deg); m.hood.elements.forEach((x, i) => assert.ok(Math.abs(x - m.head.elements[i]) < 1e-5, `${file} at ${deg}`)); }
    let last = 0;
    for (let a = 0; a <= 90; a++) { const t = hoodTilt(a * DEG, max); assert.ok(t >= last && t <= max && t <= a * DEG + 1e-9 && t - last < 1.01 * DEG, `${file} at ${a} degrees`); last = t; }
  }
});

test('every hood in the list is one an outfit wears, and other pieces keep the body\'s own skeleton', () => {
  const files = OUTFITS.flatMap((o) => [o.pieces || [], ...(o.styles || []).map((s) => s.pieces)]).flat().map((p) => p.file);
  for (const file of Object.keys(HOOD_TILT)) { assert.ok(files.includes(file), file); assert.equal(bowed(file, 20).own, true); }
  for (const file of files) if (!HOOD_TILT[file]) assert.equal(bowed(file, 20).own, false, file);
});
