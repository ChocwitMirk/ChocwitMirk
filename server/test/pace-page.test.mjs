// L129: on a slow graphics card the page draws nothing new until the last picture is through, so it never stands still for long.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { listModules, loadGameModules } from '../shared/game-modules.mjs';

const { Pace, Warm, paceOf, dropPace, mayRead, wasRead } = loadGameModules().modules['app/view/pace.js'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a graphics card whose work is through when we say so */
const card = () => ({ SIGNALED: 1, flags: [], fenceSync() { const f = { ok: false }; this.flags.push(f); return f; }, flush() {}, deleteSync() {}, isContextLost: () => false, getSyncParameter: (f) => (f.ok ? 1 : 0), done() { for (const f of this.flags) f.ok = true; } });

test('a quick card gets every picture, a slow one the next when the last is through', async () => {
  const gl = card(), p = new Pace(gl);
  assert.ok(p.free()); p.sent(); assert.ok(p.free(), 'one may be on its way');
  await sleep(200); assert.ok(!p.free(), 'late: nothing new'); gl.done(); assert.ok(p.free()); assert.ok(p.slow);
  p.sent(); gl.done(); assert.ok(p.free()); assert.ok(!p.slow, 'and quick again');
});

test('a small picture is read between two big ones on a slow card, and each gets its turn', async () => {
  const gl = card(), r = { getContext: () => gl }, p = paceOf(r); assert.equal(paceOf(r), p);
  p.sent(); assert.ok(mayRead(), 'nobody waits on a quick card'); await sleep(200); assert.ok(!mayRead());
  gl.done(); assert.ok(!p.free(), 'the small one first'); assert.ok(mayRead()); wasRead(); assert.ok(p.free());
  p.sent(); dropPace(r); assert.ok(mayRead(), 'the home screen is gone');
});

test('a new place is drawn a little at a time before its first picture, and everything is left as it was', () => {
  const gl = card(), p = new Pace(gl), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100), drawn = [], light = new THREE.DirectionalLight(); scene.add(light);
  const box = new THREE.BoxGeometry(), stone = new THREE.MeshStandardMaterial(), at = (m, z) => { const o = new THREE.Mesh(box, m); o.position.z = z; scene.add(o); return o; };
  const front = [at(stone, -5), at(new THREE.MeshStandardMaterial(), -5), at(new THREE.MeshStandardMaterial(), -6), at(new THREE.MeshStandardMaterial(), -7)]; at(stone, -9); at(new THREE.MeshStandardMaterial(), 50); at(new THREE.MeshStandardMaterial(), -5).visible = false;
  let target = null; const r = { outputColorSpace: 'srgb', getRenderTarget: () => target, setRenderTarget: (t) => { target = t; }, render: (s, c) => { assert.ok(target?.isXRRenderTarget); assert.equal(target.texture.internalFormat, 'RGBA8', 'or the card refuses the picture'); assert.ok(light.layers.test(c.layers)); drawn.push(s.children.filter((o) => o.isMesh && o.layers.test(c.layers))); } };
  const w = new Warm(r, p), masks = scene.children.map((o) => o.layers.mask); let n = 0;
  while (!w.step('island', scene, camera)) { assert.ok(++n < 50); assert.ok(w.part > 0 && w.part <= 1, 'never more than 100%'); assert.ok(!p.mayRead(), 'item pictures wait'); if (n % 2) assert.equal(w.step('island', scene, camera), false, 'waits for the card'); gl.done(); }
  assert.ok(p.mayRead());
  assert.deepEqual(new Set(drawn.flat()), new Set(front), 'one of each kind that is in view'); assert.ok(drawn.length > 1); assert.equal(drawn.flat().length, 4);
  assert.deepEqual(scene.children.map((o) => o.layers.mask), masks); assert.equal(camera.layers.mask, 1); assert.equal(target, null); assert.ok(front.every((o) => o.frustumCulled));
  assert.ok(w.step('island', scene, camera), 'once for each place'); assert.ok(!w.step('caves', scene, camera));
  r.render = () => { throw new Error('no'); }; const said = console.warn; console.warn = () => {}; try { const bad = new Warm(r, new Pace(card())); bad.step('x', scene, camera); bad.pace.gl.done(); assert.ok(bad.step('x', scene, camera), 'a picture that fails holds nobody up'); } finally { console.warn = said; }
});

test('a window that draws once a second gets a place ready in a few looks, a slow card still gets small pieces', (t) => {
  let now = 1000; t.mock.method(performance, 'now', () => now);
  const looks = (every, card_) => {      // every: ms between two looks; card_: ms the card needs for one thing
    const gl = card(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100), box = new THREE.BoxGeometry(), sizes = []; let ready = 0;
    for (let i = 0; i < 100; i++) { const o = new THREE.Mesh(box, new THREE.MeshStandardMaterial()); o.position.z = -5; scene.add(o); }
    const r = { outputColorSpace: 'srgb', getRenderTarget: () => null, setRenderTarget() {}, render: (s, c) => { const n = s.children.filter((o) => o.layers.test(c.layers)).length; sizes.push(n); ready = now + n * card_; } };
    const w = new Warm(r, new Pace(gl)); let n = 0; while (!w.step('x', scene, camera)) { assert.ok(++n < 2000); now += every; if (now >= ready) gl.done(); }
    return { n, most: Math.max(...sizes) };
  };
  assert.ok(looks(1000, 1).n < 8, 'covered, with a quick card'); assert.ok(looks(16, 1).n < 25);
  assert.ok(looks(16, 100).most <= 6, 'slow card');
});

test('the item pictures ask before they read', () => {
  const code = listModules().map((m) => m.code ?? '').join('\n');
  assert.match(code, /passed\(shot\.f\) && mayRead\(\)/);
});

test('a flag that is through stays through while the reading waits, and is not asked again', () => {
  const src = /function passed\(f\) \{[\s\S]*?\n\}/.exec(listModules().map((m) => m.code ?? '').join('\n'))[0], gone = new Set(); let asked = 0;
  const gl = { SIGNALED: 1, getSyncParameter: (s) => { asked++; assert.ok(!gone.has(s), 'asked for a flag that is gone'); return 1; }, deleteSync: (s) => { gone.add(s); } };
  const passed = new Function('ir', src + '; return passed;')({ getContext: () => gl }), f = { s: {}, t: performance.now() };
  assert.ok(passed(f)); assert.ok(passed(f)); assert.equal(asked, 1);
});
