// The heads on the wall (L222): what DECOR_HANG says about a trophy is about one that exists, and the bone it names is there and holds the whole head.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8');
const HANG = vm.runInNewContext('(' + page.match(/var DECOR_HANG = (\{[\s\S]*?\n\});/)[1] + ')');

test('each trophy with a way of its own to hang is a trophy, and fits its plaque', () => {
  const list = vm.runInNewContext(page.match(/var DECOR_TROPHIES = (\[[\s\S]*?\n\]);/)[1]).map((T) => T[1]);
  for (const [name, H] of Object.entries(HANG)) {
    assert.ok(list.includes(name), name);
    assert.ok((H.size || 0.55) >= 0.5 && (H.size || 0.55) <= 0.82, `${name} is as wide as its plaque or less`);
  }
});

test('a dragon hangs there with its whole head, not only the snout', () => {
  const b = fs.readFileSync(new URL('./assets/creatures/dragon.glb', 'file://' + GAME_PAGE)), { nodes } = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  const under = (n) => [n.name, ...(n.children || []).flatMap((i) => under(nodes[i]))];
  assert.ok(!nodes.some((n) => /head/i.test(n.name || '')), 'no bone is called head, so the trophy has to say which it is');
  for (const name of ['Dragon', 'Wyrm']) {
    const top = nodes.find((n) => n.name === HANG[name].bone); assert.ok(top, name);
    const has = under(top);
    // 030: horns and ears, 029: eyes, 028: snout, jaw and beard. Not 002, the chest with the legs and wings
    for (const n of ['Bone_030', 'Bone_029', 'Bone_028', 'Bone_027']) assert.ok(has.includes(n), `${name}: ${n}`);
    assert.ok(!has.includes('Bone_002'), name);
  }
});
