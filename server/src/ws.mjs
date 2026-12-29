// The WebSocket side: accepts connections on /ws, enforces the limits in PROTOCOL.md, checks every message with
// shared/protocol.mjs and hands it to the piece that owns it.
import { WebSocketServer } from 'ws';
import { clientIp } from './http.mjs';
import { answered, heard } from './late.mjs';
import { addressKey, Limiter } from './limiter.mjs';

export const LIMITS = {
  messageBytes: 4096, perSecond: 60, saved: 10,   // `saved`: after a break, the messages of so many seconds may come at once
  pingMs: 2000, badPerMinute: 20, enterMs: 10000, silentMs: 30000,
  newMs: 120000, newSilentMs: 90000,   // L129: a page that entered less than `newMs` ago may still be building its world, and says nothing meanwhile. Its browser has to answer our pings
  waitingPerIp: 10,          // connections from one address that haven't entered yet
  strangersPerMinute: 60,    // connections from one address that ended without entering (L109); who only has to wait for their own lost line isn't counted
  bufferedBytes: 1024 * 1024, // a player this far behind on reading is gone
};
const NO_ANSWER = 4001;   // the page gave up a connection that had gone silent. If the line comes back later, this is what arrives (L178)
const BEFORE_ENTER = new Set(['enter', 'ping', 'bye']);

/** Which game page is calling: 'here' when this server sent it to the browser, 'elsewhere' (?server=), or null for a program without a page */
function pageFrom(req, behindProxy) {
  if (!req.headers.origin) return null;
  const mine = [req.headers.host, behindProxy && req.headers['x-forwarded-host']].map((h) => String(h).toLowerCase());   // some proxies put the server's own name in Host
  try { return mine.includes(new URL(req.headers.origin).host) ? 'here' : 'elsewhere'; } catch { return 'elsewhere'; }   // 'null': a page opened as a file
}

/** handlers: Map t -> function(session, msg, ctx). check: from shared/protocol.mjs, or null (then every message is refused). */
export function createWs(ctx, httpServer, { handlers, check, limits = LIMITS }) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: limits.messageBytes, perMessageDeflate: false });
  const sessions = new Set();
  const strangers = new Limiter(limits.strangersPerMinute ?? LIMITS.strangersPerMinute, 60000);
  let nextId = 1, open = true;

  // (with the answer gone the connection is over, whether the other side hangs up or not)
  const refuse = (socket, line) => socket.end(`HTTP/1.1 ${line}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`, () => socket.destroy());
  httpServer.on('upgrade', (req, socket, head) => {
    socket.on('error', () => {});
    if ((req.url || '').split('?')[0] !== '/ws') return refuse(socket, '404 Not Found');
    if (!open) return refuse(socket, '503 Service Unavailable');
    const ip = clientIp(req, ctx.config.server.behind_proxy), home = addressKey(ip);
    let waiting = 0;
    for (const s of sessions) if (!s.character && s.home === home) waiting++;
    if (waiting >= limits.waitingPerIp || !strangers.left(home)) return refuse(socket, '429 Too Many Requests');
    wss.handleUpgrade(req, socket, head, (ws) => connect(ws, ip, home, pageFrom(req, ctx.config.server.behind_proxy), socket));
  });

  function connect(ws, ip, home, page, socket) {
    let held = false;
    // L149: whatever goes to one player in the same moment (a tick, or the answer to one message) leaves in one go. Handing each message
    // to the system by itself was a fifth of all the work in a big fight
    const together = () => { if (held) return; held = true; socket.cork(); process.nextTick(() => { held = false; socket.uncork(); }); };
    const session = {
      id: nextId++, ws, ip, home, page, account: null, character: null, area: null, pos: null,
      lineAt: Date.now(),   // the last sign of life: a message, or the browser's own answer to a ping (M17)
      dropped: false,   // the line was lost instead of closed (L118)
      asking: null,   // what they asked for that is being dealt with right now: a `sys` line to them says so (L26)
      send(msg) {
        if (ws.readyState !== ws.OPEN) return;
        if (ws.bufferedAmount > limits.bufferedBytes) { session.dropped = true; end(); ws.terminate(); return; }
        together();
        ws.send(JSON.stringify(msg.t === 'sys' && session.asking ? { ...msg, re: session.asking } : msg));
      },
      /** Ask the browser for a sign of life now; the pace of the files hangs on it (pace.mjs). Returns the ping's name. */
      ping() { const at = `f${performance.now()}`; if (ws.readyState === ws.OPEN) ws.ping(at); return at; },
      close(code = 1000, message = '') {
        end();
        // the reason in a close frame can be 123 bytes at most
        ws.close(code, Buffer.from(String(message)).subarray(0, 120).toString('utf8').replace(/\uFFFD+$/, ''));
      },
    };
    let ended = false, lastHeard = Date.now(), left = limits.perSecond, pingAt = 0;
    let enteredAt = 0;
    const since = lastHeard, asked = new Set();   // pings not answered yet
    let bad = [];
    const end = () => { // exactly once, whoever hangs up first
      if (ended) return;
      ended = true;
      clearInterval(watch);
      sessions.delete(session);
      if (!session.character && !session.known) strangers.take(home);
      session.ended = ctx.emit('session:close', session);
    };
    const refused = (why) => {
      const now = Date.now();
      bad = bad.filter((t) => now - t < 60000);
      bad.push(now);
      if (bad.length < limits.badPerMinute) return;
      ctx.log.warn(`Closing connection ${session.id} (${ip}): too many bad messages, the last one: ${why}`);
      session.close(1008, 'Too many bad messages');
    };
    const failed = (t, e) => ctx.log.error(`Handling "${t}" from connection ${session.id} failed`, e);
    const watch = setInterval(() => {
      const now = Date.now();
      if (now - pingAt >= (limits.pingMs ?? 2000) && ws.readyState === ws.OPEN) { pingAt = now; asked.add(String(now)); if (asked.size > 30) asked.delete(asked.values().next().value); ws.ping(String(now)); }
      if (session.character && !enteredAt) enteredAt = now;
      const pingMs = limits.pingMs ?? 2000, building = enteredAt && now - enteredAt < (limits.newMs ?? 0) && now - (session.lineAt ?? 0) < 3 * pingMs + 1000;
      if (!session.character && now - since > limits.enterMs) session.close(1008, 'No character entered in time');
      else if (now - lastHeard > (building ? limits.newSilentMs ?? limits.silentMs : limits.silentMs)) { session.dropped = true; session.close(1001, 'No message for too long'); }
    }, Math.min(1000, limits.enterMs, limits.silentMs));

    sessions.add(session);
    ws.on('close', (code) => { if (!ended && (code === 1006 || code === NO_ANSWER)) session.dropped = true; end(); });   // 1006: nobody said goodbye
    ws.on('pong', (data) => {   // only what was asked, once
      session.lineAt = Date.now();
      const at = data.toString('latin1');
      if (session.line?.waiting.has(at)) { ctx.pace.heard(session, performance.now() - Number(at.slice(1)), at); return; }
      if (!asked.delete(at)) return;
      const ms = Math.max(0, Date.now() - Number(at));
      answered(session, ms / 1000); ctx.pace?.heard(session, ms);
    });
    ws.on('error', () => {}); // "close" always follows
    ws.on('message', (data, binary) => {
      if (ended) return;
      const now = Date.now();
      lastHeard = session.lineAt = now;
      // so many a second; what a break in the connection held up comes all at once and is no flood
      const gap = heard(session, now), full = gap > 0.25 ? limits.perSecond * (limits.saved ?? 10) : Math.max(limits.perSecond, left);
      left = Math.min(full, left + gap * limits.perSecond);
      if (left < 1) return refused('more than the allowed messages a second');
      left--;
      if (binary) return refused('not text');
      let raw;
      try { raw = JSON.parse(data.toString('utf8')); } catch { return refused('not JSON'); }
      if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return refused('not an object');
      if (!check) return refused('this server has no message checker yet');
      const r = check(raw);
      if (!r.ok) return refused(r.error);
      const msg = r.msg, handler = handlers.get(msg.t);
      if (!handler) return undefined;   // a good message that this server can't do yet: not the player's fault
      if (!session.character && !BEFORE_ENTER.has(msg.t)) return refused(`"${msg.t}" before entering`);
      if (session.character && msg.t === 'enter') return refused('entering twice');
      session.asking = msg.t;
      try {
        const done = handler(session, msg, ctx);
        if (typeof done?.then === 'function') done.then(null, (e) => failed(msg.t, e));
      } catch (e) { failed(msg.t, e); } finally { session.asking = null; }
    });
  }

  return {
    sessions,
    /** Say goodbye to everyone and wait until the pieces have dealt with each of them leaving. */
    async stop(message) {
      open = false;
      const leaving = [...sessions];
      for (const s of leaving) { s.send({ t: 'kick', message }); s.close(1001, message); }
      await Promise.all(leaving.map((s) => s.ended));
      const deadline = Date.now() + 1000;
      while (wss.clients.size && Date.now() < deadline) await new Promise((r) => setTimeout(r, 20));
      for (const ws of wss.clients) ws.terminate();
    },
  };
}
