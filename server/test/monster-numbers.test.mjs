// Every number in the monster files is a number: "--130" made a Quara Hydromancer Scout's ice blast hit for nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';

const { MONSTERS } = loadGameModules().modules['app/data/monsters.js'];
test('attacks and defenses hold numbers, not text', () => {
  const wrong = [];
  for (const [kind, m] of Object.entries(MONSTERS)) for (const a of [...(m.attacks || []), ...(m.defenses || [])])
    for (const f of ['min', 'max', 'skill', 'attack', 'range', 'radius', 'length', 'chance', 'interval'])
      if (a[f] != null && !Number.isFinite(a[f])) wrong.push(`${kind} ${a.name} ${f}: ${JSON.stringify(a[f])}`);
  assert.deepEqual(wrong, []);
});
