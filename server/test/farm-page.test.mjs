// L53: the farming prompts of the game page: a plot says why it has no button, a stone beside a ripe plant doesn't take the
// harvest's button, and the first time you hold a hoe it says how a field works.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8');
/** the text of a function that stands at the start of a line in the page's main script */
const code = (name) => { const i = page.indexOf(`\nfunction ${name}(`); assert.ok(i > 0, name); return page.slice(i, page.indexOf('\n}\n', i) + 3); };
/** the page's functions, with stand-ins for what they ask */
const run = (names, given, out) => new Function(...Object.keys(given), names.map(code).join('') + `return ${out};`)(...Object.values(given));

const P = { x: 0, y: 0, z: 0 }, rat = (more) => ({ x: 3, z: 4, aggro: true, ...more });
function plot({ hp = 100, list = [], context = { label: 'Plant a carrot' } } = {}) {
  return run(['inTrouble', 'plotNote'], { heldTool: { it: null }, creatures: { list }, health: { hp, max: 100 }, farmContext: () => context }, 'plotNote')(P);
}

test('a plot says why it has no button', () => {
  assert.equal(plot(), '');
  assert.equal(plot({ hp: 50 }), '');
  assert.match(plot({ hp: 49 }), /hurt/);
  assert.match(plot({ list: [rat()] }), /enemies near/);
  assert.match(plot({ hp: 10, list: [rat()] }), /enemies near/, 'they come first');
  for (const r of [rat({ aggro: false }), rat({ dead: true }), rat({ friend: true }), rat({ x: 9 })]) assert.equal(plot({ list: [r] }), '');
  assert.equal(plot({ hp: 10, context: null }), '', 'nothing to do there, nothing to say');
});

test('a ripe plant has the button before a stone beside it, but not in a fight', () => {
  const all = code('interaction');
  const at = (s) => { const i = all.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('fc.harvest && !inTrouble(P)') < at('nearGatherable(P)'));
  assert.ok(at('if (inTrouble(P)) return null;') < at('{ const fc = farmContext(P); if (fc) return fc; }'));
  const given = { crops: { ahead: () => ({ crop: 1 }), ripe: () => true, label: () => 'Carrot' }, ctrl: { facing: 0 }, CROPS: { 1: { name: 'carrot' } }, canWater: () => null };
  assert.equal(run(['farmContext'], given, 'farmContext')(P).harvest, true);
  assert.ok(!run(['farmContext'], { ...given, crops: { ...given.crops, ripe: () => false } }, 'farmContext')(P).harvest, 'one that still grows leaves the stone its button');
});

test('the first hoe explains a field, the next one only the gold squares', () => {
  const said = [], tips = {};
  const hold = run(['holdTool', 'putToolAway', 'toolLine'], { toolSaid: {}, heldTool: { it: null, kind: null, marks: [] }, catchNet: {}, fishing: {}, updateGear() {}, hud: { toast: (m) => said.push(m) },
    FT: { toolName: (_, k) => k }, inv: {}, attackKeyName: () => 'LMB', seenTip: (k) => { const was = tips[k]; tips[k] = true; return !!was; } }, 'holdTool');
  const hoe = { id: 2552, name: 'hoe' }, axe = { id: 2386, name: 'axe' };
  hold(axe, 'axe'); hold(hoe, 'hoe'); hold(hoe, 'hoe'); hold(hoe, 'hoe');
  assert.match(said[0], /chop/);
  assert.match(said[1], /How a field works: .*plant.*water.*harvest/);
  assert.match(said[2], /gold squares/);
  assert.equal(said.length, 3);
  for (let i = 0; i < 4; i++) hold(hoe, 'hoe');
  assert.match(said[3], /gold squares/);
  assert.equal(said[4], 'hoe in hand.', 'M24: explained twice, then only its name');
});

test('a dry plant is watered with its own button, when you carry a can with water in it that reaches (M29)', () => {
  const said = [], p = { id: 'a', x: 0, z: 1, crop: 1 }, make = ({ label = 'carrot · 1 h to go · needs water', can = 5, slot = 3, at = { x: 0, z: 1 }, tier = 0 } = {}) => run(['farmContext', 'canWater'], {
    crops: { ahead: () => p, ripe: () => false, label: () => label, can }, ctrl: { facing: 0 }, CROPS: { 1: { name: 'carrot' } }, inv: { L: {}, bagIndex: () => slot }, itemById: (id) => ({ id }),
    FT: { FARM_TOOLS: { can: { item: 7734 } }, toolState: () => ({ t: tier }), bonus: () => 0 }, aheadPoint: () => at, toolCells: () => [{ x: 5, z: 5 }], plotId: (x, z) => (x === 5 ? 'b' : 'a'),
    useWateringCan: (it) => { said.push(it.id); return 'Watered'; }, hud: { toast: (m) => said.push(m) } }, 'farmContext')(P);
  const c = make(); assert.equal(c.label, 'Water the carrot · 1 h to go'); c.run(); assert.deepEqual(said, [7734, 'Watered']);
  for (const no of [{ label: 'carrot · 1 h to go' }, { can: 0 }, { slot: -1 }, { at: { x: 0, z: 3 } }, { tier: 1 }]) assert.doesNotMatch(make(no).label, /^Water/, JSON.stringify(no));
});

test('using seeds plants them at an empty plot, and elsewhere says how (M29)', () => {
  const use = (p) => { let planted = 0; const plotBeside = () => null, crops = { ahead: () => p, lastSeed: 1 }; const text = run(['useItem'], { health: {}, MIXED_SEEDS: 7732, crops, plotBeside, ctrl: { pos: P }, farmContext: () => ({ run: () => planted++ }) }, 'useItem')(0, { id: 7732 }); return [text, planted, crops.lastSeed]; };
  assert.deepEqual(use({ crop: 0 }), [null, 1, 7732]);
  assert.match(use(null)[0], /Dig a farm plot/); assert.equal(use({ crop: 4 })[1], 0);
});

test('with no plot in front of you the button takes the only one beside you, and you turn to it (F142)', () => {
  const at = (plots, facing = 0) => {
    const ctrl = { pos: P, facing }, used = [];
    const hit = (f) => plots.find((p) => Math.abs(p.x - P.x - Math.sin(f) * 0.9) <= 0.5 && Math.abs(p.z - P.z - Math.cos(f) * 0.9) <= 0.5) || null;
    const crops = { area: 'a', now: () => 0, ahead: (_, f) => hit(f), world: { list: () => plots } };
    const c = run(['besideContext', 'plotBeside'], { crops, ctrl, facePlot: (p) => { ctrl.facing = Math.atan2(p.x - P.x, p.z - P.z); }, farmContext: () => { const p = hit(ctrl.facing); return p && { label: p.id, run: () => used.push([p.id, ctrl.facing]) }; } }, 'besideContext')(P);
    const before = ctrl.facing; c?.run(); return [c && c.label, before, used[0]];
  };
  const p = (id, dx, dz) => ({ id, x: P.x + dx, z: P.z + dz });
  assert.deepEqual(at([p('left', 1.2, 0)]), ['left', 0, ['left', Math.PI / 2]], 'you turn only when you use it');
  assert.deepEqual(at([p('behind', 0, -1)]), ['behind', 0, ['behind', Math.PI]]);
  assert.equal(at([p('left', 1.2, 0), p('right', -1.2, 0)])[0], null, 'which one of two?');
  assert.equal(at([p('left', 1.2, 0), p('ahead', 0, 1)])[0], null, 'the one ahead has its own button');
  assert.equal(at([p('far', 1.6, 0)])[0], null);
  assert.match(code('interaction'), /return besideContext\(P\);\s*}\s*$/, 'it takes the button from nothing else');
});

test('the watering can from the backpack turns to the plot beside you only when it would pour on nothing (F142)', () => {
  const turned = (plots, wet = false) => { let n = 0; run(['turnToWater'], { plotBeside: () => plots[0], aheadPoint: (d) => ({ x: 0, z: d }), ctrl: { pos: { x: 0, y: 0, z: 0 } }, world: { waterAt: () => (wet ? 1 : null), terrainHeight: () => 0 },
    crops: { area: 'a', now: () => 0, world: { list: () => plots } }, facePlot: () => n++ }, 'turnToWater')(); return n; };
  assert.equal(turned([{ x: 0, z: -1.2 }]), 1);
  assert.equal(turned([{ x: 0, z: -1.2 }], true), 0, 'at the water you fill it');
  assert.equal(turned([{ x: 0, z: -1.2 }, { x: 0, z: 2 }]), 0, 'it already pours on another');
});

test('a tool used on a plot swings toward it, not where the camera looks (F142)', () => {
  const played = [];
  run(['swingTool'], { hero: { rig: { clear() {}, attach() {} } }, toolArt: () => null, toolTier: () => 0, net: null, MOVES: { chop: { id: 'chop' } }, combat: { play: (m) => played.push(m) }, updateGear() {}, setTimeout: () => 0, clearTimeout() {} }, 'swingTool')({ name: 'can' });
  assert.equal(played[0].stay, true);
  assert.ok(page.includes('const want = move.stay ? ctrl.facing : intendedYaw();'));
});
