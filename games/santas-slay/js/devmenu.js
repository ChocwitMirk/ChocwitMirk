// Developer menu: open the pause menu and type "developer" (or enter it in the code box). Cheats, spawners and test
// triggers for building and testing the game.
(function () {
  const V = THREE.Vector3;
  G.DEV = { energy: false, meter: false, oneHit: false, timeScale: 1, unlocked: false };
  const $ = (id) => document.getElementById(id);

  function front(d = 8) { const p = G.player; return new V(p.pos.x + Math.sin(p.yaw) * d, 0, p.pos.z + Math.cos(p.yaw) * d); }
  function ground(v) { v.y = G.world.floorAt(v.x, v.z); return v; }
  const toast = (t) => G.UI.toast(t, 'hint');

  function spawn(type) {
    const D = G.director, p = G.player, at = ground(front(type === 'boss' ? 18 : type === 'dark' ? 12 : 7));
    const e = D.get(type);
    if (type === 'boss') { e.spawn(new V(at.x, at.y + 40, at.z)); e.boss = null; e.setState('bIntro'); e.bossAir = true; }
    else if (type === 'dark') { e.spawn(new V(at.x, at.y + 30, at.z)); e.ds = null; e.setState('dIntro'); e.flying = true; }
    else if (type === 'shadow') { e.spawn(new V(at.x, at.y + 10, at.z)); e.setState('sky'); }
    else { e.spawn(at); e.setState('alert'); }
    e.yaw = Math.atan2(p.pos.x - at.x, p.pos.z - at.z);
    toast(`Spawned ${e.type.label}`);
  }
  function igloo() {
    const I = G.Igloos, p = G.player, at = ground(front(14)); let slot = I.list.findIndex((g) => !g.alive); if (slot < 0) slot = I.list.length;
    I.get(slot).spawn(at.x, at.z, p.pos.x, p.pos.z, 20); toast('Spawned an igloo');
  }
  function killAll(gore) {
    for (const e of G.director.enemies) if (e.active && e.alive) { if (gore && e.gib) e.gib(new V(0, 0, 1)); else { e.alive = false; e.active = false; e.hp = 0; e.rig.root.visible = false; e.ind.visible = e.stunS.visible = false; } }
    for (const g of G.Igloos.list) if (g.alive) { if (gore) g.destroy(new V(0, 0, 1)); else { g.alive = g.active = false; g.mesh.visible = false; G.Igloos.removeBox(g.box); } }
  }
  function testAirFinisher() {
    const p = G.player, e = G.director.get('basic'), at = ground(front(2.5)); e.spawn(at); e.hp = 99;
    e.launch(new V(Math.sin(p.yaw), 0, Math.cos(p.yaw)), 0.5, 13);
    G.AirQTE.nextT = 0; setTimeout(() => { if (e.alive && e.airborne) G.AirQTE.start(e); }, 450);
  }
  function testClash() {
    const at = ground(front(4)), e = G.director.get('heavy'); e.spawn(at); e.yaw = Math.atan2(G.player.pos.x - at.x, G.player.pos.z - at.z);
    G.QTE.lastEnd = -99; setTimeout(() => { if (e.alive) G.QTE.start(e); }, 300);
  }

  function xr(kind) { G.Dev.close(true); const e = G.director.get(kind === 'ribs' ? 'heavy' : 'basic'), at = ground(front(2.6)); e.spawn(at); e.setState('alert'); e.yaw = Math.atan2(G.player.pos.x - at.x, G.player.pos.z - at.z); setTimeout(() => { e.update(0.016, G.player, G.world); G.XRay.start(kind, e); }, 150); }
  const SECTIONS = () => [
    ['Cheats', [
      ['tog', 'Invincible', () => G.DEBUG.god, (v) => (G.DEBUG.god = v)],
      ['tog', 'Infinite lives', () => G.DEV.infLives, (v) => { G.DEV.infLives = v; if (v) G.Lives.n = 3; G.UI.lives(); }],
      ['tog', 'Infinite flight energy', () => G.DEV.energy, (v) => (G.DEV.energy = v)],
      ['tog', 'Naughty finisher always ready', () => G.DEV.meter, (v) => (G.DEV.meter = v)],
      ['tog', 'One-hit kills', () => G.DEV.oneHit, (v) => (G.DEV.oneHit = v)],
      ['tog', 'Passive enemies (never attack)', () => G.DEBUG.passive, (v) => (G.DEBUG.passive = v)],
      ['tog', 'Hold waves (no auto next wave)', () => G.director.hold, (v) => (G.director.hold = v)],
      ['tog', 'X-ray on every brutal hit', () => G.XRay.always, (v) => (G.XRay.always = v)],
      ['tog', 'Debug overlay', () => G.DEBUG.on, (v) => { G.DEBUG.on = v; $('debug').hidden = !v; }],
      ['range', 'Game speed', () => G.DEV.timeScale, (v) => (G.DEV.timeScale = v), 0.1, 2, 0.05],
    ]],
    ['Powers', [
      ['btn', 'Unlock every move', () => { G.SET.unlockWave = 99; G.saveSettings && G.saveSettings(); toast('All moves unlocked'); }],
      ['btn', 'Unlock Laser Vision', () => { G.SET.laser = false; G.Laser.unlock(); toast('Laser Vision unlocked (hold L)'); }],
      ['btn', 'Reset unlocks to wave 1', () => { G.SET.unlockWave = 1; G.saveSettings && G.saveSettings(); toast('Moves locked again'); }],
      ['btn', 'Fill Naughty meter', () => { G.player.combat.meter = Math.max(1, G.player.combat.meter); }],
      ['btn', 'Candy cane in hand', () => { G.Cane.take(G.player); }],
    ]],
    ['Spawn enemies', [
      ['btn', 'Elf', () => spawn('basic')], ['btn', 'Bunny Thug', () => spawn('thug')], ['btn', 'Gingerbread man', () => spawn('ginger')], ['btn', 'Shield elf', () => spawn('defensive')], ['btn', 'Caster elf', () => spawn('ranged')],
      ['btn', 'Monster rabbit', () => spawn('heavy')], ['btn', 'Shadow Bunny', () => spawn('shadow')], ['btn', 'Bunzilla', () => spawn('boss')],
      ['btn', 'Dark Santa', () => spawn('dark')], ['btn', 'Easter Bunny (decoy)', () => spawn('decoy')], ['btn', 'The real Easter Bunny', () => { G.Dev.close(true); G.director.spawnSet(['king'], G.player.pos, 12, 16); }], ['btn', 'Elf igloo', igloo],
      ['btn', '5 elves', () => { for (let i = 0; i < 5; i++) spawn('basic'); }],
    ]],
    ['Spawn items', [
      ['btn', 'Hot Cocoa', () => G.Powerups.drop(front(4), 'cocoa')], ['btn', 'Peppermint Rush', () => G.Powerups.drop(front(4), 'cane')],
      ['btn', 'Snowflake', () => G.Powerups.drop(front(4), 'flake')], ['btn', 'Star', () => G.Powerups.drop(front(4), 'star')],
      ['btn', 'Bell', () => G.Powerups.drop(front(4), 'bell')], ['btn', 'Random', () => G.Powerups.drop(front(4))],
    ]],
    ['Waves', [
      ['btn', 'Next wave now', () => G.director.spawnWave(G.player.pos)],
      ['num', 'Jump to wave', (n) => { G.director.wave = Math.max(0, n - 1); G.director.spawnWave(G.player.pos); }],
      ['btn', 'Game over (reset run)', () => G.Lives.gameOver()],
      ['btn', 'Kill all (gore)', () => killAll(true)], ['btn', 'Clear all (quietly)', () => killAll(false)],
    ]],
    ['Santa', [
      ['btn', 'Full health', () => { G.player.hp = G.player.maxHp; }], ['btn', 'Low health (8%)', () => { G.player.hp = G.player.maxHp * 0.08; }],
      ['btn', 'Kill Santa', () => { const g = G.DEBUG.god; G.DEBUG.god = false; G.player.inv = 0; G.player.takeHit(9999, null, 1); G.DEBUG.god = g; }],
      ['btn', 'Refill flight energy', () => { G.player.energy = G.CFG.flight.energy; }],
      ['btn', 'Back to the plaza', () => G.debugTeleport(0)],
    ]],
    ['Story', [
      ['num', 'Jump to chapter', (n) => { killAll(false); G.Talk.on && G.Talk.end(); G.SET.storyCh = Math.min(6, Math.max(0, n - 1)); G.Dev.close(true); G.Story.begin(); }],
      ['btn', 'Skip to next story step', () => { G.Dev.close(true); killAll(false); if (G.Story.on) { G.Story.wait = null; G.Story.next(); } }],
      ['btn', 'Teleport to the city', () => { G.Town.build(); G.Dev.close(true); G.Story.teleport(G.Town.C); G.Town.peopleOn = true; }],
      ['btn', 'Sleigh Escape', () => { G.Dev.close(true); killAll(false); G.director.hold = true; G.Sleigh.start(() => { if (!G.Story.on) G.director.hold = false; }); }],
      ['btn', 'Jet Chase', () => { G.Dev.close(true); killAll(false); G.director.hold = true; G.Chase.start(() => { if (!G.Story.on) G.director.hold = false; }); }],
      ['btn', 'Sky Rings', () => { G.Dev.close(true); killAll(false); G.director.hold = true; G.Rings.start(() => { if (!G.Story.on) G.director.hold = false; }); }],
      ['btn', 'Present Rush (60 s bonus)', () => { G.Dev.close(true); killAll(false); G.director.hold = true; G.Bonus.start(() => { if (!G.Story.on) G.director.hold = false; }); }],
      ['btn', 'Reset story progress', () => { G.SET.storyCh = 0; G.SET.storyDone = false; G.saveSettings && G.saveSettings(); toast('Story progress reset'); }],
    ]],
    ['Test moments', [
      ['btn', 'Play the story intro', () => { G.Dev.close(true); G.forceStory = true; G.Cutscene.intro(() => {}); }],
      ['btn', 'Story beat: Bunzilla', () => { G.SET.beats = {}; G.Dev.close(true); G.Cutscene.beat('bunzilla', G.director.enemies.find((e) => e.active && e.type.boss)); }],
      ['btn', 'Reset story (replays on next Play)', () => { G.SET.storySeen = false; G.SET.beats = {}; G.saveSettings && G.saveSettings(); toast('Story will replay'); }],
      ['btn', 'X-ray: skull', () => xr('skull')], ['btn', 'X-ray: ribs', () => xr('ribs')], ['btn', 'X-ray: spine', () => xr('spine')],
      ['btn', 'Air finisher prompt', testAirFinisher], ['btn', 'Boss clash', testClash],
      ['btn', 'Sonic boom', () => G.player.onSonicBoom()], ['btn', 'Slow-mo beat', () => G.slowmo(0.2, 1)],
      ['btn', 'Wave unlock card', () => { G.Unlocks.queue.push('naughty'); G.Unlocks.showNext(); }],
    ]],
  ];

  function build() {
    const box = $('devBody'); box.innerHTML = '';
    for (const [title, items] of SECTIONS()) {
      const sec = document.createElement('section'); sec.innerHTML = `<h3>${title}</h3>`; const row = document.createElement('div'); row.className = 'devrow'; sec.appendChild(row);
      for (const [kind, label, a, b, mn, mx, st] of items) {
        if (kind === 'btn') { const bt = document.createElement('button'); bt.textContent = label; bt.onclick = () => { try { a(); } catch (err) { toast('Dev: ' + err.message); } refresh(); }; row.appendChild(bt); }
        else if (kind === 'tog') { const l = document.createElement('label'); l.className = 'devtog'; l.innerHTML = `<input type="checkbox"><span>${label}</span>`; const i = l.querySelector('input'); i.checked = !!a(); i.onchange = () => b(i.checked); l._sync = () => (i.checked = !!a()); row.appendChild(l); }
        else if (kind === 'range') { const l = document.createElement('label'); l.className = 'devtog wide'; l.innerHTML = `<span>${label} <b></b></span><input type="range" min="${mn}" max="${mx}" step="${st}">`; const i = l.querySelector('input'), o = l.querySelector('b'); i.value = a(); o.textContent = (+i.value).toFixed(2) + '×'; i.oninput = () => { b(+i.value); o.textContent = (+i.value).toFixed(2) + '×'; }; row.appendChild(l); }
        else if (kind === 'num') { const l = document.createElement('label'); l.className = 'devtog'; l.innerHTML = `<span>${label}</span><input type="number" min="1" max="99" value="${(G.director.wave || 0) + 1}" style="width:64px"><button>Go</button>`; const i = l.querySelector('input'); l.querySelector('button').onclick = () => { a(Math.max(1, i.value | 0)); refresh(); }; row.appendChild(l); }
      }
      box.appendChild(sec);
    }
  }
  function refresh() {
    document.querySelectorAll('#devBody .devtog').forEach((l) => l._sync && l._sync());
    const p = G.player, D = G.director, alive = D.enemies.filter((e) => e.active && e.alive).length;
    $('devStats').textContent = `Wave ${D.wave} (best ${G.SET.bestWave || 0}) · ${G.Lives.n} lives · ×${D.hpMul().toFixed(2)} enemy hp · ×${D.dmgMul().toFixed(2)} dmg · ${alive} enemies · ${G.Igloos.aliveCount()} igloos · Santa ${Math.ceil(p.hp)}/${p.maxHp} hp · ${Math.round(p.energy)} energy · moves unlocked to wave ${G.SET.unlockWave || 1}`;
  }
  G.Dev = {
    open() {
      if (!G.DEV.unlocked) { G.DEV.unlocked = true; toast('Developer menu unlocked'); }
      G.UI.closeAll(true); G.paused = true; build(); refresh(); $('dev').hidden = false; G.Audio.chime && G.Audio.chime();
      try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
    },
    close(resume) { $('dev').hidden = true; if (resume) G.UI.closeAll(); else G.UI.show('menu'); },
    get isOpen() { return !$('dev').hidden; },
  };

  const WORD = 'developer'; let m = 0;
  addEventListener('keydown', (e) => {
    const dev = $('dev');
    if (dev && !dev.hidden) { // Esc / P go back to the pause menu
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); G.Dev.close(false); }
      else if (!(e.target && e.target.tagName === 'INPUT')) e.stopImmediatePropagation();
      return;
    }
    const menu = $('menu'); if (!menu || menu.hidden || !e.key || e.key.length !== 1) { m = 0; return; }
    if (e.target && e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase(); m = k === WORD[m] ? m + 1 : k === WORD[0] ? 1 : 0;
    if (m > 0) { e.preventDefault(); e.stopImmediatePropagation(); } // typing the code must not trigger game keys (P closes the menu)
    if (m === WORD.length) { m = 0; G.Dev.open(); }
  }, true);
  setTimeout(function wire() {
    const c = $('devCode'); if (!c) return setTimeout(wire, 300);
    c.addEventListener('input', () => { if (c.value.trim().toLowerCase() === 'developer') { c.value = ''; c.blur(); G.Dev.open(); } });
    $('devResume').onclick = () => G.Dev.close(true); $('devBack').onclick = () => G.Dev.close(false);
    setInterval(() => { if (G.Dev.isOpen) refresh(); }, 500);
  }, 0);
})();
