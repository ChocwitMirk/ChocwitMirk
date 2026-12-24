'use strict';
/* Online play for an ordinary website. The first player's browser is the meeting point:
   friends connect straight to it (WebRTC) after a public PeerJS server introduces them.
   Net only needs a room that shares one small object per player, so this offers the same
   calls as the room on claude.ai. Set window.PLUSHIE_PEER to use your own PeerJS server.  */
(() => {
  const PREFIX = 'plushie-punch-out-', LIMIT = 4096, QUIET = 8000, MAX = 8, OPT = window.PLUSHIE_PEER || {};
  let asHost = false; const open = Net.open; Net.open = function (code, host) { asHost = host; return open.call(this, code, host); };
  const bytes = s => new TextEncoder().encode(s).length, fail = m => Object.assign(Error(m), { code: m });
  // What a guest may tell the other guests: which fighter they picked and when they joined.
  const card = p => ({ v: p.v, f: p.f, j: p.j });
  const plain = o => o && typeof o === 'object' && !Array.isArray(o);

  function join(name) {
    const host = asHost, id = PREFIX + name.replace(/[^a-z0-9-]/g, '');
    return new Promise((ok, no) => {
      const peer = host ? new Peer(id, OPT) : new Peer(OPT), P = {}, links = new Map(); let mine = {}, hs = [], es = [], dirty = true, n = 0, up = false, left = false, last = 0, iv = 0, me = '';
      const add = (q, presence) => { P[q] = { peer: q, by: null, isMe: q === me, sameTab: q === me, kind: 'viewer', guest: false, presence, updatedAt: Date.now() }; };
      const fire = () => { if (!left) { const c = { peers: Object.values(P), joined: [], left: [], updated: [] }; hs.forEach(h => h(c)); } };
      const send = (L, m) => { if (!L.c.open || (L.c.dataChannel?.bufferedAmount || 0) > 24000) return false; try { L.c.send(m); return true; } catch (e) { return false; } };
      const others = m => { for (const L of links.values()) send(L, m); };
      const drop = q => { const L = links.get(q); if (!L) return; links.delete(q); try { L.c.close(); } catch (e) { } delete P[q]; if (host) others({ x: q }); fire(); if (!host && !left) es.forEach(e => e()); }; // a guest without the host has no game
      const end = () => { left = true; clearInterval(iv); clearTimeout(slow); try { peer.destroy(); } catch (e) { } };
      const bad = m => { if (!up) { end(); no(fail(m)); } };
      const slow = setTimeout(() => bad('unavailable'), 15000);
      const ready = () => { if (up || left) return; up = true; clearTimeout(slow); add(me, mine); iv = setInterval(tick, 33); ok(room); };
      const tick = () => {
        const now = Date.now(); for (const [q, L] of links) if (now - L.seen > QUIET) drop(q);
        if (!dirty && now - last < 1000) return; const m = { n: ++n, p: mine }; dirty = false; last = now;
        for (const L of links.values()) if (!send(L, m)) dirty = true;
      };
      const wire = c => {
        const L = { c, seen: Date.now(), n: 0, card: '' }; links.set(c.peer, L);
        c.on('data', m => {
          if (left || links.get(c.peer) !== L || !plain(m)) return; L.seen = Date.now(); if (m.bye) return drop(c.peer);
          if (plain(m.p) && m.n > L.n) { // unordered link: an older update never replaces a newer one
            if (bytes(JSON.stringify(m.p)) > LIMIT) return; L.n = m.n; const p = m.p; if (host) delete p.h; add(c.peer, p);
            if (host) { const k = JSON.stringify(card(p)); if (k !== L.card) { L.card = k; for (const [q, o] of links) if (q !== c.peer) send(o, { q: c.peer, c: card(p) }); } }
            fire();
          } else if (!host && typeof m.q === 'string' && plain(m.c) && m.q !== me && m.q !== c.peer && (P[m.q] || Object.keys(P).length < MAX + 2)) { add(m.q, card(m.c)); fire(); }
          else if (!host && typeof m.x === 'string' && m.x !== me && m.x !== c.peer) { delete P[m.x]; fire(); }
        });
        c.on('close', () => { if (links.get(c.peer) === L) drop(c.peer); });
        return L;
      };
      peer.on('open', q => {
        if (up || left) return; me = q; if (host) return ready();
        const c = peer.connect(id, { reliable: false, serialization: 'json' }); wire(c); c.on('open', ready); c.on('error', () => bad('unavailable'));
      });
      peer.on('connection', c => {
        if (!host || links.size >= MAX) { c.on('open', () => c.close()); return; }
        c.on('open', () => { if (left) return; wire(c); dirty = true; for (const [q, o] of links) if (q !== c.peer && P[q]) send(links.get(c.peer), { q, c: card(P[q].presence) }); });
      });
      peer.on('disconnected', () => { if (!left && !peer.destroyed) setTimeout(() => { if (!left && !peer.destroyed && peer.disconnected) try { peer.reconnect(); } catch (e) { } }, 1500); });
      peer.on('error', e => { if (e.type === 'peer-unavailable') bad('none'); else bad('unavailable'); });
      addEventListener('pagehide', () => { if (!left) others({ bye: 1 }); });
      const room = {
        name, on: () => () => { }, emit: async () => { }, peers: () => Object.values(P), connected: () => !left,
        async presence(q) { const o = { ...mine }; for (const k in q) if (q[k] === null) delete o[k]; else o[k] = q[k]; if (bytes(JSON.stringify(o)) > LIMIT) throw fail('invalid_argument'); mine = o; add(me, mine); dirty = true; fire(); },
        onPeers(h, lost) { hs.push(h); if (lost) es.push(lost); queueMicrotask(fire); return () => { hs = hs.filter(x => x !== h); es = es.filter(x => x !== lost); }; },
        onConnection(h) { queueMicrotask(() => h(!left)); return () => { }; },
        async leave() { if (left) return; others({ bye: 1 }); left = true; clearInterval(iv); setTimeout(end, 250); }
      };
    });
  }
  Net.init = async function () { this.room = window.Peer && window.RTCPeerConnection ? { join } : null; this.ready = true; if (ui.className === 'online') ACT.online(); };
})();
