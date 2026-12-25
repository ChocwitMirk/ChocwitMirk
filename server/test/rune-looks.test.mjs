// F106: Drunkenness, Destroy Field and Destroy Magic Wall show what they do.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { loadGameModules, listModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { cleanFx } = modules['app/net/effects.js'];
const run = (name, M) => new Function('__M', 'THREE', listModules().find((m) => m.name === name).code)(M, THREE);
const { Blasts } = run('app/view/blasts.js', modules), { Hits } = run('app/view/hits.js', { ...modules, 'app/view/blasts.js': { Blasts } });
const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const fx = { sprite() {}, flames() {}, spark() {}, steel() {} };
const shown = (b) => b.live.filter((o) => o.m.visible && o.m.material.opacity > 0);

test('the three looks are there, for other players too, and are over in two seconds', () => {
  for (const look of ['drunk', 'unfield', 'shatter', 'wither']) {
    const b = new Blasts(new THREE.Scene(), fx, { scorch() {}, lightFlash() {} }), [tiles, name, y] = cleanFx('blast', [[[3, 4, 0], [4, 4, 1]], look, -15]);
    assert.ok(b.has(name), look); assert.ok(page.includes(`'${look}'`), look);
    b.draw(name, tiles.map(([x, z, ring]) => ({ x, z, ring })), () => y, 3.5, 4); let most = 0;
    for (let i = 0; i < 125; i++) { b.update(1 / 60); most = Math.max(most, shown(b).length); for (const { m } of shown(b)) assert.ok(m.position.y > -15.2 && m.position.y < -12 && Math.hypot(m.position.x - 3.5, m.position.z - 4) < 3.5, look); }
    assert.ok(most > 15, `${look}: ${most}`); assert.equal(b.live.length + b.due.length, 0, look);
  }
});

test('stars go round the head of a drunk creature, go with it, and stop when it dies', () => {
  const h = new Hits(new THREE.Scene(), fx), c = { x: 0, y: 2, z: 0, r: 0.3, h: 1, top: 1.4 }; let asked, gone = false;
  h.who = (x, y, z, until) => { asked = until; return () => (gone ? null : c); };
  const [pos, , secs, , look] = cleanFx('burst', [[0, 2.5, 0], 'holy', 20, 1, 'dizzy']);
  h.hit(look, { x: pos[0], y: pos[1], z: pos[2] }, secs, 1); assert.equal(asked, 'drunkUntil');
  for (let i = 0; i < 60; i++) h.update(1 / 60);
  c.x = 5; h.update(1 / 60);
  assert.equal(shown(h).length, 7); for (const { m } of shown(h)) assert.ok(Math.abs(m.position.x - 5) < 0.6 && m.position.y > 3.3 && m.position.y < 3.9);
  gone = true; for (let i = 0; i < 30; i++) h.update(1 / 60);
  assert.ok(shown(h).every(({ m }) => m.scale.x < 0.001));
  for (let i = 0; i < 60 * 20; i++) h.update(1 / 60);
  assert.equal(h.live.length, 0);
});
