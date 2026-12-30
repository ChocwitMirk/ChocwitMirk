// L231: a beginner's first hour on the Hunting Island: rats on a rock can be hit back, and the corner box doesn't keep them at an empty camp.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const game = loadGameModules().modules, page = fs.readFileSync(GAME_PAGE, 'utf8');
const { slashTargets, STRIKE_UP } = game['app/view/combat.js'], { firstPrey, FIRST_PREY } = game['app/data/addon-hunts.js'];

test('a rat on a rock beside you can be hit, one behind a wall or higher up can not', () => {
  const me = { x: 80.8, y: 4.45, z: -157.5 }, rat = (y) => ({ x: 80.5, y, z: -157.1, radius: 0.2, height: 0.35 });   // the rock at 80, -157, where it bit two players to death
  const facing = Math.atan2(-0.3, 0.4), hit = (y, open) => slashTargets([rat(y)], me, facing, 1.7, 75, open).length;
  assert.equal(hit(6.51), 0, 'as it was'); assert.equal(hit(6.51, () => true), 1); assert.equal(hit(6.51, () => false), 0, 'not through a floor');
  assert.equal(hit(me.y + STRIKE_UP + 0.1, () => true), 0); assert.equal(hit(me.y - 2, () => true), 0, 'only upwards'); assert.equal(hit(4.5), 1);
  // the page asks for walls, alone and online, and never for players
  assert.equal(page.split('!creatures._walled(c, ctrl.pos)').length - 1, 2); assert.match(page, /move\.arc, \(c\) => c\.mirror && !creatures\._walled/);
});

test('no creature bites from higher up than you can strike', () => {
  const down = +page.match(/const BITE_DOWN = ([\d.]+);/)[1];
  assert.equal(down, STRIKE_UP); assert.equal(page.split('> BITE_DOWN && !player.hover').length - 1, 2);
});

test('the corner box leaves a camp whose rats are dead, and comes back to it later', () => {
  const at = FIRST_PREY[0].at, [a] = at, rat = (x, z, o = {}) => ({ kind: 'Rat', x, y: 2, z, dead: false, ...o }), gone = new Map();
  const say = (list, now, x = a[0], z = a[1]) => { const p = firstPrey(1, x, z, list, gone, now); return [Math.round(p.x), Math.round(p.z)]; };
  assert.deepEqual(say([rat(a[0] + 12, a[1])], 0), [a[0] + 12, a[1]], 'to the rat itself, not to the middle of the camp');
  assert.deepEqual(say([], 1000), a, 'just off the boat the creatures are not there yet'); assert.deepEqual(say([], 2000), a);
  assert.notDeepEqual(say([rat(a[0], a[1], { dead: true })], 6000), a, 'none left: the next camp');
  assert.notDeepEqual(say([rat(a[0] + 40, a[1])], 7000), a, 'one that lives somewhere else is not this camp\'s');
  assert.deepEqual(say([rat(a[0], a[1] + 3)], 8000), [a[0], a[1] + 3], 'a new one came');
  say([], 9000); say([], 14000); assert.notDeepEqual(say([], 15000), a); assert.deepEqual(say([], 14000 + 121000), a, 'two minutes later it looks again');
  assert.notDeepEqual((({ x, z }) => [x, z])(firstPrey(1, a[0], a[1], [rat(a[0], a[1] + 3, { y: 22 })], new Map([[a, { since: 0, until: 9000 }]]), 1000, 1)), a, 'one far up the mountain does not count');
  // the three camps by the boat are empty: rather back to the first of them than 150 m past the trolls to the fourth
  const seen = new Map(at.slice(0, 3).map((c, i) => [c, { since: 0, until: 40000 + i * 40000 }])), p = firstPrey(1, at[1][0], at[1][1], [], seen, 5000);
  assert.deepEqual([p.x, p.z], a); assert.ok(!('until' in p));
  assert.equal(firstPrey(1, 61, -186).many, 'rats', 'and without a list as before');
});
