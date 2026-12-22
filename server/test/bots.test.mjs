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
