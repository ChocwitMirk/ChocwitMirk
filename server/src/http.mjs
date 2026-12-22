// The web side: the API routes of every piece, GET /api/info, and the game's own files.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';
import { pipeline } from 'node:stream/promises';
import zlib from 'node:zlib';

export const MAX_BODY = 16 * 1024;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.cmworld': 'application/json', '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.ogg': 'audio/ogg', '.wasm': 'application/wasm', '.woff2': 'font/woff2',
};
const gzip = promisify(zlib.gzip);
const fail = (status, code, message) => Object.assign(new Error(message), { status, code });

/** The caller's address. Behind a proxy it's the last X-Forwarded-For entry, the one our own proxy wrote. */
export function clientIp(req, behindProxy) {
  const direct = (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  if (!behindProxy) return direct;
  return String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() || direct;
}

async function readBody(req) {
  if (Number(req.headers['content-length']) > MAX_BODY) throw fail(413, 'bad_request', 'That request is too big.');
  const parts = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw fail(413, 'bad_request', 'That request is too big.');
    parts.push(chunk);
  }
  if (!size) return {};
  let body;
  try { body = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { /* answered below */ }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) throw fail(400, 'bad_request', 'The request must be a JSON object.');
  return body;
}

function compile(route) {
  const names = [];
  const source = route.path.split('/').map((part) => {
    if (part.startsWith(':')) { names.push(part.slice(1)); return '([^/]+)'; }
    return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }).join('/');
  return { ...route, names, match: new RegExp(`^${source}$`) };
}

/** Where a URL path points inside the game folder, or null if it points anywhere else. */
export function resolveFile(root, pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch { return null; }
  if (/[\0\\:]/.test(p)) return null; // ":" and "\" mean drives, streams and folders on Windows
  const parts = p.split('/').filter(Boolean);
  if (parts.some((s) => s.startsWith('.') || /[. ]$/.test(s))) return null;
  return path.join(root, ...(parts.length ? parts : ['index.html']));
}

/** Create (not start) the HTTP server. routes: every piece's routes together. */
export function createHttp(ctx, { routes, gameDir, version }) {
  const table = [
    {
      method: 'GET', path: '/api/info', handler: () => ({
        status: 200,
        json: {
          name: ctx.config.server.name, motd: ctx.config.server.motd, version, protocol: ctx.protocolVersion,
          players: ctx.players.size, maxPlayers: ctx.config.server.max_players, passwordRequired: ctx.config.server.password !== '',
        },
      }),
    },
    ...routes,
  ].map(compile);
  const texts = new Map(); // file -> { etag, data: promise of { plain, small } }
  const gamePage = path.join(gameDir, 'index.html');
  // Windows opens INDEX.html as index.html: one file must not fill the memory under every spelling of its name
  const spelled = (name) => fs.promises.realpath(name).catch(() => name);

  async function readText(name) {
    let plain = await fs.promises.readFile(name);
    // this is how the game page knows it was opened from a server (online mode)
    if (name === await spelled(gamePage)) plain = Buffer.from(plain.toString('utf8').replace(/<head[^>]*>/i, (tag) => `${tag}<meta name="ll-server" content="here">`));
    return { plain, small: await gzip(plain) };
  }

  const sendJson = (req, res, status, json) => {
    const data = Buffer.from(JSON.stringify(json));
    const headers = { 'Content-Type': 'application/json', 'Content-Length': data.length, 'Cache-Control': 'no-store' };
    if (!req.complete) headers.Connection = 'close'; // we stopped reading the body half-way
    res.writeHead(status, headers).end(req.method === 'HEAD' ? undefined : data);
  };

  async function api(req, res, pathname) {
    // The game may be opened from another address (?server=...). There are no cookies, only bearer tokens, so this is safe.
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Methods': 'GET, POST, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Max-Age': '600',
      }).end();
      return;
    }
    const here = table.filter((r) => r.match.test(pathname));
    if (!here.length) throw fail(404, 'bad_request', 'There is nothing at that address.');
    const route = here.find((r) => r.method === req.method);
    if (!route) throw fail(405, 'bad_request', "That address doesn't work that way.");
    req.params = {};
    route.match.exec(pathname).slice(1).forEach((v, i) => {
      try { req.params[route.names[i]] = decodeURIComponent(v); } catch { throw fail(400, 'bad_request', 'That address is not valid.'); }
    });
    req.ip = clientIp(req, ctx.config.server.behind_proxy);
    req.token = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization || '')?.[1] ?? null;
    const answer = await route.handler(req, await readBody(req), ctx);
    sendJson(req, res, answer.status ?? 200, answer.json ?? {});
  }

  async function file(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') throw fail(405, 'bad_request', "That address doesn't work that way.");
    let name = resolveFile(gameDir, pathname);
    const look = () => name && fs.promises.stat(name).catch(() => null);
    let stat = await look();
    // The game asks for "x.glb.wasm" before "x.glb" (some hosts only serve certain file types): save it the second trip.
    if (!stat && /\.\w+\.wasm$/.test(name ?? '')) { name = name.slice(0, -5); stat = await look(); }
    if (!stat?.isFile()) throw fail(404, 'bad_request', 'There is no such file.');
    const ext = path.extname(name).toLowerCase();
    const etag = `"${stat.size.toString(36)}-${Math.round(stat.mtimeMs).toString(36)}"`;
    const headers = {
      'Content-Type': TYPES[ext] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', ETag: etag,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600', 'Accept-Ranges': 'bytes',
    };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers).end(); return; }

    if (/^\.(html|js|mjs|css|json|cmworld|svg)$/.test(ext)) { // text: from memory, zipped if the browser can
      const real = await spelled(name);
      let hit = texts.get(real);
      if (hit?.etag !== etag) {
        hit = { etag, data: readText(real) };
        texts.set(real, hit);
        hit.data.catch(() => texts.delete(real));
      }
      const { plain, small } = await hit.data;
      const zip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      if (zip) headers['Content-Encoding'] = 'gzip';
      delete headers['Accept-Ranges'];
      const data = zip ? small : plain;
      res.writeHead(200, { ...headers, Vary: 'Accept-Encoding', 'Content-Length': data.length });
      res.end(req.method === 'HEAD' ? undefined : data);
      return;
    }
    let status = 200, start = 0, end = stat.size - 1;
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range && (range[1] || range[2])) {
      if (range[1]) { start = Number(range[1]); if (range[2]) end = Math.min(end, Number(range[2])); }
      else start = Math.max(0, stat.size - Number(range[2]));
      if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }).end(); return; }
      status = 206;
      headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
    }
    res.writeHead(status, { ...headers, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD' || !stat.size) { res.end(); return; }
    await pipeline(fs.createReadStream(name, { start, end }), res);
  }

  return http.createServer(async (req, res) => {
    try {
      const pathname = (req.url || '/').split(/[?#]/)[0];
      if (pathname === '/api' || pathname.startsWith('/api/')) await api(req, res, pathname);
      else await file(req, res, pathname);
    } catch (e) {
      if (res.headersSent || res.destroyed) { res.destroy(); return; } // the browser went away half-way
      const known = Number.isInteger(e?.status) && typeof e?.code === 'string';
      if (!known) ctx.log.error(`${req.method} ${(req.url || '').split('?')[0]} failed`, e);
      sendJson(req, res, known ? e.status : 500, known
        ? { error: e.code, message: e.message } : { error: 'server_error', message: 'Something went wrong on the server.' });
    }
  });
}
