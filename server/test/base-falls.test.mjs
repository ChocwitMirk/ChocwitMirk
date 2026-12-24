// L54: taking a piece out of a big base asks only what that piece can have held up, and finds the same as asking every piece.
// And a battered or burnt piece keeps its own colours and light, only darker, and gets them back when it's repaired.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const { Build } = loadGameModules().modules['app/game/build.js'];
const seeded = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };

/** a base of three floors on 7 x 7 cells with some of everything missing, and only what stands */
function base(seed) {
  const rnd = seeded(seed), b = Object.create(Build.prototype), P = [], add = (kind, x, y, z, a = 0) => P.push({ kind, tier: 'wood', x, y, z, a });
  b.world = { terrainHeight: () => -50 };
  b.removePiece = function (p) { this.pieces.splice(this.pieces.indexOf(p), 1); };
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
    const x = i * 3, z = j * 3; if (rnd() < 0.9) add('foundation', x, 0, z);
    for (let f = 0; f < 3; f++) {
      const y = f * 3.25;
      if (rnd() < 0.16) add(['wall', 'window', 'doorframe'][Math.floor(rnd() * 3)], x, y, z - 1.5);
      if (rnd() < 0.14) add('wall', x - 1.5, y, z, Math.PI / 2);
      if (rnd() < 0.12) add('pillar', x - 1.5, y, z - 1.5);
      if (rnd() < 0.9) add('ceiling', x, y + 3, z);
      if (rnd() < 0.08) add('stairs', x, y, z);
      if (rnd() < 0.08) add('fence', x + 1.5, y, z, Math.PI / 2);
      if (rnd() < 0.1) add('bed', x, y, z);
    }
    if (rnd() < 0.4) add('roof', x, 9.75, z);
  }
  for (const w of P.filter((p) => p.kind === 'doorframe')) add('door', w.x, w.y, w.z, w.a);
  b.pieces = P; b.settle.call(Object.assign(b, { save() {} }));
  return { b, rnd };
}

test('what falls when a piece is taken away is what every piece asked says', () => {
  let fell = 0, all = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const { b, rnd } = base(seed);
    for (let k = 0; k < 25 && b.pieces.length > 40; k++) {
      const L = k % 3 ? b.pieces.filter((q) => ['foundation', 'wall', 'window', 'doorframe', 'pillar'].includes(q.kind)) : b.pieces, p = L[Math.floor(rnd() * L.length)], before = [...b.pieces];
      b.removePiece(p); const n = b.fallAround(p), now = new Set(b.pieces);
      b.pieces = before.filter((q) => q !== p); const want = b.settle();
      assert.deepEqual(before.filter((q) => now.has(q)), b.pieces, `base ${seed}, ${p.kind} ${k}`); assert.equal(n, want);
      fell += n; all++;
    }
  }
  assert.ok(all > 80 && fell > 60, `${fell} fell in ${all} goes`);
});

test('a battered lantern stays a lantern with its light, a burnt bed keeps its blanket, and a repair brings both back', () => {
  const b = Object.create(Build.prototype), iron = new THREE.MeshStandardMaterial({ color: 0x3a3a3e }), lamp = new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb84a, emissiveIntensity: 1.2 });
  const mesh = new THREE.Group(); for (const m of [iron, lamp]) mesh.add(new THREE.Mesh(new THREE.BoxGeometry(), m));
  const p = { kind: 'decor', tier: 'wood', hp: 40, maxHp: 100, mesh }, look = () => mesh.children.map((o) => o.material);
  b.restyle(p); const [a, l] = look();
  assert.notEqual(l, lamp); assert.equal(l.emissive.getHex(), 0xffb84a); assert.equal(l.emissiveIntensity, 1.2); assert.ok(l.color.r < lamp.color.r && l.color.r > l.color.b); assert.notEqual(a.color.getHex(), l.color.getHex());
  b.restyle(p); assert.deepEqual(look(), [a, l], 'not darker each time, and one material for all that look so');
  p.burnt = true; b.restyle(p); assert.ok(look()[1].color.r < l.color.r);
  p.burnt = false; p.hp = 100; b.restyle(p); assert.equal(look()[0], iron); assert.equal(look()[1], lamp);
});

test('a head that loads after the battered trophy it is on looks as battered; one for a trophy that is gone is left alone (L60)', () => {
  const b = Object.create(Build.prototype), wood = new THREE.MeshStandardMaterial({ color: 0x7a4e2a }), fur = new THREE.MeshStandardMaterial({ color: 0xc09060 });
  const part = (m) => new THREE.Mesh(new THREE.BoxGeometry(), m), mesh = new THREE.Group(), head = part(fur); mesh.add(part(wood));
  const p = { kind: 'decor', tier: 'wood', hp: 40, maxHp: 100, mesh }; b.restyle(p); const plaque = mesh.children[0].material;
  mesh.add(head); b.late(p, mesh);
  assert.ok(head.material !== fur && head.material.color.r < fur.color.r); assert.equal(mesh.children[0].material, plaque, 'the plaque not darker again');
  p.hp = 100; b.restyle(p); assert.equal(head.material, fur);
  const old = new THREE.Group(), other = part(fur); old.add(other); p.hp = 40; b.late(p, old); assert.equal(other.material, fur);
});
