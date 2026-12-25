// L120: songs are unpacked in parts of 8 seconds. Each part has to be cut in the right place, and the parts have to follow each other without a
// hole, also over the loop's end, after silence, and when the page was held up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadGameModules, listModules } from '../shared/game-modules.mjs';
import { FOLDER, original } from '../tools/small-sounds.mjs';

const { soundParts } = loadGameModules().modules['app/sim/sound-parts.js'];
const read = (name) => { const b = fs.readFileSync(FOLDER + name); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
/** the packets of an .ogg, read another way than the page does, and what each page says of the time */
function packets(file) {
  const u = Buffer.from(file), out = [], times = []; let open = [], at = 0;
  while (at < u.length) {
    assert.equal(u.toString('latin1', at, at + 4), 'OggS'); times.push([Number(u.readBigInt64LE(at + 6)), u[at + 5], u.readUInt32LE(at + 18)]);
    const n = u[at + 26]; let p = at + 27 + n; for (let i = 0; i < n; i++) { const k = u[at + 27 + i]; open.push(u.subarray(p, p + k)); p += k; if (k < 255) { out.push(Buffer.concat(open).toString('base64')); open = []; } } at = p;
  }
  return { out, times };
}

test('a stretch of an .ogg holds its own packets, says where it ends, and starts early enough', () => {
  const file = read('music_title.ogg'), S = soundParts(file), all = packets(file); assert.ok(Math.abs(S.length - 159.6) < 0.01, `${S.length}`);
  for (const [from, to] of [[0, 8], [8, 16.01], [77.123, 85.2], [155, S.length]]) {
    const { file: f, end } = S.cut(from, to), { out, times } = packets(f), at = all.out.indexOf(out[2]), last = times.at(-1);
    assert.deepEqual(out, [...all.out.slice(0, 2), ...all.out.slice(at, at + out.length - 2)]);
    assert.ok(end >= to - 1e-6 && end < to + 0.05, `${end} for ${to}`); assert.ok(at === 2 || (at - 2) * 0.02 <= from - 0.08, 'a moment before it');
    assert.ok(Math.abs(end - ((at - 2) * 960 + last[0] - 312) / 48000) < 1e-9); assert.equal(times[0][1], 2); assert.equal(last[1], 4); assert.deepEqual(times.map((t) => t[2]), times.map((_, i) => i));
  }
});

test('an .mp3 can be cut too, anything else is left alone, and every song and long sound can be read', () => {
  const S = soundParts(read('music_battle.mp3')), whole = Buffer.from(read('music_battle.mp3')); assert.ok(Math.abs(S.length - 200.556) < 0.01, `${S.length}`);
  const { file, end } = S.cut(50, 58); assert.ok(whole.includes(Buffer.from(file))); assert.ok(end >= 58 && end < 58.1);
  assert.equal(soundParts(new ArrayBuffer(10)), null); assert.equal(soundParts(new ArrayBuffer(5000)), null); assert.equal(soundParts(read('coins_6.wav')), null);
  for (const [, name, period] of listModules().find((m) => m.name === 'app/view/ambience.js').code.matchAll(/\['((?:music|amb)_\w+)', ([\d.]+),/g)) for (const f of [name + '.ogg', original(name).split(/[\\/]/).pop()]) if (fs.existsSync(FOLDER + f)) { const s = soundParts(read(f)); assert.ok(s, f); assert.ok(s.length >= +period + 0.1, `${f} is ${s.length} s, its loop ${period}`); }
});

/** the player with a clock of our own: what it would have played, when, and from where in the song */
function player() {
  const code = listModules().find((m) => m.name === 'app/view/ambience.js').code, played = [], param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} });
  const C = { currentTime: 0, destination: {}, createGain: () => ({ gain: param(), connect() {}, disconnect() {} }), decodeAudioData: async (f) => ({ ...f, numberOfChannels: 0, sampleRate: 48000 }),
    createBufferSource: () => ({ connect() {}, disconnect() {}, stop() { this.p.stopped = C.currentTime; }, start(at, from, long) { this.p = { at, from: this.buffer.start + from, to: at + long }; played.push(this.p); } }) };
  const sound = { length: 210, cut: (from, to) => ({ file: { duration: to - from + 0.1, start: from - 0.05 }, end: to + 0.05 }) };
  const M = { 'app/view/sfx.js': { loadSound: async () => sound }, 'app/sim/sound-parts.js': {} };
  const A = new (new Function('__M', code)(M).Ambience)({ ctx: C });
  const go = async (secs, want, step = 0.1) => { for (let t = 0; t < secs; t += step) { A.update(step, want); await new Promise(setImmediate); C.currentTime += step; } };
  return { A, C, played, go };
}

test('the parts follow each other over the end of the loop, and few are waiting', async () => {
  const { A, played, go } = player(), lo = 0.1, hi = 0.1 + 159.4; await go(330, { title: 1 }, 0.5);
  assert.equal(A.layers.title.src.on.size <= played.length, true); assert.ok(played.length > 41 && played.length < 48, `${played.length}`);
  played.forEach((p, i) => { const q = played[i + 1]; assert.ok(p.from >= lo - 1e-3 && p.from < hi); if (!q) return; const long = q.at - p.at; assert.ok(p.to >= q.at + 0.009, 'no hole'); assert.ok(p.to - q.at < 0.02);
    assert.ok(Math.abs(p.from + long - (Math.abs(q.from - lo) < 1e-3 ? hi : q.from)) < 1e-3, `${p.from} + ${long}, then ${q.from}`); });
});

test('nothing is unpacked in silence, and a song comes back where it would be by then; a fight starts from the top', async () => {
  const { A, C, played, go } = player(); await go(20, { forest: 1 }); await go(30, {}); const n = played.length, quiet = C.currentTime; assert.equal(A.layers.forest.level, 0); await go(40, {}); assert.equal(played.length, n);
  await go(3, { forest: 1 }); const back = played[n], first = played[0]; assert.ok(back.at > quiet + 39); assert.ok(Math.abs((back.at - first.at) - (back.from - first.from)) < 1e-2, `${back.from} at ${back.at}`);
  await go(10, { battle: 1 }); const k = played.length; await go(60, {}); assert.equal(A.layers.battle.src, null); await go(2, { battle: 1 }); assert.ok(played.length > k); assert.ok(Math.abs(played.at(-1).from - 0.1) < 9 && played.slice(k).some((p) => Math.abs(p.from - 0.1) < 1e-3));
});

test('after the page was held up for long it goes on in the right place', async () => {
  const { C, played, go } = player(); await go(10, { title: 1 }); const n = played.length; C.currentTime += 60; await go(3, { title: 1 });
  const p = played[n], a = played[0]; assert.ok(p.at > 60); assert.ok(Math.abs((p.at - a.at) - (p.from - a.from)) < 1e-2, `${p.from} at ${p.at}`);
});
