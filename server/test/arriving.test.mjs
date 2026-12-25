// M30: on a slow computer the first picture of a new place takes a while. Until then the page doesn't say that it's there, so the server
// (creatures.mjs, pvp.mjs: motion.first) lets nobody at a player who can't see anything yet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_PAGE, listModules, loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), page = readFileSync(GAME_PAGE, 'utf8');
function arriving() {
  const M = Object.fromEntries(['app/net/p2p.js', 'app/net/server-codec.js'].map((n) => [n, modules[n]])), sent = [], went = [];
  const { ServerNet } = new Function('__M', 'window', 'document', listModules(GAME_PAGE).find((m) => m.name === 'app/net/server-net.js').code)(M, undefined, { hidden: false });
  const net = Object.create(ServerNet.prototype);
  Object.assign(net, { ws: {}, seq: 0, clip: { until: 0 }, moveAt: 0, arrived: true, remotes: new Map(), _forgetWild() {}, _renderUi() {}, sendLook() {}, _out: (m) => sent.push(m), ctx: { goArea: async (a) => { went.push(a); } } });
  return { net, sent, went, walk: (x) => net._move({ s: [x, 0, 0, 0, 0, 0, 0, ...Array(19).fill(0)], a: 'island', d: 0 }) };
}

test('nothing is said about where you are until you have seen the place', async () => {
  const { net, sent, went, walk } = arriving();
  walk(1); assert.equal(sent.length, 1); assert.equal(net.blind, false);
  await net._area({ area: 'lootalulu', pos: {} });
  assert.deepEqual(went, ['lootalulu']); assert.equal(net.arrived, true); assert.equal(net.blind, true);
  walk(2); walk(3); assert.equal(sent.length, 1);
  net.seen(); walk(4); assert.equal(net.blind, false); assert.equal(sent.at(-1).x, 4);
});

test('a page that never gets to draw goes on after a minute', async () => {
  const { net, sent, walk } = arriving();
  await net._area({ area: 'lootalulu', pos: {} });
  assert.ok(net.blindTill - performance.now() <= 60000); net.blindTill -= 60000;
  walk(1); assert.equal(sent.length, 1);
});

test('the page stands still meanwhile, and its first picture ends it', () => {
  assert.match(page, /if \(sleepState\.on \|\| net && net\.blind\) \{ input\.takeEdges\(\);/);
  assert.match(page, /if \(net && net\.blind && warm && warm\.of === areaGroup && !warm\.list && P\.flag\) net\.seen\(\);/);
});
