// node tools/one-of-each.mjs [--write]: the models of things (assets/map-items) in the game's folder, each kept once (M60).
//   Two files that are the same to the last byte: the one with the lowest number stays, and the page's SAME_MODEL says which others use it.
//   A picture that lies inside more than one model: it goes to assets/map-items/pic/ once, and the models name it. Nothing is made smaller or coarser.
// Without --write it only says what it would do. Running it again changes nothing.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';

const hash = (b) => createHash('sha256').update(b).digest('hex'), SMALL = 8192;   // a picture under 8 KB costs more as a request of its own
export const parts = (b) => { const n = b.readUInt32LE(12), at = 20 + n + 8; return { J: JSON.parse(b.subarray(20, 20 + n)), bin: b.subarray(at, at + b.readUInt32LE(20 + n)) }; };
export function build(J, bin) {
  let text = Buffer.from(JSON.stringify(J)); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]); bin = Buffer.concat([bin, Buffer.alloc(-bin.length & 3)]);
  const head = Buffer.alloc(20), mid = Buffer.alloc(8); [0x46546c67, 2, 28 + text.length + bin.length, text.length, 0x4e4f534a].forEach((x, i) => head.writeUInt32LE(x, i * 4)); mid.writeUInt32LE(bin.length, 0); mid.writeUInt32LE(0x4e4942, 4);
  return Buffer.concat([head, text, mid, bin]);
}
export const pictureOf = ({ J, bin }, im) => { const v = im.bufferView === undefined ? null : J.bufferViews[im.bufferView]; return v && bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); };

/** the same model with the pictures of `names` (hash -> file name) named instead of inside */
export function pull(b, names) {
  const g = parts(b), { J, bin } = g, gone = new Set();
  for (const im of J.images || []) { const p = pictureOf(g, im), name = p && names.get(hash(p)); if (!name) continue; gone.add(im.bufferView); im.uri = name; delete im.bufferView; delete im.mimeType; }
  if (!gone.size) return b;
  const out = [], map = new Map(); let size = 0, views = [];
  J.bufferViews.forEach((v, i) => { if (gone.has(i)) return; map.set(i, views.length); const p = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), pad = -p.length & 3; views.push({ ...v, byteOffset: size }); out.push(p, Buffer.alloc(pad)); size += p.length + pad; });
  const fix = (o) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'bufferView') { if (!map.has(v)) throw new Error('something else uses the picture'); o[k] = map.get(v); } else if (k !== 'bufferViews') fix(v); } };
  J.bufferViews = views; fix({ ...J, bufferViews: undefined }); J.buffers[0].byteLength = size;
  return build(J, Buffer.concat(out));
}

export function plan(dir) {
  const files = fs.readdirSync(dir).filter((f) => /^\d+\.glb$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b)), first = new Map(), same = {}, seen = new Map();
  for (const f of files) { const h = hash(fs.readFileSync(path.join(dir, f))), id = parseInt(f); if (first.has(h)) same[id] = first.get(h); else first.set(h, id); }
  for (const id of first.values()) { const g = parts(fs.readFileSync(path.join(dir, id + '.glb'))); for (const h of new Set((g.J.images || []).map((im) => pictureOf(g, im)).filter((p) => p && p.length >= SMALL).map((p) => { const k = hash(p); if (!seen.has(k)) seen.set(k, { n: 0, p: Buffer.from(p) }); return k; }))) seen.get(h).n++; }
  const pictures = new Map([...seen].filter(([, x]) => x.n > 1).map(([h, x]) => [h, { ...x, name: `pic/${h.slice(0, 12)}.${x.p[0] === 0x89 ? 'png' : 'jpg'}` }]));
  return { same, pictures, keep: [...first.values()] };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const game = path.resolve(import.meta.dirname, '../../games/looting-legends-playtest'), dir = path.join(game, 'assets/map-items'), page = path.join(game, 'index.html'), write = process.argv.includes('--write');
  const size = () => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).reduce((n, f) => n + fs.statSync(path.join(f.parentPath, f.name)).size, 0), was = size(), { same, pictures, keep } = plan(dir);
  console.log(`${Object.keys(same).length} files are the same as another one, ${pictures.size} pictures lie in more than one model`);
  if (write) {
    let t = fs.readFileSync(page, 'utf8'); const m = /const SAME_MODEL = (\{.*?\});/s.exec(t); if (!m) throw new Error('SAME_MODEL is not in the page');
    const all = Object.fromEntries(Object.entries({ ...new Function('return ' + m[1])(), ...same }).sort((a, b) => a[0] - b[0])), by = new Map(); for (const [id, k] of Object.entries(all)) { if (!by.has(k)) by.set(k, []); by.get(k).push(+id); }
    for (const id of Object.keys(all)) if (all[all[id]]) throw new Error('a chain at ' + id);
    fs.writeFileSync(page, t.replace(m[0], () => `const SAME_MODEL = ${JSON.stringify(all).replace(/"/g, '')};`));
    for (const id of Object.keys(same)) fs.rmSync(path.join(dir, id + '.glb'));
    if (pictures.size) fs.mkdirSync(path.join(dir, 'pic'), { recursive: true }); const names = new Map([...pictures].map(([h, x]) => [h, x.name]));
    for (const x of pictures.values()) fs.writeFileSync(path.join(dir, x.name), x.p);
    for (const id of keep) { const f = path.join(dir, id + '.glb'), b = fs.readFileSync(f), n = pull(b, names); if (n !== b) fs.writeFileSync(f, n); }
    console.log(`${(was / 1e6).toFixed(1)} MB, now ${(size() / 1e6).toFixed(1)} MB`);
  }
}
