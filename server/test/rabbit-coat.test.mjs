// F139: the first rabbit's coat is made a little at a time, so the page doesn't stand still (the look itself: handoff/F133.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { dressRabbit } = modules['app/view/creature-coats.js'];
const NAMES = ['spine006', 'pelvis', 'tail', 'face', ...['L', 'R'].flatMap((s) => ['ear1', 'shoulder', 'hand', 'thigh', 'foot'].map((n) => n + s))];
/** a stand-in for the file's rabbit: two pieces, 40 points for every bone */
function rabbit() {
  const model = new THREE.Group(), bones = NAMES.map((name) => Object.assign(new THREE.Bone(), { name })), mats = [];
  for (let piece = 0; piece < 2; piece++) {
    const P = [], I = [], W = []; NAMES.forEach((n, b) => { for (let i = 0; i < 40; i++) { P.push(Math.sin(b * 7 + i) * -2, Math.cos(b * 3 + i * 2) + 1, Math.sin(b + i * 5) * 0.4 + piece * 0.01); I.push(b, 0, 0, 0); W.push(1, 0, 0, 0); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4));
    const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial()); m.bind(new THREE.Skeleton(bones)); mats.push(m.material); model.add(m);
  }
  return { model, mats };
}
const coat = (r) => { const all = []; r.model.traverse((o) => { if (o.isSkinnedMesh) all.push(o); }); assert.equal(all.length, 1, 'one piece'); return all[0].geometry; };

test('others get their turn while the first rabbits are made, and rabbits asked for at once share the work', async () => {
  const a = rabbit(), b = rabbit(), c = rabbit(); let turns = 0; const tick = setInterval(() => turns++, 0);
  await Promise.all([dressRabbit(a.model, 'brown', a.mats), dressRabbit(b.model, 'silver', b.mats), dressRabbit(c.model, 'brown', c.mats)]);
  clearInterval(tick); assert.ok(turns >= 4, turns + ' turns');
  assert.equal(coat(a), coat(c)); assert.notEqual(coat(a), coat(b)); assert.equal(coat(a).attributes.skinIndex, coat(b).attributes.skinIndex);
  assert.deepEqual([a.mats.length, b.mats.length], [1, 1]);
});

test('every point of the coat hangs on bones of its own part, an ear on the ear and a paw on the paw', async () => {
  const r = rabbit(); await dressRabbit(r.model, 'brown', r.mats);
  const { position: p, skinIndex: s, skinWeight: w } = coat(r).attributes; assert.equal(s.count, p.count);
  for (let i = 0; i < p.count; i++) {
    const on = [0, 1, 2, 3].filter((k) => w.getComponent(i, k) > 0).map((k) => NAMES[s.getComponent(i, k)]);
    assert.ok(on.length && Math.abs([0, 1, 2, 3].reduce((m, k) => m + w.getComponent(i, k), 0) - 1) < 1e-5, 'point ' + i);
    if (p.getY(i) > 1.75) assert.ok(on.every((n) => /^ear/.test(n)), i + ': ' + on);   // only the ears reach this high
    if (p.getY(i) < 0.05) assert.ok(on.every((n) => /shoulder|hand|thigh|foot/.test(n)), i + ': ' + on);
  }
});
