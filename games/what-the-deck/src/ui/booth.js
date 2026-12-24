/* What the Deck?! — the jester booth: put a photo on the front of a jester's head, pick a hat, name them.
   Photos are cropped here and kept in this browser only. The only way out is
   room.js, which shows your own photo to the friends you play with, and only after you switch that on. */
(function (root) {
  'use strict';
  const W = root.WTD, A = W.art, D = W.dialogs, { $, esc } = W.table;
  const B = W.booth = {}, KEY = 'wtd.jesters', SIZE = 384, CIRC = 110, VIEW = 300;
  const who = B.who = W.JESTERS.map(j => Object.assign({ face: null, src: null }, j)); // face: picture ready to draw, src: how it is stored
  let at = 0, changed = null, ed = null, note = '', timer = 0, pics = [];

  const load = src => new Promise(done => { const im = new Image(); im.onload = () => done(im); im.onerror = () => done(null); im.src = src; });
  /* Reads what was saved last time. Resolves once every photo is ready to draw. */
  B.ready = (async () => {
    let saved = []; try { saved = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* storage unavailable or damaged */ }
    await Promise.all(who.map(async (j, i) => { const s = saved[i]; if (!s) return; if (W.HATS.some(h => h.id === s.hat)) j.hat = s.hat; if (i && typeof s.name === 'string' && s.name.trim()) j.name = s.name.slice(0, 12); if (typeof s.src === 'string' && s.src.startsWith('data:image/')) { j.face = await load(s.src); j.src = j.face ? s.src : null; } }));
  })();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(who.map(j => ({ hat: j.hat, name: j.name, src: j.src })))); return true; } catch (e) { note = 'This browser’s storage is full or blocked, so the photo will be gone after you leave the page.'; return false; }
  }
  /* A flat drawn jester for browsers without 3D. */
  function drawn(j) {
    const d = W.HAT[j.hat], h = d.horns, I = 'stroke="#22121f" stroke-width="3" stroke-linejoin="round"', bell = (x, y) => `<circle cx="${x}" cy="${y}" r="5.500" fill="${d.bell}" ${I}/>`;
    return `<svg class="face" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#4a2a5c"/><circle cx="50" cy="62" r="28" fill="${W.SKIN}" ${I}/>${j.src ? `<clipPath id="wtdf"><circle cx="50" cy="63" r="25"/></clipPath><image href="${j.src}" x="25" y="38" width="50" height="50" clip-path="url(#wtdf)"/>` : '<ellipse cx="40" cy="60" rx="3.500" ry="6" fill="#120c14"/><ellipse cx="60" cy="60" rx="3.500" ry="6" fill="#120c14"/><circle cx="50" cy="67" r="4.500" fill="#ff3347"/><path d="M39 75Q50 84 61 75" fill="none" stroke="#4a1420" stroke-width="3.500" stroke-linecap="round"/>'}` +
      `<path d="M26 44Q8 18 8 50Q14 34 38 40Z" fill="${h[0]}" ${I}/><path d="M74 44Q92 18 92 50Q86 34 62 40Z" fill="${h[2]}" ${I}/><path d="M38 38Q40 8 66 12Q56 18 62 38Z" fill="${h[1]}" ${I}/><path d="M22 47Q50 22 78 47Z" fill="${d.dome}" ${I}/><rect x="20" y="43" width="60" height="9" rx="4.500" fill="${d.band}" ${I}/>${bell(8, 52)}${bell(92, 52)}${bell(67, 12)}</svg>`;
  }
  /* Picture of a jester for menus. Rendered from the real model and kept until that jester changes. */
  B.pic = (i, mood) => {
    const j = who[i]; if (!W.scene) return drawn(j);
    const p = pics[i] || (pics[i] = {}), m = mood === 'happy' ? 'happy' : 'idle';
    return `<img class="face" alt="" src="${p[m] || (p[m] = W.scene.jesterPic(j, m, 192))}">`;
  };
  /* The same for someone who isn't in the booth, such as a friend. Pictures are kept with the photo they were made from. */
  const kept = new Map();
  B.picOf = (j, mood) => {
    if (!W.scene) return drawn(j);
    const m = mood === 'happy' ? 'happy' : 'idle', k = [j.hat, m, j.color, j.src].join(); let p = kept.get(k);
    if (p) return `<img class="face" alt="" src="${p}">`;
    if (j.src && !j.face) { const o = Object.assign({}, j); load(j.src).then(im => { if (im) { o.face = im; const s = W.scene.jesterPic(o, m, 192); if (kept.size > 60) kept.clear(); kept.set(k, s); document.querySelectorAll('img[data-wait]').forEach(e => { if (e.dataset.wait === k) { e.src = s; e.removeAttribute('data-wait'); } }); } }); return `<img class="face" alt="" data-wait="${esc(k)}" src="${W.scene.jesterPic(Object.assign({}, j, { src: null, face: null }), m, 192)}">`; }
    p = W.scene.jesterPic(j, m, 192); if (kept.size > 60) kept.clear(); kept.set(k, p); return `<img class="face" alt="" src="${p}">`;
  };
  A.me = mood => B.pic(0, mood);

  function crop(size) { // the circle inside the guide, with a soft edge
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = size; paint(x, size, size / 2);
    x.globalCompositeOperation = 'destination-in'; const g = x.createRadialGradient(size / 2, size / 2, size * 0.4, size / 2, size / 2, size / 2); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
  }
  function paint(x, size, circ) {
    const k = circ / CIRC, s = CIRC * 2 / Math.min(ed.im.width, ed.im.height) * ed.z * k;
    x.save(); x.clearRect(0, 0, size, size); x.imageSmoothingQuality = 'high'; x.translate(size / 2 + ed.x * k, size / 2 + ed.y * k); x.rotate(ed.r * Math.PI / 180); x.scale(s, s); x.drawImage(ed.im, -ed.im.width / 2, -ed.im.height / 2); x.restore();
  }
  function redraw() {
    const cv = $('boothCrop'); if (!cv || !ed) return;
    const x = cv.getContext('2d'), c = VIEW / 2; x.save(); x.scale(cv.width / VIEW, cv.width / VIEW); paint(x, VIEW, CIRC);
    x.fillStyle = '#160a26c0'; x.beginPath(); x.rect(0, 0, VIEW, VIEW); x.moveTo(c + CIRC, c); x.arc(c, c, CIRC, 0, Math.PI * 2); x.fill('evenodd'); x.strokeStyle = '#ffd879'; x.lineWidth = 4; x.beginPath(); x.arc(c, c, CIRC, 0, 7); x.stroke();
    x.setLineDash([6, 6]); x.strokeStyle = '#ffffffb0'; x.lineWidth = 2; x.beginPath(); x.moveTo(c - CIRC, c - 14); x.lineTo(c + CIRC, c - 14); x.stroke(); x.restore();
    clearTimeout(timer); timer = setTimeout(preview, 140);
  }
  const preview = () => { const el = $('boothPic'); if (!el) return; const j = Object.assign({}, who[at], ed ? { face: crop(256) } : {}); el.innerHTML = W.scene ? `<img alt="${at ? esc(who[at].name) : 'Your jester'}" src="${W.scene.jesterPic(j, 'idle', 360)}">` : drawn(ed ? Object.assign(j, { src: j.face.toDataURL() }) : j); };

  function draw() {
    const j = who[at], mine = at === 0;
    D.open(`<h2>Jester booth</h2>
      <div class="tokens" role="group" aria-label="Pick a jester">${who.map((o, i) => `<button class="token lit" data-booth="who" data-i="${i}" aria-pressed="${i === at}" aria-label="${i ? esc(o.name) : 'Your jester'}">${B.pic(i)}<span>${esc(o.name)}</span></button>`).join('')}</div>
      <div class="booth"><div id="boothPic"></div><div class="booth-side">
      ${ed ? `<p>Drag to line up the face, with the eyes on the dotted line.</p><canvas id="boothCrop" width="600" height="600" aria-label="Photo position"></canvas>
        <label class="slide"><span>Zoom</span><input type="range" id="boothZ" min="0.4" max="5" step="0.01" value="${ed.z}"></label><label class="slide"><span>Turn</span><input type="range" id="boothR" min="-180" max="180" step="1" value="${ed.r}"></label>
        <div class="row"><button class="primary" data-booth="use">Use this face</button><button data-booth="drop">Cancel</button></div>`
        : `${mine ? '<p>This is your own jester. Change its face or hat and you play as it. It sits by your cards and reacts to everything that happens to you.</p>' : `<div class="opt"><label for="boothName">Name</label><input type="text" id="boothName" maxlength="12" value="${esc(j.name)}"></div>`}
        <div class="row left"><button class="primary" data-booth="photo">${j.src ? 'Change photo' : 'Add a face photo'}</button>${j.src ? '<button data-booth="clear">Remove photo</button>' : ''}</div>
        <h3>Hat</h3><div class="hats" role="group" aria-label="Hat">${W.HATS.map(h => `<button data-booth="hat" data-id="${h.id}" aria-pressed="${h.id === j.hat}"><i style="background:linear-gradient(100deg,${h.pattern === 'flame' ? '#ffd23b,#ff5a1e 50%,#1a1a1a 51%' : h.pattern === 'checker' ? '#151515 50%,#eee 51%' : `${h.horns[0]} 50%,${h.horns[1]} 51%`})"></i>${h.name}</button>`).join('')}</div>`}
      <p class="fine" role="status">${note || 'Photos stay in this browser. Friends only see yours if you switch that on when you play together.'}</p></div></div>
      <input type="file" id="boothFile" accept="image/*" hidden><div class="row"><button class="${ed ? '' : 'primary'}" data-dlg="close">Done</button></div>`, 'boothbox');
    note = ''; preview(); redraw();
  }
  function commit() { save(); delete pics[at]; if (changed) changed(at); }
  async function take(file) {
    if (!file) return;
    const url = URL.createObjectURL(file), im = await load(url); URL.revokeObjectURL(url);
    if (!$('boothFile')) return; // the booth was closed while the photo was loading
    if (!im || !im.width) { note = 'That file couldn’t be opened as a picture. Try a JPG or PNG.'; return draw(); }
    const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    ed = { im: c, x: 0, y: 0, z: 1, r: 0 }; draw();
  }
  B.open = (i, onChange) => { at = i || 0; ed = null; changed = onChange; draw(); };

  const box = $('dlg');
  box.addEventListener('close', () => { ed = null; });
  box.addEventListener('click', async e => {
    const b = e.target.closest('[data-booth]'); if (!b) return; const j = who[at], a = b.dataset.booth;
    if (a === 'who') { at = +b.dataset.i; ed = null; draw(); box.querySelector(`[data-i="${at}"]`).focus(); }
    else if (a === 'photo') $('boothFile').click();
    else if (a === 'clear') { j.face = j.src = null; commit(); draw(); }
    else if (a === 'hat') { j.hat = b.dataset.id; commit(); draw(); box.querySelector(`[data-id="${j.hat}"]`).focus(); }
    else if (a === 'drop') { ed = null; draw(); }
    else if (a === 'use') { const c = crop(SIZE); j.face = c; j.src = c.toDataURL('image/webp', 0.9); ed = null; commit(); W.sound.play('jackpot'); draw(); }
  });
  box.addEventListener('change', e => { if (e.target.id === 'boothFile') take(e.target.files[0]); else if (e.target.id === 'boothName') { who[at].name = e.target.value.trim().slice(0, 12) || W.JESTERS[at].name; commit(); draw(); } });
  box.addEventListener('input', e => { if (!ed) return; if (e.target.id === 'boothZ') ed.z = +e.target.value; else if (e.target.id === 'boothR') ed.r = +e.target.value; else return; redraw(); });
  /* One finger or the mouse moves the photo, two fingers zoom and turn it, the wheel zooms. */
  const pts = new Map(); let grip = null;
  const hold = () => { const p = [...pts.values()]; grip = p.length > 1 ? { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, a: Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x), z: ed.z, r: ed.r } : null; };
  const setZ = z => { ed.z = Math.max(0.4, Math.min(5, z)); $('boothZ').value = ed.z; };
  box.addEventListener('pointerdown', e => { if (e.target.id !== 'boothCrop' || !ed) return; e.target.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); hold(); });
  box.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p || !ed) return; const k = VIEW / $('boothCrop').getBoundingClientRect().width / pts.size;
    ed.x += (e.clientX - p.x) * k; ed.y += (e.clientY - p.y) * k; p.x = e.clientX; p.y = e.clientY;
    if (grip) { const q = [...pts.values()]; setZ(grip.z * Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y) / grip.d); let r = grip.r + (Math.atan2(q[1].y - q[0].y, q[1].x - q[0].x) - grip.a) * 180 / Math.PI; ed.r = ((r + 540) % 360) - 180; $('boothR').value = ed.r; }
    redraw();
  });
  for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, e => { if (pts.delete(e.pointerId) && ed) hold(); });
  box.addEventListener('wheel', e => { if (e.target.id !== 'boothCrop' || !ed) return; e.preventDefault(); setZ(ed.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); redraw(); }, { passive: false });
  box.addEventListener('dragover', e => { if ($('boothFile')) e.preventDefault(); });
  box.addEventListener('drop', e => { if ($('boothFile')) { e.preventDefault(); take(e.dataTransfer.files[0]); } });
})(globalThis);
