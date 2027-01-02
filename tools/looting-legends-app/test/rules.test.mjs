import { test } from 'node:test'; import assert from 'node:assert/strict'; import path from 'node:path';
import { GAME, START, fileOf, mayGo, mayUse, rangeOf, serverAddress } from '../src/rules.mjs';

test('the address the saves hang on is fixed', () => assert.equal(GAME, 'looting-legends://game'));
test('only files of the game', () => {
  const r = path.resolve('/a/game');
  assert.equal(fileOf(r, GAME + '/'), path.join(r, 'index.html')); assert.equal(fileOf(r, GAME + '/assets/a%20b.glb?v=2'), path.join(r, 'assets', 'a b.glb'));
  assert.equal(fileOf(r, GAME + '/%2e%2e/secret'), path.join(r, 'secret'));   // the address itself never climbs
  for (const bad of ['/..%2fsecret', '/a/..%5c..%5csecret', '/.git/config', '/c%3A/x', '/a%00b', '/%zz']) assert.equal(fileOf(r, GAME + bad), null, bad);
});
test('parts of a file', () => {
  assert.equal(rangeOf(null, 10), null); assert.deepEqual(rangeOf('bytes=2-', 10), [2, 9]); assert.deepEqual(rangeOf('bytes=2-50', 10), [2, 9]); assert.deepEqual(rangeOf('bytes=-3', 10), [7, 9]); assert.equal(rangeOf('bytes=10-', 10), false);
});
test("a server's address as people type it", () => {
  const at = (s) => serverAddress(s).origin;
  assert.equal(at(' play.example.com '), 'https://play.example.com'); assert.equal(at('192.168.1.20:7171'), 'http://192.168.1.20:7171'); assert.equal(at('elite:7171'), 'http://elite:7171'); assert.equal(at('http://play.example.com/x?y#z'), 'http://play.example.com');
  for (const bad of ['', 'file:///c:/x', 'javascript:alert(1)', 'https://a:b@c.de', 'two words', GAME + '/']) assert.ok(serverAddress(bad).error, bad);
});
test('where the window may go', () => {
  const S = 'https://play.example.com';
  assert.equal(mayGo(START + '/', GAME + '/', null), 'yes'); assert.equal(mayGo(GAME + '/', GAME + '/?x', null), 'yes');
  assert.equal(mayGo(S + '/', GAME + '/', S), 'no'); assert.equal(mayGo(S + '/', START + '/join?server=evil', S), 'no');
  assert.equal(mayGo(S + '/', S + '/#steam', S), 'yes'); assert.equal(mayGo(GAME + '/', 'https://example.com/', null), 'browser');
  assert.equal(mayGo(S + '/', 'https://steamcommunity.com/openid/login?x', S), 'yes'); assert.equal(mayGo('https://steamcommunity.com/openid/login', 'https://login.steampowered.com/', S), 'yes'); assert.equal(mayGo('https://steamcommunity.com/openid/login', S + '/api/steam/back', S), 'yes');
  assert.equal(mayGo(S + '/', 'https://steamcommunity.com.evil.net/openid/login', S), 'browser'); assert.equal(mayGo(GAME + '/', 'https://steamcommunity.com/openid/login', null), 'browser');
  assert.equal(mayGo(S + '/', 'https://new.example.com/#ll-take=%7B%7D', S), 'ask'); for (const bad of ['file:///etc/passwd', 'javascript:1', 'ms-settings:', 'x']) assert.equal(mayGo(S + '/', bad, S), 'no', bad);
});
test('what a page may use', () => {
  assert.ok(mayUse('pointerLock', GAME, null)); assert.ok(mayUse('media', GAME, null, { mediaTypes: ['audio'] })); assert.ok(!mayUse('media', GAME, null, { mediaTypes: ['audio', 'video'] }));
  for (const w of ['geolocation', 'notifications', 'openExternal', 'hid', 'clipboard-read']) assert.ok(!mayUse(w, GAME, null), w); assert.ok(!mayUse('fullscreen', 'https://steamcommunity.com', 'https://play.example.com'));
});
