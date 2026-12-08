// Audio: every game sound is one of the recorded effects in assets/sfx.mp3 (a sprite; offsets in G.SFX_MAP).
// Title music (music.mp3) plays on the title screen only; battle music (battle.mp3) plays once the fight starts.
G.Audio = (function () {
  let ctx = null, master, music = null, battle = null, sfxBuf = null, voiceUntil = 0, battleOn = false;
  let windT = 0, rumbleT = 0, lastHoho = -1e9;
  const last = {}, waiting = [];
  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
    fetch('assets/sfx.mp3').then((x) => x.arrayBuffer()).then((a) => new Promise((res, rej) => ctx.decodeAudioData(a, res, rej)))
      .then((b) => { sfxBuf = b; while (waiting.length) waiting.shift()(); }).catch(() => {});
  }
  const ok = () => ctx && ctx.state === 'running' && sfxBuf;
  // play one variant of a recorded sound
  function play(name, vol = 1, rate = 1, o = {}) {
    if (!ok() || !G.SFX_MAP || !G.SFX_MAP[name]) return false;
    const list = G.SFX_MAP[name]; let i = o.pick != null ? o.pick % list.length : Math.floor(Math.random() * list.length);
    if (o.pick == null && list.length > 2 && i === last[name]) i = (i + 1) % list.length; last[name] = i;
    const [off, len] = list[i], t = ctx.currentTime + (o.delay || 0);
    if (o.voice) { if (t < voiceUntil) return true; voiceUntil = t + len + 0.15; }
    const src = ctx.createBufferSource(); src.buffer = sfxBuf; src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * (o.jit != null ? o.jit : 0.05));
    const g = ctx.createGain(); g.gain.value = vol; src.connect(g);
    if (o.lowpass) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lowpass; g.connect(f); f.connect(master); } else g.connect(master);
    src.start(t, off, len + 0.02);
    return true;
  }
  let musicFade = 0;
  return {
    start,
    get music() { return music; },
    get ready() { return !!sfxBuf; },
    whenReady(fn) { if (sfxBuf) fn(); else waiting.push(fn); },
    startMusic() { // title-screen only
      try { if (!music) { music = new Audio('assets/music.mp3'); music.loop = true; } music.currentTime = 0; musicFade = 1; music.volume = G.SET.musicMuted ? 0 : G.SET.music; const p = music.play(); if (p && p.catch) { p.catch(() => {}); return p; } return Promise.resolve(); } catch (e) {}
    },
    stopMusic() { musicFade = -1; },
    tickMusic(dt) {
      if (battle) { if (battleOn) { const want = (G.SET.musicMuted ? 0 : G.clamp(+G.SET.music, 0, 1) * 0.55); battle.volume = Math.min(want, battle.volume + dt / 2.5); if (battle.volume > want) battle.volume = want; } else { battle.volume = Math.max(0, battle.volume - dt / 1.5); if (battle.volume <= 0.001 && !battle.paused) battle.pause(); } }
      if (!music) return;
      if (musicFade < 0) { music.volume = Math.max(0, music.volume - dt / 1.5); if (music.volume <= 0.001) { music.pause(); musicFade = 0; } return; }
      if (musicFade > 0) { const v = G.SET.musicMuted ? 0 : G.clamp(+G.SET.music, 0, 1); if (Math.abs(music.volume - v) > 0.01) music.volume = v; }
    },
    update(speed, density, heat, inSpace, dt = 1 / 60) { // flight wind = recorded swoops, quicker and louder the faster Santa flies
      if (!ok()) return;
      const w = G.clamp(Math.pow(speed / 120, 0.7), 0, 1.4) * (0.15 + 0.85 * density) * (inSpace ? 0 : 1);
      windT -= dt;
      if (w > 0.25 && windT <= 0) { windT = G.clamp(0.9 - speed / 500, 0.22, 0.9) * G.rand(0.8, 1.2); play('swoop', Math.min(0.35, w * 0.22), 0.7 + Math.min(0.5, speed / 2000), { lowpass: 900 + Math.min(speed, 1500) * 2 }); }
      rumbleT -= dt;
      if (heat > 0.35 && rumbleT <= 0) { rumbleT = G.rand(0.35, 0.6); play('boulder', heat * 0.4, 0.5, { lowpass: 500 }); } // reentry roar
    },
    punch(power = 1, kind) { // a landed blow
      if (!ok()) return;
      play(kind === 'kick' ? 'kick' : 'punch', 0.5 + power * 0.14, 1.08 - Math.min(power, 3) * 0.06);
      if (power >= 2.2) play('ground', 0.15 + power * 0.06, 1.3, { lowpass: 1200 }); // weight under the heavy ones
      if (power >= 1.6 && Math.random() < 0.3) play('grunt', 0.32, 1.05, { voice: true });
    },
    hurt() { if (!ok()) return; play('punch', 0.7, 0.85); play('grunt', 0.6, 0.92, { voice: true, delay: 0.03 }); },
    block() { if (!ok()) return; play('punch', 0.3, 1.7); play('swish', 0.15, 1.6); },
    whoosh(power = 1) { // swings, dashes, throws
      if (!ok()) return;
      power >= 1.3 ? play('swish', Math.min(0.75, 0.3 + power * 0.15), 1.1 - Math.min(power, 3) * 0.12) : play('swoop', 0.22 + power * 0.12, 1);
    },
    swing(power = 1) { if (ok()) play('swoop', 0.16 + power * 0.1, 1.05); }, // quiet whoosh as an enemy attack starts
    impact(power = 1) { // landings, slams, things hitting the snow
      if (!ok()) return;
      if (power >= 0.6) play('boulder', Math.min(1, 0.35 + power * 0.45), 1.05 - Math.min(power, 1.5) * 0.15);
      else play('ground', 0.45 + power * 0.6, 1);
    },
    bodyFall(heavy) { if (ok()) heavy ? play('bodyfall', 0.75, 0.95) : play('fall', 0.6, 1.0); },
    boom() { // Jingle Blast (sonic boom)
      if (!ok()) return; play('boulder', 0.9, 0.7); play('swish', 0.6, 0.6, { delay: 0.05 }); this.rareHoho();
    },
    takedown() { if (!ok()) return; play('reveal', 0.6, 1); play('punch', 0.8, 0.8, { delay: 0.05 }); play('bodyfall', 0.7, 1, { delay: 0.4 }); },
    special() { if (!ok()) return; play('reveal', 0.75, 0.9); this.rareHoho(0.15); },
    rareHoho(delay = 0.3) { // "Ho ho ho" / "Merry Christmas": rare, only on Jingle Blasts and finishers
      if (!ok() || ctx.currentTime - lastHoho < 25 || Math.random() > 0.4) return;
      lastHoho = ctx.currentTime; play('hoho', 0.7, 1, { voice: true, delay, jit: 0.02 });
    },
    counter() { if (ok()) { play('bells', 0.5, 1, { jit: 0.03 }); play('swish', 0.3, 1.3); } }, // short sleigh-bell jingle
    warn() { if (ok()) play('swish', 0.08, 1.8, { lowpass: 3000 }); },
    chime(level = 0) { if (ok()) play('reveal', 0.25 + level * 0.07, 1.15); }, // combo milestones
    fight(n = 0) { if (!play('fight', 0.85, 1, { jit: 0 }) && n < 8) setTimeout(() => this.fight(n + 1), 350); }, // "three, two, one... fight!"
    // when each word lands in the countdown clip (seconds from its start)
    COUNT: [0.05, 1.1, 1.96, 2.83],
    startBattle(delay = 0) { // in-game soundtrack
      battleOn = true;
      setTimeout(() => { if (!battleOn) return; try { if (!battle) { battle = new Audio('assets/battle.mp3'); battle.loop = true; } battle.volume = 0; const p = battle.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }, delay * 1000);
    },
    stopBattle() { battleOn = false; },
  };
})();
