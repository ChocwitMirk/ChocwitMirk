// What another player sees in your hand (L85): the net, hoe or axe you took out, and an empty hand while your spear flies.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8'), { modules } = loadGameModules(), C = modules['app/net/server-codec.js'];
/** a function of the page's main script, from its first line to the `}` at the start of a line */
const cut = (head) => { const at = page.indexOf('\n' + head) + 1; assert.ok(at > 0, head); return page.slice(at, page.indexOf('\n}\n', at) + 2); };

function hands() {
  const drawn = [], g = { health: {}, ctrl: {}, cartRide: null, tride: null, fishing: {}, catchNet: { out: false }, heldTool: { it: null }, itemById: () => null, clearTimeout() {},
    showFishing() {}, cartsHere: () => [], ridesHere: () => [], dressGear: (rig, gear) => drawn.push(gear) };
  vm.createContext(g);
  vm.runInContext(`${/^const gearOf = .*$/m.exec(page)[0]}\n${cut('function heroAct() {')}\n${cut('function showAct(rp, act, st, dt) {')}\nthis.heroAct = heroAct; this.showAct = showAct;`, g);
  const rp = { info: { gear: { w: 2376, s: 2512 } }, view: { rig: {} }, dead: false };
  /** what you do goes to the other one's screen as it does over the server */
  const tell = (times = 3) => { for (let i = 0; i < times; i++) g.showAct(rp, C.unpackAnim(C.packAnim({ grounded: true, act: g.heroAct() })).act, [0, 0, 0, 0], 1 / 60); };
  return { g, rp, tell, drawn, plain: (o) => JSON.parse(JSON.stringify(o)) };
}

test('the net, hoe and axe in your hand are in it on their screen too, and your weapon comes back', () => {
  const { g, tell, drawn, plain } = hands();
  tell(); assert.equal(drawn.length, 0, 'nothing in hand: nothing changes');
  g.catchNet.out = true; tell(); assert.deepEqual(plain(drawn), [{ w: 2376, s: 2512, net: true }], 'dressed once, not every frame');
  g.catchNet.out = false; g.heldTool.it = { id: 2552 }; tell(); assert.deepEqual(plain(drawn.at(-1)), { w: 2376, s: 2512, tool: 2552 });
  g.heldTool.it = { id: 40200 }; tell(); assert.equal(drawn.at(-1).tool, 40200); assert.equal(drawn.length, 3);
  g.heldTool.it = null; tell(); assert.deepEqual(plain(drawn.at(-1)), { w: 2376, s: 2512 }); assert.equal(drawn.length, 4);
});

test('the dead keep what they held', () => {
  const { g, rp, tell, drawn } = hands();
  g.catchNet.out = true; tell(); g.health.dead = rp.dead = true; tell(); assert.equal(drawn.length, 1);
  g.catchNet.out = false; g.health.dead = rp.dead = false; tell(); assert.equal(drawn.length, 2);
});

const { Combat } = modules['app/view/combat.js'] || {}, { MOVES } = modules['app/data/attacks.js'];
test('a thrown spear or stone has left the hand till the arm is back, a thrust has not', { skip: !Combat && 'the fighting needs a screen here' }, () => {
  for (const [id, leaves] of [['spearThrow', true], ['stoneThrow', true], ['thrust', false]]) {
    const hand = { visible: true }, F = Object.assign(Object.create(Combat.prototype), { hero: { loaded: true, rig: { sockets: { main_hand: { obj: hand } } } }, clock: 0, fadeTrail() {}, pose() {}, swipe() {}, _restore() {}, pts: [] });
    F.start(MOVES[id]); const seen = [];
    for (let i = 0; i < 90; i++) { F.update(1 / 60); seen.push(hand.visible); }
    assert.equal(seen[0], true); assert.equal(seen.includes(false), leaves, id); assert.equal(seen.at(-1), true, 'and there is one again');
  }
});

test("the ribbon of somebody else's blade is no white sheet before your eyes", { skip: !Combat && 'the fighting needs a screen here' }, () => {
  const at = (x) => { const p = { x, y: 0, z: 0, distanceTo: (e) => Math.abs(x - e.x) }; return p; };
  const strength = (eyes, x) => {
    const attr = (n) => ({ array: new Float32Array(n) }), F = Object.assign(Object.create(Combat.prototype), { N: 3, eyes, pts: [0, 1, 2].map(() => ({ a: at(x), b: at(x), age: 0 })), trail: { geometry: { attributes: { position: attr(18), color: attr(24) } } } });
    F.fadeTrail(0); return Math.max(...F.trail.geometry.attributes.color.array);
  };
  assert.equal(strength({ x: 0 }, 0.5), 0); assert.ok(strength({ x: 0 }, 1.2) < 0.5); assert.equal(strength({ x: 0 }, 5), 1); assert.equal(strength(undefined, 0.5), 1);
});
