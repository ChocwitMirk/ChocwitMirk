// F67: in first person a spear or arrow in a creature is drawn shorter where it points at your eyes (the page's fpShortStuck)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const from = page.indexOf('const FP_STUCK = {'), to = page.indexOf("/** weapon, shield / light and pack on a character's sockets", from);
const rig = { blend: 1 }, camera = new THREE.PerspectiveCamera(), creatures = { list: [] };
const { short, FP_STUCK } = new Function('THREE', 'rig', 'camera', 'creatures', 'SPEAR_IN', page.slice(from, to) + '; return { short: fpShortStuck, FP_STUCK };')(THREE, rig, camera, creatures, 0.18);

const HIT = new THREE.Vector3(3, 1.2, 2);
/** a creature that is turned and scaled, with a spear or arrow that sticks out of it toward +X. Returns how much is drawn from a place, and how far its end is from the eyes */
function stuck(kind, half, deep) {
  const root = new THREE.Group(), m = new THREE.Group(), away = new THREE.Vector3(-1, -0.15, 0).normalize();
  root.scale.setScalar(1.7); root.rotation.y = 1; root.position.set(3, 0, 2); root.add(m); root.updateMatrixWorld(true);
  m.userData.half = half; m.scale.setScalar(1 / 1.7);
  m.quaternion.copy(root.quaternion).invert().multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), away));
  m.position.copy(HIT).addScaledVector(away, -(half - deep)).applyMatrix4(root.matrixWorld.clone().invert());
  creatures.list = [{ x: 3, z: 2, radius: 0.4, root, [kind]: [{ mesh: m }] }];
  const was = [m.position.clone(), m.scale.clone()];
  return (degrees, metres) => {
    const a = degrees * Math.PI / 180;
    camera.position.set(3 + Math.cos(a) * metres, 1.5, 2 + Math.sin(a) * metres); camera.updateMatrixWorld();
    short(true);
    const end = m.localToWorld(new THREE.Vector3(0, 0, -half)), out = { drawn: end.distanceTo(HIT), eyes: end.distanceTo(camera.position) };
    short(false);
    assert.ok(m.position.equals(was[0]) && m.scale.equals(was[1]), 'after the drawing it is as it was');
    return out;
  };
}

for (const [kind, half, deep] of [['spears', 0.835, 0.18], ['arrows', 0.35, 0.06]]) test(`${kind} in a creature stay out of your face in first person`, () => {
  const full = 2 * half - deep, look = stuck(kind, half, deep), whole = (o) => Math.abs(o.drawn - full) < 1e-6;
  rig.blend = 1;
  for (const m of [2, 2.5, 3, 4]) assert.ok(look(0, m).eyes > FP_STUCK.near - 0.01, `from ${m} m`);
  assert.ok(Math.abs(look(0, 1.2).drawn - FP_STUCK.stub) < 0.01, 'close up a stub is left');
  for (const a of [90, 135, 180, 270]) assert.ok(whole(look(a, 2)), `from ${a} degrees round it, it is whole`);
  let was = null;
  for (let a = 0; a <= 360; a++) { const { drawn } = look(a, 1.6); if (was !== null) assert.ok(Math.abs(drawn - was) < 0.15, 'no jumps as you walk round it'); was = drawn; }
  rig.blend = 0;
  assert.ok(whole(look(0, 1.2)), 'from behind it is whole');
});
