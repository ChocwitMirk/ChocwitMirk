// The giant baby: Baby A of Baby Battle Central (games/baby-battle-central/assets/models/baby_a.js, made with Meshy, CC BY 4.0) as
// games/gca-v1/assets/bosses/baby.glb. Its own animations, slowed down to a giant's pace and named like the plush giants' moves.
//   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp   (anywhere; run from there)
//   node <repo>/tools/gca-bosses/baby.mjs <repo>
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const need = createRequire(path.join(process.cwd(), 'x.js')), { NodeIO } = need('@gltf-transform/core'), { ALL_EXTENSIONS, EXTMeshoptCompression } = need('@gltf-transform/extensions'), { prune, dedup, resample, reorder, quantize, textureCompress } = need('@gltf-transform/functions'), { MeshoptEncoder } = need('meshoptimizer'), sharp = need('sharp');
const ROOT = path.resolve(process.argv[2] || '.'), OUT = path.join(ROOT, 'games/gca-v1/assets/bosses/baby.glb');
// move: [clip, from, to, times slower, loop, when the blow lands (seconds of the slowed move)]
const MOVES = { idle: ['idle', 0, 4, 1.3, 1], walk: ['walk', 0, 9, 2.4, 1], run: ['walk', 0, 9, 1.2, 1], roar: ['Zombie Scream', 0, 9, 1.15], stomp: ['jump', 0, .7, 2.9, 0, 1.72], slam: ['tantrum', 0, 9, 2.1, 0, 2.05], sweep: ['kick', .2, 2, 2.1, 0, 1.33], toss: ['throw', .5, 2.9, 1.5, 0, 1.5], flinch: ['Mummy Stagger', 0, 9, .8], win: ['victory', 0, 3, 1.5, 1], die: ['death', 0, 9, 1.9] };
const src = fs.readFileSync(path.join(ROOT, 'games/baby-battle-central/assets/models/baby_a.js'), 'utf8'), b64 = src.slice(src.indexOf("='") + 2, src.lastIndexOf("'"));
await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }), d = await io.readBinary(new Uint8Array(Buffer.from(b64, 'base64'))), R = d.getRoot(), buf = R.listBuffers()[0], old = R.listAnimations(), info = {};
R.getAsset().copyright = 'Chocwit Mirk Studios (Baby Battle Central, Baby A, made with Meshy, CC BY 4.0)';
for (const [name, [clip, from, to, slow, loop]] of Object.entries(MOVES)) {
  const a = old.find(q => q.getName() === clip), an = d.createAnimation(name); let len = 0;
  for (const c of a.listChannels()) {
    const n = c.getTargetNode().getName(), p = c.getTargetPath(); if (p === 'scale' || /_end|pinky|ring|middle|index|thumb|headfront/.test(n) || p === 'translation' && n !== 'spine') continue;
    const I = c.getSampler().getInput().getArray(), O = c.getSampler().getOutput().getArray(), k = O.length / I.length, t = [], v = []; let last = -1; const end = Math.min(to, I[I.length - 1]);
    for (let i = 0; i < I.length; i++) { if (I[i] < from - 1e-4 || I[i] > end + 1e-4 || t.length && i < I.length - 1 && I[i] - last < 1 / 22) continue; last = I[i]; t.push((I[i] - from) * slow); for (let j = 0; j < k; j++) v.push(O[i * k + j]); }
    if (!t.length) continue; if (t[0] > 0) t[0] = 0; len = Math.max(len, t[t.length - 1]); const acc = (type, x) => d.createAccessor().setType(type).setArray(new Float32Array(x)).setBuffer(buf), s = d.createAnimationSampler().setInput(acc('SCALAR', t)).setOutput(acc(k === 4 ? 'VEC4' : 'VEC3', v)).setInterpolation('LINEAR'); an.addSampler(s).addChannel(d.createAnimationChannel().setTargetNode(c.getTargetNode()).setTargetPath(p).setSampler(s));
  }
  info[name] = { len: +len.toFixed(3), loop: loop || 0, stride: name === 'walk' || name === 'run' ? 1.25 : 0 };
}
for (const a of old) { for (const c of a.listChannels()) c.dispose(); for (const s of a.listSamplers()) s.dispose(); a.dispose(); }
for (const a of R.listAccessors()) if (a.listParents().every(p => p === R)) a.dispose();
const hit = {}; for (const k in MOVES) if (MOVES[k][5]) hit[k] = MOVES[k][5];
// bones: what the plush giants call them. parts: what a bullet can hit [bone, bone, radius, head]
R.listScenes()[0].setExtras({ gca: { id: 'baby', name: 'Big Baby', height: 1.7, hit, moves: info, both: 1, body: { arm: 0, hand: 0, leg: 0, foot: 0 },
  bones: { root: 'spine', hips: 'spine', chest: 'spine003', head: 'spine005', foreL: 'handL', foreR: 'handR', shinL: 'footL', shinR: 'footR' },
  parts: [['spine005', 'spine006_end', .24, 1], ['spine', 'spine003', .2], ['thighL', 'shinL', .115], ['thighR', 'shinR', .115], ['shinL', 'footL', .095], ['shinR', 'footR', .095], ['upper_armL', 'forearmL', .085], ['upper_armR', 'forearmR', .085], ['forearmL', 'handL', .085], ['forearmR', 'handR', .085]] } });
await d.transform(resample({ tolerance: 2e-4 }), prune({ keepAttributes: false, keepLeaves: true }), dedup(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [2048, 2048], quality: 84 }), reorder({ encoder: MeshoptEncoder }), quantize());
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(OUT, d); console.log(OUT, Math.round(fs.statSync(OUT).size / 1024) + ' KB', JSON.stringify(info));
