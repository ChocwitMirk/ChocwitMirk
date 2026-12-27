// Files wait for the game's own messages (L113). A friend who opens the game for the first time loads 38 MB. Sent as fast as
// they go, those wait in a queue in the router of the server's home, and every blow and step of those already playing waits in
// that queue too: a fifth to a half of a second. So while somebody from outside this home plays, files leave here no faster
// than the upload takes them. How fast that is nobody tells us; the players' own pings do: they take longer than usual as soon
// as the queue grows.
// When many friends come at once (L123) it also matters what goes first. Everyone gets the page first, then what they need to walk
// around (the character and the maps), then what there is to see, and sounds last. Within each of these it's one friend after the other in
// the order they came: the last one is in as soon as before, all the others sooner. Somebody who plays already and goes to a new place gets
// its map before the newcomers. One piece in six goes to whoever has waited longest, so nothing ever stands still.
import { performance } from 'node:perf_hooks';

/** This computer and the home network: what goes there never passes the upload */
const HOME = /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|::1$|f[cd][0-9a-f]{2}:|fe[89ab][0-9a-f]:)/i;
export const atHome = (ip) => HOME.test(String(ip || '').replace(/^::ffff:/i, ''));

export const PACE = {
  everyMs: 100,        // how often the pings are looked at, and new ones sent
  queue: 30,           // ms a ping may take longer than usual
  slowest: 500_000,    // bytes a second (4 megabit): loading always goes on, whatever the pings say
  fastest: 125_000_000,
  first: 1_250_000,    // bytes a second, until we know better
  usualMs: 300_000,    // what a ping usually takes: the shortest in the last 5 to 10 minutes
  goneMs: 2000,        // no answer for so long: that line is broken, not busy
  piece: 16 * 1024,
  share: 6,            // one piece in so many goes to who has waited longest, whatever it is
  newMs: 120_000,      // nothing loaded for so long: at the next file a friend stands at the back again
};
/** What a file is for: the page itself, a map, what else you can't walk around without, what else there is to see, and what can wait */
export const FIRST = { page: 0, map: 1, walk: 2, see: 3, last: 4 };

/** players(): the sessions that are in the world now. */
export function createPace(players, { settings, now = () => performance.now() } = {}) {
  const S = { ...PACE, ...settings }, line = [];   // line: pieces waiting for their turn, who has waited longest in front
  const came = new Map();   // whose browser -> { at, last }: when they started loading, and when they last got something
  let sending = 0, quietSince = -Infinity, rate = S.first, learned = false, watched = false, room = 0, filledAt = 0, sent = 0, speed = 0, busy = false, calmAt = 0, turns = 0, timer = null, watch = null;

  /** What we know of a player's line. waiting: our pings without an answer; quiet: also measured while no files went out */
  const lineOf = (session) => (session.line ||= { last: [], usual: Infinity, before: Infinity, since: now(), waiting: new Map(), quiet: false });
  /** A ping came back after `ms`. ping: what session.ping() gave when it was one of ours */
  function heard(session, ms, ping) {
    const L = lineOf(session);
    if (L.waiting.has(ping)) for (const p of L.waiting.keys()) { L.waiting.delete(p); if (p === ping) break; }   // they come back in turn
    if (now() - L.since > S.usualMs) { L.before = L.usual; L.usual = Infinity; L.since = now(); }
    if (ms < L.usual) L.usual = ms;
    if (!sending && now() - quietSince > 1000) L.quiet = true;   // we know their line without files on ours
    L.last.push(ms); if (L.last.length > 2) L.last.shift();
  }

  /** How much longer than usual the pings take, in ms. Our upload is on everyone's way, so the player who waits least tells: one
   *  bad Wi-Fi says nothing about it. */
  function queue(list) {
    let known = Infinity, other = Infinity;
    for (const s of list) {
      const L = s.line;
      if (!L?.last.length) continue;
      const open = L.waiting.size ? now() - L.waiting.values().next().value : 0;
      if (open > S.goneMs) continue;
      const wait = Math.max(Math.min(...L.last), open) - Math.min(L.usual, L.before);
      if (L.quiet) known = Math.min(known, wait); else other = Math.min(other, wait);
    }
    return known < Infinity ? known : other < Infinity ? other : 0;
  }

  function look() {
    const list = sending ? outside() : [], t = now();
    if (!list.length) { stop(); return; }
    const wait = queue(list);
    speed += (sent / (S.everyMs / 1000) - speed) * 0.3;
    if (wait > S.queue) {
      // what was sent before the last change is still on its way: wait for it, or we'd slow down twice for one queue
      if (t >= calmAt) { rate = Math.min(rate, Math.max(speed, rate / 2)) * (wait > 2 * S.queue ? 0.75 : 0.9); learned = true; calmAt = t + S.everyMs + wait; }
    } else if (busy) {   // quickly up the first time, until the pings show the first bit of a queue
      if (wait > S.queue / 2) learned = true;
      rate *= learned ? 1.015 : 1.1;
    }
    rate = Math.min(S.fastest, Math.max(S.slowest, rate));
    sent = 0; busy = line.length > 0;
    ask(list);
  }
  function ask(list) {
    for (const s of list) { const { waiting } = lineOf(s); if (waiting.size < 10) waiting.set(s.ping(), now()); }
  }
  const outside = () => { const L = []; for (const s of players()) if (!atHome(s.ip)) L.push(s); return L; };
  function start() { watched = true; room = 0; filledAt = now(); sent = 0; speed = rate; busy = false; watch = setInterval(look, S.everyMs); watch.unref(); ask(outside()); }
  function stop() { watched = false; clearInterval(watch); clearTimeout(timer); timer = null; for (const w of line.splice(0)) w.go(); }

  /** Whose turn it is */
  function pick() {
    let k = 0;
    if (++turns % S.share) for (let i = 1; i < line.length; i++) {
      const a = line[i], b = line[k];
      if (a.first < b.first || (a.first === b.first && a.since < b.since)) k = i;
    }
    return line.splice(k, 1)[0];
  }
  /** A map goes first for who is in the world already; for a newcomer it's one of the things to walk with */
  const rank = (first, to) => { if (first === FIRST.map) { for (const s of players()) if (s.ip === to) return first; return FIRST.walk; } return first; };
  /** When this friend started loading */
  function since(to) {
    const t = now();
    let c = came.get(to);
    if (!c || t - c.last > S.newMs) {
      for (const [who, x] of came) if (t - x.last > S.newMs) came.delete(who);
      came.set(to, c = { at: t });
    }
    c.last = t;
    return c.at;
  }

  function serve() {
    timer = null;
    const t = now();
    room = Math.min(Math.max(2 * S.piece, rate * 0.03), room + (rate * (t - filledAt)) / 1000); filledAt = t;
    while (line.length && room > 0) { const w = pick(); room -= w.bytes; sent += w.bytes; w.go(); }
    if (line.length) { busy = true; timer = setTimeout(serve, Math.max(2, Math.min(50, (-room / rate) * 1000))); }
  }
  /** Resolves when this many bytes may go. */
  const turn = (bytes, first, at) => new Promise((go) => { line.push({ bytes, first, since: at, go }); if (!timer) serve(); });

  return {
    heard,
    get rate() { return watched ? rate : Infinity; },
    /** Send this (a buffer, or a stream of them) as the rest of an answer. to: whose browser it's for. first: one of FIRST.
     *  Resolves when all of it is handed over or the browser is gone. */
    async send(res, data, to = '', first = FIRST.see) {
      const paced = !atHome(to);   // in the same home: doesn't pass the upload
      if (paced) sending++;
      try {
        if (paced) since(to);
        for await (const part of Buffer.isBuffer(data) ? [data] : data) {
          for (let i = 0; i < part.length;) {
            if (paced && !watched && outside().length) start();   // also when somebody comes into the world half-way
            const wait = paced && watched, n = Math.min(part.length - i, wait ? S.piece : 4 * S.piece);
            if (wait) await turn(n, rank(first, to), since(to));
            if (res.destroyed) return;
            if (!res.write(part.subarray(i, i + n))) await new Promise((r) => { const on = () => { res.off('drain', on); res.off('close', on); r(); }; res.on('drain', on); res.on('close', on); });
            if (res.destroyed) return;
            i += n;
          }
        }
        res.end();
      } finally { if (paced && !--sending) quietSince = now(); }
    },
  };
}
