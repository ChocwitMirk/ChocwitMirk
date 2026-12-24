// Which moves each kind of creature has: its attack, its kick, being thrown over. The game's creature code (app/sim/creature-ai.js)
// lets a bite land 0.38 s into the attack you see, so you can step back or raise your shield; the kick staggers, and a creature that
// staggers doesn't bite. On the server nothing is drawn, so this tells that code which animations the model would have had (L14).
import { readFileSync } from 'node:fs';

const CLIPS = JSON.parse(readFileSync(new URL('../shared/creature-clips.json', import.meta.url), 'utf8'));   // tools/creature-clips.mjs
const MOVES = ['attack', 'attack2', 'cast', 'roar', 'hit', 'flyup'];   // the ones that matter to what it does
const known = new Map();
// { kind: [height in metres, seconds its thrown-over animation takes] }, measured on the drawn models: the taller it is the faster it walks and
// the less a blow moves it. For a new kind or model, in the browser's console with the game open:
//   const c = await __lab.creatures._build('Dragon'); [c.height, c.actions.flyup?.getClip().duration]
const BODIES = JSON.parse(readFileSync(new URL('../shared/creature-bodies.json', import.meta.url), 'utf8'));
/** a kind of creature this knows (the game says so itself when it knows none by that name) */
export const hasBody = (kind) => Object.hasOwn(BODIES, kind);

/** { attack: 1, ... } for this kind (CREATURE_TYPES), or null for one without a model (the rats), whose bites land at once */
export function movesOf(kind, T) {
  if (!T || (!T.file && !T.puppet)) return null;
  if (!known.has(kind)) {
    // as app/view/creature-models.js puts them together: the file's own names, `clips` under the game's names, and the hero's
    const all = new Set([...(CLIPS[T.file] || []), ...Object.keys(T.clips || {}), ...Object.keys(T.heroClips || {})]);
    known.set(kind, Object.fromEntries(MOVES.filter((m) => all.has(m)).map((m) => [m, 1])));
  }
  return known.get(kind);
}

/** give it its height and its moves, when it comes into the world */
export function giveMoves(r) {
  const M = movesOf(r.kind, r.type), B = BODIES[r.kind];
  if (B) { r.height = B[0]; if (B[1]) r.flyS = B[1]; }
  if (M) { r.model = true; r.actions = M; }
}
/** the game's _animateModel, as far as it matters here: a move takes its time, then it walks or stands again */
export function moveOn(r, dt) {
  if (!(r.onceT > 0)) return;
  r.onceT -= dt;
  if (r.onceT <= 0) { r.onceT = 0; r.cur = null; }
}
