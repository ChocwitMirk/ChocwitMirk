// S67: fixes to the game's raids.js from the raid playtest of 0.0.95 (v0.7.404): raiders never start in the sea, a raider
// stuck short of its exit gets away, and leaving mid-raid reports what was lost before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';
import { loadConfig } from '../src/config.mjs';

const game = loadGameModules().modules, { Raids, RAID_TYPES } = game['app/game/raids.js'];
void loadConfig;
const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');

function raid(over = {}) {
  const R = Object.create(Raids.prototype);
  R.s = { reports: [], done: [], pending: null };
  R.save = () => {};
  const toasts = [], reports = [];
  R.ctx = {
    area: () => 'homestead', toast: (m) => toasts.push(m), report: (r) => reports.push(r), level: () => 20,
    build: { pieces: [], savedPieces: () => [], nearestPiece: () => null, damageSaved: () => null },
    farm: { animals: [], summary: () => ({ animals: [] }), preyFor: () => null, area: null, removeSaved: () => [] },
    inv: { data: { chest: [] }, chestCount: () => 1, changed() {} }, creatures: { list: [] }, ...over,
  };
  return { R, toasts, reports };
}
const live = (R, type = 'goblin') => { R.live = { id: 'r1', type, T: RAID_TYPES[type], wave: 1, waves: 2, per: 2, list: [], t: 0, nextWave: 0, stolen: [], killed: 0, fled: 0, lost: { animals: 0, pieces: 0, damaged: 0 }, centre: { x: 0, z: 0 } }; return R.live; };

test('raids: the page has the fixes', () => {
  assert.ok(Number(/const VERSION = '0\.7\.(\d+)';/.exec(page)?.[1]) >= 404);
  assert.ok(page.includes('const how = raidWet(w, s.x, s.z) ? 0 : 1 + this.canCome(s);'), 'spawn spots are tried until dry');
});

test('raids: a raider stuck short of its exit gets away instead of holding up the next wave', () => {
  const { R } = raid(), L = live(R);
  const r = { x: 3, z: 0, exit: { x: 0, z: 0 }, carrying: { id: 2148, n: 5 }, raid: L };
  L.list.push(r);
  for (let t = 0; t < 3.9; t += 0.05) assert.notEqual(R.objective(r, null, 0.05), null, 'still trying at ' + t.toFixed(2));
  for (let t = 0; t < 0.3; t += 0.05) R.objective(r, null, 0.05);
  assert.equal(r.escaped, true);
  // far from the exit it keeps trying longer
  const q = { x: 20, z: 0, exit: { x: 0, z: 0 }, carrying: { id: 2148, n: 5 }, raid: L };
  for (let t = 0; t < 10; t += 0.05) R.objective(q, null, 0.05);
  assert.ok(!q.escaped);
  for (let t = 0; t < 2.2; t += 0.05) R.objective(q, null, 0.05);
  assert.equal(q.escaped, true);
  // one that is getting closer is not stuck
  const m = { x: 20, z: 0, exit: { x: 0, z: 0 }, carrying: { id: 2148, n: 5 }, raid: L };
  for (let t = 0; t < 30 && !m.escaped; t += 0.05) { R.objective(m, null, 0.05); m.x -= 0.05; }
  assert.ok(m.escaped && m.x < 2.1, 'it got there: ' + m.x);
});

test('raids: leaving mid-raid, what was taken before is in the one report', () => {
  const { R } = raid(), L = live(R);
  L.lostGoods = [{ id: 2148, n: 7 }];
  L.list.push({ dead: false, carrying: { id: 2152, n: 2 } }, { dead: false });
  L.lost.pieces = 1;
  R.ctx.area = () => 'rookgaard';
  R.updateLive(1);
  assert.equal(R.live, null);
  const rep = R.s.reports.at(-1);
  assert.ok(rep.unseen, 'shown when you get home');
  assert.deepEqual(rep.stolen.slice(0, 2), [{ id: 2148, n: 7 }, { id: 2152, n: 2 }], 'the escaped and the one leaving with its loot');
  assert.ok(rep.destroyed >= 1);
  assert.equal(R.s.reports.filter((x) => x.id === 'r1').length, 0, 'no second report for the part you saw');
});

test('raids: "cyclopes", and every raider starts on dry land', async () => {
  const { createWorld } = await import('../src/world/index.mjs');
  const W = await createWorld({ game, keys: [], startArea: 'homestead' }), w = W.get('homestead').world, spawned = [];
  const { R, toasts } = raid({ world: () => w, creatures: { list: [], spawn: async (k, x, z) => { const r = { x, z }; spawned.push(r); return r; } } });
  const L = live(R, 'cyclops'); L.wave = 0; L.per = 3;
  // a base right on the shore: half the circle round it is sea
  let shore = null;
  for (let i = 0; i < 10800 && !shore; i++) {
    const x = (i % 80) * 6 - 240, z = Math.floor(i / 80) * 6 - 400;
    if (w.isDeepWater(x, z) || !w.isDeepWater(x + 20, z) || !w.isDeepWater(x - 20, z + 25) === false) continue;
    if (w.isDeepWater(x + 30, z) && !w.isDeepWater(x - 30, z)) shore = { x, z };
  }
  assert.ok(shore, 'a shore on Settler\'s Isle');
  L.centre = shore;
  for (let k = 0; k < 6; k++) { L.ang = k; await R.spawnWave(); }
  const wet = spawned.filter((r) => w.isDeepWater(r.x, r.z) || (w.waterAt?.(r.x, r.z) ?? -Infinity) > w.terrainHeight(r.x, r.z) + 0.02);
  assert.equal(wet.length, 0, `${wet.length} of ${spawned.length} raiders in the water`);
  assert.ok(toasts.some((m) => /3 cyclopes/.test(m)), toasts.join(' / '));

});
