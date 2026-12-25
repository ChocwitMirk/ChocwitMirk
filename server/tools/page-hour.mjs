// Plays the single-player page by itself for as long as you like, and writes down whether it gets slower or fills the memory (L56).
//
//   node tools/page-hour.mjs --quality high --minutes 60 --out high.txt
//
// Needs Playwright (npm i playwright, or an installation that `require` finds) and its Chromium.
//
// Each round visits six maps. On every map it walks, fights five creatures, and at home and on the Home Island builds a house with
// furniture and a field, batters and burns it, and takes it down. Then it goes back to the Home Island's start, clears out the
// memory and measures there. The graphics card's work is counted, not done, so "ms" is the game's own time for a frame.
//
//   js, ab      megabytes of the game's data, and of its big number lists (shapes, maps)
//   draws, ms   draw calls and time for one frame
//   buf, tex, vao, prog, fb   what the graphics card really holds. "geo" and "texI" are three.js's own counts: texI also counts
//               pictures the browser has cleared out by itself, so it climbs and means nothing
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { chromium } = createRequire(import.meta.url)('playwright');
const { values: opt } = parseArgs({ options: { quality: { type: 'string', default: 'high' }, minutes: { type: 'string', default: '60' }, rounds: { type: 'string', default: '999' }, out: { type: 'string', default: 'page-hour.txt' } } });
const here = (p) => fileURLToPath(new URL(p, import.meta.url)), GAME = here('../../games/looting-legends-playtest'), THREE_DIR = here('../node_modules/three');
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', jpg: 'image/jpeg', png: 'image/png' };
const MAPS = ['rookgaard', 'lootalulu', 'newisland', 'mainland', 'homestead', 'island'], BUILD_ON = ['homestead', 'island'];
const began = Date.now(), minutes = () => (Date.now() - began) / 60000;
const log = (...a) => { const line = minutes().toFixed(1) + ' ' + a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '); console.log(line); fs.appendFileSync(opt.out, line + '\n'); };

/** the game's folder on a local address; the page gets one extra line, so that this file can reach its insides */
const HOOK = 'const poison = { left: 0, t: 0 };';
const server = http.createServer((q, r) => {
  const file = path.join(GAME, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  fs.readFile(file, (e, data) => {
    if (e) { r.writeHead(404); r.end(); return; }
    if (file.endsWith('index.html')) data = data.toString().replace(HOOK, HOOK + ' window.__ev = (s) => eval(s);');
    r.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] || 'application/octet-stream' }); r.end(data);
  });
});

/** in the page, before anything else: count what the graphics card holds, and skip the drawing itself */
function countGraphics() {
  const g = WebGL2RenderingContext.prototype, L = window.__gl = { calls: 0, buf: 0, tex: 0, vao: 0, prog: 0, fb: 0 };
  for (const [k, make, drop] of [['buf', 'createBuffer', 'deleteBuffer'], ['tex', 'createTexture', 'deleteTexture'], ['vao', 'createVertexArray', 'deleteVertexArray'], ['prog', 'createProgram', 'deleteProgram'], ['fb', 'createFramebuffer', 'deleteFramebuffer']]) {
    const cleared = new FinalizationRegistry(() => L[k]--), create = g[make], remove = g[drop];
    g[make] = function () { const o = create.call(this); if (o) { L[k]++; cleared.register(o, 0, o); } return o; };
    g[drop] = function (o) { if (o && cleared.unregister(o)) L[k]--; return remove.call(this, o); };
  }
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) g[n] = function () { L.calls++; };
  const frames = window.__frames = [], raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf((t) => {
    if (f.name !== 'frame') { f(t); return; }      // the game's own frame, not a menu's
    const a = performance.now(), c = L.calls; f(t); if (L.calls > c) frames.push([performance.now() - a, L.calls - c]);      // on Low the game leaves out every other frame (30 a second)
  });
}

// ---- what the player does; each of these runs inside the page
const WALK = `(() => { const a = Math.random() * 6.28, d = 15 + Math.random() * 40, s = safeSpawn({ x: SPAWN.x + Math.cos(a) * d, z: SPAWN.z + Math.sin(a) * d, facing: a }); ctrl.reset(s, a); rig.yaw = a; })()`;
const FOES = `(() => { const P = ctrl.pos; window.__foes = []; for (const [i, k] of ['Troll', 'Rat', 'Goblin', 'Dwarf Soldier', 'Giant Spider'].entries()) creatures.spawn(k, P.x + 2 + i, P.z + 2, 0).then((r) => window.__foes && __foes.push(r), () => {}); })()`;
const HIT = `(() => { for (const r of __foes) if (!r.dead) creatures.hit(r, r.maxHp * 0.4 + 1, ctrl.pos.x, ctrl.pos.z, {}); })()`;
const HOUSE = `(() => {
  const P = ctrl.pos, own = build.owner, L = window.__house = [];
  const add = (p) => { try { L.push(build.addPiece({ tier: 'wood', a: 0, owner: own, ...p })); } catch (e) { console.error('piece', p.kind, String(e)); } };
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const x = P.x + 20 + i * 3, z = P.z + j * 3, y = P.y + 0.3;
    add({ kind: 'foundation', x, z, y: P.y, tier: ['wood', 'thatch', 'stone'][(i + j) % 3] });
    if (i % 7 === 0 || j % 7 === 0) add({ kind: ['wall', 'window', 'door'][(i + j) % 3], x, z: z - 1.5, y });
    if (i % 2) add({ kind: 'ceiling', x, z, y });
    if (i < 3 && j < 3) add({ kind: 'bed', x, z, y });
  }
  decorList().filter((D) => D.id).slice(0, 60).forEach((D, i) => add({ kind: 'decor', d: D.id, it: D.it, x: P.x + 20.8 + (i % 8) * 3, y: P.y + 0.35, z: P.z + Math.floor(i / 8) * 3 + 0.8 }));
  window.__plots = [];
  if (crops.area) {
    const W = crops.world.plots(crops.area);
    for (let i = 0; i < 60; i++) { const x = Math.floor(P.x - 14 + i % 10) + 0.5, z = Math.floor(P.z - 10 + Math.floor(i / 10)) + 0.5, id = plotId(x, z); W[id] = { id, x, z, crop: [2684, 2694, 2680, 2682][i % 4], stage: i % 4, grownMs: 9e9, at: Date.now(), wetUntil: 0, harvests: 0, owner: own }; __plots.push(id); }
    crops.sync();
  }
  return L.length; })()`;
const BATTER = `(() => { __house.forEach((q, i) => { if (!build.pieces.includes(q)) return; if (i % 3 === 0) build.damage(q, q.maxHp * 0.6, { smasher: 3 }); else if (i % 9 === 1) build.ignite(q); }); })()`;
const TAKE_DOWN = `(() => { for (const q of __house) if (build.pieces.includes(q)) build.destroyPiece(q); window.__house = null;
  if (crops.area) { const W = crops.world.plots(crops.area); for (const id of __plots) delete W[id]; crops.sync(); } return build.pieces.length; })()`;

fs.writeFileSync(opt.out, '');
await new Promise((yes) => server.listen(0, yes));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), wait = (ms) => page.waitForTimeout(ms), run = (s) => page.evaluate((s) => __ev(s), s);
  let errors = 0;
  page.on('pageerror', (e) => log('PAGE ERROR', e.message.slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text()) && errors++ < 15) log('ERROR', m.text().slice(0, 200)); });
  await page.addInitScript(countGraphics);
  await page.route(/^https:\/\//, (rt) => { const m = rt.request().url().match(/three@0\.160\.0\/(.*)$/); return m ? rt.fulfill({ path: path.join(THREE_DIR, m[1]), contentType: 'text/javascript' }) : rt.abort(); });
  await page.goto(`http://localhost:${server.address().port}/`, { timeout: 60000 });
  await page.waitForFunction(() => window.__ev && window.__lab && __lab.mountLab && __lab.mountLab.ready, null, { timeout: 90000, polling: 500 });
  await page.evaluate(() => { [...document.querySelectorAll('button')].find((b) => /^Enter Game$/.test(b.textContent.trim())).click(); document.getElementById('pname').value = 'Tess'; });
  await wait(900); await page.evaluate(() => document.getElementById('play-btn').click()); await wait(3000);
  await run(`gfx.setPreset('${opt.quality === 'low' ? 'low' : 'high'}'), setGod(true), inv.data.leftTutorial = true, inv.addExp(expForLevel(30)), build.free = true, 1`);
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');

  const measure = async (what) => {
    await run('ctrl.reset(safeSpawn(SPAWN), SPAWN.facing), rig.yaw = SPAWN.facing, 1'); await wait(2500);
    for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await wait(400); }
    await page.evaluate(() => { __frames.length = 0; }); await wait(3000);
    const heap = await cdp.send('Runtime.getHeapUsage'), M = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
    const seen = await page.evaluate(() => {
      const middle = (i) => { const a = __frames.map((x) => x[i]).sort((x, y) => x - y); return a.length ? +a[a.length >> 1].toFixed(1) : 0; }, mem = __ev('renderer.info.memory'), { calls, ...gl } = __gl;
      let objs = 0; __ev('scene').traverse(() => objs++);
      return { ms: middle(0), draws: middle(1), fps: Math.round(__frames.length / 3), creatures: __ev('creatures.list.length'), objs, geo: mem.geometries, texI: mem.textures, ...gl };
    });
    log(what, { js: Math.round(heap.usedSize / 1e6), ab: Math.round((heap.backingStorageSize || 0) / 1e6), nodes: M.Nodes, listeners: M.JSEventListeners, ...seen });
  };
  await wait(4000); await measure('start');
  for (let round = 1; minutes() < +opt.minutes && round <= +opt.rounds; round++) {
    for (const map of MAPS) {
      if (!(await run(`switchArea('${map}')`))) log('could not travel to', map);
      await wait(1500);
      for (let i = 0; i < 3; i++) { await run(WALK); await page.keyboard.down('KeyW'); await wait(1200); await page.keyboard.up('KeyW'); }
      await run(FOES); await wait(2500);
      for (let i = 0; i < 3; i++) { await run(HIT); await page.mouse.down(); await wait(250); await page.mouse.up(); }
      await wait(800); await run('window.__foes = null, 1');
      if (!BUILD_ON.includes(map)) continue;
      const pieces = await run(HOUSE); await wait(2500); await run(BATTER); await wait(3000);
      const left = await run(TAKE_DOWN); await wait(1500);
      if (left) log(`${left} of ${pieces} pieces left standing on`, map);
    }
    await measure('round ' + round);
  }
} finally { await browser.close(); server.close(); }
