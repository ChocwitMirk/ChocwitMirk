// F85: spikes, light, bands that hold, the waves and the beam; and a stronger bolt is a bigger one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { loadGameModules, listModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { cleanFx } = modules['app/net/effects.js'], { SPELLS } = modules['app/data/spells.js'], { RUNES } = modules['app/data/runes.js'];
const made = (name, more = {}) => new Function('__M', 'THREE', listModules().find((m) => m.name === name).code)({ ...modules, ...more }, THREE);
const { Hits } = made('app/view/hits.js', { 'app/view/blasts.js': made('app/view/blasts.js') });
const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const place = () => { const other = []; return { other, hits: new Hits(new THREE.Scene(), { groundAt: (x, z) => 2 + x * 0.1, daylight: () => 1, sprite: (p) => other.push(p) }) }; };
const over = (hits, secs, look = () => {}) => { for (let i = 0; i < secs * 60; i++) { hits.update(1 / 60); look(i / 60); } };

test('every hit and every wave draws something and leaves nothing behind', () => {
  const { hits } = place();
  for (const look of Object.keys(hits.looks)) { hits.hit(look, { x: 1, y: 2.5, z: 1 }, 2, 1); assert.ok(hits.live.length > 5 && hits.live.length < 200, `${look}: ${hits.live.length}`); over(hits, 4); assert.equal(hits.live.length + hits.due.length, 0, look); }
  for (const look of Object.keys(hits.waves)) { hits.wave(look, { x: 0, y: 2.1, z: 0 }, 0.6, 5); assert.ok(hits.live.length > 50 && hits.live.length < 500, `${look}: ${hits.live.length}`); over(hits, 4); assert.equal(hits.live.length + hits.due.length, 0, look); }
});

test('a wave stays in front of whoever casts it, and out of their eyes', () => {
  const { hits, other } = place(), eyes = new THREE.Vector3(0, 3.6, 0), f = 0.6;
  for (const look of Object.keys(hits.waves)) {
    hits.wave(look, { x: 0, y: 2.1, z: 0 }, f, 5);
    over(hits, 2, () => { for (const { m } of hits.live) if (m.visible) { assert.ok(m.position.distanceTo(eyes) > 0.7, `${look}: ${m.position.toArray()}`); assert.ok(m.position.x * Math.sin(f) + m.position.z * Math.cos(f) > -0.3, look + ' goes forward'); } });
  }
  for (const p of other) assert.ok(new THREE.Vector3(p.x, p.y, p.z).distanceTo(eyes) > 0.7);
});

test('the bands of Paralyze go with who they hold, and let go when it is over', () => {
  const { hits } = place(), foe = { x: 1, y: 2, z: 1, r: 0.3, h: 1 }; let held = true;
  hits.who = () => () => (held ? foe : null);
  hits.hit('hold', { x: 1, y: 2.5, z: 1 }, 10, 1); over(hits, 1); foe.x = 6; over(hits, 0.2);
  assert.ok(hits.live.length && hits.live.every(({ m }) => Math.abs(m.position.x - 6) < 0.6));
  held = false; over(hits, 0.5); assert.ok(hits.live.every(({ m }) => m.scale.x < 0.001));
  over(hits, 10); assert.equal(hits.live.length, 0);
});

test('the others see the same', () => {
  const { hits } = place();
  for (const look of Object.keys(hits.looks)) assert.equal(cleanFx('burst', [[0, 0, 0], 'earth', 20, 1, look])[4], look);
  for (const look of Object.keys(hits.waves)) assert.equal(cleanFx('wave', [[0, 0, 0], 1, 5, look])[3], look);
  assert.equal(cleanFx('missile', [[0, 0, 0], [1, 0, 0], 'fire', 22, { n: 4 }])[4].n, 4);
  assert.equal(cleanFx('missile', [[0, 0, 0], [1, 0, 0], 'fire', 22, { n: 1e9 }])[4].n, 5);
});

test('each named look is there, and stronger runes have bigger bolts', () => {
  const { hits } = place(), text = /const RUNE_HITS = (\{[\s\S]*?\n\});/.exec(page)[1], looks = new Function('return ' + text)();
  for (const [id, L] of Object.entries(looks)) { assert.ok(RUNES.some((r) => r.id === id), id); if (L.hit) assert.ok(hits.has(L.hit), L.hit); }
  assert.ok(looks.fireball.n < looks.soulfire.n && looks.soulfire.n < looks.combustion.n);
  assert.ok(Object.hasOwn(hits.waves, SPELLS.energyBeam.look));
});
