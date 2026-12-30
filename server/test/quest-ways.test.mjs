// L228: every quest from level 20 to 60 played on a phone: where the corner box didn't say the way, or said a wrong one
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadGameModules, GAME_PAGE } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';

const game = loadGameModules().modules, { OLD_HELMET } = game['app/game/old-helmet.js'], page = fs.readFileSync(GAME_PAGE, 'utf8');
const world = await createWorld({ game, keys: ['newisland'], startArea: 'newisland' }), A = world.get('newisland');
const code = page.slice(page.indexOf('function townHuntWay() {'), page.indexOf('function mainlandStep() {'));
const box = (p, task, list = [], areaKey = 'newisland') => new Function('areaKey', 'ctrl', 'wayTo', 'wayThere', 'npcs', 'TRAINERS', 'OLD_HELMET', `${code}; return stepWay(${JSON.stringify(task)});`)(areaKey, { pos: p }, (q) => `${q.x},${q.z}`, (q) => q.name, { list }, [], OLD_HELMET);
const jump = (x, z) => A.jumps.flatMap((j) => [j, { a: j.b, b: j.a }]).find((j) => Math.hypot(j.a.x - x, j.a.z - z) < 2);

test('the captain\'s old helmet: the corner box leads to the pirates by turtle and boat, and then to their chest', () => {
  const task = 'Pirates · Marauders 0/15, Cutthroats 0/10', names = []; let p = { x: 61, y: 2, z: 236 };
  for (let i = 0; i < 3; i++) { const m = box(p, task).match(/^ · first to (.*), (\d+),(-?\d+)$/); assert.ok(m, box(p, task)); const j = jump(+m[2], +m[3]); assert.ok(j, m[1]); names.push(m[1]); p = j.b; }
  assert.deepEqual(names, ['the giant turtle, on the north shore', 'the turtle ferry', 'the boat to Pirate Island']);
  assert.equal(box(p, task), '', 'among the pirates'); assert.equal(box({ x: 420, y: 2, z: 230 }, task), '', 'at the south end too');
  const chest = "Next: open the pirates' chest"; assert.equal(box({ x: 420, y: 2, z: 230 }, chest), ', 433.5,92.5'); assert.equal(box({ x: 434, y: 2, z: 95 }, chest), '', 'in front of it');
  assert.equal(box({ x: 0, y: 2, z: 0 }, task, [], 'lootalulu'), '');
});

test('down in a cave the corner box sends you up first, not through the rock', () => {
  const list = [{ name: 'Grizzly Adams', x: 5, z: -165 }, { name: 'Harbourmaster Tobias', x: -84, z: 265 }], task = 'Next: back to Grizzly Adams';
  assert.equal(box({ x: -20, y: -37, z: -110 }, task, list), ', up out of this cave first'); assert.equal(box({ x: -20, y: 5, z: -110 }, task, list), ', Grizzly Adams');
  assert.equal(box({ x: 29, y: -40, z: 108 }, task, list.slice(1), 'lootalulu'), ' on Kyra, up out of this cave first'); assert.equal(box({ x: 29, y: 40, z: 108 }, task, list.slice(1), 'lootalulu'), ' on Kyra, by ship from the harbour, Harbourmaster Tobias');
});

test('L241: past the stairs of the dragons\' cave you come out under its mouth too, and nobody who comes down is thrown out again', async () => {
  const W = await createWorld({ game, keys: ['newisland', 'lootalulu'], startArea: 'newisland' });
  const code = page.slice(page.indexOf('function updateCaveWays() {'), page.indexOf('\n}\n', page.indexOf('function updateCaveWays() {')) + 2);
  const step = (w, pos, under) => { const went = []; new Function('caveWays', 'ctrl', 'health', 'warnDeadly', 'wayOpen', 'swapWayModel', 'world', 'travelWay', `${code}; updateCaveWays();`)([w], { pos }, {}, () => {}, () => false, () => {}, { isUnder: () => under }, (q, down) => went.push(down)); return went; };
  let far = 0;
  for (const key of ['newisland', 'lootalulu']) for (const { a, b, link } of W.get(key).meta.caveWays) {
    if (a[3] !== 410 || !b) continue;
    const w = { a: { x: a[0], z: a[1], y: a[2] }, b: { x: b[0], z: b[1], y: b[2], id: 1384, yaw: 0 }, def: { way: 'walk' }, cool: 0 }, under = { x: a[0], y: a[2] - 3, z: a[1] };
    const goesOn = Math.hypot(a[0] - b[0], a[1] - b[1]) > 8; far += goesOn;
    assert.equal(step(w, under, true).length, goesOn ? 1 : 0, link); assert.deepEqual(step(w, under, false), [], 'on the hill outside');
    for (let k = 0; k < 8; k++) assert.deepEqual(step(w, { x: b[0] + Math.sin(k) * 2.5, y: b[2] + 0.4, z: b[1] + Math.cos(k) * 2.5 }, true), [], `${link}: at the foot of the stairs`);
  }
  assert.ok(far >= 8);
  const L = A.meta.caveWays.find((c) => c.link === 'ni-dragon-lair'), end = { x: -362.6, y: 19, z: 190.3 }, out = { x: -356.7, y: 21.9, z: 190 };   // where three players stood, and where they come out
  assert.deepEqual(step({ a: { x: L.a[0], z: L.a[1], y: L.a[2] }, b: { x: L.b[0], z: L.b[1], y: L.b[2], id: 1384, yaw: 0 }, def: { way: 'walk' }, cool: 0 }, end, true), [false]);
  assert.ok(W.way('newisland', end, out), 'the server lets you'); assert.ok(!W.way('newisland', out, end), 'up only');
  assert.ok(!W.way('newisland', { x: -395, y: 1, z: 189 }, out), 'not from among the dragon lords');
});
