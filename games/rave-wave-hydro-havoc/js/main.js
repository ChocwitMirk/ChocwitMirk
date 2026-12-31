import * as THREE from 'three';
import { CONFIG, TRACKS, switchTrack } from './config.js';
import { Pipeline } from './render/pipeline.js';
import { PlanarReflection } from './render/planarReflection.js';
import { createToonKit } from './render/toon.js';
import { Terrain } from './world/terrain.js';
import { corridor, riverNearest, landAt } from './world/terrainShape.js';
import { WaveField } from './world/waveField.js';
import { WakeBuffer } from './world/wakeBuffer.js';
import { Water } from './world/water.js';
import { createSky } from './world/sky.js';
import { createNeonCity } from './world/neonCity.js';
import { createProps } from './world/props.js';
import { Boat } from './boat/boat.js';
import { SprayParticles } from './fx/spray.js';
import { BoatFX } from './fx/boatFX.js';
import { InputHub } from './core/input.js';
import { Controls } from './core/controls.js';
import { TouchControls } from './ui/touchControls.js';
import { Course } from './race/course.js';
import { Rivals } from './race/rivals.js';
import { BoostCanisters } from './race/boostCanisters.js';
import { Tracers } from './combat/tracers.js';
import { TurretController } from './combat/turret.js';
import { SynthBombs } from './combat/bombs.js';
import { clamp } from './core/math.js';
import { ChaseCamera } from './camera/chaseCamera.js';
import { EngineAudio } from './audio/engineAudio.js';
import { HUD } from './ui/hud.js';
import { DolphinPod } from './creatures/dolphins.js';
import { installRaveWaveAddons } from './addons/ravewave.js';

const loading = document.getElementById('loading-msg');
const say = (m) => { if (loading) loading.textContent = m; };

// let the wordmark font arrive before it is painted onto the hull decals
try {
  await Promise.race([document.fonts.load('italic 400 92px "Racing Sans One"'), new Promise((r) => setTimeout(r, 1500))]);
} catch { /* fall back to Impact */ }

say('Raising the lagoon…');
const pipeline = new Pipeline(document.getElementById('app'));
const renderer = pipeline.renderer;
const scene = new THREE.Scene();
const fogCol = new THREE.Color().setRGB(...CONFIG.palette.fog);
scene.fog = new THREE.FogExp2(fogCol, CONFIG.fogDensity);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 6000);
camera.position.set(CONFIG.spawn.x, 5, CONFIG.spawn.z + 20);

const toon = createToonKit();
const terrain = new Terrain(toon);
scene.add(terrain.mesh);
const waves = new WaveField((x, z) => terrain.heightAt(x, z));

say('Filling the water…');
const reflection = new PlanarReflection(CONFIG.waterLevel);
const wakeBuffer = new WakeBuffer(512, 260);
const water = new Water({ terrain, wakeBuffer, reflection });
scene.add(water.mesh);
const sky = createSky();
scene.add(sky.mesh);

// lighting: low pink-orange sun ahead, cyan fill from behind the camera, violet sky bounce
const sunV = new THREE.Vector3(...CONFIG.sunDir);
const sun = new THREE.DirectionalLight(0xff7a8e, 1.0);
sun.position.copy(sunV).multiplyScalar(200);
scene.add(sun);
const fill = new THREE.DirectionalLight(0x52e8ff, 0.8);
fill.position.set(-60, 90, 160);
scene.add(fill);
scene.add(new THREE.HemisphereLight(0x7a5bff, 0x0a3c48, 0.55));

say('Carving the ruins…');
const props = createProps({ toon, terrain, waves });
scene.add(props.group);
let city = null;
if (CONFIG.city) {
  say('Switching on the Neon City…');
  city = createNeonCity({ terrain });
  scene.add(city.group);
}

const world = {
  waterHeight: (x, z, t) => waves.heightAt(x, z, t),
  floorHeight: (x, z) => terrain.heightAt(x, z),
  corridor,
  colliders: props.colliders,
  ramps: props.ramps,
};

say('Spinning up the hover jets…');
const boat = new Boat({ toon, params: CONFIG.boat, world, wakeBuffer });
scene.add(boat.model.root);
const spray = new SprayParticles(5000);
scene.add(spray.points);

const hub = new InputHub(renderer.domElement);
const controls = new Controls(hub);
controls.touch = new TouchControls();
// The driver seat reads `driverSeat.driver`; each frame it gets either the player's input or,
// while a solo player is gunning, the assisted-steering blend. AI or network can fill it later.
const driverSeat = { driver: { throttle: 0, steer: 0, drift: false, boost: false, airPitch: 0 } };
boat.seats.driver = driverSeat;
boat.seats.gunner = controls;
const chase = new ChaseCamera(camera);
chase.mode = 3; // attract-mode orbit behind the title screen
const audio = new EngineAudio();
const hud = new HUD(terrain);

say('Lighting the gates…');
const course = new Course({ toon, waves, terrain });
scene.add(course.group);
say('Fuelling the rivals…');
const rivals = new Rivals({ toon, world, wakeBuffer, course, terrain, scene, audio });
const canisters = new BoostCanisters({ course, terrain, waves });
scene.add(canisters.group);
const tracers = new Tracers();
scene.add(tracers.mesh);
const turret = new TurretController({ boat, tracers, audio });
let flash = 0;
let lastZone = null;
const bombs = new SynthBombs({
  spray, wakeBuffer, waves, terrain, audio,
  onShake: (a) => chase.addShake(a),
  onHitBoat: (b, nx, nz) => {
    const ph = boat.physics;
    if (ph.protect > 0 || ph.shielded) { hud.toast('SHIELD BLOCKED IT', 1.2); return; }
    ph.damage(CONFIG.bombs.damage, 'bomb');
    ph.vx += nx * 7; ph.vz += nz * 7; ph.vy += 4.5;
    ph.rollVel += (Math.random() - 0.5) * 3; ph.pitchVel += 1.2;
    flash = Math.max(flash, 0.35);
    hud.toast(`SYNTH BOMB HIT · −${CONFIG.bombs.damage}`, 1.6);
    hub.pads.forEach((p) => p.rumble(0.9, 0.7, 350));
  },
  onPopped: () => hub.pads.forEach((p) => p.rumble(0.2, 0.4, 90)),
});
scene.add(bombs.group);
const fx = new BoatFX({ spray, wakeBuffer, waves, audio, onShake: (a) => chase.addShake(a) });
const dolphins = new DolphinPod({ toon, spray, wakeBuffer, waves, terrain, audio, onAppear: () => hud.toast('DOLPHIN ESCORT!', 1.8) });
scene.add(dolphins.group);

pipeline.setup(scene, camera);

// ---- quality
let qIndex = 2;
try {
  const saved = localStorage.getItem('mw.quality');
  if (saved !== null) qIndex = Math.max(0, Math.min(CONFIG.quality.length - 1, +saved));
  else if (matchMedia('(max-width: 820px)').matches) qIndex = 1;
} catch { /* storage unavailable */ }
function setQuality(i, announce = true) {
  qIndex = (i + CONFIG.quality.length) % CONFIG.quality.length;
  const q = CONFIG.quality[qIndex];
  pipeline.applyQuality(q, reflection);
  spray.setMax(q.particles);
  try { localStorage.setItem('mw.quality', String(qIndex)); } catch { /* ignore */ }
  document.querySelectorAll('[data-q]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.q === qIndex)));
  if (announce) hud.toast(`QUALITY · ${q.name}`);
}
setQuality(qIndex, false);
addEventListener('resize', () => pipeline.resize(reflection));

// ---- players
let mode = 'solo';
let gunView = false;
function setMode(m) {
  mode = m;
  controls.coop = m === 'coop';
  if (m === 'coop') setGunView(false);
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
}
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); setMode(b.dataset.mode); }));
function setGunView(on) {
  if (on === gunView) return;
  gunView = on;
  turret.setGunView(on, chase);
  if (on) { hub.requestLock(); hud.toast('GUNNER VIEW · AUTO-STEER ON', 1.4); }
  else { hub.releaseLock(); hud.toast('RIDING', 0.9); }
}

// ---- track select (title screen) and "next track" (results board)
document.querySelectorAll('[data-track]').forEach((b) => {
  const id = b.dataset.track;
  b.setAttribute('aria-pressed', String(id === CONFIG.trackId));
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (id === CONFIG.trackId) return;
    document.getElementById('start').hidden = true;
    document.getElementById('loading').hidden = false;
    say(`Loading ${TRACKS[id].name}…`);
    setTimeout(() => switchTrack(id), 60);
  });
});
document.getElementById('track-kicker').textContent = `${CONFIG.track.name} · ${CONFIG.course.laps} laps`;
{
  const ids = Object.keys(TRACKS), nextId = ids[(ids.indexOf(CONFIG.trackId) + 1) % ids.length];
  rivals.ui.nextTrack.textContent = `Next track: ${TRACKS[nextId].name}`;
  rivals.ui.nextTrack.addEventListener('click', () => switchTrack(nextId));
}

function respawnPoint() { return course.respawnPoint(CONFIG.spawn); }

// ---- start flow
let started = false;
let simTime = 0;
let autoQ = { t: 0, checks: 0 };
const startEl = document.getElementById('start');
function start() {
  if (started) return;
  started = true;
  startEl.hidden = true;
  document.getElementById('hud').hidden = false;
  audio.start();
  chase.mode = 0;
  chase.first = true;
  chase.orbitYaw = 0;
  controls.markStarted();
  startRace();
}

// ---- race: grid start, 3-2-1-GO, positions, results
let countdownT = 0;      // > 0 while the start lights count down
let goTime = 0;          // simTime when the lights went green (race clock for the results)
let playerFinish = 0;    // race time when the player crossed the line (0 = still racing)
let resultsT = 0;        // delay before the results board appears
function startRace() {
  const slot = rivals.reset(simTime);
  boat.reset(slot, simTime);
  boat.physics.boost = CONFIG.rivals.startBoost;
  course.reset();
  course.resync();
  bombs.reset();
  bombs.setEnabled(false);
  canisters.reset();
  addons?.reset();
  countdownT = CONFIG.rivals.countdown + 1;
  playerFinish = 0; resultsT = 0;
  rivals.ui.hideResults();
  chase.first = true;
  hud.toast(mode === 'coop' ? 'P1 RIDE · P2 AIM & SHOOT' : 'BEAT THE PACK · GRAB THE BOOST', 3);
}
rivals.ui.again.addEventListener('click', () => startRace());
addEventListener('keydown', (e) => { if (e.code === 'Enter' && !rivals.ui.results.hidden) startRace(); });

function tickCountdown(dt) {
  if (countdownT <= 0) return;
  const before = countdownT;
  countdownT -= dt;
  if (countdownT > 1) {
    const n = Math.ceil(countdownT - 1);
    if (Math.ceil(before - 1) !== n) audio.checkpoint(false);
    rivals.ui.countdown(String(n));
  } else if (before > 1) {
    // lights out
    rivals.hold = false;
    goTime = simTime;
    rivals.raceStart = simTime;
    audio.checkpoint(true);
    audio.turbo();
    rivals.ui.countdown('GO!');
  }
  if (countdownT <= 0) rivals.ui.countdown(null);
}
document.getElementById('start-btn').addEventListener('click', start);
document.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); setQuality(+b.dataset.q); }));
document.getElementById('help-close').addEventListener('click', () => hud.toggleHelp(false));

boat.reset(CONFIG.spawn, 0);
document.getElementById('loading').hidden = true;
startEl.hidden = false;

// ---- main loop
const STEP = 1 / 120;
let acc = 0;
let last = performance.now();

function handleActions() {
  const A = controls.actions;
  if (!started) {
    if (A.has('start')) start();
    return;
  }
  if (A.has('gun')) setGunView(!gunView);
  if (A.has('camera') && !gunView) { chase.cycle(); hud.toast(`CAMERA · ${chase.modeName}`, 1.2); }
  if (A.has('reset')) { boat.reset(respawnPoint(), simTime); course.resync(); hud.toast('BACK TO THE LAST GATE', 1.4); }
  if (A.has('help')) hud.toggleHelp();
  if (A.has('quality')) setQuality(qIndex + 1);
  if (A.has('mute')) hud.toast(audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 1.2);
  if (A.has('music')) hud.toast(audio.toggleMusic() ? 'MUSIC ON' : 'MUSIC OFF', 1.2);
  // in gunner view a click re-captures the mouse if the lock was lost
  if (gunView && hub.mouse.leftPressed && !hub.locked) hub.requestLock();
}

/** Seat 1 input: the player's own, or assisted steering while a solo player is gunning. */
function driveInput() {
  const d = controls.driver, e = driverSeat.driver, ph = boat.physics;
  if (!started || countdownT > 1) { e.throttle = 0; e.steer = 0; e.drift = false; e.boost = false; e.airPitch = 0; return; }
  if (gunView && mode === 'solo') {
    e.steer = d.steerHeld ? d.steer : course.autopilot(ph, terrain);
    e.throttle = d.throttleHeld ? d.throttle : ph.speedF < CONFIG.weapons.cruiseSpeed ? 1 : 0.35;
    e.drift = false; e.boost = d.boost; e.airPitch = d.airPitch;
  } else {
    e.throttle = d.throttle; e.steer = d.steer; e.drift = d.drift; e.boost = d.boost; e.airPitch = d.airPitch;
  }
}

/** What a tracer segment hits this frame: bombs first, then the water and the land. */
function tracerHit(x0, y0, z0, x1, y1, z1, r) {
  if (bombs.hitSegment(x0, y0, z0, x1, y1, z1, r.damage)) return true;
  if (rivals.hitSegment(x0, y0, z0, x1, y1, z1, (x, y, z) => {
    for (let i = 0; i < 4; i++) spray.emit(x, y, z, (Math.random() - 0.5) * 6, 2 + Math.random() * 3, (Math.random() - 0.5) * 6, 0.12, 0.3, 1, [3.2, 1.6, 0.3], 0.5, 2);
  })) return true;
  if (addons && addons.hitXYZ(x0, y0, z0, x1, y1, z1, r.damage * 1.5)) return true;
  const surf = waves.heightAt(x1, z1, simTime);
  if (y1 < surf) {
    for (let i = 0; i < 5; i++) {
      spray.emit(x1, surf + 0.05, z1, (Math.random() - 0.5) * 2, 3 + Math.random() * 4, (Math.random() - 0.5) * 2,
        0.15 + Math.random() * 0.15, 0.5 + Math.random() * 0.3, 0.8, [0.95, 0.97, 1.0], 1.2, 0.6);
    }
    if (Math.random() < 0.3) wakeBuffer.addRipple(x1, z1, 0.08, 4, 1.2);
    return true;
  }
  if (y1 < terrain.heightAt(x1, z1)) {
    for (let i = 0; i < 4; i++) {
      spray.emit(x1, y1 + 0.2, z1, (Math.random() - 0.5) * 6, 2 + Math.random() * 3, (Math.random() - 0.5) * 6,
        0.12, 0.3, 1, [3.2, 1.6, 0.3], 0.5, 2);
    }
    return true;
  }
  return false;
}

function handleRaceEvents(events) {
  const laps = CONFIG.course.laps;
  for (const e of events) {
    if (e.type === 'start') {
      hud.toast(`LAP 1/${laps}`, 1.8);
      bombs.level = 0;
      bombs.setEnabled(mode !== 'solo');   // 1 player = a clean race, no synth bombs chasing you
    } else if (e.type === 'gate') {
      audio.checkpoint(false);
    } else if (e.type === 'lap') {
      hud.toast(`${e.final ? 'FINAL LAP' : `LAP ${e.lap}/${laps}`} · ${fmtTime(e.lapTime)}${e.best ? ' · BEST!' : ''}`, 2.4);
      audio.checkpoint(true);
      bombs.level = e.lap - 1;
    } else if (e.type === 'finish') {
      playerFinish = simTime - goTime;
      const rows = rivals.standings(course.progress(boat.physics), { finished: true, time: playerFinish });
      const place = rows.findIndex((r) => r.isPlayer) + 1;
      hud.toast(`FINISH! ${['1ST', '2ND', '3RD'][place - 1] || place + 'TH'} PLACE · ${fmtTime(playerFinish)}`, 5);
      resultsT = 2.5;
      audio.checkpoint(true);
      bombs.setEnabled(false);
      bombs.reset();
    }
  }
}
const fmtTime = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`; };

// ?fixeddt=0.0333 makes every rendered frame advance a fixed time step (deterministic
// playtests and capture on slow machines); normal play uses the wall clock.
const FIXED_DT = +(new URLSearchParams(location.search).get('fixeddt') || 0);

function frame(now) {
  requestAnimationFrame(frame);
  const dt = FIXED_DT > 0 ? FIXED_DT : Math.min(0.1, (now - last) / 1000);
  last = now;

  hub.poll();
  controls.touch.setGunView(gunView && mode === 'solo');
  controls.update(dt, gunView && mode === 'solo');
  handleActions();
  if (!started) controls.gunner.fire = false;
  driveInput();

  // fixed-step physics
  tickCountdown(dt);
  const playerProgress = course.progress(boat.physics);
  acc += dt;
  let n = 0;
  while (acc >= STEP && n < 12) {
    simTime += STEP;
    boat.step(STEP, simTime);
    if (started) rivals.step(STEP, simTime, playerProgress);
    acc -= STEP;
    n++;
  }
  if (n === 12) acc = 0;

  for (const e of boat.physics.events) {
    if (e.type === 'respawn') {
      boat.reset(respawnPoint(), simTime);
      course.resync();
      hud.toast('RESPAWNED · SHIELD UP', 1.6);
    } else {
      fx.handleEvent(e, boat, simTime);
      if (e.type === 'destroyed') { flash = 0.6; bombs.reset(); hub.pads.forEach((p) => p.rumble(1, 1, 600)); }
      if (e.type === 'turbo') hud.toast('DRIFT TURBO!', 0.9);
    }
  }
  boat.physics.events.length = 0;

  // announce each land stretch as you fly up onto it
  if (started) {
    const land = boat.physics.overLand ? landAt(riverNearest(boat.physics.x, boat.physics.z).s) : null;
    if (land && land.k > 0.5 && land.zone !== lastZone) hud.toast(land.zone.name, 1.4);
    if (land || !boat.physics.airborne) lastZone = land ? land.zone : null;
  }

  boat.update(dt, simTime);
  boat.model.root.updateMatrixWorld(true);
  rivals.update(dt, simTime);
  rivals.collide(boat, (imp) => { chase.addShake(Math.min(0.6, imp * 0.05)); audio.crash(Math.min(1, imp / 12)); hub.pads.forEach((p) => p.rumble(0.5, 0.4, 150)); });
  canisters.update(dt, simTime, [{ physics: boat.physics, isPlayer: true }, ...rivals.list.map((r) => ({ physics: r.boat.physics }))], (it, b) => {
    if (!b.isPlayer) return;
    hud.toast(it.kind === 'red' ? 'MEGA BOOST!' : 'BOOST +', 0.8);
    audio.turbo();
  });
  if (started) {
    const rows = rivals.standings(playerProgress, { finished: !!playerFinish, time: playerFinish });
    rivals.ui.position(countdownT > 1 ? 0 : rows.findIndex((r) => r.isPlayer) + 1, rows.length);
    if (resultsT > 0 && (resultsT -= dt) <= 0) rivals.ui.showResults(rows, fmtTime);
  }
  turret.update(dt, controls, mode, chase, camera, (ray) => bombs.rayDistance(ray));
  chase.update(dt, boat, controls.look, waves, terrain, simTime,
    { active: gunView && mode === 'solo' && !boat.physics.dead, pivot: turret.pivot, dir: turret.aimDir });
  tracers.update(dt, tracerHit);
  bombs.update(dt, simTime, boat.physics);
  handleRaceEvents(course.update(dt, simTime, boat.physics));
  fx.update(dt, simTime, boat);
  dolphins.update(dt, simTime, boat.physics, started);
  spray.update(dt, camera, pipeline.bufferHeight || innerHeight);

  wakeBuffer.update(dt, boat.physics.x, boat.physics.z);
  wakeBuffer.render(renderer);
  water.update(simTime, camera);
  sky.uniforms.uBeat.value = audio.beat;
  course.beat = audio.beat;
  sky.update(simTime, camera);
  props.update(simTime, camera);
  city?.update(dt, simTime, audio, pipeline.bufferHeight || innerHeight);

  if (addons) {
    addons.frame(dt, simTime);
    boat.physics.shielded = addons.shielded;
    boat.physics.speedMul = addons.speedMultiplier;
    turret.overrideGun = addons.overridesGun;
  }

  camera.updateMatrixWorld();
  reflection.render(renderer, scene, camera, [water.mesh, spray.points, course.chevrons, tracers.mesh]);

  const ph = boat.physics;
  const fu = pipeline.final.uniforms;
  fu.uTime.value = simTime;
  fu.uAberration.value += ((ph.boosting || ph.turbo > 0 ? 1.6 : 0.45) - fu.uAberration.value) * Math.min(1, dt * 4);
  void clamp;
  fu.uDanger.value = ph.health < 30 && !ph.dead ? 0.55 + 0.25 * Math.sin(simTime * 6) : 0;
  flash = Math.max(0, flash - dt * 1.5);
  fu.uFlash.value = flash * flash;
  pipeline.render();

  audio.update(ph);
  hud.update(dt, {
    ph, course, time: simTime, camera, turret, mode, gunView: gunView && mode === 'solo', bombs,
    dots: [...canisters.dots(), ...rivals.dots()],
    camMode: chase.modeName, quality: CONFIG.quality[qIndex].name,
    cursor: { x: controls.gunner.cursorX, y: controls.gunner.cursorY },
  });
  controls.endFrame();
  hub.endFrame();

  // drop quality once or twice if the machine is struggling
  if (started && autoQ.checks < 2 && !FIXED_DT) {
    autoQ.t += dt;
    if (autoQ.t > 5) {
      autoQ.t = 0;
      autoQ.checks++;
      if (hud.fps < 38 && qIndex > 0) {
        setQuality(qIndex - 1, false);
        hud.toast(`AUTO QUALITY · ${CONFIG.quality[qIndex].name}`, 2.4);
      }
    }
  }
}
// Geometry Wars swarm, snakes, co-op power-ups, ghost orcas, Venice skyline (js/addons/)
var addons = installRaveWaveAddons({
  scene, camera, boat, turret, course, waves, terrain, audio, chase,
  summonDolphins: () => dolphins.summon(boat.physics, simTime),
  getTime: () => simTime, isGunView: () => gunView,
  shapesEnabled: () => mode !== 'solo',   // 1 player: no Geometry Wars shapes or snakes chasing you
});

requestAnimationFrame(frame);

// expose for console debugging
window.MW = { city, addon: addons, rivals, canisters, startRace, audio, course, bombs, turret, controls, hub, setMode, setGunView, get gunView() { return gunView; }, spawnBomb: (d) => bombs.spawn(boat.physics, simTime, { dist: d }), dolphins, summonDolphins: () => dolphins.summon(boat.physics, simTime), boat, waves, terrain, water, chase, wakeBuffer, renderer, setQuality, CONFIG, get time() { return simTime; } };
