// F83: the big blasts are drawn from motes: ice, stones, lightning, light, steel and cracks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { loadGameModules, listModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { cleanFx } = modules['app/net/effects.js'];
const { Blasts } = new Function('__M', 'THREE', listModules().find((m) => m.name === 'app/view/blasts.js').code)(modules, THREE);
const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
/** blasts in an empty place; `calls` counts what they ask the older effects for */
function place() {
  const scene = new THREE.Scene(), calls = { smoke: 0 };
  const count = (n) => () => { calls[n] = (calls[n] || 0) + 1; };
  const fx = { sprite: (p, kind) => { calls[kind] = (calls[kind] || 0) + 1; }, flames: count('flames'), spark: count('spark'), steel: count('steel') }, rune = { scorch: count('scorch'), lightFlash: count('flash') };
  return { scene, calls, blasts: new Blasts(scene, fx, rune) };
}
const circle = (R) => { const out = []; for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const ring = Math.max(Math.abs(x), Math.abs(z)); if (Math.hypot(x, z) <= R + 0.5) out.push({ x, z, ring }); } return out; };

test('every blast draws something on uneven ground, and leaves nothing behind', () => {
  const { blasts, calls } = place(), names = Object.keys(blasts.looks);
  assert.equal(names.length, 10);
  for (const R of [0, 1, 6]) for (const look of names) {
    const before = JSON.stringify(calls); let most = 0;
    blasts.draw(look, circle(R), (x, z) => 5 + x * 0.1 - z * 0.2, 0, 0);
    for (let i = 0; i < 60 * 5; i++) {
      blasts.update(1 / 60); most = Math.max(most, blasts.live.length);
      for (const { m } of blasts.live) if (m.visible) assert.ok([...m.position.toArray(), ...m.scale.toArray()].every(Number.isFinite), look);
    }
    assert.ok(most > 0 || JSON.stringify(calls) !== before, `${look} draws something at size ${R}`);
    assert.ok(most < 1500, `${look} at size ${R}: ${most} motes`);
    assert.equal(blasts.live.length + blasts.due.length, 0, `${look} is over after 5 seconds`);
  }
});

test('a blast can be stopped half way', () => {
  const { blasts } = place();
  blasts.draw('skies', circle(5), () => 0, 0, 0); blasts.update(0.2);
  assert.ok(blasts.live.length > 0);
  blasts.clear(); blasts.update(1);
  assert.equal(blasts.live.length + blasts.due.length, 0);
});

test('other players get the same look, and a name we do not have is not one', () => {
  const { blasts } = place();
  for (const look of Object.keys(blasts.looks)) { const [, got] = cleanFx('blast', [[[0, 0, 0]], look]); assert.ok(blasts.has(got), look); }
  assert.equal(cleanFx('wave', [[0, 0, 0], 1, 4, 'sweep'])[3], 'sweep');
  for (const n of ['fire', 'death', 'constructor', 'toString', undefined]) assert.equal(blasts.has(n), false);
});

test("the looks named by the spells are there", () => {
  const { blasts } = place(), names = [...page.matchAll(/^.*\blook: '(winter|berserk|quake|sweep)'.*$/gm)].map((m) => m[1]);
  assert.deepEqual([...new Set(names)].sort(), ['berserk', 'quake', 'sweep', 'winter']);
  for (const n of names) if (n !== 'sweep') assert.ok(blasts.has(n));
});
