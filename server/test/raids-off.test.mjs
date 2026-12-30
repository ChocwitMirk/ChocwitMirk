// P6 (CM, 2026-12-29: "lets disable raids for now"): with the switch off no raid starts, one that was due takes nothing, and nothing in the game promises one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGameModules } from '../shared/game-modules.mjs';
import { ISLE } from './settled.mjs';

const game = loadGameModules().modules, { Raids, RAID_CONFIG } = game['app/game/raids.js'];
const settled = { data: { leftTutorial: true, chest: [2400], chestStack: {} }, L: { homeQuest: { step: 6 } } };

/** the game's own raid clock at home on Settler's Isle, level 50, on the unluckiest day there is */
function alone(s) {
  const did = { warned: 0, live: 0, quenched: 0, reports: [] }, R = Object.create(Raids.prototype);
  Object.assign(R, {
    ctx: { solo: true, inv: { ...settled, putAway() {} }, creatures: { list: [] }, build: { quench: () => { did.quenched++; } }, area: () => ISLE, level: () => 50, toast() {}, banner: (p) => { did.banner = p; }, report: (r) => did.reports.push(r) },
    s: { home: ISLE, lastRaidPlay: -1e9, pending: null, reports: [], done: [], ...s }, live: null, _t: 5, save() {},
    property: () => ({ pieces: [1, 2, 3], animals: [], chest: [1] }), pick: () => 'goblin', warnHome() { did.warned++; }, startLive() { did.live++; }, resolveOffscreen() { did.live++; },
  });
  return { R, did, step() { const { random } = Math; Math.random = () => 0; try { R.update(1); } finally { Math.random = random; } } };
}
const switched = (on, fn) => { const was = RAID_CONFIG.on; RAID_CONFIG.on = on; try { return fn(); } finally { RAID_CONFIG.on = was; } };

test('single player: none starts while raids are off, and they are back with the switch', () => {
  switched(false, () => { const g = alone(); g.step(); assert.equal(g.did.warned, 0); assert.equal(g.R.debugStart('goblin'), 'Raids are switched off'); assert.equal(g.R.s.pending, null); });
  switched(true, () => { const g = alone(); g.step(); assert.equal(g.did.warned, 1); });
});

test('single player: a raid that was due in the save never comes and takes nothing', () => {
  for (const away of [false, true]) for (const at of [Date.now() - 5000, Date.now() + 60000]) switched(false, () => {
    const g = alone({ pending: { id: 'x', type: 'goblin', area: ISLE, at, away, resolved: false } }); g.step();
    assert.deepEqual([g.R.s.pending, g.did.live, g.did.banner, g.did.reports.length], [null, 0, null, 0]);
  });
});

test('single player: closed in the middle of a raid, the fires go out and the report still comes', () => {
  switched(false, () => {
    const g = alone({ pending: { id: 'x', type: 'fire', area: ISLE, at: 0, resolved: true, live: true, so: { id: 'x', stolen: [], unseen: true } } }); g.step(); g.step();
    assert.deepEqual([g.R.s.pending, g.did.quenched, g.did.reports.map((r) => r.id), g.did.live], [null, 1, ['x'], 0]);
  });
});

test('what people say, what things are for and how building works speak of raids only while they are on (P8)', () => {
  const said = [], seen = new Set(), look = (v) => { if (typeof v === 'string') said.push(v); else if (v && typeof v === 'object' && !seen.has(v)) { seen.add(v); Object.values(v).forEach(look); } };
  look(game['app/data/npcs.js'].NPCS); look(game['app/game/inventory.js'].CATALOG.map((i) => i.desc));
  const { buildGuide } = game['app/game/build.js']; said.push(buildGuide(null), buildGuide((k) => k));
  assert.ok(said.length > 1000);
  const found = said.filter((x) => /\braid(s|ers?|ed|ing)?\b/i.test(x));
  if (game['app/data/switches.js'].RAIDS_ON) assert.ok(found.length >= 3); else assert.deepEqual(found, []);
});

// online: test/raids.test.mjs, at the end
