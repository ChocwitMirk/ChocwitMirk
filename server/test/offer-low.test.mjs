// L132: when the pictures stay slow (L266: fewer than 10 a second), the page offers the Low setting, once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), page = fs.readFileSync(GAME_PAGE, 'utf8');
const { SlowPictures, PRESETS } = modules['app/view/graphics.js'], { Settings } = modules['app/settings.js'];

/** seconds until pictures of these lengths (over and over) count as slow, or null within ten minutes */
function until(...ms) {
  const s = new SlowPictures(); let t = 1000; s.drawn(t);
  for (let i = 0; t < 601000; i++) { t += ms[i % ms.length]; s.drawn(t); if (s.slow) return Math.round((t - 1000) / 1000); }
  return null;
}

test('only pictures that stay slow count', () => {
  assert.equal(until(16), null); assert.equal(until(33), null); assert.equal(until(70), null, 'slow, but not that slow');
  assert.equal(until(125), 20, 'L266: 8 pictures a second'); assert.equal(until(400), 20);
  assert.equal(until(600), 20); assert.equal(until(2500), 20);
  assert.equal(until(700, 700, 700, 80), 25, 'a quicker one now and then'); assert.equal(until(8000, ...Array(120).fill(16)), null, 'one long wait every ten seconds');
  const s = new SlowPictures(); let t = 0; for (let i = 0; i < 100; i++) { s.drawn(t += 100000); s.pause(); } assert.ok(!s.slow, 'nothing was drawn in between');
  for (let i = 0; i < 40; i++) s.drawn(t += 600); assert.ok(s.slow); for (let i = 0; i < 400; i++) s.drawn(t += 16); assert.ok(!s.slow, 'and it is quick again');
});

/** offerLow() of the page itself, with a pretend game around it */
function game(G = PRESETS.high) {
  const code = page.slice(page.indexOf('const slowPictures = new SlowPictures();'), page.indexOf('setInterval(offerLow, 1000);'));
  const W = { asked: [], quiet: true, saved: 0 }, card = { style: {}, focus() {} };
  W.env = { SlowPictures: class { get slow() { return W.slow ?? true; } }, settings: { data: {}, save: () => { W.saved++; } }, window: {}, document: { hidden: false }, quietMoment: () => W.quiet, haltForTalk() {}, TOUCH: false, warm: 1,
    gfx: { G: { ...G }, get aboveLow() { return Object.getOwnPropertyDescriptor(modules['app/view/graphics.js'].Graphics.prototype, 'aboveLow').get.call(this); }, setPreset(n) { Object.assign(this.G, PRESETS[n]); W.set = n; } },
    askFirst: (...a) => { W.asked.push(a); }, askEl: { querySelector: () => card }, hud: { toast() {} }, input: { requestLock() {} } };
  W.step = new Function('env', `with (env) { ${code}\nreturn offerLow; }`)(W.env);
  W.wait = (n) => { for (let i = 0; i < n; i++) W.step(); };
  return W;
}

test('it asks once, changes nothing by itself, and never asks again after a no', () => {
  const g = game(); g.slow = false; g.wait(10); assert.equal(g.asked.length, 0);
  g.slow = true; g.wait(60); assert.equal(g.asked.length, 1); assert.equal(g.set, undefined); assert.ok(g.env.settings.data.lowOffered); assert.equal(g.saved, 1);
  g.asked[0][4](); assert.equal(g.set, 'low'); assert.equal(g.env.warm, null, 'the place gets ready again bit by bit');
});

test('it waits for a quiet moment, and says nothing on Low', () => {
  const g = game(); g.quiet = false; g.wait(30); assert.equal(g.asked.length, 0);
  g.quiet = true; g.wait(2); g.quiet = false; g.wait(1); g.quiet = true; g.wait(2); assert.equal(g.asked.length, 0); g.wait(1); assert.equal(g.asked.length, 1);
  const low = game(PRESETS.low); low.wait(30); assert.equal(low.asked.length, 0); assert.ok(!low.env.settings.data.lowOffered);
  const medium = game(PRESETS.medium); medium.wait(3); assert.equal(medium.asked.length, 1);
});

test('"Reset all settings" keeps the answer, and the mouse let go for the question opens no menu', () => {
  const s = new Settings(); s.data.lowOffered = true; s.reset(); assert.ok(s.data.lowOffered);
  assert.match(/input\.onLockChange = [\s\S]*?menu\.show\(true\)/.exec(page)[0], /!askEl/);
});

test('L266: the frame limit lets as many pictures through as it says, on every screen', () => {
  const { dueAt } = modules['app/view/graphics.js'];
  const count = (hz, cap, wobble = 0) => { let last = 0, n = 0; for (let i = 1; i <= hz * 20; i++) { const now = 1000 + i * 1000 / hz + (i % 3 - 1) * wobble, d = dueAt(now, last, cap); if (d !== null) { n++; last = d; assert.ok(d <= now); } } return n / 20; };
  for (const [hz, cap] of [[60, 60], [60, 30], [75, 60], [75, 30], [90, 60], [120, 60], [144, 60], [144, 30], [165, 60], [60.05, 60], [59.94, 60]]) for (const w of [0, 0.2]) assert.ok(Math.abs(count(hz, cap, w) - Math.min(hz, cap)) < 0.6, `${cap} on ${hz}: ${count(hz, cap, w)}`);
  assert.ok(Math.abs(count(50, 60) - 50) < 0.1); assert.ok(Math.abs(count(8, 30) - 8) < 0.1, 'a slow computer loses none');
});

test('L266: the counter counts pictures that were drawn, not those a slow graphics card skipped', () => {
  const { Graphics } = modules['app/view/graphics.js'], g = { fpsEl: { textContent: '' }, frames: 0, fpsT: 0 };
  for (let t = 20; t <= 3000; t += 20) Graphics.prototype.tick.call(g, t, t % 200 === 0);
  assert.equal(g.fpsEl.textContent, '5 fps'); assert.match(page, /P\.sent\(\); drawn = true; \}[\s\S]{0,200}gfx\.tick\(performance\.now\(\), drawn\)/);
});
