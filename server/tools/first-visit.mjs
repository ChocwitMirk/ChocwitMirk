// The first visit of a new player, on a real server with the real page: is the Home Island there when they enter? (v0.7.499 put whoever took
// their time over the forms on an empty sea, and no test in Node sees the page start.)
//
//   npm run first-visit                    about 3 minutes
//   npm run first-visit -- --page <folder> another copy of the page     --shots <start of a file name> a picture of each
//
// Needs Playwright (npm i playwright, or an installation that `require` finds) and its Chromium. Its server and database are its own and temporary.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parseConfig } from '../src/config.mjs';
import { createLog } from '../src/log.mjs';
import { startServer } from '../src/main.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const { values: opt } = parseArgs({ options: { page: { type: 'string' }, shots: { type: 'string' }, browser: { type: 'string' } } });
const THREE_DIR = fileURLToPath(new URL('../node_modules/three', import.meta.url)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-first-')), { config } = parseConfig('[server]\nport = 0\n');
config.database.file = path.join(dir, 'world.db');
const server = await startServer({ config, log: createLog({ quiet: true }), ...(opt.page && { gameDir: path.resolve(opt.page) }) });
const browser = await chromium.launch({ executablePath: opt.browser, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

/** opens the page and goes in. secs: how long they think over the forms, 0 for somebody quick; again: they reload the page, still signed in; stay: the page stays open for that */
async function visit(who, { name, secs = 0, again = false, stay = false }) {
  const page = who.page ??= await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(), errors = [];
  page.removeAllListeners('pageerror'); page.on('pageerror', (e) => errors.push(e.message));
  if (!again) await page.route(/^https:\/\//, (r) => { const m = /three@[\d.]+\/([\w./-]+\.js)$/.exec(r.request().url()); return m ? r.fulfill({ path: path.join(THREE_DIR, m[1]), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }) : r.abort(); });
  if (again) await page.reload({ waitUntil: 'domcontentloaded', timeout: 90000 }); else await page.goto(`http://localhost:${server.port}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.__lab, null, { timeout: 90000 });
  const submit = () => page.evaluate(() => document.querySelector('#home .ol form').requestSubmit());
  await page.evaluate(() => [...document.querySelectorAll('#home button')].find((b) => b.textContent.trim() === 'Enter Game').click());
  if (!again) {
    await page.waitForSelector('#home .ol form'); await page.evaluate(() => document.querySelector('[data-go=register]').click());
    await page.fill('[name=account]', `${name.toLowerCase()}_1`); for (const f of ['password', 'again']) await page.fill(`[name=${f}]`, 'my first visit');
    await submit(); await page.waitForSelector('#home .ol [name=name]', { timeout: 60000 });
    await wait(secs * 1000);
    await page.fill('[name=name]', name); await submit();
  }
  await page.waitForSelector('#home .ol li button', { timeout: 60000 }); await submit();
  await page.waitForFunction(() => window.__lab.hud.started, null, { timeout: 120000 });
  await wait(3000);
  const at = await page.evaluate(() => { const { world, ctrl } = window.__lab, P = ctrl.pos; return { map: !!(world.terrain && world.terrain.heights), x: +P.x.toFixed(1), y: +P.y.toFixed(1), z: +P.z.toFixed(1), water: world.waterLevel }; });
  if (opt.shots) await page.screenshot({ path: `${opt.shots}-${name}${again ? '-again' : ''}.jpg`, type: 'jpeg', quality: 80, timeout: 60000 });
  if (!stay) await page.close();      // without a graphics card two running games are too much for one computer
  return { ok: at.map && !(at.y < at.water) && !errors.length, ...at, errors };
}

let bad = 0;
try {
  const people = [{}, {}];
  for (const [what, who, o] of [['quick over the forms', 0, { name: 'Quick' }], ['half a minute over the name', 1, { name: 'Slowly', secs: 30, stay: true }], ['the same one again', 1, { name: 'Slowly', again: true }]]) {
    const { ok, ...at } = await visit(people[who], o).catch((e) => ({ ok: false, error: e.message.split('\n')[0] }));
    if (!ok) bad++;
    console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}: ${JSON.stringify(at)}`);
  }
} finally { await browser.close(); await server.stop(); fs.rmSync(dir, { recursive: true, force: true }); }
console.log(bad ? `${bad} of 3 don't stand on the Home Island.` : 'All 3 stand on the Home Island.');
process.exit(bad ? 1 : 0);
