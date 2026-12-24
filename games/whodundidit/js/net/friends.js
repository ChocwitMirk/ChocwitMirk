// Private rooms for 2 to 4 friends, with no game server.
//
// One player's browser hosts the match: it runs the same Room as solo play and the Node server.
// Browsers reach each other through a shared "space": the Claude page's room (claude.use('room')), or
// lines.js on a website. It gives
// every open page one small public note, its presence, that all the others can read. Notes can be
// skipped or arrive late, so each side keeps showing a message until the other side has ticked it off.
//
//  - Every page in the room can read every note, so messages are encrypted for one reader. A clue is
//    still readable only by the detective who found it. Positions are public.
//  - A player's key is their seat. It is saved on their device, so a reload, a dropped connection or
//    a closed tab leads back to the same seat with the same clues.
//  - The host's device saves the whole match, so the host can come back too. The match waits for them.
import { Room } from './room.js';
import { generateCase, randomSeed } from '../case/generator.js';
import { midnightCase } from '../case/handcrafted.js';

export const MAX_PLAYERS = 4, NOTE_ROOM = 2700, AWAY_MS = 6000;
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const cleanCode = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const newCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map(n => LETTERS[n % LETTERS.length]).join('');
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const EC = { name: 'ECDH', namedCurve: 'P-256' };
export async function newKeys() { const k = await crypto.subtle.generateKey(EC, true, ['deriveKey']); return { pub: b64(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey))), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) }; }
export async function shared(keys, pub) { return crypto.subtle.deriveKey({ name: 'ECDH', public: await crypto.subtle.importKey('raw', un64(pub), EC, false, []) }, await crypto.subtle.importKey('jwk', keys.jwk, EC, false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
const squeeze = async (data, Stream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new Stream('deflate'))).arrayBuffer());

// One conversation with one other page. Messages arrive once each and in order, however many notes are lost.
export class Pipe {
  constructor(key, deliver) { this.key = key; this.deliver = deliver; this.wait = []; this.text = ''; this.part = null; this.sent = 0; this.got = 0; this.buf = ''; this.busy = false; this.chain = Promise.resolve(); }
  get pending() { return !!(this.part || this.text || this.busy || this.wait.length); }
  send(m) { this.wait.push(m); }
  acked(n) { if (this.part && n >= this.part[0]) this.part = null; }
  // The piece to show now: [number, is it the last piece of this batch, data].
  show(size) {
    if (this.part) return this.part;
    if (!this.text && !this.busy && this.wait.length) this.seal();
    if (!this.text) return null;
    const d = this.text.slice(0, size); this.text = this.text.slice(size); return this.part = [++this.sent, this.text ? 0 : 1, d];
  }
  async seal() {
    this.busy = true; const batch = this.wait; this.wait = [];
    try { const iv = crypto.getRandomValues(new Uint8Array(12)), body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.key, await squeeze(JSON.stringify(batch), CompressionStream))), all = new Uint8Array(12 + body.length); all.set(iv); all.set(body, 12); this.text = b64(all); } catch (e) { console.warn('Could not send', e); }
    this.busy = false; this.onready?.();
  }
  take(part) {
    if (!Array.isArray(part) || part[0] !== this.got + 1 || typeof part[2] !== 'string') return;
    this.got++; this.buf += part[2]; if (this.buf.length > 400000) { this.buf = ''; return; }
    if (!part[1]) return; const text = this.buf; this.buf = '';
    this.chain = this.chain.then(async () => { const all = un64(text), body = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.subarray(0, 12) }, await this.key, all.subarray(12)); for (const m of JSON.parse(new TextDecoder().decode(await squeeze(body, DecompressionStream)))) this.deliver(m); }).catch(e => console.warn('Could not read a message', e));
  }
}

// What the host and the players share: finding each other by code, showing a note, and a steady tick.
class Friends {
  constructor(space, code) { this.space = space; this.code = code; this.onmessage = () => {}; this.onstatus = () => {}; this.queue = []; this.online = this.small = true; this.status = 'ok'; this.beat = 0; this.shown = ''; this.last = Date.now(); }
  open(ready) {
    this.boot = ready().then(() => { if (this.closed) return; this.timer = setInterval(() => this.step(), 100); this.connect(); }).catch(e => { console.warn(e); this.fail('Private rooms could not start in this browser. Try updating it.'); });
  }
  // Every open copy of the page shares one room. The code in each note (g) says which game it belongs to.
  connect() {
    if (this.closed || this.port) return; this.port = this.space; this.shown = ''; this.space.enter?.(this.code, !!this.host);
    this.off = this.space.onPeers(() => this.step(), e => this.lost(e));
  }
  lost(e) { if (['not_permitted', 'not_granted', 'revoked', 'capability_disabled', 'capability_removed'].includes(e?.code)) this.fail('This page cannot join private rooms. Ask the owner of this page to invite you, then sign in and open it again.'); else this.shown = ''; }
  fail(text) { if (this.closed) return; this.queue.push({ t: 'error', text, fatal: true }); this.stop(); }
  peers() { return this.port ? this.port.peers().filter(p => p.presence?.v === 1 && p.presence.g === this.code && typeof p.presence.k === 'string' && !p.sameTab) : []; }
  get linked() { return !!this.port && this.space.connected(); }
  step() {
    if (this.closed || this.stepping) return; this.stepping = true;
    try { this.work(Date.now()); if (this.port) { const note = { ...this.note(), g: this.code }, s = JSON.stringify(note); if (s !== this.shown) { this.shown = s; this.port.presence(note).catch(e => this.lost(e)); } } } finally { this.stepping = false; }
  }
  // Positions are only worth keeping while they are the newest.
  position(m) { if (this.queue.at(-1)?.t === 'state') this.queue.pop(); this.queue.push(m); }
  setStatus(s) { if (s !== this.status) { this.status = s; this.onstatus(s); } }
  update() { while (this.queue.length) this.onmessage(this.queue.shift()); }
  stop() { this.closed = true; clearInterval(this.timer); this.off?.(); this.port?.presence(Object.fromEntries([...'vhkebwpoasmg'].map(k => [k, null]))).catch(() => {}); this.port = null; this.space.leave?.(); }
  close() { if (!this.closed) this.stop(); }
}

const makeCase = spec => spec.kind === 'midnight' ? midnightCase() : generateCase(spec.seed);
const pulse = now => Math.floor(now / 1000) % 100000; // changes every second, so a frozen page is noticed

export class HostSession extends Friends {
  // saved: what save() returned earlier, to carry on the same match.
  constructor({ space, name, caseSpec, saved, keep = () => {} }) {
    super(space, saved?.code || newCode()); this.keep = keep; this.clock = saved?.clock || 0; this.epoch = Date.now(); this.name = name; this.state = []; this.host = true;
    this.spec = saved?.spec || { kind: caseSpec?.kind, seed: caseSpec?.seed || randomSeed() };
    this.seats = new Map(); // key -> { id, nonce, pipe, on, seen, beat }
    this.room = new Room({ caseData: makeCase(this.spec), seed: 'h' + this.epoch, now: () => this.clock, send: (id, m) => this.deliver(id, m) });
    this.open(async () => {
      this.keys = saved?.keys || await newKeys(); this.queue.push({ t: 'seat', code: this.code });
      if (saved) { this.room.load(saved.room); for (const [k, id] of saved.seats) this.seats.set(k, { id, nonce: 0, on: false }); this.room.resume('host'); } else this.room.join('host', name);
      this.lobby(); this.save();
    });
  }
  deliver(id, m) {
    if (m.t === 'state') { this.state = m.p; if (id === 'host') this.position(m); return; }
    if (id === 'host') { this.queue.push(structuredClone(m)); return; }
    for (const s of this.seats.values()) if (s.id === id && s.on) s.pipe?.send(m);
  }
  lobby() { for (const p of this.room.players.values()) this.deliver(p.id, { t: 'lobby', code: this.code, host: p.id === 'host', players: this.room.players.size, max: MAX_PLAYERS, phase: this.room.phase }); }
  send(m) { if (m.t === 'start') { this.room.start(); this.lobby(); this.save(); } else if (this.status === 'ok') this.room.handle('host', structuredClone(m)); }
  work(now) {
    const dt = Math.min(0.5, (now - this.last) / 1000); this.last = now; if (!this.keys) return; const up = this.linked;
    if (up) this.upAt = now; this.setStatus(now - (this.upAt || this.epoch) > 2500 ? 'offline' : 'ok'); // the match waits while the host is offline
    if (up) {
      const here = new Map(); for (const p of this.peers()) { const n = p.presence; if (n.h) { if (n.k === this.keys.pub && n.e > this.epoch) return this.fail('This game is now open in another tab.'); continue; } if (Number.isFinite(n.s) && !(here.get(n.k)?.s >= n.s)) here.set(n.k, n); }
      for (const [k, n] of here) {
        let s = this.seats.get(k); if (!s) { if (this.seats.size > 16) for (const [q, o] of this.seats) if (!o.id && !here.has(q)) this.seats.delete(q); if (this.seats.size > 16) continue; this.seats.set(k, s = { id: null, nonce: 0, on: false }); }
        if (n.s > s.nonce) { s.nonce = n.s; s.seen = now; if (s.on) this.room.leave(s.id); s.on = false; const key = shared(this.keys, k); key.catch(() => {}); s.pipe = new Pipe(key, m => this.heard(k, s, m)); s.pipe.onready = () => this.step(); s.move = 0; }
        if (n.b !== s.beat) { s.beat = n.b; s.seen = now; }
        if (n.a?.[0] === this.epoch) s.pipe.acked(n.a[1]);
        if (Array.isArray(n.m) && n.m[0] > s.move && s.on) { s.move = n.m[0]; this.room.handle(s.id, { t: 'move', x: n.m[1], z: n.m[2], r: n.m[3], m: n.m[4] }); }
        if (n.o?.[0] === this.epoch) s.pipe.take(n.o.slice(1));
        if (!s.on && s.id && s.greeted === s.nonce && now - s.seen < 1500) this.welcome(s);
        if (s.dropped && now - s.seen < 1500) { s.dropped = false; s.pipe.send({ t: 'greet' }); }
      }
      for (const [k, s] of this.seats) if (s.on && (now - s.seen > AWAY_MS || (!here.has(k) && now - s.seen > 3000))) { s.on = false; this.room.leave(s.id, this.room.phase === 'lobby'); if (this.room.phase === 'lobby') { s.id = null; s.dropped = true; } this.lobby(); }
    }
    if (this.status === 'ok') { this.clock += dt; if ((this.acc = (this.acc || 0) + dt) >= 0.095) { this.acc = 0; this.room.tick(); } }
    if (now - (this.savedAt || 0) > 2000) this.save();
  }
  welcome(s) { s.on = true; s.pipe.send({ t: 'seat', code: this.code }); this.room.resume(s.id); this.lobby(); }
  heard(k, s, m) {
    if (this.seats.get(k) !== s || !m) return;
    if (m.t === 'hello') {
      s.greeted = s.nonce; if (s.id && this.room.players.has(s.id)) { if (!s.on) this.welcome(s); return; }
      // Back on another device, or the saved seat was cleared: the same name takes an empty seat again.
      const back = this.room.phase === 'play' && [...this.room.players.values()].find(p => !p.on && p.name.toLowerCase() === String(m.name || '').trim().toLowerCase());
      if (back) { for (const [q, o] of this.seats) if (o.id === back.id) this.seats.delete(q); s.id = back.id; return this.welcome(s); }
      if (this.room.players.size >= MAX_PLAYERS) { s.pipe.send({ t: 'error', fatal: true, text: 'That game already has four players. If you were one of them, join with the same name as before.' }); return; }
      s.id = 'p' + b64(crypto.getRandomValues(new Uint8Array(6))); s.on = true; s.pipe.send({ t: 'seat', code: this.code }); this.room.join(s.id, m.name); this.lobby(); this.save(); return;
    }
    if (!s.id) { s.pipe.send({ t: 'greet' }); return; } // dropped from the lobby while away
    if (s.on) this.room.handle(s.id, m);
  }
  note() {
    const o = {}, a = {}, busy = [...this.seats].filter(([, s]) => s.pipe?.pending), size = Math.floor(NOTE_ROOM / Math.max(1, busy.length)); let left = NOTE_ROOM - busy.reduce((n, [, s]) => n + (s.pipe.part?.[2].length || 0), 0);
    for (const [k, s] of this.seats) { if (!s.pipe || Date.now() - s.seen > 30000) continue; const id = k.slice(4, 14), had = s.pipe.part, part = had || left >= 200 ? s.pipe.show(Math.min(size, left)) : null; if (part) { o[id] = [s.nonce, ...part]; if (!had) left -= part[2].length; } a[id] = [s.nonce, s.pipe.got]; }
    return { v: 1, h: 1, k: this.keys.pub, e: this.epoch, b: pulse(Date.now()), w: this.status === 'ok' ? 0 : 1, p: this.state, o, a };
  }
  save() { this.savedAt = Date.now(); if (this.keys) this.keep({ code: this.code, name: this.name, spec: this.spec, keys: this.keys, clock: this.clock, room: this.room.save(), seats: [...this.seats].filter(([, s]) => s.id).map(([k, s]) => [k, s.id]) }); }
  close() { if (!this.closed && this.keys) this.save(); super.close(); }
}

export class JoinSession extends Friends {
  // saved: { keys, host } from an earlier visit, to take the same seat again.
  constructor({ space, name, code, saved, keep = () => {} }) {
    super(space, cleanCode(code)); this.name = name; this.keep = keep; this.pin = saved?.host; this.nonce = Date.now(); this.epoch = 0; this.moves = 0; this.state = ''; this.since = Date.now();
    this.open(async () => { this.keys = saved?.keys || await newKeys(); });
  }
  send(m) {
    if (m.t === 'move') { this.move = [++this.moves, +m.x.toFixed(2), +m.z.toFixed(2), +m.r.toFixed(2), m.m]; return; }
    if (this.status === 'ok') { this.pipe?.send(m); this.step(); }
  }
  work(now) {
    if (!this.keys) return; let host = null;
    if (this.linked) for (const { presence: n } of this.peers()) { if (n.h === 1 && Number.isFinite(n.e) && (!this.pin || n.k === this.pin) && !(host?.e >= n.e)) host = n; else if (!n.h && n.k === this.keys.pub && n.s > this.nonce) return this.fail('This game is now open in another tab.'); }
    if (!host) { if (!this.epoch && !this.pin && (now - this.since > (this.space.patience || 12000) || this.space.missing > 1)) return this.fail(this.space.problem?.() || 'No game has that code right now. Check the code, and make sure the host has the game open.'); }
    else {
      if (host.b !== this.hostBeat) { this.hostBeat = host.b; this.seen = now; }
      if (host.e !== this.epoch) { this.epoch = host.e; this.pin = host.k; const key = shared(this.keys, host.k); key.catch(() => {}); this.pipe = new Pipe(key, m => this.heard(m)); this.pipe.onready = () => this.step(); this.pipe.send({ t: 'hello', name: this.name }); }
      const id = this.keys.pub.slice(4, 14), a = host.a?.[id], o = host.o?.[id]; if (a?.[0] === this.nonce) this.pipe.acked(a[1]); if (o?.[0] === this.nonce) this.pipe.take(o.slice(1));
      const st = JSON.stringify(host.p || []); if (st !== this.state) { this.state = st; this.position({ t: 'state', p: host.p }); }
    }
    const fresh = now - (this.seen || this.since) < 4500; this.setStatus(host && fresh && !host.w ? 'ok' : fresh && !host?.w ? this.status : this.linked ? 'host' : 'offline');
  }
  heard(m) {
    if (m.t === 'greet') { this.pipe.send({ t: 'hello', name: this.name }); return; }
    if (m.t === 'seat') this.keep({ code: this.code, name: this.name, keys: this.keys, host: this.pin });
    this.queue.push(m); if (m.t === 'error' && m.fatal) this.stop();
  }
  note() { const part = this.pipe?.show(NOTE_ROOM); return { v: 1, k: this.keys.pub, s: this.nonce, b: pulse(Date.now()), m: this.move || 0, a: [this.epoch, this.pipe?.got || 0], o: part ? [this.epoch, ...part] : 0 }; }
}
