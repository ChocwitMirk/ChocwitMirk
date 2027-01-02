// Puts our changes to the maps into an original map file, so that the next export from the World Editor doesn't bring old traps back (M39).
//
//   node tools/keep-map-fixes.mjs Tutorial_Island.cmworld                 writes "Tutorial_Island fixed.cmworld" beside it
//   node tools/keep-map-fixes.mjs Lootalulu.cmworld somewhere/new.cmworld
//   node tools/keep-map-fixes.mjs --check Lootalulu.cmworld               only says what is missing in it, writes nothing
//
// The original is never changed, and a file that exists is never written over. Which map it is, it sees by the rocks in it, not by the name.
// Everything has to be where it was when we changed it. If a rock is gone or stands somewhere else, or the ground was changed there, it says
// so, writes nothing and ends with 1: then somebody has to look. What was changed already is left as it is, so a second run does no harm.
// Plain and packed files both work, and the new one is of the same kind. Only the changed numbers differ, letter for letter.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/** a rock: its uid and name, which number of its position (0 x, 1 y, 2 z), from where, to where. ground: the nodes of the heights, [number, before, now] */
export const FIXES = [
  { map: 'the Home Island', rocks: [
    { job: 'L211', uid: 'o_mwu4ypsvducbny', name: 'Cliff Rock', axis: 0, from: -23.6388, to: -21.6388, why: 'the gap beside it held you' },
    { job: 'L214', uid: 'o_mwu4yyaa5lzr6a', name: 'Cliff Wall', axis: 0, from: -120.6379, to: -118.6379, why: 'the room behind it was closed' },
  ], ground: { job: 'L239', why: 'the hollow between the rocks at 79, -106 held you', nodes: 591361, heights: [
    [212706, 29.8706, 29.9805851], [212707, 28.8983, 29.8347397], [212708, 29.2615, 29.889225], [213468, 30.0535, 30.0080242], [213469, 30.683, 30.1024513],
    [213470, 30.8416, 30.1262398], [213471, 31.4564, 30.2184639], [213472, 32.1433, 30.3214989], [213473, 32.1543, 30.3231411], [213474, 31.0357, 30.1553593],
    [213475, 28.7223, 29.808342], [213476, 27.6354, 29.6453094], [213477, 28.1264, 29.7189636], [214237, 30.2191, 30.0328655], [214238, 30.1317, 30.0197601],
    [214239, 29.5138, 29.9270668], [214240, 29.6479, 29.9471912], [214241, 31.236, 30.1853981], [214242, 32.1466, 30.3219891], [214243, 30.8023, 30.1203442],
    [214244, 28.1036, 29.7155457], [214245, 26.9503, 29.5425396], [214246, 27.5063, 29.6259499], [215007, 30.9, 30.1349945], [215008, 29.4975, 29.9246311],
    [215009, 29.515, 29.9272461], [215010, 30.7899, 30.1184807], [215011, 31.3931, 30.2089615], [215012, 29.7841, 29.9676094], [215013, 28.0183, 29.7027473],
    [215014, 27.2454, 29.5868073], [215015, 27.9328, 29.6899185], [215776, 30.4306, 30.0645866], [215777, 31.5396, 30.2309322], [215778, 31.4614, 30.2192135],
    [215779, 31.2398, 30.1859722], [215780, 30.8654, 30.1298046], [215781, 29.37, 29.9054985], [215782, 28.8475, 29.8271313], [215783, 29.5703, 29.9355412]
  ] } },
  { map: 'Lootalulu', rocks: [
    { job: 'L214', uid: 'o_lootalulu03376', name: 'Mountain Rock', axis: 2, from: 122.224, to: 121.224, why: 'the room behind it was closed' },
  ] },
];
const NEAR = 0.02;      // metres: an editor may round a number a little

/** text: the map as text. Returns { map, text, done: what was changed, had: what was right already, wrong: why it can't be done } */
export function keepFixes(text) {
  const data = JSON.parse(text), done = [], had = [], wrong = [];
  if (data.format !== 'cmworld' || !Array.isArray(data.objects)) return { map: null, text, done, had, wrong: ["This isn't a World Editor map."] };
  const byUid = new Map(data.objects.map((o) => [o.uid, o])), fix = FIXES.find((f) => f.rocks.some((r) => byUid.has(r.uid)));
  if (!fix) return { map: null, text, done, had, wrong: ['None of the rocks we moved is in this map, so there is nothing to do here, or their names (uid) have changed.'] };
  for (const r of fix.rocks) {
    const o = byUid.get(r.uid), what = `${r.name} (${r.uid})`;
    if (!o) { wrong.push(`${r.job}: ${what} is gone.`); continue; }
    const is = o.position?.[r.axis], axis = 'xyz'[r.axis];
    if (Math.abs(is - r.to) <= NEAR) { had.push(`${r.job}: ${what} stands at ${axis} ${is} already.`); continue; }
    if (!(Math.abs(is - r.from) <= NEAR)) { wrong.push(`${r.job}: ${what} should stand at ${axis} ${r.from}, but stands at ${is}.`); continue; }
    // its own piece of the text: from its uid to the next one
    const at = new RegExp(`"uid"\\s*:\\s*"${r.uid}"`).exec(text), end = at ? text.indexOf('"uid"', at.index + 5) : -1, piece = at && text.slice(at.index, end < 0 ? undefined : end);
    const pos = piece && /"position"\s*:\s*\[([^\]]*)\]/.exec(piece); if (!pos) { wrong.push(`${r.job}: the position of ${what} isn't written after its uid, as it always was.`); continue; }
    const three = pos[1].split(','), now = +(is + r.to - r.from).toFixed(4); three[r.axis] = three[r.axis].replace(/-?[\d.]+(e[-+]?\d+)?/i, String(now));
    const from = at.index + pos.index, moved = pos[0].replace(pos[1], three.join(','));
    text = text.slice(0, from) + moved + text.slice(from + pos[0].length);
    done.push(`${r.job}: ${what} moved, ${axis} from ${is} to ${now} (${r.why}).`);
  }
  if (fix.ground) {
    const g = fix.ground, H = data.terrain?.heights;
    if (H?.encoding !== 'base64-f32' || H.length !== g.nodes) wrong.push(`${g.job}: the ground of this map is stored in another way or another size.`);
    else {
      const bytes = Buffer.from(H.data, 'base64'), old = g.heights.filter(([i, was]) => Math.abs(bytes.readFloatLE(i * 4) - was) <= NEAR), now = g.heights.filter(([i, , to]) => Math.abs(bytes.readFloatLE(i * 4) - to) <= NEAR);
      if (now.length === g.heights.length) had.push(`${g.job}: the ${now.length} heights are in it already.`);
      else if (old.length !== g.heights.length) wrong.push(`${g.job}: the ground at the hollow was changed, ${g.heights.length - old.length} of ${g.heights.length} heights aren't what they were.`);
      else {
        for (const [i, , to] of g.heights) bytes.writeFloatLE(to, i * 4);
        text = text.replace(H.data, () => bytes.toString('base64')); done.push(`${g.job}: ${g.heights.length} heights changed (${g.why}).`);
      }
    }
  }
  return { map: fix.map, text, done, had, wrong };
}

if (process.argv[1]?.endsWith('keep-map-fixes.mjs')) {
  const args = process.argv.slice(2), check = args.includes('--check'), [from, to] = args.filter((a) => a !== '--check'), stop = (...why) => { console.error(why.join('\n')); process.exit(1); };
  if (!from) stop('Say which map: node tools/keep-map-fixes.mjs Tutorial_Island.cmworld');
  if (!fs.existsSync(from)) stop('There is no file ' + from);
  const raw = fs.readFileSync(from), packed = raw[0] === 0x1f && raw[1] === 0x8b, end = path.extname(from), file = to || path.join(path.dirname(from), path.basename(from, end) + ' fixed' + end);
  let r; try { r = keepFixes((packed ? zlib.gunzipSync(raw) : raw).toString('utf8')); } catch (e) { stop("This file can't be read as a map: " + e.message); }
  if (r.map) console.log(`This is ${r.map}.`);
  for (const l of r.had) console.log('  as it should be  ' + l); for (const l of r.done) console.log(`  ${check ? 'missing ' : 'changed '}         ${l}`);
  if (r.wrong.length) stop(...r.wrong.map((l) => '  STOP             ' + l), 'Nothing was written. Somebody has to look at this first.');
  if (!r.done.length) { console.log('Nothing to do: everything is in it.'); process.exit(0); }
  if (check) { console.log('Nothing was written. Without --check the changes are put into a new file.'); process.exit(0); }
  if (fs.existsSync(file)) stop(`${file} exists already, so nothing was written. Name another file.`);
  const text = Buffer.from(r.text, 'utf8'); fs.writeFileSync(file, packed ? zlib.gzipSync(text, { level: 9 }) : text, { flag: 'wx' });
  console.log(`Written: ${file}. The original is as it was.`);
}
