// A slow or stuttering connection (L14). What a player sends arrives late, and after a break a lot of it arrives at once; what
// they saw when they swung is already a moment ago here. This keeps, for each session:
//   rtt      seconds there and back, from pings the browser answers by itself (ws.mjs sends them)
//   lull     how long nothing at all came from them just now: what comes in the next second was done during that time
//   trail    (creatures too) where it was in the last second
// Nobody gets more done with it than time allows: whatever is let through early uses up the time after it.

const LULL = 0.25, LULL_MAX = 5, LASTS = 1;   // seconds: shorter is no break; the longest that counts; how long the rest may take to arrive
const EARLY = 0.6;                            // how early a blow, spell or potion may come after the one before it, on any connection
const PINGS = 5, FAST = 0.06, SLOW = 0.6;     // pings remembered; no waiting for a shield below this; and never longer than this
const RTT_MAX = 1;                            // seconds
const TRAIL = 1.6;                            // seconds: a slow line, how far behind others are drawn, and a spell's cast before it goes off

/** a message came in: how long was it quiet before it? */
export function heard(session, now = Date.now()) {
  const gap = (now - (session.heardAt ?? now)) / 1000;
  session.heardAt = now; session.heardN = (session.heardN || 0) + 1;
  if (gap > LULL) session.lull = { secs: Math.min(LULL_MAX, gap), until: now + LASTS * 1000 };
  return gap;
}
/** seconds of what this player did during a break that may be arriving now */
export const lull = (session, now = Date.now()) => (session.lull && now < session.lull.until ? session.lull.secs : 0);
/** seconds something may come before its time */
export const early = (session) => EARLY + lull(session);
/** For what can be done again at the moment `ready` (0: now): when it was begun this time, a little in the past if it could have been.
 *  Later than now means too soon. Its own waiting time counts from there. All in seconds. */
export const begun = (session, now, ready = 0) => Math.max(ready, now - early(session));

/** The browser answered a ping after so many seconds. More than RTT_MAX is no slow connection: someone may be holding the answer
 *  back, since a slow one is given more time (players.mjs) */
export function answered(session, secs) {
  const L = session.pings ||= [];
  L.push(Math.min(RTT_MAX, secs)); if (L.length > PINGS) L.shift();
  const S = [...L].sort((a, b) => a - b);
  session.rtt = S[S.length >> 1];
  session.jitter = Math.min(0.1, (S[S.length - 1] - S[0]) / 2);
}

/** Seconds to hold back a blow that lands on a player who could block it: they see it that much later, and their shield takes as
 *  long to get here. `ready`: the shield has been up for a while, so nothing changes. */
export function waitFor(session, ready) {
  const s = (session.rtt || 0) + (session.jitter || 0);
  return ready || s < FAST ? 0 : Math.min(SLOW, s);
}
/** how much longer than usual a shield counts as raised just in time. Only against a blow held back for this player: one that wasn't
 *  met a shield that had been up for a while already */
export const shaky = (ctx, session) => (landing.get(ctx)?.who !== session || (session.rtt || 0) < FAST ? 0 : 2 * (session.jitter || 0));
/** the moment a blow lands, in seconds: for one held back when it was due, however late a busy computer gets round to it */
export const lands = (ctx) => (landing.get(ctx)?.at ?? ctx.tick.now) / 1000;

/** remember where a creature or player is. `now` in seconds */
export function trail(o, now, { x, y, z }) {
  const T = o.trail ||= [];
  T.push({ t: now, x, y, z });
  while (T.length > 2 && T[1].t < now - TRAIL) T.shift();
}
/** L141: where messages come unevenly, the page draws creatures up to a quarter of a second further behind, so that they walk smoothly
 *  (since v0.7.514, _way in net/server-net.js); other players always were */
const uneven = (session) => 2.5 * (session.jitter || 0);
/** where `r` was when the player saw it: the place nearest to them within the time their connection takes */
export function seen(session, r, now) {
  const P = session.pos;
  let best = r, bd = Math.hypot(r.x - P.x, r.z - P.z);
  if ((session.rtt || 0) < FAST || !r.trail) return best;
  const from = now - Math.min(1, session.rtt + (session.jitter || 0) + (r.player ? 0.5 : 0.15 + uneven(session)));   // other players are drawn further behind
  for (let i = r.trail.length - 1; i >= 0; i--) {
    const o = r.trail[i], d = Math.hypot(o.x - P.x, o.z - P.z);
    if (d < bd) { bd = d; best = o; }
    if (o.t <= from) break;
  }
  return best;
}

/** L78: how far behind (seconds) this player's screen shows `r`: their connection there and back, and how the page draws what moves */
export const behind = (session, r) => Math.min(1, (session.rtt || 0) + (session.jitter || 0) + (r.player ? 0.5 : 0.25 + uneven(session)));
const STEP = 0.12, LEAP = 12;   // seconds between two places looked at; metres: further than anyone gets in that time is a teleport
/** where `o` (standing at `at`) was in the last `secs` seconds, newest first, without where it is now */
export function lately(o, at, now, secs) {
  const L = [], T = o.trail || [];
  for (let i = T.length - 1, last = now; i >= 0; i--) {
    const p = T[i], end = p.t <= now - secs;
    if (Math.hypot(p.x - at.x, p.z - at.z) > LEAP) break;
    if (end || last - p.t >= STEP) { last = p.t; if (p.x !== at.x || p.z !== at.z || p.y !== at.y) L.push(p); }
    if (end) break;
  }
  return L;
}

const waiting = new WeakMap();   // ctx -> [{ at, go, who }]
const landing = new WeakMap();   // ctx -> the one of them being done now
/** do this after so many seconds; `who`: the player it's held back for */
export function soon(ctx, secs, go, who = null) {
  if (!waiting.has(ctx)) waiting.set(ctx, []);
  waiting.get(ctx).push({ at: ctx.tick.now + secs * 1000, go, who });
}
export function tick(ctx) {
  const W = waiting.get(ctx);
  if (!W?.length) return;
  const due = W.filter((w) => w.at <= ctx.tick.now).sort((a, b) => a.at - b.at);   // several at once after a slow tick: in their own order
  if (!due.length) return;
  waiting.set(ctx, W.filter((w) => w.at > ctx.tick.now));
  for (const w of due) {
    landing.set(ctx, w);
    try { w.go(); } catch (e) { ctx.log.error('Something held back for a slow connection failed', e); } finally { landing.delete(ctx); }
  }
}
