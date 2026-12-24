// L33: the thumb button of the mouse, where you wake up in single player, and Cipfried's Yes and No.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadGameModules } from '../shared/game-modules.mjs';

const page = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const { modules } = loadGameModules();

test('no mouse button does two things, and an old save lets go of the double one', () => {
  const { DEFAULT_BINDINGS } = modules['app/input/input.js'], from = page.indexOf('// layout v6:'), code = page.slice(from, page.indexOf('\n      }\n    } catch', from));
  const mouse = Object.values(DEFAULT_BINDINGS).flat().filter((c) => /^Mouse/.test(c));
  assert.equal(new Set(mouse).size, mouse.length);
  assert.ok(DEFAULT_BINDINGS.dodge.includes('Mouse3')); assert.deepEqual([...DEFAULT_BINDINGS.ping], ['KeyP', 'Mouse4']);
  const load = (bindings) => { const me = { data: { bindings: structuredClone(bindings) } }; new Function('saved', code).call(me, { layoutV: 5 }); return me.data.bindings; };
  assert.deepEqual(load({ dodge: ['KeyQ', 'Mouse3'], ping: ['KeyP', 'Mouse3', 'Mouse4'] }).ping, ['KeyP', 'Mouse4']);
  assert.deepEqual(load({ dodge: ['KeyQ', 'Mouse3'], ping: ['Mouse3'] }).ping, ['Mouse4']);
  assert.deepEqual(load({ dodge: ['KeyQ'], ping: ['KeyP', 'Mouse3'] }).ping, ['KeyP', 'Mouse3'], 'a button of its own stays');
  assert.deepEqual(load({ dodge: ['KeyQ', 'Mouse3'], heavy: ['Mouse4'], ping: ['KeyP', 'Mouse3'] }).ping, ['KeyP'], 'and nothing else loses one');
});

test('every line of the controller list has a name', () => {
  const { PAD_LAYOUTS, ACTION_LABELS } = modules['app/input/input.js'], line = page.split('\n').find((l) => l.includes('const layout = Object.entries(padLayout())'));
  const social = new Function(`return ${page.slice(page.indexOf('const SOCIAL_LABEL = ') + 21, page.indexOf('};', page.indexOf('const SOCIAL_LABEL = ')) + 1)}`)();
  for (const [name, L] of Object.entries(PAD_LAYOUTS)) {
    for (const dev of [false, true]) {
      const html = new Function('padLayout', 'SOCIAL_LABEL', 'ACTION_LABELS', 'document', `${line}\nreturn layout;`)(() => L, social, ACTION_LABELS, { body: { classList: { contains: () => dev } } });
      assert.ok(html.includes('<tr>')); assert.doesNotMatch(html, /undefined/, name);
      assert.equal(/test equipment/.test(html), dev && name === 'classic', 'only the developer window has the testing buttons');
    }
  }
});

test('single player: you come back to the very spot, under a roof too, and to the start when it is gone', () => {
  const { resumeSpot } = modules['app/game/zones.js'], roof = { min: [-3, 13, -3], max: [3, 13.3, 3] };
  const world = (boxes, h = 10) => ({ terrain: {}, terrainHeight: () => h, surfaceAt: () => ({ h, slope: 0 }), nearRect: () => boxes });
  assert.deepEqual(resumeSpot(world([roof]), { x: 1, y: 10, z: 2, facing: 1.5 }, 'lootalulu'), { x: 1, y: 10, z: 2, facing: 1.5 });
  const near = resumeSpot(world([{ min: [0.5, 10, 1.5], max: [1.5, 12, 2.5] }]), { x: 1, y: 10, z: 2 }, 'lootalulu');
  assert.ok(Math.hypot(near.x - 1, near.z - 2) < 2, 'something stands there now: next to it');
  assert.equal(resumeSpot(world([], 3), { x: 1, y: 10, z: 2 }, 'lootalulu'), null, 'a floor that is gone');
});

test('Cipfried shows Yes and No only when he has asked something', () => {
  assert.equal(modules['app/data/npcs.js'].NPCS.Cipfried.answerOnlyWhenAsked, true);
});
