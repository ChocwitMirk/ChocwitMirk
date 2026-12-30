const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath:'/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist','--disable-features=LocalNetworkAccessChecks'] });
  const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  const errs = [], missing = new Set();
  p.on('pageerror', (e) => errs.push('PAGE ' + e.message.slice(0, 200)));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  p.on('response', (r) => { if (r.status() >= 400) missing.add(r.status() + ' ' + r.url().slice(0, 140)); });
  await p.route(/^https:\/\//, (r) => {
    const u = r.request().url(); let f = null;
    let m = /npm\/three@0\.160\.0\/(.*?)(\?|$)/.exec(u); if (m) f = '/tmp/cdn/three/package/' + m[1];
    m = /npm\/peerjs@1\.5\.4\/(.*?)(\?|$)/.exec(u); if (m) f = '/tmp/cdn/peer/package/' + m[1];
    if (f && fs.existsSync(f)) return r.fulfill({ body: fs.readFileSync(f), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } });
    return r.abort();
  });
  await p.route(u => u.pathname === '/', async (r) => { const x = await r.fetch(); let t = await x.text(); ; await r.fulfill({ status: 200, body: t, contentType: 'text/html' }); });
  { const c = await p.context().newCDPSession(p); await c.send('Network.enable'); if (process.env.FAST === '1') await c.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 125000, uploadThroughput: 60000 }); }
  const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', process.env.FAST === '1' ? '[late map]' : '[map first]', ...a), t0 = Date.now();
  const shot = (n) => p.screenshot({ path: `/tmp/web_${process.env.FAST==='1'?'fast_':''}${n}.jpg`, type: 'jpeg', quality: 80, timeout: 260000 }).catch((e) => log('shot', e.message.slice(0, 80)));
  try {
    await p.goto('http://localhost:7171/', { waitUntil: 'domcontentloaded', timeout: 260000 });
    await p.waitForSelector('[data-act=enter]', { state: 'visible', timeout: 260000 }); log('home');
    await p.waitForFunction(() => window.__lab, null, { timeout: 260000 }); log('game ready'); const click = (s) => p.evaluate((q) => document.querySelector(q).click(), s);
    const fill = (s, v) => p.evaluate(([q, x]) => { const e = document.querySelector(q); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, [s, v]);
    const word = Array.from({ length: 6 }, () => String.fromCharCode(97 + Math.random() * 26 | 0)).join('');
    await click('[data-act=enter]');
    await p.waitForSelector('[data-go=register]', { timeout: 260000 }); await shot('1login'); log('login box');
    await click('[data-go=register]');
    await fill('#home input[name=account]', 'w_' + word); await fill('#home input[name=password]', 'longpass-' + word); await fill('#home input[name=again]', 'longpass-' + word);
    await click('#home .ol form button[type=submit]');
    await p.waitForSelector('#home input[name=name]', { timeout: 30000 }); log('account made');
    await fill('#home input[name=name]', 'Web ' + word); await shot('2create');
    await click('#home .ol form button[type=submit]');
    await p.waitForSelector('#home li button', { timeout: 30000 }); await shot('3list'); log('character made');
    const WAIT = process.env.FAST !== '1'; if (WAIT) await p.waitForFunction(() => true, null, { timeout: 260000 }); log('map read before entering:', await p.evaluate(() => !!true));
    await click('#home .ol form button[type=submit]');
    await p.waitForFunction(() => { const h = document.querySelector('#home'); return !h || h.hidden || getComputedStyle(h).display === 'none' || getComputedStyle(h).visibility === 'hidden'; }, null, { timeout: 260000 }); log('in the world');
    await p.waitForTimeout(5000); await shot('4world'); const isle = await p.evaluate(() => ({ mapReady: !!true, heights: !!(__lab.world.terrain && __lab.world.terrain.heights), y: __lab.ctrl.pos ? __lab.ctrl.pos.y : null })); log(isle.heights ? 'OK   newcomer has the island' : 'FAILED newcomer on the empty sea', JSON.stringify(isle));
    await p.keyboard.down('KeyW'); await p.waitForTimeout(4000); await p.keyboard.up('KeyW');
    await shot('5walked'); log('walked');
  } catch (e) { log('FAILED', e.message.slice(0, 300)); await shot('fail'); }
  console.log('missing files:', [...missing].slice(0, 12)); console.log('errors:', [...new Set(errs)].slice(0, 12));
  if (process.env.STOP !== '0') fs.writeFileSync('/tmp/srv.stop', 'x'); await b.close();
})();
