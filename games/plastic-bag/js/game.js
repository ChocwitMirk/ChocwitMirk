// Flight, collisions, camera, HUD and menus.
{
const $ = id => document.getElementById(id);
const FLY = { sink: 1.6, floatSink: 1.1, speed: 8.4, floatSpeed: 3.9, side: 7.5, r: .55, gust: 7,
  // pushing forward: climbs and speeds up while stamina lasts (seconds to empty, seconds to refill)
  boostSpeed: 10.8, boostClimb: 1.5, boostTime: 1.8, boostRest: 4,
  // pulling back: halfway floats, all the way drifts backward while stamina lasts
  backSpeed: -4.2, backTime: 2.4,
  ride: 4 }; // seconds a car carries the bag before its draught tosses it off
const canvas = $('view');
const save = Object.assign({ best: {}, muted: false, fast: false }, (() => { try { return JSON.parse(localStorage.getItem('plastic-bag') || '{}'); } catch (e) { return {}; } })());
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping;
makeMaterials(); const post = new Post(renderer), pmrem = new THREE.PMREMGenerator(renderer);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .15, 900);
const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight();
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.shadow.radius = 2.5;
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 130 }); scene.add(hemi, sun, sun.target);
const bag = new Bag(); scene.add(bag.group);
const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#101418', transparent: true, opacity: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
const ring = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 }));
scene.add(blob, ring);
let sky = null, L = null, li = 0, px = 1;
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), camP = new THREE.Vector3(), camT = new THREE.Vector3();

const store = v => { try { localStorage.setItem('plastic-bag', JSON.stringify(v)); } catch (e) { } };

// ---------- state ----------
const S = { mode: 'menu', t: 0, clock: 0, s: 0, x: 0, y: 6, vs: 8, vx: 0, vy: 0, tuck: 0, lift: 0, gusts: 2, tears: 0, inv: 0, falls: 0, got: new Set(), cp: 0, stuck: 0, shake: 0, end: 0, stam: 1, ride: null, rode: 0, tip: false };
const input = { x: 0, y: 0, gust: false };

const windPower = (f, t) => { if (!f.per) return 1; const p = ((t + (f.off || 0)) / f.per) % 1; return smooth(p / .08) * (1 - smooth((p - .55) / .1)); };

function reflections(d) { // what shiny surfaces mirror, plus the light that comes from the whole sky
  const s = new THREE.Scene(), old = scene.environment;
  if (d.indoor) { s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 16, 10), new THREE.MeshBasicMaterial({ color: '#8f958c', side: THREE.BackSide }))); for (const x of [-9, 9]) for (let z = -4; z < 5; z++) { const m = new THREE.Mesh(new THREE.BoxGeometry(2, .3, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 5.4) })); m.position.set(x, 13, z * 11); s.add(m); } }
  else s.add(makeSky(d.sky, true));
  const rt = pmrem.fromScene(s, 0, .1, 900); if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture; s.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
  SHARE.uSunV.value.set(...d.sky.sun).normalize(); SHARE.uSunC.value.copy(lin(d.light.sun)); SHARE.uGlow.value = d.indoor ? 0 : d.sky.stars ? .5 : 1; SHARE.uSnow.value = d.snow ? 1 : 0;
}
let envRT = null;
function load(i) {
  if (L) { scene.remove(L.root); L.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && !Object.values(MATS).includes(o.material)) o.material.dispose(); }); }
  li = i; const d = LEVELS[i]; L = new Level(d); scene.add(L.root); moods(d);
  if (sky) { scene.remove(sky); sky.geometry.dispose(); sky.material.dispose(); } sky = makeSky(d.sky); scene.add(sky); reflections(d); for (const k of ['top', 'hor', 'sunC']) sky.material.uniforms[k].value = sky.material.uniforms[k].value.clone();
  scene.fog = new THREE.Fog(d.sky.fog, d.fog[0], d.fog[1]); renderer.setClearColor(d.sky.fog);
  hemi.color.set(d.light.sky); hemi.groundColor.set(d.light.gnd); hemi.intensity = d.light.hi * (d.light.fill || .55); sun.color.set(d.light.sun); sun.intensity = d.light.si;
  L.coup = L.coupons.map(c => { const m = new THREE.Group(); m.add(couponMesh.clone()); L.place(m, c.s, c.x, c.y); return m.children[0]; });
  L.checks.forEach(s => banner(s)); if (L.motes) L.motes.material.uniforms.px.value = px;
}
const couponMesh = model(b => { for (let i = 0; i < 5; i++) b.box(0, 0, -.5 + i * .21, .62, .2, .04, i === 4 ? '#d3202c' : '#ffd23c', { l: 'glow', e: 1.1, rx: .06 * i }); for (let i = 0; i < 3; i++) b.box(0, 0, -.38 + i * .21, .4, .07, .07, '#a86a00', { l: 'glow', e: 1 }); });
function banner(s) { // checkpoint: a line of paper flags
  const b = new Builder(L.path), [a, c] = L.lim(s), top = Math.min(9, L.ceil(s) - .5), n = 14;
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, y = top - Math.sin(u * Math.PI) * .8; b.box(s, lerp(a, c, u), y, (c - a) / n * .72, .85, .04, i % 2 ? '#ffffff' : '#d3202c', { l: 'scn', t: 'cloth' }); b.box(s, lerp(a, c, u), y + .85, (c - a) / n * 1.03, .04, .04, '#ffffff', { l: 'scn' }); }
  const g = b.build(new THREE.Group()); L.root.add(g); L.props.push({ mesh: g, s });
}
// the light drifts through a few moods over the length of a level, one per stretch
let mood = null; const mc = new THREE.Color();
function moods(d) { mood = d.moods && d.moods.map(m => ({ ...m, top: new THREE.Color(m.top), fog: new THREE.Color(m.fog), sun: new THREE.Color(m.sun) })); }
function light() {
  if (!mood) return; const f = clamp(S.s / L.def.len - .5, 0, mood.length - 1), i = Math.min(f | 0, mood.length - 2), t = smooth(f - i), a = mood[i], b = mood[i + 1], u = sky.material.uniforms;
  u.top.value.lerpColors(a.top, b.top, t); u.hor.value.lerpColors(a.fog, b.fog, t); scene.fog.color.copy(u.hor.value); renderer.setClearColor(u.hor.value);
  sun.color.lerpColors(a.sun, b.sun, t); SHARE.uSunC.value.copy(sun.color); u.sunC.value.copy(sun.color).lerp(mc.set('#ffffff'), .4); sun.intensity = lerp(a.si, b.si, t);
}

function spawn(at) {
  Object.assign(S, { s: at, x: 0, y: Math.min(6.5, L.ceil(at) - 1.6), vs: 7, vx: 0, vy: 0, tuck: 0, tears: 0, inv: 1, stam: 1, ride: null, rode: 0, stuck: 0, end: 0, lift: 0, gusts: Math.max(S.gusts, 2) });
  const [a, b] = L.lim(at); S.x = clamp(0, a + 1.5, b - 1.5); if (L.def.id === 'subway') S.x = 3.4;
  bag.paint(0); bag.group.scale.setScalar(1); bag.group.visible = true; L.stream(at, Infinity); snapCam();
}
function begin(i, at = 0, keep) {
  if (!L || li !== i) load(i); if (!keep) { fireworks.end(S.clock); fireworks.show = 0; block = null; } if (!keep) Object.assign(S, { t: 0, falls: 0, tip: false, gusts: 2, got: new Set(), cp: 0 });
  L.coup.forEach((m, k) => m.visible = !S.got.has(k)); spawn(at); S.mode = 'play'; ui(); hint(L.def.tip, 5);
}

// ---------- rules ----------
function fail(why) {
  if (S.mode !== 'play') { S.vy = 7; return; }
  S.mode = 'fail'; S.end = 0; S.falls++; Sound.play('fail'); $('why').textContent = why; $('failnote').textContent = S.cp ? 'Back to the last row of flags.' : 'Back to the start.'; ui();
}
function hurt(msg) {
  if (S.inv > 0 || S.mode === 'menu') return; S.tears++; S.inv = 1.7; S.vy = 3.2; S.shake = .5; Sound.play('tear'); bag.paint(S.tears);
  if (S.tears >= 3) fail('Torn to shreds'); else hint(msg || 'The bag is torn', 1.8); ui();
}
function hit(b, vs, vx) { // sphere against a box, in course space
  const cs = clamp(S.s, b.s0, b.s1), cx = clamp(S.x, b.x0, b.x1), cy = clamp(S.y, b.y0, b.y1); let ds = S.s - cs, dx = S.x - cx, dy = S.y - cy, d = Math.hypot(ds, dx, dy), r = FLY.r;
  if (d >= r) return false;
  if (b.sharp) { hurt(b.msg); if (b.train) { const k = L.lim(S.s)[1] > 8.5 || S.x < 0 ? Math.sign(S.x - (b.x0 + b.x1) / 2) || 1 : -1; S.vx = 9 * k; S.x += .3 * k; } return true; }
  let push;
  if (d < 1e-5) { const o = [[S.s - b.s0, -1, 0, 0], [b.s1 - S.s, 1, 0, 0], [S.x - b.x0, 0, -1, 0], [b.x1 - S.x, 0, 1, 0], [b.y1 - S.y, 0, 0, 1]].sort((p, q) => p[0] - q[0])[0];[, ds, dx, dy] = o; push = o[0] + r; } else { ds /= d; dx /= d; dy /= d; push = r - d; }
  S.s += ds * push; S.x += dx * push; S.y += dy * push;
  if (dy > .5 && b.bounce) { S.vy = b.bounce; Sound.play('bounce'); return true; }
  const vn = (S.vs - vs) * ds + (S.vx - vx) * dx + S.vy * dy;
  if (vn < 0) { if (vn < -2.5) { Sound.play('bump'); S.shake = Math.max(S.shake, .15); } const k = dy > .5 ? 1 : 1.25; S.vs -= ds * vn * k; S.vx -= dx * vn * k; S.vy -= dy * vn * k; }
  return true;
}
function surface(s, x, y) { let h = L.floor(s, x); if (L.waterAt && L.waterAt(s, x)) h -= .4; for (const b of L.solids[Math.floor(s / 10)] || []) if (!b.sharp && s > b.s0 && s < b.s1 && x > b.x0 && x < b.x1 && b.y1 < y + .3 && b.y1 > h) h = b.y1; return h; }

// One minute into every level, fireworks burst beside the bag and all along both curbs ahead: the whole
// block and on past it, far enough that they stay around the bag for all SHOW seconds.
const PARTY = 60, SHELLS = 26, SHOW = 25, fireworks = new Fireworks(); scene.add(fireworks.points); let block = null;
function celebrate() {
  const shells = [], [a, b] = L.lim(S.s), cols = ['#ff4a5a', '#ffd23c', '#5ad1ff', '#ff7ad9', '#7dff8a', '#ffffff'];
  for (let i = 0; i < SHELLS; i++) {
    const side = i % 2 ? 1 : -1, wait = i * .06, r = (i >> 1) % 3, ahead = 2.5 + r * 1.8 + (i % 5) * .6, at = S.s + S.vs * (wait + fireworks.rise) + ahead, x0 = side < 0 ? a + .3 : b - .3, x = clamp(S.x + S.vx * .3 + side * (2.3 + r * .9), a + .3, b - .3), y = clamp(S.y + 1.5 - r * .7 + (i % 4) * .5, 1.8, L.ceil(S.s) - 1);
    const from = new THREE.Vector3(), to = new THREE.Vector3(), on = new THREE.Vector3(); L.path.at(at - 1, x0, Math.max(L.floor(at, x0), -6), from); L.path.at(at, x, y, to); L.path.at(at + S.vs * .6, x, y, on); shells.push({ from, to, drift: on.sub(to), wait, color: cols[i % 6] });
  }
  const end = Math.min(S.s + 250, L.len - 4);
  for (let s = S.s + 7, i = 0; s < end && shells.length < fireworks.max - 1; s += 7, i++) for (const side of [-1, 1]) {
    const [a, b] = L.lim(s), from = new THREE.Vector3(), to = new THREE.Vector3(), x0 = clamp(side * 5.8, a + .3, b - .3), x = clamp(side * (5.4 + (i % 3) * .6), a + 1, b - 1), y = Math.min(6 + ((i * 2 + (side > 0 ? 1 : 0)) % 4) * 1.5, L.ceil(s) - 1.6);
    L.path.at(s, x0, Math.max(L.floor(s, x0), -6), from); L.path.at(s, x, y, to); shells.push({ from, to, drift: new THREE.Vector3(), wait: i * .035 + (side > 0 ? .12 : 0), every: 1.5 + (i * 5 % 7) * .07, size: L.def.indoor ? 1.1 : 2.1, color: cols[(i * 2 + (side > 0 ? 1 : 0)) % 6] });
  }
  block = { next: S.clock + 1.5, until: S.clock + SHOW - 1.5 }; fireworks.launch(shells, S.clock, SHOW + 3); Sound.play('fireworks');
}

function blockShow() { // keeps the booms going, and stops the launchers when time is up
  if (!block) return; if (S.clock > block.until || S.mode === 'win' || S.mode === 'menu') { fireworks.end(S.clock); block = null; }
  else if (S.clock > block.next) { block.next = S.clock + .28 + Math.random() * .3; Sound.play('boom', .35 + Math.random() * .65); }
}
function step(dt) {
  const zone = S.s > L.len - 20, ax = clamp(input.x, -1, 1), ay = clamp(input.y, -1, 1), boost = ay > 0 && S.stam > 0 ? ay : 0, flo = clamp(-ay * 2, 0, 1), pull = S.ride ? 0 : clamp(-ay * 2 - 1, 0, 1), back = S.stam > 0 && S.s > 2 ? pull : 0;
  if (boost && S.stam === 1 && S.mode === 'play') Sound.crinkle();
  S.stam = ay > 0 ? Math.max(0, S.stam - dt * ay / FLY.boostTime) : pull ? Math.max(0, S.stam - dt * pull / FLY.backTime) : Math.min(1, S.stam + dt / FLY.boostRest); // refills only while forward and full back are released
  S.tuck = lerp(S.tuck, boost * .5, 1 - Math.exp(-dt * 8));
  if (S.mode === 'play') { S.t += dt; if (S.t >= PARTY && S.t - dt < PARTY) celebrate(); } S.inv -= dt;
  let lift = 0, push = 0, near = 0;
  for (const f of L.vents) { const d = Math.hypot(S.s - f.s, S.x - f.x); if (d < f.r) { const y = S.y - (f.base || 0), q = Math.min(1, 1.5 * (1 - Math.pow(d / f.r, 3))) * clamp((f.h - y) / 2.5, 0, 1) * windPower(f, S.clock); lift = Math.max(lift, q * f.str); } }
  for (const j of L.jets) if (S.s > j.s0 && S.s < j.s1 && S.x > j.x0 && S.x < j.x1 && S.y > j.y0 && S.y < j.y1) push += j.ax * windPower(j, S.clock);
  const sink = lerp(FLY.sink, FLY.floatSink, flo) * (1 + .12 * S.tears) * (zone ? .7 : 1 - EASY.sink * easy(S.s)); // calmer air at the start and near the basket
  const want = Math.max(lerp(-sink, FLY.boostClimb, boost), -sink + lift * (1 + flo * .25)); S.vy += (want - S.vy) * (1 - Math.exp(-dt * (lift || boost ? 3.6 : S.vy > 0 ? 1.5 : 2.6)));
  const fwd = S.s > L.len + .4 ? ay * 5 - 2 : zone ? lerp(1.2, 6.4, clamp((L.len - S.s) / 6, 0, 1)) + (ay > 0 ? boost : ay) * 4 - back * 4 : boost ? lerp(FLY.speed, FLY.boostSpeed, boost)  : back ? lerp(FLY.floatSpeed, FLY.backSpeed, back) : lerp(FLY.speed, FLY.floatSpeed, flo); S.vs += (fwd - S.vs) * (1 - Math.exp(-dt * (zone || back ? 2.6 : 1.9)));
  S.vx += (ax * FLY.side + push * .75 - S.vx) * (1 - Math.exp(-dt * 3.6));
  // riding a car: it carries the bag along until the player pushes off, slides off, or the draught tosses it up
  S.rode -= dt;
  if (S.ride) {
    const m = S.ride.car; S.ride.t += dt; const on = !m.off && Math.abs(S.x - m.x) < m.size[0] / 2 + .5 && Math.abs(S.s - m.s) < m.size[2] / 2 + .4;
    if (!on || boost > .3 || input.gust || S.ride.t > FLY.ride) { S.ride = null; S.rode = .9; if (on || m.off) { S.vy = Math.max(S.vy, 4.2); Sound.crinkle(); } }
    else { S.vs += (m.vs - S.vs) * (1 - Math.exp(-dt * 6)); S.vx *= Math.exp(-dt * 4); S.vy = 0; S.y += (m.y + m.size[1] + .56 + Math.sin(S.clock * 9) * .03 - S.y) * (1 - Math.exp(-dt * 12)); }
  }
  if (input.gust) { input.gust = false; if (S.gusts > 0 && S.mode === 'play') { S.gusts--; S.vy = Math.max(S.vy, 0) * .4 + FLY.gust; Sound.play('gust'); ui(); } }
  // the basket pulls gently once you are close and above it
  const bd = Math.hypot(S.s - L.len, S.x); if (bd < 5.5 && S.y > 1.5) { const k = (1 - bd / 5.5) * 16 * dt; S.vs += (L.len - S.s) / (bd + .3) * k; S.vx -= S.x / (bd + .3) * k; }
  S.s += S.vs * dt; S.x += S.vx * dt; S.y += S.vy * dt; S.lift = lerp(S.lift, clamp(lift / 7, 0, 1), .1);
  const lm = L.lim(S.s); if (S.x < lm[0] + .5) { S.x = lm[0] + .5; S.vx = Math.max(S.vx, 0); } if (S.x > lm[1] - .5) { S.x = lm[1] - .5; S.vx = Math.min(S.vx, 0); }
  const ce = Math.min(L.ceil(S.s) - .75, 16); if (S.y > ce) { S.y = ce; S.vy = Math.min(S.vy, 0); }
  let rest = false; const s0 = S.s;
  for (const b of L.solids[Math.floor(S.s / 10)] || []) rest = hit(b, 0, 0) || rest;
  for (const m of L.movers) { const c = m.s, [w, h, d] = m.size; if (m.off || Math.abs(c - S.s) > d / 2 + 14) continue; const y0 = m.mid ? m.y - h / 2 : m.sharp && !m.train ? m.y - h / 2 : m.y;
    if (m.train) { near = 1; if (S.y > 0) { S.vx -= Math.sign(m.x) * 7 * dt; S.vy += 2 * dt; } if (S.inv < 0) S.shake = Math.max(S.shake, .08); }
    if (m === (S.ride && S.ride.car)) continue;
    if (m.ride && m.vs > 0 && !S.ride && S.rode < 0 && S.vy < .5 && S.y > m.y + h + .15 && S.y < m.y + h + 1 && Math.abs(S.x - m.x) < w / 2 + .45 && Math.abs(c - S.s) < d / 2 + .3) { S.ride = { car: m, t: 0 }; Sound.play('bump'); if (S.mode === 'play' && !S.tip) { S.tip = true; hint('Riding along. Push forward to lift off.', 2.6); } continue; }
    hit({ s0: c - d / 2, s1: c + d / 2, x0: m.x - w / 2, x1: m.x + w / 2, y0, y1: y0 + h, sharp: m.sharp, msg: m.msg, bounce: m.bounce, train: m.train }, m.vs, m.vx); }
  S.near = near;
  if (S.mode !== 'play' && S.mode !== 'menu') return;
  // the basket
  if (bd < 1.75 && S.y < 1.6 && bd > 1.15) { S.s = L.len + (S.s - L.len) / bd * 1.75; S.x = S.x / bd * 1.75; }
  if (bd < 1.2 && S.y < 2.5) { if (S.mode === 'menu') return attract(); return win(); }
  const g = L.floor(S.s, S.x);
  if (S.y - .5 < g - (L.waterAt && L.waterAt(S.s, S.x) ? .35 : 0) || S.y < -5) return fail(S.y < -1.5 && g < -5 ? 'The bag fell between the buildings' : L.waterAt && L.waterAt(S.s, S.x) ? 'The bag hit the water' : g < -.5 ? 'The bag landed on the tracks' : 'The bag touched the ground');
  if (rest && Math.abs(S.vs) < 1) { S.stuck += dt; if (S.stuck > 3) fail('The bag got stuck'); } else S.stuck = 0;
  L.coupons.forEach((c, i) => { if (!S.got.has(i) && Math.abs(c.s - S.s) < 1.5 && Math.hypot(c.x - S.x, c.y - S.y) < 1.5) { S.got.add(i); L.coup[i].visible = false; if (S.mode === 'play') { Sound.play('coupon'); if (S.got.size % 3 === 0 && S.gusts < 3) { S.gusts++; hint('Gust refilled', 1.2); } ui(); } } });
  for (const c of L.checks) if (S.s > c && S.cp < c) { S.cp = c; if (S.mode === 'play') { Sound.play('check'); hint('Checkpoint', 1.4); } }
}
function win() {
  S.mode = 'win'; S.end = 0; Sound.play('win'); const d = L.def, all = S.got.size >= L.coupons.length * .8, stars = 1 + (S.falls <= 3) + all, old = save.best[d.id];
  $('wt').textContent = Math.floor(S.t / 60) + ':' + String(Math.floor(S.t % 60)).padStart(2, '0'); $('wc').textContent = S.got.size + ' of ' + L.coupons.length; $('wf').textContent = S.falls;
  $('stars').innerHTML = starRow(stars); $('starnote').textContent = stars === 3 ? 'A perfect flight.' : S.falls > 3 ? 'Finish with 3 falls or fewer for another star.' : `Collect ${Math.ceil(L.coupons.length * .8)} coupons for the last star.`;
  save.best[d.id] = { stars: Math.max(stars, old ? old.stars : 0), t: old ? Math.min(old.t, S.t) : S.t }; store(save);
  $('next').textContent = li < LEVELS.length - 1 ? 'Next: ' + LEVELS[li + 1].name : 'Back to levels'; ui();
}

// ---------- autopilot: flies behind the menu, and checks that every level can be finished ----------
function pilot() {
  let tgt = null; for (const f of L.vents) if (f.s > S.s - .6 * f.r && (!tgt || f.s < tgt.s)) tgt = f;
  let gx = tgt ? tgt.x : 0, ay = 0; const din = tgt ? Math.abs(S.s - tgt.s) : 99, high = Math.min(L.ceil(S.s), 10) - 1.8, end = S.s > L.len - 22;
  if (end) { gx = 0; const b = L.len - S.s; ay = S.y < 2.6 + b * .1 && b > 3 ? 1 : b < 2 ? -.45 : 0; }
  else if (tgt && din < tgt.r + .8 && Math.abs(S.x - tgt.x) < tgt.r) ay = S.y < high ? -.5 : 0;
  const bad = []; const reach = 11, bs = [];
  for (let k = Math.floor(S.s / 10); k <= Math.floor((S.s + reach) / 10); k++) bs.push(...(L.solids[k] || []));
  for (const m of L.movers) if (!m.off && !m.bounce) { const c = m.s, [w, h, d] = m.size, e = m.train ? 60 : 5; if (c + d / 2 > S.s - 2 && c - d / 2 < S.s + reach + e) bs.push({ s0: S.s, s1: c + d / 2, x0: m.x - w / 2, x1: m.x + w / 2, y0: m.y - h, y1: m.y + h }); }
  for (const b of bs) if (b.s1 > S.s - .7 && b.s0 < S.s + reach && !b.bounce) { const dt = Math.max(0, b.s0 - S.s) / 8, y = S.y + (S.lift > .3 ? .5 : -1.5) * dt; if (b.y0 < y + 1 && b.y1 > y - 1.2) bad.push([b.x0 - 1, b.x1 + 1]); }
  const lm = L.lim(S.s + 5); let best = null, cost = 1e9; for (let x = lm[0] + .7; x < lm[1] - .6; x += .25) { let c = Math.abs(x - gx) + Math.abs(x - S.x) * .25; for (const [a, b] of bad) if (x > a && x < b) c += 40; const lo = Math.min(x, S.x), hi = Math.max(x, S.x); if (L.floor(S.s + 4, x) < -.5 && L.floor(S.s + 4, x) > -5) c += 6; if (c < cost) { cost = c; best = x; } }
  input.x = clamp((best - S.x) * .9 - S.vx * .12, -1, 1); input.y = ay; if (S.y < 1.7 && S.vy < 0 && S.gusts > 0 && !(tgt && din < tgt.r) && L.floor(S.s, S.x) > -5) input.gust = true;
}
function attract() { S.gusts = 0; S.got = new Set(); S.cp = 0; L.coup.forEach(m => m.visible = true); spawn(4); S.mode = 'menu'; ui(); }

// ---------- camera ----------
function camGoal(p, t) {
  const port = cam.aspect < .8, back = S.mode === 'menu' ? 6.4 : port ? 8.2 : 7.4, ce = L.ceil(S.s - back) - .5, lm = L.lim(S.s - back), end = clamp((S.s - L.len + 22) / 20, 0, 1);
  const y = Math.min(S.y * .86 + 2.7 + end * 1.4, ce); L.path.at(Math.max(S.s - back, -30), clamp(S.x * .82, lm[0] + .5, lm[1] - .5), Math.max(y, 1.4), p); L.path.at(S.s + 7 - end * 4, S.x * .88 * (1 - end * .3), S.y * .8 + (port ? .3 : .5) - end * 1.6, t);
}
function snapCam() { camGoal(camP, camT); }
let lifted = 0;
function camera(dt) {
  camGoal(v1, v2); const k = 1 - Math.exp(-dt * 7); camP.lerp(v1, k); camT.lerp(v2, 1 - Math.exp(-dt * 9)); cam.position.copy(camP);
  if (S.shake > 0 && !calm) { S.shake -= dt; cam.position.x += Math.sin(S.clock * 71) * S.shake * .25; cam.position.y += Math.sin(S.clock * 83) * S.shake * .25; } cam.lookAt(camT);
  // keep the bag above whichever panel covers the bottom of the screen
  const el = S.mode === 'menu' ? $('sheet') : S.mode === 'fail' || S.mode === 'win' ? $(S.mode).firstElementChild : null;
  if (el) { lifted = S.mode === 'menu' ? 1 : lerp(lifted, 1, k); cam.setViewOffset(innerWidth, innerHeight, 0, Math.min(el.offsetHeight, innerHeight * .75) * .5 * lifted, innerWidth, innerHeight); } else { lifted = 0; if (cam.view) cam.clearViewOffset(); }
}
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- one frame ----------
let acc = 0;
function tick(dt) {
  const run = S.mode === 'play' || S.mode === 'menu';
  if (S.mode !== 'pause') {
    acc = Math.min(acc + dt, .1);
    while (acc >= 1 / 60) { acc -= 1 / 60; S.clock += 1 / 60; L.bagS = S.s; for (const m of L.movers) m.step(m, S.clock); if (run && (S.mode === 'play' || S.mode === 'menu')) { if (S.mode === 'menu') pilot(); step(1 / 60); } }
    if (S.mode === 'fail') { S.end += dt; const g = Math.max(L.floor(S.s, S.x), -14) + .55; S.vy -= 9 * dt; S.y = Math.max(g, S.y + S.vy * dt); if (S.y > g) S.s += S.vs * dt * .3; S.tuck = 1; }
    if (S.mode === 'win') { S.end += dt; S.s = lerp(S.s, L.len, 1 - Math.exp(-dt * 9)); S.x *= Math.exp(-dt * 9); S.y = lerp(S.y, .9, 1 - Math.exp(-dt * 5)); S.tuck = 1; S.vs = S.vx = S.vy = 0; bag.group.scale.setScalar(lerp(bag.group.scale.x, .72, 1 - Math.exp(-dt * 5))); }
    for (const m of L.movers) if (m.mesh.visible = !m.off && m.s > S.s - 90 && m.s < S.s + 380) m.mesh.rotation.y = L.path.at(m.s, m.x, m.y, m.mesh.position) + m.ry;
    SHARE.uTime.value = S.clock; L.anim.forEach(f => f(S.clock)); L.coup.forEach((m, i) => { m.rotation.y = S.clock * 2 + i; });
    bag.deform(dt, S); blockShow(); L.wind.userData.t.value = S.clock; L.path.at(S.s, S.x, S.y, L.wind.userData.bag); fireworks.update(S.clock, px);
  }
  const th = L.path.at(S.s, S.x, S.y, bag.group.position); bag.group.rotation.y = th; bag.group.visible = !(S.inv > 0 && S.inv < 1.6 && S.tears && S.mode === 'play' && Math.sin(S.clock * 30) > .4);
  const g = surface(S.s, S.x, S.y), hgt = S.y - g, sc = clamp(.75 + hgt * .05, .7, 1.3); L.path.at(S.s, S.x, g + .06, blob.position); ring.position.copy(blob.position); blob.scale.setScalar(sc); ring.scale.setScalar(sc + .1); blob.visible = ring.visible = hgt < 25 && S.mode !== 'win'; blob.material.opacity = clamp(.5 - hgt * .025, .18, .5); ring.material.color.set(hgt < 2 ? '#ff3b30' : '#ffffff');
  L.stream(S.s, S.t < 4 ? 10 : 3); light(); for (const k in L.B.built) for (const m of L.B.built[k].children) if (m.userData.at !== undefined) m.visible = m.userData.at > S.s - 35 && m.userData.at < S.s + 105;
  camera(dt); sky.position.copy(cam.position);
  const D = L.def.light.dir || L.def.sky.sun; v1.set(...D).normalize().multiplyScalar(60); L.path.at(S.s + 9, S.x * .3, 0, v2); v2.x = Math.round(v2.x * 4) / 4; v2.z = Math.round(v2.z * 4) / 4; sun.target.position.copy(v2); sun.position.copy(v2).add(v1);
  if (L.motes) { const u = L.motes.material.uniforms; u.t.value = S.clock; u.cam.value.copy(cam.position); L.path.at(S.s + 1, 0, 0, v1); L.path.at(S.s, 0, 0, v2); u.drift.value.addScaledVector(v1.sub(v2), dt * (S.mode === 'pause' ? 0 : 9)); }
  Sound.wind(S.mode === 'play' || S.mode === 'menu' ? Math.abs(S.vs) + S.near * 25 : 0, S.lift); if (S.mode !== 'pause') Sound.music(L.def.tune);
  if (S.mode === 'play') { $('fill').style.width = clamp(S.s / L.len * 100, 0, 100) + '%'; $('stamfill').style.transform = `scaleX(${S.stam})`; $('stam').classList.toggle('empty', S.stam < .02); $('low').style.opacity = clamp((2.4 - hgt) / 1.6, 0, .9); } else $('low').style.opacity = 0;
}

// ---------- interface ----------
const svg = (p, c = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${c}">${p}</svg>`;
const STAR = '<path d="M12 2l3 6.6 7 .8-5.200 4.800 1.400 7.100L12 17.700 5.800 21.300l1.400-7.100L2 9.400l7-.8z"/>', starRow = n => [0, 1, 2].map(i => svg(STAR, i < n ? 'on' : '')).join('');
const show = (id, on) => { $(id).hidden = !on; };
function ui() {
  const m = S.mode; show('menu', m === 'menu'); show('hud', m === 'play' || m === 'pause'); show('fail', m === 'fail'); show('win', m === 'win'); show('pause', m === 'pause');
  document.body.dataset.mode = m;
  if (L) { $('coup').textContent = S.got.size + '/' + L.coupons.length; $('gustn').textContent = S.gusts; $('gust').classList.toggle('none', !S.gusts); $('hp').innerHTML = [0, 1, 2].map(i => `<i class="${i < 3 - S.tears ? 'on' : ''}"></i>`).join(''); $('hp').setAttribute('aria-label', 3 - S.tears + ' of 3 lives left on the bag'); }
  if (m === 'fail') $('again').focus({ preventScroll: true }); if (m === 'win') $('next').focus({ preventScroll: true }); if (m === 'pause') $('resume').focus({ preventScroll: true });
}
let ht = 0; function hint(s, sec) { const h = $('hint'); h.textContent = s; h.classList.add('on'); clearTimeout(ht); ht = setTimeout(() => h.classList.remove('on'), sec * 1000); }
let sel = 0;
function cards() {
  $('levels').innerHTML = LEVELS.map((d, i) => { const b = save.best[d.id]; return `<button id="lv-${d.id}" data-i="${i}" aria-pressed="${i === sel}"><img src="thumbs/${d.id}.jpg" alt="" width="320" height="200"><b>${d.name}</b><span class="stars">${starRow(b ? b.stars : 0)}</span></button>`; }).join('');
  $('go').textContent = 'Fly the ' + LEVELS[sel].name.toLowerCase();
}
function choose(i) { sel = i; cards(); load(i); attract(); const e = $('lv-' + LEVELS[i].id), p = $('levels'); p.scrollTo({ left: e.offsetLeft - (p.clientWidth - e.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); }
function toMenu(i = li) { choose(i); $('go').focus({ preventScroll: true }); }
const pause = () => { if (S.mode === 'play') { S.mode = 'pause'; ui(); } else if (S.mode === 'pause') { S.mode = 'play'; ui(); } };
const retry = () => begin(li, S.cp, true);
const go = () => { Sound.start(); zero(); begin(sel); };
$('levels').onclick = e => { const b = e.target.closest('button'); if (b) { Sound.start(); +b.dataset.i === sel ? go() : choose(+b.dataset.i); } };
$('go').onclick = go; $('again').onclick = () => { zero(); retry(); }; $('resume').onclick = pause; $('pbtn').onclick = pause; $('restart').onclick = () => begin(li); $('replay').onclick = () => begin(li);
$('next').onclick = () => { if (li < LEVELS.length - 1) { sel = li + 1; cards(); zero(); begin(sel); } else toMenu(); };
document.querySelectorAll('.tomenu').forEach(b => b.onclick = () => toMenu());
const setMute = m => { save.muted = m; store(save); Sound.mute(m); document.querySelectorAll('.mute').forEach(b => { b.textContent = m ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', !m); }); };
document.querySelectorAll('.mute').forEach(b => b.onclick = () => { Sound.start(); setMute(!save.muted); });

const setFast = f => { save.fast = f; store(save); eased = false; ratio = f ? Math.min(devicePixelRatio || 1, 1.25) : top; sun.castShadow = true; size(); document.querySelectorAll('.gfx').forEach(b => b.textContent = f ? 'Graphics: fast' : 'Graphics: best'); };
document.querySelectorAll('.gfx').forEach(b => b.onclick = () => setFast(!save.fast));

const keys = {}, zero = () => { for (const k in keys) keys[k] = 0; stick = null; $('stick').hidden = true; input.x = input.y = 0; input.gust = false; };
const readKeys = () => { input.x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0); input.y = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0); };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const c = e.code;
  if (S.mode === 'play' && /^(Arrow|Space)/.test(c)) e.preventDefault(); if (e.repeat) return; Sound.start();
  if (c === 'Escape' || c === 'KeyP') return pause(); if (c === 'KeyM') return setMute(!save.muted);
  if (S.mode === 'play') { if (c === 'KeyR') return retry(); if (c === 'Space') input.gust = true; keys[c] = 1; readKeys(); }
  else if (S.mode === 'fail' && c === 'Space' && S.end > .3) { e.preventDefault(); zero(); retry(); }
  else if (S.mode === 'menu' && (c === 'ArrowRight' || c === 'ArrowLeft')) { e.preventDefault(); choose((sel + (c === 'ArrowRight' ? 1 : LEVELS.length - 1)) % LEVELS.length); }
});
addEventListener('keyup', e => { if (keys[e.code]) { keys[e.code] = 0; if (S.mode === 'play') readKeys(); } });
addEventListener('blur', () => { if (S.mode === 'play') { zero(); pause(); } }); document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'play') { zero(); pause(); } if (Sound.ctx) document.hidden ? Sound.ctx.suspend() : Sound.ctx.resume(); });
let stick = null; const pad = $('hud'); // drag anywhere to steer
pad.addEventListener('pointerdown', e => { if (S.mode !== 'play' || e.target.closest('button') || stick) return; e.preventDefault(); Sound.start(); stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { pad.setPointerCapture(e.pointerId); } catch (_) { } const k = $('stick'); k.hidden = false; k.style.left = e.clientX + 'px'; k.style.top = e.clientY + 'px'; k.firstElementChild.style.transform = ''; });
pad.addEventListener('pointermove', e => { if (!stick || e.pointerId !== stick.id) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy), R = 52; if (d > R) { dx *= R / d; dy *= R / d; } const dz = v => Math.abs(v) < .14 ? 0 : (v - Math.sign(v) * .14) / .86; input.x = dz(dx / R); input.y = -dz(dy / R); $('stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; });
for (const n of ['pointerup', 'pointercancel']) pad.addEventListener(n, e => { if (stick && e.pointerId === stick.id) { stick = null; $('stick').hidden = true; input.x = input.y = 0; } });
$('gust').addEventListener('pointerdown', e => { e.preventDefault(); Sound.start(); input.gust = true; }); $('gust').addEventListener('click', e => { if (e.detail === 0) input.gust = true; });

const top = Math.min(devicePixelRatio || 1, 2); let ratio = top;
function size() { const w = innerWidth, h = innerHeight; if (!w || !h) return; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); if (best()) post.size(Math.round(w * ratio), Math.round(h * ratio)); else post.free(); cam.aspect = w / h; cam.fov = w / h < .8 ? 74 : w / h < 1.2 ? 66 : 56; cam.updateProjectionMatrix(); px = h * ratio / Math.tan(cam.fov * Math.PI / 360) * .5; if (L) { if (L.motes) L.motes.material.uniforms.px.value = px; } }
addEventListener('resize', size);

// on devices that cannot keep up, ease off in steps: glow and rays, then shadows. Resolution never drops below the screen's own, which would look blurry
let slow = 0, frames = 0, eased = false;
const steps = [() => ratio > 1.5 && (ratio = 1.5), () => !eased && (eased = true), () => sun.castShadow && !(sun.castShadow = false), () => ratio > 1 && (ratio = 1)];
function adapt(dt) { if (document.hidden || dt > .2) return; frames++; slow += dt > .025 ? 1 : 0; if (frames >= 75) { if (slow > 42) { for (const f of steps) if (f()) { size(); break; } } frames = slow = 0; } }
const best = () => post.ok && !save.fast && !eased;
function draw() { if (best() && post.main) post.render(scene, cam, SHARE.uSunV.value, L.def.look || {}); else { renderer.setRenderTarget(null); renderer.render(scene, cam); } }
let last = 0, live = true;
function loop(now) { if (!live) return; requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000 || 0, .25); last = now; tick(Math.min(dt, .1)); draw(); adapt(dt); }
function start(d) {
  setFast(!!save.fast); setMute(!!save.muted); d = d && d.level != null && LEVELS[d.level] ? d : null; sel = d ? d.level : 0; cards(); load(sel);
  if (d && d.playing) { Object.assign(S, { t: d.t, falls: d.falls, gusts: d.gusts, got: new Set(d.got), cp: d.cp }); begin(sel, d.cp, true); S.mode = 'pause'; ui(); } else attract();
  $('boot').remove(); requestAnimationFrame(loop);
  document.fonts && Promise.all(['400 74px Caprasimo', '800 40px Karla'].map(f => document.fonts.load(f))).then(() => { bag.paint(bag.tears); const s = signTex(); for (const m of [MATS.sign, MATS.signglow]) { m.map = s; m.needsUpdate = true; } }).catch(() => { });
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ level: S.mode === 'menu' ? sel : li, playing: /play|pause|fail/.test(S.mode), t: S.t, falls: S.falls, gusts: S.gusts, got: [...S.got], cp: S.cp }));
window.bagGame = { S, fw: fireworks, input, begin, tick, step, pilot, choose, LEVELS, get L() { return L; }, draw, post, get save() { return save; }, stop() { live = false; }, info: renderer.info };
hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
