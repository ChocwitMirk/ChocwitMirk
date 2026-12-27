// F143: the big maps are packed, and come while you play
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { loadGameModules } from '../shared/game-modules.mjs';

const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');
const areas = fileURLToPath(new URL('../../games/looting-legends-playtest/assets/areas/', import.meta.url)), tool = fileURLToPath(new URL('../tools/pack-map.mjs', import.meta.url));
const turn = () => new Promise((r) => setTimeout(r, 20));
const MAP = { format: 'cmworld', terrain: { size: 4 }, name: 'Ön' };

/** the page's own code, in a place of its own */
function loader(o = {}) {
  const from = page.indexOf('const fetchedEarly = new Set();'), to = page.indexOf('function prepareArea(key) {', from); assert.ok(from > 0 && to > from);
  const asked = [], open = [], box = {
    AREAS: { island: { map: true }, lootalulu: { cmworld: ['L.cmworld', 'Map/L.cmworld'] }, newisland: { cmworld: ['K.cmworld'] }, homestead: { cmworld: ['S.cmworld'] } },
    __M: { 'app/sim/island.js': { HOME_MAP_FILE: 'home.cmworld' }, 'app/sim/gz.js': loadGameModules().modules['app/sim/gz.js'] },
    location: { protocol: 'https:' }, hud: { started: true }, document: { hidden: false }, window: {}, areaLoading: false, voyage: null, areaKey: 'island', inv: { data: {} }, readyToLeave: () => true, Response,
    fetch: (u, how) => { asked.push([u, how?.priority].filter(Boolean).join(' ')); return new Promise((res, rej) => open.push({ res, rej })); }, setInterval: () => {}, ...o,
  };
  vm.runInNewContext(page.slice(from, to) + '\nObject.assign(globalThis, { readEditorMap, fetchNextMap });', box);
  return { box, asked, answer: async (r) => { const q = open.shift(); if (r instanceof Error) q.rej(r); else q.res(r); await turn(); } };
}

test('the maps in the game folder are packed: pack yours with `node tools/pack-map.mjs`', () => {
  for (const f of fs.readdirSync(areas).filter((n) => n.endsWith('.cmworld'))) {
    const fd = fs.openSync(path.join(areas, f)), b = Buffer.alloc(2); fs.readSync(fd, b); fs.closeSync(fd);
    assert.deepEqual([...b], [0x1f, 0x8b], f);
  }
});

test('the tool packs a map and gives it back as it was', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-pack-')), file = path.join(dir, 'a.cmworld'), was = Buffer.from(JSON.stringify(MAP) + ' '.repeat(5000)), run = (...a) => execFileSync(process.execPath, [tool, ...a], { stdio: 'pipe' });
  try {
    fs.writeFileSync(file, was); run(file);
    const small = fs.readFileSync(file); assert.ok(small.length < 200); assert.deepEqual(zlib.gunzipSync(small), was);
    run(file); assert.deepEqual(fs.readFileSync(file), small, 'not twice');
    run('--unpack', file); assert.deepEqual(fs.readFileSync(file), was);
    fs.writeFileSync(file, '{"format":"other"}'); assert.throws(() => run(file)); assert.equal(fs.readFileSync(file, 'utf8'), '{"format":"other"}');
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('the page reads a map packed or plain, and asks once for one that is on its way', async () => {
  const text = JSON.stringify(MAP), { box, asked, answer } = loader(), same = (m) => assert.equal(JSON.stringify(m), text);
  for (const body of [text, zlib.gzipSync(text)]) { const got = box.readEditorMap('L.cmworld'); await answer(new Response(body)); same(await got); }
  asked.length = 0; box.fetchNextMap(); const got = box.readEditorMap('L.cmworld');
  assert.deepEqual(asked, ['L.cmworld low'], 'the ship waits for the one that was coming anyway');
  await answer(new Response(zlib.gzipSync(text))); same(await got);
  const none = box.readEditorMap('x'); await answer(new Response('', { status: 404 })); assert.equal(await none, null);
});

test('the next maps come one by one while you play, and only when nothing else is waited for', async () => {
  const ok = () => new Response('map');
  {
    const { box, asked, answer } = loader(); box.fetchNextMap(); box.fetchNextMap(); assert.equal(asked.length, 1, 'one at a time');
    await answer(new Error('offline')); box.fetchNextMap(); await answer(ok()); box.fetchNextMap(); await answer(ok()); box.fetchNextMap();
    assert.deepEqual(asked, ['L.cmworld low', 'L.cmworld low', 'K.cmworld low'], 'one that did not come is asked for again, one that came is not');
  }
  const first = (o) => { const { box, asked } = loader(o); box.fetchNextMap(); return asked.length; };
  assert.equal(first({ readyToLeave: () => false }), 0, 'below level 10');
  assert.equal(first({ location: { protocol: 'file:' } }), 0, 'from a folder');
  assert.equal(first({ hud: { started: false } }), 0); assert.equal(first({ voyage: {} }), 0); assert.equal(first({ areaLoading: true }), 0); assert.equal(first({ document: { hidden: true } }), 0);
  assert.equal(first({ areaKey: 'dwarfcity' }), 0, 'no ship leaves here');
  const line = (what, left) => ({ window: { __loading: { must: () => ({ what }), left: () => left } } });
  assert.equal(first(line('hero', 0)), 0); assert.equal(first(line('', 3)), 0); assert.equal(first(line('', 0)), 1);
  const { box, asked } = loader({ areaKey: 'lootalulu' }); box.fetchNextMap(); assert.deepEqual(asked, ['K.cmworld low'], 'not the one you stand on');
});
