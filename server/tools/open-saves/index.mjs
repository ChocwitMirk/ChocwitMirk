// Opens the real game page with odd saves, one after the other, and says at once which of them keep the title screen from coming alive (L87).
// In v0.7.487 a shield lying on the Home Island did that, and no test saw it: this one does.
//
//   node tools/open-saves/index.mjs                 all of them (in server/; or: npm run saves)
//   node tools/open-saves/index.mjs raid outfit     only those with one of these words in their name
//   node tools/open-saves/index.mjs --list          their names
//
//   --page <folder>    another version of the game: the folder its index.html is in
//   --at-once 3        how many pages are open at the same time
//   --browser <file>   the browser to use, if Playwright can't find its own
//
// Needs Playwright and a browser, so it isn't part of `npm test`. Once: npm i --prefix /tmp/pw playwright && npx --prefix /tmp/pw playwright install chromium
// Then: PLAYWRIGHT=/tmp/pw npm run saves   (without PLAYWRIGHT it looks for an installation that `require` finds)
// Run it after a change to the page. All 41 take about 3 minutes on 4 processor cores.
//
// For each save it waits for the title screen, presses Enter Game and Play as a player does, and lets the game run for a few seconds.
//   ok      the game runs, and what the save is about is there
//   DEAD    the title screen or the game doesn't come: a player with such a save can't play
//   WRONG   it runs, but something broke on the way, or what was saved isn't there
// The last line counts them. The exit code is 1 if any save is DEAD or WRONG. Nothing is drawn, so it says nothing about how things look.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { oddSaves } from './saves.mjs';

const { values: opt, positionals: words } = parseArgs({ allowPositionals: true, options: { page: { type: 'string' }, 'at-once': { type: 'string', default: '3' }, browser: { type: 'string' }, list: { type: 'boolean' } } });
const here = (p) => fileURLToPath(new URL(p, import.meta.url)), GAME = path.resolve(opt.page ?? here('../../../games/looting-legends-playtest')), THREE_DIR = here('../../node_modules/three');
const saves = oddSaves().filter((s) => !words.length || words.some((w) => s.name.toLowerCase().includes(w.toLowerCase())));
if (opt.list || !saves.length) { console.log(saves.map((s) => s.name).join('\n') || 'No save has such a name. --list shows them all.'); process.exit(saves.length ? 0 : 1); }
if (!fs.existsSync(path.join(GAME, 'index.html'))) { console.log('No index.html in ' + GAME); process.exit(1); }

const { chromium } = createRequire(process.env.PLAYWRIGHT ? path.resolve(process.env.PLAYWRIGHT, 'x.js') : import.meta.url)('playwright');
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', jpg: 'image/jpeg', png: 'image/png' };
const START = 90e3, PLAY = 90e3, RUN = 3000;      // how long the title screen, and then the game, may take to come; how long the game then runs (ms)

const server = http.createServer((q, r) => {
  const file = path.join(GAME, path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/\/$/, '/index.html'));
  fs.readFile(file, (e, data) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[file.split('.').pop()] || 'application/octet-stream' }); r.end(e ? undefined : data); });
});

/** in the page, before anything else: put the save there, leave out the drawing, count the game's own frames */
function prepare(save) {
  if (!sessionStorage.getItem('odd')) { sessionStorage.setItem('odd', '1'); localStorage.clear(); for (const [k, v] of Object.entries(save)) localStorage.setItem(k, v); }
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[n] = function () {};
  window.__frames = 0; const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf((t) => { f(t); if (f.name === 'frame' && window.__lab) window.__frames++; });
}

const wait = (ms) => new Promise((yes) => setTimeout(yes, ms));
/** a page that hangs never answers, so nothing here waits for one for ever */
const within = (ms, p) => Promise.race([p, wait(ms).then(() => { throw new Error('the page hangs'); })]);
async function until(ms, ask) { const end = Date.now() + ms; for (;;) { const a = await within(Math.max(20e3, end - Date.now()), ask()); if (a) return a; if (Date.now() > end) return null; await wait(150); } }

async function open(browser, { save, has }) {
  const context = await browser.newContext({ viewport: { width: 640, height: 360 } }), broke = [];
  const said = (e) => { const at = /index\.html:(\d+)|\/:(\d+):\d+/.exec(e.stack ?? ''), s = String(e.message ?? e).split('\n')[0].slice(0, 200) + (at ? ` (index.html line ${at[1] ?? at[2]})` : ''); if (!broke.includes(s)) broke.push(s); };
  try {
    const page = await context.newPage(), press = (name) => page.evaluate((s) => { const b = document.querySelector(s); if (!b || !b.offsetParent) return false; b.click(); return true; }, name);
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => { const m = /\/npm\/three@[\d.]+\/([\w./-]+\.js)$/.exec(r.request().url()); return m ? r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(THREE_DIR, m[1])) }) : r.abort(); });
    let died = 0;
    page.on('pageerror', (e) => { said(e); died ||= Date.now(); });
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) said({ message: m.text(), stack: m.text() }); });
    await page.addInitScript(prepare, save);
    await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'commit', timeout: START });

    // the title screen lives once the page's script has come to its end. After an error it gets three more seconds, not the whole time
    const alive = await until(START, async () => (await page.evaluate(() => document.readyState !== 'loading' && !!window.__lab && !!document.querySelector('#home [data-act="enter"]')?.offsetParent)) || (died && Date.now() - died > 3000 && 'dead'));
    if (alive !== true) return ['DEAD', 'the title screen does not come alive', broke];
    if (!(await until(10e3, () => press('#home [data-act="enter"]')))) return ['DEAD', 'Enter Game does nothing', broke];
    const playing = await until(PLAY, async () => {
      await page.evaluate(() => { const n = document.getElementById('pname'); if (n && !n.value) n.value = 'Odd'; });
      if (!(await page.evaluate(() => window.__lab.hud.started))) await press('#play-btn');
      return page.evaluate(() => window.__lab.hud.started && !window.__homeOpen);
    });
    if (!playing) return ['DEAD', 'Play does nothing', broke];
    const there = await until(PLAY / 2, () => page.evaluate((s) => { const L = window.__lab; try { return !!new Function('L', `return ${s}`)(L); } catch (e) { return false; } }, has));
    // L116: what lies about gets its look bit by bit after you arrive. Here all of it at once, so that a thing that can't be made is found
    await until(PLAY / 2, () => page.evaluate(() => { try { return !window.__lab.dressThings?.(2000); } catch (e) { console.error(e.stack); return true; } }));
    const from = await page.evaluate(() => window.__frames); await wait(RUN);      // the answer may take a while on a busy computer (L116: after 20 s it said "the page hangs"); a page that really hangs never answers
    const frames = await within(60e3, page.evaluate(() => window.__frames)) - from;
    if (!frames) return ['DEAD', 'the game stands still', broke];
    if (!there) return ['WRONG', 'what was saved is not there: ' + has, broke];
    return broke.length ? ['WRONG', 'something broke', broke] : ['ok', '', broke];
  } catch (e) { return ['DEAD', String(e.message).split('\n')[0], broke]; } finally { await Promise.race([context.close().catch(() => {}), wait(5000)]); }
}

await new Promise((yes) => server.listen(0, '127.0.0.1', yes));
const browser = await chromium.launch({ executablePath: opt.browser, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const count = { ok: 0, WRONG: 0, DEAD: 0 }, began = Date.now(), queue = [...saves];
await Promise.all(Array.from({ length: Math.max(1, +opt['at-once'] || 1) }, async () => {
  for (let s; (s = queue.shift());) {
    const t = Date.now(), [how, why, broke] = await open(browser, s); count[how]++;
    console.log(`${how.padEnd(6)}${s.name}${why && ': ' + why}  (${Math.round((Date.now() - t) / 1000)} s)${broke.slice(0, 4).map((b) => '\n        ' + b).join('')}`);
  }
}));
console.log(`\n${saves.length} saves in ${Math.round((Date.now() - began) / 1000)} s: ${count.ok} ok, ${count.WRONG} wrong, ${count.DEAD} dead.`);
await Promise.race([browser.close(), wait(5000)]); server.close();
process.exit(count.WRONG + count.DEAD ? 1 : 0);
