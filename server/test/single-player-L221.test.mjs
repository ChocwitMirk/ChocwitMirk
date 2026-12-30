// L221: bugs in a game of your own, found with saves of v0.7.400 and v0.7.500 and a new game
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8');
const cut = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to, a); assert.ok(a >= 0 && b > a, 'not found any more: ' + from); return page.slice(a, b); };

test('until your own island is in you do not stand on the Home Island', async () => {
  const code = cut('var comingBack = false;', 'function saveSpot()') + cut('async function resumeWhereYouWere() {', '\nsetInterval(saveSpot');
  const wait = cut('let warm = null, warmSaid = false;', '\n// Speed lane');
  const start = (inv, over = {}) => {
    const W = { said: [], warmed: 0, arrive: null };
    const env = { inv, hud: { started: true, loading: (t) => W.said.push(t) }, areaKey: 'island', healthDue: null, healthBack: () => true, prepareArea: async () => {}, resumed: false, renderer: {}, scene: {}, camera: {}, areaGroup: {}, performance,
      AREAS: { island: { name: 'Home Island' }, lootalulu: { name: 'Lootalulu' }, homestead: { name: 'Settler\'s Isle' }, newisland: { name: 'Kyra' } }, Warm: class { constructor() { this.since = performance.now(); this.part = 0; } step() { W.warmed++; return true; } },
      switchArea: (key) => new Promise((res, rej) => { W.arrive = (ok = true) => { if (!ok) return rej(new Error('no map')); env.areaKey = key; res(true); }; }), ...over };
    env.homeArea = new Function('inv', cut('function homeArea()', '   // (Settler') + '\nreturn homeArea;')(inv);
    const F = new Function('env', `with (env) { ${code}\n${wait}\nreturn { go: resumeWhereYouWere, away: () => stillAway(), warmed: () => warmed({}) }; }`)(env);
    return Object.assign(W, F, { env });
  };
  const a = start({ data: { leftTutorial: true, lastSpot: { area: 'homestead', x: 1, y: 2, z: 3 } } }), going = a.go();
  assert.equal(a.away(), true); assert.equal(a.warmed(), false, 'nothing is drawn yet');
  assert.deepEqual(a.said, ['Getting Settler\'s Isle ready…']);
  a.arrive(); await going;
  assert.equal(a.away(), false); assert.equal(a.warmed(), true); assert.equal(a.said.at(-1), null, 'the words go away');
  const b = start({ data: { leftTutorial: true } }), lost = b.go(); b.arrive(false); await assert.rejects(lost);
  assert.equal(b.away(), false, 'a map that cannot be read does not leave you in the dark');
  const c = start({ data: { lastSpot: { area: 'island' } } }), home = c.go(); await Promise.resolve();
  assert.equal(c.away(), false, 'whoever lives on the Home Island is not kept waiting'); c.arrive(); await home;
  const d = start({ data: { leftTutorial: true } }); d.env.hud.started = false; const title = d.go();
  assert.equal(d.away(), false, 'behind the title screen nobody is told anything'); d.arrive(); await title;
});

test('a health bar gets no bigger on the screen when a pet stands in front of the picture', () => {
  const F = new Function('BAR_NEAR', `return class { ${cut('  fitBars(eye) {', '  _dropBar(r)')} }`)(4), c = new F(), sizes = [];
  const bar = { w: 0.6, sp: { scale: { set: (x, y) => sizes.push([x, y]) } } };
  c.list = [{ x: 0, y: 0, z: 0, height: 1, bar }, { x: 0, y: 0, z: 0 }];
  for (const d of [20, 4, 2, 1, 1, 6]) c.fitBars({ x: d, y: 1, z: 0 });
  assert.deepEqual(sizes.map(([x]) => +x.toFixed(3)), [0.6, 0.3, 0.15, 0.6], 'and it is only touched when it changes');
});

test('no "Healing Rune runes"', () => {
  const { RUNES, runeMakeBlock } = loadGameModules().modules['app/data/runes.js'];
  for (const r of RUNES) { const said = runeMakeBlock(r, { level: 1, magic: 0 }, 'nobody', { mana: 0, blanks: 0 }); assert.ok(!/rune runes/i.test(said), said); }
  assert.ok(!page.includes('You have no ${rr.name} runes'));
});

test('the line about clicking the view is not under a window or on top of its keys', () => {
  const line = cut('    { const h = this.locked !== false', ' if (this.el.lockHint.hidden !== h)').replace('    { ', '');
  const h = (o) => new Function('input', `${line}\nreturn h;`).call({ locked: false, started: true, el: { hints: { hidden: !o.keys } }, covered: () => !!o.window, d: { activeElement: o.typing ? { tagName: 'INPUT' } : null } }, { device: 'mouse' });
  assert.equal(h({}), false); assert.equal(h({ keys: 1 }), true); assert.equal(h({ window: 1 }), true); assert.equal(h({ typing: 1 }), true);
});
