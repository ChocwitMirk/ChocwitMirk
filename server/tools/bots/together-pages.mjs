// The two real pages of an evening with everything together (evening.mjs --together, L160): the game in a browser, over a line with a
// delay. They sign up as anybody does, are put beside one party after another, and play: they fight what is near, loot it, and one of
// them makes runes through the backpack window. All the while what they show is compared with what the server has.
//
// The pictures aren't drawn, except for a photo now and then. Something counts as wrong when it stays different for eight seconds.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const THREE_DIR = fileURLToPath(new URL('../../node_modules/three', import.meta.url)), NAMES = ['Ann', 'Bob'], CLASSES = ['knight', 'sorcerer'];
const HOOK = '\nwindow.__lab = {', LASTS = 8000, wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** in the page, before anything else: nothing is drawn, at most 12 frames a second, and what the graphics card holds is counted */
function before() {
  const g = WebGL2RenderingContext.prototype, L = window.__gl = { show: false, buf: 0, tex: 0 };
  for (const [k, make, drop] of [['buf', 'createBuffer', 'deleteBuffer'], ['tex', 'createTexture', 'deleteTexture']]) {
    const cleared = new FinalizationRegistry(() => L[k]--), create = g[make], remove = g[drop];
    g[make] = function () { const o = create.call(this); if (o) { L[k]++; cleared.register(o, 0, o); } return o; };
    g[drop] = function (o) { if (o && cleared.unregister(o)) L[k]--; return remove.call(this, o); };
  }
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'blitFramebuffer', 'clear']) { const real = g[n]; g[n] = function (...a) { if (L.show) real.apply(this, a); }; }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => (f.name !== 'frame' ? raf(f) : setTimeout(() => raf(f), 65));
}

/** in the page: a player with keys, and what the page shows */
function player() {
  const L = __lab, E = __ev, B = window.bot = { on: false, deaths: 0, dead: false, blows: 0, runes: 0, side: 0, stuck: 0, last: 0, at: 0, lootAt: 0, skip: new WeakMap() };
  const poll = L.input.poll.bind(L.input); let go = null;
  L.input.poll = (dt) => { const f = poll(dt); if (go) { f.moveX = go[0]; f.moveY = go[1]; f.sprint = !!go[2]; f.lookX = f.lookY = 0; if (go[3]) f.jumpHeld = true; } return f; };
  setInterval(() => {
    const dead = L.health.dead, P = L.ctrl.pos, now = performance.now();
    if (dead && !B.dead) B.deaths++;
    B.dead = dead;
    if (!B.on || dead || !L.net.on) { go = B.on ? null : [0, 0]; return; }
    const it = E('interaction()');
    if (it && B.takes && /^(Loot|Take|Pick up|Search)/.test(it.label || '') && now - B.lootAt > 900) { B.lootAt = now; it.run(); }
    let c = null, d = 26;
    for (const q of L.creatures.list) { if (q.dead || q.pet || q.friend || Math.abs(q.y - P.y) > 3 || B.skip.get(q) > now) continue; const e = Math.hypot(q.x - P.x, q.z - P.z); if (e < d) { d = e; c = q; } }
    if (!c) { go = [0, 0]; B.foe = null; return; }
    L.rig.yaw = Math.atan2(c.x - P.x, c.z - P.z);
    if (c !== B.foe) Object.assign(B, { foe: c, since: now, hp: c.hp }); else if (c.hp < B.hp) Object.assign(B, { hp: c.hp, since: now }); else if (now - B.since > 12000) B.skip.set(c, now + 30000);
    if (d > (B.reach || 1.1 + (c.radius || 0.3))) {
      B.stuck = Math.abs(d - B.last) < 0.02 ? B.stuck + 1 : Math.max(0, B.stuck - 1);
      if (B.stuck > 8) { B.side = now + 900; B.way = Math.random() < 0.5 ? -1 : 1; B.stuck = 0; }
      go = now < B.side ? [B.way, 0.3, 0, 1] : [0, 1, d > 4];
    } else { go = [0, 0]; if (now - B.at > 450) { B.at = now; B.blows++; L.attackPress(Math.random() < 0.25 ? 'H' : 'L'); } }
    B.last = d;
  }, 100);
  window.__rune = (name) => {
    const U = E('invUI'); if (!U.open) U.toggle ? U.toggle() : U.show();
    const no = E('pickRuneToMake')(L.inv.bagIndex(2260)); if (no) return;
    const b = [...document.querySelectorAll('.inv-ask .inv-opts button')].find((q) => q.textContent.startsWith(name)); if (b) { b.click(); if (Math.random() < 0.3) b.click(); B.runes++; }
    if (U.open && U.toggle) U.toggle();
  };
  { const net = L.net, was = net._fix.bind(net); window.__fixes = []; net._fix = (m) => { __fixes.push([Math.round(performance.now()), m.seq, net.fixSeq, net.seq, Math.round(m.x), Math.round(m.z)]); if (__fixes.length > 8) __fixes.shift(); return was(m); }; }
  window.__shows = () => {
    const net = L.net, P = L.ctrl.pos, D = L.inv.data;
    return { heard: Math.round(performance.now() - net.heard), fixes: [Math.round(performance.now()), net.seq, ...__fixes], ready: net.on && net.arrived && !net.blind, area: E('areaKey'), pos: [P.x, P.y, P.z], dead: L.health.dead, hp: L.health.hp, L: JSON.parse(JSON.stringify(L.inv.L)), chest: D.chest, kitno: D.kitno, hunts: D.townHunts,
      pieces: E('build').pieces.filter((q) => q.id).map((q) => [q.id, q.kind, !!q.open]), items: [...net.items.ground.keys()], wild: [...net.wild.values()].map((w) => [w.nid, w.kind, w.x, w.y, w.z, w.pct, w.r ? [w.r.x, w.r.y, w.r.z, !!w.r.dead] : null]),
      others: [...net.remotes.entries()].map(([id, r]) => [id, r.view.root.position.x, r.view.root.position.y, r.view.root.position.z, !!r.dead]), party: net.party.parties[0]?.members ?? [] };
  };
}

/** what is different between a page and the server: [what, page, server] */
function compare(p, s, still) {
  const D = [], J = (v) => JSON.stringify(v ?? null), add = (k, a, b) => D.push([k, J(a).slice(0, 400), J(b).slice(0, 400)]), P = s.pos, far = (x, z) => Math.hypot(x - P[0], z - P[2]);
  if (p.dead !== s.dead) add('dead', p.dead, s.dead);
  if (p.dead || s.dead) return D;
  if (p.area !== s.area) { add('area', p.area, s.area); return D; }
  for (const k of ['bag', 'equip', 'stack', 'gold', 'points', 'exp', 'mlvl', 'skills', 'bank', 'bless']) if (J(p.L[k] || null) !== J(s.L[k] || null)) add(k, p.L[k], s.L[k]);
  if (J(p.chest) !== J(s.chest)) add('chest', p.chest, s.chest);
  if (s.kitno?.active && J(p.kitno?.count) !== J(s.kitno.count)) add('mission', p.kitno, s.kitno);
  if (s.hunts && J(p.hunts) !== J(s.hunts)) add('hunts', p.hunts, s.hunts);
  if (Math.abs(p.hp - s.hp) > 60) add('health', p.hp, s.hp);
  if (far(p.pos[0], p.pos[2]) > (still ? 0.3 : 3) || Math.abs(p.pos[1] - P[1]) > 2) add('place', [p.pos, p.fixes], [P, s.seq, s.refused]);
  const mine = new Map(p.pieces.map((q) => [q[0], q])), all = new Set(s.allPieces);
  for (const [id, kind, open] of s.pieces) { const q = mine.get(id); if (!q) add(`piece ${id} missing`, null, kind); else if (q[2] !== open) add(`door ${id}`, q[2], open); }
  for (const [id, kind] of p.pieces) if (!all.has(id)) add(`piece ${id} too many`, kind, null);
  const lies = new Set(p.items), there = new Set(s.items.map((q) => q[0]));
  for (const [id, item, n] of s.items) if (!lies.has(id)) add(`thing ${id} missing`, null, [item, n]);
  const wild = new Map(p.wild.map((w) => [w[0], w])), real = new Map(s.wild.map((w) => [w[0], w]));
  for (const [nid, kind, x, , z, pct] of s.wild) {
    if (far(x, z) > 45) continue;
    const w = wild.get(nid); if (!w) { add(`creature ${nid} missing`, null, [kind, x, z]); continue; }
    if (w[6]?.[3]) add(`creature ${nid} dead on the page`, kind, pct);
    if (Math.hypot(w[2] - x, w[4] - z) > 5 || (w[6] && Math.hypot(w[6][0] - x, w[6][2] - z) > 6)) add(`creature ${nid} elsewhere`, [w[2], w[4], w[6]], [kind, x, z]);
    if (still && Math.abs(w[5] - pct) > 8) add(`creature ${nid} health`, w[5], pct);
  }
  for (const [nid, kind, x, , z] of p.wild) if (!real.has(nid) && !s.asleep.includes(nid) && far(x, z) < 80) add(`creature ${nid} too many`, kind, null);
  const others = new Map(p.others.map((o) => [o[0], o]));
  for (const [id, x, y, z, dead] of s.others) { if (far(x, z) > 60) continue; const o = others.get(id); if (!o) add(`player ${id} missing`, null, [x, z]); else if (!dead && (Math.hypot(o[1] - x, o[3] - z) > 8 || Math.abs(o[2] - y) > 4)) add(`player ${id} elsewhere`, o, [x, y, z]); }
  const known = new Set(s.others.map((o) => o[0])); for (const o of p.others) if (!known.has(o[0])) add(`player ${o[0]} too many`, o, null);
  for (const id of s.party) if (!p.party.includes(id)) add(`party member ${id} missing`, p.party, s.party);
  return D;
}

export async function play({ log, ask, urls, bad, did, shots }) {
  const { chromium } = createRequire(import.meta.url)('playwright'), errors = {}, homes = urls.map((u) => new URL(u).origin + '/');
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--disable-features=LocalNetworkAccessChecks', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const wrong = (n, m) => { const k = `${n}: ${m.slice(0, 300).replace(/\d+/g, '#')}`; if (!errors[k]) log(`PAGE ${n}: ${m.slice(0, 600)}`); errors[k] = (errors[k] || 0) + 1; };
  const pages = [];
  for (const [i, name] of NAMES.entries()) {
    const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); pages.push(page);
    page.on('pageerror', (e) => wrong(name, `${e.message} ${String(e.stack).split('\n').slice(1, 4).join(' ')}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|WebSocket connection/.test(m.text())) wrong(name, m.text()); });
    page.on('crash', () => wrong(name, 'the page crashed'));
    await page.addInitScript(before);
    await page.route(/^https:\/\//, (rt) => { const m = rt.request().url().match(/three@0\.160\.0\/(.*)$/); return m ? rt.fulfill({ path: path.join(THREE_DIR, m[1]), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }) : rt.abort(); });
    // one extra line in the page, so that this file can reach its insides
    await page.route(homes[i], async (rt) => { const a = await fetch(new URL('index.html', homes[i])).catch(() => null); await rt.fulfill(a?.ok ? { status: 200, contentType: 'text/html; charset=utf-8', body: (await a.text()).replace(HOOK, `\nwindow.__ev = (s) => eval(s);${HOOK}`) } : { status: 502, body: 'no answer' }); });
    await page.goto(homes[i], { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForFunction(() => window.__lab, null, { timeout: 90000 });
    const submit = () => page.evaluate(() => document.querySelector('#home .ol form').requestSubmit());
    await page.evaluate(() => [...document.querySelectorAll('#home button')].find((b) => b.textContent.trim() === 'Enter Game').click());
    await page.waitForSelector('#home .ol form'); await page.evaluate(() => document.querySelector('[data-go=register]').click());
    await page.fill('[name=account]', `page_${name.toLowerCase()}`); for (const f of ['password', 'again']) await page.fill(`[name=${f}]`, 'only looking on');
    await submit(); await page.waitForSelector('#home .ol [name=name]', { timeout: 30000 }); await page.fill('[name=name]', name);
    await submit(); await page.waitForSelector('#home .ol li button', { timeout: 30000 }); await submit();
    await page.waitForFunction(() => window.__lab.hud.started && __lab.net.arrived, null, { timeout: 120000 });
    await page.evaluate(player);
    if (i) await page.evaluate(() => { bot.reach = 7; });   // (a wand)
    log(`${name} is in`);
  }
  const all = (f, a) => Promise.all(pages.map((p, i) => p.evaluate(f, typeof a === 'function' ? a(i) : a).catch((e) => { wrong(NAMES[i], `doesn't answer: ${e.message.split('\n')[0]}`); return null; })));

  // ---------- all the time: page against server
  const since = NAMES.map(() => new Map()), away = [], told = [], seen = {}; let looks = 0, doing = '', busy = false, drawing = false;
  async function look(i, still) {
    const p = await pages[i].evaluate(() => (window.__shows ? __shows() : {})), s = await ask('view', { name: NAMES[i] });
    if (!p.ready || !s) return null;
    looks++;
    return Object.assign(compare(p, s, still), { heard: p.heard });
  }
  const watching = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      for (const i of NAMES.keys()) {
        const D = drawing && !i ? [] : await look(i), now = Date.now(), T = since[i], had = new Set();
        if (!D) { T.clear(); away[i] ??= now; if (now - away[i] > 25000 && !told[i]) { told[i] = true; bad('a page is out of the game for long'); log(`OUT ${NAMES[i]} [${doing}] ${await pages[i].evaluate(() => JSON.stringify([__lab.net.on, __lab.net.arrived, __lab.net.blind, __lab.net.closing, __lab.net.tries, __lab.net.mode, __lab.net.ws?.readyState, document.visibilityState, document.querySelector('#net-lost')?.innerText, document.querySelector('#home-load')?.innerText, __lab.hud.started, document.body.innerText.slice(0, 200)]))}`); } continue; }
        if (told[i]) log(`   ${NAMES[i]} is back after ${((now - away[i]) / 1000).toFixed(0)} s`);
        away[i] = null; told[i] = false;
        for (const [k, a, b] of D) {
          had.add(k); const t = T.get(k) ?? { at: now }; T.set(k, t);
          if (now - t.at > LASTS && !t.told) { t.told = true; const what = k.replace(/\d+/, '#'); seen[what] = (seen[what] || 0) + 1; bad(`the page shows it differently: ${what}`); if (seen[what] <= 12) log(`DIFFERS ${NAMES[i]} [${doing}] (the page last heard ${D.heard} ms ago) ${k}: page ${a} server ${b}`); }
        }
        for (const [k, t] of T) if (!had.has(k)) { if (t.told && seen[k.replace(/\d+/, '#')] <= 12) log(`   ${NAMES[i]} ${k}: right again after ${((now - t.at) / 1000).toFixed(0)} s`); T.delete(k); }
      }
    } catch (e) { log(`looking: ${e.message.split('\n')[0]}`); }
    busy = false;
  }, 2000);

  /** the server said goodbye: the button brings the login screen, and their character is in the list there */
  async function back(i) {
    const page = pages[i];
    // (the goodbye can get lost on the line with breaks: then the page only sees a broken line, and comes back by itself)
    let how = null;
    for (const end = Date.now() + 40000; !how && Date.now() < end; await wait(500)) { if (await page.$('#net-lost button')) how = 'button'; else if ((await look(i).catch(() => null)) && !(await page.$('#net-lost button'))) how = 'itself'; }
    if (!how) throw new Error('neither a button nor the game');
    if (how === 'itself') { log(`${NAMES[i]} came back by itself`); did('a page came back after the restart'); return; }
    log(`${NAMES[i]} reads: ${(await page.evaluate(() => document.querySelector('#net-lost p').textContent))}`);
    await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 60000 }), page.evaluate(() => document.querySelector('#net-lost button').click())]);
    await page.waitForFunction(() => window.__lab && [...document.querySelectorAll('#home button')].some((b) => b.textContent.trim() === 'Enter Game'), null, { timeout: 90000 });
    await page.evaluate(() => [...document.querySelectorAll('#home button')].find((b) => b.textContent.trim() === 'Enter Game').click());
    await page.waitForSelector('#home .ol form', { timeout: 30000 });
    if (await page.$('#home .ol [name=password]')) { await page.fill('[name=account]', `page_${NAMES[i].toLowerCase()}`); await page.fill('[name=password]', 'only looking on'); await page.evaluate(() => document.querySelector('#home .ol form').requestSubmit()); }
    await page.waitForSelector('#home .ol li button', { timeout: 30000 }); await page.evaluate(() => document.querySelector('#home .ol form').requestSubmit());
    await page.waitForFunction(() => window.__lab.hud.started && __lab.net.arrived, null, { timeout: 120000 });
    await page.evaluate(player);
    if (i) await page.evaluate(() => { bot.reach = 7; });
    log(`${NAMES[i]} is back in`); did('a page came back after the restart');
  }
  let n = 0, partied = false;
  return {
    errors,
    async back() { partied = false; for (const i of NAMES.keys()) await back(i).catch((e) => { bad('a page did not come back after the restart'); log(`${NAMES[i]} did not come back: ${e.message.split('\n')[0]}`); }); },
    /** beside a party for as long as the scene lasts */
    async follow(party, end, name, scene) {
      doing = name; n++;
      const until = end - 5000;
      if (n > 1) await wait(2500);
      if (!partied) {
        const ids = await ask('party', { names: NAMES });
        await pages[0].evaluate((id) => __lab.net.party.op({ op: 'invite', to: id }), ids[1]); await wait(1500);
        partied = await pages[1].evaluate(() => { const i = __ev('interaction()'); if (i && /^Join/.test(i.label)) { i.run(); return true; } return false; });
      }
      const beside = () => ask('watch', { name: NAMES[0], id: party[n % party.length].id, cls: CLASSES[0] }).then(() => ask('watch', { name: NAMES[1], id: party[(n + 1) % party.length].id, cls: CLASSES[1] })).then(() => { if (scene === 'quests' && !this.quest) { this.quest = true; return ask('pageQuest', { names: NAMES, id: party[0].id }); } });
      while (Date.now() < until) {
        await beside().catch((e) => log(`beside: ${e.message.split('\n')[0]}`));
        await all((quiet) => { if (window.bot) { bot.on = !!__lab.net.on; bot.takes = !quiet; } }, ['runes', 'quit', 'classes', 'cook', 'quests'].includes(scene));
        await wait(3000);
        if (Math.random() < 0.7) await pages[1].evaluate((name) => window.__rune && __lab.net.on && __rune(name), ['Sudden Death', 'Light Magic Missile', 'Heavy Magic Missile', 'Great Fireball', 'Fire Bomb'][Math.floor(Math.random() * 5)]).catch((e) => wrong('Bob', e.message));
        if (shots && n % 6 === 1 && !this.shot) { this.shot = true; await this.photo(`${shots}-${String(n).padStart(3, '0')}.jpg`); }
        await wait(2000);
      }
      this.shot = this.quest = false;
      await all(() => { if (window.bot) bot.on = false; });
      return null;
    },
    async photo(file) {
      const p = pages[0]; drawing = true;      // that takes this computer ten seconds and more, in which the page hears nothing
      await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /^(OK|Okay|Got it|Close)$/i.test(b.textContent.trim())).forEach((b) => b.click())).catch(() => {});      // a notice for a new level
      await p.evaluate(async () => { __gl.show = true; for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r)); }).catch(() => {});
      await p.screenshot({ path: file, type: 'jpeg', quality: 80, timeout: 30000 }).catch((e) => log(`no picture: ${e.message.split('\n')[0]}`));
      await p.evaluate(() => { __gl.show = false; }).catch(() => {});
      await wait(3000); drawing = false;
    },
    /** both stand still: now everything has to be the same within ten seconds */
    async still(when) {
      doing = when;
      await all(() => { if (window.bot) bot.on = false; });
      for (const i of NAMES.keys()) {
        let D = null;
        for (const end = Date.now() + 10000; Date.now() < end; await wait(700)) { D = await look(i, true).catch(() => null); if (D && !D.length) break; }
        if (!D) { bad(`${when}: a page isn't there`); log(`${when}: ${NAMES[i]} isn't there`); } else if (D.length) { bad('a page is different while everybody stands still', D.length); for (const d of D.slice(0, 15)) log(`STILL ${when} ${NAMES[i]} ${d.join(' | ')}`); } else did('a page is the same as the server');
      }
    },
    async measure() {
      for (const name of NAMES) await ask('home', { name });
      await wait(6000);
      const out = [];
      for (const [i, page] of pages.entries()) {
        const cdp = page.__cdp ??= await page.context().newCDPSession(page);
        for (let k = 0; k < 3; k++) { await cdp.send('HeapProfiler.collectGarbage'); await wait(300); }
        const heap = await cdp.send('Runtime.getHeapUsage'), q = await page.evaluate(() => { let objs = 0; __lab.scene.traverse(() => objs++); return { objs, buf: __gl.buf, tex: __gl.tex, deaths: bot.deaths, blows: bot.blows, runes: bot.runes }; });
        out.push({ name: NAMES[i], js: Math.round(heap.usedSize / 1e6), ab: Math.round((heap.backingStorageSize || 0) / 1e6), ...q });
      }
      return { looks, out };
    },
    async stop() { clearInterval(watching); await browser.close(); },
  };
}
