// Boss Clash: when a boss (monster rabbit / Shadow Bunny) winds up a big attack, time slows and you must enter a
// short sequence before each ring closes: buttons on a controller, letter keys on a keyboard, swipes on a phone.
// Get it all right and Santa blocks and counters; miss one and the boss lands the hit.
(function () {
  const PAD = [{ n: 'A', i: 0, c: '#3fbf6a' }, { n: 'B', i: 1, c: '#e5484d' }, { n: 'X', i: 2, c: '#3b82f6' }, { n: 'Y', i: 3, c: '#f5c518' }];
  const KEYS = ['A', 'S', 'D', 'F', 'J', 'K', 'L'];
  const SWIPES = [{ n: '↑', dx: 0, dy: -1 }, { n: '↓', dx: 0, dy: 1 }, { n: '←', dx: -1, dy: 0 }, { n: '→', dx: 1, dy: 0 }];
  const el = (id) => document.getElementById(id);
  let padPrev = [], keyQ = [], swipeQ = [], sw = null;

  addEventListener('keydown', (e) => {
    if (!G.QTE.active) return;
    const k = e.key && e.key.length === 1 ? e.key.toUpperCase() : null;
    if (k && /[A-Z]/.test(k)) { keyQ.push(k); e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  const down = (e) => { if (!G.QTE.active) return; sw = { x: e.clientX, y: e.clientY, id: e.pointerId }; e.preventDefault(); };
  const move = (e) => {
    if (!G.QTE.active || !sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y, l = Math.hypot(dx, dy);
    if (l > 45) { swipeQ.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '→' : '←') : (dy > 0 ? '↓' : '↑')); sw = null; }
  };

  G.QTE = {
    active: false, lastEnd: -99, seen: 0,
    mode() { return G.TOUCH && G.UI.device !== 'pad' ? 'touch' : G.UI.device === 'pad' ? 'pad' : 'kbm'; },
    want(boss) { // should this boss attack become a clash?
      const p = G.player, c = p.combat;
      if (this.active || G.locked || G.Tut.active || p.hp <= 0 || G.realNow - this.lastEnd < 4.5) return false;
      if (c.action && (c.action.kind === 'grab' || c.action.kind === 'counter')) return false;
      const d = boss.center.distanceTo(p.center);
      if (boss.type.flyer ? d > 15 : d > (boss.type.boss ? 11 : 7) || p.mode !== 'ground') return false;
      return this.seen === 0 || Math.random() < 0.7;
    },
    start(boss) {
      const wave = G.director.wave || 1, m = this.mode();
      const n = Math.min(6, 2 + Math.floor((wave - 1) / 2) + (boss.type.flyer ? 1 : 0) + (boss.type.boss ? 1 : 0));
      const pool = m === 'pad' ? PAD.map((b) => b.n) : m === 'kbm' ? KEYS : SWIPES.map((s) => s.n);
      const seq = []; for (let i = 0; i < n; i++) { let s; do s = pool[Math.floor(Math.random() * pool.length)]; while (s === seq[i - 1]); seq.push(s); }
      Object.assign(this, { active: true, boss, seq, i: 0, m, t: 0, win: Math.max(0.6, 1.15 - (wave - 1) * 0.06) * (this.seen === 0 ? 1.4 : 1), intro: 0.45, res: null });
      this.seen++; keyQ = []; swipeQ = []; padPrev = this.padState();
      boss.mv.set(0, 0, 0); boss.vel.set(0, 0, 0); boss.setState(boss.flying ? 'skyQte' : 'qte');
      const p = G.player; p.combat.action = null; p.combat.buffer = null; p.yaw = Math.atan2(boss.pos.x - p.pos.x, boss.pos.z - p.pos.z);
      G.camRig.zoomFx = 1; G.Audio.warn(); G.Audio.whoosh(1.8); G.camRig.shake(0.15);
      const box = el('qte'); box.hidden = false; box.className = 'm-' + m; document.body.classList.add('qte');
      el('qteHead').textContent = boss.type.dark ? 'Dark Santa attacks!' : boss.type.boss ? 'Bunzilla attacks!' : boss.type.flyer ? 'Shadow Bunny attacks!' : 'Monster rabbit attacks!';
      el('qteHint').textContent = m === 'pad' ? 'Press the buttons in order' : m === 'kbm' ? 'Type the keys in order' : 'Swipe in each direction';
      this.render();
      if (G.TOUCH) { box.onpointerdown = down; box.onpointermove = move; }
    },
    padState() { const g = navigator.getGamepads ? [...navigator.getGamepads()].find((x) => x && x.connected) : null; return g ? g.buttons.map((b) => b.pressed) : []; },
    glyph(s) {
      if (this.m === 'pad') { const b = PAD.find((x) => x.n === s); return `<b class="qg pad" style="--c:${b.c}">${s}</b>`; }
      return `<b class="qg ${this.m}">${s}</b>`;
    },
    render() {
      el('qteSeq').innerHTML = this.seq.map((s, i) => `<span class="${i < this.i ? 'ok' : i === this.i ? 'cur' : ''}">${this.glyph(s)}</span>`).join('');
      el('qteNow').innerHTML = this.i < this.seq.length ? this.glyph(this.seq[this.i]) : '';
    },
    // returns the first input entered this frame (null if none)
    poll() {
      if (this.m === 'kbm') return keyQ.shift() || null;
      if (this.m === 'touch') return swipeQ.shift() || null;
      const now = this.padState(); let got = null;
      for (const b of PAD) if (now[b.i] && !padPrev[b.i]) { got = b.n; break; }
      padPrev = now; return got;
    },
    update(rdt) {
      if (!this.active) return;
      const boss = this.boss;
      if (this.res) { this.t += rdt; if (this.t > 0.55) this.finish(); return; }
      if (G.paused) return;
      if (!boss.alive || !boss.active) return this.end(true);
      if (this.intro > 0) { this.intro -= rdt; this.poll(); el('qteRing').style.strokeDashoffset = 0; return; }
      this.t += rdt;
      el('qteRing').style.strokeDashoffset = (G.clamp(this.t / this.win, 0, 1) * 283).toFixed(1);
      const got = this.poll();
      if (got) {
        if (got === this.seq[this.i]) {
          this.i++; this.t = 0; G.Audio.block(); G.camRig.shake(0.06); el('qteNow').classList.remove('pop'); void el('qteNow').offsetWidth; el('qteNow').classList.add('pop');
          if (this.i >= this.seq.length) return this.end(true);
          this.render();
        } else return this.end(false);
      } else if (this.t > this.win) return this.end(false);
    },
    end(ok) {
      this.res = ok ? 'win' : 'lose'; this.t = 0; this.render();
      const box = el('qte'); box.classList.add(ok ? 'win' : 'lose');
      el('qteNow').innerHTML = ok ? '<b class="qres">Blocked!</b>' : '<b class="qres">Too slow!</b>';
    },
    finish() { // play out the result at normal speed
      const boss = this.boss, p = G.player, c = p.combat, ok = this.res === 'win';
      this.active = false; this.lastEnd = G.realNow; G.camRig.zoomFx = 0; el('qte').hidden = true; el('qte').className = ''; document.body.classList.remove('qte');
      if (!boss.alive) return;
      const dir = new THREE.Vector3().subVectors(boss.center, p.center).normalize();
      if (ok) {
        G.Audio.counter(); G.hitstop(0.1); G.camRig.shake(0.35);
        if (boss.flying) { // knocked clean out of the sky
          boss.setState('skyHit'); boss.receiveHit({ dmg: 5, power: 5, dir, spike: true });
          c.action = null; G.UI.toast('Sky Block!', 'big');
        } else {
          boss.setState('circle'); c.qteCounter(boss); G.UI.toast('Blocked & Countered!', 'big');
        }
        c.addCombo(3, 'counter');
      } else {
        p.inv = 0; c.action = null;
        if (boss.type.boss && !boss.flying && boss.punish) { boss.setState('bIdle'); boss.punish(p); return; } // Bunzilla makes you pay: choke slam or drop kick
        boss.setState(boss.flying ? 'skyRec' : 'recover');
        p.takeHit(boss.type.dmg * 1.3, boss.pos, 2.2); G.camRig.shake(0.5);
        G.UI.toast(boss.type.dark ? 'Dark Santa got you!' : boss.type.boss ? 'Bunzilla flattens you!' : boss.type.flyer ? 'The Shadow Bunny got you!' : 'Bunny punch!', 'hint');
      }
    },
  };
})();
