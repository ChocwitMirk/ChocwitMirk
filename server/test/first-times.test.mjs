// F149: what is made the first time you meet a creature or see a spell is made a little at a time, or beforehand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules, listModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules();

test('work done by turns waits for the picture in between and gives the same', async () => {
  const P = { t: 1000, timers: [], pictures: [] }, code = listModules().find((m) => m.name === 'app/view/turns.js').code;
  const { byTurns } = new Function('document', 'requestAnimationFrame', 'setTimeout', 'performance', code)({ hidden: false, addEventListener() {} }, (f) => P.pictures.push(f), (f) => P.timers.push(f), { now: () => P.t });
  const run = async () => { while (P.timers.length) { P.timers.shift()(); for (let i = 0; i < 5; i++) await null; } };
  let got = null, pictures = 0; byTurns((function* () { let sum = 0; for (let i = 1; i <= 10; i++) { sum += i; P.t += 7; yield; } return sum; })()).then((v) => { got = v; });
  await run(); assert.equal(got, null, 'not all in one go');
  while (got === null && pictures < 20) { pictures++; P.t += 16; for (const f of P.pictures.splice(0)) f(); await run(); }
  assert.equal(got, 55); assert.ok(pictures >= 3, pictures + ' pictures in between');
});

test('two Dogs asked for at once share one new shape', async () => {
  const { remake } = modules['app/view/creature-coats.js'];
  const dog = () => {
    const bones = ['hips', 'spine', 'head'].map((name) => Object.assign(new THREE.Bone(), { name })), P = [], I = [], W = [];
    for (let i = 0; i < 300; i++) { P.push(Math.sin(i * 7) * 0.2, Math.cos(i * 3) * 0.6, Math.sin(i * 2.3) * 0.9); I.push(i % 3, 0, 0, 0); W.push(1, 0, 0, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4));
    const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial()); m.add(...bones); m.bind(new THREE.Skeleton(bones)); const root = new THREE.Group(); root.add(m); return { root, m };
  };
  const a = dog(), b = dog(); await Promise.all([remake(a.root, 'dog'), remake(b.root, 'dog')]);
  assert.equal(a.m.geometry, b.m.geometry);
  const at = a.m.geometry.attributes; assert.equal(at.skinIndex.count, at.position.count, 'every point hangs on bones'); assert.equal(at.skinWeight.count, at.position.count);
});

test('every kind of set of motes has a drawing to get ready beforehand', () => {
  const kinds = modules['app/view/motes.js'].moteKinds();
  assert.deepEqual(kinds.map((o) => Object.keys(o.material.defines).join()), ['FACING', '', 'LIT', 'MARK']);
  assert.ok(kinds.every((o) => o.isInstancedMesh), 'drawn many at once, like the real ones');
});
