// M60: things that look exactly alike share one model file, and a picture that many models use lies beside them once
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { build, parts, pictureOf, plan, pull } from '../tools/one-of-each.mjs';
const root = path.dirname(GAME_PAGE), dir = path.join(root, 'assets/map-items');

test('every thing with a model finds its file, no file lies there twice, and every shared picture is there', () => {
  const { BUNDLED_SHARED_ITEMS, modelFile, SAME_MODEL } = loadGameModules().modules['app/data/shared-item-ids.js'];
  assert.deepEqual(BUNDLED_SHARED_ITEMS.filter((id) => !fs.existsSync(path.join(root, modelFile(id)))), []);
  for (const [id, other] of Object.entries(SAME_MODEL)) { assert.equal(SAME_MODEL[other], undefined, `${id} -> ${other} -> another`); assert.equal(fs.existsSync(path.join(dir, id + '.glb')), false); }
  const p = plan(dir); assert.deepEqual(p.same, {}, 'run `node tools/one-of-each.mjs --write`'); assert.equal(p.pictures.size, 0, 'run `node tools/one-of-each.mjs --write`');
  const named = new Set(); for (const id of p.keep) for (const im of parts(fs.readFileSync(path.join(dir, id + '.glb'))).J.images || []) if (im.uri) named.add(im.uri);
  assert.ok(named.size >= 20); assert.deepEqual([...named].sort(), fs.readdirSync(path.join(dir, 'pic')).map((f) => 'pic/' + f).sort());
});

test('a model whose picture moved out keeps everything else, byte for byte', () => {
  const pic = Buffer.alloc(9001, 7), points = Buffer.from(new Float32Array([0, 1, 2, 3, 4, 5, 6, 7, 8]).buffer), order = Buffer.from(new Uint16Array([0, 1, 2]).buffer), bin = Buffer.concat([points, pic, Buffer.alloc(3), order]);
  const b = build({ asset: { version: '2.0' }, buffers: [{ byteLength: bin.length }], bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 36 }, { buffer: 0, byteOffset: 36, byteLength: 9001 }, { buffer: 0, byteOffset: 9040, byteLength: 6 }], images: [{ bufferView: 1, mimeType: 'image/jpeg' }], accessors: [{ bufferView: 0, count: 3 }, { bufferView: 2, count: 3 }] }, bin);
  const g = parts(pull(b, new Map([[createHash('sha256').update(pic).digest('hex'), 'pic/x.jpg']])));
  assert.deepEqual(g.J.images, [{ uri: 'pic/x.jpg' }]); assert.deepEqual(g.J.accessors.map((a) => a.bufferView), [0, 1]); assert.ok(pictureOf(g, { bufferView: 0 }).equals(points)); assert.ok(pictureOf(g, { bufferView: 1 }).equals(order)); assert.ok(g.bin.length < 60);
  assert.equal(pull(b, new Map()), b);
});
