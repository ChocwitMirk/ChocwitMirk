// HUD, toasts, settings, controls help, debug overlay + tools.
(function () {
  const $ = (id) => document.getElementById(id);
  const V = THREE.Vector3; const tv = new V();
  let els = {}, hudT = 0, started = false, open = null, dbgLines = null;
  const fmtSpeed = (ms) => (ms * 3.6 < 1000 ? (ms * 3.6).toFixed(0) : (ms * 3.6).toLocaleString('en-US', { maximumFractionDigits: 0 }));
  const fmtAlt = (m) => (m < 1000 ? m.toFixed(0) + ' m' : (m / 1000).toFixed(m < 10000 ? 2 : 1) + ' km');

  const SETTINGS = [
    { k: 'quality', label: 'Graphics quality', type: 'select', opts: [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], note: 'Tree, cloud and shadow-map counts change after a reload' },
    { k: 'renderScale', label: 'Render scale', type: 'range', min: 0.5, max: 1.25, step: 0.05 },
    { k: 'shadows', label: 'Dynamic shadows', type: 'check' },
    { k: 'keyHints', label: 'Control key on screen', type: 'check' },
    { k: 'gore', label: 'Gore on finishing slams', type: 'check' },
    { k: 'post', label: 'Cinematic post-processing', type: 'check', note: 'Anti-aliasing, bloom, colour grade. Off by default on phones.' },
    { k: 'music', label: 'Music volume', type: 'range', min: 0, max: 1, step: 0.05 },
    { k: 'sens', label: 'Look sensitivity', type: 'range', min: 0.3, max: 2.5, step: 0.05 },
    { k: 'invertY', label: 'Invert look Y', type: 'check' },
    { k: 'shake', label: 'Camera shake', type: 'range', min: 0, max: 1.5, step: 0.05 },
    { k: 'bank', label: 'Flight banking', type: 'range', min: 0, max: 1.5, step: 0.05 },
    { k: 'combatCam', label: 'Camera follows your target in fights', type: 'check' },
    { k: 'fovFx', label: 'Speed field-of-view', type: 'check' },
    { k: 'speedFx', label: 'Speed streaks + blur vignette', type: 'check' },
    { k: 'difficulty', label: 'Enemy aggression', type: 'select', opts: [['1', 'Easy · one attacker'], ['2', 'Normal · two'], ['3', 'Hard · overlapping']] },
    { k: 'enemyCount', label: 'Enemies per wave', type: 'range', min: 1, max: 14, step: 1 },
  ];

  G.UI = {
    init() {
      ['hud', 'fly', 'combo', 'comboN', 'comboTier', 'hp', 'meter', 'elem', 'mode', 'spd', 'mach', 'alt', 'heatbar', 'heat', 'toasts', 'vignette', 'dmg', 'flash', 'lowhp', 'death', 'deathN',
        'start', 'playBtn', 'menu', 'help', 'debug', 'dbgText', 'marker', 'settingsForm', 'glb', 'touch', 'err'].forEach((k) => (els[k] = $(k)));
      els.playBtn.addEventListener('click', () => this.start());
      document.getElementById('titleTut').addEventListener('click', (e) => { e.stopPropagation(); G.forceTut = true; this.start(); });
      document.getElementById('titleStory').addEventListener('click', (e) => { e.stopPropagation(); G.forceStory = true; this.start(); });
      document.getElementById('titleEndless').addEventListener('click', (e) => { e.stopPropagation(); G.playMode = 'endless'; this.start(); });
      if ((G.SET.storyCh | 0) > 0) els.playBtn.textContent = `Continue story (ch. ${(G.SET.storyCh | 0) + 1})`;
      document.getElementById('titleHelp').addEventListener('click', (e) => { e.stopPropagation(); this.show('help'); });
      // title music: try to start straight away; browsers that block sound until you interact get it on the first tap / key
      const hideNote = () => { const n = document.getElementById('tapNote'); if (n) n.style.visibility = 'hidden'; };
      const kick = () => { G.Audio.start(); if (G.Title.on && !this.musicOn) { this.musicOn = true; G.Title.begin(); hideNote(); } else if (G.Audio.music && G.Audio.music.paused && G.Title.on) G.Audio.startMusic(); };
      ['pointerdown', 'keydown', 'touchstart', 'click'].forEach((ev) => addEventListener(ev, kick, true));
      const auto = () => { if (!G.Title.on || this.musicOn) return; const pr = G.Audio.startMusic(); if (pr && pr.then) pr.then(() => { if (this.musicOn) return; if (G.Audio.music && !G.Audio.music.paused) { this.musicOn = true; hideNote(); } }).catch(() => {}); };
      setTimeout(auto, 50); setTimeout(auto, 900);
      document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => this.closeAll()));
      $('btnHelp').addEventListener('click', () => this.show('help'));
      $('btnResetPos').addEventListener('click', () => { G.debugTeleport(0); this.closeAll(); });
      $('btnReload').addEventListener('click', () => location.reload());
      $('btnClearHero').addEventListener('click', () => G.clearHeroGLB());
      document.querySelectorAll('[data-tp]').forEach((b) => b.addEventListener('click', () => G.debugTeleport(+b.dataset.tp)));
      $('dbgSpawn').addEventListener('click', () => G.director.spawnWave(G.player.pos));
      [['dbgSlow', 'slowmo'], ['dbgGod', 'god'], ['dbgPassive', 'passive'], ['dbgLines', 'lines']].forEach(([id, k]) => $(id).addEventListener('change', (e) => { G.DEBUG[k] = e.target.checked; }));
      els.glb.addEventListener('change', (e) => { const f = e.target.files[0]; if (f) G.loadHeroGLB(f); });
      this.buildSettings();
      if (G.TOUCH) { els.touch.hidden = false; document.body.classList.add('touch'); }
    },
    buildSettings() {
      els.settingsForm.innerHTML = SETTINGS.map((s) => {
        const v = G.SET[s.k];
        let input;
        if (s.type === 'select') input = `<select id="set-${s.k}">${s.opts.map(([o, l]) => `<option value="${o}" ${String(v) === o ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
        else if (s.type === 'check') input = `<input type="checkbox" id="set-${s.k}" ${v ? 'checked' : ''}>`;
        else input = `<span class="rv"><input type="range" id="set-${s.k}" min="${s.min}" max="${s.max}" step="${s.step}" value="${v}"><output>${v}</output></span>`;
        return `<label class="row"><span>${s.label}${s.note ? `<small>${s.note}</small>` : ''}</span>${input}</label>`;
      }).join('');
      SETTINGS.forEach((s) => {
        const el = $('set-' + s.k);
        el.addEventListener('input', () => {
          let v = s.type === 'check' ? el.checked : el.value;
          if (s.type === 'range') { v = parseFloat(v); el.nextElementSibling.textContent = v; }
          if (s.k === 'difficulty') v = parseInt(v, 10);
          G.SET[s.k] = v; G.SET._chosen = true; G.saveSettings(); G.applyQuality();
        });
      });
    },
    start() {
      if (!G.modelsReady) return; // characters still loading
      if (G.Title.on) { G.Title.exit(); document.body.classList.remove('title'); }
      els.start.hidden = true; G.paused = false; G.Audio.start();
      try { const p = G.renderer.domElement.requestPointerLock && G.renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
      if (!started && G.playMode !== 'endless' && G.Cutscene.wantIntro() && G.mode !== 'cutscene') { G.Cutscene.intro(() => this.start()); return; } // the story first
      if (!started) { started = true; G.director.hold = true; const tut = !G.SET.tutDone || G.forceTut; G.forceTut = false;
        if (G.SET.storyDone) { G.Town.build(); G.Town.peopleOn = true; } // the city stays on the map once you've saved it
        const fight = () => { if (G.playMode === 'endless') { G.director.spawnWave(G.player.pos); G.Countdown.run(() => { G.director.hold = false; G.Audio.startBattle(0.3); }); } else { G.Audio.startBattle(0.3); G.Story.begin(); } };
        if (tut) G.Tut.start(fight); else fight();
        if (!tut) this.toast(G.TOUCH ? 'Jump twice to fly · hold Boost to climb' : 'Jump twice to fly · Shift to boost', 'hint'); }
    },
    show(name) { this.closeAll(true); open = name; els[name].hidden = false; G.paused = true; try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {} },
    closeAll(keep) { ['menu', 'help'].forEach((n) => (els[n].hidden = true)); open = null; if (!keep && started) { G.paused = false; try { const p = G.renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } },
    onLockLost() { if (started && !open && !G.TOUCH) this.show('menu'); },
    handleGlobal(I) {
      if (G.mode === 'cutscene') return; // Esc / A skip the film instead
      if (G.Title.on && !open && (I.pressed.jump || I.pressed.menu) && I.device === 'pad') { this.start(); return; }
      if (I.pressed.debug) { G.DEBUG.on = !G.DEBUG.on; els.debug.hidden = !G.DEBUG.on; }
      if (I.pressed.menu && started) { if (open) this.closeAll(); else this.show('menu'); }
      if (I.pressed.help && started) { if (open === 'help') this.closeAll(); else this.show('help'); }
      if (I.pressed.spawn && started && !open) G.director.spawnWave(G.player.pos);
      this.device = I.device;
      if (I.pressed.mute) { G.SET.musicMuted = !G.SET.musicMuted; G.saveSettings(); this.toast(G.SET.musicMuted ? 'Carols off' : 'Carols on'); }
    },
    toast(text, kind = '') {
      const d = document.createElement('div'); d.className = 'toast ' + kind; d.textContent = text; els.toasts.appendChild(d);
      while (els.toasts.children.length > 4) els.toasts.firstChild.remove();
      setTimeout(() => d.classList.add('out'), kind === 'hint' ? 3800 : 1500); setTimeout(() => d.remove(), kind === 'hint' ? 4400 : 2000);
    },
    milestone(m, name) { this.toast(`${m} Gifts · ${name}!`, 'big'); els.combo.classList.remove('pulse'); void els.combo.offsetWidth; els.combo.classList.add('pulse'); },
    death(on, over) {
      els.death.classList.toggle('on', !!on); els.death.classList.toggle('over', !!over); this._over = !!(on && over);
      if (on) { els.deathN.textContent = over ? '7' : '4';
        els.death.querySelector('h1').textContent = over ? 'GAME OVER' : 'Santa got wrapped!';
        els.death.querySelector('p').innerHTML = over ? `You reached wave <b>${G.director.wave}</b> · best <b>${G.SET.bestWave || G.director.wave}</b><br>Back to wave 1 in <b id="deathN2">7</b>`
          : `${G.Lives.n} ${G.Lives.n === 1 ? 'life' : 'lives'} left · back on the sleigh in <b id="deathN2">4</b>`; els.deathN = document.getElementById('deathN2'); }
    },
    lives() { const el = this._lv || (this._lv = document.getElementById('lives')); if (!el) return; const n = G.Lives.n, s = Array.from({ length: Math.max(3, n) }, (_, i) => i).map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('') + (G.DEV && G.DEV.infLives ? '<b>∞</b>' : ''); if (s !== el._s) { el._s = s; el.innerHTML = s; } },
    damage() { els.dmg.classList.remove('on'); void els.dmg.offsetWidth; els.dmg.classList.add('on'); },
    update(rdt) {
      if (G.Title.on && els.playBtn) { const ready = !!G.modelsReady; if (els.playBtn.disabled === ready) { els.playBtn.disabled = !ready; document.querySelectorAll('#start .btns button').forEach((b) => (b.disabled = !ready)); if (!ready) { els.playBtn.dataset.label = els.playBtn.textContent; els.playBtn.textContent = 'Loading Santa & friends…'; } else if (els.playBtn.dataset.label) els.playBtn.textContent = els.playBtn.dataset.label; } }
      const p = G.player, c = p.combat;
      // combo (instant)
      els.comboN.textContent = c.combo; els.combo.classList.toggle('show', c.combo > 0);
      els.combo.dataset.tier = c.tier();
      els.comboTier.textContent = c.combo > 0 ? (c.tier() ? G.CFG.combat.milestoneNames[c.tier() - 1] : 'hits') : '';
      // target marker
      const tg = c.target;
      if (tg && tg.alive && !tg.sleeping && tg.pos.distanceTo(p.pos) < 30 && c.inCombat) {
        tv.copy(tg.center).project(G.camera);
        if (tv.z < 1) { els.marker.hidden = false; els.marker.style.transform = `translate(${(tv.x * 0.5 + 0.5) * innerWidth}px, ${(-tv.y * 0.5 + 0.5) * innerHeight - 34}px)`; } else els.marker.hidden = true;
      } else els.marker.hidden = true;
      const sp = p.speed, sf = G.SET.speedFx ? G.sstep(60, 700, sp) * (0.3 + 0.7 * G.density(p.pos.y)) : 0;
      els.vignette.style.opacity = Math.min(0.85, sf + p.heat * 0.6).toFixed(3);
      els.vignette.classList.toggle('hot', p.heat > 0.15);
      els.flash.style.opacity = (G.fx.boomFlash * 0.5).toFixed(3);
      // under 10% health: Santa and the screen edges pulse red like a heartbeat
      const low = !p.dead && p.hp > 0 && p.hp < p.maxHp * 0.1, beat = Math.pow(0.5 + 0.5 * Math.sin(G.realNow * 7.5), 2.2);
      G.U.uHurt.value = low ? 0.2 + 0.65 * beat : Math.max(0, G.U.uHurt.value - rdt * 3);
      els.lowhp.style.opacity = low ? (0.35 + 0.65 * beat).toFixed(3) : p.dead ? '0.9' : '0';
      if (low && !this._lowTold) { this._lowTold = true; this.toast('Low health! Find some cocoa', 'big'); } if (!low && p.hp > p.maxHp * 0.25) this._lowTold = false;
      if (p.dead) { p.deadT += rdt; const T = this._over ? 7 : 4.2, n = Math.max(1, Math.ceil(T - p.deadT)); if (els.deathN.textContent !== String(n)) els.deathN.textContent = n;
        if (p.deadT > T) { if (this._over) G.Lives.gameOver(); else p.revive(); } }
      hudT -= rdt; if (hudT > 0) return; hudT = 0.1;
      this.keyStrip(p); this.grabTagTick(p); this.bossBar(); G.Gauges && G.Gauges.update(); this.lives(); if (G.TOUCH) this.touchTick(p);
      els.hp.style.width = (p.hp / p.maxHp) * 100 + '%'; els.hp.parentNode.classList.toggle('crit', p.hp < p.maxHp * 0.1);
      els.fly.style.width = (p.energy / G.CFG.flight.energy) * 100 + '%'; els.fly.parentNode.classList.toggle('low', p.energy < 10);
      els.meter.innerHTML = [0, 1, 2].map((i) => `<i class="${i < c.meter ? 'on' : ''}"></i>`).join('') + `<b style="width:${(c.meterProg / G.CFG.combat.milestones[1]) * 100}%"></b>`;
      els.elem.textContent = G.Elements[c.element].name;
      els.mode.textContent = p.modeLabel();
      els.spd.textContent = fmtSpeed(sp);
      els.mach.textContent = sp > 150 ? 'Mach ' + (sp / 343).toFixed(sp > 3430 ? 0 : 1) : '';
      els.alt.textContent = fmtAlt(Math.max(0, p.pos.y - (p.pos.y < 3000 ? 0 : 0)));
      els.heat.hidden = p.heat < 0.03; els.heatbar.style.width = p.heat * 100 + '%';
      if (G.DEBUG.on) this.debugText();
    },
    fireWarn(on) { const el = document.getElementById('firewarn'); if (el) el.hidden = !on; },
    bossBar() {
      const el = this._bb || (this._bb = document.getElementById('bossbar')); if (!el) return;
      const b = G.director.enemies.find((e) => (e.type.boss || e.type.dark || e.type.king || e.type.decoy) && e.active && e.alive && e.state !== 'skyTalk');
      if (!b) { if (!el.hidden) el.hidden = true; return; }
      el.hidden = false; const k = Math.max(0, b.hp / (b.maxHp || b.type.hp)).toFixed(3);
      if (b.type.label !== this._bbn) { this._bbn = b.type.label; el.querySelector('.bn').textContent = b.type.label; el.classList.toggle('dark', !!b.type.dark); }
      if (b.type.king || b.type.decoy) { const st = b.type.decoy ? 'Frost-stun him, then pound him' : b.state === 'skyLaserP' || b.state === 'skyLaserA' ? 'LASER VISION — keep moving!' : b.state === 'skyTired' ? 'He\'s worn out — hit him NOW!' : 'Dodge his lasers · strike when he tires'; if (st !== this._bbs) { this._bbs = st; el.querySelector('.bs').textContent = st; el.classList.toggle('ready', b.state === 'skyTired'); }
        if (k !== this._bbk) { this._bbk = k; el.querySelector('b').style.transform = `scaleX(${k})`; el.querySelector('i').style.transform = `scaleX(${k})`; } return; }
      if (b.type.dark) { const st = b.state === 'dBlock' ? 'Blocked! Mix it up' : b.state === 'dBlastP' ? 'Energy blast! Counter to bat it back' : 'Counter his combos · frost-stun him'; if (st !== this._bbs) { this._bbs = st; el.querySelector('.bs').textContent = st; el.classList.remove('ready'); }
        if (k !== this._bbk) { this._bbk = k; el.querySelector('b').style.transform = `scaleX(${k})`; el.querySelector('i').style.transform = `scaleX(${k})`; } return; }
      const open = ['stunned', 'bDizzy', 'countered', 'qte'].includes(b.state), n = b.bossHits || 0;
      const B = b.boss || {}, st = b.slamReadyT > 0 ? '❸ JUMP & SLAM HIM NOW!' : open ? `❷ Dizzy! Punch him: ${Math.min(10, n)}/10` : b.state === 'bChoke' || b.state === 'bKick' ? 'Ouch! Block his combos next time' : `❶ Snowball him from range: ${B.snow || 0}/${B.snowNeed || 3}`;
      if (st !== this._bbs) { this._bbs = st; el.querySelector('.bs').textContent = st; el.classList.toggle('ready', b.slamReadyT > 0); }
      if (k !== this._bbk) { this._bbk = k; el.querySelector('b').style.transform = `scaleX(${k})`; el.querySelector('i').style.transform = `scaleX(${k})`; }
    },
    buffs(B) { // active power-ups with seconds left
      const el = this._bf || (this._bf = document.getElementById('buffs')); if (!el) return;
      const s = (B.rush > 0 ? `<span class="bf rush">🍬 Rush ${Math.ceil(B.rush)}</span>` : '') + (B.armor > 0 ? `<span class="bf armor">❄ Armor ${Math.ceil(B.armor)}</span>` : '');
      if (s !== this._bfs) { this._bfs = s; el.innerHTML = s; }
    },
    grabPrompt(e) { this.grabShownFor = e; },
    grabMenu(on) {
      const m = document.getElementById('grabMenu'); if (!m) return;
      if (on) { const k = G.Tut.keys(), b = (x) => `<b>${x}</b>`; m.innerHTML = k.knee ? `<span class="gt">Grapple</span>Tap ${b('Knee')}${b('Slam')}${b('Toss')}${b('Choke')}` : `<span class="gt">Grapple</span>${b(k.attack)} Knees ${b(k.launch)} Slam ${b(k.dodge)} Toss ${b(k.stun)} Choke`; }
      m.classList.toggle('show', !!on);
    },
    grabTagTick(p) { // floating "Grab" prompt over a dazed or blocking enemy
      const tag = document.getElementById('grabTag'), e = p.combat.grabE;
      if (!e || !e.alive || (p.combat.action && p.combat.action.kind === 'grab')) { if (!tag.hidden) tag.hidden = true; return; }
      const v = this._gv || (this._gv = new THREE.Vector3()); v.copy(e.center); v.y += 1.1 * e.size; v.project(G.camera);
      if (v.z > 1) { tag.hidden = true; return; }
      const k = G.Tut.keys(); const gk = k.grab ? '✊' : k.launch; if (tag.dataset.k !== gk) { tag.dataset.k = gk; tag.innerHTML = `<b>${gk}</b> Grab`; }
      tag.hidden = false; tag.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px) translate(-50%,-100%)`;
    },
    touchTick(p) { // touch buttons: show only what can be used right now, move to the flight layout in the air, flash on threats
      const T = this.tbs || (this.tbs = [...document.querySelectorAll('.tb.main [data-btn]')].map((b) => ({ b, a: b.dataset.btn, pos: b.dataset.pos.split(',').map(Number), shown: null, label: null, xy: null })));
      const air = p.mode !== 'ground', c = p.combat, ball = c.snowball;
      const FLY = { boost: [1.6, 58], snowball: [2.75, 103], descend: [2.75, 127], slam: [2.75, 151], laser: [2.75, 79] };
      const U = (id) => G.Unlocks.has(id);
      const show = { laser: G.Laser && G.Laser.has(), attack: 1, counter: 1, dodge: 1, jump: 1, stun: !air && U('frost'), launch: !air && (U('launch') || (c.grabE && U('grab'))), shock: !air && U('wave'), snowball: ((!air || ball) && U('snow')) || (!air && (!!G.Cane.near || !!G.Cane.held)), special: !air && c.meter >= 1 && U('naughty'), slam: air && U('slam'), boost: 1, descend: air };
      const grab = c.action && c.action.kind === 'grab' && !c.action.move, offer = !!c.grabE && !grab;
      const lab = grab ? { attack: 'Knee', launch: 'Slam', dodge: 'Toss', stun: 'Choke', jump: 'Jump', snowball: ball ? 'Throw' : 'Snow' } : { attack: 'Strike', launch: offer ? 'Grab' : 'Launch', stun: c.action && c.action.kind === 'shoutC' ? 'Shout!' : 'Stun', jump: air ? 'Up' : 'Jump', boost: air ? 'Boost' : 'Sprint', dodge: air ? 'Dash' : 'Dodge', snowball: G.Cane.near && !G.Cane.held ? 'Pick up' : G.Cane.held && !ball ? 'Drop' : ball ? 'Throw' : 'Snow' };
      const tb = document.getElementById('touch'), u = parseFloat(getComputedStyle(tb).getPropertyValue('--u')) || tb.querySelector('.big').offsetWidth / 1.55 || 54;
      const cr = u * 1.45 + 14, cb = u * 1.3 + 14;
      const fb = document.getElementById('flightbox'); if (fb) fb.style.visibility = air || Math.hypot(p.vel.x, p.vel.z) > 25 ? '' : 'hidden'; // speed/altitude only matters in the air
      let threat = 0, red = 0; for (const e of G.director.enemies) if (e.active && e.isThreat() && e.center.distanceTo(p.center) < 9) { if (e.type.unblockable || e.unblock) red = 1; else threat = 1; }
      for (const t of T) {
        const vis = !!show[t.a]; if (vis !== t.shown) { t.shown = vis; t.b.classList.toggle('off', !vis); }
        const L = lab[t.a]; if (L && L !== t.label) { t.label = L; t.b.textContent = L; }
        const [r, deg] = (air && FLY[t.a]) || t.pos, k = `${r},${deg},${u}`;
        if (k !== t.xy) { t.xy = k; const a = (deg * Math.PI) / 180; t.b.style.right = (cr - Math.cos(a) * r * u).toFixed(1) + 'px'; t.b.style.bottom = (cb + Math.sin(a) * r * u).toFixed(1) + 'px'; }
        if (t.a === 'counter') t.b.classList.toggle('alert', !!threat);
        if (t.a === 'dodge') t.b.classList.toggle('alert', !!red);
        if (t.a === 'shock') t.b.classList.toggle('cd', c.shockCD > 0);
        if (t.a === 'laser') t.b.classList.toggle('cd', !!G.Laser.over);
        if (t.a === 'slam') t.b.classList.toggle('cd', !!G.Exhaust.over);
        if (t.a === 'launch') { t.b.classList.toggle('cd', c.launchCD > 0 && !offer && !grab); t.b.classList.toggle('gold', offer || grab); }
        if (grab && (t.a === 'attack' || t.a === 'dodge' || t.a === 'stun')) t.b.classList.add('grab'); else t.b.classList.remove('grab');
      }
    },
    keyStrip(p) { // small context-aware control key along the bottom of the screen
      const el = document.getElementById('keys'); if (!el) return;
      const pad = this.device === 'pad', air = p.mode !== 'ground', ball = p.combat.snowball;
      const k = (b, label, cls = '') => `<span><b class="${cls}">${b}</b>${label}</span>`;
      const P = { A: (l) => k('A', l, 'ga'), B: (l) => k('B', l, 'gb'), X: (l) => k('X', l, 'gx'), Y: (l) => k('Y', l, 'gy'), btn: (n, l) => k(n, l, 'gs') };
      let html; const U = (id, h) => (G.Unlocks.has(id) ? h : '');
      if (pad) html = air
        ? [P.A(p.flightT < G.CFG.flight.freeClimb ? 'Climb' : 'Glide'), P.btn('RT', 'Boost'), P.btn('LT', 'Down'), P.X('Strike'), P.Y('Counter'), P.B('Air dash'), U('slam', P.btn('RS', 'Dive slam')), ball ? P.btn('◀', 'Hold: charge throw') : '', P.btn('LS', 'Drop')]
        : [P.A('Jump · 2× Fly'), P.X('Strike'), P.Y('Counter'), P.B('Dodge'), U('frost', P.btn('LB', G.Unlocks.has('shout') ? 'Frost · hold: Shout' : 'Frost')), U('launch', P.btn('RB', 'Launch')), U('snow', P.btn('◀', ball ? 'Hold: charge throw' : 'Snowball')), P.btn('RT', 'Sprint'), U('naughty', P.btn('▲', 'Naughty List'))];
      else html = air
        ? [k('Space', p.flightT < G.CFG.flight.freeClimb ? 'Climb' : 'Glide'), k('Shift', 'Boost'), k('C', 'Down'), k('Click', 'Strike'), k('R-click', 'Counter'), k('Q', 'Air dash'), U('slam', k('X', 'Dive slam')), ball ? k('B', 'Hold: charge throw') : '', k('F', 'Drop')]
        : [k('Space', 'Jump · 2× Fly'), k('Click', 'Strike'), k('R-click', 'Counter'), k('Q', 'Dodge'), U('frost', k('E', G.Unlocks.has('shout') ? 'Frost · hold: Shout' : 'Frost')), U('launch', k('R', 'Launch')), U('snow', k('B', ball ? 'Hold: charge throw' : 'Snowball')), k('Shift', 'Sprint'), U('naughty', k('T', 'Naughty List'))];
      const s = html.join(''); if (s !== this._ks) { el.innerHTML = s; this._ks = s; }
      el.hidden = G.TOUCH || !G.SET.keyHints;
    },
    debugText() {
      const p = G.player, c = p.combat, d = G.director, a = c.action, r = G.renderer.info.render;
      const counts = {}; d.enemies.filter((e) => e.active).forEach((e) => (counts[e.state] = (counts[e.state] || 0) + 1));
      const lv = G.world.clip.levels.map((l, i) => (l.mesh.visible ? i : '')).filter((x) => x !== '').join(',');
      els.dbgText.textContent = [
        `fps ${G.fps.toFixed(0)}  frame ${(1000 / Math.max(1, G.fps)).toFixed(1)} ms  draws ${r.calls}  tris ${(r.triangles / 1000).toFixed(0)}k`,
        `mode ${p.mode} · ${p.modeLabel()}  anim ${p.animState}  lock ${p.lock ? p.lock.type : '-'}`,
        `vel ${p.vel.x.toFixed(1)}, ${p.vel.y.toFixed(1)}, ${p.vel.z.toFixed(1)}  |v| ${p.speed.toFixed(1)} m/s`,
        `alt ${p.pos.y.toFixed(1)}  floor ${p.floor.toFixed(1)}  density ${G.density(p.pos.y).toFixed(3)}  heat ${p.heat.toFixed(2)}  boostMax ${p.flight.boostMax(p.pos.y).toFixed(0)}`,
        `action ${a ? a.kind + (a.name ? ':' + a.name : '') + ' t=' + a.t.toFixed(2) + (a.chainable ? ' [chain]' : '') : '-'}  buffer ${c.buffer ? c.buffer.type : '-'}`,
        `combo ${c.combo} best ${c.best} meter ${c.meter}+${c.meterProg} misses ${c.misses}  airHits ${c.airHits}  target ${c.target ? c.target.type.name + ':' + c.target.state : '-'}`,
        `director wave ${d.wave} tokens ${d.enemies.filter((e) => e.isThreat()).length}/${d.maxAttackers()} cool ${d.cool.toFixed(2)}`,
        `enemies ${JSON.stringify(counts)}`,
        `origin ${G.origin.x.toFixed(0)}, ${G.origin.z.toFixed(0)}  clip levels [${lv}]  trees ${G.world.trees.count}  inCloud ${G.world.inCloud.toFixed(2)}`,
      ].join('\n');
      this.debugLines();
    },
    debugLines() {
      if (!G.DEBUG.lines) { if (dbgLines) dbgLines.visible = false; return; }
      if (!dbgLines) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(64 * 6), 3));
        dbgLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false })); dbgLines.frustumCulled = false; dbgLines.renderOrder = 30; G.scene.add(dbgLines);
      }
      dbgLines.visible = true;
      const pa = dbgLines.geometry.attributes.position, ca = dbgLines.geometry.attributes.color, p = G.player; let n = 0;
      for (const e of G.director.enemies) {
        if (!e.active || n >= 63) continue;
        const col = e === p.combat.target ? [1, 1, 0.2] : e.isThreat() ? [1, 0.2, 0.1] : [0.3, 0.8, 1];
        pa.setXYZ(n * 2, p.center.x, p.center.y, p.center.z); pa.setXYZ(n * 2 + 1, e.center.x, e.center.y, e.center.z);
        ca.setXYZ(n * 2, ...col); ca.setXYZ(n * 2 + 1, ...col); n++;
      }
      for (let i = n; i < 64; i++) { pa.setXYZ(i * 2, 0, -1e5, 0); pa.setXYZ(i * 2 + 1, 0, -1e5, 0); }
      pa.needsUpdate = ca.needsUpdate = true;
    },
  };
})();
