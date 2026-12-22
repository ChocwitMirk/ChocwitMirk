/* What the Deck?! — rules engine. Pure, deterministic and free of timers, DOM and animation.
   State is plain JSON. Work waits on S.stack as serializable frames; run() resolves frames until
   the match needs a decision, which it leaves in S.wait. Commands: act(), expire(). See AGENTS.md. */
(function (root) {
  'use strict';
  const W = root.WTD = root.WTD || {};
  const E = W.engine = {};
  const { CARDS, ITEM, ITEMS, COLOR_IDS } = W;

  /* ---------- random ---------- */
  function rand(S) {
    S.rng = (S.rng + 0x6D2B79F5) | 0;
    let t = Math.imul(S.rng ^ (S.rng >>> 15), 1 | S.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const int = (S, n) => Math.floor(rand(S) * n);
  const pickOne = (S, a) => a[int(S, a.length)];
  function shuffle(S, a) {
    for (let i = a.length - 1; i > 0; i--) { const j = int(S, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* ---------- small helpers ---------- */
  const top = S => S.discard[S.discard.length - 1];
  const P = (S, p) => S.players[p];
  const others = (S, p) => { // opponents in turn order, starting after p
    const out = [], n = S.players.length;
    for (let i = 1; i < n; i++) out.push((((p + S.dir * i) % n) + n) % n);
    return out;
  };
  const seat = (S, p, k) => { const n = S.players.length; return (((p + S.dir * k) % n) + n) % n; };
  const frozen = (S, p) => !!P(S, p).status.freeze;
  const holds = (S, p, id) => P(S, p).items.find(i => i.id === id);
  const bombsOf = (S, p) => S.bombs.filter(b => b.p === p);
  const emit = (S, type, data) => { S.events.push(Object.assign({ seq: ++S.seq, type }, data)); };
  const log = (S, kind, text) => { S.log.push({ seq: ++S.seq, turn: S.turnNo, kind, text }); };
  /* First frame listed runs first. */
  const then = (S, ...frames) => { for (let i = frames.length - 1; i >= 0; i--) S.stack.push(frames[i]); };
  function ask(S, kind, players, ms, data) {
    S.wait = Object.assign({ id: ++S.seq, kind, players: players.slice(), ms }, data);
  }
  /* A declaration only stands while the hand stays at one card. */
  const touch = (S, p) => { if (P(S, p).hand.length !== 1) P(S, p).last = null; };

  function takeFromDeck(S) {
    if (!S.deck.length && S.discard.length > 1) {
      const t = S.discard.pop();
      S.deck = shuffle(S, S.discard);
      S.discard = [t];
      log(S, 'info', 'The discard pile is shuffled back into the deck.');
      emit(S, 'reshuffle', {});
    }
    return S.deck.pop() || null;
  }
  const drawable = S => S.deck.length + S.discard.length - 1;
  function draw(S, p, n, why) {
    const got = [];
    while (got.length < n) { const c = takeFromDeck(S); if (!c) break; got.push(c); }
    P(S, p).hand.push(...got);
    touch(S, p);
    emit(S, 'draw', { p, n: got.length, why });
    if (got.length < n) {
      S.shortfall += n - got.length;
      log(S, 'info', `The deck ran dry: {${p}} [draw|draws] ${got.length} of ${n}.`);
    }
    return got;
  }
  function removeCard(S, p, id) {
    const h = P(S, p).hand, i = h.findIndex(c => c.id === id);
    const c = h.splice(i, 1)[0];
    touch(S, p);
    return c;
  }
  /* Item discards slide under the top card, so they never change what must be matched. */
  function bury(S, p, cards) {
    for (const c of cards) S.discard.splice(S.discard.length - 1, 0, removeCard(S, p, c.id));
  }
  function removeItem(S, p, uid) {
    const a = P(S, p).items, i = a.findIndex(x => x.uid === uid);
    return i < 0 ? null : a.splice(i, 1)[0];
  }
  const newItem = (S, id) => ({ uid: ++S.uid, id });

  /* ---------- legality ---------- */
  function matches(S, c) {
    if (CARDS[c.kind].wild) return true;
    const t = top(S);
    if (c.color === S.color) return true;
    if (c.kind !== t.kind) return false;
    return c.kind !== 'number' || c.value === t.value;
  }
  function legalCards(S, p) {
    const t = S.turn;
    let a = P(S, p).hand.filter(c => matches(S, c));
    if (t && t.p === p) {
      if (t.silenced) a = a.filter(c => !CARDS[c.kind].action);
      if (t.drawn) a = a.filter(c => c.id === t.drawn);
    }
    return a;
  }
  /* Who receives p's bombs if p plays this card, or null when the card does not pass them. */
  function bombRecipient(S, p, kind) {
    if (kind === 'number') return seat(S, p, 1);
    if (kind === 'reverse') return seat(S, p, -1);
    if (kind === 'skip') return seat(S, p, 2);
    return null;
  }

  /* ---------- items ---------- */
  function targets(S, p, id) {
    return others(S, p).filter(o => {
      const q = P(S, o);
      switch (id) {
        case 'xray': case 'magnet': case 'identity': return q.hand.length > 0;
        case 'trap': return !q.status.trap;
        case 'freeze': return !q.status.freeze;
        case 'silence': return !q.status.silence;
        case 'mind': return !q.status.mind;
        case 'pickpocket': return q.items.length > 0;
        case 'clone': return q.items.some(i => !W.CLONE_BLOCKED.includes(i.id));
        default: return true;
      }
    });
  }
  /* null when the item can be used now, otherwise the reason it can't. */
  function blockedReason(S, p, item) {
    const d = ITEM[item.id], t = S.turn;
    if (d.type === 'reaction') return 'Offered when you’re attacked';
    if (d.type === 'victory') return 'Offered when an opponent is about to win';
    if (frozen(S, p)) return 'You’re frozen';
    if (!S.wait || S.wait.kind !== 'turn' || t.p !== p) return 'Use it on your turn';
    if (t.power) return 'One power-up per turn';
    if (t.cards || t.drawn) return 'Use it before you play or draw';
    if (d.target === 'one' && !targets(S, p, d.id).length) return 'No one to use it on';
    if (d.id === 'sweep' && !P(S, p).hand.some(c => c.color)) return 'No colored cards to sweep';
    if (d.id === 'gamble' && !P(S, p).hand.length) return 'You have no cards';
    if (d.id === 'timemachine') {
      if (S.snaps.length < 2) return 'No finished turn to undo';
      if (S.rewound.includes(S.snaps[0].n)) return 'That turn was already undone once';
    }
    return null;
  }
  function position(S, p) {
    if (!S.cfg.comeback) return 'middle';
    const n = S.players.map(q => q.hand.length), lo = Math.min(...n), hi = Math.max(...n);
    if (lo === hi) return 'middle';
    return n[p] === lo ? 'leading' : n[p] === hi ? 'trailing' : 'middle';
  }
  function odds(cfg, pos, starting) {
    const o = Object.assign({}, W.ODDS[pos]);
    const b = Math.min(cfg.legendaryBonus, o.common);
    o.common -= b; o.legendary += b;
    if (starting) o.legendary = 0;
    let sum = 0;
    for (const r of W.RARITIES) {
      if (!ITEMS.some(i => i.rarity === r && W.itemEnabled(cfg, i.id))) o[r] = 0;
      sum += o[r];
    }
    if (sum) for (const r of W.RARITIES) o[r] = o[r] * 100 / sum;
    return sum ? o : null;
  }
  function rollItem(S, pos, starting) {
    const o = odds(S.cfg, pos, starting);
    if (!o) return null;
    let x = rand(S) * 100, r = W.RARITIES.filter(k => o[k]).pop();
    for (const k of W.RARITIES) { if (o[k] && x < o[k]) { r = k; break; } x -= o[k]; }
    return newItem(S, pickOne(S, ITEMS.filter(i => i.rarity === r && W.itemEnabled(S.cfg, i.id))).id);
  }
  function addBomb(S, p, from) {
    const d = ITEM.timebomb, b = { id: ++S.uid, p, from, count: d.min + int(S, d.max - d.min + 1), born: S.turnNo };
    S.bombs.push(b);
    emit(S, 'bomb', { p, from, id: b.id, count: b.count });
    return b;
  }

  /* ---------- playing a card ---------- */
  function playCard(S, p, id, color) {
    const c = removeCard(S, p, id), t = S.turn, d = CARDS[c.kind];
    S.discard.push(c);
    S.color = d.wild ? color : c.color;
    t.cards++;
    emit(S, 'play', { p, card: c, color: S.color });
    log(S, 'play', `{${p}} [play|plays] ${W.cardName(c)}` + (d.wild ? ` and [choose|chooses] ${color}.` : '.'));
    if (!t.passed) {
      const mine = bombsOf(S, p), to = bombRecipient(S, p, c.kind);
      if (mine.length && to !== null) {
        t.passed = true;
        if (to !== p) {
          for (const b of mine) b.p = to;
          emit(S, 'bombpass', { p, to, n: mine.length });
          log(S, 'bomb', `{${p}} [pass|passes] the bomb to {${to}}!`);
        }
      }
    }
    if (c.kind === 'reverse') S.dir = -S.dir;
    if (c.kind === 'skip') S.skipBy = p;
    if (d.draw) S.penalty = { n: (S.penalty ? S.penalty.n : 0) + d.draw * S.cfg.penaltyX, from: p };
    return c;
  }
  function afterPlay(S, p, c) {
    const t = S.turn;
    t.drawn = null;
    if (c.kind === 'double' && !t.doubled) {
      t.doubled = true;
      if (legalCards(S, p).length) { t.extra = true; then(S, ['main']); return; }
    }
    then(S, ['end']);
  }

  /* ---------- attacks and defenses ---------- */
  const DRAWS = { penalty: 1, bomb: 1, draw: 1, dragon: 1 };
  function defenses(S, a) {
    const p = a.to, out = [];
    if (!frozen(S, p)) for (const it of P(S, p).items) {
      if (out.some(o => o.id === it.id)) continue;
      if (it.id === 'shield') out.push({ t: 'item', id: 'shield', uid: it.uid });
      if (it.id === 'mirror' && !a.area && !a.refl && a.k !== 'bomb') out.push({ t: 'item', id: 'mirror', uid: it.uid });
      if (it.id === 'bandage' && DRAWS[a.k] && a.n > 0) out.push({ t: 'item', id: 'bandage', uid: it.uid });
    }
    if (a.k === 'penalty' && !a.refl && S.cfg.stacking && !S.turn.silenced)
      for (const c of P(S, p).hand) if (CARDS[c.kind].draw) out.push({ t: 'stack', card: c.id });
    return out;
  }
  function applyAttack(S, a) {
    const { k, from, to } = a, q = P(S, to);
    emit(S, 'hit', { k, from, to, n: a.n });
    const lose = () => {
      if (!q.items.length) return;
      const it = removeItem(S, to, pickOne(S, q.items).uid);
      emit(S, 'loseitem', { p: to, id: it.id });
      log(S, 'power', `{${to}} [lose|loses] a ${ITEM[it.id].name}.`);
    };
    switch (k) {
      case 'skip':
        if (a.refl) q.status.trap = { from };
        else S.turn.skipped = true;
        log(S, 'attack', a.refl ? `{${to}} will miss a turn instead.` : `{${to}} [are|is] skipped.`);
        break;
      case 'penalty':
        S.penalty = null;
        if (a.n > 0) {
          log(S, 'attack', `{${to}} [draw|draws] ${a.n}.`);
          draw(S, to, a.n, 'penalty');
          if (!a.refl) S.turn.over = true;
        }
        break;
      case 'bomb':
        log(S, 'bomb', `BOOM! {${to}} [draw|draws] ${a.n}.`);
        emit(S, 'boom', { p: to });
        if (a.n > 0) draw(S, to, a.n, 'bomb');
        lose();
        break;
      case 'draw':
      case 'dragon':
        if (a.n > 0) { log(S, 'attack', `{${to}} [draw|draws] ${a.n}.`); draw(S, to, a.n, k); }
        if (k === 'dragon') lose();
        break;
      case 'trap': q.status.trap = { from }; log(S, 'attack', `{${to}} will miss a turn.`); break;
      case 'freeze': q.status.freeze = { from, n: ITEM.freeze.n, born: S.turnNo }; log(S, 'attack', `{${to}} [are|is] frozen for ${ITEM.freeze.n} turns.`); break;
      case 'silence': q.status.silence = { from }; log(S, 'attack', `{${to}} can’t play action cards next turn.`); break;
      case 'mind': q.status.mind = { from }; log(S, 'attack', `{${from}} will choose {${to}'s} next card.`); break;
      case 'timebomb': { const b = addBomb(S, to, from); log(S, 'bomb', `A bomb lands on {${to}}. ${b.count} turns to go.`); break; }
      case 'pickpocket':
        if (q.items.length) {
          const it = removeItem(S, to, pickOne(S, q.items).uid);
          emit(S, 'steal', { from: to, to: from });
          log(S, 'attack', `{${from}} [steal|steals] a power-up from {${to}}.`);
          then(S, ['give', from, it]);
        } else log(S, 'info', `There is nothing to steal.`);
        break;
      case 'identity': {
        const h = q.hand; q.hand = P(S, from).hand; P(S, from).hand = h;
        touch(S, to); touch(S, from);
        emit(S, 'swap', { a: from, b: to });
        log(S, 'attack', `{${from}} and {${to}} swap hands.`);
        break;
      }
    }
  }

  /* ---------- resolution frames ---------- */
  const F = {
    /* A seat comes up. The snapshot is the boundary Time Machine returns to. */
    begin(S, p) {
      S.turnNo++;
      S.turn = {
        n: S.turnNo, p, power: false, cards: 0, drawn: null, doubled: false, extra: false,
        passed: false, over: false, skipped: false, silenced: !!P(S, p).status.silence,
      };
      then(S, ['pending'], ['gate']);
      S.snaps.push({ n: S.turnNo, s: snapshot(S) });
      if (S.snaps.length > 2) S.snaps.shift();
      emit(S, 'turn', { p, n: S.turnNo });
    },
    pending(S) {
      const p = S.turn.p;
      if (S.skipBy !== null) { const from = S.skipBy; S.skipBy = null; then(S, ['attack', { k: 'skip', from, to: p }]); }
      else if (S.penalty) then(S, ['attack', { k: 'penalty', from: S.penalty.from, to: p, n: S.penalty.n }]);
    },
    gate(S) {
      if (S.turn.skipped) then(S, ['skipped']);
      else if (S.turn.over) then(S, ['end']);
      else then(S, ['last'], ['victory'], ['open']);
    },
    skipped(S) {
      S.snaps.pop();
      emit(S, 'skipped', { p: S.turn.p });
      then(S, ['victory'], ['advance']);
    },
    /* Normal play starts: trap, then Mind Control, then the player's own choice. */
    open(S) {
      const p = S.turn.p, q = P(S, p);
      if (q.status.trap) {
        delete q.status.trap;
        S.turn.skipped = true;
        log(S, 'attack', `{${p}} [are|is] stuck in a bear trap and [miss|misses] a turn.`);
        then(S, ['skipped']);
        return;
      }
      if (q.last === 'missed') q.last = 'safe';
      if (q.status.mind) {
        const from = q.status.mind.from, legal = legalCards(S, p);
        delete q.status.mind;
        if (legal.length) { ask(S, 'mind', [from], S.cfg.chooseMs, { target: p, cards: legal.map(c => Object.assign({}, c)) }); return; }
        log(S, 'info', `{${p}} [have|has] nothing legal to be mind-controlled into.`);
      }
      then(S, ['main']);
    },
    main(S) { ask(S, 'turn', [S.turn.p], S.cfg.turnMs, {}); },
    end(S) { then(S, ['last'], ['tick'], ['box'], ['last'], ['victory'], ['advance']); },
    advance(S) {
      for (const q of S.players) if (q.status.smoke && --q.status.smoke.n <= 0) delete q.status.smoke;
      then(S, ['begin', seat(S, S.turn.p, 1)]);
    },
    /* LAST CARD window for everyone who has just reached one card. */
    last(S) {
      if (!S.cfg.lastCard) return;
      const who = S.players.filter(q => q.hand.length === 1 && q.last === null).map(q => q.id);
      if (!who.length) return;
      for (const p of who) P(S, p).last = 'pending';
      ask(S, 'last', who, S.cfg.lastMs, {});
    },
    tick(S) {
      const t = S.turn, st = P(S, t.p).status;
      if (t.silenced) delete st.silence;
      if (st.freeze && st.freeze.born !== t.n && --st.freeze.n <= 0) { delete st.freeze; log(S, 'info', `{${t.p}} [thaw|thaws] out.`); }
      const due = [];
      for (const b of S.bombs) if (b.born !== t.n && --b.count <= 0) due.push(b);
      S.bombs = S.bombs.filter(b => !due.includes(b));
      then(S, ...due.map(b => ['attack', { k: 'bomb', from: b.from, to: b.p, n: S.cfg.hotPotato ? W.BOMB.potatoDraw : W.BOMB.draw }]), ['potato']);
    },
    potato(S) {
      if (S.cfg.hotPotato && !S.bombs.length) {
        const p = int(S, S.players.length), b = addBomb(S, p, null);
        log(S, 'bomb', `A fresh bomb lands on {${p}}. ${b.count} turns to go.`);
      }
    },
    box(S) { gainProgress(S, S.turn.p, 1); },
    award(S, p) {
      const it = rollItem(S, position(S, p), false);
      if (!it) return;
      emit(S, 'box', { p });
      log(S, 'power', `{${p}} [open|opens] a mystery box.`);
      then(S, ['give', p, it]);
    },
    give(S, p, it) {
      if (P(S, p).items.length < S.cfg.slots) {
        P(S, p).items.push(it);
        emit(S, 'item', { p, id: it.id, to: p });
      } else ask(S, 'replace', [p], S.cfg.chooseMs, { item: it });
    },
    attack(S, a) {
      const opts = defenses(S, a);
      if (!opts.length) applyAttack(S, a);
      else ask(S, 'react', [a.to], S.cfg.reactMs, { attack: a, options: opts });
    },
    /* Finalize or contest a win. Skipped while a draw penalty is still travelling. */
    victory(S) {
      if (S.penalty) return;
      const p = [S.turn.p, ...others(S, S.turn.p)].find(x => !P(S, x).hand.length && !bombsOf(S, x).length);
      if (p === undefined) return;
      const who = drawable(S) > 0 ? others(S, p).filter(o => holds(S, o, 'resurrection') && !frozen(S, o)) : [];
      if (who.length) ask(S, 'victory', who, S.cfg.reactMs, { candidate: p });
      else win(S, p);
    },
  };
  function gainProgress(S, p, n) {
    if (!S.cfg.powerups) return;
    const q = P(S, p);
    q.progress += n;
    const f = [];
    while (q.progress >= S.cfg.boxEvery) { q.progress -= S.cfg.boxEvery; f.push(['award', p]); }
    then(S, ...f);
  }
  function win(S, p) {
    S.winner = p;
    S.stack = [];
    S.wait = null;
    if (S.bombs.length) { S.bombs = []; log(S, 'info', 'The remaining bombs fizzle out.'); }
    log(S, 'win', `{${p}} [win|wins] the match!`);
    emit(S, 'win', { p });
  }
  function run(S) {
    let guard = 0;
    while (!S.wait && S.stack.length && S.winner === null) {
      if (++guard > 5000) throw new Error('Resolution did not settle');
      const [name, ...args] = S.stack.pop();
      F[name](S, ...args);
    }
  }

  /* ---------- Time Machine ---------- */
  function snapshot(S) {
    return JSON.stringify(Object.assign({}, S, { snaps: undefined, log: undefined, events: undefined }));
  }
  function rewind(S, p, uid) {
    const snap = S.snaps[0], keep = { log: S.log, events: S.events, seq: S.seq, rewound: S.rewound.concat(snap.n) };
    for (const k of Object.keys(S)) delete S[k];
    Object.assign(S, JSON.parse(snap.s), keep);
    for (const q of S.players) removeItem(S, q.id, uid); // it stays spent, whoever held it back then
    S.snaps = [{ n: snap.n, s: snapshot(S) }];
    log(S, 'power', `{${p}} [rewind|rewinds] time! {${S.turn.p}} [take|takes] the turn again.`);
    emit(S, 'rewind', { p, to2: S.turn.p });
  }

  /* ---------- using a power-up ---------- */
  function usePower(S, p, a) {
    const item = P(S, p).items.find(i => i.uid === a.uid);
    if (!item) return 'You don’t have that power-up';
    const d = ITEM[item.id], why = blockedReason(S, p, item);
    if (why) return why;
    if (d.target === 'one' && !targets(S, p, d.id).includes(a.target)) return 'Choose a valid target';
    if (d.pick === 'color') {
      if (!COLOR_IDS.includes(a.color)) return 'Choose a color';
      if (d.id === 'paint' && a.color === S.color) return 'That’s already the active color';
      if (d.id === 'sweep' && !P(S, p).hand.some(c => c.color === a.color)) return 'You have none of that color';
    }
    const to = a.target, q = P(S, p);
    S.wait = null;
    if (d.id === 'timemachine') {
      emit(S, 'power', { p, id: d.id });
      rewind(S, p, item.uid);
      return null;
    }
    removeItem(S, p, item.uid);
    S.turn.power = true;
    emit(S, 'power', { p, id: d.id, target: d.target === 'one' ? to : null });
    log(S, 'power', `{${p}} [use|uses] ${d.name}` + (d.target === 'one' ? ` on {${to}}.` : '.'));
    then(S, ['last'], ['victory'], ['main']);
    if (d.type === 'attack') {
      if (d.target === 'all')
        then(S, ...others(S, p).map(o => ['attack', { k: d.id === 'dragon' ? 'dragon' : 'draw', from: p, to: o, n: d.n, area: true }]));
      else then(S, ['attack', { k: d.id, from: p, to }]);
      return null;
    }
    switch (d.id) {
      case 'xray':
        q.intel = { target: to, turn: S.turnNo, cards: P(S, to).hand.map(c => Object.assign({}, c)) };
        emit(S, 'xray', { to: p, target: to, cards: q.intel.cards });
        break;
      case 'paint': S.color = a.color; log(S, 'info', `The active color is now ${a.color}.`); emit(S, 'color', { color: a.color }); break;
      case 'recharge': gainProgress(S, p, d.n); break;
      case 'magnet': {
        const c = removeCard(S, to, pickOne(S, P(S, to).hand).id);
        q.hand.push(c); touch(S, p);
        emit(S, 'magnet', { p, from2: to });
        break;
      }
      case 'smoke': q.status.smoke = { n: S.players.length }; break;
      case 'gamble':
        if (rand(S) < d.chance) {
          const c = shuffle(S, q.hand.slice()).slice(0, d.n);
          bury(S, p, c);
          log(S, 'info', `It pays off: {${p}} [discard|discards] ${c.length}.`);
          emit(S, 'discard', { p, n: c.length });
        } else { log(S, 'info', `It backfires: {${p}} [draw|draws] ${d.n}.`); draw(S, p, d.n, 'gamble'); }
        break;
      case 'sweep': {
        const c = q.hand.filter(x => x.color === a.color);
        bury(S, p, c);
        log(S, 'info', `{${p}} [discard|discards] ${c.length} ${a.color}.`);
        emit(S, 'discard', { p, n: c.length });
        break;
      }
      case 'blackhole': {
        const all = shuffle(S, S.players.flatMap(x => x.hand)), n = S.players.length;
        const each = Math.floor(all.length / n), extra = shuffle(S, S.players.map(x => x.id)).slice(0, all.length % n);
        for (const x of S.players) { x.hand = all.splice(0, each + (extra.includes(x.id) ? 1 : 0)); touch(S, x.id); }
        emit(S, 'blackhole', { p });
        log(S, 'info', 'Every hand is shuffled and dealt back out.');
        break;
      }
      case 'clone':
        ask(S, 'clone', [p], S.cfg.chooseMs, { target: to, items: P(S, to).items.filter(i => !W.CLONE_BLOCKED.includes(i.id)).map(i => i.id) });
        break;
    }
    return null;
  }

  /* ---------- commands ---------- */
  const H = {
    turn(S, p, a) {
      const t = S.turn;
      if (a.type === 'play') {
        if (!P(S, p).hand.some(c => c.id === a.card)) return 'You don’t have that card';
        const c = legalCards(S, p).find(x => x.id === a.card);
        if (!c) return t.drawn ? 'You can only play the card you drew' : 'That card doesn’t match';
        if (CARDS[c.kind].wild && !COLOR_IDS.includes(a.color)) return 'Choose a color';
        S.wait = null;
        playCard(S, p, c.id, a.color);
        afterPlay(S, p, c);
        return null;
      }
      if (a.type === 'draw') {
        if (t.drawn || t.extra) return 'You can’t draw now';
        if (legalCards(S, p).length) return 'You have a card you can play';
        S.wait = null;
        log(S, 'draw', `{${p}} [draw|draws] a card.`);
        const c = draw(S, p, 1, 'turn')[0];
        if (c) { t.drawn = c.id; if (legalCards(S, p).length) { then(S, ['main']); return null; } }
        then(S, ['end']);
        return null;
      }
      if (a.type === 'pass') {
        if (!t.drawn && !t.extra) return 'Play a card or draw first';
        S.wait = null;
        then(S, ['end']);
        return null;
      }
      if (a.type === 'power') return usePower(S, p, a);
      return 'That isn’t possible now';
    },
    react(S, p, a) {
      if (a.type !== 'react') return 'Respond to the attack first';
      const at = S.wait.attack, c = a.choice;
      if (c === 'accept') { S.wait = null; applyAttack(S, at); return null; }
      if (c === 'stack') {
        const o = S.wait.options.find(x => x.t === 'stack' && x.card === a.card);
        if (!o) return 'You can’t stack that';
        const card = P(S, p).hand.find(x => x.id === a.card);
        if (CARDS[card.kind].wild && !COLOR_IDS.includes(a.color)) return 'Choose a color';
        S.wait = null;
        playCard(S, p, a.card, a.color);
        log(S, 'attack', `The penalty is now ${S.penalty.n}.`);
        S.turn.over = true;
        return null;
      }
      const o = S.wait.options.find(x => x.t === 'item' && x.id === c);
      if (!o) return 'You can’t use that here';
      S.wait = null;
      removeItem(S, p, o.uid);
      emit(S, 'defend', { p, id: c, from: at.from, k: at.k });
      if (at.k === 'penalty') S.penalty = null;
      if (c === 'shield') log(S, 'defend', `{${p}} [block|blocks] it with a Shield.`);
      if (c === 'mirror') {
        log(S, 'defend', `{${p}} [reflect|reflects] it back at {${at.from}}!`);
        then(S, ['attack', Object.assign({}, at, { from: p, to: at.from, refl: true })]);
      }
      if (c === 'bandage') {
        const n = Math.max(0, at.n - ITEM.bandage.n);
        log(S, 'defend', `{${p}} [use|uses] a Bandage: ${at.n} becomes ${n}.`);
        applyAttack(S, Object.assign({}, at, { n }));
      }
      return null;
    },
    last(S, p, a) {
      if (a.type !== 'declare') return 'Waiting for a LAST CARD call';
      P(S, p).last = 'declared';
      S.wait.players = S.wait.players.filter(x => x !== p);
      emit(S, 'declare', { p });
      log(S, 'last', `{${p}} [call|calls] LAST CARD!`);
      if (!S.wait.players.length) S.wait = null;
      return null;
    },
    victory(S, p, a) {
      const cand = S.wait.candidate;
      if (a.type === 'accept') {
        S.wait.players = S.wait.players.filter(x => x !== p);
        if (!S.wait.players.length) win(S, cand);
        return null;
      }
      if (a.type !== 'resurrect') return 'Counter the win or let it happen';
      if (!(drawable(S) > 0)) return 'There are no cards left to give';
      S.wait = null;
      removeItem(S, p, holds(S, p, 'resurrection').uid);
      emit(S, 'resurrect', { p, target: cand });
      log(S, 'defend', `{${p}} [use|uses] Resurrection! {${cand}} [draw|draws] ${ITEM.resurrection.n} and the match goes on.`);
      draw(S, cand, ITEM.resurrection.n, 'resurrection');
      then(S, ['last'], ['victory']);
      return null;
    },
    mind(S, p, a) {
      if (a.type !== 'choose') return 'Choose a card for them first';
      const c = S.wait.cards.find(x => x.id === a.card), t = S.wait.target;
      if (!c) return 'They can’t play that';
      if (CARDS[c.kind].wild && !COLOR_IDS.includes(a.color)) return 'Choose a color';
      S.wait = null;
      log(S, 'attack', `{${p}} [control|controls] {${t}}.`);
      playCard(S, t, c.id, a.color);
      afterPlay(S, t, c);
      return null;
    },
    replace(S, p, a) {
      if (a.type !== 'replace') return 'Choose what to do with the new power-up';
      const it = S.wait.item;
      if (a.uid !== null && !P(S, p).items.some(i => i.uid === a.uid)) return 'Choose a slot';
      S.wait = null;
      if (a.uid === null) { log(S, 'power', `{${p}} [leave|leaves] the new power-up behind.`); return null; }
      const items = P(S, p).items;
      items[items.findIndex(i => i.uid === a.uid)] = it;
      emit(S, 'item', { p, id: it.id, to: p });
      return null;
    },
    clone(S, p, a) {
      if (a.type !== 'clone' || !S.wait.items.includes(a.id)) return 'Choose a power-up to copy';
      S.wait = null;
      then(S, ['give', p, newItem(S, a.id)]);
      return null;
    },
  };
  function callout(S, p, target) {
    const q = P(S, target);
    if (!S.cfg.lastCard) return 'Call-outs are off';
    if (!S.wait || S.wait.kind !== 'turn') return 'Wait a moment';
    if (!q || target === p || !(q.hand.length === 1 || q.status.smoke)) return 'They aren’t on their last card';
    const right = q.last === 'missed', who = right ? target : p, n = right ? W.CALLOUT.correct : W.CALLOUT.wrong;
    emit(S, 'callout', { p, target, right });
    log(S, 'last', right ? `{${p}} [call|calls] out {${target}}! {${target}} [draw|draws] ${n}.` : `{${p}} [call|calls] out {${target}} by mistake and [draw|draws] ${n}.`);
    if (right) q.last = null;
    draw(S, who, n, 'callout');
    return null;
  }

  function commit(S, fn) {
    S.events = [];
    const error = S.winner !== null ? 'The match is over' : fn();
    if (error) return { ok: false, error, events: [] };
    run(S);
    const events = S.events;
    S.events = [];
    return { ok: true, error: null, events };
  }
  /* A player's command. waitId, when given, rejects answers to a decision that has already passed. */
  E.act = function (S, p, a) {
    return commit(S, () => {
      if (a.waitId !== undefined && (!S.wait || S.wait.id !== a.waitId)) return 'Too late';
      if (a.type === 'callout') return callout(S, p, a.target);
      if (!S.wait || !S.wait.players.includes(p)) return 'It isn’t your turn';
      return H[S.wait.kind](S, p, a);
    });
  };
  /* The current decision ran out of time. Each kind has one fixed default. */
  E.expire = function (S, waitId) {
    return commit(S, () => {
      const w = S.wait;
      if (!w || (waitId !== undefined && w.id !== waitId)) return 'Too late';
      const p = w.players[0];
      switch (w.kind) {
        case 'turn': {
          const t = S.turn;
          S.wait = null;
          if (!t.drawn && !t.extra) { log(S, 'draw', `{${p}} [run|runs] out of time and [draw|draws] a card.`); draw(S, p, 1, 'timeout'); }
          then(S, ['end']);
          return null;
        }
        case 'react': return H.react(S, p, { type: 'react', choice: 'accept' });
        case 'last':
          for (const x of w.players) P(S, x).last = 'missed';
          S.wait = null;
          return null;
        case 'victory': win(S, w.candidate); return null;
        case 'mind': return H.mind(S, p, { type: 'choose', card: pickOne(S, w.cards).id, color: pickOne(S, COLOR_IDS) });
        case 'replace': return H.replace(S, p, { type: 'replace', uid: null });
        case 'clone': return H.clone(S, p, { type: 'clone', id: pickOne(S, w.items) });
      }
    });
  };

  E.create = function (cfg, names, seed) {
    const bad = W.configProblem(cfg);
    if (bad) throw new Error(bad);
    const S = {
      v: W.VERSION, id: 'm' + seed, seed, rng: seed | 0, cfg, seq: 0, uid: 0, turnNo: 0, dir: 1, color: null,
      deck: [], discard: [], bombs: [], penalty: null, skipBy: null, shortfall: 0, turn: null, winner: null,
      wait: null, stack: [], snaps: [], rewound: [], log: [], events: [],
      players: names.slice(0, cfg.players).map((name, id) => ({ id, name, hand: [], items: [], progress: 0, status: {}, last: null, intel: null })),
    };
    S.deck = shuffle(S, W.makeDeck(cfg));
    for (let i = 0; i < cfg.startCards; i++) for (const q of S.players) q.hand.push(S.deck.pop());
    let i = S.deck.length - 1;
    while (S.deck[i].kind !== 'number') i--;
    S.discard = S.deck.splice(i, 1);
    S.color = S.discard[0].color;
    for (const q of S.players) for (let k = 0; k < Math.min(cfg.startItems, cfg.slots); k++) q.items.push(rollItem(S, 'middle', true));
    log(S, 'info', `The first card is ${W.cardName(S.discard[0])}.`);
    if (cfg.hotPotato) F.potato(S);
    then(S, ['begin', int(S, S.players.length)]);
    run(S);
    S.events = [];
    return S;
  };

  /* What one player is allowed to know. Bots and the interface see only this, never the state. */
  E.view = function (S, me) {
    const w = S.wait, mine = w && w.players.includes(me), t = S.turn, my = P(S, me);
    let wait = null;
    if (w) {
      wait = { id: w.id, kind: w.kind, ms: w.ms, mine, players: w.players.filter(p => p === me || w.kind !== 'last' || !P(S, p).status.smoke) };
      if (w.kind === 'react') { wait.attack = Object.assign({}, w.attack); if (mine) wait.options = w.options; }
      if (w.kind === 'victory') { wait.candidate = w.candidate; if (!mine) wait.players = []; }
      if (w.kind === 'mind') { wait.target = w.target; if (mine) wait.cards = w.cards; }
      if (w.kind === 'clone') { wait.target = w.target; if (mine) wait.items = w.items; }
      if (w.kind === 'replace' && mine) wait.item = w.item;
    }
    const myTurn = mine && w.kind === 'turn';
    return {
      me, cfg: S.cfg, turnNo: S.turnNo, dir: S.dir, color: S.color, top: top(S), deck: S.deck.length, discards: S.discard.length,
      penalty: S.penalty, bombs: S.bombs.map(b => Object.assign({}, b)), winner: S.winner, wait,
      turn: t && { n: t.n, p: t.p, power: t.power, drawn: t.p === me ? t.drawn : null, extra: t.extra, silenced: t.silenced },
      hand: my.hand.slice(), intel: my.intel, progress: my.progress,
      legal: myTurn ? legalCards(S, me).map(c => c.id) : [],
      canDraw: !!(myTurn && !t.drawn && !t.extra && !legalCards(S, me).length),
      canPass: !!(myTurn && (t.drawn || t.extra)),
      items: my.items.map(i => ({ uid: i.uid, id: i.id, blocked: blockedReason(S, me, i), targets: ITEM[i.id].target === 'one' ? targets(S, me, i.id) : [] })),
      passTo: bombsOf(S, me).length ? { number: bombRecipient(S, me, 'number'), skip: bombRecipient(S, me, 'skip'), reverse: bombRecipient(S, me, 'reverse') } : null,
      odds: S.cfg.powerups ? { pos: position(S, me) } : null,
      players: S.players.map(q => {
        const smoked = q.id !== me && !!q.status.smoke && S.winner === null;
        return {
          id: q.id, name: q.name, count: smoked ? null : q.hand.length, items: q.items.length,
          status: Object.assign({}, q.status), last: q.last === 'missed' || q.last === 'safe' ? null : q.last,
          callable: !!(S.cfg.lastCard && q.id !== me && w && w.kind === 'turn' && (q.status.smoke || (q.hand.length === 1 && q.last !== 'declared' && q.last !== 'safe'))),
        };
      }),
    };
  };

  /* Events one player may see. X-Ray results and new item names are private. */
  const PRIVATE = { xray: 1, item: 1 };
  E.eventsFor = (events, me) => events.filter(e => !PRIVATE[e.type] || e.to === me);

  /* Card accounting: every card exists exactly once. Returns a problem or null. */
  E.audit = function (S) {
    const all = [...S.deck, ...S.discard, ...S.players.flatMap(q => q.hand)].map(c => c.id);
    const want = W.makeDeck(S.cfg).length;
    if (all.length !== want) return `${all.length} cards, expected ${want}`;
    if (new Set(all).size !== want) return 'duplicate card';
    if (S.players.some(q => q.items.length > S.cfg.slots)) return 'too many items';
    return null;
  };
  Object.assign(E, { rand, matches, legalCards, position, odds, seat, run, bombRecipient, targets, blockedReason });
})(globalThis);
