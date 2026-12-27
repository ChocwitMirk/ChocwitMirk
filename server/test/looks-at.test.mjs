// Whom a creature looks at. Online every page turned its head to the player who sat at it, so on your screen an orc biting your friend looked away
// from them, at you. The page now knows whom it bit or shot at last, and forgets it after a while.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules, { Creatures } = game['app/view/creatures.js'], Net = game['app/net/server-net.js'].ServerNet;

test('a creature looks at the player it is after, on everybody\'s screen', () => {
  const you = { x: 3, y: 0, z: 0 }, friend = { view: { root: { position: new THREE.Vector3(0, 0, 3) } } }, wild = {};
  const net = Object.assign(Object.create(Net.prototype), { myId: 1, remotes: new Map([[2, friend]]) }), all = Object.assign(Object.create(Creatures.prototype), { _player: you });
  // it stands at 0, 0 and faces +z, where the friend is; you are at its left
  const look = () => {
    const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Bone(); head.name = 'head'; root.add(body); body.add(head);
    const r = { root, body, model: {}, type: {}, x: 0, y: 0, z: 0, height: 1.7, t: 0, onceT: 0, bite: 0, shown: { yaw: 0 }, net: { wild } };
    all._headOf(r).until = 5; for (let i = 0; i < 60; i++) { all._headBack(r); r.t += 1 / 60; all._lookAt(r, 1 / 60); }
    return r.look.a;
  };
  assert.equal(look(), 0, 'after nobody: it only looks now and then');
  net._after(wild, 2); assert.ok(Math.abs(look()) < 0.01, 'it bites your friend, and looks at them');
  net._after(wild, 1); assert.ok(look() > 0.9, 'it bites you, and looks at you');
  net._after(wild, 7); assert.equal(wild.after.friend, null, 'somebody this page does not see changes nothing');
  wild.after.t -= 6; assert.equal(look(), 0, 'a while later it is over');
});
