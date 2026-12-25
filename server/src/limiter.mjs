// Counting tries, and whose they are: for logins (accounts.mjs), connections (ws.mjs) and web requests (http.mjs).

/** At most `max` tries per key in `windowMs`. take() counts one try, or returns false when there are none left. */
export class Limiter {
  constructor(max, windowMs) { this.max = max; this.windowMs = windowMs; this.tries = new Map(); this.swept = 0; }
  _live(key, now) { return (this.tries.get(key) || []).filter((t) => now - t < this.windowMs); }
  take(key, now = Date.now()) {
    if (this.tries.size > 10_000 && Math.abs(now - this.swept) > 1000) { this.swept = now; this.sweep(now); }
    const list = this._live(key, now);
    if (list.length >= this.max) { this.tries.set(key, list); return false; }
    list.push(now); this.tries.set(key, list);
    return true;
  }
  /** are there tries left? Doesn't count one */
  left(key, now = Date.now()) { return this._live(key, now).length < this.max; }
  /** take back the last try (it turned out fine) */
  giveBack(key) { const l = this.tries.get(key); if (l) { l.pop(); if (!l.length) this.tries.delete(key); } }
  sweep(now = Date.now()) { for (const k of this.tries.keys()) if (!this._live(k, now).length) this.tries.delete(k); }
}
/** One home counts as one address: an IPv6 home has a whole /64 of them. */
export function addressKey(ip) {
  const s = String(ip || 'unknown').replace(/^::ffff:(?=\d+\.)/i, '');
  if (!s.includes(':')) return s;
  const [head, tail] = s.split('%')[0].toLowerCase().split('::'), h = head ? head.split(':') : [];
  if (tail !== undefined) { const t = tail ? tail.split(':') : []; while (h.length + t.length < 8) h.push('0'); h.push(...t); }
  return h.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}
