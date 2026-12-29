// the missions from level 25 on, one after the other: from wherever a save stands, each comes exactly once, and the counts stay
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { KillingInTheNameOf, MISSIONS } = loadGameModules().modules['app/game/kitno.js'];
const old = { cyclops: 12 };   // the sixth mission before v0.7.527: 30 cyclopes and a demon
const saves = {
  'the fifth just done': { m: 5, active: false, count: {} },
  'half the tarantulas': { m: 5, active: true, on: 'tarantula', count: { tarantula: 11, carrionworm: 10 } },
  'half the cyclopes': { m: 6, active: true, on: 'cyclops', count: { cyclopscave: 9 }, did: ['tarantula'] },
  'the cyclopes done, not handed in': { m: 6, active: true, on: 'cyclops', count: { cyclopscave: 20 }, did: ['tarantula'] },
  'on the old sixth': { m: 5, active: true, count: old },
  'all six of old': { m: 6, active: false, count: {} },
  'on the demon, before there were wyrms': { m: 7, active: true, on: 'demon', count: {}, did: ['tarantula', 'cyclops'] },
  'all of v0.7.527': { m: 8, active: false, count: {}, did: ['tarantula', 'cyclops', 'demon'] },
};
const later = MISSIONS.filter((m) => m.lvl).map((m) => m.id);

for (const [name, s] of Object.entries(saves)) test(`from "${name}" to the end, each mission once`, () => {
  const k = new KillingInTheNameOf(); k.s = structuredClone(s); k.level = () => 100;
  const before = structuredClone(k.s.count), wasOn = s.active; k.mission; assert.deepEqual(k.s.count, before, 'the count stays');
  const had = new Set(later.filter((id) => k.has(id))), got = [];
  for (let n = 0; k.mission && n < 20; n++) {
    const id = k.mission.id;
    if (!k.s.active) { k.talk('mission'); k.talk('yes'); assert.ok(k.s.active, id); }
    for (const [prey, many] of k.mission.kill) k.s.count[prey] = Math.max(many, k.s.count[prey] || 0);
    assert.ok(k.done(), id); const r = k.talk('yes').reward; assert.ok(r?.exp > 0, id); got.push(n === 0 && wasOn && !s.on ? 'demon' : id);
  }
  assert.equal(k.mission, null); assert.equal(k.s.m, k.missionCount, 'the Quest Log counts to the end');
  assert.deepEqual([...had, ...got].sort(), [...later].sort(), 'none missing, none twice');
});
