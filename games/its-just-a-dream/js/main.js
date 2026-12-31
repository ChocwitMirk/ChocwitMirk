import { last as nanasRoom } from './last.js';
import * as Pc from './pieces.js';
import { THREE, CS, H, U } from './world.js';
import { buildStage, LOOK } from './stages.js';
import * as A from './audio.js';
import * as Pad from './pad.js';
import { makeLens } from './lens.js';
import { makeGlitch } from './glitch.js';
import { makeWay } from './way.js';
import * as D from './dream.js';
import * as M from './models.js';
import { photosReady } from './props.js';
import { setDrawn } from './textures.js';
const $ = i => document.getElementById(i), cv = $('c'), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, R = (a, b) => a + Math.random() * (b - a);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('marigold.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('marigold.' + k, JSON.stringify(v)); } catch {} } };
const opt = { sens: store.get('sens', 1), vol: store.get('vol', .8), rumble: store.get('rumble', true), calm: store.get('calm', matchMedia('(prefers-reduced-motion: reduce)').matches) };
const touch = matchMedia('(pointer: coarse)').matches; if (touch) $('keys').textContent = 'Left thumb to walk, right thumb to look, tap a thing to use it. Headphones help. Contains quick flashing images, flickering lights, a chase and sudden scares. "Softer flashing" tones them down.';

// ---------- renderer + the dream lens ----------
const rn = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); rn.localClippingEnabled = true; rn.shadowMap.enabled = true; rn.shadowMap.type = THREE.PCFSoftShadowMap; rn.autoClear = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(72, 1, .04, 90); scene.add(cam); cam.rotation.order = 'YXZ';
const torch = new THREE.SpotLight(0xffe2b0, 0, 14, .46, .75, 1.3); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.camera.near = .15; torch.shadow.bias = -.002; torch.position.set(-.26, -.02, .12); torch.target.position.set(0, -.12, -3); torch.visible = false; cam.add(torch, torch.target);
const lens = makeLens(rn, touch), post = lens; let scale = 1, auto = 1, vw = 0, vh = 0;
// ways the picture can come apart. A scene asks for them with X.fx({ melt: .4 }, seconds); they drift there and back
const FX0 = { melt: 0, echo: 0, spin: 0, swirl: 0, oil: 0, mirror: 0, beat: 0, red: 0, eyes: 0, vein: 0, trip: 0, haze: 0 }, FX = { ...FX0 }, fxTo = { ...FX0 }, fxK = {}; let fxDir = 1;
const fx = (o, s = 1.5) => { for (const k in o) { if (k === 'dir') { fxDir = o[k]; continue; } fxTo[k] = o[k]; fxK[k] = 3 / Math.max(.05, s); } }, fxOff = () => { Object.assign(FX, FX0); Object.assign(fxTo, FX0); fxDir = 1; };
function resize() { const d = Math.min(devicePixelRatio || 1, touch ? 1.25 : 1.5); vw = innerWidth; vh = innerHeight; rn.setPixelRatio(d); rn.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix(); const s = scale * auto, w = Math.max(320, vw * d * s | 0), h = Math.max(200, vh * d * s | 0); lens.size(w, h, vw * d, vh * d, s > .7); }
addEventListener('resize', resize);
const Way = makeWay(cam, () => X);
const Z = makeGlitch(rn, lens, cam, () => X);
function render() { S?.before?.(); lens.draw(scene, cam, Z.hold); }

// ---------- state ----------
let S = null, n = 0, mode = 'title', T = 0, st = 0; // st: seconds in this stage
const P = { x: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, bob: 0, eye: 1.02, tilt: 0, step: 0, lock: 0 };
const G = { eye: 0, eyeTo: 1, black: 0, blackTo: 0, wob: 0, wobTo: 0, ghost: 0, fov: 72, held: [], heldMesh: [], lamp: 1, torchOn: false, nurse: null, dark: 0, shake: 0 };
let timers = []; const after = (s, fn) => timers.push({ t: T + s, fn }); const key = {};
const placed = []; // parts of Nana already on the pillow
const NEED = ['glasses', 'teeth', 'hair', 'plate'];
const goal = () => S.need && G.held.includes(S.need);

// ---------- words that hang in the air ----------
let live = [];
// how far you can go from a point before you reach a wall: the words must hang in the room, never in the wallpaper
const clearOf = (x, z, q0 = .15) => { const L = S.plan, cx = Math.floor(x / CS), cz = Math.floor(z / CS); if (!L.at(cx, cz)) return false; const ux = x - cx * CS, uz = z - cz * CS; const by = (o, a, b, d) => d < (L.edge(o, a, b) === 2 ? .48 : q0) && L.solid(o, a, b); /* curtains hang out into the room */ return !(by('v', cx, cz, ux) || by('v', cx + 1, cz, CS - ux) || by('h', cx, cz, uz) || by('h', cx, cz + 1, CS - uz)); };
const reach = (x, z, dx, dz, max) => { let d = 0; while (d < max && clearOf(x + dx * (d + .04), z + dz * (d + .04)) && S.plan.vis(x, z, x + dx * (d + .04), z + dz * (d + .04))) d += .04; return Math.min(d, max); };
function hang(x, z, w, ry) { // where to put words of this width: nudged along, then turned, and made smaller only if nothing else works
  for (let i = 0; i < 14 && !clearOf(x, z, .2); i++) { const d = Math.hypot(P.x - x, P.z - z) || 1; x += (P.x - x) / d * .08; z += (P.z - z) / d * .08; }
  const base = ry ?? Math.atan2(P.x - x, P.z - z); let b = null; for (const o of ry === undefined ? [0, .18, -.18, .36, -.36, .54, -.54, .72, -.72] : [0]) { const r = base + o, c = Math.cos(r), n = -Math.sin(r), hi = reach(x, z, c, n, w), lo = reach(x, z, -c, -n, w), k = Math.min(1, (hi + lo) / w); if (!b || k > b.k + .04) { const h = w * k / 2, m = clamp(0, h - lo, hi - h); b = { k, r, x: x + c * m, z: z + n * m }; } if (b.k >= .97) break; } if (b.k < .62) b = { k: .8, r: base, x, z, over: 1 }; /* no room for it at a size you could read: let it hang over whatever is in the way */ return b; }
const apart = (q, x, z) => { const a = Math.atan2(q.m.position.x - P.x, q.m.position.z - P.z) - Math.atan2(x - P.x, z - P.z); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
function floatText(text, x, y, z, o = {}) {
  // one line at a time. If the last one has not been read yet and this would hang in front of it or behind it, this one waits its turn
  { let w = 0; const calm = n < 2 && !goal() && !G.nurse && !G.quiet ? 3.2 : 0; /* the first two walks: never one line on the heels of another, wherever it hangs */ for (const q of live) if (calm ? q.t < q.s + calm && q.t < q.d : q.t < q.s + 1.5 && q.t < q.d && apart(q, x, z) < 1) w = Math.max(w, q.s + (calm || 1.5) - q.t); if (w && !o.now) { const S0 = S; S.queued = (S.queued || 0) + 1; after(w + .05, () => { S0.queued--; o.again ? o.again() : calm && (Math.hypot(P.x - x, P.z - z) > 3.4 || !looking(x, y, z, 1.1)) ? inFront(text, o) : floatText(text, x, y, z, o); }); return; } }
  if (o.top) { const dx = x - P.x, dz = z - P.z, l = Math.hypot(dx, dz) || 1, f = Math.max(.7, Math.min(l, reach(P.x, P.z, dx / l, dz / l, l) - .05)); x = P.x + dx / l * f; z = P.z + dz / l * f; } // never on the far side of a wall
  const pale = S.first && S.plan.at(Math.floor(P.x / CS), Math.floor(P.z / CS)) === 'W'; // dark ink in her white room
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = 92, lines = text.split('|'); g.font = px + 'px Reenie, cursive'; const w = Math.max(...lines.map(l => g.measureText(l).width)) + 70; c.width = w; c.height = lines.length * 84 + 50;
  g.font = px + 'px Reenie, cursive'; g.textBaseline = 'middle'; g.fillStyle = pale ? '#160603' : o.col || '#fffaf0'; lines.forEach((l, i) => { if (S.L.sun) { g.lineJoin = 'round'; g.shadowBlur = 0; for (const [lw, al] of [[20, .16], [13, .26], [7, .55]]) { g.lineWidth = lw; g.strokeStyle = pale ? `rgba(255,252,244,${al * .5})` : `rgba(38,18,4,${al})`; g.strokeText(l, 35, 62 + i * 82); } } for (const q of pale ? [9, 4] : S.L.sun ? [30, 30, 22, 12, 5] : [16, 5]) { g.shadowColor = pale ? 'rgba(255,253,248,.55)' : 'rgba(30,12,0,.95)'; g.shadowBlur = q; g.fillText(l, 35, 62 + i * 82); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = (o.size || .17) / 84, at = hang(x, z, c.width * s - .06, o.ry), m = new THREE.Mesh(new THREE.PlaneGeometry(c.width * s, c.height * s), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !o.top && !at.over, side: THREE.DoubleSide, uniforms: { t: { value: t }, a: { value: 0 }, f: { value: 0 }, k: { value: 1.25 } }, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform float a,f,k; float h(vec2 p){return fract(sin(dot(floor(p),vec2(12.9,78.2)))*43758.5);} void main(){vec4 c=texture2D(t,v+f*vec2(0.,-.12*h(v*vec2(40.,1.)))); float r=smoothstep(a*1.25,a*1.25-.2,v.x); c.a*=r*(1.-smoothstep(0.,1.,f*1.6-h(v*vec2(60.,14.))*.6)); c.rgb/=max(texture2D(t,v).a,.001); gl_FragColor=vec4(c.rgb*k,c.a);}' }));
  m.position.set(at.x, y, at.z); m.renderOrder = 8; m.rotation.y = at.r; if (G.flip > .5) { m.rotation.z = Math.PI; m.position.y = H - y; } m.scale.setScalar(at.k); scene.add(m); S.lastText = [at.x, y, at.z]; for (const q of live) if (q.t < q.d && apart(q, at.x, at.z) < 1) { q.d = q.t; q.f = .35; } /* older words make way */ live.push({ m, top: o.top || at.over, t: 0, d: o.d || 6.5, s: Math.max(.9, text.length * .034) });
}
function sayWords(w) { if (w.used) return; w.used = true; floatText(w.text, ...w.p, w); w.fn?.(); }
// the first lines in a room. due() hangs one after a while, or as soon as you reach for the door
const due = (t, text, x, y, z, o = {}) => { const q = { done: 0, go(near) { if (q.done) return; q.done = 1; near ? inFront(text, o) : floatText(text, x, y, z, o); } }; (S.due ||= []).push(q); after(t, () => q.go()); return q; };
const inFront = (text, o = {}) => floatText(text, P.x - Math.sin(P.yaw) * 1.7, 1.4, P.z - Math.cos(P.yaw) * 1.7, { ...o, ry: undefined, p: undefined, top: 1, again: () => inFront(text, o) }), regionOf = (x, z) => S.plan.at(Math.floor(x / CS), Math.floor(z / CS)), house = () => n <= 2 || n === 30;
// a door does not let you go until you have read what the room had to say. It turns your head to the words, and opens by itself when you have
function notYet(d) {
  if (DV.skip) return false;
  if (G.nurse || !house() || d.locked || (d !== S.roomDoor && (n === 30 || !goal() || (d !== S.exitL && d !== S.exitR)))) return false;
  const reading = () => S.queued > 0 || live.some(q => q.t < q.s + .6 && q.t < q.d); let hold = reading();
  if (!hold) { const q = S.due?.find(v => !v.done), id = regionOf(P.x, P.z), w = !q && S.words.find(v => !v.used && regionOf(...v.at) === id); if (q) { q.go(1); hold = true; } else if (w) { w.used = true; inFront(w.text, { col: w.col }); w.fn?.(); hold = true; } }
  if (!hold && d === S.roomDoor && S.hold?.()) { if (S.wait !== d) { S.wait = d; d.shake = .22; A.play('tick', [d.cx, 1, d.cz], .5); } return true; } // something in the room is about to happen
  if (!hold) return false; if (S.wait !== d) { S.wait = d; d.shake = .22; A.play('tick', [d.cx, 1, d.cz], .5); } const at = S.lastText; if (at && !P.lock && !G.turnTo) { G.turnTo = at.slice(); after(.7, () => { if (!P.lock) G.turnTo = null; }); } return true; }
let sayT = 0; function say(t, d = 3) { $('say').textContent = t; $('say').style.opacity = 1; sayT = T + d; }

// ---------- stage scripts ----------
const W = (x, y, z, t, at, r, o) => S.word(x, y, z, t, at, r, o);
const script = [
  () => { // 0: afternoon
    S.need = 'glasses'; A.mix({ room: .10, buzz: 0, drone: 0, high: 0, breath: 0, static: .10 }, 2);
    // you wake up in her bed, looking at the ceiling, and climb out on the side by the lamp
    P.lock = 1; P.yaw = .12; P.pitch = 1.12; P.eye = .74; const y0 = .12, e = (a, b) => { const q = clamp((st - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
    S.move = () => { const a = e(3.4, 5.2), b = e(5.0, 6.8); P.x = 1.5 + .92 * b; P.z = 5.42 - .52 * a - 1.0 * b; P.eye = .74 + .24 * a + .05 * b; P.pitch = 1.12 - 1.30 * a + .10 * b; P.tilt = .16 * (1 - a) - .07 * Math.sin(Math.PI * b); P.yaw = y0 + (-1.5 - y0) * b; P.vx = P.vz = 0; if (b >= 1) { S.move = null; P.lock = 0; } };
    after(3.3, () => A.play('rustle', [1.5, .7, 5])); if (!G.cp) { due(7.2, 'I woke up|in Nana\'s bed.', 4.4, 1.45, 3.9); due(9.6, 'It was only a bad dream.', 4.2, 1.75, 3.3); }
    if (!G.cp) W(12.6, 1.95, 4.4, 'At Christmas we made smiles|for the ones who forgot how.', [10.6, 3.6], 1.3); /* Marigold House and Mrs. Adler's bus were both read on the first walk */
    if (!G.cp) W(17.2, 1.75, 7.6, 'Nobody turned round.|Nobody ever does.', [17.0, 5.8], 1.3);
    put('glasses', [13.6, .635, 10.55], [0, 1.9, 0], 'Nana\'s glasses', () => { inFront('She can\'t have gone far.|She can\'t see far.'); after(5, () => { A.play('chime'); say('"Visiting time is over. Visiting time is over."', 4); }); W(26.4, 1.85, 16.4, 'This is the way out.|I remember it.', [26.4, 10.6], 1.4); }, 1, true); // not on the table until there is nowhere else to look
  },
  () => { // 1: dusk
    S.need = 'teeth'; S.lay0 = 'glasses'; A.mix({ room: .14, buzz: .035, drone: .10, high: 0, breath: 0, static: .16 }, 3);
    due(1, 'I fell asleep in Nana\'s chair again.', 2.9, 1.08, 3.1); due(5, 'It got late very quickly.', 2.4, 1.62, 2.9); needLay('Put her glasses on the pillow');
    put('glasses', [2.36, .640, 5.42], [0, .5, 0], 'Nana\'s glasses', () => {}); // the glitch took them. They are back beside her bed
    W(8.6, 1.75, 4.3, 'I was sure|I had woken up.', [6.9, 3.6], 1.2); W(16.6, 1.85, 2.8, 'The bus is not coming,|Mrs. Adler.', [14.4, 3.7], 1.3); W(17.4, 1.75, 8.6, 'They were all being|punished for something.', [17.2, 6.0], 1.4); W(23.8, 1.6, 16.2, 'Nana takes her teeth out|to tell the truth.', [24.4, 16.2], .9);
    put('teeth', [21.6, .925, 14.63], [0, .3, 0], 'Nana\'s teeth', () => { A.play('takeBad'); G.wobTo = .5; after(3, () => G.wobTo = .12); after(.8, () => { A.play('slam', [25.2, 1, 16.2]); S.bathDoor.want = 0; S.bathDoor.speed = 9; lampsOut(1.8); }); after(3.4, () => { for (const r of S.residents) r.stare = true; sitOutside(); floatText('Someone has been|standing here.', 24.2, 1.55, 16.6); }); after(5.5, () => { A.play('chime', true); say('"All residents to their beds. All residents to their beds."', 4); }); }, 1.5);
    S.tick = () => { if (Math.random() < .0012) A.play('whisper', [P.x + R(-3, 3), 1, P.z + R(-3, 3)]); if (Math.random() < .0008) A.play('far'); };
    for (const r of S.residents) r.sneak = true;
  },
  () => { // 2: night
    S.need = 'hair'; S.lay0 = 'teeth'; A.mix({ room: .16, buzz: .10, drone: .26, high: .05, breath: 0, static: .3 }, 3); G.flick = 1;
    if (G.again) due(1, 'I fell asleep in Nana\'s chair again.', 2.9, 1.08, 3.1, { col: '#e9d6c0' }); else D.under(X); /* supper let you out from under her bed */ due(G.again ? 5 : 6, 'Something is in her bed.', 1.9, 1.5, 4.0, { col: '#e9d6c0' }); needLay('Put her teeth on the pillow', () => { after(.7, () => { if (S.roomDoor) { S.roomDoor.locked = false; A.play('locked', [6, 1, 4.2]); } }); after(1.8, () => { if (!G.held.includes('hair')) inFront('Her hair will be|at the hairdresser\'s.', { d: 5 }); }); });
    if (!G.torchOn) { S.torchItem = S.thing(b => { b.add('paint', new THREE.CylinderGeometry(.018, .018, .12, 14), undefined, undefined, 1, 0xc8322a); b.add('metal', new THREE.CylinderGeometry(.03, .02, .04, 14), [0, .07, 0], undefined, 1, 0xd9c27a); }, [2.36, .625, 5.42], [1.57, .5, 0]); S.inter.push({ p: [2.36, .62, 5.42], r: 1.7, label: 'My torch', on: () => !G.torchOn, fn: () => { G.torchOn = true; S.torchItem.visible = false; A.play('take'); floatText('My torch.|I left it at home.', 2.7, 1.35, 4.9); } }); }
    W(7.3, 1.7, 4.3, 'The night nurse walks|when the lights go out.', [6.5, 3.7], 1.0, { fn: () => sighting() });
    put('hair', [10.9, .84, 9.6], [0, -2.2, 0], 'Nana\'s hair', () => { A.play('takeBad'); after(.45, () => A.clip('toll', [13, 9, -16], 1.6, { wet: .7 })); after(2.5, () => { lampsOut(2.6); A.play('boom'); }); after(3.8, () => { floatText('Run.', P.x - Math.sin(P.yaw) * 1.6, 1.25, P.z - Math.cos(P.yaw) * 1.6, { size: .34, col: '#ff9a7a' }); }); after(5.2, () => wakeNurse(3.0, 4.2, { lit: 3.6, dark: 2.0, speed: 5.0 })); }, 1.1);
    W(10.2, 1.5, 7.6, 'She liked it set|on a Thursday.', [9.2, 6.4], 1.2); W(26.4, 1.8, 13.5, 'The sign used to say|something else.', [26.4, 16.5], 1.4, { ry: 0 });
    S.tick = () => { if (Math.random() < .0016) A.play('whisper', [P.x + R(-3, 3), 1, P.z + R(-3, 3)]); if (Math.random() < .0016) A.play('far'); }; for (const r of S.residents) r.stare = true;
  },
  () => { // 3: every door is ours
    S.need = 'plate'; A.mix({ room: .12, buzz: .24, drone: .24, high: .09, breath: 0, static: 0 }, 3); G.flick = .6; G.torchOn = true; A.humAt(S.goal[0], 1.2, S.goal[1], { v: .75, det: .35, rate: .52 });
    after(1.2, () => floatText('All the doors|were ours.', P.x - Math.sin(P.yaw) * 2, 1.3, P.z - Math.cos(P.yaw) * 2)); after(7, () => say('Listen. That\'s Nana humming.', 4)); after(16, () => wakeNurse(...farFrom(11), { lit: 4.8, dark: 2.0, speed: 3.3 }));
    put('plate', [S.goal[0], .63, S.goal[1]], [-1.4, .4, 0], 'The smile I made for Nana', () => { A.humStop(.05); G.nurse = null; S.nurse.visible = false; A.play('takeBad'); A.mix({ buzz: 0, drone: 0, high: 0, breath: 0 }, .4); lampsOut(99); floatText('I drew it for the day|she couldn\'t find hers.', S.goal[0] - Math.sin(P.yaw) * 1.4, 1.3, S.goal[1] - Math.cos(P.yaw) * 1.4, { d: 5 }); after(5, () => { A.play('creak', [P.x, 1, P.z]); Way.lamp(31); }); });
    W(6, 1.6, 6, 'I have been down|this one.', [6, 4.4], 2); S.tick = () => { if (Math.random() < .0014) A.play('far'); }; for (const r of S.residents) r.stare = Math.random() < .5;
  },
  () => { // 4: the long room
    S.lay0 = 'hair'; A.mix({ room: .06, buzz: .05, drone: .3, high: .10, breath: .10, static: 0 }, 4); G.flick = .35; for (const r of S.residents) r.stare = true;
    after(1.5, () => floatText('Her bed was further away|than it used to be.', 3, 1.5, 4.4)); W(3, 1.5, 13.5, 'They were very quiet.|They wanted me to do it right.', [3, 10], 2);
    needLay('Give Nana her hair', () => { S.lay0 = 'plate'; needLay('Give Nana her smile', finale); });
  },
  () => nanasRoom(X, rn, scene, ending),
];
S = null;
function put(k, p, r, label, fn, s = 1, when) { let got = 0; /* once is once: what you have carried to her bed stays there */ const m = S.thing(S.make[k], p, r, s); if (when) { m.visible = false; S.laid = (x, y, z) => { m.visible = true; when = null; p[0] = x; p[1] = y; p[2] = z; m.position.set(x, y, z); m.rotation.set(0, P.yaw + .25, 0); m.scale.multiplyScalar(1.5); m.traverse(q => { const u = q.userData.u; if (u) { S.plan.sample(x, .4, z, u); u.uTint?.value.setScalar?.(1.7); } }); }; } S.inter.push({ p, r: 1.9, label, on: () => !when && !got && !G.held.includes(k), fn: () => { got = 1; m.visible = false; hold(k); A.play('take'); fn(); } }); }
// a piece of Nana is in your hand for a few seconds, then in your pocket until you are beside her bed. Anything else you carry stays in your hand
const inHand = k => !NEED.includes(k) || T < (G.showT?.[k] || 0) || (S.layK === k && !!S.bed && Math.hypot(P.x - S.bed.x, P.z - S.bed.pz) < 2.4);
function hold(k) { G.held.push(k); (G.showT ||= {})[k] = T + 4.5; showHeld(); }
function showHeld() { for (const m of G.heldMesh) m.removeFromParent(); G.heldMesh = []; if (!S) return; G.held.forEach((k, i) => { const m = S.thing(S.make[k], [0, 1, 0]); m.removeFromParent(); m.position.set(.27 - i * .17, k === 'plate' ? -.27 : -.25, -.44); m.rotation.set(k === 'plate' ? -.5 : .3, -.35, 0); m.scale.setScalar((k === 'hair' ? .55 : k === 'plate' ? .55 : .9) * .36); m.position.multiplyScalar(.36); m.traverse(o => { o.castShadow = false; }); cam.add(m); m.userData.k = k; G.heldMesh.push(m); }); }
function needLay(label, then) { const k = S.lay0; S.layK = k; S.inter.push({ p: [S.bed.x, .8, S.bed.pz], r: 2.1, label, on: () => G.held.includes(k), fn: () => { G.held = G.held.filter(q => q !== k); showHeld(); S.place(k); placed.push(k); A.play('place'); if (then) then(); else after(.7, () => { if (S.roomDoor) { S.roomDoor.locked = false; A.play('locked', [6, 1, 4.2]); } }); } }); }
function lampsOut(s) { Pad.rumble(.25, .5, 160); G.dark = T + s; A.play('off'); }
function sitOutside() { const r = S.residents[S.residents.length - 1]; if (r) { r.stare = true; } }
function sighting() { // she is at the far end, then she is not
  const N = S.nurse; if (!N || G.nurse) return; N.position.set(25.9, 0, 3.6); N.rotation.y = -Math.PI / 2; N.visible = true; N.pose(0); lightNurse(); A.play('swell'); S.seen = 0;
  S.watch = dt => { if (looking(N.position.x, 1.8, N.position.z, .5)) S.seen += dt; if (S.seen > 1.3 || P.x > 16) { S.watch = null; A.play('sting', .45); lampsOut(1.6); after(.5, () => N.visible = false); } };
}
function next() { G.cp = 0; load(D.ORDER[D.ORDER.indexOf(n) + 1]); }
function drift(s = 1.1) { if (mode !== 'play') return; mode = 'leave'; G.nurse = null; G.blackTo = 1; after(s, () => { mode = 'play'; next(); }); } // the way on is only ever the dark
function lightNurse() { const N = S.nurse; for (const u of N.userData.us) { S.plan.sample(N.position.x, 1.4, N.position.z, u); } }
function farFrom(min) { // somewhere behind you: further from the humming than you are
  const g = S.goal, len = (x, z, u, v) => S.plan.path(x, z, u, v)?.length ?? 0, me = len(P.x, P.z, ...g); let b = null, bd = 1e9; for (const strict of [true, false]) { for (let z = 1; z < S.plan.D; z += 2) for (let x = 1; x < S.plan.W; x += 2) { const X = x * CS + .1, Z = z * CS + .1, q = len(P.x, P.z, X, Z); if (q > min && q < bd && (!strict || len(X, Z, ...g) > me + 4)) { bd = q; b = [x * CS, z * CS]; } } if (b) return b; } return [P.x, P.z + 6]; }
function wakeNurse(x, z, o) { if (goal() && n === 3) return; const N = S.nurse; N.position.set(x, 0, z); N.visible = true; G.nurse = { ...o, darkFor: o.dark, t: o.lit * .7, dark: false, step: 0 }; lightNurse(); A.play('swell'); A.play('gasp', .55); A.mix({ drone: .36, high: .14, breath: .05 }, 2); }
const looking = (x, y, z, c) => { const f = new THREE.Vector3(); cam.getWorldDirection(f); const v = new THREE.Vector3(x - cam.position.x, y - cam.position.y, z - cam.position.z).normalize(); return f.dot(v) > 1 - c * .3 && S.plan.vis(P.x, P.z, x, z); };
function caught() { if (DV.safe) return;
  if (mode !== 'play') return; G.hid = null; mode = 'caught'; fx({ swirl: .7, echo: .8, spin: .8, red: .35, dir: -1 }, .2); Pad.rumble(1, 1, 900); const N = S.nurse; const dx = P.x - N.position.x, dz = P.z - N.position.z, d = Math.hypot(dx, dz) || 1; N.position.set(P.x - dx / d * .92, -.98, P.z - dz / d * .92); N.rotation.y = Math.atan2(dx, dz); N.pose(1.05, 0); N.userData.neck.rotation.x = .75; N.userData.head.rotation.x = -.5; for (const u of N.userData.us) { u.uDL.value.set(1.2, 0, 0, 0); u.uDD.value.set(0, 1); } G.face = Math.atan2(dx, dz); G.dark = 0; G.lampForce = 1; A.play('sting', 1); A.play('rustle', [N.position.x, 1.3, N.position.z]); G.shake = opt.calm ? .15 : 1; G.nurse = null;
  after(1.15, () => { A.humStop(.02); A.mix({ drone: .14, high: 0, buzz: 0, breath: 0 }, .3); Way.dragged(() => { G.lampForce = 0; load(n, true); }); });
}
// anything that is not the nurse
function grabbed(x, z, y = 1, how = null) { if (mode !== 'play' || DV.safe) return; G.hid = null; mode = 'caught'; Pad.rumble(1, 1, 900); G.face = Math.atan2(P.x - x, P.z - z); A.play('sting', 1); A.play('scream', [x, y, z], .6); G.shake = opt.calm ? .15 : 1; G.nurse = null; after(.75, () => { A.humStop(.02); A.mix({ drone: 0, high: 0, buzz: 0, breath: 0 }, .1); const go = () => load(n, true); if (how === 'robe') Way.sheet({ sty: 2, go, in: .4, hold: 1.2 }); else if (how === 'broom') Way.sheet({ sty: 3, go, up: 1, in: .5, hold: 1.4 }); else if (how === 'floor') Way.sink(0, { go }); else if (how === 'wring' || how === 'hair') Way.veil(how, { go }); else { G.black = G.blackTo = 1; after(1.55, go); } }); }
// you looked at them. Her face, a scream, and then nothing at all
function stared(cp) { if (mode !== 'play' || DV.safe) return false; G.hid = null; mode = 'caught'; G.face = P.yaw; G.nurse = null; const r = (a, b) => a + Math.random() * (b - a), L = [{ t: .05, gl: .9 }, { t: .13, face: 'stare', gl: .22, o: { zoom: 1.02 } }, { t: .05, gl: .95 }]; for (let i = 0; i < 17; i++) { L.push({ t: r(.065, .115), face: 'stare', gl: i % 3 === 1 ? .75 : r(.12, .4), o: { zoom: 1.10 + i * .048 + r(0, .06), roll: r(-.07, .07), x: r(-.05, .05), y: r(-.04, .04), lit: r(1.3, 2) } }); if (i % 3 === 2) L.push({ t: .035, gl: 1 }); }
  A.hush?.(.05); if (!A.clip('stare', null, 1.5, { wet: .06 })) { A.play('sting', 1); A.clip('scream2', null, 1.9, { wet: .25 }) || A.play('scream', null, 1); } /* the author's own sound. The others only if it has not loaded */ Pad.rumble(1, 1, 1900); G.shake = opt.calm ? .15 : 1; fx({ swirl: .4, echo: .5, red: .45, spin: .5, dir: -1 }, .08); Z.burst(L, { force: 1, v: 1 }); const d = opt.calm ? 1.6 : L.reduce((a, s) => a + s.t, 0) - .02;
  after(d, () => { G.black = G.blackTo = 1; A.humStop(.02); A.mix({ drone: 0, high: 0, buzz: 0, breath: 0, static: 0 }, .05); }); after(d + 2.3, () => { G.cp = cp; load(n, true); }); return true; }
// you touched the one with the doll. She turns, she is in your face, and the place starts again
function touched(g, k = 'dollnurse') { if (mode !== 'play' || DV.safe) return false; G.hid = null; mode = 'caught'; G.nurse = null; S.evt = null; G.turnTo = null; const r = (a, b) => a + Math.random() * (b - a), q = g.position, dx = P.x - q.x, dz = P.z - q.z, a = Math.atan2(dx, dz), D = opt.calm ? .75 : 1; G.face = a; G.dark = 0; G.lampForce = 1; const x0 = q.x, z0 = q.z, r0 = g.rotation.y, t0 = T; for (const u of g.userData.us) { u.uDL.value.setScalar(1.1); }
  A.hush?.(.05); A.play('gasp', .9); A.clip('crunch3', [q.x, 1.4, q.z], 1.5); Pad.rumble(1, 1, 1600); G.shake = opt.calm ? .12 : .6; const old = S.watch; S.watch = dt => { const t = T - t0, c = clamp(t / .16, 0, 1), l = clamp((t - .16) / .20, 0, 1); g.rotation.y = r0 + Math.atan2(Math.sin(a - r0), Math.cos(a - r0)) * c; q.x = lerp(x0, P.x - Math.sin(a) * .40, l * l); q.z = lerp(z0, P.z - Math.cos(a) * .40, l * l); q.y = -.42 * l * l; g.rotation.z = opt.calm ? 0 : .05 * Math.sin(T * 61) * l; g.visible = t < .62; };
  after(.30, () => { A.play('sting', 1.1); A.play('scream', [P.x, 1, P.z], .9); A.clip('girl', null, .9, { rate: .8 }); fx({ swirl: .4, echo: .5, red: .35, spin: .4, dir: -1 }, .08); });
  const L = [{ t: .05, gl: .9 }]; for (let i = 0; i < 11; i++) { L.push({ t: r(.07, .12), face: k, gl: i % 3 === 1 ? .7 : r(.1, .35), o: { zoom: 1.35 + i * .11 + r(0, .1), roll: r(-.16, .16), x: r(-.05, .05), y: r(-.04, .04), turn: r(-.25, .25), side: r(-.6, .6) } }); if (i % 3 === 2) L.push({ t: .035, gl: 1 }); } after(.52, () => Z.burst(L, { force: 1, v: 1 })); const d = .52 + (opt.calm ? 1.2 : L.reduce((a, s) => a + s.t, 0) - .02) * D;
  after(d, () => { G.black = G.blackTo = 1; S.watch = old; g.visible = false; G.lampForce = 0; A.humStop(.02); A.mix({ drone: 0, high: 0, buzz: 0, breath: 0, static: 0 }, .05); }); after(d + 1.9, () => load(n, true)); return true; }
function redo(cp) { mode = 'caught'; G.face = P.yaw; G.turnTo = null; G.black = G.blackTo = 1; A.humStop(.02); A.mix({ drone: 0, high: 0, buzz: 0, breath: 0, static: 0 }, .05); after(1.9, () => { G.lampForce = 0; P.lock = 0; G.cp = cp; load(n, true); }); }
// small enough to fit where nobody looks
const mask = new THREE.Mesh(new THREE.PlaneGeometry(.5, .32), new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; uniform float k; void main(){ float a; if(k<1.5){ float s=abs(fract(v.y*11.)-.5); a=mix(1.,smoothstep(.16,.30,s),step(.30,v.y)*step(v.y,.80)*step(.16,v.x)*step(v.x,.84)); } else a=max(smoothstep(.60,.70,v.y),smoothstep(.34,.24,v.y)); gl_FragColor=vec4(.002,.0015,.001,a); }' })); mask.position.z = -.16; mask.renderOrder = 20; mask.visible = false; cam.add(mask);
function hide(h) { const N = S.nurse; if (G.nurse) G.nurse.knows = Math.hypot(N.position.x - P.x, N.position.z - P.z) < 3.6 && S.plan.vis(P.x, P.z, N.position.x, N.position.z); G.hid = h; h.back = [P.x, P.z]; P.x = h.x; P.z = h.z; P.vx = P.vz = 0; P.yaw = h.yaw; P.pitch = 0; mask.material.uniforms.k.value = h.kind === 'bed' ? 2 : 1; A.play('creak', [h.x, 1, h.z], .05); A.play('rustle', [h.x, .8, h.z]); h.fn?.(); }
function comeOut() { const h = G.hid; if (!h) return; if (S.onOut?.(h)) return; G.hid = null; [P.x, P.z] = h.back; A.play('rustle', [h.x, .8, h.z]); }
function hideAt(x, z, yaw, kind = 'locker', o = {}) { const h = { x, z, yaw, kind, y: kind === 'bed' ? .34 : 1.02, ...o }; S.hides.push(h); S.inter.push({ p: [x, kind === 'bed' ? .45 : 1, z], r: 1.8, wide: true, label: kind === 'bed' ? 'Hide under it' : kind === 'table' ? 'Hide under the table' : 'Hide', on: () => !G.hid && mode === 'play' && (!h.on || h.on()), fn: () => hide(h) }); return h; }
function finale() {
  mode = 'watch'; P.lock = 1; fx({ echo: .35, beat: .5, melt: .08 }, 6); const N = S.nana, face = (x, z, yw = 0) => { N.position.set(x, 0, z); N.rotation.y = Math.atan2(P.x - x, P.z - z) + yw; for (const u of N.userData.us) u.uDL.value.set(.9, 0, 0, 0); }; A.mix({ drone: .05, high: .16, breath: .16, buzz: 0 }, .5);
  after(1.4, () => { lampsOut(1.7); }); after(2.6, () => { S.group.traverse(o => { if (o.userData.u && placedMeshes.includes(o)) o.visible = false; }); for (const m of placedMeshes) m.visible = false; N.visible = true; N.userData.body.position.y = 0; face(S.bed.x, S.bed.z + .15); N.position.y = .12; G.turnTo = [N.position.x, 1.3, N.position.z]; });
  after(3.6, () => { A.play('creak', [1.5, 1, S.bed.z]); }); after(5, () => { say('"There you are."', 2.6); A.play('nana', 'there', [N.position.x, 1.2, N.position.z], 1.5); }); after(7.6, () => lampsOut(1.2)); after(8.3, () => { const f = [P.x - Math.sin(P.yaw) * 1.45, P.z - Math.cos(P.yaw) * 1.45]; face(...f); N.position.y = 0; G.turnTo = [f[0], 1.2, f[1]]; }); after(9.8, () => { say('"Did you have a bad dream, Punkin?"', 3); A.play('nana', 'dream', [N.position.x, 1.2, N.position.z], 1.5); }); after(12.6, () => { lampsOut(.9); A.play('heart'); });
  after(13.4, () => { const f = [P.x - Math.sin(P.yaw) * .55, P.z - Math.cos(P.yaw) * .55]; face(...f); N.position.y = -.08; G.dark = 0; Pad.rumble(1, 1, 800); fx({ swirl: .9, echo: .85, red: .4, spin: 1, dir: -1 }, .2); A.play('sting', 1.1); G.shake = opt.calm ? .15 : 1; N.userData.head.scale.setScalar(1.25); }); after(14.3, () => { G.flash = 1; }); after(14.5, () => { G.black = 1; G.blackTo = 1; G.flash = 0; }); after(16.4, () => load(5));
}
let placedMeshes = [];
function ending() { mode = 'end'; document.exitPointerLock?.(); $('end').hidden = false; $('dot').hidden = true; A.mix({ room: 0, drone: 0, high: 0 }, 2); store.set('stage', 0); store.set('at', null); }

// ---------- loading a stage ----------
// build the next place while this one is still dark, so that walking into it takes no time at all
let ahead = null; const drop = () => { if (ahead) { ahead.dispose(); ahead = null; } };
function prepare(i) { if (ahead?.key === i) return; drop(); ahead = buildStage(i, rn); ahead.key = i; const g = S.group; g.removeFromParent(); scene.add(ahead.group); try { rn.compile(scene, cam); const seen = new Set(); ahead.group.traverse(o => { for (const m of [o.material].flat()) if (m) for (const k of ['map', 'normalMap', 'bumpMap', 'alphaMap', 'roughnessMap']) { const t = m[k]; if (t?.image && !seen.has(t)) { seen.add(t); rn.initTexture(t); } } }); rn.initTexture(ahead.gridTex); } catch (e) { console.warn(e); } ahead.group.removeFromParent(); scene.add(g); }
function load(i, again) {
  fxOff(); Z.clear(); G.fear = 0;
  timers = []; live.forEach(l => l.m.removeFromParent()); live = []; if (S) { S.group.removeFromParent(); S.dispose(); } A.humStop(.1); U.uRot.value = 0; A.mix({ squirm: 0 }, .2);
  n = i; if (i === 30 && mode !== 'title') { store.set('wound', 0); store.set('heard', 0); } if (ahead?.key === i) { S = ahead; ahead = null; } else { drop(); S = buildStage(i, rn); } const L = LOOK[i]; scene.add(S.group); S.inter = []; S.hides = []; st = 0; if (i !== 30 && i !== 5) store.set('at', [i, G.cp || 0]); if (i > 0 && i < 5) store.set('stage', i); U.uBend.value.set(0, 0, 0, 0); G.flip = 0; G.hid = null; G.quiet = 0;
  { const q = S.near || .04; if (n === 23) cam.near = .008; else cam.near = q; cam.updateProjectionMatrix(); } U.uDayCol.value.setRGB(...L.day); U.uLampCol.value.setRGB(...L.lamp); U.uAmb.value.setRGB(...L.amb); U.uGrid.value = S.gridTex; U.uGridSize.value.set(S.plan.W * CS, S.plan.D * CS); U.uWet.value = L.wet; U.uTrip.value = L.trip; scene.fog = new THREE.FogExp2(new THREE.Color(L.fog[0]).multiplyScalar(L.sun && i !== 1 ? .8 : 1), L.fog[1]); scene.background = new THREE.Color(...(L.sky ? L.sky : i === 0 || i === 5 ? [1.6, 1.7, 1.5] : i === 1 ? [1.2, .5, .2] : L.fog[0] ? new THREE.Color(L.fog[0]).toArray() : [0, 0, 0]));
  for (const k of ['expo', 'sat', 'grain', 'ca', 'vig']) post.uniforms[k].value = L[k]; post.uniforms.tint.value.set(...L.tint); scale = L.scale; lens.E.gloss = [3, 16, 21].includes(i) ? 0 : .55 + .75 * (L.wet ?? .5); resize();
  Object.assign(G, { black: 1, blackTo: 0, eye: 0, eyeTo: 1, wob: 0, wobTo: L.warp * .5, ghost: 0, dark: 0, nurse: null, flick: 0, shake: 0, turnTo: null, lampForce: 0, flash: 0, white: i === 25 ? 1 : 0, face: undefined });
  P.x = S.start[0]; P.z = S.start[1]; const dx = S.look[0] - P.x, dz = S.look[2] - P.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = -.12; P.vx = P.vz = 0; P.eye = .72; P.tilt = .22; P.lock = 0; placedMeshes = [];
  // what you should be carrying, and what is already on the pillow
  G.held = [...(D.HELD[i] || [])]; G.up = {}; G.showT = {}; const done = i >= 1 && i <= 4 ? NEED.slice(0, Math.min(i - 1, 2)) : []; const place0 = S.place; S.place = k => { const m = place0(k); placedMeshes.push(m); return m; }; if (i !== 3) for (const k of done) S.place(k);
  G.again = !!again; G.torchOn = i === 3 || i === 4 || (i === 2 && !!again) || !!L.torch; if (i >= 10) D.scripts[i](X); else script[i](); showHeld(); D.haunt(X, !!again);
  if (S.roomDoor && i > 0 && i < 5) S.roomDoor.locked = true; else if (S.roomDoor && (i === 0 || i === 30 || i === 32)) S.roomDoor.locked = false;
  for (const d of S.doors) if (!d.slave) S.inter.push({ p: [d.cx, 1.0, d.cz], r: 1.7, door: d, label: () => (d === S.exitL || d === S.exitR) && n !== 30 && n !== 32 ? 'The way out' : d.open < .3 ? 'Open' : '', on: () => d.want < .3 && mode === 'play' && !d.room, fn: () => useDoor(d) });
  if (S.tv) A.staticAt(S.tv.x, .4, S.tv.z); if (again) after(2.5, () => say('Only a bad dream.', 3)); if (mode !== 'title') mode = 'play';
}
function useDoor(d) { if (d.fn) return d.fn();
  const at = [d.cx, 1, d.cz]; if (notYet(d)) return; if (d.onTry?.()) return; if (d === S.exitL || d === S.exitR) { if (!goal() && !S.freeExit) { A.play('locked', at); floatText({ glasses: 'Not without|Nana\'s glasses.', teeth: 'Not without|Nana\'s teeth.', hair: 'Not without|Nana\'s hair.' }[S.need], d.cx, 1.5, d.cz - .5); return; } mode = 'leave'; S.exitL.want = 1; S.exitR.want = 1; A.play('creak', at, .25); G.nurse = null; if (!S.through && (n === 1 || n === 2)) { after(.55, () => n === 1 ? Way.sink(21, { walk: 1 }) : Way.slide()); return; } G.walk = 1; after(.9, () => G.blackTo = 1); after(2.1, () => { G.walk = 0; A.play('slam'); }); after(2.9, () => { mode = 'play'; S.through ? S.through() : next(); }); return; }
  if (d.locked) { A.play('locked', at); if (d.room) return; say(d.msg || (n === 5 ? 'It doesn\'t open from the inside.' : 'Nana first.'), 2.5); return; } d.want = 1; A.clip('open', at, .9) || A.play('creak', at);
}

// ---------- input ----------
let locked = false, drag = null, stick = null, lookT = null;
const canLock = !touch && !!cv.requestPointerLock; let noLock = false, everLocked = false; const refuse = () => { if (!everLocked && !noLock) { noLock = true; say('Drag to look around.', 4); } };
async function grab() { if (!canLock || noLock) return; try { await cv.requestPointerLock(); } catch { refuse(); } }
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === cv; if (locked) everLocked = true; if (was && !locked && !paused && !['title', 'end', 'draw'].includes(mode)) pause(); });
document.addEventListener('pointerlockerror', refuse);
addEventListener('mousemove', e => { if (locked) turn(e.movementX, e.movementY, .0021); else if (drag && !touch) { turn(e.clientX - drag.x, e.clientY - drag.y, .0042); drag.m += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y); drag.x = e.clientX; drag.y = e.clientY; } });
function turn(dx, dy, k) { if (mode === 'title' || mode === 'draw' || mode === 'crash' || paused || P.lock || mode === 'caught') return; if (Z.ctl) [dx, dy] = Z.ctl.look(dx, dy); dx = clamp(dx, -220, 220); dy = clamp(dy, -220, 220); if (G.flip > .5) { dx = -dx; dy = -dy; } P.yaw -= dx * k * opt.sens; P.pitch = clamp(P.pitch - dy * k * opt.sens, -1.35, 1.35); }
cv.addEventListener('mousedown', e => { if (mode === 'title' || touch) return; if (S.leg && mode === 'play' && !paused) { e.preventDefault(); if (!locked) { drag = { x: e.clientX, y: e.clientY, m: 9 }; if (!noLock) grab(); } S.leg(e.button === 2 ? 1 : 0); return; } if (locked) use(); else { drag = { x: e.clientX, y: e.clientY, m: 0 }; if (!noLock) grab(); } });
addEventListener('mouseup', () => { if (drag && drag.m < 6 && !locked) use(); drag = null; });
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (S?.leg && mode === 'play' && !paused && !e.repeat) { if (e.code === 'KeyA' || e.code === 'ArrowLeft') S.leg(0); if (e.code === 'KeyD' || e.code === 'ArrowRight') S.leg(1); } key[e.code] = true; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && mode !== 'title') e.preventDefault(); if ((e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') && !e.repeat && mode === 'play' && !paused) use(); if (e.code === 'Escape' && !locked && !['title', 'end'].includes(mode) && !paused) pause(); });
addEventListener('keyup', e => key[e.code] = false); addEventListener('blur', () => { for (const k in key) key[k] = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) { if (S.leg && mode === 'play' && !paused) { S.leg(t.clientX < vw / 2 ? 0 : 1); if (!lookT) lookT = { id: t.identifier, x: t.clientX, y: t.clientY, m: 99 }; continue; } if (t.clientX < vw * .42 && !stick) { stick = { id: t.identifier, x: t.clientX, y: t.clientY, dx: 0, dy: 0 }; const s = $('stick'); s.style.cssText = `display:block;left:${t.clientX}px;top:${t.clientY}px`; } else if (!lookT) lookT = { id: t.identifier, x: t.clientX, y: t.clientY, m: 0 }; } }, { passive: false });
cv.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { if (stick?.id === t.identifier) { stick.dx = clamp((t.clientX - stick.x) / 48, -1, 1); stick.dy = clamp((t.clientY - stick.y) / 48, -1, 1); $('stick').firstChild.style.transform = `translate(${stick.dx * 36}px,${stick.dy * 36}px)`; } else if (lookT?.id === t.identifier) { turn(t.clientX - lookT.x, t.clientY - lookT.y, .006); lookT.m += Math.abs(t.clientX - lookT.x) + Math.abs(t.clientY - lookT.y); lookT.x = t.clientX; lookT.y = t.clientY; } } }, { passive: false });
const tend = e => { for (const t of e.changedTouches) { if (stick?.id === t.identifier) { if (Math.hypot(stick.dx, stick.dy) < .1) use(); stick = null; $('stick').style.display = 'none'; } if (lookT?.id === t.identifier) { if (lookT.m < 9) use(); lookT = null; } } }; cv.addEventListener('touchend', tend); cv.addEventListener('touchcancel', tend);
let aim = null;
function pick() {
  aim = null; if (mode !== 'play' || paused || G.hid) return; const f = new THREE.Vector3(); cam.getWorldDirection(f); let best = 0;
  for (const i of S.inter) { if (!i.on()) continue; const v = new THREE.Vector3(i.p[0] - cam.position.x, i.p[1] - cam.position.y, i.p[2] - cam.position.z); if (i.door) v.y = clamp(f.y * Math.hypot(v.x, v.z), -.8, 1); const d = v.length(); if (Math.hypot(i.p[0] - P.x, i.p[2] - P.z) > i.r) continue; const c = f.dot(v) / d - (i.door ? .1 : 0), need = i.door ? .7 : i.wide ? .62 : .8; if (c > need && c > best && (i.door || S.plan.vis(P.x, P.z, i.p[0], i.p[2]))) { best = c; aim = i; } }
}
const use = () => { if (S.leg && mode === 'play') return; if (mode === 'draw' && !paused) { D.finishDrawing(); return; } if (paused || mode !== 'play') return; if (G.hid) { comeOut(); return; } pick(); if (aim) aim.fn(); };

// ---------- each moment ----------
const v3 = new THREE.Vector3();
function tick(dt) {
  if (DV.torch) G.torchOn = true; if (DV.calm && S.hv) S.hv.t = 99; if (DV.bright) { const a = LOOK[n].amb; U.uAmb.value.setRGB(Math.max(a[0], .34), Math.max(a[1], .33), Math.max(a[2], .31)); }
  T += dt; st += dt; U.uT.value = T; const L = LOOK[n], calm = opt.calm ? .3 : 1;
  for (const q of timers.slice()) if (T >= q.t && timers.includes(q)) { timers.splice(timers.indexOf(q), 1); q.fn(); }
  if (sayT && T > sayT) { $('say').style.opacity = 0; sayT = 0; }
  // walking on short legs
  let mx = 0, mz = 0; const free = (mode === 'play' && !P.lock && !G.hid && st > 1.6); if (free) { mz = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0); mx = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0); if (stick) { mx = stick.dx; mz = -stick.dy; } if (Pad.now.mx || Pad.now.my) { mx = Pad.now.mx; mz = -Pad.now.my; } } if (G.walk) { mz = .6; const tx = 26.4, a = Math.atan2(-(tx - P.x), -(24 - P.z)); P.yaw += Math.atan2(Math.sin(a - P.yaw), Math.cos(a - P.yaw)) * dt * 4; }
  if (Z.ctl && free) { Z.ctl.tick(dt); [mx, mz] = Z.ctl.move(mx, mz); } if (S.leg) mx = mz = 0; if (G.flip > .5) mx = -mx; const l = Math.hypot(mx, mz), run = !S.stroll && (key.ShiftLeft || key.ShiftRight || (stick && l > .97) || (Pad.now.run && l > .3)); if (l > 1) { mx /= l; mz /= l; } const tk = S.tiny || 1, sp = (run ? 2.95 : 1.75) * (DV.fast ? 2.6 : S.slow || 1) * Z.slow, s = Math.sin(P.yaw), c = Math.cos(P.yaw), k = 1 - Math.exp(-dt * 9);
  P.vx = lerp(P.vx, (mx * c - mz * s) * sp, k); P.vz = lerp(P.vz, (-mx * s - mz * c) * sp, k); P.x += P.vx * dt; P.z += P.vz * dt; if (!G.walk && !G.hid && !DV.ghost) { const bx = S.plan.boxes; if (S.low) S.plan.boxes = S.low; S.plan.collide(P, .24 * tk); S.plan.boxes = bx; } if (G.hid) { P.x = G.hid.x; P.z = G.hid.z; const a = Math.atan2(Math.sin(P.yaw - G.hid.yaw), Math.cos(P.yaw - G.hid.yaw)); P.yaw = G.hid.yaw + clamp(a, -.55, .55); P.pitch = clamp(P.pitch, -.3, .35); } mask.visible = !!G.hid && mode === 'play'; S.move?.(dt);
  const v = Math.hypot(P.vx, P.vz); P.bob += v * dt * 4.4 / Math.sqrt(tk); P.step += v * dt; if (P.step > (run ? .82 : .6) * Math.sqrt(tk) * (S.tiny ? .7 : 1)) { P.step = 0; A.play('step', n === 3 || !!L.soft || (P.x < 6 && (n < 10 || n === 30 || n === 32 || n === 23 || n === 33)), run, n === 13 || n === 14); }
  P.eye = lerp(P.eye, G.hid ? G.hid.y : S.eye || 1.03, 1 - Math.exp(-dt * (st < 4 ? 1.1 : 6))); P.tilt = lerp(P.tilt, 0, 1 - Math.exp(-dt * 1.3));
  if (G.turnTo) { const a = Math.atan2(-(G.turnTo[0] - P.x), -(G.turnTo[2] - P.z)); P.yaw += Math.atan2(Math.sin(a - P.yaw), Math.cos(a - P.yaw)) * dt * 5; P.pitch = lerp(P.pitch, Math.atan2(G.turnTo[1] - cam.position.y, Math.hypot(G.turnTo[0] - P.x, G.turnTo[2] - P.z)), dt * 5); }
  if (mode === 'caught') { const a = G.face; P.yaw += Math.atan2(Math.sin(a - P.yaw), Math.cos(a - P.yaw)) * Math.min(1, dt * 16); P.pitch = lerp(P.pitch, .2, Math.min(1, dt * 14)); }
  G.shake *= Math.exp(-dt * 1.6); const sh = G.shake * .035 * tk; cam.position.set(P.x + R(-sh, sh), P.eye + Math.sin(P.bob * 2) * .017 * tk * Math.min(1, v / Math.sqrt(tk)) * calm + R(-sh, sh), P.z + R(-sh, sh)); cam.rotation.set(P.pitch + Math.sin(T * .7) * .003, P.yaw, P.tilt + Math.sin(P.bob) * .006 * v * calm + (n > 1 ? Math.sin(T * .37) * .02 * L.warp * calm : 0) + R(-sh, sh));
  if (G.flip) { const f = G.flip * G.flip * (3 - 2 * G.flip); cam.position.y = lerp(cam.position.y, H - cam.position.y, f); cam.rotation.z += Math.PI * f; }
  if (mode === 'title') { cam.position.set(4.5 + Math.sin(T * .1) * .12, 1.25, 1.75); cam.rotation.set(-.13 + Math.sin(T * .13) * .015, .72 + Math.sin(T * .09) * .06, 0); }
  Way.step(dt);
  // the lens
  const near = G.nurse || (S.nurse?.visible) ? clamp(1 - Math.hypot(P.x - S.nurse.position.x, P.z - S.nurse.position.z) / 9, 0, 1) : 0;
  G.eye = lerp(G.eye, G.eyeTo, 1 - Math.exp(-dt * (G.eyeTo ? 1.0 : 1.8))); if (G.eyeTo && G.eye > .97) G.eye = 1; G.black = Math.abs(G.black - G.blackTo) < .01 ? G.blackTo : lerp(G.black, G.blackTo, 1 - Math.exp(-dt * 4)); G.wob = lerp(G.wob, G.wobTo + near * .8, 1 - Math.exp(-dt * 1.5));
  const blink = st < 5 && !S.came && G.eyeTo && n !== 32 && n !== 33 && n !== 24 && n !== 25 ? 1 - .75 * Math.exp(-(((st - 2.0) / .22) ** 2)) - .5 * Math.exp(-(((st - 3.3) / .16) ** 2)) : 1;
  const u = post.uniforms; lens.uT.value = T % 200; { const c = opt.calm ? .28 : 1, nb = near * near; for (const k in FX) FX[k] += (fxTo[k] - FX[k]) * (1 - Math.exp(-dt * (fxK[k] || 2))); const e = Math.max(FX.echo, nb * .55); lens.E.echo = Math.min(.95, e) * c; lens.E.spin = FX.spin * c; lens.E.dir = fxDir; u.haze.value = FX.haze; u.melt.value = FX.melt * c; u.swirl.value = FX.swirl * c; u.oil.value = Math.max(FX.oil, nb * .18) * c; u.mirror.value = opt.calm ? 0 : FX.mirror; u.beat.value = Math.max(FX.beat, nb * .7) * c; u.red.value = FX.red; U.uEyes.value = Math.max(FX.eyes, G.nurse ? near : 0); U.uVeinA.value = FX.vein; U.uTrip.value = L.trip + FX.trip * c; } u.eye.value = G.eye * blink; u.black.value = G.black; u.wob.value = G.wob * calm; u.ghost.value = clamp((L.warp * .55 + near * .3) * calm, 0, .72) * (dt > 0 ? 1 : 0); u.flash.value = Math.max((G.flash || 0) * (opt.calm ? .4 : 1), G.white || 0); u.ca.value = L.ca + near * 5; u.vig.value = L.vig + near * .25; U.uWarp.value = (L.warp + near * .6) * calm;
  // mains electricity
  const F = G.flick || 0, dark = T < G.dark, nz = (a, b) => .5 + .5 * Math.sin(T * a + Math.sin(T * b) * 4), o = U.uLampOn.value; let g2 = 1, g3 = 1; if (F && !opt.calm) { g2 = nz(2.1, 1.3) < .22 * F + .1 ? (Math.sin(T * 47) > 0 ? .2 : .9) : 1; g3 = nz(1.1, .7) < .55 ? .06 : (Math.sin(T * 31) > -.3 ? .8 : .15); } else if (F) { g2 = .85; g3 = .5; } G.lamp = lerp(G.lamp, dark ? 0 : 1, dark ? (opt.calm ? dt * 5 : 1) : Math.min(1, dt * (opt.calm ? 3 : 14))); const pre = G.nurse && !G.nurse.dark && G.nurse.t < .9 && !opt.calm ? (Math.sin(T * 38) > 0 ? 1 : .35) : 1; const m = G.lampForce ? 1 : G.lamp * pre; o.set(m, m * (n === 3 ? .92 + .08 * Math.sin(T * 9) : 1), m * g2, m * g3); if (S.lampK) { o.x *= S.lampK[0]; o.y *= S.lampK[1]; o.z *= S.lampK[2]; o.w *= S.lampK[3]; } if (dark && !G.wasDark) G.wasDark = 1; if (!dark && G.wasDark) { G.wasDark = 0; A.play('on'); }
  torch.visible = G.torchOn && n >= 2 && n !== 5; torch.intensity = torch.visible ? (dark ? (n === 4 ? .5 : 2.2 + R(-.8, .8) * calm) : 9) * (S.torchK ?? 1) : 0; torch.target.position.set(Math.sin(P.bob) * .06, -.12 + Math.sin(P.bob * 2) * .03, -3);
  // doors
  for (const d of S.doors) { if (d.twin) Object.assign(d.twin, { want: d.want, speed: d.speed, shake: d.shake }); const p = d.open; d.open += clamp(d.want - d.open, -dt * (d.speed || 1.1), dt * (d.speed || 1.1)); if (p !== d.open) { const e = d.open * d.open * (3 - 2 * d.open); d.g.rotation.y = d.ry + (d === S.hairDoor || d.o === 'v' ? 1 : -1) * d.s * e * 1.75 * (d === S.roomDoor ? -1 : d === S.bathDoor ? 1 : 1) * (d.turn || 1); } if (d.shake > 0) { d.shake -= dt; d.g.rotation.y = d.ry + (d.shake > 0 ? R(-.022, .022) : 0); } }
  if (S.nurse?.visible && mode !== 'caught') S.nurse.walk?.(dt);
  // residents
  for (const r of S.residents) { const dx = P.x - r.x, dz = P.z - r.z, d = Math.hypot(dx, dz), seen = d < 14 && looking(r.x, 1.2, r.z, 1.4); let w = r.yaw; const rel = Math.atan2(Math.sin(Math.atan2(dx, dz) - r.base), Math.cos(Math.atan2(dx, dz) - r.base)); if (r.stare) w = clamp(rel, -2.3, 2.3); else if (r.sneak && !seen && d < 7) w = clamp(rel, -1.7, 1.7); const sp = r.stare ? (seen ? .5 : 4) : seen ? 0 : 2; r.yaw += clamp(w - r.yaw, -dt * sp, dt * sp); r.g.rotation.set(n && n !== 30 && n !== 32 ? .04 * Math.sin(T * .8 + r.x) : .16 + .03 * Math.sin(T * .6 + r.x) + (S.sync ? .10 * Math.sin(T * 1.55) ** 3 : 0), r.base + r.yaw, n > 1 && n !== 30 && n !== 32 ? .12 * Math.sin(r.x * 9) : .05 * Math.sin(r.x * 5), 'YXZ'); }
  if (S.nana?.visible) { const h = S.nana.userData.head; if (n === 5) { h.rotation.y = lerp(h.rotation.y, S.turned === 2 ? Math.atan2(Math.sin(Math.atan2(P.x - S.nana.position.x, P.z - S.nana.position.z) - Math.PI), Math.cos(Math.atan2(P.x - S.nana.position.x, P.z - S.nana.position.z) - Math.PI)) : 0, dt * 1.1); h.rotation.x = S.turned ? 0 : .12 + .02 * Math.sin(T * 2); } else h.rotation.z = .16 * Math.sin(T * .7); }
  // the night nurse: still in the light, quick in the dark
  if (G.nurse && mode === 'play') { const N = S.nurse, q = G.nurse, dx = P.x - N.position.x, dz = P.z - N.position.z, d = Math.hypot(dx, dz); q.t -= dt;
    if (!q.dark && q.t <= 0) { q.dark = true; q.t = q.darkFor; G.dark = T + q.t; A.play('off'); } else if (q.dark && q.t <= 0) { q.dark = false; q.t = q.lit * R(.85, 1.15); lightNurse(); N.rotation.y = Math.atan2(dx, dz); N.pose(clamp(1.35 - d / 5, 0, 1), T); if (d < 4 && looking(N.position.x, 1.6, N.position.z, 1)) A.play('sting', .35); }
    if (q.dark) { const lost = G.hid && !q.knows; if (lost) { q.lost = (q.lost || 0) + dt; q.at ||= [G.hid.back, farFrom(7)]; } else q.lost = 0, q.at = null; let tx = P.x, tz = P.z; if (lost) [tx, tz] = q.lost < 2.6 ? q.at[0] : q.at[1]; const path = S.plan.path(N.position.x, N.position.z, tx, tz); if (path && path.length > 1) [tx, tz] = path[0]; const ax = tx - N.position.x, az = tz - N.position.z, a = Math.hypot(ax, az) || 1, mv = Math.min(q.speed * dt, a); N.position.x += ax / a * mv; N.position.z += az / a * mv; N.rotation.y = Math.atan2(ax, az); N.pose(.35 + .2 * Math.sin(T * 9), T); q.step += mv; if (q.step > .75) { q.step = 0; A.play('squeak', [N.position.x, .1, N.position.z]); A.play('walk', [N.position.x, .1, N.position.z], .5); } }
    else N.userData.head.rotation.z = .22 * Math.sin(T * .4 + 2);
    if (q.lost > 7 && d > 4) { G.nurse = null; N.visible = false; G.dark = 0; q.onLost?.(); } else if (d < .95 && !(G.hid && !q.knows)) caught(); if (d < 7 && (q.beat = (q.beat || 0) + dt) > clamp(d / 7, .42, 1)) { q.beat = 0; A.play('heart'); Pad.rumble(.5 * (1 - d / 9), .1, 110); } }
  S.watch?.(dt); S.tick?.(dt); S.slip?.(dt);
  // out of breath: when something is close, when you are running from it, and for a while after a fright
  G.fear = Math.max(0, (G.fear || 0) - dt * .16); if ((G.pantT = (G.pantT || 0) - dt) < 0) { G.pantT = .25; let q = 0; if (mode === 'play') { q = Math.max(G.fear, S.puff || 0); if (G.nurse && !G.hid) { const N = S.nurse.position, d = Math.hypot(P.x - N.x, P.z - N.z); q = Math.max(q, 1.1 - d / 9); if (d < 5 && (G.nurse.puff = (G.nurse.puff || 0) - .25) < 0) { G.nurse.puff = 3; A.play('heavy', [N.x, 1.8, N.z], .9); } } } A.mix({ pant: Math.min(1, Math.max(0, q)) * .55 }, .7); } if (mode === 'play') D.hauntTick(X, dt);
  if (S.tv && !S.tv.off) { const { t, dt: b, w, h } = S.tv, n = S.n; if ((S.tv.k = (S.tv.k || 0) + dt) > .06) { S.tv.k = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, r = Math.random(), cx = (x - w / 2) / 11, cy = (y - h / 2) / 13, f = n && ((Math.hypot(cx, cy) < 1 && !(Math.hypot(Math.abs(cx) - .36, cy - .22) < .16) && !(Math.abs(Math.hypot(cx, cy) - .62) < .09 && cy < -.2))) ? 1 : 0, q = n ? r * 120 + f * (60 + 70 * n / 2) : 90 + r * 60 + 60 * Math.sin(y * .3 + T); b[i] = q * (n ? .85 : 1); b[i + 1] = q * (n ? 1 : .92); b[i + 2] = q * (n ? 1.1 : .78); b[i + 3] = 255; } t.needsUpdate = true; } }
  if (S.dust) S.dust.material.uniforms.o.value.copy(cam.position);
  // words
  for (const q of live) if (q.top) q.m.visible = Math.hypot(P.x - q.m.position.x, P.z - q.m.position.z) < 5 && S.plan.vis(P.x, P.z, q.m.position.x, q.m.position.z); // never through a wall
  if (mode === 'play' && house()) { // walked out past something without reading it? It comes with you
    const id = regionOf(P.x, P.z); if (id && id !== S.region) { const was = S.region; S.region = id; if (was && was !== 'C' && was !== 'N' && T - (S.regionT || 0) > 1.5 && !G.nurse) { const w = S.words.find(v => !v.used && regionOf(...v.at) === was && Math.hypot(P.x - v.at[0], P.z - v.at[1]) < 7); if (w) { w.used = true; inFront(w.text, { col: w.col }); w.fn?.(); } } S.regionT = T; }
    if (S.wait && Math.hypot(P.x - S.wait.cx, P.z - S.wait.cz) > 2.2) S.wait = null; if (S.wait && (S.waitT = (S.waitT || 0) - dt) < 0) { S.waitT = .25; const d = S.wait; if (!notYet(d)) { S.wait = null; useDoor(d); } } }
  if (mode === 'play') for (const w of S.words) if (!w.used && Math.hypot(P.x - w.at[0], P.z - w.at[1]) < w.r && st > 3) sayWords(w);
  for (let i = 1; i < live.length; i++) for (let j = 0; j < i; j++) { const q = live[j], w = live[i]; if (q.t < q.d && w.t < w.d && apart(q, w.m.position.x, w.m.position.z) < .5) { q.d = q.t; q.f = .3; } } // walking can bring two of them into line: the older one goes
  for (const w of live.slice()) { w.t += dt; w.m.material.uniforms.a.value = clamp(w.t / w.s, 0, 1); w.m.material.uniforms.f.value = clamp((w.t - w.d) / (w.f || 1.8), 0, 1); w.m.position.y += dt * .006; if (w.t > w.d + (w.f || 1.8)) { w.m.removeFromParent(); w.m.material.uniforms.t.value.dispose(); live.splice(live.indexOf(w), 1); } }
  // what you carry
  for (const m of G.heldMesh) { S.plan.sample(P.x, 1, P.z, m.userData.u); m.userData.u.uDD.value.y = n < 2 ? 1.2 : 3; const k = m.userData.k, up = (G.up ||= {})[k] = clamp((G.up[k] || 0) + (inHand(k) ? dt * 3 : -dt * 1.6), 0, 1), e = up * up * (3 - 2 * up); m.position.y = (-.255 - .30 * (1 - e) + Math.sin(P.bob * 2 + 1) * .008) * .36; m.visible = mode === 'play' && up > .01; m.userData.u.uTint.value.setScalar(n < 2 ? 1.15 : 1.1); }
  pick(); const lb = G.hid && mode === 'play' ? 'Come out' : aim ? (typeof aim.label === 'function' ? aim.label() : aim.label) : ''; $('dot').classList.toggle('on', !!aim || !!G.hid); $('hint').textContent = (lb && Pad.now.used ? '(A) ' : '') + lb || $('hint').textContent; $('hint').style.opacity = lb ? 1 : 0; { const w = Z.ctl?.hint(); if (w) { $('hint').textContent = w; $('hint').style.opacity = .9; } }
  cam.updateMatrixWorld(); cam.getWorldDirection(v3); A.ear(cam.position, v3); A.update(); S.zoom = (S.zoom || 0) + ((S.zoomTo || 0) - (S.zoom || 0)) * Math.min(1, dt * 1.5); const fv = 72 - S.zoom + (n > 1 ? 4 * Math.sin(T * .19) * L.warp * calm : 0) + near * 14 * calm; if (Math.abs(fv - cam.fov) > .05) { cam.fov = fv; cam.updateProjectionMatrix(); }
  Z.tick(dt); if (mode === 'title' && (titleT -= dt) < 0) { titleT = R(9, 17); Z.tear(R(.15, .3), .5, 0); }
}
let titleT = 7;

// ---------- menus ----------
// can a sound get here from there? Walls and shut doors stop it; round a corner it loses its edge
A.setWalls((x, z) => { const L = S?.plan; if (!L || mode === 'title') return 0; const d = Math.hypot(x - P.x, z - P.z), k = Math.max(1, Math.ceil(d / .12)); let cx = Math.floor(P.x / CS), cz = Math.floor(P.z / CS), shut = false; for (let i = 1; i <= k && !shut; i++) { const a = Math.floor((P.x + (x - P.x) * i / k) / CS), b = Math.floor((P.z + (z - P.z) * i / k) / CS); if (a !== cx && L.solid('v', Math.max(a, cx), cz)) shut = true; cx = a; if (!shut && b !== cz && L.solid('h', cx, Math.max(b, cz))) shut = true; cz = b; }
  if (!shut) return 0; const w = L.path(P.x, P.z, x, z); return w && w.length * CS < d * 1.5 + 2.6 ? 1 : 2; });
let paused = false; const DV = {}; // switches for the developer tools: js/dev.js
const scare = (v = 1) => { G.fear = Math.max(G.fear || 0, v); };
const X = { fxOff, get LOOK() { return LOOK[n]; }, get paused() { return paused; }, way: Way, lens, scene, again: () => load(n, true), prepare, fx, FX, Z, scare, P, G, A, U, Pad, opt, key, R, THREE, CS, H, after, say, floatText, inFront, due, W, lampsOut, wakeNurse, farFrom, looking, lightNurse, hold, put, showHeld, next, drift, grabbed, stared, touched, redo, safe: () => !!DV.safe, hideAt, comeOut, sighting, stickY: () => stick ? stick.dy : 0, store, setDrawn, cam, torch, timers: () => timers, grab: () => grab(), setMode: m => { mode = m; }, setFinish: f => D.setFinish(f), get S() { return S; }, get n() { return n; }, get T() { return T; }, get st() { return st; }, get mode() { return mode; }, get live() { return live; }, get dark() { return T < G.dark; } };
function pause() { paused = true; for (const k in key) key[k] = false; $('title').hidden = false; $('lead').textContent = S?.todo && mode !== 'title' ? 'Paused. ' + S.todo : 'Paused. The lights stay on while you wait.'; $('go').textContent = 'Keep going'; $('cont').hidden = false; $('cont').textContent = 'Start from the beginning'; $('dot').hidden = true; A.suspend(true); }
function resume(pad) { paused = false; $('title').hidden = true; $('dot').hidden = false; A.suspend(false); if (!pad) grab(); }
const resumeAt = () => { const a = store.get('at', null); return Array.isArray(a) && D.ORDER.includes(a[0]) ? a : [store.get('stage', 0), 0]; };
function start(i, pad, cp = 0) { A.init(opt.vol); A.loadSounds(); M.load(i === 30 || !i ? 'tubnice' : 'tubold').then(() => M.loadAll()); $('title').hidden = true; $('end').hidden = true; $('dot').hidden = false; mode = 'play'; paused = false; Way.stop(); if (!pad) grab(); G.cp = cp; load(i); }
let byPad = false; // a button press on the controller can't lock the mouse, so those paths skip it
$('go').onclick = () => paused ? resume(byPad) : start(D.ORDER[0], byPad); $('cont').onclick = () => { if (paused) { A.suspend(false); store.set('stage', 0); store.set('at', null); start(D.ORDER[0], byPad); } else { const [i, c] = resumeAt(); start(i, byPad, c); } }; $('again').onclick = () => start(D.ORDER[0], byPad);
for (const k of ['sens', 'vol']) { $(k).value = opt[k]; $(k).oninput = e => { opt[k] = +e.target.value; store.set(k, opt[k]); if (k === 'vol') A.volume(opt.vol); }; } $('calm').checked = opt.calm; $('calm').onchange = e => { opt.calm = e.target.checked; store.set('calm', opt.calm); };
// pause, then type: developer
{ let typed = ''; addEventListener('keydown', e => { if (!paused || mode === 'title' || e.key.length !== 1 || (e.target.tagName === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox')) return; typed = (typed + e.key.toLowerCase()).slice(-9); if (typed === 'developer') { typed = ''; import('./dev.js').then(q => q.open({ X, P, G, A, opt, dv: DV, start, resume, pause: () => { document.exitPointerLock?.(); pause(); }, can: () => !paused && !['title', 'end', 'draw'].includes(mode), pad: () => byPad, light: () => U.uAmb.value.setRGB(...LOOK[n].amb) })); } }); }
document.addEventListener('visibilitychange', () => { if (document.hidden && !['title', 'end'].includes(mode) && !paused) { document.exitPointerLock?.(); pause(); } });
$('rumble').checked = opt.rumble; $('rumble').onchange = e => { opt.rumble = Pad.now.rumbleOn = e.target.checked; store.set('rumble', opt.rumble); Pad.rumble(.6, .6, 200); }; Pad.now.rumbleOn = opt.rumble;
const mouseKeys = $('keys').textContent, padKeys = 'Left stick to walk, right stick to look, A to use things, hold LT or click the left stick to run, Menu to pause. Headphones help. Contains quick flashing images, flickering lights, a chase and sudden scares. "Softer flashing" tones them down.';
Pad.onChange((on, blocked) => { $('keys').textContent = blocked ? mouseKeys + ' This browser is not letting the game read a controller.' : on ? padKeys : mouseKeys; $('rumbleL').hidden = !on; if (!on) { document.querySelectorAll('.sel').forEach(e => e.classList.remove('sel')); if (!paused && !['title', 'end'].includes(mode)) pause(); } });
// some browsers only let sound start from a click or key, not from a controller
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { if (!paused && mode !== 'title') A.suspend(false); });
let sel = null;
function menuPad(p) {
  const items = [...document.querySelectorAll('.panel:not([hidden]) button:not([hidden]):not(:disabled), .panel:not([hidden]) input')].filter(e => e.offsetParent !== null || e.getClientRects().length); if (!items.length) return;
  if (!items.includes(sel)) sel = items[0]; let i = items.indexOf(sel); if (p.down) i = Math.min(items.length - 1, i + 1); if (p.up) i = Math.max(0, i - 1); sel = items[i]; const range = sel.type === 'range';
  if ((p.left || p.right) && range) { p.right ? sel.stepUp() : sel.stepDown(); sel.dispatchEvent(new Event('input')); } else if (p.right) sel = items[Math.min(items.length - 1, i + 1)]; else if (p.left) sel = items[Math.max(0, i - 1)];
  for (const e of document.querySelectorAll('.sel')) if (e !== sel) e.classList.remove('sel'); if (!sel.classList.contains('sel')) { sel.classList.add('sel'); sel.scrollIntoView({ block: 'nearest' }); }
  byPad = true; if (p.menu && paused) resume(true); else if (p.back && paused) resume(true); else if (p.use && !range) sel.click(); byPad = false;
}
function padFrame(dt) {
  const p = Pad.poll(dt); if (!p.on) return; const menu = paused || mode === 'title' || mode === 'end';
  if (menu) { if (p.used) { const was = mode; menuPad(p); if (was !== mode && A.S.ctx) setTimeout(() => { if (A.S.ctx.state !== 'running' && !paused) say('Click the game once to turn the sound on.', 6); }, 700); } return; }
  if (p.menu) { document.exitPointerLock?.(); pause(); return; } if (S.leg) { if (p.lt) S.leg(0); if (p.rt) S.leg(1); }
  if (p.lx || p.ly) { const slow = aim ? .6 : 1; turnPad(p.lx * 2.9 * slow * dt, p.ly * 1.9 * slow * dt); } if (S.at?.()[0] === 'ask') { if (p.use) S.choose(1); else if (p.back) S.choose(0); return; } if (p.use) use();
}
function turnPad(a, b) { if (P.lock || mode === 'caught' || mode === 'draw' || mode === 'crash') return; if (Z.ctl) [a, b] = Z.ctl.look(a, b); if (G.flip > .5) { a = -a; b = -b; } P.yaw -= a * opt.sens; P.pitch = clamp(P.pitch - b * opt.sens, -1.35, 1.35); }
let last = 0, slow = 0, fast = 0; const dev = { hold: false }; window.marigold = { P, G, X, D, M, next, tick, render, load, start, dev, padFrame, Pad, use, key, get S() { return S; }, get mode() { return mode; }, get n() { return n; } };
function frame(t) { requestAnimationFrame(frame); if (dev.hold) return; const raw = (t - last) / 1000, dt = Math.min(.05, raw); last = t; padFrame(dt); if (paused || mode === 'end') return; tick(dt); render();
  if (raw < .3 && st > 3) { if (raw > .042) { if (++slow > 90 && auto > .7) { auto = Math.max(.7, auto - .15); slow = 0; resize(); } } else slow = Math.max(0, slow - .5); } }
document.fonts.load('40px Reenie').catch(() => {}).then(() => photosReady).then(() => Pc.ready).then(() => { resize(); setDrawn(store.get('smile', null)); load(D.ORDER[0]); timers = []; G.eye = 1; G.black = 1; st = 9; if (resumeAt()[0] > 0 || Array.isArray(store.get('at', null))) $('cont').hidden = false; $('go').disabled = false; $('go').textContent = 'Wake up'; if (location.hash === '#hold') dev.hold = true; else requestAnimationFrame(frame); window.ready = true; });
