/* What the Deck?! — rules, settings, log and results. Rules text is generated from the catalog so it matches play. */
(function (root) {
  'use strict';
  const W = root.WTD = root.WTD || {}, A = W.art, { $, esc, plural } = W.table;
  const D = W.dialogs = {};
  const dlg = $('dlg'), body = $('dlgBody');
  D.open = (html, cls) => { body.className = cls || ''; body.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };
  D.close = () => { if (dlg.open) dlg.close(); };
  D.isOpen = () => dlg.open;
  const close = '<div class="row"><button class="primary" data-dlg="close">Done</button></div>';

  D.rules = function (cfg) {
    const s = cfg.turnMs / 1000, on = (c, t) => (c ? `<li>${t}</li>` : ''), sample = k => ({ kind: k, color: W.CARDS[k].wild ? null : { skip: 'red', reverse: 'blue', draw2: 'green', double: 'yellow' }[k], value: null });
    const kinds = ['skip', 'reverse', 'draw2', 'double', 'wild', 'wild4'].filter(k => !cfg.cardsOff.includes(k));
    const mult = k => (W.CARDS[k].draw && cfg.penaltyX > 1 ? W.CARDS[k].text.replace(/two|four/, W.CARDS[k].draw * cfg.penaltyX) : W.CARDS[k].text);
    const sec = ms => ms / 1000 + ' seconds';
    D.open(`<h2>Rules</h2>
      <ul>
        <li>Match the top card’s color, number or symbol, or play a wild. The first empty hand wins.</li>
        <li>You can only draw when nothing matches. If the drawn card fits, you may play it.</li>
        ${on(s, `You have ${s} seconds. Run out and you draw a card and lose the turn.`)}
        ${on(cfg.stacking, 'Hit by a draw card? Add your own Draw Two or Wild Draw Four, any color, and pass the whole penalty on. Otherwise you draw it all and lose your turn.')}
        ${on(cfg.lastCard, `Down to one card, press LAST CARD within ${sec(cfg.lastMs)}. If you forget, anyone can call you out before your next turn and you draw ${W.CALLOUT.correct}. A wrong call-out costs the caller ${W.CALLOUT.wrong}.`)}
      </ul>
      <h3>Special cards</h3><div class="deck">${kinds.map(k => `<div>${A.card(sample(k), cfg.penaltyX)}<span><b>${W.CARDS[k].name}</b>${mult(k)}</span></div>`).join('')}</div>
      ${cfg.powerups ? `<h3>Power-ups</h3>
      <ul>
        <li>You start with ${plural(cfg.startItems, 'power-up')}, hold up to ${cfg.slots}, and open a mystery box ${cfg.boxEvery === 1 ? 'every turn' : `every ${cfg.boxEvery} turns`}.</li>
        <li>Use one on your turn, before you play or draw. Reactions are offered when you need them, for ${sec(cfg.reactMs)}.</li>
        ${on(cfg.counters && cfg.legendary, 'A win can be cancelled by Resurrection.')}
      </ul>
      ${cfg.bombs ? `<h3>Time Bombs</h3><p>A bomb counts down once per finished turn. Playing a number card passes it to the next player, Reverse sends it back the other way, and Skip throws it past the next player. At zero, whoever has it draws ${cfg.hotPotato ? W.BOMB.potatoDraw : W.BOMB.draw} and loses a random power-up. You can’t win while holding one.</p>` : ''}
      <h3>Mystery box odds</h3><table><tr><th>Your place</th>${W.RARITIES.map(r => `<th>${r[0].toUpperCase() + r.slice(1)}</th>`).join('')}</tr>
      ${(cfg.comeback ? ['leading', 'middle', 'trailing'] : ['middle']).map(p => { const o = W.engine.odds(cfg, p); return `<tr><td>${cfg.comeback ? p[0].toUpperCase() + p.slice(1) : 'Everyone'}</td>${W.RARITIES.map(r => `<td>${Math.round(o[r])}%</td>`).join('')}</tr>`; }).join('')}</table>
      <p>Fewest cards is leading and most cards is trailing.</p>
      ${W.RARITIES.map(r => `<h3>${r[0].toUpperCase() + r.slice(1)}</h3><div class="items">${W.ITEMS.filter(i => i.rarity === r).map(i => `<div class="${W.itemEnabled(cfg, i.id) ? '' : 'off'}">${A.item(i.id)}<span><b>${i.name}${W.itemEnabled(cfg, i.id) ? '' : ' (off)'}</b>${i.desc}</span></div>`).join('')}</div>`).join('')}` : ''}
      <h3>Keyboard</h3><p>Left and right move between cards, Enter plays. D draws or passes, 1 to 3 open a power-up, L calls LAST CARD, C calls someone out, P pauses, Esc cancels. In a choice, number keys pick an option.</p>${close}`);
  };
  const select = (id, val, opts) => `<select id="${id}">${opts.map(([v, t]) => `<option value="${v}"${String(v) === String(val) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  D.select = select;
  D.settings = function (o) {
    const row = (l, id, h) => `<div class="opt"><label for="${id}">${l}</label>${h}</div>`;
    D.open(`<h2>Settings</h2><div class="opts">
      ${row('Sound effects', 'setSound', `<input type="checkbox" id="setSound"${o.sound ? ' checked' : ''}>`)}
      ${row('Sound effects volume', 'setVolume', `<input type="range" id="setVolume" min="0" max="100" value="${o.volume}">`)}
      ${row('Crowd', 'setCrowd', `<input type="checkbox" id="setCrowd"${o.crowd ? ' checked' : ''}>`)}
      ${row('Music', 'setMusic', `<input type="checkbox" id="setMusic"${o.music ? ' checked' : ''}>`)}
      ${row('Music volume', 'setMusicVolume', `<input type="range" id="setMusicVolume" min="0" max="100" value="${o.musicVolume}">`)}
      ${row('Reduced motion', 'setCalm', `<input type="checkbox" id="setCalm"${o.calm ? ' checked' : ''}>`)}
      ${row('Card size', 'setSize', select('setSize', o.size, [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']]))}
      ${row('Bot speed', 'setSpeed', select('setSpeed', o.speed, [['1.6', 'Relaxed'], ['1', 'Normal'], ['0.45', 'Fast']]))}
      ${row('Time to react', 'setReact', select('setReact', o.react, [['3000', '3 seconds'], ['5000', '5 seconds'], ['8000', '8 seconds'], ['15000', '15 seconds']]))}
    </div><p class="fine" style="color:inherit">Time to react covers attacks, LAST CARD and stopping a win. It applies from the next match.</p>${close}`);
  };
  D.log = function (log, names, me) {
    let last = null;
    D.open(`<h2>Match log</h2><ol id="logList">${log.slice().reverse().map(l => { const t = l.turn !== last; last = l.turn; return `<li class="${l.kind}${t ? ' turn' : ''}">${esc(W.format(l.text, names, me))}</li>`; }).join('')}</ol>${close}`);
  };
  D.pause = online => D.open(online ? `<h2>Game menu</h2><p>The match keeps going while this is open.</p><div class="row"><button class="primary big" data-dlg="close">Back to the table</button><button data-dlg="settings">Settings</button><button data-dlg="rules">Rules</button><button data-dlg="leave">${online.host ? 'End the match for everyone' : 'Leave the game'}</button></div>` : `<h2>Paused</h2><div class="row"><button class="primary big" data-dlg="close">Resume</button><button data-dlg="settings">Settings</button><button data-dlg="rules">Rules</button><button data-dlg="restart">Restart match</button><button data-dlg="menu">Main menu</button></div>`, 'over');
  D.over = function (v, wins, played, online) {
    const won = v.winner === v.me, p = v.players[v.winner];
    D.open(`${won ? A.me('happy') : A.face(v.winner - 1, 'happy')}<h2>${won ? 'You win!' : esc(p.name) + ' wins!'}</h2>
      <ol>${v.players.slice().sort((a, b) => a.count - b.count).map(q => `<li><span>${q.id === v.me ? 'You' : esc(q.name)}</span><b>${plural(q.count, 'card')}</b></li>`).join('')}</ol>
      <p>${plural(v.turnNo, 'turn')} this match. You have won ${wins} of ${played}.</p>
      ${online && !online.host ? '<p>Waiting for the host to start the next match.</p>' : ''}<div class="row">${!online ? '<button class="primary big" data-dlg="restart">Rematch</button><button data-dlg="menu">Main menu</button>' : online.host ? '<button class="primary big" data-dlg="restart">Rematch</button><button data-dlg="lobby">Change the table</button><button data-dlg="leave">Leave</button>' : '<button data-dlg="leave">Leave the game</button>'}</div>`, 'over');
  };
})(globalThis);
