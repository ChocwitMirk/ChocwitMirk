/* What the Deck?! — bots. decide() sees only a player's view, so a bot can't use hidden information. */
(function (root) {
  'use strict';
  const W = root.WTD = root.WTD || {};
  const { CARDS, ITEM, COLOR_IDS } = W;

  W.BOTS = [
    { name: 'Grubb' }, { name: 'Mossy' }, { name: 'Pickle' }, { name: 'Baron Fizz' },
    { name: 'Tooth' }, { name: 'Wobbles' }, { name: 'Dot' },
  ];
  /* Reaction habits, all tunable. Delays in ms, chances 0–1. */
  W.BOT_TUNING = {
    turn: [900, 1900], react: [700, 1700], last: [500, 2200], choose: [700, 1500], callout: [1000, 2600],
    declareChance: 0.86, calloutChance: 0.5, powerChance: 0.6, smokeGuess: 0.02,
  };

  const maxBy = (a, f) => a.reduce((m, x) => (m === null || f(x) > f(m) ? x : m), null);
  const count = (hand, col) => hand.filter(c => c.color === col).length;
  const size = p => (p.count === null ? 4 : p.count);
  const bestColor = (hand, not) => maxBy(COLOR_IDS.filter(c => c !== not), c => count(hand, c));
  const nextOf = (v, k) => { const n = v.players.length; return (((v.me + v.dir * k) % n) + n) % n; };

  function score(v, c, rnd) {
    const next = v.players[nextOf(v, 1)], near = size(next) <= 2;
    let s = rnd() * 1.5 + count(v.hand, c.color) * 0.6;
    if (c.kind === 'number') s += 2 + (c.value || 0) * 0.05;
    if (c.kind === 'skip' || c.kind === 'draw2') s += near ? 6 : 1.5;
    if (c.kind === 'reverse') s += near ? 4 : 1;
    if (c.kind === 'double') s += v.hand.length > 1 && v.hand.some(x => x !== c && (x.color === c.color || CARDS[x.kind].wild)) ? 4 : 0;
    if (c.kind === 'wild') s -= v.hand.length > 2 ? 3 : 0;
    if (c.kind === 'wild4') s += near ? 7 : v.hand.length > 3 ? -2 : 2;
    if (v.passTo && v.passTo[c.kind] !== undefined && v.passTo[c.kind] !== v.me) s += 8;
    return s;
  }
  function playBest(v, cards, rnd) {
    const c = maxBy(cards.map(x => ({ x, s: score(v, x, rnd) })), o => o.s).x;
    return { type: 'play', card: c.id, color: CARDS[c.kind].wild ? bestColor(v.hand) : undefined };
  }
  /* How much the bot wants to use a stored item right now. 0 means keep it. */
  function wish(v, it) {
    const t = it.targets.map(i => v.players[i]), mine = v.hand.length;
    const lead = t.length ? t.reduce((m, p) => (size(p) < size(m) ? p : m)) : null;
    const low = Math.min(...v.players.filter(p => p.id !== v.me).map(size));
    const on = (p, w) => ({ w, a: { target: p.id } });
    switch (it.id) {
      case 'xray': return on(lead, 0.4);
      case 'paint': { const c = bestColor(v.hand, v.color); return !v.legal.length && count(v.hand, c) ? { w: 3, a: { color: c } } : null; }
      case 'trap': case 'freeze': case 'silence': case 'mind': return on(lead, size(lead) <= 3 ? 3 : 0.6);
      case 'timebomb': return on(lead, size(lead) <= 4 ? 3 : 1);
      case 'recharge': return { w: v.players[v.me].items < v.cfg.slots ? 1 : 0.7, a: {} };
      case 'magnet': return size(lead) > 1 && !v.legal.length ? on(lead, 0.5) : null;
      case 'smoke': return mine <= 2 ? { w: 2, a: {} } : null;
      case 'gamble': return mine >= 5 ? { w: 1, a: {} } : null;
      case 'sweep': { const c = bestColor(v.hand); return count(v.hand, c) >= 3 || count(v.hand, c) === mine ? { w: 4, a: { color: c } } : null; }
      case 'pickpocket': return on(maxBy(t, p => p.items), 1.5);
      case 'clone': return on(maxBy(t, p => p.items), 1.2);
      case 'blackhole': return mine > low + 4 ? { w: 4, a: {} } : null;
      case 'identity': return size(lead) + 2 < mine ? on(lead, 5) : null;
      case 'apocalypse': case 'dragon': return low <= 4 ? { w: 4, a: {} } : { w: 0.8, a: {} };
      case 'timemachine': return low <= 1 ? { w: 3, a: {} } : null;
    }
    return null;
  }

  W.bot = {
    decide(v, rnd) {
      const w = v.wait, T = W.BOT_TUNING;
      if (!w || !w.mine) return null;
      if (w.kind === 'turn') {
        if (v.canPass) return v.legal.length ? playBest(v, v.hand.filter(c => v.legal.includes(c.id)), rnd) : { type: 'pass' };
        const legal = v.hand.filter(c => v.legal.includes(c.id));
        if (!(legal.length && v.hand.length === 1) && rnd() < T.powerChance) {
          const best = maxBy(v.items.filter(i => !i.blocked).map(i => ({ i, d: wish(v, i) })).filter(o => o.d && o.d.w > rnd() * 1.6), o => o.d.w);
          if (best) return Object.assign({ type: 'power', uid: best.i.uid }, best.d.a);
        }
        return legal.length ? playBest(v, legal, rnd) : { type: 'draw' };
      }
      if (w.kind === 'react') {
        const a = w.attack, has = id => w.options.some(o => o.id === id), stack = w.options.filter(o => o.t === 'stack');
        if (stack.length) {
          const c = maxBy(stack.map(o => v.hand.find(x => x.id === o.card)), x => (x.kind === 'draw2' ? 1 : 0));
          return { type: 'react', choice: 'stack', card: c.id, color: CARDS[c.kind].wild ? bestColor(v.hand) : undefined };
        }
        if (has('bandage') && a.n <= 2 && a.k !== 'dragon') return { type: 'react', choice: 'bandage' };
        const minor = ['skip', 'silence', 'mind', 'freeze'].includes(a.k) && v.hand.length > 3;
        if (has('mirror') && !minor) return { type: 'react', choice: 'mirror' };
        if (has('shield') && !minor && !(a.k === 'identity' && a.from !== null && size(v.players[a.from]) < v.hand.length)) return { type: 'react', choice: 'shield' };
        if (has('bandage')) return { type: 'react', choice: 'bandage' };
        return { type: 'react', choice: 'accept' };
      }
      if (w.kind === 'last') return rnd() < T.declareChance ? { type: 'declare' } : null; // forgets
      if (w.kind === 'victory') return { type: 'resurrect' };
      if (w.kind === 'mind') { // hand them their least useful play
        const c = maxBy(w.cards, x => (x.kind === 'number' ? 1 : x.kind === 'wild' ? 3 : 0) + rnd());
        return { type: 'choose', card: c.id, color: CARDS[c.kind].wild ? bestColor(v.hand) : undefined };
      }
      const rank = id => W.RARITIES.indexOf(ITEM[id].rarity);
      if (w.kind === 'replace') {
        const worst = v.items.reduce((m, i) => (rank(i.id) < rank(m.id) ? i : m));
        return { type: 'replace', uid: rank(w.item.id) > rank(worst.id) ? worst.uid : null };
      }
      if (w.kind === 'clone') return { type: 'clone', id: maxBy(w.items, rank) };
      return null;
    },
    delay(kind, rnd) {
      const T = W.BOT_TUNING, d = T[kind] || (kind === 'victory' ? T.react : T.choose);
      return d[0] + rnd() * (d[1] - d[0]);
    },
    /* Which opponent, if any, this bot will try to call out. */
    callout(v, rnd) {
      const T = W.BOT_TUNING;
      const p = v.players.find(q => q.callable && rnd() < (q.count === null ? T.smokeGuess : T.calloutChance));
      return p ? p.id : null;
    },
  };
})(globalThis);
