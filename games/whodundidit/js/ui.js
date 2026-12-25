// All panels: title, lobby, clues, interviews, alibi board, tricks, accusation, notebook, peek.
// Text from other players or from a case is always escaped or set with textContent.
import { CARDS, HAND_LIMIT } from './tricks.js';
import { CASE_ROOMS } from './layout.js';
import { randomSeed } from './case/generator.js';
import { showPage } from './notebook.js';
import { DETECTIVES } from './characters.js';
import { setSound, sfx } from './audio.js';

export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const hex = n => '#' + n.toString(16).padStart(6, '0');
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('wddi.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('wddi.' + k, JSON.stringify(v)); } catch { /* storage is off */ } } };
const ICON = {
  eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>', return: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', letter: '<path d="M3 6h18v12H3z"/><path d="m3 7 9 7 9-7"/>', lock: '<path d="M5 11h14v10H5z"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M15 9c-1-2-6-2-6 .6 0 2.800 6 1.800 6 4.600C15 17 10 17 9 15M12 5.500v13"/>', pin: '<path d="M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/>', camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.600"/>', shield: '<path d="M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6z"/>',
  fish: '<path d="M3 12c3-5 10-6 14-1l4-3v8l-4-3c-4 5-11 4-14-1z"/><circle cx="8" cy="11" r=".7"/>', double: '<path d="M4 7h11v14H4z"/><path d="M9 7V3h11v14h-5"/>',
};
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const TOPIC_Q = { alibi: t => `Where were you at ${t}?`, seen: () => 'What did you see or hear?', gossip: () => 'Who wanted him dead?', about: () => 'Tell me about yourself.' };
export const TEXT_SIZES = [['1', 'Normal'], ['1.18', 'Large'], ['1.36', 'Extra large']];
export const applyText = () => document.documentElement.style.setProperty('--text', store.get('text', '1'));
const sizeSelect = id => `<label>Text size<select id="${id}">${TEXT_SIZES.map(([v, n]) => `<option value="${v}"${store.get('text', '1') === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
const LOOK = '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>', TALK = '<path d="M3 5h18v11H11l-5 4v-4H3z"/><path d="M7 9h10M7 12h6"/>', SCALES = '<path d="M12 3v18M5 7h14M5 7l-3 7h6zM19 7l-3 7h6zM8 21h8"/>';
const way = (i, t, d) => `<li><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg><div><b>${t}</b>${d}</div></li>`;
const WAYS = `<ul class="ways">${way(LOOK, '1. Find clues', 'Walk up to the gold markers.')}${way(TALK, '2. Question suspects', 'One of them did it. Watch for lies.')}${way(SCALES, '3. Accuse', 'Say who did it, with what, where, and why.')}</ul>`;
const CONTROLS = {
  touch: ['Touch', [['Walk', 'Slide your thumb on the lower left'], ['Run', 'Push the thumb all the way out'], ['Look or talk', 'Tap the gold button'], ['Turn the view', 'Drag on the right side'], ['Zoom', 'Pinch, or tap + and −']]],
  keyboard: ['Keyboard and mouse', [['Walk', 'W A S D or arrow keys'], ['Run', 'Hold Shift'], ['Look or talk', 'E'], ['Turn the view', 'Q and R, or drag'], ['Zoom', 'Mouse wheel'], ['Clues', 'I'], ['Notebook', 'N'], ['Tricks', 'T'], ['Accuse', 'G'], ['Take a photo', 'P'], ['Whole manor', 'C'], ['Close a window', 'Esc']]],
  pad: ['Controller', [['Walk', 'Left stick'], ['Run', 'Right trigger'], ['Look or talk', 'A'], ['Turn the view', 'Right stick'], ['Zoom', 'Bumpers'], ['Clues', 'Y'], ['Notebook', 'X'], ['Tricks', 'B'], ['Accuse', 'View'], ['Take a photo', 'Left trigger'], ['Whole manor', 'Press the right stick'], ['Close a window', 'B']]],
};
// key, short name, and how to say that it can be worked out
const QUESTIONS = [['suspect', 'Who?', 'who did it'], ['weapon', 'What?', 'what they used'], ['room', 'Where?', 'where it happened'], ['motive', 'Why?', 'why they did it']];
const controlList = k => `<dl>${CONTROLS[k][1].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;

export function createUI(G) {
  const modal = $('#modal'), win = $('#window'), ui = { open: null, peeking: false };
  const suspect = id => G.case.suspects.find(s => s.id === id);

  ui.show = (kind, title, html, { wide = false } = {}) => {
    if (ui.peeking) return false;
    ui.open = kind; G.input.reset(); win.className = 'window' + (wide ? ' wide' : '');
    win.innerHTML = `<header><h2>${esc(title)}</h2><button class="close" aria-label="Close">×</button></header>${html}`; win.scrollTop = 0;
    modal.classList.add('open'); win.querySelector('.close').onclick = ui.close; $('#interact').hidden = true;
    if (G.input.device === 'pad') focusables()[0]?.focus(); return true;
  };
  ui.close = () => { if (ui.peeking || !ui.open) return; if (ui.open === 'notebook') G.nb.flush(); ui.open = null; ui.talk = null; modal.classList.remove('open'); win.innerHTML = ''; G.input.reset(); $('#scene').focus({ preventScroll: true }); };
  modal.addEventListener('pointerdown', e => { if (e.target === modal) ui.close(); });
  ui.toast = (text, tone = '') => { const d = document.createElement('div'); d.textContent = text; d.className = tone; $('#toasts').append(d); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); setTimeout(() => d.remove(), 3800); };

  // Controller navigation of whatever panel is on top.
  const focusables = () => [...(ui.titleOpen ? $('#title') : win).querySelectorAll('button,select,input,summary'), ...(ui.titleOpen ? [] : $('#coach').querySelectorAll('button'))].filter(e => !e.disabled && e.offsetParent && (e.tagName === 'SUMMARY' || !e.closest('details:not([open])')) && !e.classList.contains('close'));
  ui.nav = (a, v) => {
    const f = focusables(), i = f.indexOf(document.activeElement), cur = f[i];
    if (a === 'scroll') { win.scrollTop += v; return; }
    if (a === 'press') { if (cur) cur.click(); else f[0]?.focus(); return; }
    if (cur?.tagName === 'SELECT' && (a === 'left' || a === 'right')) { cur.selectedIndex = Math.max(0, Math.min(cur.options.length - 1, cur.selectedIndex + (a === 'right' ? 1 : -1))); cur.dispatchEvent(new Event('change', { bubbles: true })); return; }
    if (a === 'prevTab' || a === 'nextTab') { win.querySelector(a === 'prevTab' ? '#nbPrev,[data-prev]' : '#nbNext,[data-next]')?.click(); return; }
    if (!f.length) return; const n = f[(i + (a === 'down' || a === 'right' ? 1 : -1) + f.length) % f.length] || f[0]; n.focus(); n.scrollIntoView({ block: 'nearest' });
  };

  // HUD
  ui.hud = () => {
    const n = G.found, total = G.case.total, c = G.case, talked = c.suspects.filter(s => Object.keys(TOPIC_Q).some(t => G.clues.has(`ask:${s.id}:${t}`))).length; $('#caseTitle').textContent = c.title; $('#nClues').textContent = `${n - talked} of ${total - c.suspects.length}`; $('#nPeople').textContent = `${talked} of ${c.suspects.length}`; const q = QUESTIONS.map(([k, w]) => `<span class="${G.ready[k] ? 'yes' : ''}">${w}</span>`).join(''); if (ui.q4 !== q) $('#asks4').innerHTML = ui.q4 = q;
    $('#rivals').innerHTML = G.roster.filter(p => p.id !== G.you).map(p => `<li${p.on ? '' : ' style="opacity:.5"'}><i style="background:${hex(DETECTIVES[p.tint % 6].coat)}"></i>${esc(p.name)}<span>${p.solved ? 'Solved' : p.on ? p.found : 'Away'}</span></li>`).join('');
    $('#cardCount').textContent = G.hand.length; ui.effects();
  };
  ui.effects = () => { const now = G.time, list = G.effects.filter(e => e.until > now).map(e => `${CARDS[e.kind].name}${e.label ? ': ' + e.label : ''}, ${Math.ceil(e.until - now)}s`).concat([...G.locks].filter(([, l]) => l.until > now).map(([r, l]) => `${r} sealed, ${Math.ceil(l.until - now)}s`)); const h = list.map(t => `<span>${esc(t)}</span>`).join(''); if (h !== ui.fx) $('#effects').innerHTML = ui.fx = h; };

  ui.ready = (was, now) => { const l = QUESTIONS.filter(([k]) => now[k] && !was[k]).map(q => q[2]); if (l.length) ui.toast(`You can now work out ${l.join(' and ')}.`, 'good'); };
  // The connection to the other players. While it is down the game waits and nothing is lost.
  ui.net = k => {
    const was = !$('#net').hidden; $('#net').hidden = k === 'ok'; if (k === 'ok') { if (was && G.case) ui.toast('Connected again.', 'good'); return; }
    $('#netHead').textContent = k === 'host' ? 'Waiting for the host' : 'Reconnecting…'; $('#netText').textContent = k === 'host' ? 'The host is not connected right now. The game is paused and carries on when they come back.' : 'Your connection dropped. Your clues and your place are saved, and you will be back as soon as it returns.';
  };
  $('#netLeave').onclick = () => G.toTitle();

  const means = c => c.meaning ? `<div class="item means"><b>What this tells you</b><p>${esc(c.meaning)}</p></div>` : '';

  // Clues
  const photo = id => G.photos.get(id)?.src;
  ui.clue = c => {
    if (!ui.show('clue', c.fake ? 'It is a fake!' : c.unverified ? 'A note arrives' : 'You found a clue', `<div class="clue">${photo(c.id) ? `<img src="${photo(c.id)}" alt="">` : '<div class="shot" style="aspect-ratio:4/3;background:#d9c79c"></div>'}<div><h3 style="margin-top:0">${esc(c.title)}</h3><p>${esc(c.text)}</p>${c.detail ? `<div class="item"><b>A closer look</b><p>${esc(c.detail)}</p></div>` : ''}${means(c)}</div></div><div class="row actions">${c.detail ? '' : '<button id="exam">Look closer</button>'}${photo(c.id) ? '<button id="toBook">Add photo to notebook</button>' : ''}<button class="primary" id="go">Continue</button></div>`)) return;
    $('#go').onclick = ui.close; ui.clueId = c.id;
    if ($('#exam')) $('#exam').onclick = () => G.send({ t: 'examine', clue: c.id });
    if ($('#toBook')) $('#toBook').onclick = e => { const ok = G.nb.addPhoto(G.photos.get(c.id)); e.target.disabled = true; e.target.textContent = ok ? 'Added to notebook' : 'Notebook is full'; };
  };
  // Interviews
  ui.interview = id => {
    const s = suspect(id); ui.talk = id; const asked = t => G.clues.has(`ask:${id}:${t}`);
    const evidence = [...G.clues.values()].filter(c => c.kind === 'evidence');
    if (!ui.show('talk', s.name, `<div class="talk"><div class="portrait"><img class="shot" src="${G.portrait(id)}" alt=""><small>${esc(s.role)}${s.traits?.colour ? `<br><i class="swatch" style="background:${hex(s.look.coat)}"></i>${esc(s.traits.colour)} coat` : ''}</small></div><div><blockquote id="said">${ui.said?.id === id ? esc(ui.said.text) : `${esc(s.name)} looks up. “Yes, detective?”`}</blockquote><div class="asks">${Object.keys(TOPIC_Q).map(t => `<button data-topic="${t}" class="${asked(t) ? 'done' : ''}">${esc(TOPIC_Q[t](G.case.time))}</button>`).join('')}</div>${ui.said?.id === id && ui.said.clue ? means(ui.said.clue) : ''}</div></div>
      <h3>Show them a clue</h3>${evidence.length ? `<div class="row" style="margin:0">${evidence.map(c => `<button data-show="${esc(c.id)}" class="${G.clues.has(`conf:${id}:${c.id}`) ? 'done' : ''}">${esc(c.title)}</button>`).join('')}</div>` : '<p class="empty">You have no clues yet. Find some, then come back and watch how they react.</p>'}`, { wide: true })) return;
    ui.talk = id; win.querySelectorAll('[data-topic]').forEach(b => b.onclick = () => G.send({ t: 'ask', suspect: id, topic: b.dataset.topic })); win.querySelectorAll('[data-show]').forEach(b => b.onclick = () => G.send({ t: 'confront', suspect: id, clue: b.dataset.show }));
  };
  ui.says = (id, text, clue) => { ui.said = { id, text, clue }; if (ui.talk === id) { const a = document.activeElement?.dataset, key = a?.topic ? `[data-topic="${a.topic}"]` : null; ui.interview(id); if (key) win.querySelector(key)?.focus({ preventScroll: true }); G.talkUntil.set(id, G.time + 2.5); sfx.talk(); } };

  // Evidence log and alibi board
  ui.log = (tab = 'evidence') => {
    const tabs = [['evidence', 'Found'], ['witness', 'Interviews'], ['alibis', 'Alibis']], i = tabs.findIndex(t => t[0] === tab); let body;
    if (tab === 'alibis') {
      const claim = s => G.clues.get(`ask:${s.id}:alibi`)?.claim, look = s => G.clues.get(`ask:${s.id}:about`) ? '' : ' (not asked)';
      body = `<p>Where everyone says they were at ${esc(G.case.time)}, when the murder happened. If two stories do not fit together, someone is lying.</p><table class="board"><thead><tr><th>Suspect</th><th>Says they were in</th><th>What you think</th></tr></thead><tbody>${G.case.suspects.map(s => `<tr><td><i class="swatch" style="background:${hex(s.look.coat)}"></i>${esc(s.name)}</td><td>${claim(s) ? esc(claim(s)) : '<span class="empty">Not asked yet</span>'}</td><td><select data-mark="${s.id}" aria-label="Verdict on ${esc(s.name)}">${['Unsure', 'Cleared', 'Suspicious', 'Lying'].map(o => `<option${G.marks[s.id] === o ? ' selected' : ''}>${o}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table>`;
    } else {
      const list = [...G.clues.values()].filter(c => c.kind === tab);
      body = list.length ? list.map(c => `<div class="item${c.fake ? ' fake' : ''}"><b>${esc(c.title)}</b>${c.room ? ` <small class="empty">${esc(c.room)}</small>` : ''}<p>${esc(c.text)}</p>${c.detail ? `<em>${esc(c.detail)}</em>` : tab === 'evidence' ? `<button data-exam="${esc(c.id)}">Look closer</button>` : ''}${means(c)}</div>`).join('') : `<p class="empty">${tab === 'evidence' ? 'Nothing yet. Look for gold markers around the manor.' : 'Nothing yet. Walk up to a suspect and ask questions.'}</p>`;
    }
    if (!ui.show('log', 'Your clues', `<div class="tabs">${tabs.map(([k, n], j) => `<button data-tab="${k}" class="${k === tab ? 'active' : ''}"${j === i - 1 ? ' data-prev' : ''}${j === i + 1 ? ' data-next' : ''}>${n}</button>`).join('')}</div>${body}`)) return; ui.tab = tab;
    win.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => ui.log(b.dataset.tab)); win.querySelectorAll('[data-exam]').forEach(b => b.onclick = () => G.send({ t: 'examine', clue: b.dataset.exam })); win.querySelectorAll('[data-mark]').forEach(b => b.onchange = () => { G.marks[b.dataset.mark] = b.value; G.remember(); });
  };

  // Dirty Tricks
  ui.tricks = () => {
    const rivals = G.roster.filter(p => p.id !== G.you && p.on), sel = G.hand.includes(ui.card) ? ui.card : null, c = CARDS[sel], wait = Math.ceil(G.cardReady - G.time);
    const opts = l => l.map(([v, n]) => `<option value="${esc(v)}">${esc(n)}</option>`).join('');
    const form = c ? `<div class="item"><b>${c.name}</b>${c.target?.includes('rival') ? rivals.length ? `<label>Which rival?<select id="tRival">${opts(rivals.map(p => [p.id, p.name]))}</select></label>` : '<p>There is no rival to use this on.</p>' : ''}${c.target === 'room' ? `<label>Which room?<select id="tRoom">${opts(CASE_ROOMS.map(r => [r, r]))}</select></label>` : ''}${c.target?.includes('suspect') ? `<label>Which suspect?<select id="tSuspect">${opts(G.case.suspects.map(s => [s.id, s.name]))}</select></label>` : ''}<button class="primary" id="playCard">Play this card</button></div>` : '';
    if (!ui.show('tricks', 'Dirty Tricks', `<p>Use these cards to help yourself or slow down your rivals. You get a new one for every three clues or suspects. ${G.hand.length ? 'Choose a card to use it.' : ''}${wait > 0 ? ` Next trick in ${wait} seconds.` : ''}</p><div class="hand">${G.hand.map(k => `<button class="trick${k === sel ? ' active' : ''}" data-card="${k}">${icon(CARDS[k].icon)}<b>${CARDS[k].name}</b><span>${CARDS[k].text}</span></button>`).join('')}${'<div class="slot">Empty slot</div>'.repeat(HAND_LIMIT - G.hand.length)}</div>${form}`, { wide: true })) return;
    win.querySelectorAll('[data-card]').forEach(b => b.onclick = () => { ui.card = b.dataset.card; ui.tricks(); win.querySelector(`[data-card="${ui.card}"]`)?.focus({ preventScroll: true }); $('#playCard')?.scrollIntoView({ block: 'nearest' }); });
    if ($('#playCard')) $('#playCard').onclick = () => { const m = { t: 'play', card: sel, target: $('#tRival')?.value, room: $('#tRoom')?.value, suspect: $('#tSuspect')?.value }; ui.card = null; ui.close(); G.send(m); };
  };

  // Accusation
  ui.accuse = () => {
    if (G.solved) return ui.verdict(G.solved);
    const t = G.theory, known = id => [...G.clues.values()].filter(c => c.about?.includes(id) && !c.fake), sel = (id, lab, list) => `<div class="q"><label>${lab}<select id="${id}"><option value="">Choose…</option>${list.map(([v, n]) => `<option value="${esc(v)}"${t[id] === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label><details class="${G.ready[id] ? 'yes' : ''}"><summary>${G.ready[id] ? 'You have enough clues for this' : known(id).length ? 'You need more clues for this' : 'No clues for this yet'}</summary>${known(id).map(c => `<p><b>${esc(c.title)}</b> ${esc(c.meaning || c.text)}</p>`).join('') || '<p>Keep looking for gold markers and talking to suspects.</p>'}</details></div>`;
    if (!ui.show('accuse', 'Make your accusation', `<p>Who killed ${esc(G.case.victim)}? Answer all four questions. If you are wrong, you must wait before you try again.</p>${sel('suspect', 'Who did it?', G.case.suspects.map(s => [s.id, s.name]))}${sel('weapon', 'What did they use?', G.case.weapons.map(s => [s.id, s.name]))}${sel('room', 'Where did it happen?', G.case.rooms.map(r => [r, r]))}${sel('motive', 'Why?', G.case.motives.map(s => [s.id, s.name]))}<button class="primary" id="submit">Submit accusation</button><p id="result" role="status" style="margin-top:12px"></p>`)) return;
    win.querySelectorAll('select').forEach(s => s.onchange = () => { t[s.id] = s.value; G.remember(); });
    $('#submit').onclick = () => { if (['suspect', 'weapon', 'room', 'motive'].some(k => !t[k])) { $('#result').textContent = 'Choose an answer for every question.'; return; } G.send({ t: 'accuse', ...t }); };
  };
  ui.verdict = m => {
    if (m.ok || m.gaveUp) {
      G.solved = m; ui.hud(); if (!ui.show('verdict', m.ok ? 'Case solved!' : 'The truth', `${m.ok ? `<p>${m.place === 1 ? 'You cracked it before anyone else. Excellent detective work.' : `You solved it in place ${m.place}.`}</p>` : ''}<div class="item"><p style="margin:0">${esc(m.explain)}</p></div>${G.case.seed ? `<p>Mystery code: <b>${esc(G.case.seed)}</b>. Share it to play the same case.</p>` : ''}<div class="row"><button class="primary" id="again">Keep exploring</button><button id="new">New mystery</button></div>`)) return;
      $('#again').onclick = ui.close; $('#new').onclick = G.toTitle; return;
    }
    const text = m.early ? `You can accuse again in ${Math.ceil(m.wait)} seconds.` : `Not quite. At least one answer is wrong. You can try again in ${Math.ceil(m.wait)} seconds.`; if ($('#result')) $('#result').textContent = text; else ui.toast(text, 'bad'); if (!m.early) sfx.bad();
  };
  ui.beaten = m => { if (G.solved) return; ui.toast(`${m.name} solved the case!`, 'bad'); if (ui.open && ui.open !== 'beaten') { G.pendingBeaten = m; return; } if (!ui.show('beaten', 'Beaten to it', `<p>${esc(m.name)} has solved the case. You can keep investigating and solve it yourself, or read what happened.</p><div class="row"><button class="primary" id="keep">Keep investigating</button><button id="reveal">Show me the answer</button></div>`)) return; $('#keep').onclick = ui.close; $('#reveal').onclick = () => G.send({ t: 'reveal' }); };

  ui.notebook = () => { if (!ui.show('notebook', 'Your notebook', '<div id="nbRoot"></div>')) return; G.nb.open($('#nbRoot'), { photos: () => [...G.photos.values()], onTool: sfx.page }); };
  ui.peek = m => {
    ui.open = null; if (!ui.show('peek', `${m.name}’s notebook`, `<p id="peekLeft">${m.secs} seconds</p><div id="peekRoot" class="nb"></div>`)) return; win.querySelector('.close').remove(); ui.peeking = true; $('#toasts').replaceChildren(); showPage($('#peekRoot'), m.page);
    let left = m.secs; const t = setInterval(() => { if (--left > 0) { if ($('#peekLeft')) $('#peekLeft').textContent = `${left} second${left === 1 ? '' : 's'}`; } else { clearInterval(t); ui.peeking = false; ui.close(); } }, 1000);
  };
  ui.intro = () => { if (!ui.show('intro', G.case.title, `<p>${esc(G.case.victim)} has been murdered. The body was moved to the gallery stairs. ${G.roster.length > 1 ? `You are racing ${G.roster.filter(p => p.id !== G.you).map(p => esc(p.name)).join(', ')} to solve it. Each of you finds your own clues.` : 'Work out who did it.'}</p>${WAYS}<div class="row"><button class="primary" id="enter">Start</button>${G.tutorial.on ? '' : '<button id="teach">Start with the tutorial</button>'}</div>`)) return; $('#enter').onclick = ui.close; if ($('#teach')) $('#teach').onclick = () => { ui.close(); G.tutorial.restart(); G.tutorial.set(true); }; };
  ui.map = () => { if (!ui.show('map', 'Manor map', `<canvas id="bigMap" width="1040" height="816"></canvas><div class="legend"><span><i style="background:#fff"></i>You</span><span><i style="background:#ffd98a"></i>Clue</span><span><i style="background:#ff9d7a"></i>Suspect to question</span><span><i style="background:#9fb2a8"></i>Already questioned</span></div>${G.case.seed ? '<p style="margin-top:10px">Clues and suspects appear once you have visited their room.</p>' : ''}`)) return; G.paintMap($('#bigMap'), true); };
  ui.menu = () => {
    const d = CONTROLS[G.input.device] ? G.input.device : 'keyboard', rest = Object.keys(CONTROLS).filter(k => k !== d);
    if (!ui.show('menu', 'Menu', `<div class="row"><button class="primary" id="resume">Back to the game</button><button id="tutor">Tutorial: ${G.tutorial.on ? 'on' : 'off'}</button><button id="sound">Sound: ${store.get('sound', true) ? 'on' : 'off'}</button><button id="leave">Leave this case</button></div>${sizeSelect('mText')}<h3>How to play</h3>${WAYS}<h3>${CONTROLS[d][0]}</h3>${controlList(d)}${rest.map(k => `<details><summary>${CONTROLS[k][0]}</summary>${controlList(k)}</details>`).join('')}<h3>The story</h3><p>${esc(G.case.intro)}</p>${G.case.seed ? `<p>Mystery code: <b>${esc(G.case.seed)}</b></p>` : ''}${G.code ? `<p>Room code: <b>${esc(G.code)}</b></p>` : ''}`)) return;
    $('#resume').onclick = ui.close; $('#mText').onchange = e => { store.set('text', e.target.value); applyText(); };
    $('#tutor').onclick = e => { const v = !G.tutorial.on; if (v) G.tutorial.restart(); G.tutorial.set(v, true); e.target.textContent = `Tutorial: ${v ? 'on' : 'off'}`; };
    $('#sound').onclick = e => { const v = !store.get('sound', true); store.set('sound', v); G.sound = v; setSound(v); e.target.textContent = `Sound: ${v ? 'on' : 'off'}`; }; let armed = false; $('#leave').onclick = e => { if (armed) G.toTitle(); else { armed = true; e.target.textContent = 'Press again to leave'; } };
  };

  // Title and lobby
  ui.title = (msg = '') => {
    ui.titleOpen = true; $('#title').hidden = false; $('#hud').hidden = true; const name = store.get('name', ''), seat = G.savedSeat(), b = $('#titleBody');
    b.innerHTML = `${msg ? `<p role="alert"><b>${esc(msg)}</b></p>` : ''}${seat ? `<button class="big primary" id="goBack">Back to your game<small>Room ${esc(seat.code)}. Your clues and place are saved.</small></button>` : ''}<button class="big${seat ? '' : ' primary'}" id="goLearn">Learn to play<small>A guided first case, one step at a time</small></button><button class="big" id="goOnline">Play with friends<small>2 to 4 players. One hosts, the others join with a code</small></button><button class="big" id="goRandom">Random mystery<small>A new case every time</small></button><button class="big" id="goMidnight">The Midnight Case<small>A shorter case, good for beginners</small></button><button id="goCode">Replay a mystery by its code</button><div id="extra" style="margin-top:12px"></div>
      <details id="settings"><summary>Settings</summary>${sizeSelect('pText')}<label>Tutorial mode<select id="pTutor"><option value="off">Off</option><option value="on">On</option></select></label><label>Your detective’s name<input id="pName" maxlength="18" placeholder="Detective" value="${esc(name)}" autocomplete="off"></label><div class="two"><label>Rivals<select id="pRivals"><option value="2">Two</option><option value="3">Three</option><option value="1">One</option><option value="0">None</option></select></label><label>Rival speed<select id="pPace"><option value="relaxed">Relaxed</option><option value="sharp">Fast</option></select></label></div></details>`;
    for (const [id, k, d] of [['pRivals', 'rivals', '2'], ['pPace', 'pace', 'relaxed']]) { const s = $('#' + id); s.value = store.get(k, d); if (s.selectedIndex < 0) s.value = d; s.onchange = () => store.set(k, s.value); }
    $('#pText').onchange = e => { store.set('text', e.target.value); applyText(); }; $('#pTutor').value = G.tutorial.on ? 'on' : 'off'; $('#pTutor').onchange = e => G.tutorial.set(e.target.value === 'on', true);
    const read = () => { const n = $('#pName').value.trim(); store.set('name', n); return { name: n || 'Detective', rivals: +$('#pRivals').value, pace: $('#pPace').value }; };
    $('#goLearn').onclick = () => { const r = read(); G.tutorial.set(true, true); G.startLocal({ ...r, rivals: 0, midnight: true }); };
    $('#goRandom').onclick = () => G.startLocal({ ...read(), seed: randomSeed() }); $('#goMidnight').onclick = () => G.startLocal({ ...read(), midnight: true });
    $('#goCode').onclick = () => { $('#extra').innerHTML = '<label>Mystery code<input id="seed" maxlength="24" placeholder="raven-1234" autocomplete="off" autocapitalize="off"></label><button class="primary" id="goSeed">Open this case</button>'; $('#seed').focus(); $('#goSeed').onclick = () => { const v = $('#seed').value.trim().toLowerCase().replace(/[^\w-]/g, ''); if (v) G.startLocal({ ...read(), seed: v }); }; };
    if (seat) $('#goBack').onclick = () => G.playOnline({ saved: seat }); $('#goOnline').onclick = () => { read(); ui.friends(); };
  };
  // Play with friends: one person hosts, the others type the code.
  ui.friends = async () => {
    const b = $('#titleBody'); b.innerHTML = '<p>Checking the connection…</p><button id="back">Back</button>'; const here = b.firstChild; $('#back').onclick = () => ui.title(); const via = await G.friendsVia(); if (!here.isConnected) return;
    if (!via) { b.innerHTML = '<p>Private rooms cannot be reached here. Sign in and open this page from the link its owner shared with you. You can also use the server that comes with the download: the README explains how.</p><button id="back">Back</button>'; $('#back').onclick = () => ui.title(); return; }
    b.innerHTML = `<label>Your name<input id="fName" maxlength="18" placeholder="Detective" value="${esc(store.get('name', ''))}" autocomplete="off"></label>
      <section class="item"><h3>Host a game</h3><label>Which case?<select id="fCase"><option value="random">Random mystery</option><option value="midnight">The Midnight Case (shorter)</option></select></label><button class="primary" id="host">Host and get a code</button></section>
      <section class="item"><h3>Join a friend</h3><label>Their code<input id="code" maxlength="7" placeholder="ABCDE" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><button class="primary" id="join">Join</button><p id="joinMsg" role="status"></p></section><button id="back">Back</button>`;
    const name = () => { const n = $('#fName').value.trim(); store.set('name', n); return n || 'Detective'; };
    $('#back').onclick = () => { name(); ui.title(); }; $('#host').onclick = () => G.playOnline({ name: name(), caseSpec: { kind: $('#fCase').value } });
    $('#join').onclick = () => { const c = $('#code').value.replace(/[^a-z0-9]/gi, ''); if (c.length !== 5) { $('#joinMsg').textContent = 'The code has five letters or numbers.'; return; } G.playOnline({ name: name(), code: c }); }; $('#code').onkeydown = e => { if (e.key === 'Enter') $('#join').click(); };
  };
  ui.joining = code => { $('#titleBody').innerHTML = `<p>${code ? `Joining room <b>${esc(code)}</b>…` : 'Opening your room…'}</p><button id="quit">Cancel</button>`; $('#quit').onclick = () => G.toTitle(); };
  ui.lobby = m => {
    if (m.phase !== 'lobby' || !ui.titleOpen) return; const b = $('#titleBody');
    b.innerHTML = `<p style="margin:0">Room code</p><p class="code">${esc(m.code)}</p><p>${m.host ? 'Tell your friends this code. They open this same page, choose <b>Play with friends</b> and type it in.' : 'You are in. The case opens when the host starts it.'}</p><h3 id="count"></h3><div id="seats"></div>${m.host ? '<button class="big primary" id="begin" style="margin-top:12px"></button><p>Keep this page open while you play. If you drop out, the game waits for you.</p>' : ''}<button id="quit">Leave</button>`; ui.seats();
    if ($('#begin')) $('#begin').onclick = () => G.send({ t: 'start' }); $('#quit').onclick = () => G.toTitle();
  };
  ui.seats = () => { const e = $('#seats'); if (e) e.innerHTML = G.roster.map(p => `<div class="item"><i class="swatch" style="background:${hex(DETECTIVES[p.tint % 6].coat)}"></i>${esc(p.name)}${p.id === G.you ? ' (you)' : ''}${p.on ? '' : ' (away)'}</div>`).join(''); const n = G.roster.length; if ($('#count')) $('#count').textContent = `Detectives: ${n} of 4`; if ($('#begin')) { $('#begin').textContent = n > 1 ? `Start with ${n} players` : 'Waiting for a friend…'; $('#begin').disabled = n < 2; } };
  ui.hideTitle = () => { ui.titleOpen = false; $('#title').hidden = true; $('#hud').hidden = false; document.activeElement?.blur(); };
  return ui;
}
