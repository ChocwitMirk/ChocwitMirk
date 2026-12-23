// S68: from playing raids online in a browser (game v0.7.408): a raid's report counts the pieces its fires burnt down after
// the raider that lit them had gone, and a wolf pack's wave line says "wolves".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules, { Raids, RAID_TYPES } = game['app/game/raids.js'];

function raid(pieces) {
  const R = Object.create(Raids.prototype), toasts = [], reports = [];
  R.s = { reports: [], done: [], pending: null };
  R.save = () => {};
  R.ctx = { area: () => 'island', toast: (m) => toasts.push(m), report: (r) => reports.push(r), level: () => 20, player: () => ({ x: 0, z: 0 }),
    build: { get pieces() { return pieces; }, savedPieces: () => pieces }, farm: { animals: [], summary: () => ({ animals: [] }) }, stash: () => null,
    inv: { data: { chest: [] }, chestCount: () => 1 } };
  return { R, toasts, reports };
}

test('raids: the report counts what burnt down after the raider had gone, and what is left hurt', () => {
  const a = { id: 1, x: 0, z: 0, hp: 250 }, b = { id: 2, x: 3, z: 0, hp: 250 }, c = { id: 3, x: 6, z: 0, hp: 250 }, pieces = [a, b, c];
  const { R, reports } = raid(pieces);
  R.startLive('fire', 'r1');
  R.live.lost.damaged = 9;          // blows counted as they landed: one hit piece burns on after the raider dies
  pieces.splice(0, 2);              // a and b burnt down by the fire alone
  c.hp = 100;
  R.finishLive('won');
  assert.equal(reports[0].destroyed, 2);
  assert.equal(reports[0].damaged, 1);
});

test('raids: leaving the island, the count isn\'t taken from another area\'s buildings', () => {
  const pieces = [{ id: 1, hp: 250 }], { R } = raid(pieces);
  R.startLive('fire', 'r2');
  R.ctx.area = () => 'rookgaard';
  pieces.length = 0;
  const rep = R.finishLive('left');
  assert.equal(rep.destroyed, 0);
});

test('raids: "wolves"', async () => {
  const { R, toasts } = raid([]);
  R.live = { id: 'w', type: 'wolf', T: RAID_TYPES.wolf, wave: 0, waves: 2, per: 3, list: [], t: 0, lost: { animals: 0, pieces: 0, damaged: 0 }, centre: { x: 0, z: 0 }, ang: 0 };
  const { createWorld } = await import('../src/world/index.mjs');
  const W = await createWorld({ game, keys: [], startArea: 'island' }), w = W.get('island').world;
  R.ctx.world = () => w; R.live.centre = W.spawnPoint('island');
  R.ctx.creatures = { list: [], spawn: async () => ({}) };
  await R.spawnWave();
  assert.ok(toasts.some((m) => /3 wolves/.test(m)), toasts.join(' / '));
});
