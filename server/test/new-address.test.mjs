// L121: a browser keeps settings and the uncovered map for each address apart. When a server moves, its old address shows the way and
// hands them over. How it plays was tried with two addresses in the real page (handoff/L121.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE } from '../shared/game-modules.mjs';
import { parseConfig } from '../src/config.mjs';

const page = readFileSync(GAME_PAGE, 'utf8');
const early = page.slice(page.indexOf('(function () {\n  var meta = document.querySelector(\'meta[name="ll-server"]\')'), page.indexOf('</script>', page.indexOf('window.__LL_ONLINE = { server: server };')));
/** the first script of the page at an address whose browser storage holds `kept` */
function visit(kept, hash = '') {
  const data = new Map(Object.entries(kept)), shown = [];
  const real = { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => { data.set(k, String(v)); }, removeItem: (k) => { data.delete(k); }, key: (i) => [...data.keys()][i] ?? null, get length() { return data.size; } };
  const window = { localStorage: real };
  vm.runInNewContext(early, { window, document: { querySelector: () => ({ content: 'here' }) }, URLSearchParams, location: { search: '', pathname: '/', hash }, history: { replaceState: (a, b, to) => shown.push(to) }, alert: assert.fail });
  return { data, shown, window };
}
const MAP = 'll-online:here:ll-automap-v1:island', SET = 'll-online:ll-rebuild-settings-v1';

test('settings, account name and map go along to the new address, and nothing else does', () => {
  const old = visit({ [SET]: '{"mouseSens":2.2,"note":"50% é #1"}', 'll-online:ll.onlineAccount': 'ann', [MAP]: '{"v":1}', 'll-inventory-v1': 'my single player save', 'll-online:other.example:ll-automap-v1:island': 'another server' });
  const link = old.window.__LL_ONLINE.carry();
  assert.ok(link.startsWith('#ll-take='), 'behind the #, which a browser never sends to a server');
  const now = visit({}, link);
  assert.deepEqual(Object.fromEntries(now.data), { [SET]: '{"mouseSens":2.2,"note":"50% é #1"}', 'll-online:ll.onlineAccount': 'ann', [MAP]: '{"v":1}' });
  assert.deepEqual(now.shown, ['/'], 'the address is short again');
  assert.equal(JSON.parse(now.window.localStorage.getItem('ll-rebuild-settings-v1')).mouseSens, 2.2, 'and the game reads them');
});

test('a link never replaces what is there, and brings only what belongs to the game online', () => {
  const link = (o) => '#ll-take=' + encodeURIComponent(JSON.stringify(o));
  const v = visit({ [SET]: 'mine' }, link({ [SET]: 'theirs', 'll-inventory-v1': 'x', 'll-online:ll-inventory-v1': 'x', 'll-online:ll.onlineAccount': '<img>', 'll-online:ll-tips-v1': 5, [MAP]: 'm'.repeat(300000) }));
  assert.deepEqual(Object.fromEntries(v.data), { [SET]: 'mine' });
  assert.deepEqual(visit({}, '#ll-take=%7B%22cut').shown, ['/'], 'a link that was cut short starts fresh');
  assert.deepEqual(visit({}, '#help').shown, []);
});

test('moved_to is a whole address or empty', () => {
  const read = (v) => parseConfig(`[server]\nmoved_to = ${v}`).config.server.moved_to;
  assert.equal(read(''), ''); assert.equal(read('https://play.example.com/ ; since Monday'), 'https://play.example.com');
  for (const v of ['play.example.com', 'ftp://play.example.com', 'https://me:secret@play.example.com', 'javascript:alert(1)']) assert.throws(() => read(v), /line 2: moved_to must be a whole address/);
});

test('the old address shows the way; the new one, the own computer and the home network do not', () => {
  const at = page.indexOf('\n  _moved(to) {'), body = page.slice(at, page.indexOf('\n  }\n', at) + 4);
  assert.ok(at > 0);
  const said = (host, to = 'https://new.example.com', server = 'here') => {
    let shown = null; const go = {}, location = { host, hostname: host.replace(/:\d+$/, ''), href: '' };
    const p = { querySelector: () => go }, box = { querySelector: (q) => (q === '.where' ? { after: (e) => { shown = e; } } : null) };
    const { _moved } = vm.runInNewContext(`({ ${body} })`, { URL, window: { __LL_ONLINE: { server, carry: () => '#ll-take=x' } }, location, document: { createElement: () => p }, esc: (s) => s });
    _moved.call({ box }, to); if (shown) go.onclick(); return shown && [p.innerHTML.includes('new.example.com'), location.href];
  };
  assert.deepEqual(said('old.example.com'), [true, 'https://new.example.com/#ll-take=x']);
  for (const h of ['new.example.com', 'localhost:7171', '127.0.0.1:7171', '192.168.1.20:7171', '10.0.0.4', '172.20.0.2']) assert.equal(said(h), null, h);
  assert.equal(said('old.example.com', undefined, 'play.elsewhere.com'), null, 'a page from another site (?server=) has nothing to move');
  assert.equal(said('old.example.com', ''), null); assert.equal(said('old.example.com', 'javascript:alert(1)'), null);
});
