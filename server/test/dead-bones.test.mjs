// Some bodies rot down to the skeleton of a human, posed bone by bone like the body. That only works for a model with the same bones: a dead dragon
// lay there as a giant human skeleton. A type whose model is built otherwise says `bleach: true` and keeps its own skin until it crumbles away.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';

const dir = new URL('../../games/looting-legends-playtest/assets/creatures/', import.meta.url);
const bonesOf = (file) => {
  const b = fs.readFileSync(new URL(file + '.glb', dir)), J = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  return new Set((J.skins || []).flatMap((s) => s.joints.map((i) => J.nodes[i].name)));
};

test('only creatures built like a human leave a human skeleton', () => {
  const { CREATURE_TYPES } = loadGameModules().modules['app/data/creature-types.js'], human = bonesOf('skeleton'), wrong = [];
  for (const [kind, T] of Object.entries(CREATURE_TYPES)) {
    if (!T.file || !fs.existsSync(new URL(T.file + '.glb', dir)) || T.bleach || T.size?.w || ['spider', 'rabbit'].includes(T.file)) continue;      // the rule in CreatureSystem._updateDead
    const same = [...bonesOf(T.file)].filter((n) => human.has(n)).length;
    if (same < 15) wrong.push(`${kind} (${same} bones of ${human.size})`);
  }
  assert.deepEqual(wrong, []);
});
