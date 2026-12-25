import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTest, report } from '../tools/bots/index.mjs';

test('a small load test: everyone stays connected, gets updates, and is never corrected without reason', async () => {
  const r = await loadTest({ count: 6, seconds: 3 });
  assert.equal(r.online, 6);
  assert.equal(r.dropped, 0);
  assert.ok(r.updatesPerSecond > 10, `${r.updatesPerSecond} updates a second`);
  assert.ok(r.corrected <= 2, `${r.corrected} of ${r.sent} corrected`);
  assert.ok(r.server.ticksPerSecond > 15);
  assert.match(report(r), /6 of 6/);
});

test('it refuses to flood a server that is not its own', async () => {
  await assert.rejects(loadTest({ count: 11, url: 'http://localhost:1' }), /at most 10/);
});

test('bots that hunt: every class lands its blows, and creatures die', async () => {
  // L116: how long the walk to the next creature takes is luck, so they get the time they need. It took 1 to 7 seconds in 30 runs
  const r = await loadTest({ count: 4, seconds: 1, hunt: true, all: 60 });
  assert.equal(r.online, 4);
  assert.deepEqual(Object.keys(r.hitsBy).sort(), ['druid', 'knight', 'paladin', 'sorcerer'], `${r.hits} hits, ${r.kills} kills, ${JSON.stringify(r.refused)}`);
  assert.ok(r.kills > 0, `${r.hits} hits, ${r.kills} kills`);
  assert.match(report(r), /hits, \d+ spells and \d+ kills/);
});
