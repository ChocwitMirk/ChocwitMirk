// Glowing eyes tell everybody who may be hit back. They have to sit on the face, not inside the head (L144).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GAME_PAGE, listModules } from '../shared/game-modules.mjs';
import { open } from '../tools/small-character.mjs';
import { usualModels } from '../tools/small-models.mjs';

test('the glow of white and red eyes lies on the character\'s face', () => {
  const file = fs.readFileSync(new URL('assets/characters/leafling/leafling.glb', new URL('.', `file://${GAME_PAGE}`)));
  const { J, get } = open(usualModels(file)), skin = J.skins[0], k = skin.joints.findIndex((n) => /^spine\.?005$/.test(J.nodes[n].name)); assert.ok(k >= 0, 'the head bone');
  const seen = new THREE.Matrix4().fromArray(get(skin.inverseBindMatrices), k * 16), P = get(J.meshes[0].primitives[0].attributes.POSITION);
  const pen = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }), document = { createElement: () => ({ getContext: () => pen }) };
  const { attachEyes } = new Function('THREE', 'document', listModules().find((m) => m.name === 'app/view/eyes.js').code)(THREE, document);
  const root = new THREE.Group(), head = new THREE.Bone(); head.name = 'spine005'; root.add(head);
  const eyes = attachEyes(root, 1.75);
  assert.equal(eyes.group.parent, head, 'they move with the head');
  eyes.set('white'); assert.ok(eyes.group.visible);
  const v = new THREE.Vector3();
  for (const ball of eyes.group.children.filter((o) => o.isMesh)) {
    const at = ball.position.clone().add(eyes.group.position); let face = -1;
    for (let i = 0; i < P.length; i += 3) { v.fromArray(P, i).applyMatrix4(seen); if (Math.hypot(v.x - at.x, v.y - at.y) < 0.03) face = Math.max(face, v.z); }
    assert.ok(face > 0.2 && Math.abs(at.z - face) < 0.02, `eye at ${at.z}, the face at ${face}`);
  }
  eyes.set('none'); assert.equal(eyes.group.visible, false);
});
