// L264: a browser that can't save says so, and what didn't fit is saved as soon as there is room (handoff/L264.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8'), from = page.indexOf('// Single player open in two tabs'), code = page.slice(from, page.indexOf('</script>', from));

/** a tab of the game on a disk: { map, room } with room for so many characters. off: this browser has no storage */
function tab(disk, { off } = {}) {
  const size = () => [...disk.map].reduce((n, [k, v]) => n + k.length + v.length, 0);
  class Storage {
    getItem(k) { return disk.map.get(k) ?? null; }
    setItem(k, v) { v = String(v); if (size() - (disk.map.has(k) ? k.length + disk.map.get(k).length : 0) + k.length + v.length > disk.room) throw new Error('QuotaExceededError'); disk.map.set(k, v); }
    removeItem(k) { disk.map.delete(k); }
  }
  const shown = new Map(), on = {}, timers = [];
  const el = () => { const e = { style: {}, text: '', setAttribute() {}, addEventListener: (n, f) => { e[n] = f; }, append: (...a) => { for (const x of a) typeof x === 'string' ? e.text = x : e.button = x; }, remove: () => shown.delete(e.id) }; return e; };
  const window = { addEventListener: (n, f) => { on[n] = f; } };
  if (off) Object.defineProperty(window, 'localStorage', { get() { throw new Error('SecurityError'); } }); else window.localStorage = new Storage();
  const time = { now: 1e6 };
  vm.runInNewContext(code, { window, Storage, location: {}, Date: { now: () => time.now }, setInterval: (f) => timers.push(f), clearInterval: () => { timers.length = 0; },
    document: { body: { append: (b) => shown.set(b.id, b) }, createElement: el, getElementById: (id) => shown.get(id) || null } });
  const save = (k, v) => { try { window.localStorage.setItem(k, v); return true; } catch { return false; } };
  const asks = () => { let asked = false; on.beforeunload({ preventDefault: () => { asked = true; } }); return asked; };
  return { save, asks, window, shown, tick: () => { time.now += 5000; for (const f of [...timers]) f(); }, later: (ms) => { time.now += ms; } };
}

test('a full disk: it says so once, asks before the tab closes, and saves by itself once there is room', () => {
  const disk = { map: new Map(), room: 200 }, A = tab(disk);
  assert.ok(A.save('ll-inv', 'a'.repeat(50))); assert.equal(A.shown.size, 0); assert.equal(A.asks(), false);
  assert.equal(A.save('ll-inv', 'b'.repeat(300)), false); assert.equal(A.window.__LL_UNSAVED, 'full');
  assert.match(A.shown.get('ll-unsaved-full').text, /can't save/); assert.equal(A.asks(), true);
  A.shown.get('ll-unsaved-full').button.click({ stopPropagation() {} }); assert.equal(A.shown.size, 0);
  A.save('ll-inv', 'c'.repeat(301)); assert.equal(A.shown.size, 0, 'not again at once'); A.tick(); assert.equal(disk.map.get('ll-inv'), 'a'.repeat(50));
  A.later(600000); A.save('ll-inv', 'd'.repeat(302)); assert.equal(A.shown.size, 1, 'after ten minutes once more');
  disk.room = 1000; A.tick();
  assert.equal(disk.map.get('ll-inv'), 'd'.repeat(302), 'the newest, not the first that failed'); assert.equal(A.shown.size, 0); assert.equal(A.window.__LL_UNSAVED, ''); assert.equal(A.asks(), false);
});

test('there is room and the game saves before the next try: the message goes too', () => {
  const disk = { map: new Map(), room: 100 }, A = tab(disk);
  A.save('ll-inv', 'b'.repeat(300)); disk.room = 1000; assert.ok(A.save('ll-inv', 'c'.repeat(300))); A.tick();
  assert.equal(A.shown.size, 0); assert.equal(A.window.__LL_UNSAVED, ''); assert.equal(disk.map.get('ll-inv'), 'c'.repeat(300));
});

test('full in the old tab, then opened in another: the old one never writes over the new one', () => {
  const disk = { map: new Map(), room: 200 }, A = tab(disk); A.save('ll-inv', 'a'.repeat(300));
  disk.room = 2000; const B = tab(disk); B.save('ll-inv', 'new'); A.tick();
  assert.equal(disk.map.get('ll-inv'), 'new'); assert.deepEqual([...A.shown.keys()], ['ll-unsaved-tab']); assert.equal(A.window.__LL_UNSAVED, 'tab'); assert.equal(A.asks(), false);
});

test('a disk too full for the page to write its name: it still saves what fits, and an older tab stays out', () => {
  const disk = { map: new Map(), room: 200 }, A = tab(disk); disk.map.set('other', 'x'.repeat(200 - disk.map.get('ll-tab').length - 'll-tab'.length - 'other'.length - 10));
  assert.ok(A.save('ll-a', '1')); disk.room = 0; const B = tab(disk); disk.room = 400; assert.ok(B.save('ll-a', '2')); assert.equal(B.shown.size, 0);
  A.save('ll-a', '1'); assert.equal(disk.map.get('ll-a'), '2'); assert.ok(A.shown.has('ll-unsaved-tab'));
});

test('storage switched off: the game says so when it opens', () => {
  const A = tab({ map: new Map(), room: 0 }, { off: true });
  assert.match(A.shown.get('ll-unsaved-off').text, /doesn't let the game save/); assert.equal(A.window.__LL_UNSAVED, 'off');
});
