// First-play tutorial (practice each fighting mechanic against training elves), then the "3, 2, 1, FIGHT!" countdown.
// Nothing can move or attack until the countdown says FIGHT.
(function () {
  const V = THREE.Vector3;
  const KEYS = {
    pad: { attack: 'X', counter: 'Y', dodge: 'B', stun: 'LB', launch: 'RB', snowball: 'D-pad ◀', special: 'D-pad ▲', slam: 'RS (click)', wave: 'D-pad ▼', laser: 'hold D-pad ▼', stick: 'the left stick' },
    kbm: { attack: 'Left-click', counter: 'Right-click', dodge: 'Q', stun: 'E', launch: 'R', snowball: 'B', special: 'T', slam: 'X', wave: 'G', laser: 'L', stick: 'WASD' },
    touch: { attack: 'Strike', counter: 'Counter', dodge: 'Dodge', stun: 'Stun', launch: 'Launch', grab: 'Grab', knee: 'Knee', slam: 'Slam', toss: 'Toss', choke: 'Choke', snowball: 'Snow', special: 'Naughty', slam: 'Slam', wave: 'Wave', laser: 'Laser', stick: 'the move stick' },
  };
  const STEPS = [
    { title: 'Strike', need: { hit: 4 }, label: 'hits',
      text: (k) => `Tap ${k.attack} to punch. Push ${k.stick} toward an elf to pick your target. Santa leaps to whoever you point at.` },
    { title: 'Counter', need: { counter: 2 }, label: 'counters', attack: 'yellow',
      text: (k) => `When a <i class="ty">yellow ✦</i> flashes over an elf, it's about to hit you. Press ${k.counter} just before it lands. A counter always wins.` },
    { title: 'Dodge', need: { dodge: 2 }, label: 'dodges', attack: 'red',
      text: (k) => `A <i class="tr">red ✦</i> can't be countered. Press ${k.dodge} with a direction to dash out of the way.` },
    { move: 'frost', title: 'Frost the big ones', need: { stun: 1 }, label: 'frosted', heavy: true,
      text: (k) => `The monster rabbit shrugs off punches. Face it and press ${k.stun} to frost it, then strike while it's frozen.` },
    { move: 'launch', title: 'Up the Chimney', need: { launch: 1, air: 2 }, label: 'launch + air hits',
      text: (k) => `Press ${k.launch} to knock an elf into the sky. Santa flies up after it, so keep tapping ${k.attack} to juggle it.` },
    { move: 'grab', title: 'Grapple', need: { grab: 1, gmove: 1 }, label: 'grab + move',
      text: (k) => `Hit the same elf 3 times in a row (or get blocked) and a <i class="ty">Grab</i> prompt appears. Press ${k.grab || k.launch} to grab, then ${k.knee || k.attack} knees, ${k.slam || k.launch} slam, ${k.toss || k.dodge} toss or ${k.choke || k.stun} choke.` },
    { move: 'snow', title: 'Snowballs', need: { throw: 1 }, label: 'throws',
      text: (k) => `Press ${k.snowball} to scoop snow, then press it again to throw. Hold it to charge a bigger one. Getting hit makes you drop it!` },
    { move: 'snow', title: 'Mix it up: COMBOS!', need: { mix: 1 }, label: 'combos',
      text: (k) => `Chain <i class="ty">different</i> moves within 2 seconds: punch ${k.attack}, then a snowball ${k.snowball}, then a slam or a launch. Every new kind of move in the chain adds damage (up to ×2.2) and pops a <i class="ty">COMBO!</i> Punch → snowball → slam is the Snowplow.` },
    { move: 'naughty', title: 'Naughty List', need: { special: 1 }, label: 'finishers', meter: true,
      text: (k) => `Landing hits fills the Naughty List meter. It's ready now: get close to an elf and press ${k.special} for a finisher.` },
  ];
  // moves taught later, when they unlock (not in the opening tutorial)
  const EXTRA = {
    slam: { title: 'Chimney Drop', text: (k) => `In the air, press ${k.slam} to dive head-first into the snow. Drop again and again — the exhaust gauge only overheats after three in a row, then vents in a second. It's the only way to finish Bunzilla: snowball him 3–5 times to stun him, punch him 10 times while he's dizzy, then SLAM.` },
    laser: { title: 'Laser Vision', text: (k) => `You took Dark Santa's eyes! Press and hold ${k.laser} to burn a laser from Santa's eyes wherever you look — it locks onto the nearest enemy. Let go before the heat gauge maxes out.` },
    shout: { title: 'Frost Shout', text: (k) => `Hold ${k.stun} to suck in the snow, then let go to roar a ring of ice that throws everyone back.` },
    wave: { title: 'Jingle Wave', text: (k) => `Press ${k.wave} for a shockwave stomp that knocks down everything around you.` },
  };
  const el = (id) => document.getElementById(id);

  G.Tut = {
    card(id) { // title + text for a move's unlock card
      const s = STEPS.find((x) => x.move === id) || EXTRA[id]; if (!s) return null;
      const k = this.keys(), kk = {}; for (const n in k) kk[n] = n === 'stick' ? k[n] : `<b class="tk">${k[n]}</b>`; return { title: s.title, html: s.text(kk) };
    },
    active: false, i: 0, got: {}, doneT: 0, atkT: 0,
    keys() { return G.TOUCH && G.UI.device !== 'pad' ? KEYS.touch : KEYS[G.UI.device === 'pad' ? 'pad' : 'kbm']; },
    start(onDone) {
      this.active = true; this.onDone = onDone; this.i = 0; this.mobs = [];
      this.steps = STEPS.filter((s) => !s.move || G.Unlocks.has(s.move));
      G.DEBUG.passive = true; G.director.hold = true; document.body.classList.add('tut');
      el('tut').hidden = false;
      el('tutSkip').onclick = (e) => { e.stopPropagation(); this.next(); };
      el('tutEnd').onclick = (e) => { e.stopPropagation(); this.finish(); };
      this.enter();
    },
    enter() {
      const s = this.steps[this.i]; this.got = {}; this.doneT = 0; this.atkT = 1.5; this.stepT = 0;
      if (s.meter) { const c = G.player.combat; c.meter = Math.max(1, c.meter); }
      this.render();
    },
    render() {
      const s = this.steps[this.i], k = this.keys(), b = (x) => `<b class="tk">${x}</b>`, kk = {}; for (const n in k) kk[n] = n === 'stick' ? k[n] : b(k[n]);
      const have = Object.keys(s.need).reduce((a, n) => a + Math.min(this.got[n] || 0, s.need[n]), 0), want = Object.values(s.need).reduce((a, n) => a + n, 0);
      el('tutHead').textContent = `Tutorial · ${this.i + 1} of ${this.steps.length}`;
      el('tutTitle').textContent = s.title;
      el('tutText').innerHTML = s.text(kk);
      el('tutProg').innerHTML = Array.from({ length: want }, (_, j) => `<i class="${j < have ? 'on' : ''}"></i>`).join('') + `<span>${s.label}</span>`;
      this.lastDev = G.UI.device;
    },
    ev(name, v) {
      if (!this.active || this.doneT) return;
      const s = this.steps[this.i]; if (!(name in s.need)) return;
      if (name === 'air' && !(this.got.launch > 0)) return; // juggle hits count after a launch
      this.got[name] = (this.got[name] || 0) + 1; this.render();
      if (Object.keys(s.need).every((n) => (this.got[n] || 0) >= s.need[n])) { this.doneT = 1.1; G.UI.toast(this.i + 1 < this.steps.length ? 'Nice!' : 'Ready to slay!', 'big'); G.Audio.chime(2); }
    },
    next() { this.doneT = 0; if (++this.i >= this.steps.length) this.finish(); else this.enter(); },
    finish() {
      if (!this.active) return; this.active = false; G.DEBUG.passive = false; document.body.classList.remove('tut'); el('tut').hidden = true;
      G.SET.tutDone = true; G.saveSettings();
      for (const e of G.director.enemies) if (e.active && e.alive) { G.fx.snowBurst(e.pos, 0.6); e.active = false; e.alive = false; e.rig.root.visible = false; e.ind.visible = e.stunS.visible = false; if (e.glowLight) e.glowLight.intensity = 0; }
      const c = G.player.combat; c.snowball = false; c.combo = 0; c.meter = 0; c.meterProg = 0;
      if (this.onDone) this.onDone();
    },
    spawn(type, n) {
      const p = G.player, w = G.world; let have = G.director.enemies.filter((e) => e.active && e.alive && e.type.name === type).length;
      while (have < n) {
        const a = Math.random() * 6.283, r = G.rand(6, 9), x = p.pos.x + Math.cos(a) * r, z = p.pos.z + Math.sin(a) * r;
        const e = G.director.get(type); e.spawn(new V(x, w.floorAt(x, z), z)); e.hp = e.type.hp * 3; G.fx.snowBurst(e.pos, 0.5); have++;
      }
    },
    update(dt) {
      if (!this.active) return;
      const s = this.steps[this.i], p = G.player; this.stepT += dt;
      if (G.UI.device !== this.lastDev) this.render();
      p.hp = p.maxHp; // practice: no knockouts
      if (s.meter && p.combat.meter < 1 && !this.doneT) p.combat.meter = 1;
      this.spawn('basic', 2); if (s.heavy) this.spawn('heavy', 1);
      if (s.attack && !this.doneT) { // one elf at a time attacks so there's a clear telegraph to react to
        const all = G.director.enemies.filter((e) => e.active && e.alive && e.type.name === 'basic');
        for (const e of all) if (e.unblock && e.state !== 'prepare' && e.state !== 'attack') e.unblock = false;
        this.atkT -= dt;
        if (this.atkT <= 0 && !all.some((e) => e.isThreat())) {
          const e = all.filter((x) => (x.state === 'circle' || x.state === 'approach') && x.pos.distanceTo(p.pos) < 9).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0];
          if (e) { e.unblock = s.attack === 'red'; e.beginPrepare(1.7); this.atkT = 2.6; }
        }
      }
      if (this.doneT) { this.doneT -= dt; if (this.doneT <= 0) this.next(); }
    },
  };

  // "Three, two, one... FIGHT!" in sync with the voice clip; the game is locked until FIGHT.
  G.Countdown = {
    run(onFight) {
      G.locked = true; const box = el('count');
      const show = (txt, cls) => { box.innerHTML = `<span class="${cls || ''}">${txt}</span>`; box.hidden = false; };
      let started = false;
      const go = (withVoice) => {
        if (started) return; started = true;
        if (withVoice) G.Audio.fight();
        const T = G.Audio.COUNT;
        ['3', '2', '1'].forEach((n, i) => setTimeout(() => show(n), T[i] * 1000));
        setTimeout(() => { show('FIGHT!', 'f'); G.locked = false; onFight && onFight(); }, T[3] * 1000);
        setTimeout(() => { box.hidden = true; box.innerHTML = ''; }, T[3] * 1000 + 1100);
      };
      G.Audio.whenReady(() => go(true));
      setTimeout(() => go(false), 3000); // sounds didn't load: count down silently
    },
  };

  // Move unlocks: you start with Strike, Counter, Dodge and flight, and earn the rest by reaching later waves.
  // Progress is saved, so your arsenal keeps growing across play sessions.
  G.Unlocks = {
    ORDER: [
      { id: 'frost', wave: 2, name: 'Frost Stun' }, { id: 'snow', wave: 2, name: 'Snowballs' }, { id: 'launch', wave: 3, name: 'Up the Chimney' },
      { id: 'grab', wave: 4, name: 'Grapple' }, { id: 'slam', wave: 5, name: 'Dive Slam' }, { id: 'shout', wave: 6, name: 'Frost Shout' },
      { id: 'wave', wave: 6, name: 'Jingle Wave' }, { id: 'naughty', wave: 7, name: 'Naughty List finisher' },
    ],
    level() { return G.SET.unlockWave || 1; },
    has(id) { const m = this.ORDER.find((x) => x.id === id); return !m || m.wave <= this.level(); },
    reach(wave) {
      const old = this.level(); if (wave <= old) return;
      G.SET.unlockWave = wave; G.saveSettings && G.saveSettings();
      for (const m of this.ORDER) if (m.wave > old && m.wave <= wave) this.queue.push(m.id);
      this.showNext();
    },
    locked(id) { const m = this.ORDER.find((x) => x.id === id); if (m && G.realNow - (this.lastLock || 0) > 1.5) { this.lastLock = G.realNow; G.UI.toast(`${m.name} unlocks at wave ${m.wave}`, 'hint'); } },
    queue: [],
    showNext() {
      const box = document.getElementById('unlock'); if (!box || !box.hidden || !this.queue.length) return;
      const id = this.queue.shift(), c = G.Tut.card(id), m = this.ORDER.find((x) => x.id === id); if (!c) return this.showNext();
      box.innerHTML = `<div class="uh">New move unlocked!</div><div class="ut">${m ? m.name : c.title}</div><div class="ux">${c.html}</div>`;
      box.hidden = false; G.Audio.chime(3); G.UI.toast('NEW MOVE!', 'boom');
      clearTimeout(this.t); this.t = setTimeout(() => { box.hidden = true; this.showNext(); }, 9000);
      box.onclick = () => { box.hidden = true; clearTimeout(this.t); this.showNext(); };
    },
  };
})();
