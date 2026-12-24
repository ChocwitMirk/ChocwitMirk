// What another player sees of you (L45): one ServerNet sends its moves, a second one draws them. No screen: the drawn body only
// writes down what it is told to do.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { ServerNet } = modules['app/net/server-net.js'], C = modules['app/net/server-codec.js'];
const STILL = { x: 5, y: 1, z: 5, facing: 0, speed: 0, vx: 0, vz: 0, vy: 0, grounded: true, airTime: 0 };

/** play(seconds, state): you move like that for so long; the frames the other one's screen drew meanwhile */
function pair(t) {
  let now = 1000;
  t.mock.method(performance, 'now', () => now);
  const me = Object.assign(Object.create(ServerNet.prototype), { myId: 1, clip: { n: 0, until: 0 }, seq: 0, lastMove: '', moveAt: 0, mode: 'online' });
  Object.defineProperty(me, 'on', { value: true });
  const wire = []; me._out = (m) => wire.push(m);
  let frames = [], acts = [], act = 0, k = 0;
  const HELD = new Set(['Swim Forward', 'Swim Idle', 'Sneaky_Walk_inplace', 'CrouchLookAroundBow', 'Lie', 'Wave']);
  const newcomer = () => {
    const view = { loaded: true, root: { visible: true, position: { x: 0, y: 0, z: 0, set() {} }, add() {} }, clips: {}, preview: null, events: [],
      update(dt, s) { frames.push({ ...s, clips: Object.keys(this.clips), pose: this.preview && this.preview.name }); },
      onEvent(e) { this.events.push(e); },
      playPreview(name, loop, hold, quiet, o) { this.preview = { name, hold, from: o && o.from }; }, stopPreview() { this.preview = null; } };
    const rp = { id: 1, name: 'Ann', view, buf: [], tag: { userData: { n: 'Ann' }, position: { set() {} } }, spk: { position: { set() {} } }, fight: { cur: null, update() {}, cancel() { this.cur = null; } }, acts: null };
    const net = Object.assign(Object.create(ServerNet.prototype), { myId: 2, remotes: new Map([[1, rp]]), wild: new Map(), ghosts: new Map(), voice: { speaking: () => false, update() {} }, creatures: {}, sendT: 1e9, hairT: 1e9, petT: 1e9, dressT: 1e9,
      _wildBodies() {}, _faint() {}, ctx: { areaKey: () => 'island', myPos: () => STILL, hero: { clips: Object.fromEntries([...HELD].map((n) => [n, { duration: 4 }])) }, creatures: {}, showEyes() {}, showAct: (r, a) => acts.push(a) } });
    Object.defineProperty(net, 'on', { value: true });
    return { net, rp, view };
  };
  let other = newcomer();
  const play = (secs, state = {}, then = () => {}) => {
    frames = []; acts = [];
    for (let i = 0; i < Math.round(secs * 60); i++) {
      now += 1000 / 60; k++;
      const s = { ...STILL, ...(typeof state === 'function' ? state(i / 60) : state) };
      if (k % 4 === 0) me._move({ a: 'island', d: 0, s: [s.x, s.y, s.z, s.facing, s.speed, s.vx, s.vz, s.vy, s.grounded ? 1 : 0, s.airTime, 0, s.dodging ? 1 : 0, s.dodgeU || 0, 0, 0, 0, s.sneak ? 1 : 0, s.swim ? 1 : 0, 0, 0, 0, s.flip || 0, s.slide ? 1 : 0, act] });
      for (const m of wire.splice(0)) other.net._state([1, m.x, m.y, m.z, m.yaw, m.anim, m.at]);
      other.net.update(1 / 60); then(i / 60);
    }
    return frames;
  };
  return { me, play, get other() { return other; }, get acts() { return acts; }, comesLater() { other = newcomer(); }, doing(a) { act = a; } };
}

test('sneaking, sliding and swimming show, with the animations they need', (t) => {
  const P = pair(t); P.play(0.5);
  let f = P.play(1, { sneak: true }).at(-1);
  assert.ok(f.sneak && !f.slide && !f.swim); assert.ok(f.clips.includes('Sneaky_Walk_inplace') && f.clips.includes('CrouchLookAroundBow'));
  f = P.play(1, { slide: true, speed: 9 }).at(-1); assert.ok(f.slide && !f.sneak);
  f = P.play(1, { swim: true }).at(-1); assert.ok(f.swim && f.clips.includes('Swim Forward') && f.clips.includes('Swim Idle'));
  f = P.play(1).at(-1); assert.ok(!f.sneak && !f.slide && !f.swim);
});

test('a flip and a roll go once round and never back', (t) => {
  const P = pair(t); P.play(0.5);
  for (const [what, flag] of [['flip', null], ['dodgeU', 'dodging']]) {
    const f = P.play(1.5, (s) => (s < 0.5 ? { [what]: s / 0.5, ...(flag && { [flag]: true }) } : {}));
    const seen = f.filter((q) => (flag ? q[flag] : q[what] > 0)).map((q) => q[what]);
    assert.ok(seen.length > 15 && Math.max(...seen) > 0.95, what);
    for (let i = 1; i < seen.length; i++) assert.ok(seen[i] >= seen[i - 1] - 1e-9, `${what} turns back at ${i}`);
    assert.ok(!f.at(-1)[what], 'and it is over');
  }
});

test('they see you jump, fall off an edge and land', (t) => {
  const P = pair(t); P.play(0.5); const E = P.other.view.events;
  P.play(1, (s) => (s < 0.6 ? { grounded: false, vy: 5 - s * 18, airTime: s } : {}));
  assert.deepEqual(E.map((e) => e.type), ['jump', 'land']); assert.ok(E[1].speed > 4, `landed at ${E[1].speed}`);
  E.length = 0; P.play(1, (s) => (s < 0.5 ? { grounded: false, vy: -s * 18, airTime: s } : {}));
  assert.deepEqual(E.map((e) => e.type), ['leave', 'land']);
});

test('a pose that is held is seen by who comes later too, and ends when you get up', (t) => {
  const P = pair(t); P.play(0.5);
  P.me.anim('Lie', false, true, { fade: 5 });
  assert.equal(P.play(3).at(-1).pose, 'Lie');
  P.comesLater(); assert.equal(P.play(2).at(-1).pose, 'Lie'); assert.ok(P.other.view.preview.from > 3.9, 'lying already, not lying down');
  P.me.animStop(); assert.equal(P.play(1).at(-1).pose, null);
  // a move that is over isn't played again for who comes later
  P.me.anim('Wave', false, false); P.play(2); P.comesLater(); assert.equal(P.play(2).at(-1).pose, null);
  // walking out of a gesture ends it, a swing without a clip of its own goes on
  P.me.anim('Wave', false, false); P.play(0.3); assert.equal(P.other.view.preview.name, 'Wave');
  P.other.rp.fight.cur = { move: {} }; P.me.animStop(); P.play(0.5); assert.ok(P.other.rp.fight.cur);
});

test('your glider, cart, turtle and fishing line come along, and go away again', (t) => {
  const P = pair(t); P.play(0.5);
  P.doing(['g', 0, -0.5]); P.play(0.5); assert.deepEqual(P.acts.at(-1), ['g', 0, -0.5]);
  P.doing(['c', 1, 10]); P.play(0.5); P.doing(['c', 1, 11]); P.play(0.4);
  assert.ok(P.acts.some((a) => a[2] > 10 && a[2] < 11), 'the cart rolls evenly'); assert.deepEqual(P.acts.at(-1), ['c', 1, 11]);
  P.doing(['f', 3, 87.4, 0, -278.9]); P.play(0.5); assert.deepEqual(P.acts.at(-1), ['f', 3, 87.4, 0, -278.9]);
  P.doing(0); P.play(0.5); assert.equal(P.acts.at(-1), 0);
});

test('the text that carries it stays short, and an older or broken one is still read', () => {
  const clip = { n: 7, name: 'Lie_on_Chair_Sunbathe_and_Sleep', hold: true, from: 1.5, to: 4.7, speed: -2.13, fade: 5 };
  const b = C.unpackAnim(C.packAnim({ grounded: true, slide: true, flip: 0.4, act: ['f', 3, 123.45, -0.5, -278.94], clip }));
  assert.ok(b.slide && b.grounded); assert.equal(b.flip, 0.4); assert.deepEqual(b.act, ['f', 3, 123.45, -0.5, -278.94]);
  assert.deepEqual(b.clip, { name: clip.name, loop: false, hold: true, from: 1.5, to: 4.7, speed: -2.13, fade: 5 });
  const long = C.packAnim({ speed: 1234.56, vy: -1234.56, airTime: 1234.56, act: ['f', 3, 12345.67, 12345.67, 12345.67], clip: { ...clip, name: 'x'.repeat(40), from: 1234.56, to: 1234.56 } });
  assert.ok(long.length <= C.ANIM_MAX); assert.equal(C.unpackAnim(long).clip.name.length, 40);
  const old = C.unpackAnim('0,0,1,0,0,0,0,7,Wave,0,,,1'); assert.deepEqual([old.flip, old.act, old.slide, old.clip.name], [0, 0, false, 'Wave']);
  for (const junk of ['f', 'f;', 'f1;;2', 'f1e9', '12', 'f1;x']) assert.equal(C.unpackAnim(`0,0,1,0,0,0,0,7,,,,,,,,${junk}`).act, 0, junk);
});
