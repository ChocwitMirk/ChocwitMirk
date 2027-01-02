// The web side: the API routes of every piece, GET /api/info, and the game's own files.
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';
import { pipeline } from 'node:stream/promises';
import zlib from 'node:zlib';
import { addressKey, Limiter } from './limiter.mjs';
import { atHome, createPace, FIRST } from './pace.mjs';
import { steamOn } from './steam.mjs';

export const MAX_BODY = 16 * 1024;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.cmworld': 'application/json', '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
  '.ogg': 'audio/ogg', '.wasm': 'application/wasm', '.woff2': 'font/woff2',
};
// L109: what one address may ask, signed in or not. Far more than a house full of players needs
export const WEB_LIMITS = {
  webConnections: 3000,       // open at the same time, from everybody
  webConnectionsPerIp: 300,   // and from one address (behind a proxy they are all the proxy's: then only the next two count)
  requestsPerIp: 400,         // being answered at the same time: the game asks for many models at once
  apiPer10Seconds: 300,
  requestMs: 30000,           // a request has to be here in full by then
  idleMs: 120000,             // a connection on which nothing moves
  packRest: 3,                // packing the page tighter rests so many times as long as it works
  packAfterMs: 3000,          // and starts so long after the server, behind a tunnel
  zipping: 4,                 // models being zipped at the same time; until there's room the next ones go as they are
};
const gzip = promisify(zlib.gzip), gunzip = promisify(zlib.gunzip);
const ZIP_MEMORY = 96 * 1024 * 1024; // zipped models and maps kept ready; the ones not asked for longest go first
/** L126: the page packed with Brotli is a fifth smaller, but takes 5 seconds of work. It is done once, in the background: piece by piece in
 *  another thread, with a rest three times as long after each piece, so the game never waits for it. until(): stop when it is true.
 *  Resolves with the packed bytes, or null when it was stopped. */
export async function packTight(plain, until = () => false, { rest = 3, piece = 256 * 1024 } = {}) {
  const c = zlib.constants, z = zlib.createBrotliCompress({ params: { [c.BROTLI_PARAM_MODE]: c.BROTLI_MODE_TEXT, [c.BROTLI_PARAM_QUALITY]: 10, [c.BROTLI_PARAM_LGWIN]: 22, [c.BROTLI_PARAM_SIZE_HINT]: plain.length } });
  const out = [], done = new Promise((yes, no) => { z.on('data', (d) => out.push(d)); z.on('end', yes); z.on('error', no); });
  done.catch(() => { /* told below */ });
  for (let i = 0; i < plain.length; i += piece) {
    const from = performance.now();
    await new Promise((yes, no) => { z.write(plain.subarray(i, i + piece), (e) => (e ? no(e) : yes())); });
    if (until()) { z.destroy(); return null; }
    await new Promise((r) => { setTimeout(r, (performance.now() - from) * rest); });
  }
  z.end(); await done;
  return Buffer.concat(out);
}
/** L184: the game page in two: the page without the game's code, and the code in pieces. A page that breaks off on its way is thrown away by Firefox
 *  and Safari, and nothing in it can load it again. So the first piece is small, and it fetches the rest itself, again if need be (__loading.code in
 *  the page). The empty lines in front keep the line numbers in error messages as they are in index.html.
 *  Resolves nothing for a page that doesn't know how: that one goes out whole. */
export function splitPage(plain, base, count = 8) {
  const open = '<script type="module">', a = plain.indexOf(open), b = a < 0 ? -1 : plain.indexOf('</script>', a);
  if (b < 0 || !plain.includes('async code(urls, all)')) return null;
  let lines = 0; for (let i = plain.indexOf(10); i >= 0 && i < a; i = plain.indexOf(10, i + 1)) lines++;
  const code = Buffer.concat([Buffer.alloc(lines, 10), plain.subarray(a + open.length, b)]), pieces = [];
  for (let at = 0, i = 1; at < code.length; i++) {
    const cut = i >= count ? -1 : code.indexOf(10, Math.floor(code.length * i / count)), end = cut < 0 ? code.length : cut + 1;
    if (end > at) pieces.push(code.subarray(at, end));
    at = end;
  }
  const call = `<script>window.__loading.code(${JSON.stringify(pieces.map((_, i) => `${base}${i}.js`))}, ${code.length});`;
  return { shell: Buffer.concat([plain.subarray(0, a), Buffer.from(call), plain.subarray(b)]), pieces };
}
/** Brotli only comes from browsers on https:// (or on this computer) */
const readsBrotli = (req) => { const m = /(?:^|,)\s*br\s*(?:;\s*q=([\d.]+)\s*)?(?:,|$)/i.exec(req.headers['accept-encoding'] || ''); return !!m && Number(m[1] ?? 1) > 0; };
const fail = (status, code, message) => Object.assign(new Error(message), { status, code });

/** Does the browser have this file already? It may name several, and a tunnel that packs a page anew marks its name as "weak": W/"..." */
const has = (req, names) => String(req.headers['if-none-match'] || '').split(',').map((t) => t.trim().replace(/^W\//, '')).find((t) => names.includes(t));

/** The caller's address. Behind a proxy it's the last X-Forwarded-For entry, the one our own proxy wrote. The proxy runs at home: a line from elsewhere speaks for itself. */
export function clientIp(req, behindProxy) {
  const direct = (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  if (!behindProxy || !atHome(direct)) return direct;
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
export function createHttp(ctx, { routes, gameDir, version, limits }) {
  const most = { ...WEB_LIMITS, ...limits }, asked = new Limiter(most.apiPer10Seconds, 10000), busy = new Map();   // busy: address -> requests being answered
  const pace = ctx.pace = createPace(() => ctx.players.values(), { settings: most.pace });   // files wait for the game's own messages (L113)
  let zipping = 0;
  const table = [
    {
      method: 'GET', path: '/api/info', handler: () => ({
        status: 200,
        json: {
          name: ctx.config.server.name, motd: ctx.config.server.motd, version, protocol: ctx.protocolVersion,
          players: ctx.players.size, maxPlayers: ctx.config.server.max_players, passwordRequired: ctx.config.server.password !== '',
          ...(steamOn(ctx) && { steam: ctx.config.steam.address }),   // M53: this server has a sign-in through Steam, at this address
          ...(ctx.config.server.moved_to && { movedTo: ctx.config.server.moved_to }),   // L121: the page says it to whoever came by another address
        },
      }),
    },
    ...routes,
  ].map(compile);
  const texts = new Map(); // file -> { tag, data: promise of { plain, small }, tight: the page packed with Brotli, once that's done }
  const zips = new Map(); // model or map file -> { tag, size, data: promise of the zipped file, or null if zipping hardly helps }
  const tags = new Map(); // file -> { stamp, tag: promise }
  const gamePage = path.join(gameDir, 'index.html');
  // Windows opens INDEX.html as index.html: one file must not fill the memory under every spelling of its name
  const spelled = (name) => fs.promises.realpath(name).catch(() => name);

  /** The version of the game page that a browser gets here now, or null. The page may be replaced while the server runs. */
  let page = { stamp: '', version: null };
  ctx.pageVersion = async () => {
    try {
      const stat = await fs.promises.stat(gamePage), stamp = `${stat.size}-${stat.mtimeMs}`;
      if (page.stamp !== stamp) page = { stamp, version: /^__M\["app\/version\.js"\][^]*?^const VERSION = '([^']+)'/m.exec(await fs.promises.readFile(gamePage, 'utf8'))?.[1] ?? null };
      return page.version;
    } catch { return null; }
  };

  async function readPlain(name, raw) {
    let plain = raw ?? await fs.promises.readFile(name);
    if (plain[0] === 0x1f && plain[1] === 0x8b) plain = await gunzip(plain);   // a packed map (tools/pack-map.mjs): it goes out as any other text, zipped here and then tighter
    // this is how the game page knows it was opened from a server (online mode)
    if (name === await spelled(gamePage)) plain = Buffer.from(plain.toString('utf8').replace(/<head[^>]*>/i, (tag) => `${tag}<meta name="ll-server" content="here">`));
    return plain;
  }
  const readText = async (name) => { const plain = await readPlain(name); return { plain, small: await gzip(plain) }; };

  // L184: the page in two. PIECE is where a browser gets the code; the name in it is the page's, so it never gets half of another version
  const PIECE = /^\/page\/([\w-]{22})\/(\d)\.js$/;
  let two = { tag: '', data: null };
  function halves(real, tag) {
    if (two.tag !== tag) {
      const mine = two = { tag, data: (async () => {   // L187: named after what was really read. A page that is being replaced at this very moment could be another one than the tag says, and browsers keep the pieces for good
        const raw = await fs.promises.readFile(real), name = crypto.createHash('sha256').update(raw).digest('base64url').slice(0, 22), cut = splitPage(await readPlain(real, raw), `page/${name}/`);
        return cut && { ...cut, name };
      })() };
      mine.data.catch(() => { if (two === mine) two = { tag: '', data: null }; });
    }
    return two.data;
  }
  /** the page without its code (piece -1) or one piece of it, ready to go out */
  const halfOf = (real, tag, half, piece, tighter) => textOf(`${real}#${piece}`, half.name, tighter, async () => { const plain = piece < 0 ? half.shell : half.pieces[piece]; return { plain, small: await gzip(plain) }; });

  let closed = false, packing = Promise.resolve();
  /** A text file from memory; packs the page tighter in the background when somebody can read that */
  function textOf(real, tag, tighter, read = () => readText(real)) {
    let hit = texts.get(real);
    if (hit?.tag !== tag) {
      hit = { tag, data: read(), tight: null, packing: false };
      texts.set(real, hit);
      hit.data.catch(() => texts.delete(real));
    }
    if (tighter && !hit.packing) {
      hit.packing = true;
      hit.data.then(async ({ plain, small }) => {
        if (small.length < 100_000) return;   // only worth it for the page
        await (packing = packing.catch(() => { /* its own caller hears of it */ }).then(async () => {   // one after the other (L184: the page has several pieces)
          const tight = await packTight(plain, () => closed || texts.get(real) !== hit, { rest: most.packRest });
          if (tight && tight.length < small.length) hit.tight = tight;
        }));
      }).catch(() => { /* then it goes out zipped, as before */ });
    }
    return hit;
  }

  /**
   * A name for what's in the file, from its contents. Not from its date: a new build gives every file a new date, and then
   * every player would load all the models again after each update.
   */
  function tagOf(real, stat) {
    const stamp = `${stat.size}-${stat.mtimeMs}`;
    let hit = tags.get(real);
    if (hit?.stamp !== stamp) {
      const hash = crypto.createHash('sha256');
      hit = { stamp, tag: pipeline(fs.createReadStream(real), hash).then(() => hash.digest('base64url').slice(0, 22)) };
      tags.set(real, hit);
      hit.tag.catch(() => { if (tags.get(real) === hit) tags.delete(real); });
    }
    return hit.tag;
  }

  /** A model or map file zipped, or null if that saves less than a tenth (pictures inside, or zipped already) or too many are being zipped. */
  function zipped(real, tag) {
    let hit = zips.get(real);
    if (hit?.tag !== tag) {
      if (zipping >= most.zipping) return null;
      zipping++;
      hit = { tag, size: 0, data: fs.promises.readFile(real).then(async (plain) => {
        const small = await gzip(plain);
        return small.length < plain.length * 0.9 ? small : null;
      }).finally(() => { zipping--; }) };
      hit.data.then((small) => {
        hit.size = small?.length ?? 0;
        let sum = 0;
        for (const z of zips.values()) sum += z.size;
        for (const [name, z] of zips) { if (sum <= ZIP_MEMORY) break; if (z.size) { sum -= z.size; zips.delete(name); } }
      }, () => { if (zips.get(real) === hit) zips.delete(real); });
    }
    zips.delete(real); zips.set(real, hit); // the newest use goes last
    return hit.data;
  }

  const sendJson = (req, res, status, json, more) => {
    const data = Buffer.from(JSON.stringify(json));
    const headers = { 'Content-Type': 'application/json', 'Content-Length': data.length, 'Cache-Control': 'no-store', ...more };
    if (!req.complete) headers.Connection = 'close'; // we stopped reading the body half-way
    res.writeHead(status, headers).end(req.method === 'HEAD' ? undefined : data);
  };

  async function api(req, res, pathname) {
    // The game may be opened from another address (?server=...). Who you are is in the bearer token and never in a cookie, so this is safe. (The one
    // cookie, of steam.mjs, doesn't come along from another address, and it checks that too.)
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Methods': 'GET, POST, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Max-Age': '600',
      }).end();
      return;
    }
    if (!asked.take(addressKey(req.ip))) throw fail(429, 'too_many_tries', 'Too many requests. Wait a few seconds and try again.');
    const here = table.filter((r) => r.match.test(pathname));
    if (!here.length) throw fail(404, 'bad_request', 'There is nothing at that address.');
    const route = here.find((r) => r.method === req.method);
    if (!route) throw fail(405, 'bad_request', "That address doesn't work that way.");
    req.params = {};
    route.match.exec(pathname).slice(1).forEach((v, i) => {
      try { req.params[route.names[i]] = decodeURIComponent(v); } catch { throw fail(400, 'bad_request', 'That address is not valid.'); }
    });
    req.token = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization || '')?.[1] ?? null;
    const answer = await route.handler(req, await readBody(req), ctx);
    sendJson(req, res, answer.status ?? 200, answer.json ?? {}, answer.headers);
  }

  async function file(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') throw fail(405, 'bad_request', "That address doesn't work that way.");
    const part = PIECE.exec(pathname);
    let name = part ? gamePage : resolveFile(gameDir, pathname);
    const look = () => name && fs.promises.stat(name).catch(() => null);
    let stat = await look();
    // The game asks for "x.glb.wasm" before "x.glb" (some hosts only serve certain file types): save it the second trip.
    // (Pages from before L39; now the plain name comes first.)
    if (!stat && /\.\w+\.wasm$/.test(name ?? '')) { name = name.slice(0, -5); stat = await look(); }
    if (!stat?.isFile()) throw fail(404, 'bad_request', 'There is no such file.');
    const ext = path.extname(name).toLowerCase();
    const real = await spelled(name), tag = await tagOf(real, stat);
    const half = part || pathname === '/' ? await halves(real, tag) : null, piece = part ? Number(part[2]) : -1;   // (/index.html is still the whole page)
    if (part && (part[1] !== half?.name || !half.pieces[piece])) throw fail(404, 'bad_request', 'There is no such file.');
    const own = half ? half.name + (part ? '' : '-s') : tag;
    const etag = `"${own}"`, zipEtag = `"${own}-z"`, tightEtag = `"${own}-b"`; // the packed bytes have their own names, so half of one is never joined to the other
    const headers = {
      'Content-Type': TYPES[part ? '.js' : ext] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', ETag: etag,
      'Cache-Control': part ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'no-cache' : 'public, max-age=3600', 'Accept-Ranges': 'bytes',
    };
    const text = /^\.(html|js|mjs|css|json|cmworld|svg)$/.test(ext), packable = text || /^\.(glb|gltf|bin)$/.test(ext);
    if (packable) headers.Vary = 'Accept-Encoding';
    const known = has(req, [etag, zipEtag, tightEtag]);
    if (known) { res.writeHead(304, { ...headers, ETag: known }).end(); return; }
    const zip = /\bgzip\b/.test(req.headers['accept-encoding'] || ''), br = readsBrotli(req);
    // who goes first when many load at once (L123). The stone is the title screen's, and the rune tiles nobody needs on the first day
    const first = ext === '.html' || pathname.startsWith('/lib/') ? FIRST.page : pathname.startsWith('/assets/areas/') ? FIRST.map
      : /^\/assets\/(characters\/|tex\/stone\.jpg)/.test(pathname) ? FIRST.walk : /^\/assets\/(sfx\/|voice\/|runes\.glb)/.test(pathname) ? FIRST.last : FIRST.see;
    const send = (data, coded, full) => {
      if (coded) { headers['Content-Encoding'] = coded; headers.ETag = coded === 'br' ? tightEtag : zipEtag; headers['X-Full-Size'] = full; } // the page says how far a file is, and counts unzipped (L107)
      delete headers['Accept-Ranges'];
      res.writeHead(200, { ...headers, 'Content-Length': data.length });
      if (req.method === 'HEAD') { res.end(); return null; }
      return pace.send(res, data, req.ip, first);
    };

    if (text) { // from memory, packed if the browser can
      const hit = half ? halfOf(real, tag, half, piece, br) : textOf(real, tag, br), { plain, small } = await hit.data;
      if (br && hit.tight) await send(hit.tight, 'br', plain.length);
      else await send(zip ? small : plain, zip && 'gzip', plain.length);
      return;
    }
    if (packable && zip && !req.headers.range) {
      const small = await zipped(real, tag);
      if (small) { await send(small, 'gzip', stat.size); return; }
    }
    let status = 200, start = 0, end = stat.size - 1;
    const whole = req.headers['if-range'] && req.headers['if-range'] !== etag; // the rest of another version is no use
    const range = whole ? null : /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range && (range[1] || range[2])) {
      if (range[1]) { start = Number(range[1]); if (range[2]) end = Math.min(end, Number(range[2])); }
      else start = Math.max(0, stat.size - Number(range[2]));
      if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }).end(); return; }
      status = 206;
      headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
    }
    res.writeHead(status, { ...headers, 'Content-Length': end - start + 1 });
    if (req.method === 'HEAD' || !stat.size) { res.end(); return; }
    await pace.send(res, fs.createReadStream(name, { start, end }), req.ip, first);
  }

  const proxied = ctx.config.server.behind_proxy;
  let told = proxied;
  const web = http.createServer({ requestTimeout: most.requestMs, headersTimeout: most.requestMs, connectionsCheckingInterval: Math.min(5000, most.requestMs) }, async (req, res) => {
    req.ip = clientIp(req, ctx.config.server.behind_proxy);
    const home = addressKey(req.ip), n = (busy.get(home) || 0) + 1;
    busy.set(home, n);
    res.once('close', () => { const left = busy.get(home) - 1; if (left) busy.set(home, left); else busy.delete(home); });
    // friends come through a tunnel, but nobody told the server: then all of them share one address, and one friend's wrong passwords lock the others out
    if (!told && /^(127\.|::1$)/.test(clientIp(req)) && (req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'])) {
      told = true;
      ctx.log.warn('Players come in through a tunnel or proxy, and the server takes them all for one address. Set behind_proxy = true in server.ini and restart.');
    }
    try {
      if (n > most.requestsPerIp) throw fail(429, 'too_many_tries', 'Too many requests at once. Wait a few seconds and try again.');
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
  web.setTimeout(most.idleMs);   // (ws.mjs watches its own)
  web.maxConnections = most.webConnections;
  const open = new Map();   // address -> connections, the game's own included
  web.on('connection', (socket) => {
    if (ctx.config.server.behind_proxy) return;
    const home = addressKey(socket.remoteAddress), n = (open.get(home) || 0) + 1;
    open.set(home, n);
    socket.once('close', () => { const left = open.get(home) - 1; if (left) open.set(home, left); else open.delete(home); });
    if (n > most.webConnectionsPerIp) socket.destroy();
  });
  // A tunnel keeps its lines to the server for a minute and a half and uses them again. Closed by us first (5 seconds is usual), a login could go
  // into a line that is just closing, and come back as an error.
  if (proxied) web.keepAliveTimeout = 120_000;
  // Through a tunnel friends come on https://, so the page is packed for them before the first one is there. Otherwise when the first one asks.
  let soon = null;
  if (proxied) web.once('listening', () => {
    soon = setTimeout(async () => {
      try { const real = await spelled(gamePage), tag = await tagOf(real, await fs.promises.stat(real)), half = await halves(real, tag); if (half) half.pieces.forEach((_, i) => halfOf(real, tag, half, i, true)); else textOf(real, tag, true); } catch { /* no page here */ }
    }, most.packAfterMs);
    soon.unref();
  });
  web.once('close', () => { closed = true; clearTimeout(soon); });
  return web;
}
