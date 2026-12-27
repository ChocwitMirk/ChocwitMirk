// Bakes the Plushie Punch-Out bosses into games/gca-v1/assets/bosses/<id>.glb. Only needed again when their looks or moves change:
//   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer playwright   (anywhere; run from there)
//   node <repo>/tools/gca-bosses/bake.mjs <repo> [dino,hug]   (all of them, or the ones named; the giant baby has its own script, baby.mjs)
// A file holds three skinned meshes (skin = fur, felt, shine = plastic and metal), _FUR (fur length; on shine the finish: 1 metal, 2
// circuit board), colours divided by 3 (lamps are brighter than white), and the moves in moves.js. scene.extras.gca = sizes and times.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const need = createRequire(path.join(process.cwd(), 'x.js')), { Document, NodeIO, Accessor } = need('@gltf-transform/core'), { ALL_EXTENSIONS, EXTMeshoptCompression } = need('@gltf-transform/extensions'), { resample, reorder, dedup, prune } = need('@gltf-transform/functions'), { MeshoptEncoder } = need('meshoptimizer'), { chromium } = need('playwright');
const ROOT = path.resolve(process.argv[2] || '.'), OUT = path.join(ROOT, 'games/gca-v1/assets/bosses'); fs.mkdirSync(OUT, { recursive: true });
const srv = http.createServer((q, r) => fs.readFile(path.join(ROOT, q.url.split('?')[0]), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': q.url.endsWith('.html') ? 'text/html' : 'text/javascript' }); r.end(b); })).listen(0); await new Promise(r => srv.on('listening', r));
const browser = await chromium.launch(), page = await browser.newPage(); await page.goto('http://localhost:' + srv.address().port + '/tools/gca-bosses/bake.html');
const arr = o => { const b = Buffer.from(o.data, 'base64'); return new globalThis[o.type](b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
await MeshoptEncoder.ready;
for (const id of process.argv[3] ? process.argv[3].split(',') : ['boss', 'hug', 'ram', 'dino']) {
  const B = await page.evaluate(id => bakeBoss(id), id), doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(B.name);
  const acc = (type, a, norm = false) => doc.createAccessor().setType(type).setArray(a).setNormalized(norm).setBuffer(buf);
  const bones = B.bones.map(b => doc.createNode(b.name).setTranslation(b.p)); B.bones.forEach((b, i) => b.parent < 0 ? scene.addChild(bones[i]) : bones[b.parent].addChild(bones[i]));
  const ibm = new Float32Array(bones.length * 16); B.bones.forEach((b, i) => ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.bind[0], -b.bind[1], -b.bind[2], 1], i * 16));
  const skin = doc.createSkin().setInverseBindMatrices(acc('MAT4', ibm)).setSkeleton(bones[0]); bones.forEach(b => skin.addJoint(b));
  for (const [k, m] of Object.entries(B.meshes)) {
    const A = Object.fromEntries(Object.entries(m.attrs).map(([n, o]) => [n, arr(o)])), n = m.verts, n3 = new Int8Array(n * 3), col = new Uint16Array(n * 4), w = new Uint8Array(n * 4), j = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) { n3[i * 3 + c] = Math.round(Math.max(-1, Math.min(1, A.normal[i * 3 + c])) * 127); col[i * 4 + c] = Math.round(Math.min(1, A.color[i * 3 + c] / 3) * 65535); } col[i * 4 + 3] = 65535; const q = Math.round(A.skinWeight[i * 4 + 1] * 255); w[i * 4] = 255 - q; w[i * 4 + 1] = q; j[i * 4] = A.skinIndex[i * 4]; j[i * 4 + 1] = q ? A.skinIndex[i * 4 + 1] : 0; }
    const pos = A.position.map(v => Math.round(v * 8192) / 8192), fur = Float32Array.from(A.aFur, v => Math.round(v * 1024) / 1024);
    const prim = doc.createPrimitive().setIndices(acc('SCALAR', arr(m.index))).setAttribute('POSITION', acc('VEC3', pos)).setAttribute('NORMAL', acc('VEC3', n3, true)).setAttribute('COLOR_0', acc('VEC4', col, true)).setAttribute('JOINTS_0', acc('VEC4', j)).setAttribute('WEIGHTS_0', acc('VEC4', w, true)).setAttribute('_FUR', acc('SCALAR', fur));
    scene.addChild(doc.createNode(k).setMesh(doc.createMesh(k).addPrimitive(prim)).setSkin(skin));
  }
  const moves = {};
  for (const [name, m] of Object.entries(B.moves)) {
    moves[name] = { len: m.len, loop: m.loop, stride: m.stride }; const N = m.tracks[0].q.length / 4, time = acc('SCALAR', Float32Array.from({ length: N }, (_, i) => i / B.fps)), an = doc.createAnimation(name);
    m.tracks.forEach((t, i) => { for (const [key, p, size, rest] of [['q', 'rotation', 4, [0, 0, 0, 1]], ['p', 'translation', 3, B.bones[i].p], ['s', 'scale', 3, [1, 1, 1]]]) {
      const v = Float32Array.from(t[key]); if (key !== 'q' && !Object.values(B.moves).some(mm => mm.tracks[i][key].some((x, q) => Math.abs(x - rest[q % size]) > 1e-4))) continue;   // never moves in any of them
      if (key === 'q') for (let f = 4; f < v.length; f += 4) { let d = 0; for (let c = 0; c < 4; c++) d += v[f + c] * v[f + c - 4]; if (d < 0) for (let c = 0; c < 4; c++) v[f + c] *= -1; }
      const s = doc.createAnimationSampler().setInput(time).setOutput(acc(size === 4 ? 'VEC4' : 'VEC3', v)).setInterpolation('LINEAR'); an.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(bones[i]).setTargetPath(p).setSampler(s)); } });
  }
  const S = B.S; scene.setExtras({ gca: { id, name: B.name, height: +B.height.toFixed(3), hit: B.hit, moves, body: { leg: S.leg, torso: S.torso, tw: S.tw, head: S.head, arm: S.arm, ar: S.ar, lr: S.lr, hand: S.hand, foot: S.foot } } });
  await doc.transform(resample({ tolerance: 2e-4 }), dedup(), prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }), f = path.join(OUT, id + '.glb'); await io.write(f, doc); console.log(f, Math.round(fs.statSync(f).size / 1024) + ' KB', JSON.stringify(moves));
}
await browser.close(); srv.close();
