/* What the Deck?! — playing with friends. The host's browser runs the match; everyone else gets only what their own
   seat may see, turned round so that they are seat 0. That way the table, the hand and the prompts work the same for
   every player. Empty seats, and players who lose their connection, are played by bots. */
(function (root) {
  'use strict';
  const W = root.WTD, E = W.engine, A = W.art, B = W.booth, C = W.crew, { $, esc, plural } = W.table;
  const PROTO = 1, ABC = 'ABCDEFGHJKMNPQRTUVWXYZ2346789', MAX = 8, dlg = $('roomDlg'), body = $('room');
  const rid = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => ABC[v % ABC.length]).join('');
  const clean = s => String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u001f{}[\]|]/g, '').trim().slice(0, 12);
  const codeOf = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  const local = (k, v) => { try { if (v === undefined) return localStorage.getItem('wtd.' + k); localStorage.setItem('wtd.' + k, v); } catch (e) { /* storage unavailable */ } return null; };
  let R = null, app = null, note = '', hurt = false, queue = Promise.resolve();
  const X = W.room = {};
  X.on = () => !!R;

  /* ---------- who you are ---------- */
  const photo = () => local('showFace') === '1' && B.who[0].face;
  let face = { of: null, src: null };
  function profile() {
    const j = B.who[0], char = app.setup.you; let src = null;
    if (char === 'j0' && photo()) {
      if (face.of !== j.src) { const c = document.createElement('canvas'); c.width = c.height = 160; c.getContext('2d').drawImage(j.face, 0, 0, 160, 160); face = { of: j.src, src: c.toDataURL('image/webp', 0.82) }; }
      src = face.src;
    }
    return { name: clean(local('name')), hat: char[0] === 'j' ? B.who[+char[1]].hat : j.hat, src, char };
  }
  /* What another browser says about itself is checked before it is used. */
  const checked = d => ({ char: C.valid(d.char) ? d.char : 'j0', name: clean(d.name), hat: W.HATS.some(h => h.id === d.hat) ? d.hat : W.HATS[0].id, src: typeof d.src === 'string' && d.src.length < 120000 && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(d.src) ? d.src : null });
  /* A character's own model or color, worked out from its id. */
  const withChar = p => { const o = { name: p.name, hat: p.hat, src: p.src, char: p.char }; if (p.char[0] === 'b') { o.bot = C.bot(p.char); o.src = null; } else if (p.char !== 'j0') { o.color = W.JESTERS[+p.char[1]].color; o.src = null; } return o; };
  const seen = d => withChar(checked(d));
  const picture = src => new Promise(done => { if (!src) return done(null); const im = new Image(); im.onload = () => done(im); im.onerror = () => done(null); im.src = src; });

  /* ---------- turning the table round for one player ---------- */
  const PEOPLE = ['p', 'from', 'to', 'target', 'a', 'b', 'from2', 'to2'];
  const turner = (seat, n) => x => (Number.isInteger(x) ? (x - seat + n) % n : x);
  const turnAll = (o, m) => { const c = Object.assign({}, o); for (const k of PEOPLE) if (k in c) c[k] = m(c[k]); return c; };
  const turnLog = (l, m) => Object.assign({}, l, { text: l.text.replace(/\{(\d+)('s)?\}/g, (_, i, s) => `{${m(+i)}${s || ''}}`) });
  X.turnView = function (v, seat) {
    const n = v.players.length, m = turner(seat, n), o = Object.assign({}, v, { me: m(v.me), winner: m(v.winner) });
    if (v.wait) { o.wait = Object.assign({}, v.wait, { players: v.wait.players.map(m) }); for (const k of ['target', 'candidate']) if (k in o.wait) o.wait[k] = m(o.wait[k]); if (v.wait.attack) o.wait.attack = turnAll(v.wait.attack, m); }
    if (v.turn) o.turn = turnAll(v.turn, m);
    if (v.penalty) o.penalty = turnAll(v.penalty, m);
    if (v.intel) o.intel = turnAll(v.intel, m);
    if (v.passTo) o.passTo = { number: m(v.passTo.number), skip: m(v.passTo.skip), reverse: m(v.passTo.reverse) };
    o.bombs = v.bombs.map(b => turnAll(b, m));
    o.items = v.items.map(i => Object.assign({}, i, { targets: i.targets.map(m) }));
    o.players = v.players.map(q => { const st = {}; for (const k of Object.keys(q.status)) st[k] = turnAll(q.status[k], m); return Object.assign({}, q, { id: m(q.id), status: st }); }).sort((a, b) => a.id - b.id);
    return o;
  };
  X.turnEvents = (events, seat, n) => E.eventsFor(events, seat).map(e => turnAll(e, turner(seat, n)));
  /* A move from another browser: only known fields of the right kind get through, turned back to real seats. */
  function moveOf(a, seat, n) {
    if (!a || typeof a !== 'object') return null;
    const o = {};
    for (const k of ['type', 'choice', 'color', 'id']) if (typeof a[k] === 'string') o[k] = a[k].slice(0, 20);
    for (const k of ['card', 'uid', 'waitId']) if (Number.isInteger(a[k])) o[k] = a[k];
    if (a.uid === null) o.uid = null;
    if (Number.isInteger(a.target) && a.target >= 0 && a.target < n) o.target = (a.target + seat) % n;
    return o;
  }

  /* ---------- host ---------- */
  const live = () => R.members.filter(m => m.line);
  const memberAt = p => R && R.host && R.members.find(m => m.seat === p);
  X.human = p => !!(memberAt(p) || {}).line; // someone's own browser is playing this seat right now
  const uniq = list => { const seen = new Set(); return list.map((s, i) => { const base = s || (i ? 'Friend' : 'Host'); let t = base, k = 2; while (seen.has(t.toLowerCase())) t = base.slice(0, 10) + ' ' + k++; seen.add(t.toLowerCase()); return t; }); };
  const crowd = () => { const all = [profile(), ...live()], names = uniq(all.map(p => p.name)); return all.map((p, i) => withChar(Object.assign({}, p, { name: names[i] }))); };
  /* The seats without a person, in the order the host picked. Photos the host put on other jesters stay with the host. */
  const filler = (list, n) => C.next(app.setup, n - list.length, list.map(p => p.char)).map(id => withChar({ char: id, name: clean(C.name(id)), hat: id[0] === 'j' ? B.who[+id[1]].hat : W.HATS[0].id, src: null }));
  const seatsNow = () => Math.max(R.seats, live().length + 1, 2);
  function lobbyFor(m) { const list = crowd(), i = live().indexOf(m) + 1; return { t: 'lobby', list, you: i, mode: R.mode, seats: seatsNow(), playing: R.playing }; }
  function tellLobby() { for (const m of live()) R.net.send(m.line, lobbyFor(m)); keep(); paint(); }
  const looksFor = seat => { const n = R.looks.length; return R.looks.map((_, p) => R.looks[(p + seat) % n]); };
  function sendStart(m) { const g = app.state; m.seq = g.S.seq; R.net.send(m.line, { t: 'start', looks: looksFor(m.seat), view: X.turnView(E.view(g.S, m.seat), m.seat), log: g.S.log.slice(-80).map(l => turnLog(l, turner(m.seat, R.looks.length))), clock: app.left() }); }
  /* Called by the match after every change. */
  X.push = function (events) {
    if (!R || !R.host) return;
    const S = app.state.S, n = R.looks.length;
    for (const m of live()) if (m.seat !== null) {
      const from = m.seq; m.seq = S.seq;
      R.net.send(m.line, { t: 'step', events: X.turnEvents(events, m.seat, n), view: X.turnView(E.view(S, m.seat), m.seat), log: S.log.filter(l => l.seq > from).map(l => turnLog(l, turner(m.seat, n))), clock: app.left() });
    }
    keep();
  };
  X.start = function () {
    const people = live(), list = crowd(), n = seatsNow(), cfg = app.cfg(R.mode, n);
    if (!people.length) { if (R.playing) X.lobby(); return say('Everyone else has left. Send the code again, or play the bots from the menu.'); }
    if (W.configProblem(cfg)) return say(W.configProblem(cfg));
    for (const m of R.members) m.seat = null;
    people.forEach((m, i) => { m.seat = i + 1; }); R.members = people;
    R.looks = [...list, ...filler(list, n)];
    R.playing = true;
    const S = E.create(cfg, uniq(R.looks.map(l => l.name)), rnd31());
    R.looks.forEach((l, i) => { l.name = S.players[i].name; });
    run(S);
  };
  const rnd31 = () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 1;
  function run(S) { queue = queue.then(async () => { const looks = await dress(R.looks); if (!R) return; shut(); app.play(S, { host: true, looks }); for (const m of live()) if (m.seat !== null) sendStart(m); tellLobby(); }); }
  const dress = looks => Promise.all(looks.map(async l => Object.assign({}, l, { face: await picture(l.src) })));
  X.lobby = function () { if (!R) return; R.playing = false; R.members = live(); for (const m of R.members) m.seat = null; app.menu(); show(); tellLobby(); };

  function hostHears(c, d) {
    let m = R.members.find(x => x.line === c);
    if (d.t === 'hi') {
      const no = why => { R.net.send(c, { t: 'no', why }); const net = R.net; setTimeout(() => net.drop(c), 600); };
      if (d.proto !== PROTO) return no('One of you has an older version of the game. Refresh the page and try again.');
      if (typeof d.key !== 'string' || d.key.length < 8 || d.key.length > 40) return;
      m = R.members.find(x => x.key === d.key);
      if (!m && live().length >= MAX - 1) return no('That table is full. Eight players is the most it holds.');
      if (m) { const old = m.line; m.line = c; if (old && old !== c) R.net.drop(old); } else { m = { key: d.key, seat: null, seq: 0 }; R.members.push(m); m.line = c; }
      Object.assign(m, checked(d));
      if (R.playing && m.seat !== null && app.state) { sendStart(m); app.back(m.seat); tellNote(`${R.looks[m.seat].name} is back.`, m); } else if (!R.playing) W.sound.play('turn');
      tellLobby();
    } else if (!m) return;
    else if (d.t === 'me') { Object.assign(m, checked(d)); tellLobby(); }
    else if (d.t === 'act') {
      if (!R.playing || m.seat === null || !app.state) return;
      const a = moveOf(d.a, m.seat, R.looks.length), r = a ? app.move(m.seat, a) : { ok: false, error: 'That isn’t possible now' };
      if (!r.ok) R.net.send(c, { t: 'err', text: r.error });
    } else if (d.t === 'bye') { m.left = true; R.net.drop(c); if (R.members.includes(m)) lost(c); }
  }
  function lost(c) {
    const m = R.members.find(x => x.line === c); if (!m) return;
    m.line = null;
    if (R.playing && m.seat !== null) { tellNote(`${R.looks[m.seat].name} ${m.left ? 'left' : 'lost connection'}. A bot plays for them.`); app.away(m.seat); } else if (!R.playing) R.members = R.members.filter(x => x !== m);
    m.left = false; tellLobby();
  }
  function tellNote(text, not) { app.note(text); for (const m of live()) if (m !== not) R.net.send(m.line, { t: 'note', text }); }

  /* ---------- guest ---------- */
  function guestHears(d) {
    if (d.t === 'lobby') {
      R.lost = false; R.in = true; R.info = { list: (Array.isArray(d.list) ? d.list : []).slice(0, MAX).map(seen), you: d.you, mode: d.mode, seats: d.seats, playing: !!d.playing }; hurt = false; note = ''; keep();
      if (!d.playing && app.state) { app.menu(); show(); } else if (!app.state) paint(true);
    } else if (d.t === 'start' && Array.isArray(d.looks) && d.view) {
      queue = queue.then(async () => {
        const looks = await dress(d.looks.slice(0, MAX).map(l => (Number.isInteger(l.bot) ? seen({ char: 'b' + Math.abs(l.bot) % 7, name: l.name }) : seen(l)))); if (!R) return;
        shut(); app.play(mirror(d), { host: false, looks, clock: d.clock });
      });
    } else if (d.t === 'step') queue = queue.then(() => { if (R && app.state) app.step(mirror(d, app.state), d.events, d.clock); });
    else if (d.t === 'err') app.refused(String(d.text).slice(0, 80));
    else if (d.t === 'note') app.note(String(d.text).slice(0, 80));
    else if (d.t === 'no') { const why = String(d.why).slice(0, 160); drop(); joinForm(why); }
    else if (d.t === 'end') { drop(); if (app.state) app.menu(); joinForm('The host ended the game.'); }
  }
  /* The part of a match that a guest's browser knows, in the shape the table code expects. */
  function mirror(d, g) {
    const v = d.view, fresh = (d.log || []).filter(l => l && typeof l.text === 'string'), last = g ? (g.inbox.length ? g.inbox[g.inbox.length - 1].S : g.S) : null;
    return { cfg: v.cfg, winner: v.winner, wait: v.wait, turn: v.turn, view: v, log: (last ? last.log : []).concat(fresh).slice(-300), players: v.players.map(p => ({ id: p.id, name: p.name, hand: { length: p.count || 0 } })) };
  }
  X.act = a => { if (R && !R.host && R.line) R.net.send(R.line, { t: 'act', a }); };

  /* ---------- opening and closing ---------- */
  function connect() {
    const me = R;
    const mine = f => (...a) => { if (R === me) f(...a); };
    R.net = W.net.open(R.host, R.code, {
      open: mine(() => { R.up = true; hurt = false; paint(); }),
      line: mine(c => { if (!R.host) { R.line = c; hurt = false; R.net.send(c, Object.assign({ t: 'hi', proto: PROTO, key: R.key }, profile())); } }),
      data: mine((c, d) => { if (R.host) hostHears(c, d); else if (c === R.line) guestHears(d); }),
      gone: mine(c => { if (R.host) lost(c); else if (c === R.line) { R.line = null; paint(); } }),
      trouble: mine(k => { if (k === 'missing' && !R.in) say('No game with that code yet. Check it with your friend. Still looking.'); else if (k === 'offline') say('Can’t reach the matchmaking server. Check your internet. Still trying.'); else if (k === 'retry' && !R.in) say('Still trying to connect. Check the code with your friend. Being on the same Wi-Fi helps.'); }),
    });
  }
  function keep() {
    if (!R) return;
    const o = { host: R.host, code: R.code, key: R.key, at: Date.now() };
    if (R.host) { Object.assign(o, { mode: R.mode, seats: R.seats, playing: R.playing, looks: R.looks, members: R.members.map(m => ({ key: m.key, seat: m.seat, name: m.name, hat: m.hat, src: m.src, char: m.char })) }); if (R.playing && app.state) { const S = app.state.S; o.S = Object.assign({}, S, { log: S.log.slice(-80), events: [] }); } }
    try { sessionStorage.setItem('wtd.room', JSON.stringify(o)); } catch (e) { /* storage unavailable: only a reload loses the game */ }
  }
  function drop() { if (R) { if (R.net) R.net.close(); R = null; } note = ''; hurt = false; try { sessionStorage.removeItem('wtd.room'); } catch (e) { /* storage unavailable */ } pill(''); }
  X.leave = function () {
    if (!R) return;
    if (R.host) for (const m of live()) R.net.send(m.line, { t: 'end' }); else if (R.line) R.net.send(R.line, { t: 'bye' });
    drop(); shut();
  };
  X.host = function () { app.hush(); R = { host: true, code: rid(5), key: rid(20), members: [], seats: app.setup.players, mode: app.setup.mode, playing: false, looks: null }; keep(); connect(); show(); };
  X.join = function (code) { app.hush(); joinForm('', code); };
  function dialUp(code) { R = { host: false, code, key: rid(20), line: null, in: false, info: null }; keep(); connect(); show(); }
  /* After a reload, or a phone that threw the page away in the background, everyone goes back to their seat. */
  X.resume = function (a) {
    app = a;
    let o = null; try { o = JSON.parse(sessionStorage.getItem('wtd.room')); } catch (e) { /* storage unavailable or damaged */ }
    const asked = codeOf(new URLSearchParams(location.search).get('join'));
    if (o && Date.now() - o.at < 3 * 3600e3 && codeOf(o.code).length === 5 && !(asked && asked !== o.code)) {
      if (o.host) {
        R = Object.assign({}, o, { S: undefined, members: (o.members || []).map(m => Object.assign({ line: null, seq: 0, char: 'j0' }, m)) });
        if (o.playing && o.S && o.S.v === W.VERSION && o.S.winner === null) { connect(); run(o.S); } else { R.playing = false; R.members = []; connect(); show(); }
      } else { R = { host: false, code: o.code, key: o.key, line: null, in: false, info: null }; connect(); show(); }
    } else if (asked) joinForm('', asked);
  };

  /* ---------- the lobby ---------- */
  const say = text => { note = text; hurt = true; paint(); };
  const shut = () => { if (dlg.open) dlg.close(); };
  const pic = p => (p.bot === undefined ? B.picOf(p) : A.bot(p.bot, 'idle'));
  const nameField = () => `<div class="opt"><label for="roomName">Your name</label><input type="text" id="roomName" maxlength="12" autocomplete="nickname" placeholder="Type your name" value="${esc(clean(local('name')))}"></div>`;
  const faceField = () => `<div class="row"><button data-room="crew">${R && R.host ? 'Choose characters' : 'Choose my character'}</button><button data-room="booth">My face and hat</button></div>` + (B.who[0].face && app.setup.you === 'j0' ? `<label class="opt tick"><span>Show my face photo to the players</span><input type="checkbox" id="roomFace"${local('showFace') === '1' ? ' checked' : ''}></label>` : '');
  function joinForm(why, code) {
    note = why || ''; hurt = !!why;
    body.className = 'join'; body.innerHTML = `<h2>Join a game</h2><p>Type the five-character code from your friend’s screen.</p>
      <input type="text" id="roomCode" class="code" maxlength="7" inputmode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Game code" placeholder="CODE" value="${esc(codeOf(code))}">
      ${nameField()}${faceField()}<p id="roomNote" role="status"></p><div class="row"><button class="primary big" data-room="join">Join</button><button data-room="leave">Back</button></div>`;
    open(); paint(); const f = codeOf(code).length === 5 ? $('roomName') : $('roomCode'); f.focus();
  }
  const open = () => { if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };
  function show() {
    if (R.host) {
      body.className = 'host'; body.innerHTML = `<h2>Play with friends</h2><p>Friends tap <b>Join</b> on the menu and type this code.</p><p class="code" id="roomShown" aria-label="Game code ${R.code.split('').join(' ')}">${R.code}</p>
        <div class="row"><button data-room="invite" id="roomInvite">Send an invite link</button></div>
        <h3>At the table</h3><div class="tokens" id="roomList"></div><p id="roomWho"></p>
        <div class="opts"><div class="opt"><label for="roomMode">Mode</label><select id="roomMode">${W.MODES.map(m => `<option value="${m.id}"${m.id === R.mode ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></div><div class="opt"><label for="roomSeats">Seats at the table</label><select id="roomSeats"></select></div></div>
        ${nameField()}${faceField()}<p id="roomNote" role="status"></p><div class="row stay"><button class="primary big" data-room="start" id="roomStart">Start</button><button data-room="leave">Close the game</button></div>`;
    } else {
      body.className = 'guest'; body.innerHTML = `<h2 id="roomHead">Joining</h2><p class="code small">${esc(R.code)}</p><div class="tokens" id="roomList"></div><p id="roomWho"></p>${nameField()}${faceField()}<p id="roomNote" role="status"></p><div class="row"><button data-room="leave">Leave</button></div>`;
    }
    open(); paint();
  }
  const people = (list, you) => list.map((p, i) => `<span class="token lit" title="${esc(p.name)}">${pic(p)}<span>${i === you ? 'You' : esc(p.name || (i ? 'Friend' : 'Host'))}</span></span>`).join('');
  function paint(reopen) {
    if (reopen && !dlg.open && R) show();
    const n = $('roomNote'); if (n) { n.textContent = note || (R && R.host && !R.up ? 'Opening your game…' : ''); n.classList.toggle('bad', hurt); }
    if (!R || !dlg.open || !$('roomList')) return;
    if (R.host) {
      const list = crowd(), n = seatsNow(), bots = n - list.length;
      $('roomList').innerHTML = people(list, 0) + filler(list, n).map(p => `<span class="token lit bot">${pic(p)}<span>${esc(p.name)}</span></span>`).join('');
      $('roomWho').textContent = list.length < 2 ? 'Waiting for friends to join.' : `You, ${plural(list.length - 1, 'friend')}${bots ? ` and ${plural(bots, 'bot')}` : ''}.`;
      $('roomSeats').innerHTML = Array.from({ length: MAX - 1 }, (_, i) => i + 2).filter(k => k >= list.length).map(k => `<option value="${k}"${k === n ? ' selected' : ''}>${k}${k > list.length ? ` (${plural(k - list.length, 'bot')})` : ''}</option>`).join('');
      $('roomStart').disabled = list.length < 2;
    } else {
      const f = R.info, mode = f && W.MODES.find(m => m.id === f.mode);
      $('roomHead').textContent = !R.line ? (R.in ? 'Reconnecting' : 'Looking for the game') : f ? 'You’re in!' : 'Joining';
      $('roomList').innerHTML = f ? people(f.list, f.you) : '';
      $('roomWho').textContent = !f || !R.line ? '' : f.playing ? 'A match is on. You join when the next one starts.' : `${mode ? mode.name + ', ' : ''}${plural(f.seats, 'seat')}. Waiting for the host to start.`;
    }
  }
  function changed() { if (!R) return; if (R.host) tellLobby(); else { if (R.line) R.net.send(R.line, Object.assign({ t: 'me' }, profile())); paint(); } }
  dlg.addEventListener('cancel', e => { e.preventDefault(); if (!R) shut(); });
  function tryJoin() {
    const code = codeOf($('roomCode').value); if (code.length !== 5) { say('The code has five characters. Check it with your friend.'); return $('roomCode').focus(); }
    dialUp(code);
  }
  async function invite() {
    const url = `${location.origin}${location.pathname}?join=${R.code}`, b = $('roomInvite'), done = t => { b.textContent = t; setTimeout(() => { if (b.isConnected) b.textContent = 'Send an invite link'; }, 2500); };
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { return await navigator.share({ title: 'What the Deck?!', text: `Play What the Deck?! with me. The code is ${R.code}.`, url }); } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); done('Link copied'); } catch (e) { note = url; hurt = false; paint(); }
  }
  dlg.addEventListener('click', e => {
    const b = e.target.closest('[data-room]'); if (!b) return; W.sound.unlock(); const a = b.dataset.room;
    if (a === 'join') tryJoin(); else if (a === 'start') X.start(); else if (a === 'invite') invite();
    else if (a === 'leave') { if (R) X.leave(); shut(); } else if (a === 'booth') B.open(0, i => { app.recast(i); back(); }); else if (a === 'crew') C.open({ setup: app.setup, change() { if (R && R.host && !app.state) tellLobby(); }, done() { app.recast(); back(); }, table: R && R.host ? { count: () => seatsNow() - crowd().length, set: k => { R.seats = k + crowd().length; }, min: () => (live().length ? 0 : 1), max: () => MAX - crowd().length, taken: () => crowd().slice(1).map(p => p.char) } : null });
  });
  /* Back from the booth or the character screen. The match may have started meanwhile. */
  const back = () => { if (app.state) changed(); else if (R) { const s = R; show(); if (R === s) changed(); } else joinForm('', $('roomCode').value); };
  dlg.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target.id === 'roomCode' || (e.target.id === 'roomName' && !R))) { e.preventDefault(); if (e.target.id === 'roomName') local('name', clean(e.target.value)); tryJoin(); } });
  dlg.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'roomName') { local('name', clean(t.value)); changed(); } else if (t.id === 'roomFace') { local('showFace', t.checked ? '1' : '0'); changed(); }
    else if (t.id === 'roomMode') { R.mode = t.value; tellLobby(); } else if (t.id === 'roomSeats') { R.seats = +t.value; tellLobby(); }
  });

  /* A guest whose host has gone quiet is told, and the match picks up when the host is back. */
  let shownPill = '';
  function pill(text) { if (text === shownPill) return; shownPill = text; $('netPill').textContent = text; $('netPill').hidden = !text; }
  setInterval(() => { if (!R || R.host || !app || !app.state) return pill(''); pill(!R.line ? 'Reconnecting to the game…' : R.net.quiet() > 7000 ? 'Waiting for the host…' : ''); }, 1000);
})(globalThis);
