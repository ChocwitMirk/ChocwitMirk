// Starts the Looting Legends server: settings, game code, every piece in this folder (see ../WIRING.md), the web server,
// the WebSocket and the tick. Run it with "npm start", or as LootingLegendsServer.exe (tools/build-exe.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';
import { loadConfig } from './config.mjs';
import { createEvents } from './events.mjs';
import { createHttp } from './http.mjs';
import { createLog } from './log.mjs';
import { present } from './players.mjs';
import { startTick } from './tick.mjs';
import { createWs } from './ws.mjs';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(SRC);
const OWN = new Set(['main', 'config', 'events', 'http', 'log', 'tick', 'ws']);
const SAVE_EVERY_MS = 60000;

/** Every piece that exists: src/<name>.mjs and src/<name>/index.mjs. Map name -> module. A piece that's there but broken throws. */
export async function loadPieces(dir = SRC) {
  const pieces = new Map();
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const name = e.isDirectory() ? e.name : e.name.endsWith('.mjs') ? e.name.slice(0, -4) : null;
    const file = path.join(dir, e.name, e.isDirectory() ? 'index.mjs' : '');
    if (!name || (dir === SRC && OWN.has(name)) || !fs.existsSync(file)) continue;
    try { pieces.set(name, await import(pathToFileURL(file).href)); }
    catch (cause) { throw new Error(`The server piece "${name}" doesn't load: ${cause.message}`, { cause }); }
  }
  return pieces;
}

/** Start-up order: db, world, then the rest alphabetically. Shutdown is the reverse. */
export function startOrder(names) {
  const rank = (n) => (n === 'db' ? 0 : n === 'world' ? 1 : 2);
  return [...names].sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0));
}

/**
 * Start a server. opts: config (parsed), log, and for tests: pieces, protocol, game, gameDir, limits, areas (only these: building them
 * all takes most of the start).
 * Returns { ctx, port, stop() }.
 */
export async function startServer({ config, log, pieces, protocol, game, gameDir = path.dirname(GAME_PAGE), limits, areas }) {
  pieces ??= await loadPieces();
  const protocolFile = path.join(ROOT, 'shared/protocol.mjs');
  if (protocol === undefined) protocol = fs.existsSync(protocolFile) ? await import(pathToFileURL(protocolFile).href) : null;
  if (!protocol) log.warn('shared/protocol.mjs is missing (task S03), so every game message will be refused');
  if (!game) {
    const r = loadGameModules();
    if (!r.loaded.length) throw new Error(`No game code found in ${GAME_PAGE}`);
    log.info(`Loaded ${r.loaded.length} of ${r.loaded.length + r.failed.length} game modules (the rest only draw)`);
    game = r.modules;
  }
  const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const events = createEvents(log);
  const ctx = {
    config, log, game, db: pieces.get('db') ?? null, world: pieces.get('world') ?? null, players: new Map(),
    tick: { now: Date.now(), dt: 0, n: 0 }, protocolVersion: protocol?.PROTOCOL_VERSION ?? 1, on: events.on, emit: events.emit, onlyAreas: areas,
  };

  const routes = [], handlers = new Map(), started = [];
  for (const [name, piece] of pieces) {
    routes.push(...(piece.routes ?? []));
    for (const [t, fn] of Object.entries(piece.messages ?? {})) {
      if (handlers.has(t)) throw new Error(`Two server pieces handle "${t}" messages; one of them is "${name}"`);
      handlers.set(t, present(t, fn));
    }
  }
  const stopPieces = async () => {
    for (const name of started.reverse()) {
      try { await pieces.get(name).stop?.(ctx); } catch (e) { log.error(`${name} didn't stop cleanly`, e); }
    }
  };

  const web = createHttp(ctx, { routes, gameDir, version, limits });
  const sockets = createWs(ctx, web, { handlers, check: protocol?.check ?? null, limits });
  try {
    for (const name of startOrder(pieces.keys())) {
      started.push(name);
      await pieces.get(name).start?.(ctx);
    }
    await new Promise((resolve, reject) => {
      web.once('error', reject);
      web.listen(config.server.port, () => { web.off('error', reject); resolve(); });
    });
  } catch (e) {
    await stopPieces();
    if (e.code === 'EADDRINUSE') throw new Error(`Port ${config.server.port} is already in use. Is the server already running? You can change the port in server.ini.`);
    throw e;
  }
  web.on('error', (e) => log.error('Web server error', e));
  const tick = startTick(ctx, pieces);
  const saver = setInterval(() => ctx.emit('save'), SAVE_EVERY_MS);
  log.info(`Pieces running: ${[...pieces.keys()].join(', ') || 'none yet'}`);

  let stopping = null;
  const stop = (message = 'The server is shutting down. Your character is safe.') => (stopping ??= (async () => {
    ctx.stopping = true;   // nobody chose to leave now (raids.mjs)
    tick.stop();
    clearInterval(saver);
    const closed = new Promise((r) => web.close(r)); // no new requests
    await sockets.stop(message);
    web.closeIdleConnections();
    const hurry = setTimeout(() => web.closeAllConnections(), 2000);
    await closed; // requests that were running may still use the database
    clearTimeout(hurry);
    await ctx.emit('save');
    await stopPieces();
  })());
  ctx.shutdown = stop;
  return { ctx, web, port: web.address().port, stop };
}

/** The program itself. home: the folder with server.ini, the data and the logs. */
export async function run({ home = ROOT } = {}) {
  let log = createLog();
  try {
    const { config, warnings, created } = loadConfig(path.join(home, 'server.ini'), path.join(ROOT, 'server.example.ini'));
    log = createLog({ dir: path.join(home, 'data/logs') });
    if (created) log.info(`Made a new settings file: ${path.join(home, 'server.ini')}`);
    for (const w of warnings) log.warn(`server.ini ${w}`);
    const server = await startServer({ config, log });

    let leaving = false;
    const leave = async (why, code) => {
      if (leaving) { if (why === 'Ctrl+C') { log.warn('Stopping without waiting'); process.exit(1); } return; }
      leaving = true;
      log.info(`Shutting down (${why})...`);
      setTimeout(() => { log.error('Shutting down took too long'); process.exit(1); }, 15000).unref();
      await server.stop();
      log.info('Everything is saved. Goodbye!');
      process.exit(code);
    };
    process.on('SIGINT', () => leave('Ctrl+C', 0));
    process.on('SIGTERM', () => leave('asked to stop', 0));
    process.on('SIGHUP', () => leave('window closed', 0)); // Windows: the console window's X
    if (process.platform === 'win32') process.on('SIGBREAK', () => leave('Ctrl+Break', 0));
    process.on('uncaughtException', (e) => { log.error('Unexpected error', e); leave('unexpected error', 1); });
    log.info(`"${config.server.name}" is running. Open http://localhost:${server.port} to play. Type help for commands, Ctrl+C to stop.`);
    return server;
  } catch (e) {
    log.error(`The server couldn't start: ${e.message}`, e.cause);
    process.exitCode = 1;
    return null;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) run();
