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
  vm.runInContext(`${/^const gearOf = .*$/m.exec(page)[0]}\n${cut('function heroAct() {')}\n${/^const heroHand = .*$/m.exec(page)[0]}\n${cut('function showAct(rp, act, st, dt, hand = 0) {')}\nthis.heroAct = heroAct; this.heroHand = heroHand; this.showAct = showAct;`, g);
  const rp = { info: { gear: { w: 2376, s: 2512 } }, view: { rig: {} }, dead: false };
  /** what you do goes to the other one's screen as it does over the server */
  const tell = (times = 3) => { for (let i = 0; i < times; i++) { const a = C.unpackAnim(C.packAnim({ grounded: true, act: g.heroAct(), hand: g.heroHand() })); g.showAct(rp, a.act, [0, 0, 0, 0], 1 / 60, a.hand); } };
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

test('a tool or net stays in your hand on their screen in a mine cart, under a glider and on a turtle (L88)', () => {
  for (const [act, on] of [[['c', 0, 12.5], { cartRide: { tr: 0, s: 12.5 }, cartTracks: [0] }], [['g', 1, 0.25], { ctrl: { glide: { dive: true, bank: 0.25 } } }], [['t', 0], { tride: { phase: 'ride', rec: 0 }, rides: { list: [0] } }]]) {
    const { g } = hands(); Object.assign(g, on); g.heldTool.it = { id: 40200 };
    const a = C.unpackAnim(C.packAnim({ grounded: true, act: g.heroAct(), hand: g.heroHand() })); assert.deepEqual([a.act, a.hand], [act, 40200]);
    g.heldTool.it = null; g.catchNet.out = true; assert.equal(C.unpackAnim(C.packAnim({ act: g.heroAct(), hand: g.heroHand() })).hand, 1);
  }
  assert.equal(C.unpackAnim('0,0,1').hand, 0, 'an older page says nothing about it');
});

test('the dead keep what they held', () => {
  const { g, rp, tell, drawn } = hands();
  g.catchNet.out = true; tell(); g.health.dead = rp.dead = true; tell(); assert.equal(drawn.length, 1);
  g.catchNet.out = false; g.health.dead = rp.dead = false; tell(); assert.equal(drawn.length, 2);
});

const { Combat } = modules['app/view/combat.js'] || {}, { MOVES, NET_MOVES } = modules['app/data/attacks.js'];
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

test('each sweep of the net is told under its own name, and theirs is the one you make (L88)', { skip: !Combat && 'the fighting needs a screen here' }, () => {
  const all = Object.values(NET_MOVES); assert.equal(new Set(all.map((m) => m.id)).size, 4);
  const { cleanFx } = modules['app/net/effects.js'] || {};
  for (const m of all) {
    if (cleanFx) assert.equal(cleanFx('swing', [m.id, 0])[0], m.id);
    const bag = { rotation: { z: 9 } }, F = Object.assign(Object.create(Combat.prototype), { hero: { loaded: true, rig: { sockets: { main_hand: { obj: { getObjectByName: (n) => (n === 'catch net' ? bag : null) } } } } } });
    F.sees(m.id, 0, () => {}); assert.equal(F.cur.move.id, m.id); assert.deepEqual(F.cur.move.t, m.t); assert.equal(F.cur.move.trail, false); assert.equal(bag.rotation.z, m.bag);
  }
  assert.notDeepEqual(NET_MOVES.left.from, NET_MOVES.right.from);
});

test('a spear held back is drawn over the shoulder, and comes down when it is let go or put away (L88)', { skip: !Combat && 'the fighting needs a screen here' }, () => {
  const posed = [], F = Object.assign(Object.create(Combat.prototype), { hero: { loaded: true, rig: { sockets: {} } }, clock: 0, blockW: 0, windUp: -1, fadeTrail() {}, pose(s, u, w, c) { posed.push([w, c]); }, _restore() { this.back = true; } });
  const run = (n) => { posed.length = 0; for (let i = 0; i < n; i++) F.update(1 / 60); return posed; };
  assert.equal(run(20).length, 0);
  F.windUp = 0.1; const soft = run(60).at(-1); F.windUp = 1; const hard = run(60).at(-1);
  assert.ok(soft[0] > 0.9 && hard[0] > 0.9); assert.ok(hard[1].fromUp.z < soft[1].fromUp.z - 0.1, 'further back the harder it will fly'); assert.ok(hard[1].fromBlade.z > 0.9, 'and it points ahead');
  F.sees('spearThrow', 0, () => {}); assert.ok(F.cur.w0 > 0.9 && F.cur.fromUp, 'the throw goes on from there'); assert.equal(F.windUp, -1);
  F.cur = null; F.windUp = 1; run(30); F.windUp = -1; run(90); assert.equal(run(5).length, 0); assert.ok(F.back, 'put away: the arm is back down');
});
