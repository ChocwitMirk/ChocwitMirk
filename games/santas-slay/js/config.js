// Global namespace + tunables. Every gameplay number lives here so it can be tuned in one place.
window.G = window.G || {};

G.CFG = {
  R: 1.2e6,            // game-scale planet radius (m). Real Earth is 6.37e6; smaller makes curvature readable from orbit.
  atmoScale: 8000,     // scale height for atmospheric density
  karman: 60000,       // where the sky is fully black
  ceiling: 160000,     // soft altitude cap

  ground: {
    walk: 1.39, run: 4.17, sprint: 9.72,          // 5 / 15 / 35 km/h
    accel: 40, decel: 32, turnRate: 13,
    hyperDelay: 0.35, hyperRamp: 3.4, hyperMax: 360, // hold sprint: build up to just past the sound barrier (~1300 km/h)
    jumpV: 10.5, gravity: 26, airControl: 0.5, hardLandV: 19,
  },

  flight: {
    hover: 6.94, normal: 41.7, fast: 166.7, mach: 343,  // 25 / 150 / 600 / 1235 km/h
    boostLow: 400, boostMid: 1600, boostSpace: 9000,     // boost ceilings near ground / ~12 km / space
    accel: 24, boostAccelK: 0.85, decel: 14,
    turnResp: 6.5, turnMin: 0.9, vertical: 14,
    takeoffV: 12, powerTakeoffV: 55, boomCooldown: 3,
    energy: 60, freeClimb: 8, recharge: 12, sink: 3.5, sinkRate: 1.4, // 60 s of flight per launch; without boost you glide and slowly sink
  },

  combat: {
    close: 2.4, lunge: 9, fly: 26, air: 60, contact: 1.15,
    buffer: 0.42, grace: 2.6, missLimit: 3, counterRange: 7.5,
    milestones: [5, 10, 20, 30, 50],
    milestoneNames: ['Merry', 'Jolly', 'Festive Fury', 'Yuletide Rage', 'Christmas Miracle'],
  },

  cam: { ground: 5.0, combat: 6.6, hover: 7.2, flightMin: 7.5, flightMax: 14, fov: 62 },
};

G.SET = {
  quality: 'high', renderScale: 1, sens: 1, invertY: false,
  shake: 1, bank: 1, combatCam: true, fovFx: true, speedFx: true, shadows: true,
  difficulty: 2, enemyCount: 7, element: 'wind', post: false, music: 0.5, musicMuted: false, keyHints: true, gore: true,
};
G.DEBUG = { on: false, lines: false, slowmo: false, god: false };

(function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem('els-settings') || '{}');
    Object.assign(G.SET, s);
    if ((s.v || 1) < 3) G.SET.post = !matchMedia('(pointer: coarse)').matches; // verified on a real GPU: same colours as direct rendering
    G.SET.v = 3;
  } catch (e) { /* storage unavailable */ }
  const touch = matchMedia('(pointer: coarse)').matches;
  G.TOUCH = touch;
  if (touch && !G.SET._chosen) { G.SET.quality = 'medium'; G.SET.enemyCount = 5; G.SET.post = false; } // phones: sharp + shadows, effects opt-in
})();
G.saveSettings = () => { try { localStorage.setItem('els-settings', JSON.stringify(G.SET)); } catch (e) {} };

// Small math helpers shared by every module
G.clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
G.lerp = (a, b, t) => a + (b - a) * t;
G.sstep = (a, b, x) => { const t = G.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
G.damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
G.wrapAngle = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
G.dampAngle = (a, b, rate, dt) => a + G.wrapAngle(b - a) * (1 - Math.exp(-rate * dt));
G.rand = (a, b) => a + Math.random() * (b - a);
G.density = (alt) => Math.exp(-Math.max(0, alt) / G.CFG.atmoScale);
G.now = 0;              // game clock (scaled)
G.realNow = 0;
G.origin = { x: 0, z: 0 }; // floating origin: absolute world = local + origin
