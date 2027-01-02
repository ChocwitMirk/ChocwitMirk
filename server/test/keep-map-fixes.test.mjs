// M39: the tool that puts our changes into an original map file. The maps of the game have them all, so here they are taken out again first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FIXES, keepFixes } from '../tools/keep-map-fixes.mjs';

const TOOL = fileURLToPath(new URL('../tools/keep-map-fixes.mjs', import.meta.url)), AREAS = new URL('../../games/looting-legends-playtest/assets/areas/', import.meta.url);
const read = (name) => { const b = fs.readFileSync(new URL(name, AREAS)); return (b[0] === 0x1f ? zlib.gunzipSync(b) : b).toString('utf8'); };
const now = { home: read('tutorial_home_island.cmworld'), loot: read('Lootalulu.cmworld') };
/** the map as it was: the same text with the old numbers */
function before(text, fix, { rocks = true, ground = true } = {}) {
  if (rocks) for (const r of fix.rocks) text = text.replace(new RegExp(`("uid":"${r.uid}"[^}]*?"position":\\[)([^\\]]*)`), (_, a, p) => { const q = p.split(','); q[r.axis] = String(r.from); return a + q.join(','); });
  if (ground && fix.ground) { const H = JSON.parse(text).terrain.heights, b = Buffer.from(H.data, 'base64'); for (const [i, was] of fix.ground.heights) b.writeFloatLE(was, i * 4); text = text.replace(H.data, () => b.toString('base64')); }
  return text;
}
const old = { home: before(now.home, FIXES[0]), loot: before(now.loot, FIXES[1]) };

test('the maps of the game have every change, and an old one gets them, letter for letter', () => {
  for (const k of ['home', 'loot']) {
    const a = keepFixes(now[k]); assert.deepEqual([a.done, a.wrong], [[], []]); assert.equal(a.text, now[k]);
    assert.notEqual(old[k], now[k]); const b = keepFixes(old[k]); assert.deepEqual(b.wrong, []); assert.equal(b.text, now[k]);
  }
  assert.equal(keepFixes(old.home).done.length, 3); assert.equal(keepFixes(old.loot).done.length, 1);
});

test('what is there already stays, and the rest is put in', () => {
  const r = keepFixes(before(now.home, FIXES[0], { rocks: false })); assert.deepEqual([r.had.length, r.done.length, r.wrong.length], [2, 1, 0]); assert.equal(r.text, now.home);
});

test('a rock that is gone or elsewhere, other ground and another map are told, not guessed', () => {
  const rock = FIXES[0].rocks[0], map = JSON.parse(old.home), other = (f) => { const m = structuredClone(map); f(m); return keepFixes(JSON.stringify(m)).wrong.join(' '); };
  assert.match(other((m) => { m.objects = m.objects.filter((o) => o.uid !== rock.uid); }), /Cliff Rock .* is gone/);
  assert.match(other((m) => { m.objects.find((o) => o.uid === rock.uid).position[0] += 0.5; }), /should stand at x -23\.6388, but stands at -23\.1388/);
  assert.match(other((m) => { const b = Buffer.from(m.terrain.heights.data, 'base64'); b.writeFloatLE(3, FIXES[0].ground.heights[7][0] * 4); m.terrain.heights.data = b.toString('base64'); }), /1 of 40 heights/);
  assert.match(other((m) => { m.objects = []; }), /None of the rocks/); assert.match(keepFixes('{"a":1}').wrong[0], /isn't a World Editor map/);
});

test('the file itself: a new one is written, the original and a file that exists never', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-maps-')), run = (...a) => { const r = spawnSync(process.execPath, [TOOL, ...a], { cwd: dir, encoding: 'utf8' }); return [r.status, r.stdout + r.stderr]; };
  try {
    const file = path.join(dir, 'Lootalulu.cmworld'), fixed = path.join(dir, 'Lootalulu fixed.cmworld'), raw = zlib.gzipSync(old.loot); fs.writeFileSync(file, raw);
    assert.equal(run('--check', file)[0], 0); assert.ok(!fs.existsSync(fixed));
    assert.equal(run(file)[0], 0); assert.ok(fs.readFileSync(file).equals(raw)); assert.equal(zlib.gunzipSync(fs.readFileSync(fixed)).toString(), now.loot);
    const [no, why] = run(file); assert.equal(no, 1); assert.match(why, /exists already/); assert.equal(run(file, file)[0], 1); assert.ok(fs.readFileSync(file).equals(raw));
    fs.writeFileSync(path.join(dir, 'broken.cmworld'), raw.subarray(0, 5000)); assert.match(run('broken.cmworld')[1], /can't be read as a map/); assert.equal(run('nowhere.cmworld')[0], 1);
    fs.writeFileSync(path.join(dir, 'moved.cmworld'), old.loot.replace(',122.224]', ',130]')); const m = run('moved.cmworld'); assert.equal(m[0], 1); assert.match(m[1], /Nothing was written/); assert.ok(!fs.existsSync(path.join(dir, 'moved fixed.cmworld')));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
