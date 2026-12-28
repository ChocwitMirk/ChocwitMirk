// F127, F130: animals lie along a slope (the page's drawing only; how it looks: handoff/F127.md and F130.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), at = page.indexOf('\n  _onSlope(r, lean = 0, draw = true) {');
const onSlope = vm.runInNewContext(`({${page.slice(at, page.indexOf('\n  }\n', at) + 4)}})`, { Math })._onSlope;
const run = (ground, more = {}, solidAt = () => null, lean = 0) => {
  const r = { x: 0, y: ground(0, 0), z: 0, yaw: 0, t: 1, radius: 0.2, root: { rotation: {}, position: { y: 0 } }, ...more };
  for (let i = 0; i < 90; i++) { r.t += 1 / 60; r.root.position.y = r.y; onSlope.call({ ground, solidAt }, r, lean); }
  return r;
};

test('F127: a rabbit leans back uphill, forward downhill, and stays level on flat ground', () => {
  const hill = (x, z) => z * 0.7, want = Math.atan(0.7);
  assert.ok(Math.abs(run(hill).root.rotation.x + want) < 0.01, 'nose up'); assert.ok(Math.abs(run(hill, { yaw: Math.PI }).root.rotation.x - want) < 0.01, 'nose down');
  assert.ok(Math.abs(run(hill, { yaw: Math.PI / 2 }).root.rotation.x) < 0.01, 'across'); assert.ok(Math.abs(run(() => 0).root.rotation.x) < 1e-6);
  assert.ok(Math.abs(run(hill, { y: -0.08 }).root.position.y) < 0.01, 'it comes up out of the hill it is late in climbing');
});

test('F127: it stays level at a wall, at a drop, and while a blast throws it', () => {
  const wall = (x, z) => (z > 0.2 ? 1.1 : 0), drop = (x, z) => (z > 0.2 ? -3 : 0), hill = (x, z) => z * 0.7;
  for (const [g, more] of [[wall], [drop], [hill, { air: {} }], [() => null]]) { const r = run((x, z, y) => g(x, z, y), { y: 0, ...more }); assert.ok(Math.abs(r.root.rotation.x) < 0.01); assert.ok(Math.abs(r.root.position.y) < 0.01); }
});

test('F130: a big animal on a steep slope feels its way up it, with a rider too, and leans a part of the way sideways', () => {
  const steep = (x, z, y) => (z * 0.8 > y + 0.4 ? null : z * 0.8), want = Math.atan(0.8);   // as World.surfaceAt: nothing more than 0.4 above y
  for (const radius of [0.55, 1, 1.95]) assert.ok(Math.abs(run(steep, { radius }).root.rotation.x + want) < 0.02 || want > 0.7 && Math.abs(run(steep, { radius }).root.rotation.x + 0.7) < 0.01, 'radius ' + radius);
  assert.ok(run(steep, { radius: 0.55, ridden: {} }).root.rotation.x < -0.6, 'ridden');
  const side = run(steep, { radius: 0.55, yaw: Math.PI / 2 }, undefined, 0.5).root.rotation; assert.ok(Math.abs(side.x) < 0.01); assert.ok(Math.abs(Math.abs(side.z) - want / 2) < 0.02, 'across ' + side.z);
});

test('M34: on a hill with a wall in front it keeps lying along the hill, and beside a wall too', () => {
  const hill = (x, z) => z * 0.6, wall = (x, z) => (z > 0.2 ? {} : null), beside = (x) => (x > 0.2 ? {} : null), want = Math.atan(0.6);
  assert.ok(Math.abs(run(hill, { radius: 0.55 }, wall).root.rotation.x + want) < 0.02, 'in front');
  assert.ok(Math.abs(run(hill, { radius: 0.55, yaw: Math.PI / 2 }, wall, 1).root.rotation.z) > want - 0.02, 'beside');
  assert.ok(Math.abs(run(hill, { radius: 0.55 }, beside, 1).root.rotation.z) < 0.01);
});

test('M34: a mount is put where it is drawn before its rider sits down on it', () => {
  const i = page.indexOf('if (riding) under();'); assert.ok(i > 0 && page.indexOf('v.update(dt, { x: st[0]', i) - i < 60, "a friend's mount goes first");
  const at = page.indexOf('\nfunction placeMount('), fn = vm.runInNewContext(`(${page.slice(at + 1, page.indexOf('\n}\n', at) + 2)})`, { Math, MOUNT: { seatBack: 0.22 }, mountDef: () => null });
  const c = { slope: { up: 0.1 }, root: { position: { set(x, y, z) { Object.assign(this, { x, y, z }); } }, rotation: {} } }; fn(c, 1, 2, 3, 0, 5);
  assert.ok(Math.abs(c.root.position.y - 2.1) < 1e-9, 'as high as on the slope'); assert.equal(c.y, 2, 'only the drawing');
});

test('M34: going up a stair the picture never dips, wherever it falls between two steps of the clock', () => {
  const at = page.indexOf('\nfunction handleEvent('), line = page.slice(at, page.indexOf('\n}\n', at)).split('\n').find((l) => l.includes("ev.type === 'step'"));
  for (const alpha of [0, 0.3, 0.7, 1]) {
    const s = { prev: { y: 1 }, stepOffset: 0, ev: { type: 'step', dy: 0.4 } }; vm.runInNewContext(line, s);
    assert.ok(Math.abs(s.prev.y + (1.4 - s.prev.y) * alpha + s.stepOffset - 1) < 1e-9, 'at ' + alpha);
  }
});

test('F145: only looking at the slope (for what stands on two legs) tilts nothing', () => {
  const r = { x: 0, y: 0, z: 0, yaw: 0, t: 1, radius: 0.3, root: { rotation: {}, position: { y: 0 } } }; let S = null;
  for (let i = 0; i < 90; i++) { r.t += 1 / 60; S = onSlope.call({ ground: (x, z) => z * 0.5 + x * 0.3, solidAt: () => null }, r, 1, false); }
  assert.ok(Math.abs(S.x + Math.atan(0.5)) < 0.01 && Math.abs(S.z - Math.atan(0.3)) < 0.01); assert.equal(r.root.rotation.x, undefined); assert.equal(r.root.position.y, 0);
});

test('F145: steep stairs are felt all the way up, not only now and then', () => {
  const stairs = (x, z, y) => { const h = Math.max(0, Math.min(3.5, z * 1.75)); return h > y + 0.4 ? null : h; };
  for (let z = 0.8; z < 1.4; z += 0.05) for (const radius of [0.3, 0.45]) { const r = run((x, zz, y) => stairs(x, zz + z, y ?? 1e9), { radius, y: z * 1.75 }); assert.ok(Math.abs(r.root.rotation.x + 0.7) < 0.02, `at ${z.toFixed(2)}, radius ${radius}: ${r.root.rotation.x}`); }
});

test('F151: a dragon across a steep hill is told how high the ground is under each foot, and nothing at an edge', () => {
  const i = page.indexOf('\n  _underFeet(r, S, on, lean) {'), under = vm.runInNewContext(`({${page.slice(i, page.indexOf('\n  }\n', i) + 4)}})`, { Math, THREE: {
    Euler: class { set(x, y, z) { Object.assign(this, { x, y, z }); } }, Vector3: class { set(x, y, z) { Object.assign(this, { x, y, z }); return this; } applyEuler(e) { const { x, y } = this; this.x = x * Math.cos(e.z) - y * Math.sin(e.z); this.y = x * Math.sin(e.z) + y * Math.cos(e.z); return this; } } } })._underFeet;
  const feet = [[0.2, 0], [-0.2, 0]], r = { x: 0, y: 0, z: 0, height: 2, root: { rotation: { y: 0 } }, mv: { feet } }, at = (ground, S) => { under.call({ ground }, r, S, true, 0.6); return S; };
  const S = at((x) => x * 0.8, { wx: 0, wz: 0.4, wup: 0 }), x = 0.4 * Math.cos(0.4), left = x * 0.8 - 0.4 * Math.sin(0.4);
  assert.ok(Math.abs(S.feet[0] - left) < 1e-9 && Math.abs(S.feet[1] + left) < 1e-9 && left > 0.1, S.feet.join()); assert.ok(S.roll > 0.2, 'its soles tip further');
  assert.deepEqual([...at((x) => (x > 0 ? 0 : -3), { wx: 0, wz: 0, wup: 0 }).feet], [0, 0], 'over an edge');
});
