// Small checks on the game page itself (games/looting-legends-playtest/index.html).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { loadGameModules } from '../shared/game-modules.mjs';

const page = readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');

test('the browser tab and the title screen show the same version and date', () => {
  const [, version, m, d, y] = page.match(/<title>Looting Legends Movement Lab — v([\d.]+) — (\d+)\/(\d+)\/\d\d(\d\d)<\/title>/);
  assert.equal(page.match(/const VERSION = '([\d.]+)'/)[1], version);
  assert.equal(page.match(/const BUILD_DATE = '([\d/]+)'/)[1], `${m}/${d}/${y}`);
});

test('the page has no mistake that keeps it from starting, such as one name declared twice', () => {
  const from = page.indexOf('<script type="module">') + 22, code = page.slice(from, page.indexOf('</script>', from));
  const { status, stderr } = spawnSync(process.execPath, ['--check', '--input-type=module', '-'], { input: code, encoding: 'utf8' });
  assert.equal(status, 0, stderr.slice(0, 600));
});

test('online, this browser keeps settings, spell choices and the uncovered map, and nothing of the character', () => {
  const code = page.slice(page.indexOf('(function () {\n  var meta'), page.indexOf('})();\n</script>') + 5), kept = new Map([['ll-kitno-v1', '{"m":3}'], ['ll-automap-v1:island', 'single player'], ['ll-wheel-v1', '{"knight":["a"]}']]);
  const real = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  const visit = () => { const window = { localStorage: real }; vm.runInNewContext(code, { window, document: { querySelector: () => ({ content: 'here' }) }, location: { search: '' }, URLSearchParams, alert() {}, JSON, Array, Map, String, Object }); return window.localStorage; };
  const first = visit();
  assert.notEqual(first, real);
  assert.equal(first.getItem('ll-kitno-v1'), null, 'the server says how the missions stand');
  assert.equal(first.getItem('ll-wheel-v1'), '{"knight":["a"]}', 'your spell choices come along');
  assert.equal(first.getItem('ll-automap-v1:island'), null, 'the single-player map does not');
  for (const [k, v] of [['ll-kitno-v1', '1'], ['ll-automap-v1:island', 'seen online'], ['ll-support-v1', '2']]) first.setItem(k, v);
  const again = visit();
  assert.deepEqual(['ll-kitno-v1', 'll-automap-v1:island', 'll-support-v1'].map((k) => again.getItem(k)), [null, 'seen online', '2']);
  assert.equal(kept.get('ll-automap-v1:island'), 'single player');
  assert.equal(kept.get('ll-kitno-v1'), '{"m":3}');
});

test('a picture time from the past or a step without a height cannot leave you without a height for good', () => {
  assert.match(page, /let real = Math\.max\(0, Math\.min\(0\.1, \(now - last\) \/ 1000\)\)/);
  assert.match(page, /if \(!\(Math\.abs\(stepOffset\) >= 1e-4\)\) stepOffset = 0;/);
});

test('on a touch screen the Slash button and the prompts are held keys, and a finger sliding on them looks round', () => {
  const from = page.indexOf('class TouchControls {'), code = page.slice(from, page.indexOf('return {', page.indexOf('\nclass ', from) > 0 ? page.indexOf('updateStick() {', from) : from));
  const el = () => { const on = new Map(), cls = new Set(); return { style: {}, classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), toggle() {}, contains: (c) => cls.has(c) }, addEventListener: (t, f) => on.set(t, [...(on.get(t) || []), f]), setPointerCapture() {}, fire: (t, e = {}) => (on.get(t) || []).forEach((f) => f({ preventDefault() {}, stopPropagation() {}, ...e })) }; };
  const parts = new Map(), part = (id) => parts.get(id) || parts.set(id, el()).get(id), window = Object.assign(el(), { innerWidth: 390 }), input = { latched: {}, device: 'mouse' };
  const Touch = vm.runInNewContext(`${code}\nTouchControls`, { window, document: { activeElement: null, querySelector: () => null }, Math, Set });
  const touch = new Touch({ querySelector: part }, input), slash = part('#t-attack');
  slash.fire('pointerdown', { pointerId: 1, clientX: 300, clientY: 500 });
  assert.equal(input.device, 'touch'); assert.equal(input.latched.attack, true);
  assert.equal(touch.hold.has('attack'), true, 'held, so a bow draws and a combo goes on');
  window.fire('pointermove', { pointerId: 1, clientX: 320, clientY: 490 }); window.fire('pointermove', { pointerId: 2, clientX: 0, clientY: 0 });
  assert.deepEqual([touch.state.lookX, touch.state.lookY], [20, -10]);
  window.fire('pointerup', { pointerId: 2 }); assert.equal(touch.hold.has('attack'), true, 'another finger lets nothing go');
  window.fire('pointerup', { pointerId: 1 }); assert.equal(touch.hold.size, 0);
  assert.match(page, /\[npcs\.prompt, lootPrompt, build\.prompt\]\) input\.touch\.press\(el, 'talk'\)/, 'the three prompts are buttons');
});

test('online: a question is answered by its own answer, not by whatever the server says next (L26)', () => {
  const { ServerNet } = loadGameModules().modules['app/net/server-net.js'], done = [], shown = [];
  const net = Object.assign(Object.create(ServerNet.prototype), { asked: new Map(), tagged: false, arrived: true, mode: 'online', _out: () => true, _chatLine() {}, ctx: { toast: (x) => shown.push(x), looted: (x, g) => shown.push(x + '|' + g) } });
  const sys = (text, more) => net._message({ t: 'sys', kind: 'info', text, ...more });
  // a server from before `re`: the next line is the answer
  net.ask({ t: 'bridge', i: 0 }, () => done.push('old')); sys('You pay 5 gold.'); assert.deepEqual(done, ['old']);
  net.ask({ t: 'bridge', i: 0 }, () => done.push('bridge')); sys('x', { re: 'point' });
  sys('bertil joined the game.'); assert.deepEqual(done, ['old']);
  net.ask({ t: 'chest' }, () => done.push('chest'));
  sys('You pay 5 gold.', { re: 'bridge' }); sys('The chest is empty.', { re: 'chest', kind: 'warn' });
  assert.deepEqual(done, ['old', 'bridge'], 'a refusal is shown, and nothing else happens');
  sys('You loot 3 gold coins.', { kind: 'loot', gold: 3 });
  assert.deepEqual(shown, ['You pay 5 gold.', 'You pay 5 gold.', 'The chest is empty.', 'You loot 3 gold coins.|3']);
});

test('online everyone has the same time of day and the same rain; single player has its own (L26)', () => {
  const { clock } = loadGameModules().modules['app/game/clock.js'];
  clock.play = 100; assert.equal(clock.day(), 100); assert.equal(clock.day(50), 150);
  clock.world = () => 7; assert.equal(clock.day(50), 7); assert.equal(clock.now(), 100); clock.world = null;
  assert.match(page, /if \(w\.time > 0\)[^\n]*clock\.world = /);
  assert.doesNotMatch(page, /clock\.now\(\) \+ \((settings\.data|S)\.dayOffset \|\| 0\)(?!, dayStart)/, 'the sky, the rain and dropped backpacks all go by clock.day');
});

test('letting go of the string while a blow has you reeling keeps the draw until you stand again (L32)', () => {
  const from = page.indexOf('    if (!chargeShot && (pressed || f.attackHeld)'), code = page.slice(from, page.indexOf('\n  } else if (carry.held || corpses.dragging) {', from));
  const shots = [], g = { chargeShot: null, nextShotPower: null, health: { dead: false, stunUntil: 0 }, clock: 0, f: { attackHeld: false }, combat: { cur: null }, fighter: { shotReady: 0, weaponKind: () => 'bow' },
    shotTarget: () => null, shotRange: () => 20, chargeMeter() {}, rig: { kick() {} }, chargePower: () => Math.min(1, g.chargeShot.t), Math,
    attackPress: () => { if (!g.health.dead && g.clock >= g.health.stunUntil) shots.push([+g.clock.toFixed(1), g.nextShotPower]); } };
  vm.createContext(g);
  const run = (secs, held) => { for (let i = 0; i < secs * 10; i++) { g.f.attackHeld = held; vm.runInContext(`{ const pressed = false, now = clock, real = 0.1;\n${code}\n}`, g); g.clock += 0.1; } };
  run(1.2, true); g.health.stunUntil = g.clock + 0.6; run(0.5, false);
  assert.equal(shots.length, 0); assert.ok(g.chargeShot, 'still drawn');
  run(0.5, false); assert.equal(shots.length, 1); assert.equal(shots[0][1], 1, 'at full strength'); assert.equal(g.chargeShot, null);
  run(1.2, true); g.health.dead = true; g.health.stunUntil = 1e9; run(0.2, false);
  assert.equal(shots.length, 1); assert.equal(g.chargeShot, null, 'the dead let go');
});

test('the page loads what you cannot play without first, and no file under two names (L39)', () => {
  assert.doesNotMatch(page, /\[(url \+ '|`[^`]*|'[^\]]*)\.wasm['`],/, 'the plain name is asked for first');
  const map = page.indexOf('<script type="importmap">');
  assert.ok(map > 0 && map < page.indexOf('rel="modulepreload"'), 'browsers ignore an import map that comes after the first module');
  const imports = JSON.parse(page.slice(page.indexOf('{', map), page.indexOf('</script>', map))).imports;
  for (const [, name] of page.matchAll(/^import .* from '(three[^']*)';$/gm)) {
    const url = name === 'three' ? imports.three : imports['three/addons/'] + name.slice('three/addons/'.length);
    assert.ok(page.includes(`<link rel="modulepreload" href="${url}">`), name);
  }
  assert.match(page, /heroFirst\.then\(\(\) => \{.*return loadItemArt\(\); \}\)/);
  assert.match(page, /\}\)\.finally\(\(\) => heroCame\(\)\);/, 'also when the character did not load');
});

const soon = (f, ms) => { const t = setTimeout(f, ms); t.unref(); return t; };   // a test doesn't wait for what the page would still do

test('the models leave a connection free for logging in, from a server and on the website (L39)', async () => {
  const from = page.indexOf("(function () {\n  if (location.protocol === 'file:') return;\n  const real = window.fetch.bind(window), line"), code = page.slice(from, page.indexOf('</script>', from));
  const open = [], asked = [], real = (u) => { asked.push(u); return new Promise((res, rej) => open.push({ u, res, rej })); };
  const visit = (protocol) => { const window = { fetch: real }; vm.runInNewContext(code, { window, location: { protocol }, Promise, Response, AbortController, Blob, setTimeout: soon, clearTimeout }); return window.fetch; };
  const turn = () => new Promise((r) => setTimeout(r, 5)), end = async (i, r = new Response('model', { headers: { 'content-type': 'model/gltf-binary' } })) => { r instanceof Error ? open[i].rej(r) : open[i].res(r); await turn(); };
  assert.equal(visit('file:'), real, 'from a folder there is no line');
  const fetch = visit('https:'), got = Array.from({ length: 7 }, (_, i) => fetch(`assets/m${i}.glb`).catch((e) => e));
  await turn(); assert.equal(asked.length, 4);
  fetch('http://home/api/login'); fetch('assets/areas/a.cmworld'); fetch('assets/characters/leafling/leafling.glb');
  await turn(); assert.equal(asked.length, 7, 'the server, the maps and the character go straight through');
  await end(0); assert.equal(asked.length, 8);
  await end(1, new Response('', { status: 404 })); assert.equal(asked.length, 9);
  await end(2, new Error('gone')); assert.equal(asked.length, 10, 'one that failed makes room too');
  assert.equal(await (await got[0]).text(), 'model'); assert.equal((await got[1]).status, 404);   // (what becomes of the one that failed: shaky-start.test.mjs)
});

test('what you see first comes first, and the page knows how far the character and the maps are (L107)', async () => {
  const from = page.indexOf("(function () {\n  if (location.protocol === 'file:') return;\n  const real = window.fetch.bind(window), line"), code = page.slice(from, page.indexOf('</script>', from));
  const visit = () => {
    const open = [], asked = [], window = { fetch: (u, init) => { asked.push(u); return new Promise((res, rej) => { open.push({ u, res }); init?.signal?.addEventListener('abort', () => rej(new Error('aborted'))); }); } };
    vm.runInNewContext(code, { window, location: { protocol: 'https:' }, Promise, Response, ReadableStream, AbortController, Blob, setTimeout: soon, clearTimeout });
    return { window, asked, answer: async (u, r = new Response('model')) => { open.splice(open.findIndex((o) => o.u === u), 1)[0].res(r); await turn(); } };
  };
  const turn = () => new Promise((r) => setTimeout(r, 5)), HERO = 'assets/characters/leafling/leafling.glb', MAP = 'assets/areas/a.cmworld';
  {
    const { window, asked, answer } = visit(), get = (u) => { window.fetch(u).catch(() => {}); };
    let feed; const body = new ReadableStream({ start: (c) => { feed = c; } });
    window.__loading.hero(); assert.deepEqual(asked, [HERO], 'before the game asks for it');
    for (const u of ['assets/runes.glb', 'assets/items/loot_token.glb', 'assets/sfx/hit.mp3', 'assets/items.glb', 'assets/items2.glb', 'assets/creatures/deer.glb']) get(u);
    await turn(); assert.deepEqual(asked.slice(1), ['assets/creatures/deer.glb'], 'the item models wait for the character, a creature does not');
    assert.equal(window.__loading.left(), 4, 'the rune tiles and the sounds are not counted');
    assert.deepEqual({ ...window.__loading.must() }, { what: 'hero', part: null });
    await answer(HERO, new Response(body, { headers: { 'x-full-size': '8', 'content-encoding': 'gzip', 'content-length': '3' } }));
    const got = window.fetch(HERO, { signal: new AbortController().signal }).then((r) => r.text());
    feed.enqueue(new TextEncoder().encode('half')); await turn();
    assert.deepEqual({ ...window.__loading.must() }, { what: 'hero', part: 0.5 }, 'counted as it is unzipped');
    const map = window.fetch(MAP); await turn();
    feed.enqueue(new TextEncoder().encode('rest')); feed.close();
    assert.equal(await got, 'halfrest'); assert.equal(asked.filter((u) => u === HERO).length, 1, 'loaded once');
    await turn(); assert.equal(window.__loading.must().what, 'map'); assert.equal(asked.includes('assets/items.glb'), false, 'nor while a map is coming');
    await answer(MAP, new Response('', { status: 404 })); assert.equal((await map).status, 404);
    assert.deepEqual(asked.slice(3), ['assets/items.glb', 'assets/items2.glb'], 'two at a time, a map that is not there holds nothing up');
    await answer('assets/items.glb'); assert.equal(asked.at(-1), 'assets/sfx/hit.mp3', 'then the sounds');
    await answer('assets/sfx/hit.mp3'); assert.equal(asked.at(-1), 'assets/items/loot_token.glb');
    await answer('assets/items2.glb'); assert.equal(asked.at(-1), 'assets/runes.glb', 'the rune tiles last');
    get(HERO); await turn(); assert.equal(asked.at(-1), HERO, 'asked for again: loaded again');
  }
  {
    const { window, asked, answer } = visit(), CAPE = 'assets/outfits/knight_cape.glb', get = (u, how) => { window.fetch(u, how).catch(() => {}); };
    get(MAP); get(CAPE); get('assets/creatures/deer.glb'); await turn();
    assert.deepEqual(asked, [MAP, 'assets/creatures/deer.glb'], 'an outfit waits for the map you stand and wait for');
    await answer(MAP); await turn(); assert.equal(asked.at(-1), CAPE);
    get('assets/areas/next.cmworld', { priority: 'low' }); get('assets/outfits/druid_hood.glb'); await turn();
    assert.equal(asked.at(-1), 'assets/outfits/druid_hood.glb', 'but not for one that is fetched ahead while you play');
  }
  {
    const { window, asked } = visit(), stop = new AbortController();
    window.__loading.hero(); window.fetch('assets/items.glb').catch(() => {});
    const got = window.fetch(HERO, { signal: stop.signal }).catch((e) => e.message); stop.abort();
    assert.equal(await got, 'aborted', 'a character that stops coming in is given up, as before');
    await turn(); assert.deepEqual(asked, [HERO, 'assets/items.glb'], 'and the others go on');
  }
});

test('the pictures of the title screen do not go before the character', () => {
  assert.ok(!/url\(assets\/tex\/(stone|dirt|sand|grass)\.jpg\)/.test(page), 'the big ground pictures are not asked for by the style sheet');
  assert.match(page, /const tex = \(m, f, rep\) => \{ heroFirst\.then\(/);
  assert.ok(readFileSync(new URL('../../games/looting-legends-playtest/assets/tex/stone_small.jpg', import.meta.url)).length < 100e3);
});

test('a connection that drops is made again, also while a map loads or the death screen is up', () => {
  const { ServerNet } = loadGameModules().modules['app/net/server-net.js'], ws = {};
  const drop = (o) => { let again = 0; const net = Object.assign(Object.create(ServerNet.prototype), { ws, remotes: new Map(), mode: 'online', tries: 0, _forgetWild() {}, _renderUi() {}, _setStatus() {}, _again() { again++; } }, o); net._closed(ws); return [again, net.mode]; };
  assert.deepEqual(drop({ welcomed: true, arrived: true }), [1, 'online']);
  assert.deepEqual(drop({ welcomed: true, arrived: false }), [1, 'online'], 'between two maps');
  assert.deepEqual(drop({ welcomed: false, arrived: false, tries: 2 }), [1, 'online'], 'dropped again while coming back');
  assert.deepEqual(drop({ welcomed: false, arrived: false }), [0, 'off'], 'the first sign-in says so itself');
});

test('whoever stands on the stand-in island gets the real one, also when its map was read before they came in', async () => {
  const start = page.indexOf('\nconst onStandIn = '), line = page.slice(start, page.indexOf('\n', start + 1)), i = page.indexOf('  const goTo = async (area) => {'), goTo = page.slice(i, page.indexOf('\n  };\n', i) + 6);
  assert.ok(start > 0 && i > 0);
  const enter = async ({ mapReady, heights, areaKey = 'island' }) => {
    const went = [], given = { AREAS: { island: { name: 'Home Island', map: true, mapReady }, lootalulu: { name: 'Lootalulu' } }, world: { terrain: heights ? { heights } : null }, areaKey, areaLoading: false, goingTo: null, went,
      switchArea: async (key, at, again) => { went.push([key, !!again]); return true; } };
    await new Function(...Object.keys(given), `${line}\n${goTo}\nreturn goTo('island');`)(...Object.values(given)); return went;
  };
  assert.deepEqual(await enter({ mapReady: true, heights: null }), [['island', true]], 'somebody new, whose map came while they typed a name (v0.7.499: an empty sea)');
  assert.deepEqual(await enter({ mapReady: false, heights: null }), [['island', true]], 'the map is not in yet');
  assert.deepEqual(await enter({ mapReady: true, heights: [1] }), [], 'already on the real one');
  assert.deepEqual(await enter({ mapReady: true, heights: [1], areaKey: 'lootalulu' }), [['island', false]], 'from another island');
});
