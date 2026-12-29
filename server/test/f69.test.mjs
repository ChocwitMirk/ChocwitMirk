// F69: from playing single player to level 20 (game v0.7.489): a raid could be won while its raiders were still arriving.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules;

test('raids: a wave that is still arriving isn\'t beaten, and none arrive after the raid is over', async () => {
  const { Raids, RAID_TYPES } = game['app/game/raids.js'];
  const { createWorld } = await import('../src/world/index.mjs');
  const W = await createWorld({ game, keys: [], startArea: 'homestead' }), w = W.get('homestead').world;
  const R = Object.create(Raids.prototype), list = [], come = [], reports = [];
  R.s = { reports: [], done: [], pending: null }; R.save = () => {};
  R.ctx = { area: () => 'homestead', world: () => w, toast() {}, report: (r) => reports.push(r), level: () => 20,
    build: { pieces: [] }, farm: { animals: [] }, stash: () => null, inv: { data: { chest: [] } },
    creatures: { list, spawn: () => new Promise((ok) => come.push(() => { const r = { x: 0, y: 0, z: 0 }; list.push(r); ok(r); })) } };
  const start = () => { R.live = { id: 'r', type: 'goblin', T: RAID_TYPES.goblin, wave: 0, waves: 1, per: 2, list: [], t: 0, nextWave: 0, killed: 0, fled: 0,
    lost: { animals: 0, pieces: 0, damaged: 0 }, centre: W.spawnPoint('homestead'), ang: 0 }; };
  const arrive = async () => { come.shift()(); await new Promise((ok) => setImmediate(ok)); };

  start();
  for (let k = 0; k < 20; k++) R.updateLive(1);        // its model takes 20 seconds
  assert.ok(R.live, 'not won before anybody came');
  await arrive();
  list[0].dead = true; R.updateLive(1);                // the first falls before the second is there
  assert.ok(R.live, 'not won with one still to come');
  await arrive(); R.updateLive(1);
  assert.ok(R.live);
  list[1].dead = true; R.updateLive(1);
  assert.equal(R.live, null);
  assert.equal(reports[0].outcome, 'won');
  assert.equal(reports[0].killed, 2);

  list.length = 0; start(); R.updateLive(1);
  R.finishLive('left');
  await arrive();
  assert.ok(list[0].removeMe, 'a late one goes again');
  assert.equal(come.length, 0, 'and no more are asked for');
});
