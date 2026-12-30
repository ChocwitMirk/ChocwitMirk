/* GCA V1 story campaign runtime. Free roam only. Does not run in matches. */
(function (root) {
  const SAVE_KEY = 'gca-campaign-v1';
  const SAVE_VER = 1;
  const MISSIONS = root.GCA_CAMPAIGN_MISSIONS || [];
  const COMPANIONS = root.GCA_CAMPAIGN_COMPANIONS || [];
  const byId = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));

  const S = {
    ready: false,
    lab: null,
    save: null,
    sites: {},
    markers: {},
    npcs: {},
    props: [],
    dlg: null,
    journalTab: 'story',
    last: 0,
    built: false,
    fade: 0,
    survive: { thirst: 1, hunger: 1, on: false },
    startPos: null,
    driveFrom: null,
    walked: 0,
    lastPos: null,
    cine: false,
    offered: false,
  };

  const $ = (id) => document.getElementById(id);
  const lab = () => S.lab || (S.lab = root.__lab);
  const inMatch = () => !!(root.gcaBR && root.gcaBR.on);
  const atHome = () => !!(root.gcaHome && root.gcaHome.on);
  const playing = () => {
    const L = lab();
    return !!(L && L.hud && L.hud.started && L.world && L.ctrl && !atHome() && !inMatch() && !(L.menu && L.menu.open));
  };

  function fresh() {
    return {
      v: SAVE_VER,
      started: false,
      act: 1,
      mission: null,
      obj: 0,
      completed: [],
      flags: {},
      companions: [],
      reputation: { citizens: 0, police: 0, crews: 0, sable: 0 },
      history: [],
      checkpoint: null,
      world: {},
      optionalDone: [],
    };
  }

  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (raw && raw.v === SAVE_VER) return Object.assign(fresh(), raw);
    } catch (_) {}
    return fresh();
  }

  function writeSave() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S.save)); } catch (_) {}
  }

  function toast(msg, t) {
    try { lab().hud.toast(msg, t || 3); } catch (_) {}
  }

  function waterY() {
    try {
      const w = lab().world;
      if (w && w.waterLevel != null && Number.isFinite(w.waterLevel)) return w.waterLevel;
    } catch (_) {}
    return 0;
  }

  function isDry(x, z, y) {
    if (y == null || !Number.isFinite(y)) return false;
    if (y < waterY() + 1.15) return false;
    try { if (lab().world.isDeepWater && lab().world.isDeepWater(x, z)) return false; } catch (_) {}
    return true;
  }

  function findWild(P) {
    const cands = [[1270, -540], [1260, -520], [1280, -560], [1200, -500], [P.x - 40, P.z - 280], [P.x + 60, P.z - 300], [P.x - 160, P.z - 220]];
    for (const [x, z] of cands) {
      const y = ground(x, z, P.y);
      if (isDry(x, z, y) && Math.hypot(x - P.x, z - P.z) > 110) return { x, y, z };
    }
    let best = null, far = -1;
    for (let r = 140; r <= 520; r += 20) {
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * Math.PI * 2;
        const x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, y = ground(x, z, P.y);
        if (!isDry(x, z, y)) continue;
        if (r > far) { far = r; best = { x, y, z }; }
      }
    }
    return best || findDry(P.x + 80, P.z - 80, P.y);
  }

  function findDry(preferX, preferZ, hint) {
    const tries = [[preferX, preferZ]];
    for (let r = 16; r <= 420; r += 18) {
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2 + r * 0.07;
        tries.push([preferX + Math.sin(a) * r, preferZ + Math.cos(a) * r]);
      }
    }
    for (const [x, z] of tries) {
      const y = ground(x, z, hint || 20);
      if (isDry(x, z, y)) return { x, y, z };
    }
    return { x: preferX, y: ground(preferX, preferZ, hint || 20), z: preferZ };
  }

  function ground(x, z, hint) {
    const L = lab();
    try {
      const y = L.cityPedestrians && L.cityPedestrians.safe(x, z, (hint || 8) + 4);
      if (y != null && Number.isFinite(y)) return y;
    } catch (_) {}
    try {
      const h = L.world.terrainHeight(x, z);
      if (Number.isFinite(h)) return h;
    } catch (_) {}
    try {
      const s = L.world.surfaceAt(x, z, 80);
      if (s && Number.isFinite(s.h)) return s.h;
    } catch (_) {}
    return hint || 2;
  }

  function playerPos() {
    const L = lab();
    const d = L.vehicles && L.vehicles.driving;
    if (d) return { x: d.x, y: d.y, z: d.z };
    return { x: L.ctrl.pos.x, y: L.ctrl.pos.y, z: L.ctrl.pos.z };
  }

  function teleport(x, z, facing) {
    const L = lab();
    const y = ground(x, z, L.ctrl.pos.y);
    try { if (L.vehicles.driving) L.vehicles.exit(true); } catch (_) {}
    try {
      L.ctrl.reset({ x, y: y + 0.08, z }, facing || 0);
      if (L.rig) { L.rig.yaw = facing || 0; L.rig.pivotInit = false; }
    } catch (_) {}
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.z - b.z);
  }

  function mission() {
    return S.save && S.save.mission ? byId[S.save.mission] : null;
  }

  function objNow() {
    const m = mission();
    if (!m || m.stub) return null;
    return m.objectives[S.save.obj] || null;
  }

  function done(id) {
    return S.save.completed.includes(id) || S.save.optionalDone.includes(id);
  }

  function prereqOk(m) {
    return (m.prerequisites || []).every((id) => S.save.completed.includes(id) || (byId[id] && byId[id].optional && S.save.optionalDone.includes(id)) || S.save.completed.includes(id));
  }

  function ensureUi() {
    if ($('gca-camp-hud')) return;
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'campaign/campaign.css';
    document.head.appendChild(css);

    const hud = document.createElement('div');
    hud.id = 'gca-camp-hud';
    hud.hidden = true;
    document.body.appendChild(hud);

    const btn = document.createElement('button');
    btn.id = 'gca-camp-journal-btn';
    btn.type = 'button';
    btn.textContent = 'Journal (J)';
    btn.hidden = true;
    btn.onclick = () => toggleJournal(true);
    document.body.appendChild(btn);

    const journal = document.createElement('div');
    journal.id = 'gca-camp-journal';
    journal.hidden = true;
    journal.innerHTML = '<div class="card" id="gca-camp-journal-card"></div>';
    journal.addEventListener('click', (e) => { if (e.target === journal) toggleJournal(false); });
    document.body.appendChild(journal);

    const dlg = document.createElement('div');
    dlg.id = 'gca-camp-dlg';
    dlg.hidden = true;
    document.body.appendChild(dlg);

    const cine = document.createElement('div');
    cine.id = 'gca-camp-cine';
    cine.hidden = true;
    cine.innerHTML = '<i class="top"></i><i class="bot"></i>';
    document.body.appendChild(cine);

    const surv = document.createElement('div');
    surv.id = 'gca-camp-survive';
    surv.hidden = true;
    document.body.appendChild(surv);

    const fade = document.createElement('div');
    fade.id = 'gca-camp-fade';
    document.body.appendChild(fade);

    root.addEventListener('keydown', (e) => {
      if (e.repeat || /INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return;
      if (!playing()) return;
      if (e.code === 'KeyJ') { e.preventDefault(); toggleJournal($('gca-camp-journal').hidden); }
      if (e.code === 'Escape' && !$('gca-camp-journal').hidden) { toggleJournal(false); }
      if ((e.code === 'Enter' || e.code === 'Space') && S.dlg && !S.dlg.choices) { e.preventDefault(); advanceDlg(); }
    });
  }

  function toggleJournal(on) {
    const el = $('gca-camp-journal');
    if (!el) return;
    el.hidden = !on;
    if (on) renderJournal();
  }

  function renderJournal() {
    const card = $('gca-camp-journal-card');
    if (!card) return;
    const tab = S.journalTab;
    const m = mission();
    const o = objNow();
    const story = MISSIONS.filter((x) => !x.optional).map((x) => {
      const state = done(x.id) ? 'Done' : (S.save.mission === x.id ? 'Active' : (x.stub ? 'Later' : (prereqOk(x) ? 'Open' : 'Locked')));
      return `<div class="row"><b>${x.title}</b> <span class="muted">· Act ${x.act} · ${state}</span><div class="muted">${x.summary}</div></div>`;
    }).join('');
    const sides = MISSIONS.filter((x) => x.optional).map((x) => {
      const state = S.save.optionalDone.includes(x.id) ? 'Done' : (prereqOk(x) ? 'Open' : 'Locked');
      return `<div class="row"><b>${x.title}</b> <span class="muted">· ${state}</span><div class="muted">${x.summary}</div></div>`;
    }).join('');
    const crew = COMPANIONS.map((c) => {
      const met = S.save.companions.includes(c.id);
      return `<div class="row"><b>${met ? c.name : 'Unknown contact'}</b> <span class="muted">· ${c.role}</span><div class="muted">${met ? c.personality : 'Not met yet.'}</div></div>`;
    }).join('');
    const hist = (S.save.history || []).slice().reverse().map((h) => `<div class="row"><b>${h.title}</b><div class="muted">${h.note || ''}</div></div>`).join('') || '<div class="muted">No entries yet.</div>';
    card.innerHTML = `
      <h2>Journal</h2>
      <div class="tabs">
        <button type="button" data-tab="story" class="${tab === 'story' ? 'on' : ''}">Story</button>
        <button type="button" data-tab="crew" class="${tab === 'crew' ? 'on' : ''}">Contacts</button>
        <button type="button" data-tab="log" class="${tab === 'log' ? 'on' : ''}">Log</button>
        <button type="button" class="close">Close</button>
      </div>
      ${tab === 'story' ? `<h3>Current</h3><div class="row"><b>${m ? m.title : (S.save.world.act1Done ? 'Act 1 complete' : 'No active job')}</b><div class="muted">${o ? o.text : (S.save.world.act1Done ? 'The city is still open. Later chapters are listed below.' : 'Walk the marker when one appears.')}</div></div><h3>Chapters</h3>${story}<h3>Side work</h3>${sides}` : ''}
      ${tab === 'crew' ? `<h3>People</h3>${crew}` : ''}
      ${tab === 'log' ? `<h3>What happened</h3>${hist}` : ''}
    `;
    card.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { S.journalTab = b.dataset.tab; renderJournal(); }; });
    const close = card.querySelector('.close');
    if (close) close.onclick = () => toggleJournal(false);
  }

  function showHud() {
    const hud = $('gca-camp-hud');
    const btn = $('gca-camp-journal-btn');
    if (!hud || !btn) return;
    const show = playing() && S.save && S.save.started;
    btn.hidden = !show;
    const m = mission();
    const o = objNow();
    if (!show || !m || m.stub || !o) { hud.hidden = true; return; }
    hud.hidden = false;
    hud.innerHTML = `<small>Story · ${m.title}</small>${o.text}`;
  }

  function setCine(on) {
    S.cine = !!on;
    const el = $('gca-camp-cine');
    if (el) el.hidden = !on;
  }

  function fadeTo(on) {
    const el = $('gca-camp-fade');
    if (!el) return;
    el.style.opacity = on ? '1' : '0';
    el.style.pointerEvents = on ? 'auto' : 'none';
  }

  function openDlg(lines, choices, onDone) {
    S.dlg = { lines: lines.slice(), i: 0, choices: choices || null, onDone: onDone || null };
    setCine(true);
    paintDlg();
  }

  function paintDlg() {
    const el = $('gca-camp-dlg');
    if (!el || !S.dlg) { if (el) el.hidden = true; return; }
    const line = S.dlg.lines[S.dlg.i];
    el.hidden = false;
    if (!line && S.dlg.choices) {
      el.innerHTML = `<div class="who">Your answer</div><div>Victor is waiting.</div><div class="choices">${S.dlg.choices.map((c) => `<button type="button" data-ch="${c.id}">${c.label}</button>`).join('')}</div>`;
      el.querySelectorAll('[data-ch]').forEach((b) => { b.onclick = () => pickChoice(b.dataset.ch); });
      return;
    }
    if (!line) { closeDlg(); return; }
    const last = S.dlg.i >= S.dlg.lines.length - 1 && !S.dlg.choices;
    el.innerHTML = `<div class="who">${line.who}</div><div>${line.text}</div><div class="choices"><button type="button" id="gca-camp-next">${last ? 'Done' : 'Continue'}</button></div>`;
    const n = $('gca-camp-next');
    if (n) n.onclick = () => advanceDlg();
  }

  function advanceDlg() {
    if (!S.dlg) return;
    S.dlg.i += 1;
    if (S.dlg.i >= S.dlg.lines.length && !S.dlg.choices) closeDlg();
    else paintDlg();
  }

  function closeDlg() {
    const doneFn = S.dlg && S.dlg.onDone;
    S.dlg = null;
    const el = $('gca-camp-dlg');
    if (el) el.hidden = true;
    setCine(false);
    if (doneFn) doneFn();
  }

  function pickChoice(id) {
    const m = mission();
    if (!m) return;
    if (id === 'refuse') {
      S.dlg = { lines: (m.dialogue.refuse || []).slice(), i: 0, choices: null, onDone: () => finishObjective() };
      paintDlg();
      return;
    }
    S.dlg = { lines: (m.dialogue.hearMore || []).slice(), i: 0, choices: m.choices, onDone: null };
    S.dlg.i = 0;
    paintDlg();
    toast('He is still waiting on an answer.', 2.4);
  }

  function textSprite(text, col) {
    const L = lab();
    const THREE = L.THREE;
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 128;
    const c = cv.getContext('2d');
    c.font = 'bold 54px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 10;
    c.strokeStyle = '#102030';
    c.strokeText(text, 128, 68);
    c.fillStyle = col || '#9fd4ff';
    c.fillText(text, 128, 68);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    s.scale.set(2.2, 1.1, 1);
    s.renderOrder = 999;
    return s;
  }

  function makeMarker(site, label) {
    const L = lab();
    const THREE = L.THREE;
    const p = S.sites[site];
    if (!p) return null;
    const g = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 28, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x4dabf7, transparent: true, opacity: 0.28, depthWrite: false })
    );
    beam.position.y = 14;
    g.add(beam);
    const tag = textSprite(label || '◆', '#9fd4ff');
    tag.position.y = 2.8;
    g.add(tag);
    g.position.set(p.x, p.y, p.z);
    L.scene.add(g);
    return g;
  }

  function clearMarker(id) {
    const g = S.markers[id];
    if (!g) return;
    try { g.removeFromParent(); } catch (_) {}
    delete S.markers[id];
  }

  function clearAllMarkers() {
    Object.keys(S.markers).forEach(clearMarker);
  }

  function spawnNpc(def) {
    if (S.npcs[def.id]) return S.npcs[def.id];
    const L = lab();
    const site = S.sites[def.site];
    if (!site) return null;
    let fig = null;
    try {
      if (root.gcaPolice && root.gcaPolice.prepareFigure) root.gcaPolice.prepareFigure();
      fig = root.gcaTown && root.gcaTown.figure(site.x, site.y, site.z, site.yaw || 0, def.look || {});
    } catch (_) { fig = null; }
    if (!fig) return null;
    fig.campId = def.id;
    fig.campName = def.name;
    S.npcs[def.id] = fig;
    return fig;
  }

  function dropNpc(id) {
    const p = S.npcs[id];
    if (!p) return;
    try { root.gcaPolice.removeFigure(p); } catch (_) {}
    delete S.npcs[id];
  }

  function addProp(mesh, x, y, z) {
    mesh.position.set(x, y, z);
    lab().scene.add(mesh);
    S.props.push(mesh);
    return mesh;
  }

  function boxMesh(w, h, d, color) {
    const THREE = lab().THREE;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.82 }));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function resolveSites() {
    const L = lab();
    const P = playerPos();
    S.startPos = S.startPos || { x: P.x, y: P.y, z: P.z };

    const tryLot = (x, z, hx, hz) => {
      try {
        if (root.gcaTown && root.gcaTown.findLot) {
          const lot = root.gcaTown.findLot(x, z, hx || 6, hz || 6, 8, 180);
          if (lot) return lot;
        }
      } catch (_) {}
      return { x, y: ground(x, z, P.y), z };
    };

    const records = tryLot(P.x + 28, P.z + 18, 5, 5);
    records.yaw = Math.atan2(P.x - records.x, P.z - records.z);
    S.sites.records = records;
    S.sites.terminal = { x: records.x + 1.6, y: records.y, z: records.z + 0.4 };
    S.sites.camera = { x: records.x - 1.8, y: records.y, z: records.z + 1.1 };

    const res = tryLot(P.x - 90, P.z + 70, 10, 10);
    res.yaw = 0.4;
    S.sites.reservoir = res;
    S.sites.water = { x: res.x + 0.6, y: res.y, z: res.z + 1.8 };

    S.sites.city = { x: P.x, y: P.y, z: P.z };

    const crew = tryLot(P.x - 36, P.z + 22, 4, 4);
    crew.yaw = 1.2;
    S.sites.crew = crew;

    const wild = findWild(P);
    S.sites.wild = wild;
    const wet = findDry(wild.x + 8, wild.z + 4, wild.y);
    const food = findDry(wild.x - 6, wild.z + 5, wild.y);
    const hut = findDry(wild.x + 3, wild.z - 9, wild.y);
    S.sites.wildWater = wet;
    S.sites.wildFood = food;
    S.sites.shelter = hut;
    const road = tryLot(P.x - 20, P.z - 40, 4, 4);
    S.sites.roadBack = isDry(road.x, road.z, road.y) ? road : findDry(P.x - 20, P.z - 40, P.y);

    const boss = tryLot(P.x + 55, P.z - 35, 7, 7);
    boss.yaw = Math.PI;
    S.sites.boss = boss;
    S.sites.bossGuard = { x: boss.x + 2.2, y: boss.y, z: boss.z + 1.4 };
  }

  function buildWorldBits() {
    if (S.built) return;
    const L = lab();
    if (!L || !L.scene || !L.THREE) return;
    resolveSites();
    const THREE = L.THREE;

    const rec = S.sites.records;
    addProp(boxMesh(3.2, 2.4, 2.4, 0x6c757d), rec.x, rec.y + 1.2, rec.z - 1.6);
    const term = boxMesh(0.7, 0.5, 0.4, 0x212529);
    addProp(term, S.sites.terminal.x, S.sites.terminal.y + 0.9, S.sites.terminal.z);
    const cam = boxMesh(0.55, 0.4, 0.12, 0x111111);
    addProp(cam, S.sites.camera.x, S.sites.camera.y + 1.3, S.sites.camera.z);
    const clock = textSprite('03:16', '#d0ebff');
    clock.scale.set(1.1, 0.55, 1);
    addProp(clock, S.sites.camera.x, S.sites.camera.y + 1.85, S.sites.camera.z);

    const r = S.sites.reservoir;
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 7.6, 1.1, 24),
      new THREE.MeshStandardMaterial({ color: 0x868e96, roughness: 0.9 })
    );
    addProp(basin, r.x, r.y + 0.2, r.z + 3.2);
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(6.4, 6.4, 0.18, 24),
      new THREE.MeshStandardMaterial({ color: 0x1c7ed6, transparent: true, opacity: 0.72, roughness: 0.2 })
    );
    addProp(water, r.x, r.y + 0.55, r.z + 3.2);
    addProp(boxMesh(2.4, 2.1, 2.2, 0x495057), r.x - 8, r.y + 1.05, r.z - 1);
    const garden = boxMesh(2.2, 0.18, 1.4, 0x2f9e44);
    addProp(garden, r.x + 6.5, r.y + 0.1, r.z - 2);
    addProp(boxMesh(0.35, 0.18, 0.22, 0xe9c46a), r.x + 6.2, r.y + 0.28, r.z - 2);
    addProp(boxMesh(0.45, 0.12, 0.18, 0xadb5bd), r.x + 6.8, r.y + 0.26, r.z - 1.7);

    const w = S.sites.wild;
    addProp(boxMesh(0.8, 0.25, 0.8, 0x4dabf7), S.sites.wildWater.x, S.sites.wildWater.y + 0.12, S.sites.wildWater.z);
    addProp(boxMesh(0.4, 0.16, 0.28, 0xe9c46a), S.sites.wildFood.x, S.sites.wildFood.y + 0.12, S.sites.wildFood.z);
    addProp(boxMesh(0.5, 0.12, 0.2, 0xced4da), S.sites.wildFood.x + 0.4, S.sites.wildFood.y + 0.1, S.sites.wildFood.z + 0.2);
    addProp(boxMesh(2.6, 1.5, 2.2, 0x6b4f2a), S.sites.shelter.x, S.sites.shelter.y + 0.75, S.sites.shelter.z);

    const b = S.sites.boss;
    addProp(boxMesh(4.2, 2.8, 3.4, 0x343a40), b.x, b.y + 1.4, b.z - 2.2);

    S.built = true;
  }

  function refreshMarkers() {
    clearAllMarkers();
    if (!playing() || !S.save.started) return;
    const m = mission();
    if (m && !m.stub && m.start && m.start.marker && m.start.site && S.sites[m.start.site]) {
      S.markers.main = makeMarker(m.start.site, '◆');
    }
    const side = byId['night-shift'];
    if (side && prereqOk(side) && !S.save.optionalDone.includes(side.id) && S.save.mission !== 'night-shift') {
      S.markers.side = makeMarker('records', '◇');
    }
    const o = objNow();
    if (o && o.site && S.sites[o.site] && (!m.start || o.site !== m.start.site)) {
      S.markers.obj = makeMarker(o.site, '▼');
    }
  }

  function refreshNpcs() {
    const want = new Set();
    const m = mission();
    const list = [];
    if (m && m.npcs) list.push(...m.npcs);
    if (m && m.id === 'open-roads') list.push({ id: 'lookout', name: 'Corner lookout', site: 'crew', look: { shirt: '#c92a2a', pants: '#212529', shoes: '#111' } });
    if (prereqOk(byId['night-shift']) && !S.save.optionalDone.includes('night-shift') && (!m || m.id !== 'unmarked')) {
      list.push(...(byId['night-shift'].npcs || []));
    }
    for (const n of list) {
      want.add(n.id);
      spawnNpc(n);
    }
    Object.keys(S.npcs).forEach((id) => { if (!want.has(id)) dropNpc(id); });
    const L = lab();
    Object.values(S.npcs).forEach((p) => {
      try { if (root.gcaPolice && root.gcaPolice.figAnim) root.gcaPolice.figAnim(p, 0.016, false, 0, false); } catch (_) {}
      if (p.root && L.ctrl) {
        const dx = L.ctrl.pos.x - p.x, dz = L.ctrl.pos.z - p.z;
        if (Math.hypot(dx, dz) < 10) p.root.rotation.y = Math.atan2(dx, dz);
      }
    });
  }

  function startCampaign() {
    if (S.save.started) return;
    S.save.started = true;
    S.save.mission = 'unmarked';
    S.save.obj = 0;
    S.save.history.push({ title: 'Unmarked', note: 'A blank childhood file, and a city that will not say why.' });
    writeSave();
    toast('Something about your past does not add up. Check the journal (J).', 4.2);
    refreshMarkers();
  }

  function beginMission(id) {
    const m = byId[id];
    if (!m) return;
    S.save.mission = id;
    S.save.obj = 0;
    S.save.checkpoint = { mission: id, obj: 0 };
    writeSave();
    if (m.dialogue && m.dialogue.start) openDlg(m.dialogue.start);
    if (m.survival) enterSurvival();
    if (id === 'open-roads') toast('Drive, buy something, and look at a crew street. The journal tracks it.', 4);
    refreshMarkers();
  }

  function enterSurvival() {
    S.survive.on = true;
    S.survive.thirst = 1;
    S.survive.hunger = 1;
    fadeTo(true);
    setTimeout(() => {
      const w = S.sites.wild;
      if (w) teleport(w.x, w.z, 0.2);
      fadeTo(false);
      toast('You come to on dry ground outside the city. Find water, food, and a road back.', 4.5);
    }, 500);
  }

  function giveRewards(m) {
    if (!m || !m.rewards) return;
    const L = lab();
    try { if (m.rewards.bucks) root.gcaBucks.add(m.rewards.bucks, { x: L.ctrl.pos.x, y: L.ctrl.pos.y + 2, z: L.ctrl.pos.z }); } catch (_) {}
    try { if (m.rewards.xp && root.gcaLevel && root.gcaLevel.mission) root.gcaLevel.mission('job', m.rewards.xp); } catch (_) {}
  }

  function applyWorld(m) {
    if (!m || !m.world) return;
    if (m.world.flags) Object.assign(S.save.world, m.world.flags);
    if (m.world.reputation) {
      for (const k of Object.keys(m.world.reputation)) S.save.reputation[k] = (S.save.reputation[k] || 0) + m.world.reputation[k];
    }
  }

  function completeMission(m) {
    if (!m) return;
    if (m.optional) {
      if (!S.save.optionalDone.includes(m.id)) S.save.optionalDone.push(m.id);
    } else if (!S.save.completed.includes(m.id)) {
      S.save.completed.push(m.id);
    }
    S.save.history.push({ title: m.title, note: m.summary });
    giveRewards(m);
    applyWorld(m);
    S.survive.on = false;
    toast(m.title + ' complete.', 3);
    const next = m.next;
    S.save.mission = null;
    S.save.obj = 0;
    writeSave();
    if (next && byId[next] && !byId[next].stub) beginMission(next);
    else if (m.id === 'the-offer') {
      S.save.act = 2;
      writeSave();
      toast('Act 1 is done. The city stays open. Later chapters are listed in the journal.', 5);
    }
    refreshMarkers();
  }

  function finishObjective() {
    const m = mission();
    if (!m || m.stub) return;
    S.save.obj += 1;
    S.save.checkpoint = { mission: m.id, obj: S.save.obj, x: playerPos().x, z: playerPos().z };
    writeSave();
    if (S.save.obj >= m.objectives.length) completeMission(m);
    else refreshMarkers();
    showHud();
  }

  function nearNpc(id, r) {
    const p = S.npcs[id];
    if (!p) return false;
    const P = playerPos();
    return Math.hypot(p.x - P.x, p.z - P.z) < (r || 2.6);
  }

  function interaction() {
    if (!playing() || !S.save || !S.save.started || S.dlg) return null;
    const L = lab();
    if (L.health && L.health.dead) return null;
    const m = mission();
    const o = objNow();
    const P = playerPos();

    if (o && o.type === 'talk' && nearNpc(o.npc, 3.4)) {
      const npc = (m.npcs || []).find((n) => n.id === o.npc);
      return {
        label: 'Talk to ' + ((npc && npc.name) || 'them'),
        run: () => {
          let lines = (m.dialogue && (m.dialogue[o.npc] || m.dialogue.mentor)) || [];
          if (m.id === 'still-water' && o.id === 'talk-after') lines = m.dialogue.mentorAfter;
          if (m.id === 'the-offer' && o.id === 'hear') {
            openDlg(lines, null, () => finishObjective());
            return;
          }
          openDlg(lines, null, () => finishObjective());
        },
      };
    }

    if (m && m.id === 'the-offer' && o && o.type === 'choice' && nearNpc('boss', 3.2)) {
      return {
        label: 'Answer Victor Sable',
        run: () => openDlg([], m.choices, null),
      };
    }

    if (o && o.type === 'interact' && o.site && S.sites[o.site] && dist(P, S.sites[o.site]) < (o.radius || 3.2)) {
      return {
        label: o.label || 'Look',
        run: () => {
          const key = o.site === 'terminal' ? 'terminal' : o.site === 'camera' ? 'camera' : null;
          const lines = (key && m.dialogue && m.dialogue[key]) || [{ who: 'You', text: 'You take what you need and keep moving.' }];
          if (o.site === 'wildWater') { S.survive.thirst = 1; }
          if (o.site === 'wildFood') { S.survive.hunger = 1; }
          openDlg(lines, null, () => finishObjective());
        },
      };
    }

    const side = byId['night-shift'];
    if (side && prereqOk(side) && !S.save.optionalDone.includes(side.id) && S.save.mission !== 'night-shift' && nearNpc('clerk2')) {
      return {
        label: 'Talk to Dana Holt',
        run: () => {
          S.save.mission = 'night-shift';
          S.save.obj = 0;
          writeSave();
          openDlg(side.dialogue.clerk2, null, () => finishObjective());
        },
      };
    }

    return null;
  }

  function trackFlags(dt) {
    const L = lab();
    const P = playerPos();
    if (S.lastPos) {
      const step = Math.hypot(P.x - S.lastPos.x, P.z - S.lastPos.z);
      if (step < 18) S.walked += step;
    }
    S.lastPos = { x: P.x, z: P.z };
    if (L.vehicles && L.vehicles.driving) {
      if (!S.driveFrom) S.driveFrom = { x: P.x, z: P.z };
      if (Math.hypot(P.x - S.driveFrom.x, P.z - S.driveFrom.z) > 28) S.save.flags.drove = true;
    }
    if (S.walked > 70) S.save.flags.explored = true;
    try {
      if (root.gcaFood && root.gcaFood.interaction && root.gcaFood.interaction()) S.save.flags.nearShop = true;
      if (root.gcaArms && root.gcaArms.interaction && root.gcaArms.interaction()) S.save.flags.nearShop = true;
    } catch (_) {}
    try {
      const gold = L.inv && L.inv.gold;
      if (S._goldPrev == null) S._goldPrev = gold;
      if (gold < S._goldPrev) S.save.flags.shopped = true;
      S._goldPrev = gold;
    } catch (_) {}
    try {
      if (root.gcaGangs && root.gcaGangs.turfAt) {
        const t = root.gcaGangs.turfAt(P.x, P.z);
        if (t) S.save.flags.sawFaction = true;
      }
      const people = L.cityPedestrians && L.cityPedestrians.people;
      if (people) {
        for (const p of people) {
          if (p.gang && Math.hypot(p.x - P.x, p.z - P.z) < 16) { S.save.flags.sawFaction = true; break; }
        }
      }
    } catch (_) {}
  }

  function tickObjectives() {
    const m = mission();
    const o = objNow();
    if (!m || !o || m.stub || S.dlg) return;
    const P = playerPos();
    if (o.type === 'goto' && o.site && S.sites[o.site] && dist(P, S.sites[o.site]) < (o.radius || 8)) finishObjective();
    if (o.type === 'flag' && S.save.flags[o.flag]) finishObjective();
  }

  function tickSurvival(dt) {
    const el = $('gca-camp-survive');
    if (!el) return;
    if (!S.survive.on || !playing()) { el.hidden = true; return; }
    S.survive.thirst = Math.max(0, S.survive.thirst - dt * 0.012);
    S.survive.hunger = Math.max(0, S.survive.hunger - dt * 0.009);
    el.hidden = false;
    el.innerHTML = `<b>Dry Ground</b>Water ${Math.round(S.survive.thirst * 100)}%<br>Food ${Math.round(S.survive.hunger * 100)}%`;
    if (S.survive.thirst <= 0 || S.survive.hunger <= 0) {
      try {
        const L = lab();
        if (L.health && !L.health.dead && L.health.hp > 8) L.health.hp -= dt * 2.2;
      } catch (_) {}
    }
  }

  function hideAll() {
    ['gca-camp-hud', 'gca-camp-journal-btn', 'gca-camp-survive'].forEach((id) => { const el = $(id); if (el) el.hidden = true; });
    if ($('gca-camp-journal')) $('gca-camp-journal').hidden = true;
    if (S.dlg) closeDlg();
    clearAllMarkers();
  }

  function tick(dt) {
    if (!S.ready) return;
    if (!playing()) { hideAll(); return; }
    if (!S.built) {
      try { buildWorldBits(); } catch (e) { console.warn('GCA campaign build:', e); }
    }
    if (!S.save.started) startCampaign();
    else if (!S.save.mission && !S.save.world.act1Done) {
      const order = ['unmarked', 'still-water', 'open-roads', 'dry-ground', 'the-offer'];
      const next = order.find((id) => !S.save.completed.includes(id));
      if (next) beginMission(next);
    }
    S.survive.on = S.save.mission === 'dry-ground';
    if (S.survive.on && S.sites.wild && !S.wildResumed) {
      S.wildResumed = true;
      const P = playerPos();
      if (Math.hypot(P.x - S.sites.wild.x, P.z - S.sites.wild.z) > 40) teleport(S.sites.wild.x, S.sites.wild.z, 0.2);
    }
    if (!S.survive.on) S.wildResumed = false;
    try { refreshNpcs(); } catch (e) { console.warn('GCA campaign npc:', e); }
    trackFlags(dt);
    tickObjectives();
    tickSurvival(dt);
    showHud();
    const bob = Math.sin(performance.now() / 380) * 0.12;
    Object.values(S.markers).forEach((g) => { if (g) g.children.forEach((ch) => { if (ch.isSprite) ch.position.y = 2.8 + bob; }); });
    if ($('gca-camp-journal') && !$('gca-camp-journal').hidden) { /* keep open */ }
  }

  function boot() {
    if (!root.__lab || !root.__lab.THREE) { setTimeout(boot, 200); return; }
    S.lab = root.__lab;
    S.save = loadSave();
    ensureUi();
    S.ready = true;
    if (S.save.started && S.save.checkpoint && S.save.mission) {
      toast('Story checkpoint loaded. Press J for the journal.', 3);
    }
  }

  const api = {
    tick,
    interaction,
    get save() { return S.save; },
    get sites() { return S.sites; },
    start: startCampaign,
    journal: toggleJournal,
    debug: {
      state() { return JSON.parse(JSON.stringify({ save: S.save, sites: S.sites, mission: S.save && S.save.mission, obj: S.save && S.save.obj, dlg: !!S.dlg })); },
      goto(id) {
        if (!S.save.started) startCampaign();
        const order = ['unmarked', 'still-water', 'open-roads', 'dry-ground', 'the-offer'];
        const i = order.indexOf(id);
        if (i > 0) S.save.completed = order.slice(0, i);
        beginMission(id);
        const m = byId[id];
        if (m && m.start && m.start.site && S.sites[m.start.site]) teleport(S.sites[m.start.site].x + 2, S.sites[m.start.site].z + 2, 0);
        return api.debug.state();
      },
      skipObj() { finishObjective(); return api.debug.state(); },
      talk() {
        const act = interaction();
        if (act) act.run();
        return !!act;
      },
      advance() { if (S.dlg) advanceDlg(); },
      refuse() { pickChoice('refuse'); },
      reload() { S.save = loadSave(); return api.debug.state(); },
      wipe() { S.save = fresh(); writeSave(); S.built = false; },
      teleportSite(site) { const p = S.sites[site]; if (p) teleport(p.x + (site === 'water' ? 0.2 : 1.5), p.z + (site === 'water' ? 0.2 : 1.5), 0); return p; },
    },
  };

  root.gcaCampaign = api;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof window !== 'undefined' ? window : globalThis);
