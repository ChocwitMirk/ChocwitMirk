// L114: the music and the long sounds have a smaller copy that most browsers load. The others get the .mp3, and a copy must not go out of date.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadGameModules, listModules } from '../shared/game-modules.mjs';
import { FOLDER, MADE_FROM, names, original, stamp } from '../tools/small-sounds.mjs';

test('every smaller copy is there, is smaller, and was made from the sound as it is now', () => {
  const made = JSON.parse(fs.readFileSync(MADE_FROM, 'utf8'));
  assert.deepEqual(Object.keys(made), names()); assert.ok(names().length > 15);
  for (const n of names()) {
    assert.ok(fs.statSync(FOLDER + n + '.ogg').size < fs.statSync(original(n)).size * 0.9, n);
    assert.equal(made[n], stamp(n), `${n} has changed: run  node tools/small-sounds.mjs`);
  }
});

/** the page's sounds with a browser that plays Opus, or not. No two of these share what they found out about the browser. */
function sounds(opus, gone = []) {
  const asked = [], src = listModules().find((m) => m.name === 'app/view/sfx.js').code;
  const fetch = async (url) => { asked.push(url.replace('assets/sfx/', '')); return { ok: !gone.some((g) => url.endsWith(g)), arrayBuffer: async () => ({ url }) }; };
  const node = () => ({ gain: { value: 0 }, playbackRate: { value: 1 }, connect() {}, start() { ctx.played++; } });
  const ctx = { played: 0, currentTime: 1, destination: {}, createGain: node, createBufferSource: node, decodeAudioData: async (b) => { if (b.url ? /ogg$/.test(b.url) && !opus : !opus) throw new Error('cannot read this'); return { length: 9, duration: 1, url: b.url }; } };
  const M = new Function('fetch', src)(fetch), sfx = Object.assign(new M.Sfx(), { ctx, master: {} });
  return { M, sfx, ctx, asked };
}

test('a browser that plays Opus gets the small copy, another one the mp3, and a missing copy does no harm', async () => {
  for (const [opus, gone, name, want] of [[true, [], 'music_title', ['music_title.ogg']], [false, [], 'music_title', ['music_title.mp3']], [true, ['.ogg'], 'music_title', ['music_title.ogg', 'music_title.mp3']], [true, [], 'heal', ['heal.mp3']], [true, [], 'coins_1a', ['coins_1a.wav']], [false, ['.mp3'], 'heal', ['heal.mp3', 'heal.mp3.wasm']]]) {
    const { M, ctx, asked } = sounds(opus, gone), b = await M.loadSound(ctx, name);
    assert.deepEqual(asked, want); assert.equal(b.url, 'assets/sfx/' + want.at(-1));
  }
  const none = sounds(true, ['.mp3', '.wasm', '.ogg']); assert.equal(await none.M.loadSound(none.ctx, 'music_title'), null);
});

test('the sea and the fishing reel load when they are wanted, once, and the first one is heard', async () => {
  const { sfx, ctx, asked } = sounds(true), turn = () => new Promise((r) => setTimeout(r, 5));
  await sfx.load(); assert.ok(asked.length > 60); assert.equal(asked.some((u) => /^(uw_|fishing_reel|cave_distant)/.test(u)), false);
  for (const u of asked) assert.ok(fs.existsSync(FOLDER + u), u);
  sfx.play('uw_explosion'); sfx.play('uw_explosion'); assert.equal(ctx.played, 0); await turn();
  assert.equal(ctx.played, 1); assert.equal(asked.filter((u) => /^uw_explosion/.test(u)).length, 1);
  await sfx.get('uw_rumble'); sfx.play('uw_rumble'); assert.equal(ctx.played, 2);
  sfx.play('no_such_sound'); await turn(); assert.equal(ctx.played, 2);
});

test('every place and song has its file', () => {
  const { modules } = loadGameModules(), code = listModules().find((m) => m.name === 'app/view/ambience.js').code;
  assert.ok(modules['app/view/ambience.js'].Ambience);
  for (const [, file] of code.matchAll(/\['((?:music|amb)_\w+)'/g)) assert.ok(fs.existsSync(original(file)), file);
});
