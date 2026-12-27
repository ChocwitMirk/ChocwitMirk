// L78: shots at someone who runs, over a slow line too. How it all plays was measured in the real page (handoff/L78.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { SLOWEST, clearShot } from '../src/arrows.mjs';
import { lately } from '../src/late.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), game = loadGameModules().modules;
const cut = (name) => { const at = page.indexOf(`\nfunction ${name}(`); assert.ok(at > 0, name); return page.slice(at, page.indexOf('\n}\n', at) + 3); };

test('a shot counts where you saw the target and from where you let it fly, not longer ago', () => {
  // a high wall along x = 6, from z = 0 on
  const ctx = { game, world: { hidden: (area, p, q) => { if ((p.x - 6) * (q.x - 6) >= 0) return false; const u = (6 - p.x) / (q.x - p.x); return p.z + (q.z - p.z) * u > 0; } } };
  const now = () => Date.now() / 1000, ago = (list) => list.map(([secs, x, z]) => ({ t: now() - secs, x, y: 0, z }));
  const shoot = ({ me = [0, -3], was = [], it = [10, 6], ran = [], rtt = 0, jitter = 0, ...more }) => clearShot(ctx, { area: 'island', rtt, jitter, pos: { x: me[0], y: 0, z: me[1] }, trail: ago(was) }, { x: it[0], y: 0, z: it[1], radius: 0.4, height: 2, trail: ago(ran), ...more });
  const ran = [[0.6, 10, -6], [0.4, 10, -2], [0.27, 10, 3], [0.14, 10, 4], [0, 10, 6]];   // round the end of the wall
  assert.equal(shoot({ it: [10, -3] }), true); assert.equal(shoot({}), false, 'behind the wall all along');
  assert.equal(shoot({ ran, rtt: 0.3, jitter: 0.05 }), true, 'you saw it before the wall');
  assert.equal(shoot({ ran, rtt: 0 }), false, 'on a good line that is too long ago');
  assert.equal(shoot({ ran, rtt: 0, player: {} }), true, 'other players are drawn further behind');
  assert.equal(shoot({ ran: ran.map(([t, x, z]) => [t + 1, x, z]), rtt: 0.3 }), false, 'it has been there for a while');
  assert.equal(shoot({ ran: [[0.2, 10, -30], [0, 10, 6]], rtt: 0.3 }), false, 'a teleport is no run');
  // you step behind the wall while the arrow flies
  const was = [[0.5, 0, -3], [0.3, 0, -2], [0.1, 0, 3], [0, 0, 5]];
  assert.equal(shoot({ me: [0, 5], it: [10, 1] }), false); assert.equal(shoot({ me: [0, 5], it: [10, 1], was }), true);
  assert.equal(shoot({ me: [0, 5], it: [10, 1], was: was.map(([t, x, z]) => [t + 1, x, z]) }), false);
  assert.ok(lately({ trail: ago(Array.from({ length: 40 }, (_, i) => [1.2 - i * 0.03, i, 0])) }, { x: 40, y: 0, z: 0 }, now(), 1).length <= 9, 'not every step is looked at');
  assert.ok(page.includes(`const ARROW_FLY = { bow: [${SLOWEST}, `));
});

test('a spear, and a wand or stone in first person, reach another player you may fight, and only them', () => {
  const V = class { constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); } clone() { return new V(this.x, this.y, this.z); } copy(o) { return Object.assign(this, { x: o.x, y: o.y, z: o.z }); }
    addScaledVector(d, s) { this.x += d.x * s; this.y += d.y * s; this.z += d.z * s; return this; } multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; } };
  const friend = { netPlayer: 1, x: 3, y: 0, z: 0, radius: 0.32, height: 1.7, hitH: 1 }, foe = { ...friend, netPlayer: 2, x: 6 }, sent = [], flyingSpears = [];
  const box = { Math, THREE: { Vector3: V }, creatures: { list: [] }, netFoes: () => [friend, foe], canHitPlayer: (p) => p === foe, groundBelow: () => 0, flyingSpears, STONE_G: 9.8, ONLINE: true, COMBAT_RULES: game['app/sim/combat-rules.js'], ctrl: { pos: { x: 0, y: 0, z: 0 } }, world: { surfaceAt: () => ({ h: 0 }), terrainHeight: () => 0 }, scene: { remove() {} }, sfxAt() {}, net: { attack: (c, ...a) => sent.push([c.netPlayer, ...a]) }, spearDown: () => sent.push('ground') };
  const { updateSpears, traceRay } = vm.runInNewContext(`${cut('hovers')}\n${cut('atHeight')}\n${cut('updateSpears')}\n${cut('traceRay')}\n({ updateSpears, traceRay })`, box);
  flyingSpears.push({ p: new V(0, 1.4, 0), v: new V(20, 1, 0), t: 0, power: 0.7 });
  for (let i = 0; i < 60 && flyingSpears.length; i++) updateSpears(1 / 60);
  assert.equal(JSON.stringify(sent), JSON.stringify([[2, 'ranged', 'spearThrow', { power: 0.7 }]]));
  const at = (...more) => traceRay(new V(0, 1.2, 0), new V(1, 0, 0), 12, ...more).creature;
  assert.equal(at(), null); assert.equal(at(true), friend); assert.equal(at(box.canHitPlayer), foe);
  assert.match(cut('fireShot'), /traceRay\([^\n]*\(p\) => canHitPlayer\(p, false\)[,)]/);
});

test('L111: a rod, a wand, a spell and a bow pick the creature, not the friend who stands in front of it', () => {
  const at = (x, z, more) => ({ x, y: 0, z, radius: 0.32, dead: false, ...more }), friend = at(0, 2, { netPlayer: 1 }), foe = at(0.4, 3, { netPlayer: 2 }), troll = at(0, 6), list = [];
  let others = [friend];
  const box = { Math, creatures: { list }, netFoes: () => others, canHitPlayer: (p) => p === foe, lockTarget: () => null, rig: { mode: 'third' }, ctrl: { facing: 0, pos: { x: 0, y: 0, z: 0 } }, shotReaches: () => true, boltReaches: () => true };
  const { spellTarget } = vm.runInNewContext(`${cut('spellTarget')}\n({ spellTarget })`, box);
  assert.equal(spellTarget(8), friend, 'nobody else there: you hear why it does nothing');
  list.push(troll);
  assert.equal(spellTarget(8), troll); assert.equal(spellTarget(8, true), troll);
  others = [friend, foe]; assert.equal(spellTarget(8), foe, 'somebody you may fight counts as before');
  list.length = 0; others = [friend, foe]; assert.equal(spellTarget(8), foe); others.reverse(); assert.equal(spellTarget(8), foe);
});
