// The game talks to a session and does not care where the match host is.
//   LocalSession: host and rival bots inside this page.
//   HostSession and JoinSession (friends.js): one player's browser hosts, the others join with a code.
//   OnlineSession: server/server.mjs over a WebSocket.
import { Room } from './room.js';
import { Bot, RIVALS } from './bots.js';

export class LocalSession {
  constructor({ caseData, name, rivals = 2, pace = 'relaxed', seed = 's' + Math.random() }) {
    this.onmessage = () => {}; this.queue = []; this.bots = []; this.clock = 0; this.acc = 0; this.online = false;
    this.room = new Room({ caseData, seed, now: () => this.clock, send: (id, m) => { if (id === 'me') this.queue.push(m); else this.bots.find(b => b.id === id)?.receive(m); } });
    this.room.join('me', name);
    RIVALS.slice(0, rivals).forEach((r, i) => { this.bots.push(new Bot(this.room, 'bot' + i, r, pace)); this.room.join('bot' + i, r.name, { bot: true, tint: r.tint }); });
    this.room.start();
  }
  send(m) { this.room.handle('me', JSON.parse(JSON.stringify(m))); }
  // Solo play pauses with the game loop, so opening another tab never costs you the case.
  update(dt) {
    this.clock += dt; this.acc += dt;
    for (const b of this.bots) b.tick(dt);
    if (this.acc > 0.1) { this.acc = 0; this.room.tick(); }
    while (this.queue.length) this.onmessage(this.queue.shift());
  }
  close() {}
}

export class OnlineSession {
  // saved: { token } from an earlier visit, to take the same seat again.
  constructor({ url, name, code, caseSpec, saved, keep = () => {} }) {
    this.onmessage = () => {}; this.onstatus = () => {}; this.queue = []; this.online = true; this.closed = false; this.tries = 0; this.url = url; this.keep = keep; this.status = 'ok';
    this.token = saved?.token; this.code = code; this.name = name; this.hello = { t: 'hello', name, code, caseSpec }; this.connect();
    // A phone that changes network can leave a dead connection that looks open. The server speaks at least every two seconds.
    this.timer = setInterval(() => { if (this.ws.readyState === 1 && Date.now() - this.heard > 6000) { this.ws.onclose = null; this.ws.close(); this.again(); } }, 1000);
  }
  connect() {
    const ws = this.ws = new WebSocket(this.url); this.heard = Date.now();
    ws.onopen = () => { this.heard = Date.now(); ws.send(JSON.stringify(this.token ? { t: 'resume', token: this.token, code: this.code, name: this.name } : this.hello)); };
    ws.onmessage = e => { this.heard = Date.now(); const m = JSON.parse(e.data); if (m.t === 'beat') return; if (m.t === 'seat') { this.tries = 0; this.token = m.token; this.code = m.code; this.keep({ code: m.code, name: this.name, token: m.token }); this.setStatus('ok'); } if (m.t === 'error' && m.fatal) this.close(); this.queue.push(m); };
    ws.onclose = () => this.again();
  }
  // Keeps trying for as long as the player wants to wait.
  again() { if (this.closed) return; this.setStatus('offline'); setTimeout(() => { if (!this.closed) this.connect(); }, Math.min(5000, 700 * ++this.tries)); }
  setStatus(s) { if (s !== this.status) { this.status = s; this.onstatus(s); } }
  send(m) { if (this.ws.readyState === 1 && this.status === 'ok') this.ws.send(JSON.stringify(m)); }
  update() { while (this.queue.length) this.onmessage(this.queue.shift()); }
  close() { this.closed = true; clearInterval(this.timer); this.ws.close(); }
}
