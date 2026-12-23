/* What the Deck?! — the line between browsers. The host's browser is reachable under the game code through the free
   PeerJS matchmaking server. After that the match goes straight from browser to browser. Both ends keep trying after
   a dropped line. Knows nothing about cards: it only carries messages. */
(function (root) {
  'use strict';
  const W = root.WTD, PREFIX = 'what-the-deck-room-', BEAT = 2500, SILENT = 20000;
  const N = W.net = { server: null }; // server: a different matchmaking server, used by the browser checks
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.relay.metered.ca:80' }];
  let loading = null;
  const library = () => (root.Peer ? Promise.resolve() : loading || (loading = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'vendor/peerjs-1.5.4.js'; s.onload = ok; s.onerror = () => { loading = null; s.remove(); no(new Error('The connection code did not load')); }; document.head.append(s);
  })));
  /* on: open(), line(c) a new line is up, data(c, message), gone(c), trouble(kind) with 'missing', 'offline' or 'retry'. */
  N.open = function (host, code, on) {
    const lines = new Map(), id = PREFIX + code.toLowerCase();
    let peer = null, out = null, timer = 0, dead = false;
    const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(() => { if (!dead) fn(); }, ms || 2500); };
    const drop = c => {
      if (!lines.has(c)) return;
      const up = lines.get(c).up; lines.delete(c); try { c.close(); } catch (e) { /* already closed */ }
      if (dead) return;
      if (up) on.gone(c);
      if (c === out) { out = null; later(dial, 800); }
    };
    const wire = c => {
      const l = { heard: Date.now(), up: false }; lines.set(c, l);
      c.on('open', () => { l.up = true; l.heard = Date.now(); on.line(c); });
      c.on('data', d => { if (!lines.has(c)) return; l.heard = Date.now(); if (d && typeof d === 'object' && typeof d.t === 'string' && d.t !== 'beat') on.data(c, d); });
      c.on('close', () => drop(c)); c.on('error', () => drop(c));
    };
    function dial() {
      if (!peer || peer.destroyed) return start();
      if (out) return;
      if (peer.disconnected) { peer.reconnect(); return later(dial); }
      out = peer.connect(id, { reliable: true }); if (!out) return later(dial); wire(out);
      const mine = out; setTimeout(() => { if (!dead && out === mine && lines.has(mine) && !lines.get(mine).up) { on.trouble('retry'); drop(mine); } }, 12000);
    }
    function start() {
      const o = Object.assign({ debug: 0, config: { iceServers: ICE } }, N.server || {}), p = peer = host ? new root.Peer(id, o) : new root.Peer(o);
      p.on('open', () => { if (dead) return p.destroy(); on.open(); if (!host) dial(); });
      p.on('connection', c => { if (host && lines.size < 24) wire(c); else c.on('open', () => c.close()); });
      p.on('disconnected', () => later(() => { if (peer === p && p.disconnected && !p.destroyed) p.reconnect(); }));
      p.on('error', e => {
        if (dead || peer !== p) return;
        if (e.type === 'peer-unavailable') { if (out) { lines.delete(out); out = null; } on.trouble('missing'); return later(dial); }
        if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') on.trouble('offline');
        if (p.destroyed || e.type === 'unavailable-id') { p.destroy(); later(start); }
      });
    }
    const beat = setInterval(() => { for (const [c, l] of [...lines]) { if (l.up && c.open) c.send({ t: 'beat' }); if (Date.now() - l.heard > SILENT) drop(c); } }, BEAT);
    /* A phone that comes back from another app has usually lost its lines without being told. */
    const wake = () => { if (!document.hidden && peer && !peer.destroyed && peer.disconnected) peer.reconnect(); };
    document.addEventListener('visibilitychange', wake);
    library().then(() => { if (!dead) start(); }, () => on.trouble('offline'));
    return {
      send(c, d) { if (lines.has(c) && c.open) c.send(d); },
      drop,
      quiet() { const l = out && lines.get(out); return l && l.up ? Date.now() - l.heard : Infinity; },
      close() { setTimeout(() => { if (peer) peer.destroy(); }, 250); dead = true; clearInterval(beat); clearTimeout(timer); document.removeEventListener('visibilitychange', wake); lines.clear(); },
    };
  };
})(globalThis);
