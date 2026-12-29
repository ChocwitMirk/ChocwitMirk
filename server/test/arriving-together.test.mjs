// L151: an hour as a party again: friends who sail or fall together stand beside each other, creatures are where they went while your map
// loaded, and the ship lets go of you when you come back somewhere else. How it played with three real pages is in handoff/L151.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { createWorld } from '../src/world/index.mjs';
import { roomFor } from '../src/players.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), game = loadGameModules().modules, W = await createWorld({ game });
const between = (from, to) => { const at = page.indexOf(from); assert.ok(at > 0, from); return page.slice(at, page.indexOf(to, at) + to.length); };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('six friends who arrive at one place stand beside each other, on the pier and where they wake up', () => {
  const spots = [];
  for (const area of W.areas.keys()) {
    spots.push([area, W.spawnPoint(area)]);
    for (const t of W.get(area).trips) { const s = W.has(t.to) && t.arrive(); if (s) spots.push([t.to, { ...W.standSpot(t.to, s.x, s.z, { y: s.y }), yaw: s.yaw }]); }
  }
  const T = game['app/game/zones.js'].nearestTemple;
  for (const [area, x, z] of [['lootalulu', -88, 272], ['newisland', 71, 256]]) { const t = T(area, x, z), s = W.standSpot(area, t.x, t.z, { y: t.y, maxR: 5, allowRoof: true }); spots.push([area, { ...s, yaw: t.yaw }]); }
  assert.ok(spots.length > 7);
  for (const [area, p] of spots) {
    const players = new Map(), ctx = { game, world: W, players };
    for (let i = 0; i < 6; i++) {
      const q = roomFor(ctx, {}, area, p);
      if (!i) assert.deepEqual(q, p, 'the first one stands where everybody did');
      assert.ok(flat(q, p) < 3 && Math.abs(q.y - p.y) <= 0.4, `${area}: ${JSON.stringify(q)}`);
      assert.equal(q.yaw, p.yaw);
      assert.equal(!!game['app/game/zones.js'].protectedAt(area, q), !!game['app/game/zones.js'].protectedAt(area, p), 'not out of a temple');
      assert.equal(W.blocked(area, q.x, q.y, q.z), null);
      for (const { pos } of players.values()) assert.ok(flat(pos, q) >= 0.8, `${area}: number ${i + 1} stands in a friend`);
      players.set(i, { area, pos: q });
    }
  }
});

test('nobody makes room for yourself, for somebody on another map or a floor higher, and without room they share the spot', () => {
  const p = { x: 0, y: 0, z: 0, yaw: 1 }, open = { heightAt: () => 0, blocked: () => null, step: () => null }, me = { area: 'a', pos: p };
  const at = (players, world = open) => roomFor({ game, world, players: new Map(players.map((s, i) => [i, s])) }, me, 'a', p);
  assert.equal(at([me]), p);
  assert.equal(at([{ area: 'b', pos: p }]), p);
  assert.equal(at([{ area: 'a', pos: { ...p, y: 3.5 } }]), p);
  const full = [{ area: 'a', pos: p }];
  assert.notEqual(at(full), p);
  for (const no of [{ heightAt: () => -2 }, { heightAt: () => null }, { blocked: () => ({}) }, { step: () => 'wall' }]) assert.equal(at(full, { ...open, ...no }), p, Object.keys(no)[0]);
});

test('while a map loads or you lie dead, the last place of each creature waits, after the word that it is there', () => {
  const g = vm.runInNewContext(`({ ${between('_later(m) {', '\n  }\n')} })`);
  g._later({ t: 'cs', c: [[1, 0]] });      // not connected yet: nothing to wait for
  g.early = [];
  const say = (...ms) => { for (const m of ms) g._later(m); }, got = () => JSON.parse(JSON.stringify(g.early));
  say({ t: 'st', p: [] }, { t: 'cspawn', nid: 1 }, { t: 'cs', c: [[1, 10], [2, 5]], at: 7 }, { t: 'chat' }, { t: 'cspawn', nid: 3 }, { t: 'cs', c: [[1, 11], [3, 1]], at: 8 }, { t: 'cs', c: [[1, 12]], at: 9 });
  assert.deepEqual(got().map((m) => m.t), ['cspawn', 'chat', 'cspawn', 'cs']);
  assert.deepEqual(got()[3].c.sort((a, b) => a[0] - b[0]), [[1, 12], [2, 5], [3, 1]]);
  say({ t: 'area', area: 'b' }, { t: 'cs', c: [[1, 99]] });
  assert.deepEqual(got().slice(-3).map((m) => [m.t, m.c?.length]), [['cs', 3], ['area', undefined], ['cs', 1]], 'another map has creatures of its own');
  for (let i = 0; i < 5000; i++) say({ t: 'cs', c: [[1, i]] });
  assert.equal(g.early.length, 6, 'one line, however long it takes');
  assert.match(page, /if \(!this\.arrived\) \{ this\._later\(m\); return; \}/);
});

test('the line broke at sea: the trip goes on, unless you come back somewhere else', () => {
  const code = between('  const tripOver = (area, p) =>', ';\n');
  const over = (voyage, area, x) => vm.runInNewContext(`${code}\ntripOver(${JSON.stringify(area)}, { x: ${x}, z: 0 })`, { voyage, areaKey: 'island', ctrl: { pos: { x: 0, y: 0, z: 0 } } });
  const sea = { key: 'lootalulu' };
  assert.equal(over(null, 'island', 90), false, 'no trip');
  assert.equal(over(sea, 'island', 0.5), false, 'still on the pier');
  assert.equal(over(sea, 'island', 60), true, 'you died, and woke up far from the ship');
  assert.equal(over(sea, 'lootalulu', 60), false, 'already ashore: updateVoyage ends it');
  assert.equal(over(sea, 'homestead', 0), true, 'moved elsewhere');
  const arrive = between('  net.ctx.arrive = async (w, first) => {', '\n  };\n');
  assert.ok(arrive.indexOf('if (tripOver(w.area, p)) offTheShip(null);') < arrive.indexOf('await goTo(w.area)') && arrive.includes('tripOver('), 'before the place changes');
});

test('killed as the ship docks: no word about the ship over the death screen', async () => {
  const code = between('  { const go = switchArea; switchArea = async (key, ...a) => {', '\n  }; }\n');
  const sail = async (die, answer) => {
    const said = [], c = { goingTo: null, voyage: {}, switchArea: () => 'went', hud: { toast: (m) => said.push(m) }, net: { travel: async () => { if (die) c.voyage = null; return answer; } } };
    vm.runInNewContext(code, c); return [await c.switchArea('lootalulu'), said.join(), ...(c.voyage?.why ? [c.voyage.why] : [])];
  };
  assert.deepEqual(await sail(true, 'No ship here.'), [false, '']);
  assert.deepEqual(await sail(false, 'No ship here.'), [false, 'No ship here.', 'No ship here.'], 'and the ship\'s window keeps the reason (L205)');
  assert.deepEqual(await sail(false, true), [true, '']);
});
