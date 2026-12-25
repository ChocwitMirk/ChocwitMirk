/* What the Deck?! — match controller: game clock, bots, input, animation. Sends commands to the engine
   and draws the views it returns. All waiting happens on one pausable clock, so pausing freezes everything. */
(function (root) {
  'use strict';
  const W = root.WTD, E = W.engine, A = W.art, C = W.crew, T = W.table, D = W.dialogs, { $, esc } = T;
  const ME = 0, rnd = Math.random;
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem('wtd.' + k)); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('wtd.' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
    del(k) { try { localStorage.removeItem('wtd.' + k); } catch (e) { /* storage unavailable */ } },
  };
  const opts = Object.assign({ sound: true, volume: 50, music: true, musicVolume: 35, crowd: true, calm: false, size: 'm', speed: '1', react: '3000' }, store.get('opts', {}));
  const setup = Object.assign({ mode: 'classic', players: 4, custom: {}, world: 'moon' }, store.get('setup', {}));
  C.fix(setup);
  const calm = () => opts.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let G = null;

  /* ---------- menu ---------- */
  const TOGGLES = [['stacking', 'Stack draw cards'], ['powerups', 'Power-ups'], ['legendary', 'Legendary power-ups'], ['bombs', 'Time Bombs'], ['hotPotato', 'Always a bomb in play'], ['attacks', 'Targeted attacks'], ['counters', 'Resurrection'], ['comeback', 'Comeback odds'], ['lastCard', 'LAST CARD calls']];
  const customCfg = () => Object.assign({}, W.DEFAULTS, setup.custom);
  function makeCfg() {
    const extra = Object.assign({}, setup.mode === 'custom' ? setup.custom : {}, { players: setup.players, reactMs: +opts.react, lastMs: +opts.react });
    return W.config(setup.mode, extra);
  }
  const label = (id, icon) => { $(id).insertAdjacentHTML('afterbegin', A.ui(icon)); };
  [['btnBooth', 'mask'], ['btnRules', 'book'], ['btnSettings', 'gear'], ['btnLog', 'log'], ['btnHelp', 'book'], ['btnPause', 'pause']].forEach(q => label(...q));
  /* The logo is a hand of real cards. */
  const drawLogo = () => { $('logo').innerHTML = '<b aria-hidden="true">What the</b><span aria-hidden="true">' + [['red', 'D'], ['blue', 'E'], ['green', 'C'], ['yellow', 'K']].map(([color, value], i) => `<i style="--i:${i - 2}">${A.card({ kind: 'number', color, value })}</i>`).join('') + `<i style="--i:2">${A.back()}</i></span>`; };
  let shown = '';
  function renderMenu() {
    const n = setup.players, foes = C.next(setup, 7);
    if (!$('modeChips').children.length) $('modeChips').innerHTML = W.MODES.map((m, i) => `<button type="button" class="mode" style="--i:${i - (W.MODES.length - 1) / 2}" data-mode="${m.id}" aria-label="${m.name}">${A.mode(m.id, m.name)}</button>`).join('');
    for (const b of $('modeChips').children) b.setAttribute('aria-pressed', b.dataset.mode === setup.mode);
    const mode = W.MODES.find(m => m.id === setup.mode) || W.MODES[0]; $('modeText').innerHTML = `<b>${mode.name}</b> ${mode.text}`;
    $('playersText').innerHTML = `<b>${n} players</b> You${setup.you === 'j0' ? '' : ` as ${esc(C.name(setup.you))}`} and ${T.plural(n - 1, 'bot')}`;
    const sig = [setup.you, foes, W.booth.who.map(j => j.hat + j.name + (j.src || '').length).join()].join();
    if (sig !== shown) { shown = sig; $('playerChips').innerHTML = Array.from({ length: 8 }, (_, i) => (i ? `<button type="button" class="token" data-players="${i + 1}" title="${esc(C.name(foes[i - 1]))}" aria-label="${i + 1} players, up to ${esc(C.name(foes[i - 1]))}">${C.pic(foes[i - 1], 'idle')}</button>` : `<button type="button" class="token you" data-you title="You" aria-label="You: choose your character">${A.me('happy')}</button>`)).join(''); }
    [...$('playerChips').children].forEach((b, i) => { b.classList.toggle('lit', i < n); if (i) b.setAttribute('aria-pressed', i + 1 === n); });
    $('btnCast').textContent = 'Choose characters';
    $('worldRow').hidden = !W.scene;
    if (W.scene) $('worldRow').innerHTML = W.WORLDS.map(w => `<button type="button" class="orb" data-world="${w.id}" aria-pressed="${w.id === setup.world}" style="background:radial-gradient(circle at ${w.sunDir[0] > 0 ? 68 : 32}% 40%,${w.sun} 0 ${w.sunSize * 300}%,transparent ${w.sunSize * 300 + 5}%),linear-gradient(${w.top},${w.mid} 45%,${w.low} 63%,${w.sea} 65%)"><span>${w.name}</span></button>`).join('');
    const c = $('custom'); $('btnCustom').hidden = setup.mode !== 'custom';
    if (setup.mode === 'custom') {
      const v = customCfg(), row = (l, id, h) => `<div class="opt"><label for="${id}">${l}</label>${h}</div>`, open = [...c.querySelectorAll('details')].map(d => d.open);
      const check = (id, on, attr) => `<input type="checkbox" id="${id}" ${attr}${on ? ' checked' : ''}>`;
      c.innerHTML = `<h2>Custom rules</h2><p>Start from Classic and change whatever you like.</p><div class="opts">
        ${row('Starting cards', 'c-startCards', D.select('c-startCards', v.startCards, Array.from({ length: 13 }, (_, i) => [i + 3, i + 3])))}
        ${row('Turn timer', 'c-turnMs', D.select('c-turnMs', v.turnMs, [[10000, '10 seconds'], [20000, '20 seconds'], [30000, '30 seconds'], [60000, '60 seconds'], [0, 'No limit']]))}
        ${row('Mystery box', 'c-boxEvery', D.select('c-boxEvery', v.boxEvery, [[1, 'Every turn'], [2, 'Every 2 turns'], [3, 'Every 3 turns'], [5, 'Every 5 turns']]))}
        ${row('Item slots', 'c-slots', D.select('c-slots', v.slots, [[1, 1], [2, 2], [3, 3]]))}
        ${row('Draw card strength', 'c-penaltyX', D.select('c-penaltyX', v.penaltyX, [[1, 'Normal'], [2, 'Double']]))}
        ${TOGGLES.map(([k, l]) => row(l, 'c-' + k, check('c-' + k, v[k], ''))).join('')}</div>
        <details><summary>Cards in the deck</summary><div class="opts">${['skip', 'reverse', 'draw2', 'double', 'wild', 'wild4'].map(k => row(W.CARDS[k].name, 'k-' + k, check('k-' + k, !v.cardsOff.includes(k), ''))).join('')}</div></details>
        <details><summary>Power-ups in the boxes</summary><div class="opts">${W.ITEMS.map(i => row(i.name, 'i-' + i.id, check('i-' + i.id, !v.itemsOff.includes(i.id), ''))).join('')}</div></details>
        <p id="customProblem" role="alert"></p><div class="row"><button type="button" class="primary" data-custom="close">Done</button><button type="button" id="btnReset">Reset to Classic</button></div>`;
      c.querySelectorAll('details').forEach((d, i) => { d.open = !!open[i]; });
    }
    const bad = W.configProblem(makeCfg());
    $('setupProblem').textContent = bad || ''; if ($('customProblem')) $('customProblem').textContent = bad || '';
    $('btnPlay').disabled = $('btnHost').disabled = !!bad;
    const s = store.get('save', null);
    $('btnContinue').hidden = !(s && s.v === W.VERSION && s.winner === null);
    store.set('setup', setup);
  }
  $('custom').addEventListener('change', e => {
    const [t, k] = [e.target.id.slice(0, 1), e.target.id.slice(2)], c = setup.custom, on = e.target.checked;
    const flip = (key) => { const a = new Set(c[key] || []); on ? a.delete(k) : a.add(k); c[key] = [...a]; };
    if (t === 'k') flip('cardsOff'); else if (t === 'i') flip('itemsOff');
    else c[k] = e.target.type === 'checkbox' ? on : +e.target.value;
    renderMenu();
    const f = $(e.target.id); if (f) f.focus();
  });
  $('menu').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    W.sound.unlock();
    const again = q => { const f = $('menu').querySelector(q); if (f) f.focus({ preventScroll: true }); };
    if (b.dataset.mode) { const same = setup.mode === b.dataset.mode; setup.mode = b.dataset.mode; if (!same) W.sound.play('play'); renderMenu(); if (setup.mode === 'custom') $('customDlg').showModal(); }
    else if (b.dataset.players) { setup.players = +b.dataset.players; W.sound.play('turn'); renderMenu(); menuScene(); }
    else if (b.id === 'btnBooth') W.booth.open(0, recast);
    else if (b.dataset.you !== undefined || b.id === 'btnCast') C.open({ setup, change: renderMenu, done: recast, table: { count: () => setup.players - 1, set: k => { setup.players = k + 1; }, min: () => 1, max: () => 7, taken: () => [] } });
    else if (b.id === 'btnCustom') $('customDlg').showModal();
    else if (b.dataset.world) { setup.world = b.dataset.world; if (W.scene) W.scene.world(setup.world); renderMenu(); again(`[data-world="${setup.world}"]`); }
    else if (b.id === 'btnPlay') start();
    else if (b.id === 'btnHost') W.room.host();
    else if (b.id === 'btnJoin') W.room.join();
    else if (b.id === 'btnContinue') { const s = store.get('save', null); if (s) begin(s); }
    else if (b.id === 'btnRules') D.rules(makeCfg());
    else if (b.id === 'btnSettings') D.settings(opts);
  });
  $('custom').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'btnReset') { setup.custom = {}; renderMenu(); $('btnReset').focus(); } else if (b.dataset.custom) $('customDlg').close(); });
  let sitting = []; // the look of whoever is in each seat, you first
  function seat(looks) { sitting = looks; if (W.scene) W.scene.cast(looks); }
  function applyTable(looks) { seat(looks.map((l, p) => (p ? Object.assign({}, l, { color: l.color || W.JESTERS[p].color }) : C.look(C.valid(l.char) ? l.char : setup.you)))); }
  /* c: { you, foes }. Matches saved before you could choose have only 'bots' or 'jesters'. */
  function applyCast(c) { if (!c || !c.foes) { c = { cast: c }; C.fix(c); } seat([c.you, ...c.foes].slice(0, 8).map(C.look)); }
  const chosen = n => ({ you: setup.you, foes: C.next(setup, n) });
  /* After a change of characters. Changing your own jester (0) in the booth means you want to be it. */
  function recast(i) { if (i === 0) setup.you = 'j0'; if (G) return; applyCast(chosen(7)); shown = ''; renderMenu(); menuScene(); }
  function showMenu() {
    G = null; W.sound.scene(false); applyCast(chosen(7));
    $('game').hidden = true; $('menu').hidden = false;
    renderMenu(); menuScene();
  }

  function menuScene() {
    if (!W.scene) return;
    const t = $('logo').getBoundingClientRect(), d = $('menu').querySelector('.menu-dock').getBoundingClientRect(), y = Math.max(0, t.bottom - 6);
    T.forgetFit();
    W.scene.menu({ x: 0, y, w: innerWidth, h: Math.max(110, d.top + (innerWidth > 760 ? 34 : 4) - y) }, setup.players);
  }

  /* ---------- match ---------- */
  function start() {
    const c = chosen(setup.players - 1);
    begin(E.create(makeCfg(), ['You', ...c.foes.map(C.name)], (Math.random() * 2 ** 31) | 0), c);
  }
  /* online: null, or { host, looks, clock } for a match with friends. A guest's S is only a mirror of what the host sent. */
  function begin(S, cast, online) {
    if (cast) S.cast = cast;
    if (online) applyTable(online.looks); else applyCast(S.cast);
    if (!online || online.host) { S.snaps = S.snaps || []; S.events = []; }
    D.close();
    G = { S, online: online || null, guest: !!online && !online.host, inbox: [], sent: null, clock: 0, paused: false, jobs: [], fx: [], deadline: null, turn: null, sel: null, moods: {}, bubbles: {}, called: {}, view: null, cancelled: null, lastTick: 0, passes: 0, over: false };
    $('menu').hidden = true; $('game').hidden = false;
    $('fx').innerHTML = ''; $('banner').innerHTML = '';
    if (W.scene) W.scene.reset();
    $('modeName').textContent = W.MODES.find(m => m.id === S.cfg.mode).name;
    W.sound.scene(true); W.sound.play('intro'); W.sound.react('applause', true);
    render(); plan(W.scene && !calm() ? 1250 : 500, online && online.clock);
  }
  function save() {
    const S = G.S;
    if (G.online) return; // the room keeps its own copy
    if (S.winner !== null) store.del('save');
    else store.set('save', Object.assign({}, S, { log: S.log.slice(-80), events: [] }));
  }
  function render() {
    const was = G.view, v = G.view = see();
    if (was && v.bombs.some(b => b.count <= 3 && was.bombs.some(o => o.id === b.id && o.count > b.count))) W.sound.play('tick');
    T.render(v, G.moods, G.bubbles);
    const l = G.S.log[G.S.log.length - 1];
    $('ticker').textContent = l ? W.format(l.text, names(), ME) : '';
    renderPrompt();
  }
  const see = () => (G.guest ? G.S.view : E.view(G.S, ME));
  const names = () => G.S.players.map(p => p.name);
  function renderPrompt() {
    const v = G.view, el = $('prompt'), busy = G.clock < G.busy, key = v.wait && v.wait.id;
    if (G.sel && !G.sel.intel && !G.sel.reactive && !(v.wait && v.wait.mine && v.wait.kind === 'turn') && !(G.sel.item && G.sel.info)) G.sel = null;
    if (G.sel && G.sel.reactive && G.sel.reactive !== key) G.sel = null;
    /* A decision under time pressure outranks anything the player is browsing. */
    if (v.wait && v.wait.mine && v.wait.kind !== 'turn' && G.sel && !G.sel.reactive) G.sel = null;
    const waiting = G.sent !== null && G.sent === key; // a guest's move is on its way to the host
    const p = v.winner === null && !waiting && (G.sel || !busy) ? T.prompt(v, G.sel) : null;
    const sig = p ? JSON.stringify([key, G.sel, p.title, p.choices.length]) : '';
    if (sig === G.sig) return;
    G.sig = sig; G.prompt = p;
    el.hidden = !p;
    if (!p) { el.innerHTML = ''; return; }
    if (!calm()) el.animate([{ transform: 'translateY(46px) rotate(-1.5deg) scale(.94)', opacity: 0 }, { transform: 'translateY(-5px) rotate(.4deg) scale(1.01)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' });
    W.sound.play('prompt');
    el.setAttribute('aria-label', p.title);
    el.innerHTML = `<h2>${p.icon ? A.item(p.icon) : ''}<span>${p.title}</span></h2>${p.timed ? '<div class="bar"><i></i></div>' : ''}<p>${p.body}</p>` +
      (p.cards ? `<div class="choices">${p.cards.map(c => A.card(c, v.cfg.penaltyX)).join('')}</div>` : '') +
      `<div class="choices${p.choices.length > 5 && !p.choices.some(c => c.card) ? ' many' : ''}">${p.choices.map((c, i) => `<button data-choice="${i}" class="${c.cls || ''}"${c.label ? ` aria-label="${c.label}"` : ''}>${c.html}</button>`).join('')}</div>`;
    const f = el.querySelector('button'); if (f) f.focus({ preventScroll: true });
  }
  function toast(text, icon, ms) {
    $('banner').innerHTML = `<div>${icon ? A.item(icon) : ''}<span>${esc(text)}</span></div>`;
    G.bannerEnd = G.clock + (ms || 1100);
  }
  function say(p, text, ms) { G.bubbles[p] = text; if (W.scene) W.scene.talk(p, ms || 1500); later(ms || 1500, () => { delete G.bubbles[p]; }); }
  function feel(p, mood, ms) { G.moods[p] = mood; if (W.scene && mood === 'shock') W.scene.act(p, 'flinch'); later(ms || 1600, () => { if (G.moods[p] === mood) delete G.moods[p]; }); }
  const later = (ms, fn) => G.fx.push({ at: G.clock + ms, fn });

  /* Sets up whatever the match is waiting for: bot moves, the countdown and possible call-outs. */
  function plan(busy, clock) {
    const S = G.S, w = S.wait, speed = +opts.speed;
    G.jobs = [];
    G.busy = G.clock + busy;
    if (S.winner !== null) { G.deadline = null; finish(busy); return; }
    if (!G.guest) for (const p of w.players) if (isBot(p)) botMove(p, speed);
    if (w.kind === 'victory') W.sound.play('roll');
    let ms = w.ms;
    if (w.kind === 'turn') {
      const n = S.turn.n;
      if (G.turn && G.turn.n === n && G.turn.S === S) ms = Math.min(ms, Math.max(G.turn.left, 1500));
      G.turn = { n, S, left: ms };
      if (w.players[0] === ME && !G.called['turn' + n]) { G.called['turn' + n] = 1; W.sound.play('turn'); }
      if (!G.called['fuse' + n] && G.view.bombs.some(b => b.p === w.players[0] && b.count === 1)) { G.called['fuse' + n] = 1; W.sound.play('roll'); }
      for (const q of S.players) if (!G.guest && isBot(q.id) && !G.called[n + '-' + q.id]) {
        const t = W.bot.callout(E.view(S, q.id), rnd);
        G.called[n + '-' + q.id] = 1;
        if (t !== null) G.jobs.push({ p: q.id, at: G.busy + W.bot.delay('callout', rnd), fn: () => { if (E.view(S, q.id).players[t].callable) send(q.id, { type: 'callout', target: t }); } });
      }
    }
    if (G.guest) ms = clock ? clock : ms;
    /* A friend's move takes a moment to arrive, so the host waits a little past the end of their bar. */
    const late = G.online && !G.guest && w.players.some(p => p !== ME && !isBot(p)) ? 1200 : 0;
    G.deadline = w.ms ? { id: w.id, at: G.busy + ms, late, total: w.ms, kind: w.kind } : null;
  }
  const isBot = p => p !== ME && !(G.online && W.room.human(p));
  function botMove(p, speed) { const S = G.S, w = S.wait; G.jobs.push({ p, at: Math.max(G.busy, G.clock) + W.bot.delay(w.kind, rnd) * speed, fn: () => { const a = W.bot.decide(E.view(S, p), rnd); if (a) send(p, a); } }); }
  function send(p, a) {
    if (G.guest) {
      const w = G.view.wait;
      if (a.type !== 'callout') { if (!w || !w.mine || G.sent === w.id) return false; G.sent = w.id; a = Object.assign({ waitId: w.id }, a); }
      G.sel = null; W.room.act(a); renderPrompt(); return true;
    }
    if (G.deadline && G.turn && G.deadline.kind === 'turn') G.turn.left = G.deadline.at - G.clock;
    return after(E.act(G.S, p, a), p);
  }
  function after(res, p) {
    if (!res.ok) { if (p === ME) toast(res.error, null, 1300); return false; }
    react(E.eventsFor(res.events, ME));
    if (G.online) W.room.push(res.events);
    return true;
  }
  function react(events, clock) {
    const from = snapPositions();
    if (G.sel && !G.sel.intel) G.sel = null;
    const busy = animate(events, from);
    save();
    G.busy = G.clock + busy;
    render(); plan(busy, clock);
  }
  function finish(busy) {
    if (G.over) return;
    G.over = true;
    const won = G.S.winner === ME, r = store.get('record', { wins: 0, played: 0 });
    r.played++; if (won) r.wins++;
    store.set('record', r); if (!G.online) store.del('save');
    later(busy + (W.scene ? 2400 : 900), () => { W.sound.play(won ? 'party' : 'lose'); D.over(see(), r.wins, r.played, G.online); });
  }

  /* ---------- animation: consumes events, never changes the match ---------- */
  const QUIPS = {
    declare: ['LAST CARD!', 'LAST CARD, losers!', 'One. Card. Left.'], callout: ['Forgot something?', 'I SAW THAT.', 'Rules are rules!'], penalty: ['What the deck?!', 'Rude.', 'My hands are only so big!', 'I had plans!'],
    boom: ['I’m fine.', 'My eyebrows!', 'Who gave them bombs?'], block: ['Nope.', 'Not today!'], reflect: ['No, YOU.', 'Return to sender!'], skipped: ['Wake me later.', 'Zzz'], win: ['Too easy.', 'Bow. Now.'],
    bomb: ['Take it! TAKE IT!', 'Not mine anymore!'], resurrect: ['Sit back down.', 'Not so fast.'], identity: ['Ooh, nice cards.', 'Trade you!'], wrong: ['Oh. Never mind.'],
  };
  const quip = k => QUIPS[k][Math.floor(rnd() * QUIPS[k].length)];
  const box = id => { const e = $(id); if (!e) return null; const r = e.getBoundingClientRect(), g = $('game').getBoundingClientRect(); return { x: r.left - g.left + r.width / 2, y: r.top - g.top + r.height / 2 }; };
  const spot = p => (p === ME ? box('hand') : box('seat-' + p));
  const snapPositions = () => ({ deck: box('deck'), discard: box('discard') });
  function fly(html, a, b, delay, spin) {
    if (W.scene || calm() || !a || !b) return;
    const d = document.createElement('div');
    d.innerHTML = html;
    const el = d.firstElementChild;
    $('fx').append(el);
    const at = p => `translate(${p.x - 35}px,${p.y - 49}px)`;
    el.animate([{ transform: at(a) + ' rotate(0) scale(.7)', opacity: 1 }, { transform: at(b) + ` rotate(${spin || 0}deg) scale(1)`, opacity: 1 }], { duration: 300, delay, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }).onfinish = () => el.remove();
  }
  function blast(p) {
    if (W.scene) return W.scene.blast(p);
    const s = spot(p);
    if (!s || calm()) return;
    const d = document.createElement('div');
    d.className = 'blast'; d.style.left = s.x + 'px'; d.style.top = s.y + 'px';
    d.innerHTML = '<svg viewBox="0 0 100 100"><path d="M50 2 60 26 82 10 77 36 99 40 80 55 95 76 69 73 68 97 50 78 31 97 31 73 5 77 20 55 1 40 23 36 18 10 40 26Z" fill="#ffd23f" stroke="#22121f" stroke-width="4" stroke-linejoin="round"/><path d="M50 24 58 40 74 38 65 52 74 66 57 63 50 77 43 63 26 66 35 52 26 38 42 40Z" fill="#ff7a59"/></svg>';
    $('fx').append(d);
    d.animate([{ transform: 'scale(.1)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 700 }).onfinish = () => d.remove();
  }
  /* The first bomb a player ever sees comes with an explanation. Friends don't wait for a dialog, so online it stays behind the bomb's tag. */
  function teachBomb() {
    if (G.online || store.get('bombSeen', false)) return;
    later(2200, () => { if (G.S.winner !== null || D.isOpen() || G.sel || !G.view.bombs.length || store.get('bombSeen', false)) return; store.set('bombSeen', true); D.bomb(G.S.cfg); });
  }
  function animate(events, pos) {
    const N = names(), who = p => (p === ME ? 'You' : N[p]), whom = p => (p === ME ? 'you' : N[p]);
    let t = 0;
    const at = (ms, fn) => { if (t === 0) fn(); else later(t, fn); t += ms; };
    const talk = (p, k) => { if (p !== ME) say(p, quip(k)); };
    for (const e of events) switch (e.type) {
      case 'play': at(W.scene ? 460 : 340, () => { if (W.scene) W.scene.play(e.p, e.card); else fly(A.card(e.card, G.S.cfg.penaltyX), spot(e.p), pos.discard, 0, 8); W.sound.play('play'); }); break;
      case 'draw': if (e.n) at(e.why === 'turn' ? 320 : 480, () => {
        if (W.scene && e.p !== ME) W.scene.fly('deck', e.p, Math.min(e.n, 6));
        for (let i = 0; i < Math.min(e.n, 5); i++) fly(A.back(), pos.deck, spot(e.p), i * 60, -8);
        W.sound.play(e.why === 'timeout' && e.p === ME ? 'timeup' : 'draw');
        if (e.n >= 4) W.sound.react(e.p === ME ? 'aww' : 'laugh');
        if (e.why === 'penalty' || e.why === 'draw') { feel(e.p, 'shock'); talk(e.p, 'penalty'); }
      }); break;
      case 'power': at(1150, () => { if (W.scene) W.scene.coin(e.id, e.p, e.target); toast(`${who(e.p)} ${e.p === ME ? 'use' : 'uses'} ${W.ITEM[e.id].name}${e.target !== null && e.target !== undefined ? ' on ' + whom(e.target) : ''}`, e.id); const it = W.ITEM[e.id]; W.sound.play(it.rarity === 'legendary' ? 'legend' : it.type === 'attack' ? 'attack' : 'power'); if (e.id === 'timemachine') W.sound.play('warp'); if (it.rarity === 'legendary') W.sound.react('gasp'); }); break;
      case 'defend': at(1000, () => {
        if (W.scene) W.scene.shield(e.p, e.id);
        toast(`${who(e.p)} ${e.p === ME ? 'use' : 'uses'} ${W.ITEM[e.id].name}${e.id === 'mirror' ? '! Back to ' + whom(e.from) : '!'}`, e.id); W.sound.play('defend');
        talk(e.p, e.id === 'mirror' ? 'reflect' : 'block'); feel(e.p, 'happy');
      }); break;
      case 'hit': if (e.k !== 'penalty' && e.k !== 'bomb') at(150, () => { feel(e.to, 'shock'); W.sound.play('hit'); if (e.to === ME) W.sound.react('boo'); }); if (e.k === 'identity') talk(e.from, 'identity'); break;
      case 'boom': { const hit = events.find(x => x.type === 'draw' && x.why === 'bomb' && x.p === e.p), n = hit ? hit.n : 0; at(900, () => { blast(e.p); feel(e.p, 'soot', 4000); talk(e.p, 'boom'); W.sound.play('boom'); W.sound.react('gasp', true); toast(n ? `BOOM! ${who(e.p)} ${e.p === ME ? 'draw' : 'draws'} ${n}` : `BOOM! ${who(e.p)} got caught`, 'timebomb', 1600); }); break; }
      case 'skipped': at(450, () => { feel(e.p, 'sleep', 2200); W.sound.play('skip'); talk(e.p, 'skipped'); if (e.p === ME) toast('You miss this turn', 'trap'); }); break;
      case 'bomb': at(600, () => { W.sound.play('tick'); toast(`Bomb on ${whom(e.p)}! Boom in ${T.plural(e.count, 'turn')}`, 'timebomb', 1700); }); teachBomb(); break;
      case 'bombpass': at(400, () => { talk(e.p, 'bomb'); W.sound.play('pass'); if (e.to === ME || e.p === ME || G.passes++ < 3) toast(`${who(e.p)} passed ${whom(e.to)} the bomb!`, 'timebomb', 1500); }); break;
      case 'item': at(800, () => { toast(`You got ${W.ITEM[e.id].name}`, e.id); W.sound.play(W.ITEM[e.id].rarity === 'common' ? 'box' : 'jackpot'); }); break;
      case 'loseitem': if (e.p === ME) at(600, () => toast(`You lost ${W.ITEM[e.id].name}`, e.id)); break;
      case 'callout': at(700, () => { if (e.p !== ME) say(e.p, quip(e.right ? 'callout' : 'wrong')); toast(e.right ? `${who(e.p)} called out ${whom(e.target)}!` : `Wrong call! ${who(e.p)} ${e.p === ME ? 'draw' : 'draws'} ${W.CALLOUT.wrong}`, 'silence'); W.sound.play(e.right ? 'caught' : 'wrong'); W.sound.react('laugh'); }); break;
      case 'declare': at(350, () => { talk(e.p, 'declare'); W.sound.play('last'); }); break;
      case 'resurrect': at(1200, () => { toast(`${who(e.p)} cancelled ${e.target === ME ? 'your' : N[e.target] + '’s'} win!`, 'resurrection'); W.sound.play('legend'); W.sound.react('gasp', true); talk(e.p, 'resurrect'); feel(e.target, 'angry', 3000); }); break;
      case 'blackhole': at(W.scene ? 1400 : 700, () => { if (W.scene) W.scene.blackhole(G.S.players.map(p => p.id)); else for (const p of G.S.players) { fly(A.back(), spot(p.id), pos.discard, 0, 200); fly(A.back(), pos.discard, spot(p.id), 380, 200); } W.sound.play('warp'); }); break;
      case 'swap': at(500, () => { if (W.scene) { W.scene.fly(e.a, e.b, 5, 0.05); W.scene.fly(e.b, e.a, 5, 0.05); } fly(A.back(), spot(e.a), spot(e.b), 0, 20); fly(A.back(), spot(e.b), spot(e.a), 0, -20); }); break;
      case 'steal': at(400, () => { if (e.from === ME) toast(`${who(e.to)} stole a power-up from you`, 'pickpocket'); }); break;
      case 'magnet': at(450, () => { if (W.scene) W.scene.fly(e.from2, e.p, 1); fly(A.back(), spot(e.from2), spot(e.p), 0, 10); }); break;
      case 'xray': G.sel = { intel: true }; break;
      case 'rewind': if (W.scene) at(700, () => W.scene.rewind()); break;
      case 'win': at(500, () => { if (W.scene) { const most = G.S.players.filter(q => q.id !== e.p).reduce((a, q) => (q.hand.length > a.hand.length ? q : a)); W.scene.win(e.p, most.id); } talk(e.p, 'win'); if (e.p === ME) { W.sound.play('win'); W.sound.react(rnd() < 0.5 ? 'cheer' : 'cheer2', true); } else W.sound.react('aww', true); }); break;
    }
    return t;
  }

  /* ---------- clock ---------- */
  function tick(now) {
    const dt = Math.min(Math.max(now - (tick.last || now), 0), G && G.online ? 1500 : 250);
    tick.last = now;
    if (!G || (!G.online && (D.isOpen() || G.paused || document.hidden))) return; // friends don't wait for a menu
    G.clock += dt;
    let dirty = false;
    const ready = G.fx.filter(f => f.at <= G.clock);
    if (ready.length) { G.fx = G.fx.filter(f => f.at > G.clock); for (const f of ready) f.fn(); dirty = true; }
    if (!G) return;
    if (G.bannerEnd && G.clock >= G.bannerEnd - 170 && $('banner').firstChild) $('banner').firstChild.classList.add('out');
    if (G.bannerEnd && G.clock >= G.bannerEnd) { $('banner').innerHTML = ''; G.bannerEnd = 0; }
    if (dirty) { T.sync(G.view, G.moods); T.seats(G.view, G.moods, G.bubbles); }
    if (G.clock >= G.busy && G.busy) { G.busy = 0; renderPrompt(); }
    if (G.inbox.length && (G.clock >= G.busy || G.inbox.length > 3)) { const m = G.inbox.shift(); G.S = m.S; G.sent = null; react(m.events, m.clock); return; }
    const due = G.jobs.filter(j => j.at <= G.clock).sort((a, b) => a.at - b.at)[0];
    if (due) { G.jobs = G.jobs.filter(j => j !== due); due.fn(); return; }
    const d = G.deadline;
    const frac = d ? Math.max(0, Math.min(1, (d.at - G.clock) / d.total)) : 0;
    $('timer').firstElementChild.style.width = d && d.kind === 'turn' ? frac * 100 + '%' : '0';
    const b = $('prompt').querySelector('.bar i'); if (b && d && d.kind !== 'turn') b.style.width = frac * 100 + '%';
    if (d && d.kind === 'turn' && G.view.wait && G.view.wait.mine && d.at - G.clock < 3000) { const s = Math.ceil((d.at - G.clock) / 1000); if (s !== G.lastTick) { G.lastTick = s; W.sound.play('count'); } }
    if (d && !G.guest && G.clock >= d.at + d.late) { G.deadline = null; after(E.expire(G.S, d.id), null); }
  }
  setInterval(() => tick(performance.now()), 50);

  /* ---------- input ---------- */
  function playCard(id) {
    const v = G.view, c = v.hand.find(x => x.id === id), w = v.wait;
    if (!c || G.sel && G.sel.card || G.guest && w && G.sent === w.id) return;
    if (!v.legal.includes(id)) {
      const b = $('hand').querySelector(`[data-card="${id}"]`);
      if (b) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
      toast(!(w && w.mine) ? 'It isn’t your turn yet' : v.turn.drawn ? 'You can only play the card you drew' : v.turn.silenced && W.CARDS[c.kind].action ? 'You’re silenced: no action cards' : `Match ${v.color} or the top card`, null, 1300);
      return;
    }
    const a = { type: 'play', card: id };
    if (W.CARDS[c.kind].wild) { G.sel = { card: id, cardObj: c, action: a }; renderPrompt(); } else send(ME, a);
  }
  function openItem(uid) { G.sel = { item: uid, info: true }; renderPrompt(); }
  function choose(i) {
    const c = G.prompt && G.prompt.choices[i];
    if (!c) return;
    if (c.act === 'cancel') { G.sel = null; renderPrompt(); return; }
    if (c.card && W.CARDS[c.card.kind].wild) { G.sel = { card: c.card.id, cardObj: c.card, action: c.act, reactive: G.view.wait.id }; renderPrompt(); return; }
    send(ME, c.act);
  }
  function callOut(p) { send(ME, { type: 'callout', target: p }); }
  function drawOrPass() { if (G.view.canDraw) send(ME, { type: 'draw' }); else if (G.view.canPass) send(ME, { type: 'pass' }); else if (G.view.legal.length) toast('You have a card you can play', null, 1300); }
  function pause() { if (G && G.S.winner === null) D.pause(G.online); }
  $('game').addEventListener('click', e => {
    W.sound.unlock();
    const b = e.target.closest('button');
    if (!b || !G) return;
    const d = b.dataset;
    if (d.card) playCard(+d.card);
    else if (d.choice) choose(+d.choice);
    else if (d.item) openItem(+d.item);
    else if (d.callout) callOut(+d.callout);
    else if (d.bomb !== undefined) D.bomb(G.S.cfg);
    else if (d.act || b.id === 'deck') drawOrPass();
    else if (b.id === 'btnPause') pause();
    else if (b.id === 'btnHelp') D.rules(G.S.cfg);
    else if (b.id === 'btnLog') D.log(G.S.log, names(), ME);
  });
  document.addEventListener('keydown', e => {
    if (!G || D.isOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(), n = +k;
    if (n >= 1 && n <= 9) {
      if (!$('prompt').hidden) choose(n - 1); else { const it = G.view.items[n - 1]; if (it) openItem(it.uid); }
    } else if (k === 'escape') { if (G.sel) { G.sel = null; renderPrompt(); } else pause(); }
    else if (k === 'p') pause();
    else if (k === 'd') drawOrPass();
    else if (k === 'l') { if (G.view.wait && G.view.wait.mine && G.view.wait.kind === 'last') send(ME, { type: 'declare' }); }
    else if (k === 'c') { const p = G.view.players.find(q => q.callable && q.count !== null); if (p) callOut(p.id); }
    else if (k === 'arrowleft' || k === 'arrowright') {
      const root = $('prompt').hidden ? $('hand') : $('prompt'), all = [...root.querySelectorAll('button')], i = all.indexOf(document.activeElement), step = k === 'arrowleft' ? -1 : 1;
      const t = all[i < 0 ? Math.max(0, all.findIndex(b => b.classList.contains('ok'))) : (i + step + all.length) % all.length];
      if (t) { t.focus(); t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    } else return;
    e.preventDefault();
  });
  $('dlg').addEventListener('click', e => {
    const b = e.target.closest('[data-dlg]');
    if (!b) return;
    const a = b.dataset.dlg;
    if (a === 'settings') return D.settings(opts);
    if (a === 'rules') return D.rules(G ? G.S.cfg : makeCfg());
    if (a === 'restart' && G && G.online) return W.room.start();
    D.close();
    if (a === 'lobby') return W.room.lobby();
    if (a === 'leave') { W.room.leave(); return showMenu(); }
    if (a === 'restart') begin(E.create(G.S.cfg, names(), (Math.random() * 2 ** 31) | 0), G.S.cast);
    if (a === 'menu') showMenu();
  });
  $('dlg').addEventListener('cancel', e => { if (G && G.S.winner !== null) e.preventDefault(); });
  $('dlg').addEventListener('change', e => {
    const t = e.target, map = { setSound: 'sound', setVolume: 'volume', setMusic: 'music', setMusicVolume: 'musicVolume', setCrowd: 'crowd', setCalm: 'calm', setSize: 'size', setSpeed: 'speed', setReact: 'react' };
    if (!map[t.id]) return;
    opts[map[t.id]] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value;
    store.set('opts', opts); applyOpts(); W.sound.play('turn');
  });
  function applyOpts() {
    W.sound.on = opts.sound; W.sound.volume = opts.volume / 100; W.sound.music = opts.music; W.sound.musicVolume = opts.musicVolume / 100; W.sound.crowd = opts.crowd; W.sound.apply();
    for (const k of ['s', 'm', 'l']) document.body.classList.toggle('size-' + k, k === opts.size);
    document.body.classList.toggle('calm', opts.calm);
    if (W.scene) W.scene.calm = calm();
    if (G) render();
  }
  addEventListener('resize', () => { if (G) render(); else menuScene(); });
  if (document.fonts) document.fonts.ready.then(() => { if (!G && document.body.classList.contains('ready')) menuScene(); });

  /* What the room may do with the match. */
  const forRoom = {
    get state() { return G; }, setup, recast,
    hush() { W.sound.unlock(); },
    cfg: (mode, players) => W.config(mode, Object.assign({}, mode === 'custom' ? setup.custom : {}, { players, reactMs: Math.max(5000, +opts.react), lastMs: Math.max(5000, +opts.react) })),
    play: (S, online) => begin(S, null, online), menu: () => { D.close(); showMenu(); },
    left: () => (G.deadline ? Math.max(0, G.deadline.at - Math.max(G.busy, G.clock)) : 0),
    move: (p, a) => { const r = E.act(G.S, p, a); if (r.ok) { if (G.deadline && G.turn && G.deadline.kind === 'turn') G.turn.left = G.deadline.at - G.clock; after(r, p); } return r; },
    step: (S, events, clock) => { G.inbox.push({ S, events, clock }); },
    refused: text => { if (!G) return; G.sent = null; if (text !== 'Too late') toast(text, null, 1300); renderPrompt(); },
    note: text => { if (G) toast(text, null, 2200); },
    /* A friend's line dropped, or came back: a bot takes the seat meanwhile. */
    away: p => { if (G && G.S.winner === null && G.S.wait && G.S.wait.players.includes(p)) botMove(p, 1); },
    back: p => { if (G) G.jobs = G.jobs.filter(j => j.p !== p); },
  };
  $('version').textContent = W.VERSION;
  W.app = { get state() { return G; }, send, begin, refresh() { if (G) render(); else renderMenu(); } };
  /* Cards are painted with the display font, so everything waits for it. */
  Promise.all([W.cards.ready, W.booth.ready]).then(() => {
    if (W.scene) {
      if (!W.WORLDS.some(w => w.id === setup.world)) setup.world = 'moon';
      W.scene.world(setup.world);
      const pics = W.scene.portraits(); const bot = (i, mood) => `<img class="face" alt="" src="${pics[(i + 7) % 7][mood === 'happy' ? 'happy' : 'idle']}">`; A.bot = bot;
    } else A.bot = A.face;
    A.face = (i, mood) => { const l = sitting[i + 1]; return !l ? A.bot(i, mood) : l.id ? C.pic(l.id, mood) : l.bot !== undefined ? A.bot(l.bot, mood) : W.booth.picOf(l, mood); };
    A.me = mood => C.pic(sitting[0] && G ? sitting[0].id : setup.you, mood);
    drawLogo(); applyOpts(); applyCast(chosen(7)); renderMenu(); menuScene();
    document.body.classList.add('ready');
    W.room.resume(forRoom);
  });
})(globalThis);
