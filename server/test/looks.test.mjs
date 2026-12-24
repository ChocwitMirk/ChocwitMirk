// How the maps look (L28): night is dark all the way out, street lamps burn at night, and nothing hangs in the air.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules;
const { Sky } = game['app/view/sky.js'], { streetLamps, lampLevel, lampGlows, STREET_LAMP } = game['app/view/street-lamps.js'];
const W = await createWorld({ game, keys: ['lootalulu', 'newisland', 'homestead'] });

/** the sky over a small scene, without its pictures */
function skyAt(hour) {
  const C = (h) => new THREE.Color(h), set = () => Object.fromEntries(['sky', 'fog', 'sun', 'top', 'bot'].map((k) => [k, C(0)]));
  const dot = () => ({ position: new THREE.Vector3(), rotation: {}, material: { color: C(0), uniforms: { uA: {}, uT: {} } } });
  const scene = new THREE.Scene(); scene.background = C(0xbfe6ff); scene.fog = new THREE.Fog(0xcdeeff, 45, 110);
  const sky = Object.assign(Object.create(Sky.prototype), { scene, _now: set(), _noon: set(), dir: new THREE.Vector3(), stars: dot(), moon: dot(), sunDisc: dot() });
  const uniforms = { top: { value: C(0) }, bottom: { value: C(0) } }, dome = { position: new THREE.Vector3(), material: { uniforms } };
  sky.base = { sun: new THREE.DirectionalLight(0xffffff, 2), sunI: 2, hemi: null, dome, bg: scene.background.clone(), fog: scene.fog.color.clone(), fogNear: 45, fogFar: 110 };
  sky.update(0.016, { dayCycle: false, hour }, new THREE.Vector3());
  return { fog: scene.fog.color, bottom: uniforms.bottom.value, night: sky.night };
}
const bright = (c) => Math.max(c.r, c.g, c.b);

test('far away is as dark as the sky at midnight, and as light as ever at noon', () => {
  const night = skyAt(0), noon = skyAt(12);
  assert.equal(night.night, 1);
  assert.ok(bright(night.fog) < 0.005, `the fog at midnight is #${night.fog.getHexString()}`);
  assert.equal(noon.fog.getHexString(), 'cdeeff'); assert.equal(noon.bottom.getHexString(), 'eaf7ff');
});

test('dusk has its own colours, not those of noon', () => {
  const { bottom } = skyAt(18);
  assert.ok(bottom.r > bottom.b * 2, `the sky over the hills at six is orange, not #${bottom.getHexString()}`);
});

test('street lamps burn at night and are out by day', () => {
  assert.equal(lampLevel(0), 0); assert.equal(lampLevel(1), 1); assert.equal(lampLevel(skyAt(12).night), 0); assert.equal(lampLevel(skyAt(0).night), 1);
  for (const key of ['lootalulu', 'newisland', 'homestead']) {
    const area = W.get(key), all = area.meta.itemProps.filter((o) => o.id === STREET_LAMP), lamps = streetLamps({ rook: { meta: area.meta } });
    assert.ok(all.length > 2); assert.equal(lamps.length, all.length, 'every lamp of the map');
    const glow = lampGlows(lamps, (x, z, y) => area.world.surfaceAt(x, z, y + 1).h);
    assert.ok(glow.group.children.length <= 2, 'one or two draw calls, however many lamps');
    glow.group.traverse((o) => assert.ok(!o.isLight, 'the glow is no real light: those make every picture slower'));
    glow.update(0, 60); assert.equal(glow.group.visible, false); glow.update(1, 60); assert.equal(glow.group.visible, true);
  }
});

test('trees and plants stand on the ground', () => {
  for (const key of ['lootalulu', 'newisland']) {
    const area = W.get(key), hang = [];
    for (const o of area.meta.editorObjects) {
      if (!/^(biome\.(?!lily)|nature\.(tree|bush|fern|rocks|flowers))/.test(o.assetId || '')) continue;
      const [x, y, z] = o.position, gap = y - area.world._hf(x, z);
      if (gap > 0.6) hang.push(`${o.name} at ${x}, ${y}, ${z} hangs ${gap.toFixed(1)} m up`);
    }
    assert.deepEqual(hang, [], key);
  }
});

test('walls on a slope reach the ground all along (M3, M4, M6; broken ruins may lean)', () => {
  // kit walls are 2 m long and 3.54 m high, castle walls 4 m (asset definitions in the game page); scale and turn as placed
  const SPEC = (id) => (/^kit\.wall(_[a-z]+)?\.(?!ruin)[a-z]+$/.test(id) ? [2, 0.4] : id === 'kit.castle.wall' ? [4, 1] : null);
  for (const key of ['newisland', 'homestead', 'lootalulu']) {
    const area = W.get(key), hang = [];
    for (const o of area.meta.editorObjects) {
      const S = SPEC(o.assetId || ''); if (!S) continue;
      const [x, y, z] = o.position, a = (o.rotation || [0, 0, 0])[1], [sx, , sz] = o.scale || [1, 1, 1];
      let lo = Infinity;
      for (let u = -1; u <= 1.001; u += 0.25) for (const v of [-1, 1]) {
        const lx = (u * S[0] / 2) * sx, lz = (v * S[1] / 2) * sz;
        lo = Math.min(lo, area.world._hf(x + lx * Math.cos(a) + lz * Math.sin(a), z - lx * Math.sin(a) + lz * Math.cos(a)));
      }
      if (lo > 0.3 && y - lo > 0.3) hang.push(`${o.name} at ${x}, ${y}, ${z} is ${(y - lo).toFixed(2)} m off the ground at one end`);
    }
    assert.deepEqual(hang, [], key);
  }
});

test('towers reach the ground all round (M6)', () => {
  // half as wide as this, and their foot this far under where they are placed (castleTower and squareTower in the game page); a roof on another tower is left out
  const HALF = { 'kit.castle.tower': 2.5, 'kit.castle.tower_roof': 2.5, 'kit.castle.tower_square': 2.2 }, FOOT = 0.17 * 3.5;
  for (const key of ['newisland', 'homestead', 'lootalulu']) {
    const area = W.get(key), hang = [];
    for (const o of area.meta.editorObjects) {
      const r = HALF[o.assetId]; if (!r || o.name === 'Lighthouse Roof') continue;
      const [x, y, z] = o.position, [sx, sy] = o.scale || [1, 1, 1], turn = (o.rotation || [0, 0, 0])[1];
      let lo = Infinity;
      for (let i = 0; i < 24; i++) {
        const a = i * Math.PI / 12, d = r * sx / (o.assetId === 'kit.castle.tower_square' ? Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) : 1);   // out to the corners of a square one
        lo = Math.min(lo, area.world._hf(x + Math.cos(a - turn) * d, z + Math.sin(a - turn) * d));
      }
      if (y - FOOT * sy - lo > 0.3) hang.push(`${o.name} at ${x}, ${y}, ${z} hangs ${(y - FOOT * sy - lo).toFixed(2)} m over the ground on one side`);
    }
    assert.deepEqual(hang, [], key);
  }
});
