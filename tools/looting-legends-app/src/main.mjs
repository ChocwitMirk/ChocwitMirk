// Looting Legends in a window of its own. The page is the same as in the browser and knows nothing of this app: no preload, no bridge, no Node in it.
//   looting-legends://start/   the start page: alone, or a server's address
//   looting-legends://game/    the game from the app's own folder (single player). Its saves hang on this address, see rules.mjs
//   http(s)://<server>/        a server's own page, so page and server always fit together
import { app, BrowserWindow, Menu, dialog, protocol, session, shell } from 'electron';
import fs from 'node:fs'; import path from 'node:path'; import { Readable } from 'node:stream'; import { fileURLToPath } from 'node:url';
import { GAME, SCHEME, START, fileOf, mayGo, mayUse, rangeOf, serverAddress, typeOf } from './rules.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAME_DIR = app.isPackaged ? path.join(process.resourcesPath, 'game') : path.resolve(HERE, '../../../games/looting-legends-playtest');

// where the saves are: one fixed folder, whatever the version or the folder of the app. --saves=<folder> is for trying things out
app.setName('Looting Legends');
const other = app.commandLine.getSwitchValue('saves');
app.setPath('userData', other ? path.resolve(other) : path.join(app.getPath('appData'), 'Looting Legends'));
app.commandLine.appendSwitch('force_high_performance_gpu');   // a laptop with two graphics cards
app.commandLine.appendSwitch('disable-component-update');     // parts of Chrome the game doesn't use, fetched from Google
protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

let win = null, server = null;
const originOf = (url) => { try { const u = new URL(url); return u.protocol === SCHEME + ':' ? `${u.protocol}//${u.host}` : u.origin; } catch { return ''; } };
const outside = (url) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); };

async function answer(req) {
  const u = new URL(req.url), head = { 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }, no = (status) => new Response(null, { status, headers: head });
  if (req.method !== 'GET' && req.method !== 'HEAD') return no(405);
  const start = u.host === 'start', root = start ? path.join(HERE, 'start') : u.host === 'game' ? GAME_DIR : null, file = root && fileOf(root, req.url);
  const st = file && await fs.promises.stat(file).catch(() => null); if (!st || !st.isFile()) return no(404);
  if (start) head['content-security-policy'] = "default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; form-action 'self'";
  const part = rangeOf(req.headers.get('range'), st.size); if (part === false) return no(416);
  const [from, to] = part || [0, st.size - 1]; Object.assign(head, { 'content-type': typeOf(file), 'content-length': String(st.size ? to - from + 1 : 0), 'accept-ranges': 'bytes' });
  if (part) head['content-range'] = `bytes ${from}-${to}/${st.size}`;
  return new Response(req.method === 'HEAD' || !st.size ? null : Readable.toWeb(fs.createReadStream(file, { start: from, end: to })), { status: part ? 206 : 200, headers: head });
}

const home = (words) => { server = null; return win.loadURL(`${START}/${words ? '?say=' + encodeURIComponent(words) : ''}`); };
function join(typed) {
  const a = serverAddress(typed); if (a.error) return home(a.error);
  server = a.origin; return win.loadURL(server + '/').catch(() => {});   // did-fail-load says it
}

/** a link or a form wants the window to go somewhere */
function going(e, to) {
  const from = win.webContents.getURL();
  if (originOf(from) === START && originOf(to) === START && new URL(to).pathname === '/join') { e.preventDefault(); join(new URL(to).searchParams.get('server')); return; }
  const go = mayGo(from, to, server); if (go === 'yes') return;
  e.preventDefault(); if (go === 'browser') outside(to);
  if (go === 'ask') {
    const at = new URL(to).origin, n = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['Go There', 'Stay'], defaultId: 0, cancelId: 1, message: `This server has a new address: ${at}`, detail: 'Go on there?' });
    if (n === 0) { server = at; win.loadURL(to).catch(() => {}); }
  }
}

function open() {
  win = new BrowserWindow({ width: 1280, height: 800, minWidth: 640, minHeight: 400, backgroundColor: '#14161c', title: 'Looting Legends', show: false,
    webPreferences: { nodeIntegration: false, nodeIntegrationInWorker: false, nodeIntegrationInSubFrames: false, contextIsolation: true, sandbox: true, webSecurity: true, webviewTag: false, spellcheck: false, autoplayPolicy: 'no-user-gesture-required' } });
  win.once('ready-to-show', () => { win.maximize(); win.show(); }); win.on('closed', () => { win = null; });
  const web = win.webContents;
  web.on('will-navigate', (e) => going(e, e.url)); web.on('will-redirect', (e) => { if (e.isMainFrame) going(e, e.url); });
  web.on('will-frame-navigate', (e) => { if (!e.isMainFrame && !/^(about|blob|data):/.test(e.url) && mayGo(web.getURL(), e.url, server) !== 'yes') e.preventDefault(); });
  web.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; }); web.on('will-attach-webview', (e) => e.preventDefault());
  // the page asks to stay when something isn't saved yet. Without this the window just wouldn't close, and say nothing
  web.on('will-prevent-unload', (e) => { if (dialog.showMessageBoxSync(win, { type: 'warning', buttons: ['Stay', 'Leave Anyway'], defaultId: 0, cancelId: 0, message: 'Something is not saved yet.', detail: 'Leave anyway? What was not saved is lost.' }) === 1) e.preventDefault(); });
  web.on('did-fail-load', (_e, code, why, url, main) => { if (main && code !== -3) home(`${originOf(url).replace(/^https?:\/\//, '')} doesn't answer (${why || code}). Is the server running, and the address right?`); });
  web.on('render-process-gone', (_e, d) => { if (d.reason !== 'clean-exit' && win) { dialog.showMessageBoxSync(win, { type: 'error', message: 'The game stopped.', detail: `Reason: ${d.reason}. It starts again from your last save.` }); home(); } });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Game', submenu: [{ label: 'Start Page', click: () => home() }, { label: 'Load Again', click: () => win && win.webContents.reload() }, { label: 'Folder with the Saves', click: () => shell.openPath(app.getPath('userData')) }, { type: 'separator' }, { label: 'Exit', role: 'quit' }] },
    { label: 'Window', submenu: [{ role: 'togglefullscreen' }, { role: 'minimize' }, ...(app.isPackaged ? [] : [{ role: 'toggleDevTools' }])] }]));
  win.setMenuBarVisibility(false); win.autoHideMenuBar = true;
  home();
}

if (!app.requestSingleInstanceLock()) app.quit();   // two at once would save over each other
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    protocol.handle(SCHEME, (req) => answer(req).catch(() => new Response(null, { status: 500 })));
    const s = session.defaultSession; s.setSpellCheckerEnabled(false);   // or it fetches word lists from Google
    s.setPermissionRequestHandler((web, what, done, d) => done(mayUse(what, originOf(d.requestingUrl || web.getURL()), server, d)));
    s.setPermissionCheckHandler((_web, what, origin, d) => mayUse(what, originOf(origin), server, d));
    open();
  });
}
