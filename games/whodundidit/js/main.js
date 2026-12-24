// Boot, game loop, and the glue between the session (rules), the world (pictures) and the UI.
import * as THREE from '../three.module.js';
import { BOUNDS, findPath, moveCircle, PASSAGES, ROOMS, roomOf } from './layout.js';
import { buildWorld, makeProp } from './world.js';
import { DETECTIVES, makeCharacter } from './characters.js';
import { Input } from './input.js';
import { lighten, Notebook } from './notebook.js';
import { LocalSession, OnlineSession } from './net/session.js';
import { cleanCode, HostSession, JoinSession } from './net/friends.js';
import { WebSpace } from './net/lines.js';
import { generateCase } from './case/generator.js';
import { midnightCase } from './case/handcrafted.js';
import { $, applyText, createUI, store } from './ui.js';
import { createTutorial } from './tutorial.js';
import { setSound, sfx, wake } from './audio.js';

const canvas = $('#scene'), scene = new THREE.Scene();
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('#loading').textContent = 'This browser cannot show 3D graphics. Try another browser, or turn on hardware acceleration.'; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
const coarse = matchMedia('(pointer:coarse)').matches; let quality = Math.min(devicePixelRatio, coarse ? 1.5 : 1.75);
const FOV = 32, camera = new THREE.PerspectiveCamera(FOV, 1, 1, 220), lens = new THREE.PerspectiveCamera(34, 4 / 3, 0.1, 80);
const world = buildWorld(scene);
document.body.classList.toggle('touch', coarse);

const G = { session: null, case: null, you: null, time: 0, clues: new Map(), photos: new Map(), hand: [], cardReady: 0, effects: [], locks: new Map(), roster: [], marks: {}, theory: {}, found: 0, solved: null, talkUntil: new Map(), nb: null, code: null, ready: {}, refused: new Map(), net: 'ok', reshoot: [] };
const cam = { yaw: 0, pitch: 0.86, dist: 15.5, over: false, at: new THREE.Vector3(0, 0, 4), d: 60, p: 1 };
const me = { x: 0, z: 10.7, vx: 0, vz: 0, r: Math.PI, sent: 0, stepT: 0 };
let mine = null, nearby = null, actors = new Map(), npcs = [], markers = new Map(), plants = new Map(), lockTape = new Map(), stage = new THREE.Group(), visited = new Set(); scene.add(stage);

const input = G.input = new Input(canvas, {
  action: onAction, menuOpen: () => !!(ui.open || ui.titleOpen),
  look: (a, b) => { G.tutorial.turned += Math.abs(a); cam.yaw = THREE.MathUtils.clamp(cam.yaw + a, -1, 1); cam.pitch = THREE.MathUtils.clamp(cam.pitch + b, 0.62, 1.3); },
  zoom: k => { if (cam.over) { if (k < 0) cam.over = false; return; } cam.dist = THREE.MathUtils.clamp(cam.dist * (1 + k), 9, 32); },
});
const ui = createUI(G); applyText();
G.tutorial = createTutorial(G, ui, { me, markers: () => [...markers.values()], npcs: () => [...npcs], plants: () => [...plants.values()].filter(p => !p.mine), unseen: () => G.case.seed ? places.filter(p => !visited.has(p.name)) : [], known: r => known(r), nearby: () => nearby, distance: o => findPath(me, o, reach(o), npcs)?.length ?? 1e4 + Math.hypot(o.x - me.x, o.z - me.z) });
setSound(store.get('sound', true)); for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, true);

const places = ROOMS.map(r => ({ id: 'room:' + r.name, name: r.name, kind: 'room', x: (r.x1 + r.x2) / 2, z: (r.z1 + r.z2) / 2, range: 3.5 }));
// How close a detective must stand to use something, with a little to spare.
function reach(o) { return (o.range || 1.7) - 0.15; }
function onAction(a, v) {
  if (a === 'back') { if (ui.titleOpen) return; if (ui.open) ui.close(); else ui.menu(); return; }
  if (['up', 'down', 'left', 'right', 'press', 'scroll', 'prevTab', 'nextTab'].includes(a)) { ui.nav(a, v); return; }
  if (!G.case || ui.open || ui.titleOpen || G.net !== 'ok') return;
  ({ interact, notebook: ui.notebook, evidence: () => ui.log(ui.tab), tricks: ui.tricks, accuse: ui.accuse, menu: ui.menu, map: ui.map, photo: souvenir, camera: toggleCam })[a]?.();
}
function toggleCam() { cam.over = !cam.over; if (cam.over) { cam.yaw = 0; } else { cam.pitch = 0.86; } ui.toast(cam.over ? 'Whole manor' : 'Following your detective'); }
for (const [id, a] of [['notebook', 'notebook'], ['evidence', 'evidence'], ['tricks', 'tricks'], ['accuse', 'accuse'], ['menu', 'menu'], ['interact', 'interact'], ['camera', 'camera'], ['snap', 'photo'], ['map-panel', 'map'], ['asks4', 'accuse']]) $('#' + id).onclick = e => { e.currentTarget.blur(); onAction(a); };
$('#zoomIn').onclick = () => input.zoom(-0.18); $('#zoomOut').onclick = () => input.zoom(0.18);

// ---- sessions
G.send = m => G.session?.send(m);
// Two ways to play with friends: the Node server from the download, or one player's browser as the host.
// Hosting from a browser uses the Claude page's room there, and PeerJS on any other website.
const space = Promise.race([Promise.resolve().then(() => globalThis.claude?.use('room')).catch(() => null), new Promise(r => setTimeout(r, 15000, null))]);
const web = () => !globalThis.claude && /^https?:$/.test(location.protocol) ? new WebSpace(globalThis.__wddiPeer) : null;
G.friendsVia = async () => await G.hasServer() ? 'server' : await space || web() ? 'page' : null;
const keep = kind => d => store.set('seat', { kind, at: Date.now(), ...d }), DAY = 864e5;
G.savedSeat = () => { const s = store.get('seat', null); return s?.code && Date.now() - s.at < DAY ? s : null; };
G.playOnline = async ({ name, code, caseSpec, saved }) => {
  const via = saved ? (saved.kind === 'server' ? 'server' : 'page') : await G.friendsVia(), sp = via === 'page' && (await space || web()); if (via !== 'server' && !sp) return G.toTitle('Private rooms are not available here right now. Reload the page and try again.');
  const o = { name: saved?.name ?? name, saved, caseSpec }, s = via === 'server' ? new OnlineSession({ ...o, url: `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`, code: saved?.code || (code && cleanCode(code)), keep: keep('server') }) : saved?.kind === 'host' || (!saved && !code) ? new HostSession({ ...o, space: sp, keep: keep('host') }) : new JoinSession({ ...o, space: sp, code: saved?.code || code, keep: keep('join') });
  attach(s); s.onstatus = k => { G.net = k; ui.net(k); input.reset(); }; ui.joining(saved?.code || (code && cleanCode(code)));
};
// What only this player's page knows. Kept on the device so that a rejoin brings it back.
G.remember = () => { if (G.session?.online && G.case && G.code) store.set('mine', { code: G.code, marks: G.marks, theory: G.theory, visited: [...visited] }); };
G.hasServer = async () => { if (!/^https?:$/.test(location.protocol)) return false; try { const r = await fetch('api/info', { cache: 'no-store' }); return r.ok && (await r.json()).game === 'whodundidit'; } catch { return false; } };
G.startLocal = ({ name, rivals, pace, seed, midnight }) => { attach(new LocalSession({ caseData: midnight ? midnightCase() : generateCase(seed), name, rivals, pace })); };
function attach(s) { G.session?.close(); reset(); G.session = s; s.onmessage = m => { try { on[m.t]?.(m); } catch (e) { console.error(e); } }; }
G.toTitle = msg => { if (G.solved && G.session?.online && !G.session.host) store.set('seat', null); G.remember(); G.net = 'ok'; ui.net('ok'); if (G.solved?.ok && G.tutorial.on) G.tutorial.set(false, true); G.session?.close(); G.nb?.flush(); G.session = null; ui.peeking = false; ui.close(); reset(); ui.title(typeof msg === 'string' ? msg : ''); };
function reset() {
  Object.assign(G, { case: null, clues: new Map(), photos: new Map(), hand: [], effects: [], locks: new Map(), roster: [], marks: {}, theory: {}, found: 0, solved: null, talkUntil: new Map(), nb: null, code: null, pendingBeaten: null, shown: 0, guide: null, ready: {}, refused: new Map(), reshoot: [] }); G.tutorial?.restart(); ui.said = null; ui.tab = undefined; cam.over = false; cam.yaw = 0;
  stage.traverse(o => { if (o.isSprite) { o.material.map.dispose(); o.material.dispose(); } else if (o.isMesh && o.userData.own) o.geometry.dispose(); }); stage.clear(); mine = null; nearby = null; npcs = []; for (const m of [actors, markers, plants, lockTape]) m.clear(); visited.clear();
}
function nameTag(text, colour = '#fbe9c3') { const c = document.createElement('canvas'); c.width = 320; c.height = 64; const x = c.getContext('2d'); x.font = '600 34px system-ui,sans-serif'; const w = Math.min(312, x.measureText(text).width + 28); x.fillStyle = '#0c1413b8'; x.beginPath(); x.roundRect(160 - w / 2, 8, w, 48, 14); x.fill(); x.fillStyle = colour; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 160, 33, 296); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(1.9, 0.38, 1); s.position.y = 1.95; s.renderOrder = 5; return s; }
const gemGeo = new THREE.OctahedronGeometry(0.13), ringGeo = new THREE.RingGeometry(0.3, 0.35, 32).rotateX(-Math.PI / 2), beamGeo = new THREE.CylinderGeometry(0.3, 0.3, 7, 16, 1, true);
const gold = new THREE.MeshBasicMaterial({ color: 0xffd98a }), goldRing = new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.6, depthWrite: false }), violet = new THREE.MeshBasicMaterial({ color: 0xb79bff, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }), tape = new THREE.MeshBasicMaterial({ color: 0x5b8cff, transparent: true, opacity: 0.22, depthWrite: false });
function marker(o, prop) { const g = new THREE.Group(); g.position.set(o.x, o.y, o.z); if (prop) g.add(makeProp(prop)); const gem = new THREE.Mesh(gemGeo, gold); gem.position.y = 0.75; const ring = new THREE.Mesh(ringGeo, goldRing); ring.position.y = 0.05; g.add(gem, ring); stage.add(g); return { g, gem, ring, o }; }
const beam = new THREE.Mesh(beamGeo, violet); beam.visible = false; scene.add(beam);
const myRing = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.5, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd593, transparent: true, opacity: 0.9, depthWrite: false })); myRing.position.y = 0.16; scene.add(myRing); myRing.visible = false;

const on = {
  seat: m => { G.code = m.code; }, ready: m => { const was = G.ready; G.ready = m; ui.hud(); if (!m.quiet) ui.ready(was, m); }, welcome: m => { G.you = m.you; G.roster = m.roster; }, lobby: m => ui.lobby(m), error: m => { if (/has ended|given up/.test(m.text)) store.set('seat', null); G.toTitle(m.text); },
  roster: m => { if (G.case && G.session.online) for (const p of m.roster) { const old = G.roster.find(o => o.id === p.id); if (p.id === G.you) continue; if (!old) ui.toast(`${p.name} joined the case.`, 'good'); else if (old.on && !p.on) ui.toast(`${p.name} lost connection. Their place is saved.`); else if (!old.on && p.on) ui.toast(`${p.name} is back.`, 'good'); } G.roster = m.roster; if (G.case) { ui.hud(); for (const [id, a] of actors) { const p = m.roster.find(p => p.id === id); if (!p) { stage.remove(a.body.g); actors.delete(id); } else a.body.g.visible = p.on; } } else ui.seats(); },
  begin: m => {
    if (G.case) { // reconnected mid-match
      me.x = m.at[0]; me.z = m.at[1]; me.vx = me.vz = 0; for (const k of [...plants.values()].map(p => p.g).concat([...lockTape.values()])) stage.remove(k); plants.clear(); lockTape.clear(); G.locks.clear(); return;
    }
    G.case = m.case; [me.x, me.z] = m.at; me.vx = me.vz = 0; me.r = Math.PI; G.nb = new Notebook((m.case.seed ? m.case.id : 'midnight') + (G.session.online ? '.' + G.code : ''));
    mine = makeCharacter(DETECTIVES[(G.roster.find(p => p.id === G.you)?.tint || 0) % 6]); stage.add(mine.g);
    for (const s of m.case.suspects) { const body = makeCharacter(s.look); body.g.position.set(s.x, 0, s.z); body.rig.rotation.y = 0.3; const tag = nameTag(s.name); body.g.add(tag); stage.add(body.g); npcs.push({ ...s, body, tag, kind: 'talk', range: 1.7 }); }
    for (const i of m.case.items) markers.set(i.id, { ...marker(i, i.prop), ...i, range: 1.9 });
    cam.at.set(me.x, 0, me.z); ui.hideTitle(); ui.hud(); help();
    const kept = m.back && store.get('mine', null); if (kept?.code === G.code) { G.marks = kept.marks || {}; G.theory = kept.theory || {}; for (const r of kept.visited || []) visited.add(r); }
    if (m.back) ui.toast('Welcome back. You are right where you left off.', 'good'); else ui.intro();
  },
  state: m => { for (const [id, x, z, r, w] of m.p) { if (id === G.you || !G.case) continue; let a = actors.get(id); if (!a) { const p = G.roster.find(p => p.id === id); if (!p) continue; const body = makeCharacter(DETECTIVES[p.tint % 6]), tag = nameTag(p.name, '#bfe0ff'); body.g.add(tag); body.g.position.set(x, 0, z); stage.add(body.g); a = { body, tag }; actors.set(id, a); } Object.assign(a, { x, z, r, w }); } },
  place: m => { const far = Math.hypot(me.x - m.x, me.z - m.z); me.x = m.x; me.z = m.z; me.vx = me.vz = 0; if (m.via) { cam.at.set(me.x, 0, me.z); ui.toast('You slip through the secret passage.'); sfx.page(); } else if (far > 1) cam.at.set(me.x, 0, me.z); },
  clue: m => {
    const c = m.clue, isNew = !G.clues.has(c.id); G.clues.set(c.id, c); if (m.found !== undefined) G.found = m.found; const mk = markers.get(c.id) || plants.get(c.id);
    if (c.kind === 'evidence' && isNew && !m.quiet && mk) G.photos.set(c.id, { src: shoot(mk.o, 0.95), cap: c.title }); if (mk) mk.gem.visible = mk.ring.visible = false;
    if (m.quiet) { if (c.kind === 'evidence' && mk && !G.photos.has(c.id)) G.reshoot.push(mk.o, c); G.found = G.roster.find(p => p.id === G.you)?.found ?? G.found; ui.hud(); return; } ui.hud();
    if (c.kind === 'witness') { if (isNew) sfx.clue(); if (c.topic === 'confront') G.shown++; ui.says(c.suspect, c.text, c); return; }
    if (m.update) { if (ui.open === 'clue' && ui.clueId === c.id) ui.clue(c); else if (ui.open === 'log') ui.log(ui.tab); else if (c.fake) ui.toast(`“${c.title}” turned out to be a forgery.`); return; }
    if (c.unverified) { ui.toast('An anonymous tip was slipped into your case file.', 'card'); return; }
    if (isNew) sfx.clue(); ui.clue(c);
  },
  refuse: m => { G.refused.set(m.suspect, G.time + m.left); const s = npcs.find(n => n.id === m.suspect), t = `${s.name} pockets something and looks away. “I have nothing to say to you right now.”`; ui.said = { id: m.suspect, text: t }; if (ui.talk) ui.says(m.suspect, t); else ui.toast(`${s.name} refuses to talk for ${Math.ceil(m.left)} seconds.`, 'bad'); },
  shrug: m => { G.shown++; ui.says(m.suspect, m.text); },
  hand: m => { G.hand = m.hand; G.cardReady = G.time + m.wait; $('#cardCount').textContent = m.hand.length; if (ui.open === 'tricks') ui.tricks(); }, played: () => sfx.card(),
  effects: m => { G.effects = m.list.map(e => ({ ...e, until: G.time + e.left })); ui.effects(); }, say: m => { ui.toast(m.text, m.tone); if (m.tone === 'bad') sfx.bad(); },
  lock: m => { G.locks.set(m.room, { by: m.by, until: G.time + m.left }); const r = ROOMS.find(r => r.name === m.room), k = new THREE.Mesh(new THREE.BoxGeometry(r.x2 - r.x1 - 0.3, 1.7, r.z2 - r.z1 - 0.3), tape); k.userData.own = true; k.position.set((r.x1 + r.x2) / 2, 0.9, (r.z1 + r.z2) / 2); stage.add(k); if (lockTape.has(m.room)) stage.remove(lockTape.get(m.room)); lockTape.set(m.room, k); }, unlock: m => { if (G.locks.get(m.room)?.by === m.by) { G.locks.delete(m.room); stage.remove(lockTape.get(m.room)); lockTape.delete(m.room); } },
  plant: m => { const k = marker(m, 'paper'); if (m.mine) k.gem.visible = k.ring.visible = false; plants.set(m.id, { ...k, id: m.id, x: m.x, z: m.z, room: m.room, mine: m.mine, range: 1.7 }); }, unplant: m => { const k = plants.get(m.id); if (k) { stage.remove(k.g); plants.delete(m.id); } },
  pageRequest: async m => { const page = G.nb.snapshot(); G.send({ t: 'page', nonce: m.nonce, page: G.session.small ? await lighten(page) : page }); }, peek: m => { ui.peek(m); sfx.snap(); }, keepPeek: m => { const ok = G.nb.addPage({ ...m.page, text: `Copied from ${m.name}:\n${m.page.text}` }); ui.toast(ok ? `${m.name}’s page is now in your notebook.` : 'Your notebook is full.', ok ? 'good' : 'bad'); },
  verdict: m => { if (m.quiet) { G.solved = m; ui.hud(); return; } if (m.ok) sfx.win(); ui.verdict(m); }, rivalSolved: m => ui.beaten(m),
};

// ---- play
function candidates() {
  const list = []; for (const m of markers.values()) if (!G.clues.has(m.id)) list.push(m); for (const m of plants.values()) if (!m.mine && !G.clues.has(m.id)) list.push(m); return list.concat(npcs, PASSAGES);
}
function findNearby() { const room = roomOf(me.x, me.z); let best = null, score = Infinity; for (const o of candidates()) { if (o.room !== room) continue; const d = Math.hypot(o.x - me.x, o.z - me.z); if (d > o.range) continue; const facing = d > 0.1 ? ((o.x - me.x) * Math.sin(me.r) + (o.z - me.z) * Math.cos(me.r)) / d : 1, s = d + (1 - facing) * 0.5 + (o.kind === 'passage' ? 0.8 : 0); if (s < score) { best = o; score = s; } } return best; }
function sendMove(force) { if (!force && G.time - me.sent < 0.08) return; me.sent = G.time; G.send({ t: 'move', x: me.x, z: me.z, r: me.r, m: me.speed > 0.3 ? (me.speed > 4.6 ? 2 : 1) : 0 }); }
function interact() { const o = nearby; if (!o) return; sendMove(true); if (o.kind === 'talk') { me.r = Math.atan2(o.x - me.x, o.z - me.z); ui.interview(o.id); return; } G.send({ t: 'interact', id: o.id }); }
function verb(o) { return o.kind === 'talk' ? `Talk to ${o.name}` : o.kind === 'passage' ? `Try the ${o.title}` : 'Look at clue'; }

// Renders a small picture in the corner of the canvas just before the normal frame covers it.
function shoot(o, dist, portrait) {
  const w = Math.min(320, canvas.width), h = Math.round(w * 0.75), out = document.createElement('canvas'), hide = [myRing, beam, arrow, pointer, ...npcs.map(n => n.tag), ...[...actors.values()].map(a => a.tag), ...[...markers.values(), ...plants.values()].flatMap(m => [m.gem, m.ring])], was = hide.map(x => x.visible), pr = renderer.getPixelRatio(), fog = scene.fog; hide.forEach(x => { x.visible = false; });
  if (portrait) { const r = o.body.rig.rotation.y; lens.position.set(o.x + Math.sin(r + 0.25) * 2.1, 1.38, o.z + Math.cos(r + 0.25) * 2.1); lens.lookAt(o.x, 1.08, o.z); if (mine) mine.g.visible = false; } else if (o.wide) { lens.position.set(o.x + Math.sin(me.r) * 0.4, 1.7, o.z + Math.cos(me.r) * 0.4); lens.lookAt(o.x + Math.sin(me.r) * 4, 0.7, o.z + Math.cos(me.r) * 4); mine.g.visible = false; } else { lens.position.set(o.x + dist * 0.55, o.y + dist * 1.15, o.z + dist * 1.1); lens.lookAt(o.x, o.y + 0.08, o.z); mine.g.visible = false; }
  renderer.setScissorTest(true); renderer.setViewport(0, 0, w / pr, h / pr); renderer.setScissor(0, 0, w / pr, h / pr); renderer.render(scene, lens); renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  out.width = w; out.height = h; out.getContext('2d').drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h); hide.forEach((x, i) => { x.visible = was[i]; }); if (mine) mine.g.visible = true; scene.fog = fog; renderer.render(scene, camera); return out.toDataURL('image/jpeg', 0.72);
}
const portraits = new Map(); let portraitCase = null;
G.portrait = id => { if (portraitCase !== G.case) { portraits.clear(); portraitCase = G.case; } if (!portraits.has(id)) { const n = npcs.find(n => n.id === id); portraits.set(id, shoot(n, 0, true)); G.photos.set('face:' + id, { src: portraits.get(id), cap: n.name }); } return portraits.get(id); };
let shots = 0; function souvenir() { const src = shoot({ x: me.x, z: me.z, y: 0, wide: true }, 0); shots++; const old = [...G.photos.keys()].filter(k => k.startsWith('own')); if (old.length >= 12) G.photos.delete(old[0]); G.photos.set('own' + shots, { src, cap: roomOf(me.x, me.z) }); sfx.snap(); ui.toast('Photograph taken. Add it from your notebook.'); }

const map = $('#map'), mapBases = new Map();
// Draws the map at any size. Room names appear only where they are big enough to read.
function mapBase(W, H, big) {
  const key = W + '|' + big; if (mapBases.has(key)) return mapBases.get(key); const o = document.createElement('canvas'); o.width = W; o.height = H; const c = o.getContext('2d'), k = W / 260, X = x => (x + 17) / 34 * (W - 10 * k) + 5 * k, Z = z => (z + 13) / 26 * (H - 10 * k) + 5 * k; c.fillStyle = '#141d1c'; c.fillRect(0, 0, W, H);
  for (const r of ROOMS) { const x = X(r.x1) + k, z = Z(r.z1) + k, w = X(r.x2) - X(r.x1) - 2 * k, h = Z(r.z2) - Z(r.z1) - 2 * k; c.globalAlpha = big ? 0.5 : 0.8; c.fillStyle = r.map; c.fillRect(x, z, w, h); c.globalAlpha = 1; if (!big) continue; c.fillStyle = '#fff'; c.textAlign = 'center'; const words = w < 60 * k ? r.name.split(' ') : [r.name]; c.font = `700 ${w < 60 * k ? 33 : 42}px system-ui,sans-serif`; words.forEach((t, i) => c.fillText(t, x + w / 2, z + 52 + i * 36, w - 8)); }
  mapBases.set(key, o); return o;
}
function paintMap(cv = map, big = false) {
  const W = cv.width, H = cv.height, mc = cv.getContext('2d'), k = W / 260, s = big ? k * 0.8 : 1.25, X = x => (x + 17) / 34 * (W - 10 * k) + 5 * k, Z = z => (z + 13) / 26 * (H - 10 * k) + 5 * k; mc.drawImage(mapBase(W, H, big), 0, 0);
  const box = (name, colour, w) => { const q = ROOMS.find(o => o.name === name); if (!q) return; mc.strokeStyle = colour; mc.lineWidth = w * k; mc.strokeRect(X(q.x1) + 3 * k, Z(q.z1) + 3 * k, X(q.x2) - X(q.x1) - 6 * k, Z(q.z2) - Z(q.z1) - 6 * k); };
  const dot = (x, z, r, c, e) => { mc.beginPath(); mc.arc(X(x), Z(z), r * s, 0, 7); mc.fillStyle = c; mc.fill(); if (e) { mc.strokeStyle = e; mc.lineWidth = 2 * s; mc.stroke(); } };
  box(roomOf(me.x, me.z), '#ffffff', 2.5); for (const r of G.locks.keys()) box(r, '#7fa6ff', 4);
  for (const m of [...markers.values(), ...plants.values()]) if (!m.mine && !G.clues.has(m.id) && known(m.room)) dot(m.x, m.z, 4, '#ffd98a', '#5a3f16'); for (const n of npcs) if (known(n.room)) dot(n.x, n.z, 4, G.clues.has(`ask:${n.id}:alibi`) ? '#9fb2a8' : '#ff9d7a', '#2b1712');
  const e = G.effects.find(e => e.kind === 'inside' && e.until > G.time); if (e) dot(e.x, e.z, 6 + Math.sin(G.time * 6) * 1.5, '#b79bff', '#fff'); if (G.guide) dot(G.guide.x, G.guide.z, 6 + Math.sin(G.time * 6) * 1.5, '#ffc53d', '#fff'); dot(me.x, me.z, 6, '#fff', '#c0702c');
}
G.paintMap = paintMap;
// The Midnight Case shows every clue, as it always has. In random cases a room must be visited first.
const known = room => !G.case.seed || visited.has(room);
// Tutorial guide: a gold arrow at the detective's feet follows the real walking route, and a tall
// marker stands over the goal.
const arrowShape = new THREE.Shape([[0, 0.62], [0.42, 0.05], [0.16, 0.05], [0.16, -0.4], [-0.16, -0.4], [-0.16, 0.05], [-0.42, 0.05]].map(p => new THREE.Vector2(...p)));
const guideMat = new THREE.MeshBasicMaterial({ color: 0xffc53d, depthTest: false, transparent: true, toneMapped: false, side: THREE.DoubleSide }), arrow = new THREE.Mesh(new THREE.ShapeGeometry(arrowShape).rotateX(Math.PI / 2), guideMat), pointer = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.6, 4).rotateX(Math.PI), guideMat);
arrow.renderOrder = pointer.renderOrder = 7; arrow.visible = pointer.visible = false; scene.add(arrow, pointer); let route = null, routeAt = 0, routeTo = null;
function guide(dt) {
  const g = G.guide; arrow.visible = pointer.visible = !!g; if (!g) { routeTo = null; return; }
  pointer.position.set(g.x, 2.5 + Math.sin(G.time * 4) * 0.16, g.z); pointer.rotation.y += dt * 2;
  if (routeTo !== g || (routeAt -= dt) < 0) { const fresh = routeTo !== g; routeTo = g; routeAt = 0.35; route = findPath(me, g, 1.05, npcs) || findPath(me, g, reach(g), npcs); if (fresh) arrow.rotation.y = me.r; }
  const p = route?.find(q => Math.hypot(q.x - me.x, q.z - me.z) > 1.1) || g, a = Math.atan2(p.x - me.x, p.z - me.z); arrow.rotation.y = angle(arrow.rotation.y, a, Math.min(1, dt * 9)); const d = 1.65 + Math.sin(G.time * 6) * 0.08; arrow.position.set(me.x + Math.sin(arrow.rotation.y) * d, 0.2, me.z + Math.cos(arrow.rotation.y) * d);
}
function help() { const h = $('#help'); h.innerHTML = '<b>WASD</b> move, <b>Shift</b> run, <b>E</b> interact<br><b>Q R</b> turn, <b>scroll</b> zoom, <b>C</b> whole manor'; }

const angle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function update(dt) {
  G.time += dt; input.pollPad(dt); const active = G.case && !ui.open && !ui.titleOpen && G.net === 'ok', i = active ? input.read() : { x: 0, z: 0, run: false, turn: 0 };
  if (i.turn) input.look(i.turn * dt * 1.5, 0);
  if (G.case) {
    const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), sp = i.run ? 6 : 4, tx = (i.x * c + i.z * s) * sp, tz = (-i.x * s + i.z * c) * sp, k = 1 - Math.exp(-dt * (tx || tz ? 13 : 18)); me.vx += (tx - me.vx) * k; me.vz += (tz - me.vz) * k;
    const ox = me.x, oz = me.z, from = roomOf(ox, oz); if (Math.hypot(me.vx, me.vz) > 0.02) moveCircle(me, me.vx * dt, me.vz * dt, npcs); const to = roomOf(me.x, me.z), lock = G.locks.get(to);
    if (to !== from && lock && lock.by !== G.you) { me.x = ox; me.z = oz; me.vx = me.vz = 0; if (G.time > (me.warn || 0)) { me.warn = G.time + 2; ui.toast(`The ${to} is sealed by the police.`, 'bad'); } }
    me.speed = Math.hypot(me.x - ox, me.z - oz) / Math.max(dt, 1e-4); if (Math.hypot(tx, tz) > 0.2) me.r = angle(me.r, Math.atan2(tx, tz), Math.min(1, dt * 14)); if (me.speed > 0.05 || G.time - me.sent > 0.5) sendMove(); if (!visited.has(to)) { visited.add(to); G.remember(); }
    G.tutorial.walked += me.speed * dt; me.stepT += me.speed * dt; if (me.stepT > 1.15) { me.stepT = 0; sfx.step(); }
    mine.g.position.set(me.x, 0, me.z); mine.rig.rotation.y = me.r; mine.animate(dt, me.speed); myRing.visible = true; myRing.position.x = me.x; myRing.position.z = me.z;
  } else myRing.visible = false;
  G.session?.update(dt);
  if (G.case) {
    for (const a of actors.values()) { const p = a.body.g.position, d = Math.hypot(a.x - p.x, a.z - p.z), k = d > 4 ? 1 : Math.min(1, dt * 9); p.x += (a.x - p.x) * k; p.z += (a.z - p.z) * k; a.body.rig.rotation.y = angle(a.body.rig.rotation.y, a.r, Math.min(1, dt * 9)); a.body.animate(dt, a.w ? (a.w > 1 ? 6 : 3) : 0); }
    for (const n of npcs) { const d = Math.hypot(me.x - n.x, me.z - n.z), look = d < 3.2 && roomOf(me.x, me.z) === n.room; n.body.rig.rotation.y = angle(n.body.rig.rotation.y, look ? Math.atan2(me.x - n.x, me.z - n.z) : 0.3 + Math.sin(G.time * 0.25 + n.x) * 0.5, Math.min(1, dt * 5)); n.body.animate(dt, 0, { talking: (G.talkUntil.get(n.id) || 0) > G.time }); n.tag.visible = d < 7 || cam.over; }
    for (const m of [...markers.values(), ...plants.values()]) { m.gem.rotation.y += dt * 1.8; m.gem.position.y = 0.72 + Math.sin(G.time * 2.9 + m.x) * 0.07; if (!m.mine && !G.clues.has(m.id)) m.gem.visible = m.ring.visible = known(m.room); }
    const e = G.effects.find(e => e.kind === 'inside' && e.until > G.time); beam.visible = !!e; if (e) beam.position.set(e.x, 3.5, e.z);
    if (G.reshoot.length && active) { const c = G.reshoot.pop(), o = G.reshoot.pop(); G.photos.set(c.id, { src: shoot(o, 0.95), cap: c.title }); }
    if (G.pendingBeaten && !ui.open) { const b = G.pendingBeaten; G.pendingBeaten = null; ui.beaten(b); }
    nearby = active ? findNearby() : null; const b = $('#interact'), t = nearby ? (input.device === 'keyboard' ? 'E: ' : input.device === 'pad' ? 'A: ' : '') + verb(nearby) : ''; if (b.textContent !== t) b.textContent = t; b.hidden = !nearby;
    const room = roomOf(me.x, me.z); if ($('#roomName').textContent !== room) $('#roomName').textContent = $('#mapRoom').textContent = room;
    if ((G.hudT = (G.hudT || 0) - dt) < 0) { G.hudT = 0.12; paintMap(); ui.effects(); G.tutorial.update(); document.body.classList.toggle('touch', input.device === 'touch'); }
  }
  if (G.case) guide(dt); else arrow.visible = pointer.visible = false;
  // Camera
  const aspect = innerWidth / innerHeight, over = cam.over || !G.case, tan = Math.tan(FOV * Math.PI / 360), k = 1 - Math.exp(-dt * 6);
  const fit = Math.max(15.5 / tan * 0.95, 18.6 / (tan * aspect)), yaw = G.case ? cam.yaw : Math.sin(G.time * 0.12) * 0.22;
  const want = over ? (G.case ? fit : Math.min(fit, 46)) : cam.dist * THREE.MathUtils.clamp(0.95 / aspect, 1, 1.6), pit = over ? 1.08 : cam.pitch, lx = over ? (G.case ? 0 : 0) : THREE.MathUtils.clamp(me.x + me.vx * 0.12, -BOUNDS.x, BOUNDS.x), lz = over ? 0.6 : me.z + me.vz * 0.12;
  cam.d += (want - cam.d) * k; cam.p += (pit - cam.p) * k; cam.at.x += (lx - cam.at.x) * k; cam.at.z += (lz - cam.at.z) * k; const h = Math.cos(cam.p) * cam.d;
  camera.aspect = aspect; camera.far = cam.d + 110; camera.updateProjectionMatrix(); camera.position.set(cam.at.x + Math.sin(yaw) * h, 0.7 + Math.sin(cam.p) * cam.d, cam.at.z + Math.cos(yaw) * h); camera.lookAt(cam.at.x, 0.7, cam.at.z); scene.fog.near = cam.d + 22; scene.fog.far = cam.d + 75;
  world.labels.visible = !!G.case && cam.over; world.updateLights(cam.at.x, cam.at.z, dt, G.time);
}
function resize() { renderer.setPixelRatio(quality); renderer.setSize(innerWidth, innerHeight, false); } addEventListener('resize', resize); resize();
// If frames are slow for two seconds, draw fewer pixels. Never goes below 60 percent.
let slow = 0, count = 0, last = performance.now(), paused = false;
function watch(ms) { if (document.hidden || ms > 400) return; slow += ms; if (++count < 60 && slow < 2500) return; const avg = slow / count; slow = count = 0; if (avg > 27 && quality > 0.6) { quality = Math.max(0.6, quality * 0.8); resize(); } }
function frame(now) { if (paused) return; requestAnimationFrame(frame); const ms = now - last; last = now; watch(ms); update(Math.min(0.1, ms / 1000)); renderer.render(scene, camera); }
addEventListener('pagehide', () => { G.nb?.flush(); G.remember(); G.session?.save?.(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { G.nb?.flush(); G.remember(); G.session?.save?.(); input.reset(); } });
renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
if (new URLSearchParams(location.search).has('debug')) window.__wddi = { G, ui, me, cam, input, renderer, npcs: () => npcs, markers, actors, step(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) update(dt); }, draw() { renderer.render(scene, camera); }, pause() { paused = true; } };
ui.title(); requestAnimationFrame(frame);
