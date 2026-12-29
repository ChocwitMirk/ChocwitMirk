// The game page's online mode (C10): the parts that need no screen, checked against the message rules when they exist.
import assert from 'node:assert/strict';
import test from 'node:test';
import { loadGameModules } from '../shared/game-modules.mjs';

const { modules, failed } = loadGameModules({ only: ['app/net/server-codec.js'] });
const C = modules['app/net/server-codec.js'];

test('the codec loads with no screen', () => assert.deepEqual(failed, []));

test('server addresses', () => {
  const http = { protocol: 'http:', origin: 'http://192.168.1.5:7171' }, https = { protocol: 'https:', origin: 'https://game.example' };
  assert.deepEqual(C.serverAddress('here', http), { http: 'http://192.168.1.5:7171', ws: 'ws://192.168.1.5:7171/ws', name: '192.168.1.5:7171' });
  assert.equal(C.serverAddress('here', https).ws, 'wss://game.example/ws');
  assert.equal(C.serverAddress('localhost:7171', https).ws, 'ws://localhost:7171/ws');
  assert.equal(C.serverAddress('play.example.com', https).ws, 'wss://play.example.com/ws');
  assert.equal(C.serverAddress('wss://play.example.com/x?y=1', https).http, 'https://play.example.com');
  assert.match(C.serverAddress('192.168.1.5:7171', https).error, /secure/);
  for (const bad of ['', 'javascript:alert(1)', 'file:///etc/passwd', 'http://a:b@c.example', 'http://']) assert.ok(C.serverAddress(bad, http).error, bad);
});

test('the anim text survives the trip and stays short', () => {
  const a = { speed: 4.256, vy: -12.3, grounded: false, strafe: true, dodging: true, airTime: 0.4, dodgeU: 0.51, block: 2, light: 0.4, swim: true, dead: 1, faint: true,
    clip: { n: 7, name: 'Sword_Slash', loop: false, hold: true, from: 0, to: 1.25, speed: 1.1 } };
  const text = C.packAnim(a), b = C.unpackAnim(text);
  assert.match(text, /^[\x20-\x7e]{1,120}$/);
  assert.deepEqual([b.speed, b.vy, b.airTime, b.dodgeU, b.block, b.light, b.clipN], [4.26, -12.3, 0.4, 0.51, 2, 0.4, 7]);   // light: the share that is left, 1 to 0 (L185: it was rounded to 1 or 0, and the orb was gone at half time)
  assert.deepEqual([b.grounded, b.strafe, b.dodging, b.swim, b.dead, b.faint, b.sneak], [false, true, true, true, true, true, false]);
  assert.deepEqual(b.clip, { name: 'Sword_Slash', loop: false, hold: true, from: 0, to: 1.25, speed: 1.1 });
  assert.equal(C.unpackAnim(C.packAnim({ clip: { n: 3, name: '' } })).clip, null);
  assert.equal(C.unpackAnim(C.packAnim({ clip: { n: 3, name: 'a,b' } })).clip, null);
  assert.ok(C.packAnim({ ...a, clip: { ...a.clip, name: 'x'.repeat(40), from: 1e30 } }).length <= C.ANIM_MAX);
  for (const junk of [undefined, null, '', 'zzz', ',,,,,,,,,,', '9'.repeat(500), 5]) assert.ok(Number.isFinite(C.unpackAnim(junk).speed));
});

test('chat commands', () => {
  assert.deepEqual(C.chatLine('hello /y there'), { ch: 'say', text: 'hello /y there' });
  assert.deepEqual(C.chatLine('/y help!'), { ch: 'yell', text: 'help!' });
  assert.deepEqual(C.chatLine('/p over here'), { ch: 'party', text: 'over here' });
  assert.deepEqual(C.chatLine('/party join'), { ch: 'say', text: '/party join' });
  assert.deepEqual(C.chatLine('*Sir Bob* hi'), { ch: 'pm', to: 'Sir Bob', text: 'hi' });
  assert.deepEqual(C.chatLine('/w Sir Bob: hi: you'), { ch: 'pm', to: 'Sir Bob', text: 'hi: you' });
  assert.deepEqual(C.chatLine('/tell Sir Bob: hi'), { ch: 'pm', to: 'Sir Bob', text: 'hi' });
  assert.equal(C.chatLine('   '), null);
});
