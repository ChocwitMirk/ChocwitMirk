// The personal notebook. Pages are vectors and text in a 1000 x 1150 space, so they look the
// same on every screen and one page can be sent on its own when a rival peeks.
// Pages stay on this device. main.js sends snapshot() only when the match host asks.
const W = 1000, H = 1150, MAX_PAGES = 12;
export const INKS = ['#42392d', '#a3322b', '#2c5a8a', '#3c7a46'];
const blank = () => ({ text: '', strokes: [], labels: [], photos: [] });
const images = new Map();
function image(src, done) { let i = images.get(src); if (!i) { i = new Image(); i.src = src; images.set(src, i); if (images.size > 60) images.delete(images.keys().next().value); } if (!i.complete) i.addEventListener('load', done, { once: true }); return i; }

export function drawPage(canvas, page, redraw = () => drawPage(canvas, page)) {
  const c = canvas.getContext('2d'), k = canvas.width / W; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.scale(k, k);
  for (const p of page.photos) {
    const h = p.w * 0.75, i = image(p.src, redraw); c.save(); c.shadowColor = '#0006'; c.shadowBlur = 14; c.shadowOffsetY = 5; c.fillStyle = '#fbf6e8'; c.fillRect(p.x, p.y, p.w, h + p.w * 0.16); c.restore();
    const b = p.w * 0.05; if (i.complete && i.naturalWidth) c.drawImage(i, p.x + b, p.y + b, p.w - 2 * b, h - b); else { c.fillStyle = '#777'; c.fillRect(p.x + b, p.y + b, p.w - 2 * b, h - b); }
    c.fillStyle = '#42392d'; c.font = `${p.w * 0.075}px Georgia,serif`; c.textAlign = 'center'; c.fillText(p.cap || '', p.x + p.w / 2, p.y + h + p.w * 0.095, p.w - b * 2);
  }
  // Ink has its own layer so the eraser never cuts through photographs.
  const ink = drawPage.ink ||= document.createElement('canvas'); if (ink.width !== canvas.width || ink.height !== canvas.height) { ink.width = canvas.width; ink.height = canvas.height; }
  const d = ink.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.clearRect(0, 0, ink.width, ink.height); d.scale(k, k); d.lineCap = d.lineJoin = 'round';
  for (const s of page.strokes) { d.globalCompositeOperation = s.e ? 'destination-out' : 'source-over'; d.strokeStyle = s.c; d.lineWidth = s.w; d.beginPath(); const p = s.p; d.moveTo(p[0], p[1]); if (p.length < 4) d.lineTo(p[0] + 0.1, p[1]); for (let i = 2; i < p.length; i += 2) d.lineTo(p[i], p[i + 1]); d.stroke(); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(ink, 0, 0); c.scale(k, k); c.textAlign = 'left'; c.fillStyle = '#2f3f66'; c.font = 'italic bold 44px Georgia,serif'; for (const l of page.labels) c.fillText(l.t, l.x, l.y, W - l.x - 10);
}

export class Notebook {
  constructor(key) {
    this.key = 'wddi.notebook.1.' + key; this.cur = 0; this.pages = [blank()]; this.tool = 'type'; this.ink = INKS[0]; this.size = 6;
    try { const d = JSON.parse(localStorage.getItem(this.key)); if (Array.isArray(d?.pages) && d.pages.length) { this.pages = d.pages.map(p => ({ ...blank(), ...p })); this.cur = Math.min(d.cur | 0, d.pages.length - 1); } } catch { /* storage is off: the notebook still works for this visit */ }
  }
  get page() { return this.pages[this.cur]; }
  snapshot() { return JSON.parse(JSON.stringify(this.page)); }
  save() { clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 400); }
  flush() { clearTimeout(this.timer); try { localStorage.setItem(this.key, JSON.stringify({ pages: this.pages, cur: this.cur })); this.saved = true; } catch { this.saved = false; } }
  addPhoto(photo) {
    let p = this.page; if (p.photos.length >= 6) { if (this.pages.length >= MAX_PAGES) return false; this.pages.push(blank()); this.cur = this.pages.length - 1; p = this.page; }
    const n = p.photos.length; p.photos.push({ x: 60 + (n % 2) * 470, y: 330 + Math.floor(n / 2) * 270, w: 320, ...photo }); this.save(); return true;
  }
  addPage(page) { if (this.pages.length >= MAX_PAGES) return false; this.pages.push({ ...blank(), ...page }); this.cur = this.pages.length - 1; this.save(); return true; }

  open(root, { photos, onTool = () => {} }) {
    const tools = [['type', 'Type'], ['pen', 'Pen'], ['eraser', 'Eraser'], ['label', 'Place text'], ['move', 'Move']];
    root.innerHTML = `<div class="nb"><div class="nbbar">${tools.map(([k, n]) => `<button data-tool="${k}">${n}</button>`).join('')}<button id="nbPhoto">Add photo</button></div>
      <div class="nbbar small"><span class="inks">${INKS.map(c => `<button class="ink" data-ink="${c}" style="--c:${c}" aria-label="Ink colour"></button>`).join('')}<button class="ink wide" data-size="6" aria-label="Thin pen">•</button><button class="ink wide" data-size="15" aria-label="Thick pen">⬤</button></span><button id="nbUndo">Undo</button><button id="nbClear">Clear page</button></div>
      <div id="nbPhotos" class="photos" hidden></div>
      <div class="paper"><textarea id="notes" maxlength="4000" spellcheck="false" placeholder="Write your own notes, theories or secret codes…"></textarea><canvas id="draw" width="1000" height="1150"></canvas><form id="nbLabel" hidden><input id="nbLabelText" maxlength="120" placeholder="Text to place" autocomplete="off"><button class="primary">Place</button></form></div>
      <div class="nbbar pager"><button id="nbPrev" aria-label="Previous page">◀</button><b id="nbNo"></b><button id="nbNext" aria-label="Next page">▶</button><button id="nbNew">New page</button><button id="nbDel">Remove page</button></div></div>`;
    const $ = s => root.querySelector(s), ta = $('#notes'), cv = $('#draw'), form = $('#nbLabel'); let raf = 0, spot = null, grab = null, stroke = null, armed = null;
    const paint = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (cv.isConnected) drawPage(cv, this.page, paint); }); };
    const show = () => { ta.value = this.page.text; $('#nbNo').textContent = `Page ${this.cur + 1} of ${this.pages.length}`; $('#nbPrev').disabled = !this.cur; $('#nbNext').disabled = this.cur === this.pages.length - 1; $('#nbNew').disabled = this.pages.length >= MAX_PAGES; form.hidden = true; disarm(); paint(); };
    const setTool = t => { this.tool = t; root.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === t)); cv.style.pointerEvents = t === 'type' ? 'none' : 'auto'; cv.style.cursor = t === 'move' ? 'grab' : 'crosshair'; form.hidden = true; root.querySelectorAll('.ink').forEach(b => b.classList.toggle('active', b.dataset.ink === this.ink || +b.dataset.size === this.size)); };
    // Destructive buttons ask for a second press instead of a browser dialog.
    const disarm = () => { armed = null; $('#nbClear').textContent = 'Clear page'; $('#nbDel').textContent = 'Remove page'; };
    const twice = (b, fn) => { if (armed === b) { disarm(); fn(); } else { disarm(); armed = b; b.textContent = 'Press again'; } };
    const keep = () => { this.undo = { page: this.page, data: JSON.stringify([this.page.strokes, this.page.labels, this.page.photos, this.page.text]) }; (this.undos ||= []).push(this.undo); if (this.undos.length > 30) this.undos.shift(); };
    const at = e => { const b = cv.getBoundingClientRect(); return [Math.round((e.clientX - b.left) * W / b.width), Math.round((e.clientY - b.top) * H / b.height)]; };
    root.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => setTool(b.dataset.tool));
    root.querySelectorAll('[data-ink]').forEach(b => b.onclick = () => { this.ink = b.dataset.ink; setTool('pen'); }); root.querySelectorAll('[data-size]').forEach(b => b.onclick = () => { this.size = +b.dataset.size; setTool('pen'); });
    ta.oninput = () => { this.page.text = ta.value; this.save(); };
    $('#nbPrev').onclick = () => { this.cur--; this.save(); show(); onTool(); }; $('#nbNext').onclick = () => { this.cur++; this.save(); show(); onTool(); };
    $('#nbNew').onclick = () => { this.pages.splice(this.cur + 1, 0, blank()); this.cur++; this.save(); show(); onTool(); };
    $('#nbDel').onclick = e => twice(e.currentTarget, () => { this.pages.splice(this.cur, 1); if (!this.pages.length) this.pages.push(blank()); this.cur = Math.min(this.cur, this.pages.length - 1); this.save(); show(); });
    $('#nbClear').onclick = e => twice(e.currentTarget, () => { keep(); Object.assign(this.page, blank()); this.save(); show(); });
    $('#nbUndo').onclick = () => { const u = this.undos?.findLast(o => o.page === this.page); if (!u) return; this.undos.splice(this.undos.lastIndexOf(u), 1); [this.page.strokes, this.page.labels, this.page.photos, this.page.text] = JSON.parse(u.data); this.save(); show(); };
    $('#nbPhoto').onclick = () => { const box = $('#nbPhotos'), list = photos(); box.hidden = !box.hidden; box.replaceChildren(...(list.length ? list.map(p => { const b = document.createElement('button'), i = new Image(), s = document.createElement('span'); i.src = p.src; s.textContent = p.cap; b.append(i, s); b.onclick = () => { keep(); this.addPhoto(p); box.hidden = true; setTool('move'); show(); }; return b; }) : [document.createTextNode('Photographs appear here when you find evidence, or when you press the camera button in the manor.')])); };
    cv.onpointerdown = e => {
      e.preventDefault(); cv.setPointerCapture(e.pointerId); const [x, y] = at(e);
      if (this.tool === 'pen' || this.tool === 'eraser') { keep(); stroke = { c: this.ink, w: this.tool === 'eraser' ? 46 : this.size, e: this.tool === 'eraser' ? 1 : 0, p: [x, y] }; this.page.strokes.push(stroke); paint(); }
      else if (this.tool === 'label') { spot = [x, y]; form.hidden = false; form.style.top = Math.min(86, y / H * 100) + '%'; $('#nbLabelText').value = ''; setTimeout(() => $('#nbLabelText').focus(), 0); }
      else if (this.tool === 'move') { const P = this.page, l = P.labels.findLast(l => x > l.x - 20 && x < l.x + l.t.length * 23 + 20 && y > l.y - 55 && y < l.y + 25), p = l || P.photos.findLast(p => x > p.x && x < p.x + p.w && y > p.y && y < p.y + p.w * 0.91); if (p) { keep(); grab = { p, dx: x - p.x, dy: y - p.y }; if (!l) { P.photos.splice(P.photos.indexOf(p), 1); P.photos.push(p); } } }
    };
    cv.onpointermove = e => { if (stroke) { for (const q of e.getCoalescedEvents?.() || [e]) { const [x, y] = at(q), p = stroke.p; if (Math.hypot(x - p.at(-2), y - p.at(-1)) > 3) p.push(x, y); } paint(); } else if (grab) { const [x, y] = at(e); grab.p.x = Math.max(-60, Math.min(W - 60, x - grab.dx)); grab.p.y = Math.max(-40, Math.min(H - 40, y - grab.dy)); paint(); } };
    cv.onpointerup = cv.onpointercancel = () => { if (stroke || grab) this.save(); stroke = grab = null; };
    form.onsubmit = e => { e.preventDefault(); const t = $('#nbLabelText').value.trim(); if (t && spot) { keep(); this.page.labels.push({ x: spot[0], y: spot[1], t }); this.save(); paint(); } form.hidden = true; };
    setTool(this.tool); show();
  }
}
// Read-only copy for a peek.
export function showPage(root, page) {
  const box = document.createElement('div'); box.className = 'paper'; const t = document.createElement('div'); t.className = 'typed'; t.textContent = page.text; const c = document.createElement('canvas'); c.width = 1000; c.height = 1150; c.style.pointerEvents = 'none'; box.append(t, c); root.append(box); drawPage(c, page);
}

// A smaller copy of a page for a slow connection: little photographs and fewer points per pen line.
export async function lighten(page) {
  const photos = await Promise.all(page.photos.slice(0, 3).map(async p => { try { const i = new Image(); i.src = p.src; await i.decode(); const c = document.createElement('canvas'); c.width = 150; c.height = 112; c.getContext('2d').drawImage(i, 0, 0, 150, 112); return { ...p, src: c.toDataURL('image/jpeg', 0.55) }; } catch { return null; } }));
  const total = page.strokes.reduce((n, s) => n + s.p.length / 2, 0), every = Math.max(1, Math.ceil(total / 1500));
  return { ...page, photos: photos.filter(Boolean), strokes: page.strokes.map(s => ({ ...s, p: s.p.filter((_, i) => { const k = i >> 1; return k % every === 0 || k === (s.p.length >> 1) - 1; }).map(Math.round) })) };
}
