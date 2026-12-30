// L108: an evening on a slow line. Until the server's answer is there nothing changes on the screen, so people press again: that must not
// drink two potions, say that someone else was faster about your own find, or shut the door again. And news from the server must not
// swallow a click.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules(), { ServerItems } = modules['app/net/server-items.js'], { ServerNet } = modules['app/net/server-net.js'], { serverBuild } = modules['app/net/server-build.js'];
const page = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** a line that remembers what was asked; no() is a refusal */
const line = () => { const sent = [], done = []; return { on: true, area: 'island', sent, no: () => done.splice(0).forEach((f) => f('Go closer.', 'warn')), ask(m, f = () => {}) { sent.push(m); done.push(f); }, request(m) { sent.push(m); }, _out(m) { sent.push(m); } }; };

test('one potion or bite at a time, also when the answer takes a while', () => {
  const from = page.indexOf("{ const use = useItem; useItem = (i, it) => {\n    if (it && it.use === 'douse'"), code = page.slice(from, page.indexOf('\n  }; }', from) + 7);
  assert.ok(from > 0);
  let now = 5000; const used = [];
  const go = new Function('used', 'clock', `let potionReady = 0, useItem = () => 'alone'; const health = {}, net = {}, performance = { now: clock }, items = { use(i, it, no) { used.push(it.kind); items.no = no; } };
    ${code}; return { use: (kind) => useItem(0, { kind }), no: () => items.no() };`)(used, () => now);
  assert.equal(go.use('potion'), null);
  now += 200; assert.equal(go.use('potion'), 'Too soon. Wait a moment.'); assert.equal(go.use('food'), null); assert.deepEqual(used, ['potion']);
  now += 801; go.use('potion'); assert.equal(used.length, 2, 'a second after the press, however late the answer is');
  go.no(); go.use('food'); assert.equal(used.length, 3, 'refused: nothing was drunk, so no waiting');
  now += 601; go.use('food'); assert.equal(used.length, 4);
  go.use('ammo'); go.use('ammo'); assert.equal(used.length, 6, 'arrows are only chosen');
});

test('picking up and looting ask once until the answer', () => {
  const net = line(), items = Object.assign(Object.create(ServerItems.prototype), { net, inv: { L: { bag: [] } }, asked: new Map(), waits: new Map(), ground: new Map([[4, { row: [4, 2376, 1, 0, 0, 0] }]]), carry: { remove() {} }, toast() {}, coins() {} });
  const sword = { gid: 4, name: 'sword' }, pack = { gid: 5, name: 'backpack', inside: [] };
  items.take(sword); items.take(sword); items.take(pack); items.take(pack); assert.deepEqual(net.sent.map((m) => m.gid), [4, 5]);
  net.no(); items.take(sword); assert.equal(net.sent.length, 3, 'after a refusal you may try again at once');
  items.items({ gone: [4], add: [] }); items.take(sword); assert.equal(net.sent.length, 4, 'numbers are used again: another thing');

  const talk = line(), body = { mirror: 9, loot: [{ id: 2148, slot: 0 }] };
  const N = Object.assign(Object.create(ServerNet.prototype), { bodies: new Map([[9, body]]), wild: new Map(), ask: talk.ask });
  Object.defineProperty(N, 'on', { value: true });
  const loot = () => N.loot(body, () => true);
  loot(); loot(); assert.equal(talk.sent.length, 1);
  N._body({ corpse: 9, items: [[1, 2376, 1]] }); loot(); assert.equal(talk.sent.length, 2, 'what is left can be taken at once');
  talk.no(); loot(); assert.equal(talk.sent.length, 3);
});

test('while you change your class, nothing is sent about the things of the one you were, and a second press does not ask again (L159)', () => {
  const net = line(), told = [], items = Object.assign(Object.create(ServerItems.prototype), { net, asked: new Map(), waits: new Map(), ground: new Map(), inv: { L: { bag: [] }, data: { legends: {} }, count: () => 1 }, toast: (m) => told.push(m), _show() {}, _sweep() {} });
  const potion = { id: 7618, kind: 'potion' }, sent = () => net.sent.map((m) => m.t + (m.op || '')).join();
  let refused = 0;
  const all = () => { items._ask('drop', 'bag:0', 2148); items.take({ gid: 4, name: 'sword' }); items.use(0, potion, () => refused++); };
  items.playAs('none'); items.playAs('none'); all();
  assert.equal(sent(), 'playas'); assert.equal(refused, 1, 'the potion may be drunk right after'); assert.match(told.at(-1), /changing your class/);
  items.become('none', { bag: [] }); all(); assert.equal(sent(), 'playas,invdrop,pickup,invuse', 'the answer came');
  net.sent.length = 0; items.waits.clear();
  items.playAs('knight'); net.no(); all(); assert.equal(sent(), 'playas,invdrop,pickup,invuse', 'refused: at once again');
  net.sent.length = 0; items.waits.clear();
  items.playAs('knight'); items.leave(); all(); assert.equal(sent(), 'playas,invdrop,pickup,invuse', 'the line broke');
});

test('a door pressed twice opens, and shuts when you want it to', async () => {
  const net = line(), q = { id: 1, kind: 'door', x: 0, z: 0, open: false, owner: 'me', mesh: { userData: {} } }, attach = () => {};
  const build = { pieces: [q], nodes: [], attach, nearDoor: () => q, draw() {}, collide() {}, prompt: { dataset: {} } };
  serverBuild({ build, trees: {}, net, toast() {} });
  const press = () => build.toggleDoor({ x: 1, z: 1 }), ops = () => net.sent.map((m) => m.op).join();
  press(); press(); assert.equal(ops(), 'open');
  net.no(); press(); assert.equal(ops(), 'open,open', 'refused: again at once');
  q.waits = 0; q.open = true; press(); assert.equal(ops(), 'open,open,close');
});

test("beside a stranger's building the ghost is red, a friend's too, unless it is in your own house (M31, F163)", () => {
  const net = { ...line(), party: { parties: [] } }, theirs = { id: 1, kind: 'wall', x: 0, z: 0, owner: 'other' };
  const build = { pieces: [theirs], nodes: [], attach() {}, check: () => null };
  serverBuild({ build, trees: {}, net, toast() {} });
  const at = (x) => build.check({ kind: 'foundation', x, z: 0 }, {});
  assert.match(at(11), /someone else's building: only they build there/); assert.equal(at(12.5), null);
  net.party.parties = [{ members: [7, 8] }]; theirs.friend = true; assert.match(at(3), /only they build there/, 'friends neither (F163)');
  theirs.yours = true; assert.equal(at(3), null, 'their old piece in a house of yours'); delete theirs.yours; delete theirs.friend;
  net.party.parties = []; theirs.owner = 'me'; assert.equal(at(3), null);
});

test('a click counts when news arrives while the button is down, but never for another thing than you pressed', async () => {
  const win = new EventTarget(), el = Object.assign(new EventTarget(), { ownerDocument: { defaultView: win } });
  let drawn = 0, clicks = 0, item = 'sword', drag = null;
  const ui = { el, render() { drawn++; } }, ev = (t) => new Event(t, { cancelable: true });
  ServerItems.prototype._still(ui, () => drag, () => item);
  el.addEventListener('click', () => clicks++);
  const news = () => ServerItems.prototype._news.call({ invUI: ui, npcs: {} }, () => ui.render());
  news(); assert.equal(drawn, 1);
  el.dispatchEvent(ev('pointerdown')); news(); assert.equal(drawn, 1, 'not under your finger');
  ui.render(); assert.equal(drawn, 2, 'what you do yourself shows at once');
  news(); win.dispatchEvent(ev('pointerup')); el.dispatchEvent(ev('click')); assert.deepEqual([drawn, clicks], [2, 1]);
  await wait(5); assert.equal(drawn, 3, 'and then the news');
  el.dispatchEvent(ev('pointerdown')); item = 'shield'; news(); win.dispatchEvent(ev('pointerup')); el.dispatchEvent(ev('click')); assert.equal(clicks, 1, 'something else lies there now');
  await wait(5); el.dispatchEvent(ev('click')); assert.equal(clicks, 2, 'from the keyboard, without pressing first');
  drag = 'bag:1'; el.dispatchEvent(ev('pointerdown')); win.dispatchEvent(ev('pointercancel')); const n = drawn; news(); assert.equal(drawn, n, 'nor while you drag');
  drag = null; win.dispatchEvent(ev('dragend')); await wait(5); assert.equal(drawn, n + 1);
});

test('something dear is bought once until the answer, cheap things as often as you click (L161)', () => {
  const net = line(), said = () => net.sent.filter((m) => m.buy).length, seahorse = { name: 'Captain Seahorse', def: {} };
  const npcs = Object.assign(Object.create({ shopRows: () => [] }), { talking: seahorse, log: [], npcSay() {}, playerName: () => 'Ann', render() {} });
  const items = Object.assign(Object.create(ServerItems.prototype), { net, npcs, invUI: {}, _news: (f) => f() });
  items._npcs();
  const helmet = { item: 5461, n: 1, price: 100000 }, potion = { item: 7618, n: 1, price: 45 };
  npcs.buy(seahorse, potion); npcs.buy(seahorse, potion); assert.equal(said(), 2);
  npcs.buy(seahorse, helmet); npcs.buy(seahorse, helmet); assert.equal(said(), 3, 'nobody pays 100,000 gold twice by clicking again');
  items.npcsay({ npc: 'Captain Seahorse', text: 'Here you are.', choices: [] }); npcs.buy(seahorse, helmet); assert.equal(said(), 4, 'he answered: another one, if you like');
  items._talkAgain(); npcs.buy(seahorse, helmet); assert.equal(net.sent.filter((m) => m.buy).length, 5, 'connected again: nothing is on its way any more');
});

test('a quest chest is opened once until the answer (L161)', () => {
  const from = page.indexOf('    let opening = -1e9;'), code = page.slice(from, page.indexOf('\n    };\n', from) + 7);
  assert.ok(from > 0);
  const net = line(); let now = 5000;
  const at = new Function('net', 'performance', `let hqContext, areaKey = 'newisland'; const context = () => ({ label: "Open the pirates' chest", act: 'helmet' });\n${code}; return () => hqContext({}).run();`)(net, { now: () => now });
  at(); at(); assert.deepEqual(net.sent, [{ t: 'hq', act: 'helmet' }]);
  net.no(); at(); assert.equal(net.sent.length, 2, 'refused: again at once');
  now += 1600; at(); assert.equal(net.sent.length, 3, 'no answer: again after a while');
});
