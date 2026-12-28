// F144: an island is built a little at a time while you sail there, and what comes in as you arrive takes turns with the picture.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { loadGameModules, listModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules();

test('work in small pieces gives the same as all at once', () => {
  const { atOnce } = modules['app/view/turns.js'];
  let stops = 0;
  const work = function* () { let sum = 0; for (let i = 1; i <= 10; i++) { sum += i; stops++; yield; } return sum; };
  assert.equal(atOnce(work()), 55);
  assert.equal(stops, 10);
  assert.equal(atOnce((function* () { return 7; })()), 7);
});

/** turns.js in a page of its own: a clock, timers and pictures that go on when the test says so */
function page() {
  const P = { t: 1000, timers: [], pictures: [], hide: null };
  const document = { hidden: false, addEventListener: (what, f) => { P.hide = () => { document.hidden = true; f(); }; } };
  const code = listModules().find((m) => m.name === 'app/view/turns.js').code;
  P.myTurn = new Function('document', 'requestAnimationFrame', 'setTimeout', 'performance', code)(document, (f) => P.pictures.push(f), (f) => P.timers.push(f), { now: () => P.t }).myTurn;
  P.run = async () => { while (P.timers.length) { P.timers.shift()(); await null; await null; } };
  P.picture = async () => { P.t += 16; for (const f of P.pictures.splice(0)) f(); await P.run(); };
  return P;
}

test('ten creatures of 10 ms each: a picture after every second one, and in the order they came', async () => {
  const P = page(), came = [];
  for (let i = 0; i < 10; i++) (async () => { await P.myTurn(); P.t += 10; came.push(i); })();
  await P.run(); assert.deepEqual(came, [0, 1]);
  await P.picture(); assert.deepEqual(came, [0, 1, 2, 3]);
  for (let i = 0; i < 3; i++) await P.picture();
  assert.deepEqual(came, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  await P.picture();
  (async () => { await P.myTurn(); came.push('later'); })();
  await P.run(); assert.equal(came.at(-1), 'later', 'and it starts again');
});

test('in a hidden tab nobody waits', async () => {
  const P = page(), came = [];
  for (let i = 0; i < 5; i++) (async () => { await P.myTurn(); P.t += 20; came.push(i); })();
  await P.run(); assert.equal(came.length, 1);
  P.hide(); await null; await null;
  assert.equal(came.length, 5);
  assert.equal(P.myTurn(), undefined);
});

test('a map read in pieces is the same map, with pictures in between', async () => {
  const { inPieces, atOnce } = modules['app/view/turns.js'], { convertCmworld, cmworldSteps } = modules['app/sim/cmworld.js'];
  const area = new URL('../../games/looting-legends-playtest/assets/areas/Settlers_Isle.cmworld', import.meta.url);
  const map = JSON.parse(gunzipSync(readFileSync(area)));
  let pieces = 0;
  const how = { hasAsset: () => true }, same = (d) => JSON.stringify([d.meta, [...d.heights.slice(0, 5000)], [...d.colors]]);
  const slow = await inPieces(cmworldSteps(structuredClone(map), how), () => { pieces++; return 0; }, 0);
  assert.ok(pieces > 5, pieces + ' pieces');
  const whole = same(convertCmworld(structuredClone(map), how));
  assert.ok(same(slow) === whole); assert.ok(same(atOnce(cmworldSteps(map, how))) === whole);
  await assert.rejects(inPieces(cmworldSteps({}), () => 9), /not a .cmworld map/);
});
