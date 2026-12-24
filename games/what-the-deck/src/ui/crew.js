/* What the Deck?! — the crew: every character by id, and the screen where you pick who you are and who you play against.
   Ids: 'b0' to 'b6' are the bots, 'j1' to 'j7' the jesters, 'j0' your own jester with your face and hat.
   The choice is kept in the menu's setup: you (an id) and foes (all the others, in the order they take a seat). */
(function (root) {
  'use strict';
  const W = root.WTD, A = W.art, B = W.booth, D = W.dialogs, { $, esc, plural } = W.table;
  const C = W.crew = {}, num = id => +id.slice(1);
  C.ALL = [...W.BOTS.map((_, i) => 'b' + i), ...W.JESTERS.slice(1).map((_, i) => 'j' + (i + 1))];
  C.valid = id => id === 'j0' || C.ALL.includes(id);
  C.bot = id => (id[0] === 'b' ? num(id) : undefined); // which bot model this is, or undefined for a jester
  C.name = id => (id === 'j0' ? 'My jester' : id[0] === 'b' ? W.BOTS[num(id)].name : B.who[num(id)].name);
  C.pic = (id, mood) => (id[0] === 'b' ? A.bot(num(id), mood) : B.pic(num(id), mood));
  /* What the 3D table needs to know to build someone. */
  C.look = id => (id[0] === 'b' ? { id, bot: num(id) } : Object.assign({ id }, B.who[num(id)]));
  /* Repairs a stored choice, and carries over the old bots-or-jesters switch. */
  C.fix = s => {
    if (!C.valid(s.you)) s.you = 'j0';
    const kept = Array.isArray(s.foes) ? s.foes.filter((id, i, a) => C.ALL.includes(id) && a.indexOf(id) === i) : s.cast === 'jesters' ? C.ALL.filter(id => id[0] === 'j') : [];
    s.foes = [...kept, ...C.ALL.filter(id => !kept.includes(id))]; delete s.cast;
  };
  /* Who takes the next seats, in order. Nobody sits down twice. */
  C.next = (s, n, taken) => s.foes.filter(id => id !== s.you && !(taken || []).includes(id)).slice(0, n);

  /* o: { setup, table, change(), done() }. table is left out for a guest, who can't pick opponents. Otherwise it has
     count(), set(n), min(), max() for the seats without a person, and taken() for characters friends play as. */
  let o = null, note = '';
  const seated = () => C.next(o.setup, o.table.count(), o.table.taken());
  const token = (id, kind, on, lit, off) => `<button type="button" class="token${lit ? ' lit' : ''}" data-crew="${kind}" data-id="${id}" aria-pressed="${on}"${off ? ' disabled' : ''}>${C.pic(id, on ? 'happy' : 'idle')}<span>${esc(C.name(id))}</span></button>`;
  function draw() {
    const s = o.setup, t = o.table, at = t ? seated() : [], taken = t ? t.taken() : [];
    D.open(`<h2>Choose characters</h2>
      <h3>You play as</h3><div class="tokens" role="group" aria-label="You play as">${['j0', ...C.ALL].map(id => token(id, 'you', id === s.you, true)).join('')}</div>
      ${t ? `<h3>You play against</h3><p role="status" id="crewNote">${note || `${plural(at.length, 'bot')} at the table. Tap to seat someone or send them off.`}</p>
      <div class="tokens" role="group" aria-label="You play against">${C.ALL.filter(id => id !== s.you && !taken.includes(id)).map(id => token(id, 'foe', at.includes(id), at.includes(id))).join('')}</div>
      <div class="row"><button type="button" data-crew="b">Bots first</button><button type="button" data-crew="j">Jesters first</button><button type="button" data-crew="mix">Surprise me</button></div>` : ''}
      <div class="row stay"><button class="primary big" data-dlg="close">Done</button></div>`, 'crewbox');
    note = '';
  }
  C.open = opts => { o = opts; note = ''; draw(); };
  const box = $('dlg');
  box.addEventListener('close', () => { if (!o) return; const done = o.done; o = null; done(); });
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-crew]'); if (!b || !o) return;
    const s = o.setup, t = o.table, a = b.dataset.crew, id = b.dataset.id, y = box.scrollTop;
    if (a === 'you') s.you = id;
    else if (a === 'foe') {
      const at = seated(), rest = s.foes.filter(x => x !== id);
      if (at.includes(id)) {
        if (at.length <= t.min()) note = 'You need someone to play against. Seat another one first.';
        else { s.foes = [...rest, id]; t.set(at.length - 1); }
      } else if (at.length >= t.max()) note = 'The table is full. Send someone off first.';
      else { rest.splice(at.length ? rest.indexOf(at[at.length - 1]) + 1 : 0, 0, id); s.foes = rest; t.set(at.length + 1); }
    } else if (a === 'mix') { for (let i = s.foes.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [s.foes[i], s.foes[j]] = [s.foes[j], s.foes[i]]; } }
    else s.foes = [...C.ALL.filter(x => x[0] === a), ...C.ALL.filter(x => x[0] !== a)];
    W.sound.play(note ? 'count' : 'turn'); o.change(); draw(); box.scrollTop = y;
    const f = box.querySelector(id ? `[data-crew="${a}"][data-id="${id}"]` : `[data-crew="${a}"]`); if (f) f.focus({ preventScroll: true });
  });
})(globalThis);
