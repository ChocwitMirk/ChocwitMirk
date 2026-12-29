// F192: the messages at the top of the screen no longer wipe each other away before anybody can read them (Hud.toast in the page)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const page = fs.readFileSync(new URL('../../games/looting-legends-playtest/index.html', import.meta.url), 'utf8');

/** the page's own toast() with a clock of its own: say(text, secs), wait(secs), shown() -> the lines on the screen */
function screen(innerWidth = 1280) {
  const at = page.indexOf('  toast(msg, secs = 2) {'), code = page.slice(at, page.indexOf('\n  }\n', at) + 4); assert.ok(at > 0);
  let now = 0, timer = null, lines = [];
  const el = { hidden: true, classList: { add() {}, remove() {} }, set textContent(v) { lines = [v]; }, replaceChildren(...d) { lines = d.map((x) => x.textContent); } };
  const Hud = vm.runInNewContext(`(class { ${code} })`, { window: { innerWidth, innerHeight: 800 }, document: { hidden: false, createElement: () => ({}) }, performance: { now: () => now },
    setTimeout: (f, ms) => { timer = { f, at: now + ms }; return 1; }, clearTimeout: () => { timer = null; } });
  const hud = Object.assign(new Hud(), { el: { toast: el } });
  return { say: (m, s) => hud.toast(m, s), shown: () => (el.hidden ? [] : [...lines]),
    wait: (s) => { const end = now + s * 1000; while (timer && timer.at <= end) { const t = timer; timer = null; now = Math.max(now, t.at); t.f(); } now = end; } };
}
const SLAIN = 'Wolf slain (+36 exp) — walk over and loot it', LOOT = 'You loot 3 gold coins.', DROP = 'A green supply drop is falling 120 m to the south. Follow the green beam of light!', LEVEL = 'You advanced to level 11: +10 health, +15 mana.';

test('kills and loot no longer wipe away a supply drop', () => {
  const S = screen(); S.say(DROP, 4.5); S.wait(0.5); S.say(SLAIN, 1.4); assert.deepEqual(S.shown(), [DROP, SLAIN]);
  S.wait(0.6); S.say(LOOT, 2.4); assert.deepEqual(S.shown(), [DROP, LOOT], 'small talk takes the place of small talk');
  S.wait(2.6); assert.deepEqual(S.shown(), [DROP]); S.wait(1); assert.deepEqual(S.shown(), []);
});

test('an important message goes above the small talk, and two of them are both shown', () => {
  const S = screen(); S.say(LOOT, 2.4); S.say(LEVEL, 3); assert.deepEqual(S.shown(), [LEVEL, LOOT]);
  S.say(DROP, 4.5); assert.deepEqual(S.shown(), [LEVEL, DROP, LOOT]);
  S.wait(10); assert.deepEqual(S.shown(), []);
});

test('a full backpack is not small talk', () => {
  const S = screen(), full = LOOT + ' Your backpack is full — the rest is left.'; S.say(LOOT, 2.4); S.say(full, 5); assert.deepEqual(S.shown(), [full], 'online the same line grows'); S.say(SLAIN, 1.4); assert.deepEqual(S.shown(), [full, SLAIN]);
});

test('the same message with another number, and the end of a wait, still take its place', () => {
  const S = screen(); S.say('10 arrows left.', 1.4); S.say('9 arrows left.', 1.4); assert.deepEqual(S.shown(), ['9 arrows left.']);
  S.wait(5); S.say('Changing to Sorcerer…', 6); S.say('You are a Sorcerer again: level 9, magic level 2.', 2); assert.deepEqual(S.shown(), ['You are a Sorcerer again: level 9, magic level 2.']);
});

test('what you had time to read makes room, and there are never more than three and a line of small talk, two on a phone', () => {
  const S = screen(); S.say('Too far away.', 6); S.wait(2); S.say(LEVEL, 3); assert.deepEqual(S.shown(), [LEVEL]);
  for (const [w, n] of [[1280, 4], [390, 3]]) {
    const P = screen(w); P.say('Saved.', 1); P.say(LEVEL, 3); P.say(LOOT, 2); P.say(DROP, 4.5); P.say('Night falls.', 7);
    P.say('No arrows.', 2); const s = P.shown(); assert.equal(s.length, n); assert.equal(s.at(-1), LOOT); assert.ok(s.includes('No arrows.'), 'the newest is always there');
  }
});

test('on a phone a message stands clear of open windows and, on its side, of the buttons (F203)', () => {
  assert.match(page, /body\.touch:has\(:is\(#inv, #craft-bench\):not\(\[hidden\]\)\) #toast \{ top: auto; bottom:/);
  assert.match(page, /@media \(max-height: 480px\) and \(orientation: landscape\) \{[^\n]*\n  body\.touch:not\([^\n]*#toast \{[^\n]*left: max\(14px/);
  assert.match(page, /body\.touch #inv \.inv-x \{ position: sticky;/);
});

test('online on a phone nothing covers a button: chat, party and putting things down (F204)', () => {
  assert.match(page, /body\.touch #netchat:not\(\.open\) > div:first-child \{[^\n]*var\(--under\)[^\n]*var\(--over\)/, 'chat lines stay below the menu, also without a party');
  const small = page.match(/@media \(max-height: 345px\) and \(orientation: landscape\) \{ body\.touch #quest-hud \{[^}]*\}/)[0];
  assert.doesNotMatch(small, /left:/, 'the chat stands at the left');
  assert.match(page, /body\.touch \.inv-ask \.inv-opts\{grid-template-columns:repeat\(3,/, 'all amounts are in sight on its side');
  assert.match(page, /addEventListener\('resize', this\._askTurn = \(\) => this\.placeAsk\(\)\)/, 'you turn the phone with the box open');
  assert.match(page, /name === '--party-end'\) this\.d\.body\.style\.setProperty\(name, '0px'\)/, 'nothing keeps clear of a party you left');
});

test('what a friend puts down beside a campfire comes before cooking, if it fits in your backpack (F204)', () => {
  const l = page.split('\n').find((x) => x.includes("label: 'Cook at the campfire'"));
  assert.ok(l.indexOf('takeContext(o)') > 0 && l.indexOf('takeContext(o)') < l.indexOf('Cook at the campfire')); assert.match(l, /inv\.roomFor\(\[\[o\.item, o\.n \|\| 1\]\]\)/);
});

test('a switch of class says one clear line: what you are now, and its own level (F210)', () => {
  const src = page.match(/const youAreNow = [\s\S]*?\n[\s\S]*?; \};\n/)[0];
  const say = new Function('inv', 'OUTFITS', src + 'return youAreNow;')({ level: 12, L: { mlvl: 3 } }, [{ key: 'none', name: 'Human' }, { key: 'knight', name: 'Knight' }]);
  assert.equal(say('knight', false), 'You are a Knight again: level 12, magic level 3.');
  assert.equal(say('knight', true), 'You are a Knight now: level 12, magic level 3, all skills 10.');
  assert.equal(say('none', false), 'You are the human again: level 12, magic level 3.');
});
