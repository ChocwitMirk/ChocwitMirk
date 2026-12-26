// F136: in third person your own body fades when a wall pushes the camera up against it (the page's fadeOwn), and nobody else's
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const from = page.indexOf('const OWN_FADE = {'), to = page.indexOf('// F67 (Freddy: a spear thrown', from);
const camera = new THREE.PerspectiveCamera(), rig = { blend: 0, obstructed: true, wantDist: 4.8 }, hero = { loaded: true, root: new THREE.Group() }, menu = {};
const renderer = { compileAsync: async () => {} };
const { fadeOwn, ownFade, OWN_FADE } = new Function('THREE', 'rig', 'camera', 'hero', 'menu', 'renderer', 'scene', page.slice(from, to) + '; return { fadeOwn, ownFade, OWN_FADE };')(THREE, rig, camera, hero, menu, renderer, null);

const sword = new THREE.MeshStandardMaterial({ color: 0x808080 }), mine = new THREE.Mesh(new THREE.BoxGeometry(), sword), theirs = new THREE.Mesh(new THREE.BoxGeometry(), sword);
hero.root.add(mine);
/** the camera this far behind the body: was it drawn with a stand-in, and how much of it? */
function drawn(d) {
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
  for (const [o, k, v] of [[rig, 'blend', 1], [rig, 'obstructed', false], [menu, 'open', true]]) {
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
