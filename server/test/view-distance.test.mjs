// F80: on Low, Medium and Ultra the fog must not change with every trip between the islands (the page's Graphics, view/graphics.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const from = page.indexOf('const PRESETS = {', page.indexOf('// ===== app/view/graphics.js')), to = page.indexOf('\nreturn { get PRESETS()', from);
const Graphics = new Function('THREE', 'window', page.slice(from, to) + '\nreturn Graphics;')({ PCFShadowMap: 1, PCFSoftShadowMap: 2 }, { devicePixelRatio: 1 });

/** the game's own order when you arrive somewhere: a new fog, the graphics settings, and then the sky remembers the fog */
function trips(preset, n) {
  const sky = { base: null }, scene = { fog: null, traverse() {} }, canvas = { clientWidth: 100, clientHeight: 100 };
  const g = new Graphics({ renderer: { setPixelRatio() {}, setSize() {}, domElement: canvas, shadowMap: { enabled: true, type: 2 } }, scene, sky: () => sky,
    camera: { far: 800, updateProjectionMatrix() {} }, settings: { data: {}, save() {} }, creatures: {}, springs: {}, sun: () => null, touch: false });
  const seen = [];
  for (let i = 0; i < n; i++) {
    scene.fog = { near: 80, far: 260 };
    if (i) g.areaChanged();
    sky.base = { fogNear: scene.fog.near, fogFar: scene.fog.far };
    if (!i) g.setPreset(preset);
    seen.push(Math.round(sky.base.fogFar * sky.viewScale));
  }
  return seen;
}

for (const [preset, metres] of [['low', 156], ['medium', 208], ['high', 260], ['ultra', 338]]) {
  test(`${preset}: you see as far after six trips as on the first island`, () => assert.deepEqual(trips(preset, 7), Array(7).fill(metres)));
}
