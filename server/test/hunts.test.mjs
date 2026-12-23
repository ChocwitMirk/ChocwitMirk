// The Oracle's outfit hunts, for every class: what she asks for lives on the starter islands, where she stands, and each hunt
// can be taken, counted and handed in, one after the other, until she has nothing left to give.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { spawnPlan } from '../src/creatures.mjs';

const game = loadGameModules().modules;
const { ADDON_HUNTS, addonHunts, huntBook, huntKill, huntTalk } = game['app/data/addon-hunts.js'];

test('everything the Oracle asks for lives on the starter islands', async () => {
  const W = await createWorld({ game, keys: ['island'], startArea: 'island' });
  const live = new Set(spawnPlan(game, W.get('island')).plan.map((s) => s.kind));
  for (const [key, hunts] of Object.entries(ADDON_HUNTS)) for (const [, , kind] of hunts) assert.ok(live.has(kind), `${kind} for a ${key}`);
});

for (const key of ['knight', 'paladin', 'sorcerer', 'druid']) test(`a ${key} can finish every hunt, in order`, () => {
  const L = {}, hunts = addonHunts(key);
  assert.ok(hunts.length >= 3);
  for (const h of hunts) {
    assert.equal(huntTalk(L, key, 'ask').ask, true, `she offers ${h.tag}`);
    assert.match(huntTalk(L, key, 'yes').text, new RegExp(`${h.n} ${h.many}`));
    assert.equal(huntKill(L, key, 'Rabbit'), null, 'only the prey counts');
    for (let i = 1; i < h.n; i++) assert.match(huntKill(L, key, h.kind), new RegExp(`${i}/${h.n}`));
    assert.equal(huntTalk(L, key, 'ask').earned, undefined, 'not before the last one');
    assert.match(huntKill(L, key, h.kind), /Hunt done/);
    assert.equal(huntKill(L, key, h.kind), null, 'more kills change nothing');
    assert.equal(huntTalk(L, key, 'ask').earned?.tag, h.tag, `she hands over ${h.tag}`);
  }
  assert.deepEqual([...huntBook(L).done].sort(), hunts.map((h) => h.tag).sort());
  assert.ok(!huntTalk(L, key, 'ask').ask, 'nothing left to offer');
});
