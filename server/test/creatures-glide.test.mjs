// The page draws the server's creatures walking as evenly as they do, and their legs go as fast as their bodies (v0.7.514).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { ServerNet } = loadGameModules().modules['app/net/server-net.js'];
const P = ServerNet.prototype;

/** a creature goes its way on the server, `hz` places a second, each `wait(i)` s on the way; what the page draws, `fps` pictures a second */
function watch({ hz, way, secs = 12, wait = () => 0.04, fps = 60, stamped = true }) {
  const real = performance.now; let now = 100;
  performance.now = () => now * 1000;
  try {
    const net = Object.create(P), w = { nid: 1, x: 0, y: 0, z: 0, yaw: 0, speed: 0, at: 0, anim: '', pct: 100, r: { x: 0, y: 0, z: 0, yaw: 0, speed: 0, maxHp: 10, hp: 10, net: null } };
    net.wild = new Map([[1, w]]); net.ctx = { creatures: { _showBar() {} } };
    const mail = []; let was = null, again = false, there = 0;
    for (let i = 0; i < secs * hz; i++) {
      const [x, z, yaw = 0] = way(i / hz).map((v) => Math.round(v * 100) / 100), key = [x, z, yaw].join();
      if (key !== was || again) { there = Math.max(there, 100 + i / hz + wait(i)); mail.push([there, [[1, x, 0, z, yaw, 'walk', 100]], Math.round(i / hz * 1000) % 100000]); }
      again = key !== was; was = key;
    }
    const seen = [];
    for (let f = 0; f < secs * fps; f++) {
      now = 100 + f / fps;
      while (mail.length && mail[0][0] <= now) { const [, c, at] = mail.shift(); net._cs(c, stamped ? at : undefined); }
      const r = w.r, x = r.x, z = r.z;
      if (r.net) net.mirrorStep(net.ctx.creatures, r, 1 / fps);
      seen.push({ t: f / fps, x: r.x, z: r.z, v: Math.hypot(r.x - x, r.z - z) * fps, legs: r.speed });
    }
    return seen;
  } finally { performance.now = real; }
}
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const uneven = (l, v) => Math.sqrt(mean(l.map((s) => (s.v - v) ** 2))) / v, slide = (l, v) => mean(l.map((s) => Math.abs(s.v - s.legs))) / v;

test('a creature that walks evenly is drawn walking evenly, near and far, and its feet hold the ground', () => {
  for (const hz of [10, 5]) for (const v of [1, 3]) {
    const l = watch({ hz, way: (t) => [0, v * t] }).filter((s) => s.t > 3);
    assert.ok(uneven(l, v) < 0.12, `${hz} a second at ${v} m/s: uneven by ${uneven(l, v)}`);
    assert.ok(slide(l, v) < 0.06, `${hz} a second at ${v} m/s: feet slide by ${slide(l, v)}`);
  }
});
test('also in a curve, and over a line that delivers in fits and starts', () => {
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const l = watch({ hz: 10, wait: () => 0.04 + rnd() * 0.12, way: (t) => [4 * Math.sin(t / 2), 4 * Math.cos(t / 2), t / 2] }).filter((s) => s.t > 5);
  assert.ok(uneven(l, 2) < 0.15, `uneven by ${uneven(l, 2)}`); assert.ok(slide(l, 2) < 0.08, `feet slide by ${slide(l, 2)}`);
});
test('who stops stands still, exactly there, and who starts again doesn\'t glide through the wait', () => {
  const way = (t) => [0, t < 3 ? 2 * t : t < 8 ? 6 : 6 + 2 * (t - 8)], l = watch({ hz: 10, way });
  for (const s of l.filter((q) => q.t > 4 && q.t < 8)) assert.ok(Math.abs(s.z - 6) < 0.02 && s.v < 0.02 && s.legs < 0.05, JSON.stringify(s));
  assert.ok(uneven(l.filter((s) => s.t > 9), 2) < 0.12);
  assert.ok(l.every((s) => s.v < 2 * 1.4), 'and never hurries');
});
test('who is set down somewhere else is there at once', () => {
  const l = watch({ hz: 10, way: (t) => [t < 5 ? 0 : 40, t] });
  assert.ok(l.filter((s) => s.x > 1 && s.x < 39).length === 0);
  assert.ok(l.find((s) => s.x > 39).t < 5.5);
});
test('a server that says no time is followed as well', () => {
  const l = watch({ hz: 10, way: (t) => [0, 2 * t], stamped: false }).filter((s) => s.t > 3);
  assert.ok(uneven(l, 2) < 0.15, `uneven by ${uneven(l, 2)}`);
});
/** a player stands in its way and the page shoves it aside, `shove(r, t)`; how far it moves in one picture at most, and where it is in the end */
function shoved(shove) {
  const real = performance.now; let now = 100; performance.now = () => now * 1000;
  try {
    const net = Object.create(P), w = { nid: 1, way: [], gap: 0.1, r: { x: 0, y: 0, z: 0, yaw: 0, speed: 0 } }, r = w.r; r.net = { wild: w };
    let most = 0, far = 0;
    for (let f = 0; f < 240; f++) {
      now = 100 + f / 60; if (f % 6 === 0) w.way.push({ x: 0, y: 0, z: f / 60, yaw: 0, t: now });
      const x = r.x, z = r.z; shove(r, f / 60); net.mirrorStep({}, r, 1 / 60); most = Math.max(most, Math.hypot(r.x - x, r.z - z)); far = Math.max(far, Math.abs(r.x));
    }
    return { most, far, x: r.x };
  } finally { performance.now = real; }
}
test('who is shoved aside on your page goes there and comes back without a jump', () => {
  for (const by of [0.4, 0.55, 0.8, 1.6]) {
    const s = shoved((r, t) => { if (t > 1 && t < 2 && r.x < by) r.x = by; });
    assert.ok(s.most < 0.2, `shoved ${by} m: moved ${s.most} m in one picture`); assert.ok(s.far > Math.min(0.5, by * 0.6), `and does make room: ${s.far}`); assert.ok(Math.abs(s.x) < 0.01, `and is back: ${s.x}`);
  }
});
test('who was ridden and let go glides back from where it stands', () => {
  const real = performance.now; let now = 100; performance.now = () => now * 1000;
  try {
    const net = Object.create(P), w = { nid: 1, way: [], gap: 0.1, r: { x: 0, y: 0, z: 0, yaw: 0, speed: 0 } }, r = w.r; r.net = { wild: w }; let most = 0;
    for (let f = 0; f < 240; f++) {
      now = 100 + f / 60; if (f % 6 === 0) w.way.push({ x: 0, y: 0, z: f / 60, yaw: 0, t: now });
      if (f > 60 && f < 120) { r.x = 1; r.z = f / 60; continue; }   // its rider carries it, a little ahead
      const x = r.x, z = r.z; net.mirrorStep({}, r, 1 / 60); if (f >= 120) most = Math.max(most, Math.hypot(r.x - x, r.z - z));
    }
    assert.ok(most < 0.3, `moved ${most} m in one picture`); assert.ok(Math.abs(r.x) < 0.01, `and is back: ${r.x}`);
  } finally { performance.now = real; }
});
