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

  // Linear-space colours used by custom shaders. Kept close to black (Tron / Geometry Wars):
  // the light in the scene comes from neon lines, not from the sky.
  palette: {
    zenith: [0.0015, 0.001, 0.01],
    upper: [0.014, 0.005, 0.055],
    horizon: [0.12, 0.02, 0.11],
    horizonSun: [0.2, 0.035, 0.08],
    fog: [0.04, 0.009, 0.055],
    sunCore: [1.5, 0.75, 0.18],
    sunEdge: [1.3, 0.08, 0.5],
    neonCyan: [0.1, 2.6, 3.2],
    neonPink: [3.2, 0.25, 2.2],
    waterDeep: [0.0008, 0.005, 0.02],
    waterMid: [0.002, 0.03, 0.065],
    waterShallow: [0.006, 0.09, 0.11],
    sand: [0.1, 0.055, 0.075],
    foam: [0.08, 0.26, 0.34],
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

  // The player's hover bike (rivals share it).
  boat: {
    gravity: 13,
    hoverHeight: 1.35,   // ride height above the water / ground, metres
    waveFollow: 0.22,    // how much of the swell the bike feels: 0 = glass, 1 = every wave
    hoverK: 34, hoverD: 9, // air-cushion spring and damping
    topSpeed: 50,        // asymptote; real top is a little lower
    boostSpeed: 76,
    accel: 29,
    brake: 28,
    reverseAccel: 9,
    reverseSpeed: 9,
    dragLin: 0.05,
    dragQuad: 0.002,
    surf: 0.5,           // how strongly slopes push the bike
    grip: 3.3,           // lower = slides wider through turns
    driftGrip: 1.0,
    turnRate: 1.85,
    driftTurnMul: 1.5,
    yawResponse: 7,
    noseLift: 0.07,
    lean: 0.68,          // bank angle at full lock, radians
    pitchK: 38, pitchD: 8.5,
    rollK: 42, rollD: 9,
    boostDrain: 0.3,
    boostRegen: 0.025,   // slow trickle: boost mostly comes from canisters on the course
    radius: 0.9,
    maxHealth: 100,
  },

  // AI rival bikes (js/race/rivals.js)
  rivals: {
    boats: [
      { name: 'NEON NOMAD',  css: '#ff3df2', skill: 1.0,  colors: { main: 0xff3df2, dark: 0xb3129f, trim: 0x1a1a2e, deep: 0x2a0b2f } },
      { name: 'TIDE RIPPER', css: '#ffb43c', skill: 0.98, colors: { main: 0xffb43c, dark: 0xc4720f, trim: 0x7a1010, deep: 0x2a1205 } },
      { name: 'AQUA VOLT',   css: '#3cf2ff', skill: 0.97, colors: { main: 0x3cf2ff, dark: 0x1497b3, trim: 0x0b2a6f, deep: 0x05122a } },
      { name: 'RAZOR REEF',  css: '#ff3d5a', skill: 0.99, colors: { main: 0xff3d5a, dark: 0xa3122a, trim: 0x222222, deep: 0x140508 } },
      { name: 'GLOW GATOR',  css: '#fff23a', skill: 0.95, colors: { main: 0xfff23a, dark: 0xb3a812, trim: 0x2a6f0b, deep: 0x0f2a05 } },
    ],
    grid: [[-6, 12], [6, 12], [-6, 20], [6, 20], [-6, 28], [6, 28]], // [side, metres behind gate 0]
    playerSlot: 3,           // the player starts mid-pack, right side
    lanes: [-5, 4, -2, 5, -4], // each rival's offset from the racing line (m)
    rubberBand: 0.0011,      // speed change per metre of gap to the player
    rubberMin: 0.86, rubberMax: 1.16,
    hitSlow: 0.72, hitSlowTime: 0.9, // turret hits slow a rival to 72 % for 0.9 s
    hullRadius: 1.1,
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

  // Race rules shared by every track (the gates come from TRACKS below).
  course: { gateHalfWidth: 13, laps: 3, autopilotLookahead: 38 },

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

// ---------------------------------------------------------------- tracks
// gates: centres in driving order, gate 0 = start / finish (heading toward -z).
// landZones: where the course leaves the water. from / to = gate number + fraction of the leg after
// it. height = metres above the water, endHeight = height at the far end (a drop back into the water
// = a jump), dunes = roller size, lead / tail = length of the slopes up and down, in metres.
export const TRACKS = {
  mayan: {
    name: 'MAYAN CITY',
    blurb: 'Jungle river, temples and canyons',
    gates: [[0, 236], [0, 140], [0, 60], [-110, 30], [-150, -90], [-140, -210], [-30, -265], [60, -200], [90, -110], [110, 20], [90, 150], [45, 300]],
    landZones: [
      { name: 'SUNKEN BEACH', from: 4.1, to: 4.84, height: 1.7, endHeight: 1.9, dunes: 0.9, lead: 26, tail: 20 },
      { name: 'TEMPLE ROAD', from: 9.12, to: 9.8, height: 1.8, endHeight: 6.2, dunes: 0.55, lead: 26, tail: 7 },
    ],
    ramps: [{ x: 92.3, z: -95.2, yaw: Math.atan2(20, 130), len: 20, width: 10, h0: -1.2, h1: 3.6 }],
    city: null,
  },
  // PulseCore's Neon City (js/world/neonCity.js) on the coast. Avenues are lined up with its street
  // grid (60 m blocks), so the towers stand square to the course.
  city: {
    name: 'NEON CITY',
    blurb: 'Open ocean, over the beach, into the city',
    dockSide: 1,   // the last corner comes in from the left, so the start pier stands on the right
    gates: [[380, 180], [380, 40], [335, -90], [225, -150], [60, -150], [-100, -150], [-200, -195], [-210, -300], [-255, -380], [-360, -390],
      [-440, -335], [-450, -200], [-450, -30], [-450, 150], [-430, 285], [-330, 330], [-150, 330], [40, 330], [210, 330], [335, 290]],
    landZones: [
      { name: 'NEON BEACH', from: 2.86, to: 3.62, height: 1.9, endHeight: 2.0, dunes: 0.5, lead: 34, tail: 6, style: 'beach' },
      { name: 'OCEAN DRIVE', from: 3.6, to: 5.25, height: 2.0, endHeight: 3.4, dunes: 0, lead: 6, tail: 7, style: 'city' },
      { name: 'WEST SIDE', from: 10.9, to: 12.45, height: 1.6, endHeight: 4.6, dunes: 0, lead: 26, tail: 7, style: 'city' },
      { name: 'BAY STREET', from: 15.3, to: 17.5, height: 1.6, endHeight: 2.0, dunes: 0, lead: 26, tail: 6, style: 'city' },
      { name: 'NEON BEACH', from: 17.48, to: 18.02, height: 2.0, endHeight: 1.9, dunes: 0.5, lead: 6, tail: 40, style: 'beach' },
    ],
    ramps: [{ x: 364, z: -6, yaw: Math.atan2(-45, -130), len: 20, width: 10, h0: -1.2, h1: 3.6 }],
    // coast = x of the shoreline, beach = width of the sand, x0 / z0 / z1 = edges of the street grid
    city: { ground: 2.4, coast: 190, beach: 62, x0: -780, z0: -780, z1: 780 },
  },
};

/** The track to load: #mayan / #city in the address, else the last one picked, else the first. */
function pickTrack() {
  if (globalThis.__track) return globalThis.__track;   // headless tests
  try { const h = location.hash.slice(1); if (TRACKS[h]) return h; } catch { /* no address */ }
  try { const s = localStorage.getItem('mw.track'); if (TRACKS[s]) return s; } catch { /* storage unavailable */ }
  return 'mayan';
}
CONFIG.trackId = pickTrack();
CONFIG.track = TRACKS[CONFIG.trackId];
CONFIG.course.gates = CONFIG.track.gates;
CONFIG.landZones = CONFIG.track.landZones;
CONFIG.city = CONFIG.track.city;
CONFIG.spawn = { x: CONFIG.track.gates[0][0], z: CONFIG.track.gates[0][1] + 14, yaw: Math.PI };

/** Remember a track and rebuild the world with it. */
export function switchTrack(id) {
  if (!TRACKS[id] || id === CONFIG.trackId) return;
  try { localStorage.setItem('mw.track', id); } catch { /* ignore */ }
  try { history.replaceState(null, '', '#' + id); } catch { try { location.hash = id; } catch { /* ignore */ } }
  location.reload();
}
