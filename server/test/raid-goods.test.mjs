// Single player: what raiders took from the chest is never lost without a word: on a fallen one's body it's yours to take back, nobody taking it
// puts it back in the chest, and closing the game in the middle of a raid leaves a report of what they got away with.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { Raids } = loadGameModules().modules['app/game/raids.js'];

function raid(s = { reports: [], done: [], pending: null }) {
  const R = Object.create(Raids.prototype), chest = [], shown = [], list = [];
  R.s = s; R._t = 0; R.saves = 0; R.save = () => { R.saves++; }; R.over = () => false; R.showUnseen = () => shown.push(R.s.reports.at(-1));
  R.ctx = { solo: true, area: () => 'homestead', toast() {}, creatures: { list }, level: () => 20, player: () => ({ x: 0, z: 0 }), stash: () => null, banner() {},
    build: { pieces: [], savedPieces: () => [], quench() {} }, farm: { animals: [], summary: () => ({ animals: [] }) },
    inv: { data: { chest: [] }, chestCount: () => 1, putAway: (id, n) => chest.push([id, n]) } };
  const thief = (n, dead, id = 2152) => { const r = { dead, carrying: { id, n }, loot: [{ id, n }] }; R.live.list.push(r); list.push(r); return r; };
  const begin = () => { R.s.pending = { id: 'r1', type: 'goblin', live: true, resolved: true }; R.startLive('goblin', 'r1'); R.live.list = []; };
  return { R, chest, shown, list, thief, begin };
}
/** the save, as the next opening of the game reads it */
const reopened = (R) => raid(JSON.parse(JSON.stringify(R.s)));

test('goods on a fallen raider go back in the chest when the body goes, but not when you took them', () => {
  const { R, chest, list, thief, begin } = raid(); begin();
  const a = thief(7, true), b = thief(5, true);
  R.keepGoods();
  assert.deepEqual(R.s.goods, [{ id: 2152, n: 7 }, { id: 2152, n: 5 }]);
  a.loot = [];                       // looted
  R.keepGoods();
  assert.deepEqual(R.s.goods, [{ id: 2152, n: 5 }], 'written down at once');
  list.splice(list.indexOf(b), 1);   // nobody took it: the body is gone
  R.keepGoods(); R.keepGoods();
  assert.deepEqual(chest, [[2152, 5]]);
  assert.equal(R.s.goods, undefined);
});

test('closing the game in the middle: goods on bodies are in the chest again, and the report says what the others got away with', () => {
  const { R, thief, begin } = raid(); begin();
  thief(7, true); R.keepGoods(); thief(9, false); R.keepGoods();
  const next = reopened(R);
  next.R.update(0.01);
  assert.deepEqual(next.chest, [[2152, 7]]);
  assert.equal(next.shown.length, 1);
  assert.deepEqual(next.shown[0].stolen, [{ id: 2152, n: 9 }]);
  assert.equal(next.shown[0].outcome, 'left');
  assert.equal(next.R.s.pending, null);
  const again = reopened(next.R); again.R.update(0.01);
  assert.deepEqual(again.chest, [], 'only once');
});

test('a Destroy Magic Wall rune, item 0, is a thing like any other; raiders who gave up with nothing took nothing', () => {
  const { R, thief, begin } = raid(); begin();
  thief(1, true, 0); thief(1, false, 0); thief(0, false, 0); R.keepGoods();
  assert.deepEqual(R.s.goods, [{ id: 0, n: 1 }]);
  const next = reopened(R); next.R.update(0.01);
  assert.deepEqual(next.chest, [[0, 1]]);
  assert.deepEqual(next.shown[0].stolen, [{ id: 0, n: 1 }]);
});

test('online the server keeps the goods, not the page', () => {
  const { R, thief, begin } = raid(); begin(); R.ctx.solo = false; R.updateLive = () => {};
  thief(7, true); R.update(0.01);
  assert.equal(R.s.goods, undefined);
});
