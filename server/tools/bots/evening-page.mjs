// The ninth player of an evening (evening.mjs --page): the real game page in a browser. It signs up as any player does, is put beside the
// others in every scene, and only looks. What the graphics card is asked to do is counted, not done, except for a picture now and then.
//
//   ms, draws       the game's own time for one frame, and its draw calls, in the middle
//   js, ab          megabytes of the game's data, and of its big number lists (shapes, maps), after clearing out the memory
//   buf, tex, vao   what the graphics card holds; objs: things in the scene
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NAME = 'Watcher', THREE_DIR = fileURLToPath(new URL('../../node_modules/three', import.meta.url));

/** in the page, before anything else */
function countGraphics() {
  const g = WebGL2RenderingContext.prototype, L = window.__gl = { calls: 0, show: false, buf: 0, tex: 0, vao: 0 };
  for (const [k, make, drop] of [['buf', 'createBuffer', 'deleteBuffer'], ['tex', 'createTexture', 'deleteTexture'], ['vao', 'createVertexArray', 'deleteVertexArray']]) {
    const cleared = new FinalizationRegistry(() => L[k]--), create = g[make], remove = g[drop];
    g[make] = function () { const o = create.call(this); if (o) { L[k]++; cleared.register(o, 0, o); } return o; };
    g[drop] = function (o) { if (o && cleared.unregister(o)) L[k]--; return remove.call(this, o); };
  }
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { const real = g[n]; g[n] = function (...a) { L.calls++; if (L.show) real.apply(this, a); }; }
  const frames = window.__frames = [], raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => (f.name !== 'frame' ? raf(f) : setTimeout(() => raf((t) => {      // 10 frames a second: enough to live in, and it leaves the processor to the server
    const a = performance.now(), c = L.calls; f(t); if (L.calls > c) { frames.push([performance.now() - a, L.calls - c]); if (frames.length > 20000) frames.splice(0, 10000); }
  }), 85));
}

/** in the page, once the game runs: remember every shape that is drawn, and what drew it first */
function rememberShapes() {
  const R = __lab.renderer, real = R.renderBufferDirect.bind(R), seen = new WeakSet(), all = window.__shapes = new Set();
  R.renderBufferDirect = function (cam, scene, geo, mat, o, group) {
    if (!seen.has(geo)) {
      seen.add(geo);
      const names = []; for (let q = o; q && q !== __lab.scene; q = q.parent) if (q.name && names.length < 4) names.push(q.name);
      const size = geo.parameters && Object.values(geo.parameters).filter((v) => typeof v === 'number').slice(0, 4).map((v) => +v.toFixed(3)).join('x');
      const row = { geo: new WeakRef(geo), what: `${names.reverse().join(' > ') || '(no name)'} ${o.type} ${geo.type}`, size: size ? ` ${size}` : '' };
      all.add(row); geo.addEventListener('dispose', () => all.delete(row));
    }
    return real(cam, scene, geo, mat, o, group);
  };
}
/** the shapes the graphics card still has that nothing in the scene uses, how many of each. `kept`: the game has them for next time.
 *  `lost`: the game has forgotten them without dispose(), so three.js never lets go of them; these only ever get more (with their size, to find them in the page). `used`: what the scene draws now */
function leftShapes() {
  const used = new Set(), now = {}, kept = {}, lost = {}, most = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 40));
  __lab.scene.traverse((o) => { if (o.geometry) used.add(o.geometry); });
  for (const row of __shapes) { const g = row.geo.deref(), k = row.what.replace(/\d+/g, '#') + (g ? '' : row.size), o = used.has(g) ? now : g ? kept : lost; o[k] = (o[k] || 0) + 1; }
  return { shapes: __shapes.size, left: { lost: most(lost), kept: most(kept), used: most(now) }, lost: Object.values(lost).reduce((a, b) => a + b, 0) };
}

export async function watch({ url, log, shots }) {
  const { chromium } = createRequire(import.meta.url)('playwright'), errors = {};
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const wrong = (m) => { const k = m.slice(0, 300).replace(/\d+/g, '#'); if (!errors[k]) log(`PAGE: ${m.slice(0, 500)}`); errors[k] = (errors[k] || 0) + 1; };
  page.on('pageerror', (e) => wrong(`${e.message} ${String(e.stack).split('\n').slice(1, 4).join(' ')}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) wrong(m.text()); });
  page.on('crash', () => wrong('the page crashed'));
  await page.addInitScript(countGraphics);
  await page.route(/^https:\/\//, (rt) => { const m = rt.request().url().match(/three@0\.160\.0\/(.*)$/); return m ? rt.fulfill({ path: path.join(THREE_DIR, m[1]), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }) : rt.abort(); });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => window.__lab, null, { timeout: 90000 });
  const submit = () => page.evaluate(() => document.querySelector('#home .ol form').requestSubmit());
  await page.evaluate(() => [...document.querySelectorAll('#home button')].find((b) => b.textContent.trim() === 'Enter Game').click());
  await page.waitForSelector('#home .ol form'); await page.evaluate(() => document.querySelector('[data-go=register]').click());
  await page.fill('[name=account]', 'watcher_1'); for (const f of ['password', 'again']) await page.fill(`[name=${f}]`, 'only looking on');
  await submit(); await page.waitForSelector('#home .ol [name=name]', { timeout: 30000 }); await page.fill('[name=name]', NAME);
  await submit(); await page.waitForSelector('#home .ol li button', { timeout: 30000 }); await submit();
  await page.waitForFunction(() => window.__lab.hud.started, null, { timeout: 90000 });
  await page.evaluate(rememberShapes);
  const cdp = await page.context().newCDPSession(page);
  const middle = () => page.evaluate(() => { const m = (i) => { const a = __frames.map((x) => x[i]).sort((x, y) => x - y); return a.length ? +a[a.length >> 1].toFixed(1) : 0; }, r = { ms: m(0), draws: m(1), frames: __frames.length }; __frames.length = 0; return r; });
  let n = 0;
  return {
    errors,
    /** beside somebody for as long as the scene lasts */
    async follow(ask, players, end) {
      this.ask = ask;
      const whom = players[(n * 5) % players.length], shot = shots && n % 3 === 0 ? `${shots}-${String(n).padStart(3, '0')}.jpg` : null;
      n++;
      await wait(4000); await ask('watch', { name: NAME, id: whom.id }); await wait(4000); await middle();
      for (let i = 0; Date.now() < end - 9000; i++) {
        await ask('watch', { name: NAME, id: whom.id }); await wait(6000);
        if (i === 1 && shot) { await page.evaluate(() => { __gl.show = true; }); await wait(1500); await page.screenshot({ path: shot, type: 'jpeg', quality: 80, timeout: 20000 }).catch((e) => log(`no picture: ${e.message.split('\n')[0]}`)); await page.evaluate(() => { __gl.show = false; }); }
      }
      return middle().catch((e) => { wrong(`the page doesn't answer: ${e.message}`); return null; });
    },
    async measure() {
      await this.ask('home', { name: NAME }); await wait(7000);
      for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await wait(300); }
      await middle(); await wait(2500);
      const heap = await cdp.send('Runtime.getHeapUsage'), seen = await page.evaluate(() => { let objs = 0; __lab.scene.traverse(() => objs++); const { buf, tex, vao } = __gl; return { objs, buf, tex, vao, area: __lab.areaKey, creatures: __lab.creatures.list.length }; });
      const { shapes, left, lost } = await page.evaluate(leftShapes); this.left = left;
      return { shapes, lost, js: Math.round(heap.usedSize / 1e6), ab: Math.round((heap.backingStorageSize || 0) / 1e6), ...(await middle()), ...seen };
    },
    stop: () => browser.close(),
  };
}
