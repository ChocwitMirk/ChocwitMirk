// What a player may swing or shoot with what they hold, and how soon after the blow before it (L11). The page picks the move, so
// the server follows the game's own tables (ATTACK_PROFILES in app/data/attacks.js) and refuses a move the class doesn't have,
// a combo's last blow without the blows before it, and blows closer together than the swings take.

import { early } from './late.mjs';

const MAGES = new Set(['sorcerer', 'druid', 'necromancer']);
const MAGE_BASIC = new Set([2376, 2386, 2512]);   // main.js MAGE_BASIC: the plain sword, axe and wooden shield
const HANDS = new Set([1294, 2111]);              // a small stone or a snowball in the hand
const CONTACT = 0.45, CHAIN = 0.85;               // view/combat.js: how far into a swing it lands, and the next one may begin
const QUICK = 0.9;                                // a fist strike may be 7% quicker than the table says

/** main.js mageOnlyGear: why this class can't use it, or null */
export function classOnly(vocation, it) {
  if (!it || !MAGES.has(vocation) || MAGE_BASIC.has(it.id)) return null;
  const melee = it.slot === 'weapon' && ['sword', 'axe', 'club'].includes(it.weaponType), shield = it.slot === 'shield' && it.weaponType === 'shield' && !/book|scroll/.test(it.name);
  return melee || shield ? `Only Knights and Rangers can use the ${it.name}.` : null;
}

/** what this class fights with when it holds `w`: 'sword', 'axe2', 'bow', 'wand', 'stone', 'spear' or 'fist' (CombatController.weaponKind) */
export function weaponKind(game, vocation, w) {
  const { ATTACK_PROFILES: A } = game['app/data/attacks.js'], P = A[vocation] || A.none;
  let k = 'fist';
  if (!w || w.use === 'fish' || classOnly(vocation, w)) return k;
  if (w.weaponType === 'wand') k = 'wand';
  else if (HANDS.has(w.id)) return 'stone';
  else if (w.weaponType === 'distance') k = game['app/data/ammo.js'].ammoKindOf(w) ? 'bow' : 'spear';
  else if (['sword', 'axe', 'club'].includes(w.weaponType)) k = w.weaponType + (w.slotType === 'two-handed' ? '2' : '');
  return P[k] ? k : 'fist';
}

const made = new WeakMap();   // combo table -> what table() makes of it
/** a combo table by its key presses ('L', 'LL', 'LLH'...): the moves each can be, fists with every pattern they pick from */
function table(game, T) {
  let t = made.get(T);
  if (t) return t;
  const { MOVES, FALLBACK = {} } = game['app/data/attacks.js'];
  t = new Map();
  for (const seq of Object.keys(T).filter((s) => /^[LH]+$/.test(s)).sort((a, b) => a.length - b.length)) {
    const blow = (id) => MOVES[id] && Array.isArray(MOVES[id].dmg) && !MOVES[id].shot;
    const ids = [T[seq], ...(/^L+$/.test(seq) && T.patterns ? T.patterns.map((p) => p[seq.length - 1]) : [])].filter(blow);
    // until a clip has loaded the page swings the plainer FALLBACK. `usual` is what a blow the server didn't hear of will have been
    t.set(seq, Object.assign(new Set([...ids, ...ids.map((id) => FALLBACK[id]).filter(blow)]), { usual: new Set(ids) }));
  }
  made.set(T, t);
  return t;
}
export function swingsOf(game, vocation, weapon) {
  const { ATTACK_PROFILES: A } = game['app/data/attacks.js'], P = A[vocation] || A.none, kind = weaponKind(game, vocation, weapon);
  return { kind, moves: table(game, P[kind] || P.fist) };
}

const DEF_T = [0.08, 0.14, 0.26];   // view/combat.js
/** seconds from one blow landing to the next: the rest of this swing and the start of that one */
const between = (MOVES, a, b) => {
  const [, s] = MOVES[a].t || DEF_T, [w, s2] = MOVES[b].t || DEF_T;
  return (CHAIN - CONTACT) * s + w + CONTACT * s2;
};
const soonest = (MOVES, from, id) => Math.min(...[...from].map((a) => between(MOVES, a, id)));

/** seconds this blow needs after the last one, or null when it isn't in the table, and the combos it could be part of. The page only
 *  tells of blows that hit something, so a combo may have had others in between: they still take their time. */
function needs(MOVES, moves, id, last) {
  const out = [];
  for (const [seq, ids] of moves) {
    if (!ids.has(id)) continue;
    // every way in: the start of a new combo, or on from where the last blow may have been
    let best = Infinity;
    for (let k = 0; k < seq.length; k++) {
      const at = seq.slice(0, k);
      if (k && !last?.seqs.includes(at)) continue;
      let from = new Set([last?.id ?? id]), sum = 0;
      for (let n = k + 1; n <= seq.length; n++) {
        const step = n === seq.length ? new Set([id]) : moves.get(seq.slice(0, n))?.usual;
        if (!step?.size) { sum = Infinity; break; }
        sum += Math.min(...[...step].map((b) => soonest(MOVES, from, b)));
        from = step;
      }
      best = Math.min(best, sum);
    }
    if (best < Infinity) out.push([seq, best * QUICK]);
  }
  return out;
}

/** when this player last began something: blows and shots share the hands, whichever weapon is in them */
export const busySince = (session) => Math.max(session.lastBlow ?? -1e9, (session.lastShot === session.lastDrawn ? session.shotFree : session.lastShot) ?? -1e9);

/** the same for a shot, spear or bolt that takes `gap` seconds: the moment its time started, or null when it comes too soon */
export function shotStart(session, now, gap) {
  const from = Math.max(busySince(session), now - gap - early(session));
  return from + gap <= now + 1e-6 ? from : null;
}

/** may this blow land now? Takes its time when it may. `vocation` and `weapon` as for swingsOf */
export function swing(game, session, { vocation, weapon, move, now }) {
  const { MOVES } = game['app/data/attacks.js'], { kind, moves } = swingsOf(game, vocation, weapon);
  const last = session.combo?.kind === kind ? session.combo : null, busy = busySince(session);
  // a move outside the table is the plain one meleeMove() made of it
  const ways = needs(MOVES, moves, move.id, last), saved = early(session), ready = (need) => Math.max(busy, now - need - saved);
  if (!ways.length) ways.push(['', between(MOVES, move.id, move.id)]);
  const open = ways.filter(([, need]) => ready(need) + need <= now + 1e-6);
  if (!open.length) return false;
  const need = Math.min(...open.map(([, n]) => n));
  session.lastBlow = ready(need) + need;
  session.combo = { kind, id: move.id, seqs: open.map(([seq]) => seq) };
  return true;
}
