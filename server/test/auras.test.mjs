// F84: what a spell on yourself looks like, and the shields that stay while they last, on others too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadGameModules, listModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { cleanFx } = modules['app/net/effects.js'], { SPELLS, CLASS_WHEEL } = modules['app/data/spells.js'], { RUNES } = modules['app/data/runes.js'], codec = modules['app/net/server-codec.js'];
const code = (name) => listModules().find((m) => m.name === name).code, made = (name, more = {}) => new Function('__M', 'THREE', code(name))({ ...modules, ...more }, THREE);
const { Auras } = made('app/view/auras.js', { 'app/view/blasts.js': made('app/view/blasts.js') });
/** a place with a camera `far` metres behind someone at 3, 1, 2 */
function place(far) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), other = [];
  camera.position.set(3, 2.6, 2 - far); camera.updateMatrixWorld();
  const fx = { camera, daylight: () => 1, sprite: (p) => other.push(p) };
  return { auras: new Auras(scene, fx), other };
}
const AT = { x: 3, y: 1, z: 2 }, EYES = 2.6;

test('every healing, haste, shield and conjuring spell has its own look, and more of it when it is stronger', () => {
  const { auras } = place(4), most = {};
  const looks = [...Object.entries(SPELLS), ...RUNES.filter((r) => r.kind === 'heal').map((r) => [r.id, r])].filter(([, s]) => s.fx || s.group === 'healing' || s.kind === 'heal');
  for (const [id, s] of looks) {
    assert.ok(s.fx && auras.has(s.fx.look), id);
    auras.show(s.fx.look, AT, { ...s.fx, area: s.area || 0 }); most[id] = auras.live.length;
    assert.ok(most[id] > 0 && most[id] < 200, `${id}: ${most[id]}`);
    for (let i = 0; i < 240; i++) auras.update(1 / 60);
    assert.equal(auras.live.length + auras.due.length, 0, id + ' is over after 4 seconds');
  }
  for (const list of [['practiseHealing', 'lightHealing', 'intenseHealing', 'ultimateHealing', 'uh'], ['divineHealing', 'salvation', 'intenseWoundCleansing'], ['haste', 'strongHaste', 'charge'], ['summonArrows', 'summonVenomArrows', 'summonBlastArrows']])
    for (let i = 1; i < list.length; i++) assert.ok(most[list[i]] > most[list[i - 1]], list[i] + ' is more than ' + list[i - 1]);
});

test('through your own eyes nothing comes near them', () => {
  const { auras, other } = place(0.1), eyes = new THREE.Vector3(3, EYES, 2);
  for (const look of Object.keys(auras.looks)) for (const n of [0, 5]) {
    auras.show(look, AT, { n });
    for (let i = 0; i < 240; i++) {
      auras.update(1 / 60);
      for (const { m } of auras.live) if (m.visible && m.scale.x > 0.002) assert.ok(m.position.distanceTo(eyes) > 0.6, `${look} ${n}: ${m.position.toArray()}`);
    }
  }
  for (const p of other) assert.ok(new THREE.Vector3(p.x, p.y, p.z).distanceTo(eyes) > 0.6);
  for (let i = 0; i < 90; i++) auras.shields('me', 3, AT, 1 / 60, { eyes: true });
  for (const parts of auras.held.get('me').parts) for (const { m } of parts) assert.ok(m.position.distanceTo(eyes) > 1);
});

test('the shields stay as long as they are up, go when they end, and are gone when their player is', () => {
  const { auras } = place(4), run = (who, up, at = AT) => { for (let i = 0; i < 120; i++) auras.shields(who, up, at, 1 / 60); };
  const parts = (who) => (auras.held.get(who) || { parts: [[], []] }).parts.map((p) => p.length > 0);
  run('a', 1); assert.deepEqual(parts('a'), [true, false]);
  run('a', 3); run('b', 2); assert.deepEqual([parts('a'), parts('b')], [[true, true], [false, true]]);
  run('a', 2); assert.deepEqual(parts('a'), [false, true]);
  run('a', 0); assert.equal(auras.held.has('a'), false);
  auras.drop('b'); assert.equal(auras.held.size, 0);
  run('c', 0); assert.equal(auras.held.size, 0);
});

test('the others hear of it', () => {
  const [, o] = cleanFx('heal', [[0, 0, 0], { ...SPELLS.salvation.fx }]); assert.deepEqual(o, { color: SPELLS.salvation.fx.color, look: 'heal', n: 4 });
  assert.deepEqual(cleanFx('heal', [[0, 0, 0], { look: {}, n: 1e9 }])[1].look, undefined);
  for (const [ward, guard] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const a = codec.unpackAnim(codec.packAnim({ grounded: true, ward, guard })); assert.deepEqual([a.ward, a.guard, a.grounded], [!!ward, !!guard, true]); }
  assert.equal(codec.unpackAnim('0,0,1').ward, false, 'an older page says nothing about it');
});

test('Intense Wound Cleansing is on the wheel of the Knight, and of nobody else', () => {
  assert.deepEqual(Object.keys(CLASS_WHEEL).filter((c) => CLASS_WHEEL[c].includes('intenseWoundCleansing')), ['knight']);
});
