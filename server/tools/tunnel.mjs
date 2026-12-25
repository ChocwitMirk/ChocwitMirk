// A tunnel, for testing: what Cloudflare Tunnel or Caddy is to the server. Everybody comes in through this one program, and
// it does what those do: it says who is calling in X-Forwarded-For, keeps its lines to the server open and uses them again,
// packs pages anew (so an ETag comes back as a "weak" one, W/"..."), and answers 502 by itself while the server is down.
//
//   node tools/tunnel.mjs --to http://localhost:7171 --port 7272            then open http://localhost:7272
//   node tools/tunnel.mjs ... --key key.pem --cert cert.pem                 the same with https://
//
// The server needs `behind_proxy = true`.

import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ofItsOwn = /^(connection|keep-alive|proxy-.*|te|trailer|transfer-encoding|upgrade)$/i;   // headers of one line, not of the message
const NOBODY = '<html><body><h1>502 Bad Gateway</h1></body></html>';
const NOT_NOW = `HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\nContent-Length: ${NOBODY.length}\r\n\r\n${NOBODY}`;

/** starts it. host: rewrites the Host header, as some proxies do. who(req): the visitor's address, usually where the line comes from.
 *  Returns { port, url, cut(): every open line breaks, quiet(on): the lines of the game stay open but carry nothing,
 *  shut(on): nobody new gets through either, as when the tunnel has lost its server (502 for everything), stop() } */
export async function startTunnel({ to, port = 0, tls = null, host = null, who = (req) => req.socket.remoteAddress.replace(/^::ffff:/, '') }) {
  const { hostname, port: there } = new URL(to), agent = new http.Agent({ keepAlive: true, maxFreeSockets: 100, timeout: 0 }), lines = new Set();
  // node's own agent closes a free line a little before the server said it would. The real ones don't listen to that
  agent.keepSocketAlive = (socket) => { socket.setKeepAlive(true); socket.unref(); return true; };
  let quiet = false, closed = false;
  const told = (req) => {
    const seen = req.headers['x-forwarded-for'], h = { ...req.headers, 'x-forwarded-for': `${seen ? `${seen}, ` : ''}${who(req)}`, 'x-forwarded-proto': tls ? 'https' : 'http', 'x-forwarded-host': req.headers.host };
    if (host) h.host = host;
    return h;
  };
  const server = (tls ? https : http).createServer(tls ?? {}, (req, res) => {
    if (closed) { req.resume(); res.writeHead(502, { 'Content-Type': 'text/html' }).end(NOBODY); return; }
    const headers = Object.fromEntries(Object.entries(told(req)).filter(([k]) => !ofItsOwn.test(k)));
    const ask = http.request({ hostname, port: there, method: req.method, path: req.url, headers, agent }, (r) => {
      const out = Object.fromEntries(Object.entries(r.headers).filter(([k]) => !ofItsOwn.test(k)));
      if (out.etag && out['content-encoding']) out.etag = `W/${out.etag.replace(/^W\//, '')}`;
      res.writeHead(r.statusCode, out); r.pipe(res);
      r.on('error', () => res.destroy());
    });
    ask.on('error', () => { if (res.headersSent) res.destroy(); else res.writeHead(502, { 'Content-Type': 'text/html' }).end(NOBODY); });
    res.on('close', () => { if (!res.writableEnded) ask.destroy(); });
    req.pipe(ask);
  });
  server.on('upgrade', (req, a, head) => {
    if (closed) { a.on('error', () => {}); a.end(NOT_NOW); return; }
    const b = net.connect({ host: hostname, port: Number(there), noDelay: true }), line = { a, b };
    let up = false;
    lines.add(line);
    const gone = () => { if (!up && a.writable) a.write(NOT_NOW); lines.delete(line); a.end(); b.destroy(); };
    for (const s of [a, b]) { s.on('error', gone); s.on('close', gone); }
    b.on('connect', () => {
      b.write(`${req.method} ${req.url} HTTP/1.1\r\n${Object.entries(told(req)).map(([k, v]) => `${k}: ${v}\r\n`).join('')}\r\n`); if (head.length) b.write(head);
    });
    a.on('data', (d) => { if (!quiet) b.write(d); });
    b.on('data', (d) => { up = true; if (!quiet) a.write(d); });
  });
  await new Promise((yes, no) => { server.once('error', no); server.listen(port, yes); });
  const mine = server.address().port;
  return {
    port: mine, url: `${tls ? 'https' : 'http'}://localhost:${mine}`,
    cut() { for (const { a, b } of lines) { a.destroy(); b.destroy(); } },
    quiet(on) { quiet = on; },
    shut(on) { closed = on; },
    stop() { this.cut(); agent.destroy(); server.closeAllConnections(); return new Promise((r) => server.close(r)); },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values: v } = parseArgs({ options: { to: { type: 'string', default: 'http://localhost:7171' }, port: { type: 'string', default: '7272' }, key: { type: 'string' }, cert: { type: 'string' } } });
  const t = await startTunnel({ to: v.to, port: Number(v.port), tls: v.key ? { key: fs.readFileSync(v.key), cert: fs.readFileSync(v.cert) } : null });
  console.log(`The tunnel to ${v.to} is open at ${t.url}. Ctrl+C closes it.`);
}
