// Central tuning values. Everything a designer is likely to tweak lives here.

const sun = [0.2, 0.085, -1.0];
const sl = Math.hypot(...sun);

export const CONFIG = {
  waterLevel: 0,

  world: {
    size: 1600,      // terrain square edge, metres
    segments: 288,   // terrain grid resolution
    heightRange: 16, // height texture encodes [-16, +16] m
  },

  sunDir: sun.map((v) => v / sl),

  // Linear-space colours used by custom shaders.
  palette: {
    zenith: [0.006, 0.003, 0.035],
    upper: [0.075, 0.018, 0.2],
    horizon: [0.62, 0.1, 0.36],
    horizonSun: [1.0, 0.36, 0.16],
    fog: [0.42, 0.08, 0.3],
    sunCore: [6.0, 4.2, 1.0],
    sunEdge: [5.0, 0.5, 1.6],
    neonCyan: [0.1, 2.6, 3.2],
    neonPink: [3.2, 0.25, 2.2],
    waterDeep: [0.004, 0.025, 0.09],
    waterMid: [0.01, 0.2, 0.32],
    waterShallow: [0.05, 0.55, 0.52],
    sand: [0.7, 0.42, 0.36],
    foam: [0.92, 0.95, 1.0],
  },

  fogDensity: 0.00105,

  // Gerstner swell. dir is normalised at load. s = steepness (sum must stay < 1).
  waves: [
    { dir: [1.0, 0.28], L: 64, s: 0.12 },
    { dir: [0.62, 1.0], L: 33, s: 0.13 },
    { dir: [-0.45, 1.0], L: 19, s: 0.12 },
    { dir: [1.0, -0.7], L: 11.5, s: 0.11 },
    { dir: [0.2, -1.0], L: 7.2, s: 0.1 },
    { dir: [-1.0, -0.15], L: 4.4, s: 0.08 },
  ],
  waveTimeScale: 0.85,

  boat: {
    gravity: 9.8,
    buoyancy: 45,
    waterDampY: 6.5,
    restRide: 0.32,      // origin height above surface target at rest (before buoyant sag)
    planeRide: 0.24,     // extra ride height when planing
    topSpeed: 47,        // asymptote; real top ≈ 39 m/s (Hydro Thunder pace; was 40)
    boostSpeed: 72,      // was 58
    accel: 27,           // was 22
    brake: 26,
    reverseAccel: 9,
    reverseSpeed: 9,
    dragLin: 0.05,
    dragQuad: 0.002,
    surf: 0.35,          // how strongly wave slopes push the boat
    grip: 4.2,
    driftGrip: 1.1,
    turnRate: 1.75,
    driftTurnMul: 1.55,
    yawResponse: 7,
    bowRise: 0.075,
    pitchK: 38, pitchD: 8.5,
    rollK: 30, rollD: 7,
    boostDrain: 0.3,
    boostRegen: 0.025,   // slow trickle: boost mostly comes from canisters on the course (was 0.09)
    radius: 1.9,
    maxHealth: 100,
  },

  spawn: { x: 0, z: 250, yaw: Math.PI },

  // AI rival boats (js/race/rivals.js)
  rivals: {
    boats: [
      { name: 'NEON NOMAD',  css: '#ff3df2', skill: 1.0,  colors: { main: 0xff3df2, dark: 0xb3129f, trim: 0x1a1a2e, deep: 0x2a0b2f } },
      { name: 'TIDE RIPPER', css: '#ffb43c', skill: 0.98, colors: { main: 0xffb43c, dark: 0xc4720f, trim: 0x7a1010, deep: 0x2a1205 } },
      { name: 'AQUA VOLT',   css: '#3cf2ff', skill: 0.97, colors: { main: 0x3cf2ff, dark: 0x1497b3, trim: 0x0b2a6f, deep: 0x05122a } },
      { name: 'RAZOR REEF',  css: '#ff3d5a', skill: 0.99, colors: { main: 0xff3d5a, dark: 0xa3122a, trim: 0x222222, deep: 0x140508 } },
      { name: 'GLOW GATOR',  css: '#fff23a', skill: 0.95, colors: { main: 0xfff23a, dark: 0xb3a812, trim: 0x2a6f0b, deep: 0x0f2a05 } },
    ],
    grid: [[-7, 14], [7, 14], [-7, 25], [7, 25], [-7, 36], [7, 36]], // [side, metres behind gate 0]
    playerSlot: 3,           // the player starts mid-pack, right side
    lanes: [-5, 4, -2, 6, -4], // each rival's offset from the racing line (m)
    rubberBand: 0.0011,      // speed change per metre of gap to the player
    rubberMin: 0.86, rubberMax: 1.16,
    hitSlow: 0.72, hitSlowTime: 0.9, // turret hits slow a rival to 72 % for 0.9 s
    hullRadius: 2.3,
    startBoost: 0.35,
    countdown: 3,
  },

  // Hydro Thunder-style boost canisters (js/race/boostCanisters.js)
  boostCanisters: {
    blueAt: [0.3, 0.7],      // positions along each leg, on the racing line
    blueAmount: 0.3,
    redEvery: 2, redOffset: 10, redAmount: 0.75,
    radius: 4.5,
    respawn: 7,
  },

  // Race course: gate centres in driving order. Gate 0 is the start/finish line under the dock gantry.
  course: {
    gates: [[0, 236], [0, 140], [0, 60], [-110, 30], [-150, -90], [-140, -210], [-30, -265], [60, -200], [90, -110], [110, 20], [90, 150], [45, 300]],
    gateHalfWidth: 13,
    laps: 3,
    autopilotLookahead: 38,
  },

  // Turret weapons. Machine gun: rapid fire, overheats.
  weapons: {
    machineGun: {
      rate: 13,            // shots per second
      speed: 260,          // tracer m/s
      range: 260,
      damage: 1,
      spread: 0.006,       // radians at zero heat
      spreadHot: 0.03,     // radians when nearly overheated
      heatPerShot: 0.012,  // ~6.4 s of continuous fire to overheat (was 0.042 ≈ 1.8 s)
      coolRate: 0.8,       // heat per second
      overheatRecover: 0.5, // must cool to this before firing again
    },
    aimSensitivity: 0.0024, // mouse rad/px
    touchAimSensitivity: 0.0042, // touch-drag rad/px
    padAimRate: [2.8, 1.7], // right stick rad/s (yaw, pitch)
    cruiseSpeed: 32,        // autopilot throttle target while gunning (m/s)
  },

  // Synth ball bombs: homing neon mines that must be shot down.
  bombs: {
    firstDelay: 9,          // seconds after the race starts
    interval: [5, 9],       // seconds between spawns
    maxActive: 3,
    spawnDist: [95, 135],
    relSpeed: 13,           // closing speed relative to the boat, m/s (grows each lap)
    relSpeedPerLap: 2.5,
    hp: 3,
    radius: 1.3,
    hitRadius: 2.7,         // boat contact distance
    damage: 30,
    life: 30,
  },

  // Dolphin escort: occasionally appears when you hold a fast pace in open water.
  dolphins: {
    minSpeed: 24,          // m/s (~86 km/h) counts as "going fast"
    sustain: 3,            // seconds at speed before they might show up
    chance: 0.3,           // per check (every ~1.5 s) once the above holds
    firstDelay: 8,         // seconds after load before the first possible visit
    cooldown: [25, 45],    // seconds between visits
    duration: 16,          // max escort time
    minPod: 3,
    maxPod: 5,
  },

  // Render quality presets.
  quality: [
    { name: 'LOW', pixelRatio: 0.7, refl: 0.3, bloom: false, msaa: 0, particles: 1500 },
    { name: 'MEDIUM', pixelRatio: 1.0, refl: 0.4, bloom: true, msaa: 0, particles: 2500 },
    { name: 'HIGH', pixelRatio: 1.5, refl: 0.5, bloom: true, msaa: 4, particles: 4000 },
    { name: 'ULTRA', pixelRatio: 2.0, refl: 0.7, bloom: true, msaa: 4, particles: 5000 },
  ],
};

for (const w of CONFIG.waves) {
  const l = Math.hypot(w.dir[0], w.dir[1]);
  w.dir = [w.dir[0] / l, w.dir[1] / l];
}
