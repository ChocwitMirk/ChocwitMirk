// Single player: hours with the page standing still (phone locked, laptop shut) rest you as closing the game does, once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules } = loadGameModules();
const main = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');

function setup({ online = false, bed = false } = {}) {
  const code = main.match(/const FROZEN_MS = [\s\S]*?\nfunction restFor\(r, away\) \{\n/)[0].replace(/function restFor[\s\S]*$/, '');
  const at = { now: 1e12 }, rests = [], stamT = {}, sleepState = { on: false };
  const thawed = new Function('Date', 'stamT', 'ONLINE', 'sleepState', 'restFor', 'nearBed', code + '\nreturn thawed;')({ now: () => at.now }, stamT, online, sleepState, (r, away) => rests.push([r.bed, Math.round(away)]), () => (bed ? {} : null));
  thawed();
  return { rests, sleepState, after(minutes) { at.now += minutes * 60000; thawed(); } };
}
test('eight hours locked are eight hours of rest, once', () => {
  const p = setup({ bed: true });
  p.after(1 / 60); p.after(1); p.after(480); p.after(1 / 60);
  assert.deepEqual(p.rests, [[true, 480]]);
});
test('not online, where the server counts, and not while asleep, when waking up counts it', () => {
  const o = setup({ online: true }); o.after(480); assert.deepEqual(o.rests, []);
  const s = setup(); s.sleepState.on = true; s.after(480); s.sleepState.on = false; s.after(1 / 60); assert.deepEqual(s.rests, []);
});
test('Zombie Survival: leaving in the break after a round counts that round', () => {
  const { ZombieMatch } = modules['app/game/zombies.js'];
  const play = (round, best, reason) => { const z = new ZombieMatch({ toast() {} }); z.start(); Object.assign(z.m, { round, best }); return z.stop(reason).rounds; };
  assert.equal(play(3, 3, 'quit'), 3); assert.equal(play(4, 3, 'down'), 3); assert.equal(play(0, 0, 'quit'), 0);
});
