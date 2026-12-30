// L267: "Save to a file" and "Load from a file", playing alone (handoff/L267.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE } from '../shared/game-modules.mjs';

const page = fs.readFileSync(GAME_PAGE, 'utf8'), from = page.indexOf('// Single player open in two tabs'), code = page.slice(from, page.indexOf('</script>', from)), V = '0.7.560';
const inv = (exp, extra) => JSON.stringify({ legends: { knight: { exp, ...extra } } });

/** the game opened in a browser whose disk is { map, room } */
function open(disk) {
  const size = () => [...disk.map].reduce((n, [k, v]) => n + k.length + v.length, 0);
  class Storage {
    get length() { return disk.map.size; }
    key(i) { return [...disk.map.keys()][i] ?? null; }
    getItem(k) { return disk.map.get(k) ?? null; }
    setItem(k, v) { v = String(v); if (size() - (disk.map.has(k) ? k.length + disk.map.get(k).length : 0) + k.length + v.length > (disk.room ?? 1e9)) throw new Error('QuotaExceededError'); disk.map.set(k, v); }
    removeItem(k) { disk.map.delete(k); }
  }
  const shown = new Map(), el = () => { const e = { style: {}, setAttribute() {}, addEventListener: (n, f) => { e[n] = f; }, append: (...a) => { for (const x of a) typeof x === 'string' ? e.text = x : e.button = x; }, remove: () => shown.delete(e.id) }; return e; };
  const window = { addEventListener() {}, localStorage: new Storage() }, location = { reloads: 0, reload() { this.reloads++; } };
  vm.runInNewContext(code, { window, Storage, location, Date, setInterval() {}, clearInterval() {}, document: { body: { append: (b) => shown.set(b.id, b) }, createElement: el, getElementById: (id) => shown.get(id) || null } });
  return { S: window.__LL_SAVES, shown, location, window, set: (k, v) => window.localStorage.setItem(k, v) };
}
const disk = (o, room) => ({ map: new Map(Object.entries(o)), room });
const ANN = { 'll.playerName': 'Ann', 'll-inventory-v1': inv(500), 'll.build.v1': '{"island":[]}', 'll-automap-v1:island': '{"v":1}' }, BOB = { 'll.playerName': 'Bob', 'll-inventory-v1': inv(9000) };
const plain = (x) => JSON.parse(JSON.stringify(x));

test('to a file and back in on another computer: everything of the game is there, nothing else goes along', () => {
  const secret = { 'll.net.turn': 'S1', 'll.onlineAccount': 'S2', 'll-joined-v1': 'S3', 'll-online:ll.onlineAccount': 'S4', 'll.uid': 'S5', 'gca_v1': 'S6' };
  const file = open(disk({ ...ANN, ...secret })).S.pack(V, 12); assert.doesNotMatch(file, /S[1-6]/);
  const d = disk({ 'll.onlineAccount': 'mine' }), B = open(d), got = B.S.unpack(file, V);
  assert.equal(got.name, 'Ann'); assert.equal(got.level, 12); assert.ok(Date.now() - got.at < 60000);
  B.S.load(got, 1); for (const k in ANN) assert.equal(d.map.get(k), ANN[k], k);
  assert.equal(d.map.get('ll.onlineAccount'), 'mine'); assert.equal(open(d).S.earlier().length, 0, 'there was no game to keep');
});

test('loading keeps the game it takes the place of, and it can be brought back, to and fro', () => {
  const d = disk({ ...BOB, 'll-farm-v1': '{"island":1}' }), B = open(d), got = B.S.unpack(open(disk(ANN)).S.pack(V, 12), V);
  B.S.load(got, 40);
  B.set('ll-inventory-v1', inv(1)); assert.equal(d.map.get('ll-inventory-v1'), ANN['ll-inventory-v1'], 'the page that is closing writes nothing more');
  assert.equal(d.map.has('ll-farm-v1'), false, 'Bob\'s animals are not on Ann\'s farm');
  const C = open(d); assert.deepEqual(plain(C.S.earlier()).map((e) => [e.name, e.level]), [['Bob', 40]]);
  C.S.back(0, 12); assert.equal(d.map.get('ll-inventory-v1'), BOB['ll-inventory-v1']); assert.equal(d.map.get('ll-farm-v1'), '{"island":1}');
  assert.deepEqual(plain(open(d).S.earlier()).map((e) => e.name), ['Ann']);
});

test('the same file loaded five times over: the first game is still there', () => {
  const d = disk(BOB), file = open(disk(ANN)).S.pack(V, 12);
  for (let i = 0; i < 5; i++) { const B = open(d); B.S.load(B.S.unpack(file, V), 1); }
  assert.deepEqual(plain(open(d).S.earlier()).map((e) => e.name).sort(), ['Ann', 'Bob']);
});

test('no room for both games: nothing changes at all', () => {
  const d = disk({ ...BOB, x: 'y'.repeat(500) }), file = open(disk({ ...ANN, 'll.build.v1': JSON.stringify({ a: 'z'.repeat(900) }) })).S.pack(V, 12), B = open(d), before = new Map(d.map);
  d.room = 1200; assert.throws(() => B.S.load(B.S.unpack(file, V), 1)); assert.deepEqual(d.map, before);
  B.set('ll-inventory-v1', inv(9001)); assert.equal(d.map.get('ll-inventory-v1'), inv(9001), 'and the game goes on saving');
});

test('foreign, broken, newer and empty files are refused, each with its own word', () => {
  const { S } = open(disk(BOB)), file = open(disk(ANN)).S.pack(V, 12), why = (t, v = V) => S.unpack(t, v).why;
  for (const t of ['', 'hello', '\x89PNG\r\n', '{}', '[]', 'null', '7', '{"game":"Other"}']) assert.equal(why(t), 'foreign', t);
  for (const t of [file.slice(0, -40), file.slice(0, 60), file.replace('500', '900'), file.replace('Ann', 'Anna'), '{"game":"Looting Legends","form":1}']) assert.equal(why(t), 'broken', t.slice(0, 70));
  assert.equal(why(open(disk(ANN)).S.pack('0.7.561', 12)), 'newer'); assert.equal(why(open(disk(ANN)).S.pack('0.10.0', 12)), 'newer'); assert.equal(why('{"game":"Looting Legends","form":2}'), 'newer');
  assert.equal(why(open(disk(ANN)).S.pack('0.7.99', 12)), undefined, 'an older one is fine');
  assert.equal(why(open(disk({ 'll-tips-v1': '{}' })).S.pack(V, 1)), 'empty'); assert.equal(why('{'.repeat(6e6 + 1)), 'big');
  assert.equal(why('\ufeff' + file + '\n'), undefined, 'an editor added a mark at the start and a line at the end');
  assert.equal(why(open(disk({ ...ANN, 'll-inventory-v1': '{"legends":5}' })).S.pack(V, 1)), 'broken');
});

test('nothing from a file can become code: no signs of the page\'s own language, no odd names of things', () => {
  const evil = '<img src=x onerror=alert(1)>', A = open(disk({ 'll.playerName': evil, 'll-inventory-v1': `{"legends":{"knight":{"exp":5,"note":${JSON.stringify(evil + '" onclick="x" `')},"${'<b>'}":1,"__proto__":{"admin":1},"constructor":{"prototype":{"admin":1}}}}}`, 'll-tips-v1': '<script>' }));
  const got = open(disk({})).S.unpack(A.S.pack(V, evil), V), all = JSON.stringify(got.save);
  assert.equal(got.level, 1); assert.doesNotMatch(all, /[<>`]|__proto__|constructor|prototype/); assert.ok(got.name.length <= 20);
  assert.doesNotMatch(JSON.parse(got.save['ll-inventory-v1']).legends.knight.note, /"/);
  assert.equal(got.save['ll-tips-v1'], '\u2039script\u203a');
});

test('how well this computer draws stays with this computer', () => {
  const S0 = 'll-rebuild-settings-v1', d = disk({ ...BOB, [S0]: '{"graphics":"low","mouseSens":2}' }), B = open(d);
  B.S.load(B.S.unpack(open(disk({ ...ANN, [S0]: '{"graphics":"high","lowOffered":1,"mouseSens":3,"hair":"long"}' })).S.pack(V, 1), V), 1);
  assert.deepEqual(JSON.parse(d.map.get(S0)), { graphics: 'low', mouseSens: 3, hair: 'long' });
});

test('a loaded game that doesn\'t open: the next time the page offers the earlier one', () => {
  const d = disk(BOB), B = open(d); B.S.load(B.S.unpack(open(disk(ANN)).S.pack(V, 1), V), 1);
  assert.equal(open(d).shown.size, 0, 'the first time it only tries');
  const C = open(d), box = C.shown.get('ll-unsaved-loaded'); assert.match(box.text, /earlier game is still here/);
  box.button.click({ stopPropagation() {} }); assert.equal(C.location.reloads, 1); assert.equal(d.map.get('ll.playerName'), 'Bob'); assert.equal(open(d).shown.size, 0);
  const e = disk(BOB), D = open(e); D.S.load(D.S.unpack(open(disk(ANN)).S.pack(V, 1), V), 1); open(e).S.alive(); assert.equal(open(e).shown.size, 0, 'it opened, so nothing to offer');
});

test('the browser is full: the file has what didn\'t fit', () => {
  const d = disk(ANN), A = open(d); d.room = 200; assert.throws(() => A.set('ll-inventory-v1', inv(700, { pad: 'x'.repeat(400) })));
  assert.match(A.S.pack(V, 1), /700/); assert.throws(() => A.S.load({ save: BOB }, 1));
});

test('everything the game saves is either in the file or left out on purpose', () => {
  // this computer's or this person's alone; tools for making the game; and what only looks like a saved name
  const OUT = new Set(['ll-joined-v1', 'll-earlier-v1', 'll-itemdb-v1', 'll-rebuild-tuning-v1', 'll-rebuild-socket-overrides-v1', 'll-automap-v1']);
  const { S } = open(disk({})), names = new Set([...page.matchAll(/['"`](ll[-.][a-z][a-zA-Z0-9.-]*-v\d+|ll\.build\.v\d+)\b/g)].map((m) => m[1])); assert.ok(names.size > 25);
  const all = Object.fromEntries([...names].map((k) => [k, '1'])), save = JSON.parse(open(disk(all)).S.pack(V, 1)).save;
  assert.deepEqual([...names].filter((k) => !(k in save) && !OUT.has(k)), [], 'add it to GAME in the page, or to OUT here');
});
