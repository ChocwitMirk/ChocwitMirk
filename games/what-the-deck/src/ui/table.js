/* What the Deck?! — draws the table from a player's view. Reads only the view; never touches rules state. */
(function (root) {
  'use strict';
  const W = root.WTD = root.WTD || {}, A = W.art;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = W.table = { $, esc };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  T.plural = plural;

  const ARROW = '<svg viewBox="0 0 40 24" aria-hidden="true"><path d="M4 18Q20 0 33 13M35 3 34 15 22 14" fill="none" stroke="#fff4df" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const STATUS = { trap: 'Trapped', freeze: 'Frozen', silence: 'Silenced', mind: 'Controlled', smoke: 'Hidden' };
  const ICON = { trap: 'trap', freeze: 'freeze', silence: 'silence', mind: 'mind', smoke: 'smoke' };
  const tags = (v, p) => Object.keys(p.status).map(k => {
    const s = p.status[k], from = s.from !== undefined && s.from !== null ? `, from ${s.from === v.me ? 'you' : v.players[s.from].name}` : '';
    const left = k === 'freeze' ? `, ${plural(s.n, 'turn')} left` : k === 'smoke' ? ', for one round' : ', until their next turn';
    return `<span class="tag" title="${esc(STATUS[k] + from + left)}">${A.item(ICON[k])}${STATUS[k]}${k === 'freeze' ? ' ' + s.n : ''}</span>`;
  }).join('');

  function mood(v, p, extra) {
    if (extra) return extra;
    if (v.winner !== null) return p.id === v.winner ? 'happy' : 'angry';
    if (v.bombs.some(b => b.p === p.id)) return 'worry';
    if (p.status.freeze) return 'cold';
    if (p.status.trap) return 'angry';
    if (p.count !== null && p.count <= 2) return 'happy';
    return 'idle';
  }
  /* In 3D, name plates follow the characters on screen. */
  function place(p) {
    const a = W.scene.screen(p), h = W.scene.head(p), x = Math.max(innerWidth < 560 ? 36 : 54, Math.min(innerWidth - (innerWidth < 560 ? 36 : 54), a.x));
    return `left:${Math.round(x)}px;top:${Math.round(a.y)}px;--head:${Math.round(h.y - a.y)}px;`;
  }
  /* Bombs. A bomb loses one from its number each time anyone finishes a turn, except the turn it landed in. */
  const lastTurn = (v, b) => b.count === 1 && !!v.turn && b.born !== v.turn.n;
  const fuse = (v, bombs) => { const n = bombs.map(b => b.count).sort((a, b) => a - b); return `<button type="button" class="tag bomb${n[0] <= 2 ? ' hot' : ''}" data-bomb aria-label="Bomb: ${bombs.some(b => lastTurn(v, b)) ? 'blows up when this turn ends' : `${plural(n[0], 'turn')} to go`}. How bombs work">${A.item('timebomb')}<span>Boom <i>in </i>${n.join(', ')}</span></button>`; };
  const passes = (v, c) => { const to = v.passTo && v.passTo[c.kind]; return to === undefined || to === null || to === v.me ? null : to; }; // who gets your bomb if you play this card
  let said = {}, seatsNow = '';
  T.seats = function (v, moods, bubbles) {
    const n = v.players.length, order = [];
    for (let i = 1; i < n; i++) order.push(v.players[(v.me + i) % n]);
    const mid = (order.length - 1) / 2;
    const S = W.scene;
    const html = order.map((p, i) => {
      const bombs = v.bombs.filter(b => b.p === p.id), now = v.turn && v.turn.p === p.id && v.winner === null;
      return `<div class="seat${now ? ' now' : ''}" id="seat-${p.id}" style="${S ? place(p.id) : ''}--arc:${Math.round(Math.pow(Math.abs(i - mid) / Math.max(mid, 1.5), 2) * 34)}px">` +
        (S ? '' : A.face(p.id - 1, mood(v, p, moods[p.id]))) + (bombs.length ? `<div class="bombs">${bombs.map(b => A.bomb(b.count)).join('')}</div>` : '') +
        `<div class="plate"><b>${esc(p.name)}</b><div class="n"><span title="Cards" aria-label="${p.count === null ? 'cards hidden' : plural(p.count, 'card')}">${A.back()}${p.count === null ? '?' : p.count}</span>` +
        (v.cfg.powerups ? `<span title="Power-ups" aria-label="${plural(p.items, 'power-up')}">${A.box()}${p.items}</span>` : '') + `</div><div class="tags">${p.last === 'declared' ? '<span class="tag last">LAST CARD</span>' : ''}${bombs.length ? fuse(v, bombs) : ''}${tags(v, p)}</div></div>` +
        (p.callable ? `<button class="callout" data-callout="${p.id}">Call out</button>` : '') + (bubbles[p.id] ? `<div class="bubble${said[p.id] === bubbles[p.id] ? '' : ' new'}">${esc(bubbles[p.id])}</div>` : '') + '</div>';
    }).join('');
    said = Object.assign({}, bubbles);
    if (html !== seatsNow || !$('seats').firstChild) { seatsNow = html; $('seats').innerHTML = html; } // left alone when nothing changed, so its animations aren't restarted
  };
  T.center = function (v) {
    const d = $('deck');
    d.innerHTML = A.back() + `<span>${v.deck}</span>`;
    d.className = v.canDraw ? 'can' : '';
    d.setAttribute('aria-label', `Draw pile, ${plural(v.deck, 'card')}`);
    $('discard').innerHTML = A.card(v.top, v.cfg.penaltyX) + `<span class="sr" hidden>${W.cardName(v.top)}</span>`;
    const c = W.COLORS.find(x => x.id === v.color);
    $('colorNow').innerHTML = A.shape(v.color) + `<span>${c.name}</span>` + ARROW.replace('<svg', `<svg class="dir${v.dir < 0 ? ' rev' : ''}"`) + `<span>${v.dir > 0 ? 'Clockwise' : 'Counter-clockwise'}</span>` +
      (v.penalty ? `<span class="pen" title="Draw penalty">+${v.penalty.n}</span>` : '');
    if (W.scene) {
      const b = W.scene.deckBox(), s = W.scene.side();
      d.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;
      $('colorNow').style.cssText = `left:${s.x}px;top:${s.y}px`;
      $('colorNow').classList.toggle('tight', !s.wide);
    } else d.style.cssText = $('colorNow').style.cssText = '';
  };
  T.status = function (v, sorted) {
    const mine = v.wait && v.wait.mine && v.wait.kind === 'turn', me = v.players[v.me], bombs = v.bombs.filter(b => b.p === v.me);
    let head, sub = '';
    if (v.winner !== null) head = 'Match over';
    else if (mine) {
      head = v.turn.extra ? 'Double Play: one more card' : v.turn.drawn ? 'You can play the card you drew' : v.canDraw ? 'No match. Draw a card' : 'Your turn';
      if (v.turn.silenced) sub = 'Silenced: no action cards this turn.';
    } else if (v.turn) head = v.turn.p === v.me ? 'Hold on' : `${esc(v.players[v.turn.p].name)}’s turn`;
    if (bombs.length && v.winner === null) { // the cards that pass it on are marked in your hand
      const b = bombs.reduce((x, y) => (y.count < x.count ? y : x)), can = v.hand.some(c => passes(v, c) !== null && (!mine || v.legal.includes(c.id)));
      sub = (sub ? sub + ' ' : '') + `${lastTurn(v, b) ? 'Your bomb blows up when this turn ends!' : `Your bomb blows up in ${plural(b.count, 'turn')}.`} ${can ? 'Cards marked with a bomb pass it on.' : mine ? 'No card you can play passes it on.' : 'None of your cards pass it on.'}`;
    }
    $('game').classList.toggle('myturn', !!(v.turn && v.turn.p === v.me && v.winner === null));
    $('status').innerHTML = `<b>${head || ''}</b>${sub ? `<small>${sub}</small>` : ''}`;
    const st = tags(v, me);
    $('actions').innerHTML = (bombs.length ? fuse(v, bombs) : '') + (st ? `<div class="tags">${st}</div>` : '') + (me.last === 'declared' ? '<span class="tag last">LAST CARD</span>' : '') +
      (v.canDraw ? '<button class="primary" data-act="draw">Draw</button>' : '') + (v.canPass ? `<button data-act="pass">${v.turn.extra ? 'Finish turn' : 'Keep it'}</button>` : '');
    $('hand').classList.toggle('mine', !!mine);
  };
  const ORDER = { red: 0, blue: 1, green: 2, yellow: 3 };
  T.sort = hand => hand.slice().sort((a, b) => ((a.color ? ORDER[a.color] : 9) - (b.color ? ORDER[b.color] : 9)) || a.kind.localeCompare(b.kind) || (a.value || 0) - (b.value || 0) || a.id - b.id);
  T.hand = function (v) {
    const h = $('hand'), focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.card : null, cards = T.sort(v.hand);
    const legal = new Set(v.legal), x = h.scrollLeft;
    const mine = v.wait && v.wait.mine && v.wait.kind === 'turn';
    h.innerHTML = cards.map(c => {
      const to = mine && !legal.has(c.id) ? null : passes(v, c), name = to === null ? '' : esc(v.players[to].name);
      return `<button data-card="${c.id}" class="${legal.has(c.id) ? 'ok' : ''}" aria-label="${W.cardName(c)}${legal.has(c.id) ? ', playable' : ''}${name ? `, passes your bomb to ${name}` : ''}">${A.card(c, v.cfg.penaltyX)}${name ? `<span class="passes" aria-hidden="true">${A.item('timebomb')}${A.face(to - 1, 'idle')}<i>${name}</i></span>` : ''}</button>`;
    }).join('');
    const w = h.clientWidth - 40, cw = h.firstElementChild ? h.firstElementChild.offsetWidth : 80, need = cards.length * (cw + 6);
    const lap = need <= w || cards.length < 2 ? 6 : Math.max(-cw * 0.45, (w - cw) / (cards.length - 1) - cw);
    h.style.setProperty('--lap', lap + 'px');
    h.scrollLeft = x;
    if (focus) { const b = h.querySelector(`[data-card="${focus}"]`); if (b) b.focus({ preventScroll: true }); }
  };
  T.dock = function (v) {
    const d = $('dock');
    d.hidden = !v.cfg.powerups;
    if (d.hidden) return;
    let s = '';
    for (let i = 0; i < v.cfg.slots; i++) {
      const it = v.items[i], def = it && W.ITEM[it.id];
      s += it ? `<button class="slot${it.blocked ? '' : ' ready'}" data-item="${it.uid}" aria-label="${def.name}, ${def.rarity}. ${esc(it.blocked || 'Ready')}">${A.item(it.id)}<span>${def.name}<small>${esc(it.blocked || 'Ready to use')}</small></span></button>`
        : '<div class="slot empty">Empty slot</div>';
    }
    const left = v.cfg.boxEvery - v.progress;
    d.innerHTML = s + `<div class="boxbar" title="Mystery box in ${plural(left, 'turn')}" role="img" aria-label="Mystery box in ${plural(left, 'turn')}">${A.box()}<div class="pips">${Array.from({ length: v.cfg.boxEvery }, (_, i) => `<i class="${i < v.progress ? 'on' : ''}"></i>`).join('')}</div></div>`;
  };
  T.render = function (v, moods, bubbles) {
    T.status(v); T.hand(v); T.dock(v);
    if (W.scene) { T.fit(); T.me(); T.sync(v, moods); }
    T.seats(v, moods, bubbles); T.center(v);
  };
  T.sync = (v, moods) => { if (W.scene) W.scene.sync(v, p => mood(v, p, moods[p.id])); };
  /* The free part of the window, between the top bar and the player's own controls. */
  let last = '';
  T.fit = function (force) {
    const top = $('game').querySelector('header').offsetHeight, foot = $('me').offsetHeight, r = { x: 0, y: top, w: innerWidth, h: Math.max(160, innerHeight - top - foot) }, k = [r.w, r.h, r.y].join();
    if (k !== last || force) { last = k; document.documentElement.style.setProperty('--foot', foot + 'px'); W.scene.layout(r); }
  };
  /* Your jester sits on the status chip, at the left end of your cards. */
  T.me = () => {
    const r = $('statusRow').getBoundingClientRect(), small = innerWidth <= 760, h = Math.max(74, Math.min(small ? 124 : 190, innerHeight * (small ? 0.15 : 0.26)));
    W.scene.seat = { x: Math.max(r.left + h * 0.5, h * 0.8), y: r.top + 8, h };
  };
  T.forgetFit = () => { last = ''; };

  /* ---- decisions. Each returns {title, body, choices:[{html, act, cls}]} ---- */
  const ATTACK = {
    skip: ['Skip', 'You lose this turn.'], penalty: ['Draw penalty', ''], bomb: ['The bomb is going off', ''], draw: ['Apocalypse', ''], dragon: ['Dragon’s Breath', ''],
    trap: ['Bear Trap', 'You will miss your next turn.'], freeze: ['Freeze', `No power-ups for your next ${W.ITEM.freeze.n} turns.`], silence: ['Silence', 'No action cards on your next turn.'],
    mind: ['Mind Control', 'They will choose your next card.'], timebomb: ['Time Bomb', 'A ticking bomb gets stuck to you.'], pickpocket: ['Pickpocket', 'You lose a random power-up.'], identity: ['Identity Theft', 'They swap hands with you.'],
  };
  const ATTACK_ICON = { bomb: 'timebomb', draw: 'apocalypse' };
  const colorChoices = (make, not) => W.COLORS.filter(c => c.id !== not).map(c => ({ html: A.shape(c.id) + c.name, act: make(c.id) }));
  T.prompt = function (v, sel) {
    const w = v.wait, x = v.cfg.penaltyX, name = p => (p === null || p === undefined ? 'Nobody' : esc(v.players[p].name));
    if (sel && sel.card) {
      const c = sel.cardObj;
      return { title: 'Choose a color', body: `For your ${W.cardName(c)}.`, choices: [...colorChoices(col => Object.assign({}, sel.action, { color: col })), { html: 'Cancel', act: 'cancel' }] };
    }
    if (sel && sel.item) {
      const it = v.items.find(i => i.uid === sel.item);
      if (!it) return null;
      const d = W.ITEM[it.id], base = { type: 'power', uid: it.uid };
      let ch = [];
      if (!it.blocked) {
        if (d.target === 'one') ch = it.targets.map(p => ({ html: A.face(p - 1, 'idle') + `<span>${name(p)}<small>${v.players[p].count === null ? '? cards' : plural(v.players[p].count, 'card')}, ${plural(v.players[p].items, 'power-up')}</small></span>`, act: Object.assign({ target: p }, base) }));
        else if (d.pick === 'color') ch = colorChoices(c => Object.assign({ color: c }, base), d.id === 'paint' ? v.color : null).filter(o => d.id !== 'sweep' || v.hand.some(c => c.color === o.act.color)).map(o => (d.id === 'sweep' ? { html: o.html + ` (${v.hand.filter(c => c.color === o.act.color).length})`, act: o.act } : o));
        else ch = [{ html: 'Use it', act: base, cls: 'primary' }];
      }
      return { icon: it.id, title: d.name, body: `${d.desc} <b>${d.rarity[0].toUpperCase() + d.rarity.slice(1)}.</b>${it.blocked ? ` ${esc(it.blocked)}.` : ''}`, choices: [...ch, { html: it.blocked ? 'Close' : 'Cancel', act: 'cancel' }] };
    }
    if (sel && sel.intel && v.intel) return { icon: 'xray', title: `${name(v.intel.target)}’s hand`, body: 'As it was when you looked.', cards: T.sort(v.intel.cards), choices: [{ html: 'Got it', act: 'cancel', cls: 'primary' }] };
    if (!w || !w.mine) return null;
    if (w.kind === 'last') return { title: 'One card left!', body: 'Say it before the bar runs out, or someone can call you out.', choices: [{ html: 'LAST CARD!', act: { type: 'declare' }, cls: 'shout' }], timed: true };
    if (w.kind === 'react') {
      const a = w.attack, t = ATTACK[a.k], by = a.k === 'bomb' ? '' : a.from === v.me ? 'You did this.' : `From ${name(a.from)}${a.refl ? ', reflected back at you' : ''}.`;
      const loses = a.k === 'bomb' || a.k === 'dragon' ? ' and lose a random power-up' : '';
      const body = `${by} ${a.n ? `You draw ${a.n}${loses}${a.k === 'penalty' && !a.refl ? ' and lose this turn' : ''}.` : a.k === 'skip' && a.refl ? 'You will miss your next turn.' : t[1]}`;
      const say = { shield: 'Block it all', mirror: a.from === null ? 'Send it back' : `Send it to ${name(a.from)}`, bandage: `Draw ${Math.max(0, a.n - W.ITEM.bandage.n)} instead` };
      return {
        icon: W.ITEM[a.k] ? a.k : ATTACK_ICON[a.k], title: t[0] + (a.k === 'penalty' ? `: +${a.n}` : ''), body, timed: true,
        choices: [...w.options.filter(o => o.t === 'item').map(o => ({ html: A.item(o.id) + `<span>${W.ITEM[o.id].name}<small>${say[o.id]}</small></span>`, act: { type: 'react', choice: o.id } })),
          ...w.options.filter(o => o.t === 'stack').map(o => { const c = v.hand.find(h => h.id === o.card); return { html: A.card(c, x), cls: 'pick', label: `Stack ${W.cardName(c)}`, card: c, act: { type: 'react', choice: 'stack', card: c.id } }; }),
          { html: 'Take it', act: { type: 'react', choice: 'accept' } }],
      };
    }
    if (w.kind === 'victory') return { icon: 'resurrection', title: `${name(w.candidate)} is about to win!`, body: `Use Resurrection to make them draw ${W.ITEM.resurrection.n}?`, timed: true, choices: [{ html: 'Stop them', act: { type: 'resurrect' }, cls: 'primary' }, { html: 'Let them win', act: { type: 'accept' } }] };
    if (w.kind === 'mind') return { icon: 'mind', title: `Choose ${name(w.target)}’s card`, body: 'They have to play it.', timed: true, choices: w.cards.map(c => ({ html: A.card(c, x), cls: 'pick', label: W.cardName(c), card: c, act: { type: 'choose', card: c.id } })) };
    if (w.kind === 'clone') return { icon: 'clone', title: `Copy which power-up?`, body: `${name(w.target)} keeps theirs.`, timed: true, choices: w.items.map(i => ({ html: A.item(i) + W.ITEM[i].name, act: { type: 'clone', id: i } })) };
    if (w.kind === 'replace') {
      const d = W.ITEM[w.item.id];
      return { icon: d.id, title: `New: ${d.name}`, body: `${d.desc} Your slots are full.`, timed: true, choices: [...v.items.map(i => ({ html: A.item(i.id) + `Replace ${W.ITEM[i.id].name}`, act: { type: 'replace', uid: i.uid } })), { html: `Leave it`, act: { type: 'replace', uid: null } }] };
    }
    return null;
  };
})(globalThis);
