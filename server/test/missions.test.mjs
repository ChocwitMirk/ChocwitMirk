// Grizzly Adams' hunting missions can be finished after you've sailed for the Mainland (there's no way back to the starter islands):
// everything he asks for lives on the Mainland or Kyra.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules;
const { mapSpawnList } = game['app/game/map-spawns.js'];
const { MISSIONS, PREY } = game['app/game/kitno.js'];

test('every creature in his missions lives on the Mainland or Kyra', async () => {
  const W = await createWorld({ game, keys: ['lootalulu', 'newisland'], startArea: 'lootalulu' });
  const live = new Set(['lootalulu', 'newisland'].flatMap((areaKey) => mapSpawnList({ areaKey, ...W.get(areaKey) }).map((s) => s.type)));
  for (const { kill } of MISSIONS) for (const [prey] of kill) assert.ok(PREY[prey].names.some((n) => live.has(n)), `${PREY[prey].many} on the Mainland or Kyra`);
});

test('all kinds of spiders count', () => {
  for (const n of ['Spider', 'Poison Spider', 'Tarantula', 'Giant Spider']) assert.ok(PREY.spider.names.includes(n), n);
});
