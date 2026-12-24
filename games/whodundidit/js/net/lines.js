// The shared "space" that friends.js needs, for an ordinary website (the Claude page has its own).
// The host's browser is reachable under the game code through the free PeerJS matchmaking server, as in
// the studio's other online games. After that, notes go straight from browser to browser.
//
// It offers what claude.use('room') offers: connected(), peers(), onPeers(), presence(). It also has
// enter(code, host), leave() and problem(). It knows nothing about the game and trusts nothing it reads.
const PREFIX = 'whodundidit-room-', MAX_LINES = 12, MAX_NOTE = 12000, SILENT = 7000, DIAL_MS = 12000;
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.relay.metered.ca:80' }];

let loading = null;
const library = () => globalThis.Peer ? Promise.resolve() : loading ||= new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = new URL('../../vendor/peerjs-1.5.4.js', import.meta.url).href; s.onload = ok;
  s.onerror = () => { loading = null; s.remove(); no(new Error('The connection code did not load')); }; document.head.append(s);
});

export class WebSpace {
  // server: another matchmaking server, used by the browser checks.
  constructor(server) { this.server = server; this.patience = 25000; this.mine = {}; this.lines = new Map(); this.watch = new Set(); this.missing = 0; }
  enter(code, host) {
    this.id = PREFIX + code.toLowerCase(); this.host = host; this.dead = false;
    // A second tab hosting the same game cannot take the code until the first lets go, so tabs also talk directly.
    if (host && globalThis.BroadcastChannel) { this.tabs = new BroadcastChannel(this.id); this.tabs.onmessage = e => { this.twin = e.data; this.changed(); }; }
    this.beat = setInterval(() => this.sweep(), 1000);
    this.wake = () => { if (!document.hidden) this.again(); }; document.addEventListener('visibilitychange', this.wake); addEventListener('online', this.wake);
    library().then(() => { if (!this.dead) this.start(); }, () => { this.broken = true; });
  }
  leave() {
    if (this.dead !== false) return; this.dead = true; clearInterval(this.beat); clearTimeout(this.timer); this.tabs?.close(); document.removeEventListener('visibilitychange', this.wake); removeEventListener('online', this.wake);
    const p = this.peer; setTimeout(() => p?.destroy(), 250); this.lines.clear(); this.watch.clear(); // time for the last note to go out
  }
  // ---- what friends.js uses
  connected() { const now = Date.now(); for (const l of this.lines.values()) if (l.up && now - l.heard < 5000) return true; return !!this.peer?.open && navigator.onLine !== false; }
  peers() { const all = []; for (const [c, l] of this.lines) if (l.up && l.note) all.push({ peer: c.connectionId, presence: l.note, sameTab: false }); for (const n of [this.twin, this.rival]) if (n) all.push({ peer: 'tab', presence: n, sameTab: false }); return all; }
  onPeers(f) { this.watch.add(f); return () => this.watch.delete(f); }
  async presence(patch) {
    for (const [k, v] of Object.entries(patch)) if (v === null) delete this.mine[k]; else this.mine[k] = v;
    if (this.mine.h) this.tabs?.postMessage(this.mine); for (const c of this.lines.keys()) this.tell(c);
  }
  // Why a player could not get in, in words, or '' when the code itself is the likely reason.
  problem() {
    if (this.missing) return ''; if (this.broken || !this.peer?.open) return 'The matchmaking service cannot be reached. Check your internet connection and try again.';
    return 'That game was found, but your two networks would not connect. Try again with one of you on different Wi-Fi or mobile data.';
  }
  // ---- lines
  changed() { for (const f of [...this.watch]) f(); }
  // Only the newest note matters, so a slow line skips notes and never builds a queue.
  tell(c, m = this.mine) { if (this.lines.get(c)?.up && c.open && !(c.dataChannel?.bufferedAmount > 32000)) try { c.send(m); } catch (e) { console.warn(e); } }
  wire(c) {
    const l = { up: false, note: null, heard: Date.now(), born: Date.now() }; this.lines.set(c, l);
    c.on('open', () => { l.up = true; l.heard = Date.now(); this.missing = 0; this.tell(c); });
    c.on('data', d => {
      if (this.lines.get(c) !== l || !d || typeof d !== 'object' || Array.isArray(d)) return; l.heard = Date.now();
      if (d.rival) { if (!this.host) { this.rival = d.rival; this.changed(); } return; }
      if (JSON.stringify(d).length > MAX_NOTE) return; l.note = d;
      // The same seat open twice: let the older page know, so that it steps aside. Players see no other notes.
      if (this.host && d.k) for (const [o, x] of this.lines) if (o !== c && x.note?.k === d.k && d.s > x.note.s) this.tell(o, { rival: { v: d.v, g: d.g, k: d.k, s: d.s } });
      this.changed();
    });
    c.on('close', () => this.drop(c)); c.on('error', () => this.drop(c));
  }
  drop(c) { if (!this.lines.delete(c)) return; try { c.close(); } catch { /* already closed */ } if (this.dead) return; this.changed(); if (!this.host) this.later(() => this.dial(), 600); }
  sweep() { const now = Date.now(); for (const [c, l] of [...this.lines]) if (now - (l.up ? l.heard : l.born) > (l.up ? SILENT : DIAL_MS)) this.drop(c); if (now - (this.triedAt || now) > 5000) this.again(); }
  later(f, ms = 2000) { clearTimeout(this.timer); this.timer = setTimeout(() => { if (!this.dead) f(); }, ms); }
  // After a lost connection: reach the matchmaking server again, and the host if we are a player.
  again() { if (this.dead !== false || !globalThis.Peer) return; this.triedAt = Date.now(); const p = this.peer; if (!p || p.destroyed) this.start(); else if (p.disconnected) p.reconnect(); else if (p.open && !this.host) this.dial(); }
  dial() { if (!this.peer?.open) return this.again(); if (this.lines.size) return; const c = this.peer.connect(this.id, { reliable: true, serialization: 'json' }); if (c) this.wire(c); }
  start() {
    this.triedAt = Date.now(); const o = { debug: 0, config: { iceServers: ICE }, ...this.server }, p = this.peer = this.host ? new Peer(this.id, o) : new Peer(o);
    p.on('open', () => { if (this.dead) p.destroy(); else if (!this.host) this.dial(); });
    p.on('connection', c => { if (this.host && !this.dead && this.lines.size < MAX_LINES) this.wire(c); else c.on('open', () => c.close()); });
    p.on('error', e => {
      if (this.dead || this.peer !== p) return;
      if (e.type === 'peer-unavailable') { this.missing++; for (const c of [...this.lines.keys()]) if (!c.open) { this.lines.delete(c); c.close(); } this.later(() => this.dial(), 1500); return; }
      if (p.destroyed || e.type === 'unavailable-id') { p.destroy(); this.later(() => this.start(), 1500); }
    });
  }
}
