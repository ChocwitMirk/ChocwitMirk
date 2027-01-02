// What the app allows. No Electron in here, so `node --test` can try it
import path from 'node:path';

/** The address of the page inside the app. The browser storage, and so every saved game, hangs on it: NEVER change it */
export const SCHEME = 'looting-legends', GAME = `${SCHEME}://game`, START = `${SCHEME}://start`;

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', gif: 'image/gif', ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', wasm: 'application/wasm',
  glb: 'model/gltf-binary', gltf: 'model/gltf+json', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm' };
export const typeOf = (file) => TYPES[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream';

/** the file behind an address, or null. Nothing outside `root`, no hidden files */
export function fileOf(root, url) {
  let p; try { p = decodeURIComponent(new URL(url).pathname); } catch { return null; }
  if (/[\0\\:]/.test(p) || p.split('/').some((s) => s.startsWith('.'))) return null;
  const file = path.join(root, p.endsWith('/') ? p + 'index.html' : p), rel = path.relative(root, file);
  return !rel || rel.startsWith('..') || path.isAbsolute(rel) ? null : file;
}

/** "bytes=5-" -> [from, to], null for the whole file, false when there is nothing there */
export function rangeOf(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header || ''); if (!m || (!m[1] && !m[2])) return null;
  const from = m[1] ? +m[1] : Math.max(0, size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  return from > to || from >= size ? false : [from, to];
}

const HOME = /^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\]|[a-z0-9-]+|[a-z0-9-]+\.local)$/i;
/** What somebody typed as a server's address -> "https://play.example.com", or { error }. Without http or https in front: http at home, https elsewhere */
export function serverAddress(typed) {
  let s = String(typed || '').trim(); if (!s) return { error: 'Type the address first. Whoever runs the server gives it to you.' };
  const no = { error: 'That is not an address. It looks like play.example.com or 192.168.1.20:7171' };
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) { let host; try { host = new URL('http://' + s).hostname; } catch { return no; } s = (HOME.test(host) ? 'http://' : 'https://') + s; }
  let u; try { u = new URL(s); } catch { return no; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || !u.hostname) return no;
  return { origin: u.origin };
}

const STEAM = new Set(['https://steamcommunity.com', 'https://login.steampowered.com', 'https://store.steampowered.com', 'https://help.steampowered.com']);
/** May the window go to `to`? from: where it is, server: the origin that was typed, or null. 'yes', 'ask' (the server moved), 'browser' or 'no' */
export function mayGo(from, to, server) {
  let u, f; try { u = new URL(to); } catch { return 'no'; } try { f = new URL(from); } catch { f = null; }
  const at = u.protocol === SCHEME + ':' ? `${u.protocol}//${u.host}` : u.origin, was = f && (f.protocol === SCHEME + ':' ? `${f.protocol}//${f.host}` : f.origin);
  if (at === GAME || at === START) return was === GAME || was === START ? 'yes' : 'no';   // a website never opens the saved games
  if (!/^https?:$/.test(u.protocol)) return 'no';
  if (server && at === server) return 'yes';
  // signing in through Steam goes from the server to Steam and back (server/src/steam.mjs)
  if (server && STEAM.has(at) && (STEAM.has(was) || (was === server && u.pathname.startsWith('/openid/')))) return 'yes';
  if (server && was === server && u.protocol === 'https:' && u.hash.startsWith('#ll-take=')) return 'ask';   // OnlineLogin._moved in the page
  return 'browser';
}

/** what a page may ask of the computer */
export function mayUse(what, origin, server, details = {}) {
  if (origin !== GAME && !(server && origin === server)) return false;
  if (what === 'media') return !(details.mediaTypes || [details.mediaType]).includes('video');   // the microphone for the voice chat
  return ['pointerLock', 'fullscreen', 'clipboard-sanitized-write', 'persistent-storage', 'keyboardLock', 'screen-wake-lock'].includes(what);
}
