// Arriving without a ship (the golden falcon, a teleport, up from a dive): the island is built before you go, a little at a time,
// and behind the falcon's veil or the diving screen nothing can hurt you meanwhile. Runs the page's own lines with stand-ins around them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const cut = (from, to) => { const a = html.indexOf(from), b = html.indexOf(to, a); assert.ok(a > 0 && b > a, from); return html.slice(a, b); };
const trips = cut('const covered = () => !!diving.trip', 'async function getReady(');
const ahead = cut('const canAhead = ', '\n');
const start = cut('async function switchArea(', '  // whatever you');

function page(o = {}) {
  const S = { ready: [], health: { dead: false, safeUntil: 0 }, veil: null, trip: null, online: false, started: true, ...o };
  const make = new Function('S', `
    let areaLoading = false, areaKey = S.standIn ? 'island' : 'newisland';
    const ONLINE = S.online, AREAS = { lootalulu: { name: 'Lootalulu', cmworld: ['a'], build() {} }, underwater: { name: 'Under the sea', build() {} }, island: { name: 'Home Island', map: true, mapReady: S.mapRead, build() {} } };
    const health = S.health, diving = { get trip() { return S.trip; } }, hud = { started: S.started, toast() {} }, inv = { data: { leftTutorial: true, mainlandReached: true }, save() {} }, teleported = false;
    const document = { getElementById: () => S.veil && { style: { opacity: S.veil } } }, performance = { now: () => 5000 };
    const aheadFor = () => !!S.built, onStandIn = () => !!S.standIn, toCome = (key) => key !== areaKey || onStandIn(), prepareArea = async (key) => { AREAS[key].mapReady = true; };
    const getReady = (key) => new Promise((ok, no) => S.ready.push({ key, ok, no }));
    ${trips}
    ${ahead}
    ${start} areaKey = key; return true; }
    return { switchArea, prepareTrip, get area() { return areaKey; }, get loading() { return areaLoading; } };`);
  return Object.assign(S, { page: make(S) });
}
const soon = () => new Promise((r) => setImmediate(r));

test('the island is ready before you go, and only one trip goes on at a time', async () => {
  const S = page(), going = S.page.switchArea('lootalulu');
  await soon();
  assert.equal(S.page.area, 'newisland'); assert.equal(S.page.loading, true);
  assert.equal(await S.page.switchArea('underwater'), false);
  S.ready[0].ok();
  assert.equal(await going, true); assert.equal(S.page.area, 'lootalulu'); assert.equal(S.page.loading, false);
});

test('a dive that got it ready on the way up, a voyage and the server wait for nothing more', async () => {
  const S = page(), early = S.page.prepareTrip('lootalulu'), going = S.page.switchArea('lootalulu');
  await soon(); assert.equal(S.ready.length, 1, 'the same one'); S.ready[0].ok(); await early; assert.equal(await going, true);
  for (const o of [{ built: true }, { online: true }, { started: false }]) { const T = page(o); assert.equal(await T.page.switchArea('lootalulu'), true); assert.equal(T.ready.length, 0); }
});

test('behind the veil or the diving screen nothing hurts you; in plain sight it can', async () => {
  for (const [o, safe] of [[{ veil: '1' }, true], [{ trip: {} }, true], [{}, false], [{ veil: '0' }, false]]) {
    const S = page(o), going = S.page.switchArea('lootalulu');
    await soon(); assert.equal(S.health.safeUntil, safe ? Infinity : 0);
    S.ready[0].ok(); await going; assert.equal(S.health.safeUntil, safe ? 6 : 0);
  }
});

test('who dies meanwhile stays there, and a map that fails can be tried again', async () => {
  const S = page(); let going = S.page.switchArea('lootalulu');
  await soon(); S.health.dead = true; S.ready[0].ok();
  assert.equal(await going, false); assert.equal(S.page.area, 'newisland'); assert.equal(S.page.loading, false);
  S.health.dead = false; S.trip = {}; going = S.page.switchArea('lootalulu');
  await soon(); S.ready[1].no(new Error('no line'));
  await assert.rejects(going, /no line/); assert.equal(S.page.loading, false); assert.equal(S.health.safeUntil, 6);
  going = S.page.switchArea('lootalulu'); await soon(); S.ready[2].ok(); assert.equal(await going, true);
});

test('the Home Island is built ahead too, whether its map was there already or has to be read first', async () => {
  for (const mapRead of [true, false]) {
    const S = page({ mapRead }), going = S.page.switchArea('island');
    await soon(); assert.equal(S.ready.length, 1); assert.equal(S.page.area, 'newisland');
    S.ready[0].ok(); assert.equal(await going, true); assert.equal(S.page.area, 'island');
  }
});

test('when the game opens, the Home Island takes the place of its stand-in once it is ready; another island is made at once', async () => {
  const S = page({ started: false, standIn: true, mapRead: true }), going = S.page.switchArea('island', null, true);
  await soon(); assert.equal(S.ready.length, 1); S.ready[0].ok(); assert.equal(await going, true);
  const T = page({ started: false, standIn: true }); assert.equal(await T.page.switchArea('lootalulu'), true); assert.equal(T.ready.length, 0);
});
