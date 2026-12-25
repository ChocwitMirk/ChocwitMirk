// A bad connection, for testing: stands between players and a server and holds up everything that passes, both ways.
//
//   node tools/lag.mjs --to http://localhost:7171 --port 7272      then open http://localhost:7272 in the browser
//
//   --ping 200-600     milliseconds there and back, never the same twice; half of it each way
//   --lose 1           this many in a hundred bits get lost and are sent again: everything behind them waits 0.2 to 0.5 s
//   --break 15-40      every so many seconds nothing at all gets through for --gap (0 for never)
//   --gap 1-4          seconds
//   --all              the page itself comes slowly too. Needed in front of tools/tunnel.mjs with https, where the two look the same
//
// The order never changes, as on a real connection. Only the game's own connection (/ws) is slow; the page itself loads at full speed, unless you say --all.

import net from 'node:net';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const between = ([a, b]) => a + Math.random() * (b - a);
const span = (s) => { const [a, b = a] = String(s).split('-').map(Number); if (!(a >= 0 && b >= a)) throw new Error(`Not a number or a span like 100-300: ${s}`); return [a, b]; };

/** starts it. Returns { port, url, hold(seconds): nothing gets through for so long, cut(): every connection breaks, quiet: no breaks by itself, stop() } */
export async function startLag({ to, port = 0, ping = [200, 600], lose = 1, every = [15, 40], gap = [1, 4], all = false }) {
  const { hostname, port: there } = new URL(to), lines = new Set();
  let shut = 0;   // nothing gets through before this moment
  /** passes on what `from` says to `into`, later and in the same order */
  function carry(from, into, slow) {
    const queue = [];
    let last = 0, timer = null;
    const pass = () => {
      timer = null;
      while (queue.length) {
        const wait = Math.max(queue[0].at, slow() ? shut : 0) - Date.now();
        if (wait > 0) { timer = setTimeout(pass, wait); return; }
        const { bytes } = queue.shift();
        if (into.destroyed) continue;
        if (bytes) into.write(bytes); else into.end();
      }
    };
    const add = (bytes) => {
      const late = slow() ? between(ping) / 2 + (Math.random() * 100 < lose ? between([200, 500]) : 0) : 0;
      queue.push({ at: last = Math.max(last, Date.now() + late), bytes });
      if (!timer) pass();
    };
    from.on('data', add);
    from.on('end', () => add(null));
  }
  const server = net.createServer({ noDelay: true }, (a) => {
    const b = net.connect({ host: hostname, port: Number(there), noDelay: true }), line = { a, b, game: all };
    lines.add(line);
    a.once('data', (d) => { line.game ||= d.toString('latin1', 0, 8).startsWith('GET /ws'); });
    const gone = () => { lines.delete(line); a.destroy(); b.destroy(); };
    for (const s of [a, b]) { s.on('error', gone); s.on('close', gone); }
    carry(a, b, () => line.game); carry(b, a, () => line.game);
  });
  await new Promise((yes, no) => { server.once('error', no); server.listen(port, yes); });
  const hold = (seconds) => { shut = Math.max(shut, Date.now() + seconds * 1000); };
  let timer = null;
  const next = () => { if (every[1] > 0) timer = setTimeout(() => { hold(between(gap)); next(); }, between(every) * 1000); };
  next();
  const mine = server.address().port;
  return {
    port: mine, url: `http://localhost:${mine}`, hold,
    cut() { for (const l of [...lines]) if (l.game) { l.a.destroy(); l.b.destroy(); } },
    stop() { clearTimeout(timer); for (const l of [...lines]) { l.a.destroy(); l.b.destroy(); } return new Promise((r) => server.close(r)); },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values: v } = parseArgs({ options: { to: { type: 'string', default: 'http://localhost:7171' }, port: { type: 'string', default: '7272' }, ping: { type: 'string', default: '200-600' }, lose: { type: 'string', default: '1' }, break: { type: 'string', default: '15-40' }, gap: { type: 'string', default: '1-4' }, all: { type: 'boolean', default: false } } });
  const lag = await startLag({ to: v.to, port: Number(v.port), ping: span(v.ping), lose: Number(v.lose), every: span(v.break), gap: span(v.gap), all: v.all });
  console.log(`A bad connection to ${v.to}: ${lag.url}`);
}
