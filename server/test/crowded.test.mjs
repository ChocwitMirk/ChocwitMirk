// F29: in a crowded fight a living creature vanished from the screen and kept biting, and everyone who grabbed the same thing
// was told they got it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { leavesFirst } = modules['app/sim/creature-ai.js'], { ServerNet } = modules['app/net/server-net.js'];
const me = { x: 0, z: 0 }, at = (x, more = {}) => ({ x, z: 0, ...more });

test('to make room a body goes first, then the creature farthest away, and never what has to stay', () => {
  const list = [at(1, { name: 'biting you' }), at(30, { name: 'far' }), at(2, { dead: true, loot: [{ id: 1 }], name: 'loot' }), at(3, { dead: true, loot: [], name: 'empty' }), at(3, { dead: true, name: 'newer' }),
    at(90, { pet: true }), at(90, { raid: true }), at(90, { dead: true, persistent: true }), at(90, { hqBoss: true }), at(90, { ridden: {} })];
  const went = [];
  for (let i; (i = leavesFirst(list, me)) >= 0;) went.push(list.splice(i, 1)[0].name);
  assert.deepEqual(went, ['empty', 'newer', 'loot', 'far', 'biting you']);
  assert.equal(list.length, 5);
  assert.equal(leavesFirst([at(1), at(9)], undefined), 0, 'before there is a player: the oldest');
});

test('a living creature that was put away is drawn again', async () => {
  const list = [], made = [];
  const net = Object.assign(Object.create(ServerNet.prototype), { loading: 0, wild: new Map(), _wildNow() {}, ctx: { myPos: () => me, creatures: { list, cullDist: 100, despawn(r) { list.splice(list.indexOf(r), 1); } },
    spawnWild: async (kind) => { const r = { kind }; list.push(r); made.push(r); return r; } } });
  net.wild.set(7, { nid: 7, kind: 'Troll', x: 1, y: 0, z: 0, yaw: 0, r: null });
  const turn = async () => { net._wildBodies(); await new Promise((r) => setTimeout(r, 2)); };
  await turn(); assert.equal(made.length, 1); await turn(); assert.equal(made.length, 1);
  list.length = 0;      // the page made room for another one
  await turn(); assert.equal(made.length, 2); assert.equal(net.wild.get(7).r, made[1]);
});

test('only the one who got it reads "You take"', () => {
  const Items = Object.values(modules['app/net/server-items.js']).find((v) => typeof v === 'function' && v.prototype?.take);
  const said = [], waiting = new Map(), net = { area: 'island', ask(m, done, always) { waiting.set(m.gid, { done, always }); } };
  const items = Object.assign(Object.create(Items.prototype), { net, inv: { L: { bag: [] } }, asked: new Map(), waits: new Map(), ground: new Map(), carry: { area: 'island', remove() {} }, toast: (t) => said.push(t), coins() {} });
  const grab = (gid, got) => { items.ground.set(gid, { row: [gid, 2376, 1, 0, 0, 0], area: 'island' }); items.take({ gid, name: 'sword' }); assert.ok(waiting.get(gid).always); if (got) items.inv.L.bag.push(2376); else waiting.get(gid).done('That is gone. Someone else was faster.', 'warn'); items.items({ gone: [gid] }); };
  grab(1, false); assert.deepEqual(said, []);
  grab(2, true); assert.deepEqual(said, ['You take sword.']);
});
