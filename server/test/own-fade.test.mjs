// F136: in third person your own body fades when a wall pushes the camera up against it (the page's fadeOwn), and nobody else's
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const from = page.indexOf('const OWN_FADE = {'), to = page.indexOf('// F67 (Freddy: a spear thrown', from);
const camera = new THREE.PerspectiveCamera(), rig = { blend: 0, pushed: true, wantDist: 4.8 }, hero = { loaded: true, root: new THREE.Group() }, menu = {};
const renderer = { compileAsync: async () => {} };
const { fadeOwn, ownFade, ownFadeEase, OWN_FADE } = new Function('THREE', 'rig', 'camera', 'hero', 'menu', 'renderer', 'scene', page.slice(from, to) + '; return { fadeOwn, ownFade, ownFadeEase, OWN_FADE };')(THREE, rig, camera, hero, menu, renderer, null);

const sword = new THREE.MeshStandardMaterial({ color: 0x808080 }), mine = new THREE.Mesh(new THREE.BoxGeometry(), sword), theirs = new THREE.Mesh(new THREE.BoxGeometry(), sword);
hero.root.add(mine);
/** the camera this far behind the body: was it drawn with a stand-in, and how much of it? */
function drawn(d) {
  OWN_FADE.at = 0;      // each one on its own, without the easing from the one before
  camera.position.set(0, 1.4, -d); camera.updateMatrixWorld();
  fadeOwn(true);
  const out = { faded: mine.material !== sword, k: OWN_FADE.k.value };
  assert.equal(theirs.material, sword, 'somebody else with the same sword stays whole');
  fadeOwn(false);
  assert.equal(mine.material, sword, 'after the drawing it is as it was');
  return out;
}

test('your own body fades little by little as the camera comes closer', async () => {
  drawn(0.6); await new Promise((ok) => setTimeout(ok, 5));      // the first time the graphics card gets ready
  assert.equal(drawn(1.2).faded, false);
  assert.deepEqual(drawn(0.4), { faded: true, k: 0 });
  let was = 0;
  for (let d = 0.4; d < 1.3; d += 0.01) { const k = ownFade(d, 4.8); assert.ok(k >= was && k - was < 0.08, `at ${d}`); was = k; }
  assert.equal(was, 1);
});

test('not in first person, not without a wall, not at your clothes, and not where you put the camera close yourself', () => {
  for (const [o, k, v] of [[rig, 'blend', 1], [rig, 'pushed', false], [menu, 'open', true]]) {
    const old = o[k]; o[k] = v; menu.docked = true;
    assert.equal(drawn(0.6).faded, false, k); o[k] = old;
  }
  assert.equal(ownFade(0.93, 0.93), 1);
});

test('the stand-in follows the colour of the real one, and leaves out dots in the shader', () => {
  const f = OWN_FADE.mats.get(sword), sh = { uniforms: {}, fragmentShader: 'void main() {\n}' };
  sword.color.setHex(0x123456);
  assert.equal(f.color.getHex(), 0x123456);
  f.onBeforeCompile(sh, null);
  assert.equal(sh.uniforms.uOwnFade, OWN_FADE.k);
  assert.match(sh.fragmentShader, /void main\(\) \{\s+if \(.*uOwnFade\) discard;/);
  assert.notEqual(f.customProgramCacheKey(), sword.customProgramCacheKey());
  sword.dispose();
  assert.equal(OWN_FADE.mats.get(sword), undefined);
});

// M33: stepping out from in front of a wall, the body stood there whole while the camera was still inside its head
test('it comes back little by little, goes at once, and does not dance when a hit shakes the camera', () => {
  assert.equal(ownFadeEase(1, 0, 0.016), 0, 'a camera that jumps in');
  assert.equal(ownFadeEase(0.4, 1, 1), 1, 'after a pause');
  let k = 0, n = 0;
  while (k < 1 && n < 60) { const was = k; k = ownFadeEase(k, 1, 0.016); assert.ok(k > was && k - was < 0.25, `${was} to ${k}`); n++; }
  assert.ok(n > 6 && n < 30, `${n} pictures`);
  for (let i = 0, was = k = 0.4; i < 40; i++, was = k) { k = ownFadeEase(k, i % 2 ? 0.3 : 0.5, 0.016); assert.ok(Math.abs(k - was) < 0.06); }
});

test('the camera counts as pushed until it is back where you want it', () => {
  const line = page.match(/this\.pushed = [^;]+;/)[0], step = new Function('wantDist', line), cam = { obstructed: true, colDist: 0.35 };
  step.call(cam, 4.8); assert.equal(cam.pushed, true);
  cam.obstructed = false; cam.colDist = 0.7; step.call(cam, 4.8); assert.equal(cam.pushed, true);
  cam.colDist = 4.78; step.call(cam, 4.8); assert.equal(cam.pushed, false);
  cam.colDist = 0.7; step.call(cam, 0.7); assert.equal(cam.pushed, false, 'close because you put it there');
});
