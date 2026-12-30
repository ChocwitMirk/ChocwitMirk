// L219: somebody comes back after a week: what happened meanwhile is told once they can see the place, and the corner box says the way
// for the steps that had none (the trainers' trial, Settler's Isle, Quill from Kyra).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8'), cut = (a, b) => page.slice(page.indexOf(a), page.indexOf(b, page.indexOf(a)));

test('what happened while you were away waits until you can see the place', () => {
  const code = cut('  toastIn(msg, secs) {', '  toast(msg, secs = 2) {'), said = []; let see = false, now = 0, tick = null;
  const H = vm.runInNewContext(`(class { ${code} })`, { performance: { now: () => now }, setInterval: (f) => { tick = f; return 1; }, clearInterval: () => { tick = null; } }), h = new H();
  h.toast = (m, s) => said.push([m, s]); h.seeing = () => see;
  h.toastIn('killed', 8); h.toastIn('slept', 5); tick(); tick(); tick(); tick(); assert.deepEqual(said, [], 'the title screen, then the map that is still loading');
  see = true; tick(); tick(); assert.deepEqual(said, []); tick(); assert.deepEqual(said, [['killed', 8], ['slept', 5]]); assert.equal(tick, null);
  h.toastIn('at once', 3); assert.equal(said.length, 3, 'in the game nothing waits');
  see = false; h.toastIn('old', 3); now = 4e5; see = true; tick(); tick(); tick(); assert.equal(said.length, 3, 'from an evening long ago');
  assert.match(page, /m\.kind === 'warn' \|\| m\.kind === 'note' \|\| asked\) this\.ctx\.toast\([^;]*, true\);/);
  assert.match(page, /toast: \(m, t, wait\) => \(wait \? hud\.toastIn\(m, t\) : hud\.toast\(m, t\)\),/);
});

test('a week is seven days, not 168 hours, alone and online', () => {
  const src = fs.readFileSync(new URL('../src/sleepers.mjs', import.meta.url), 'utf8'), line = (t, head) => t.slice(t.indexOf(head), t.indexOf('\n', t.indexOf(head)));
  for (const [t, hours] of [[page, 'const hWords = '], [src, 'const words = ']]) {
    const f = vm.runInNewContext(`${line(t, hours)}\n${line(t, 'const awayWords = ')}\nawayWords`);
    assert.equal(f(7 * 1440 + 3), '7 days'); assert.equal(f(1500), '25 h'); assert.equal(f(90), '1 h 30 min'); assert.equal(f(2880), '2 days');
  }
});

const TR = [['lootalulu', 'Brokk', [39, -75]], ['lootalulu', 'Corvin', [-309, 4]], ['lootalulu', 'Hjalmar', [-289, -180]], ['newisland', 'Anhur', [-252, -17]]].map(([a, n, at], i) => [a, ['the dwarven city', 'Venore', 'Svargrond', 'the pyramid bazaar'][i], n, 0, at, 0]);
const way = (task, { area, x = 0, z = 0, list = [], done = [], camps = [], left = [], counts = {}, crops = 4, hoe = false, seed = 0 }) => new Function('hqState', 'inv', 'crops', 'ONLINE', 'seedToPlant', 'ctrl', 'npcs', 'areaKey', 'TRAINERS', 'wayTo', 'trainState', 'trialRoundDone', 'hqCampsLeft', 'hqTasksLeft', 'hqTaskCounts', 'HQ_LIGHT', 'kitno',
  `${cut('const ROUND_MOUNTAIN = ', 'function mainlandStep() {')}; return stepWay(${JSON.stringify(task)});`)(() => ({ step: 5 }), { bagIndex: () => (hoe ? 0 : -1) }, { world: { list: () => [] } }, false, () => seed, { pos: { x, y: 5, z } }, { list }, area, TR, (p) => `${Math.round(Math.hypot(p.x - x, p.z - z))} m`,
  () => ({}), (t, n) => done.includes(n), () => [...camps], () => left, () => ({ crops, ...counts }), { x: 30, z: -35 }, { prey: () => '' });

test('the trainers\' trial: the nearest yard that is left', () => {
  const T = "Trainers' trial · 1/4 yards", at = { area: 'lootalulu', x: 27, z: -60 };
  assert.equal(way(T, at), ' · the dwarven city, here'); assert.equal(way(T, { ...at, done: ['Brokk'] }), ' · Venore, 342 m');
  assert.equal(way(T, { ...at, done: ['Brokk', 'Corvin'] }), ' · Svargrond, by the boat north-east of Venore'); assert.equal(way(T, { ...at, done: ['Brokk', 'Corvin', 'Hjalmar'] }), ' · the rest on Kyra');
  assert.equal(way(T, { area: 'newisland', x: -252, z: 83, done: ['Brokk'] }), ' · the pyramid bazaar, 100 m'); assert.equal(way(T, { area: 'newisland', done: ['Anhur'] }), ' · the rest on Lootalulu');
  assert.equal(way(T, { ...at, z: -75, done: TR.map((q) => q[2]) }), ' · back to Brokk, 12 m'); assert.equal(way(T, { area: 'homestead', done: TR.map((q) => q[2]) }), ' · back to any trainer');
});

test('Settler\'s Isle: which camp, the lighthouse, what is still to build, and who sails you there', () => {
  const area = 'homestead', camps = [['s', "the smugglers' camp", [], 38, 28], ['b', 'the bear den', [], -27, -27]];
  assert.equal(way('Clear the island · 1/3 camps', { area, camps }), ' · the bear den, 38 m'); assert.equal(way('Clear the island · 1/3 camps', { area, camps, x: 38, z: 25 }), " · the smugglers' camp, here");
  assert.equal(way('Next: light the old lighthouse', { area }), ', 46 m'); assert.equal(way('Next: light the old lighthouse', { area, x: 30, z: -30 }), '');
  assert.equal(way('Next: build and farm on your island', { area, left: [['walls', 'walls', 3]], counts: { walls: 1 } }), ' · walls 1/3');
  // L234: the field needs a hoe and seeds, and they are sold an island away
  const farm = { left: [['crops', 'crops planted', 4]], crops: 0 }, F = 'Next: build and farm on your island', john = { name: 'Farmer John', x: 20, z: -60 };
  assert.equal(way(F, { area, ...farm }), ' · crops planted 0/4. Farmer John on Lootalulu sells a hoe and seeds'); assert.equal(way(F, { area, ...farm, hoe: true }), ' · crops planted 0/4. Farmer John on Lootalulu sells seeds');
  assert.equal(way(F, { area, ...farm, hoe: true, seed: 7732 }), ' · crops planted 0/4, in the field 31 m'); assert.equal(way(F, { area, ...farm, hoe: true, seed: 7732, x: 28, z: 10 }), ' · crops planted 0/4');
  assert.equal(way(F, { area: 'lootalulu', x: 20, z: -20, ...farm, list: [{ name: 'Harbourmaster Tobias', x: -84, z: 268 }, john] }), ', first a hoe and seeds from Farmer John, 40 m');
  assert.equal(way(F, { area: 'newisland', ...farm, seed: 7732, list: [{ name: 'First Mate Gully', x: 0, z: 9 }] }), ', first a hoe from Farmer John on Lootalulu, by ship from the harbour, 9 m');
  assert.equal(way('Next: talk to Old Hester', { area, list: [{ name: 'Old Hester', x: 0, z: 11 }] }), ', 11 m');
  const tobias = { name: 'Harbourmaster Tobias', x: -84, z: 268 }, gully = { name: 'First Mate Gully', x: 0, z: 9 };
  assert.equal(way('Next: build and farm on your island', { area: 'lootalulu', x: -84, z: 200, list: [tobias] }), ', sail with Harbourmaster Tobias, 68 m');
  assert.equal(way('Next: talk to Old Hester', { area: 'newisland', list: [gully] }), ', sail with First Mate Gully, 9 m'); assert.equal(way('Next: talk to Old Hester', { area: 'newisland' }), '', 'the first moment nobody is there yet');
  assert.equal(way('Next: talk to Registrar Quill', { area: 'newisland', list: [gully] }), ' on Lootalulu, by ship from the harbour, 9 m');
  assert.equal(way('Next: get your gold from a banker', { area: 'lootalulu', x: 27, z: -60, list: [{ name: 'Naji', x: 27, z: -50 }] }), ', 10 m');
});
