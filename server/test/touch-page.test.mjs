// L59: on a phone. What can be checked without a screen: the texts name what you tap, and all that a key does while building
// has a button. How it looks was tried in the real page (handoff/L59.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAME_PAGE, loadGameModules } from '../shared/game-modules.mjs';

const page = readFileSync(GAME_PAGE, 'utf8'), { Build, buildGuide } = loadGameModules().modules['app/game/build.js'];

test('the building guide names buttons by touch, and your keys otherwise', () => {
  const touch = buildGuide(null), keys = buildGuide((a) => `[${a}]`);
  assert.doesNotMatch(touch, /<kbd>|undefined|null|controller|on touch/);
  for (const b of ['🔨', '🖼️ Decor', '⟲', 'Place', 'Remove', 'tap Repair']) assert.ok(touch.includes(b), b);
  for (const a of ['build', 'buildTier', 'buildRotL', 'buildRotR', 'attack', 'buildDemolish', 'talk']) assert.ok(keys.includes(`[${a}]`), a);
  assert.match(keys, /press <kbd>R<\/kbd>/);
});

test('a worn piece can be repaired by touch, and it says so when you aim at nothing', () => {
  assert.match(page, /<button class="fix">/);
  assert.match(page, /closest\('\.fix'\)\) \{ this\.repair\(\); return; \}/);
  const said = [], b = Object.assign(Object.create(Build.prototype), { aimed: () => null, toast: (t) => said.push(t) });
  b.repair(); b.gDown();
  assert.deepEqual(said, ['Aim at one of your pieces to repair it', 'Aim at one of your pieces']);
});

test('a long report keeps its title and OK in view: only what is between them scrolls', () => {
  const at = page.indexOf('function showReport('), src = page.slice(at, page.indexOf('\nfunction closeReport', at));
  assert.match(src, /<h3>.*<div class="rep-all"><table>.*<\/table>.*<\/div><button id="rep-ok">/);
  assert.match(page, /#ll-report \.rep-all \{[^}]*overflow-y: auto/);
});

// ---------- L66: an evening on a phone
const el = () => {
  const on = new Map();
  return { style: {}, classList: { add() {}, remove() {}, toggle() {} }, setPointerCapture() {}, addEventListener: (t, f) => on.set(t, [...(on.get(t) || []), f]),
    fire: (t, e = {}) => (on.get(t) || []).forEach((f) => f({ preventDefault() {}, stopPropagation() {}, pointerId: 1, clientX: 0, clientY: 0, ...e })) };
};

test('a tap on Spell, Heal or Rune casts, and held it opens the wheel without casting', () => {
  const from = page.indexOf('const WHEEL_HOLD = '), code = page.slice(from, page.indexOf('\nconst isTouchDevice', from)), timers = [];
  const parts = new Map(), part = (id) => parts.get(id) || parts.set(id, el()).get(id), window = Object.assign(el(), { innerWidth: 390 }), input = { latched: {} }, opened = [];
  const Touch = vm.runInNewContext(`${code}\nTouchControls`, { window, document: {}, Math, Set, setTimeout: (f) => timers.push(f), clearTimeout: (n) => { timers[n - 1] = null; } });
  const touch = new Touch({ querySelector: part }, input);
  touch.onWheel = (b) => opened.push(b); touch.onPet = () => opened.push('pets');
  for (const b of ['spell', 'heal', 'rune']) {
    part('#t-' + b).fire('pointerdown'); assert.equal(input.latched[b], undefined, 'not before you let go');
    part('#t-' + b).fire('pointerup'); assert.equal(input.latched[b], true); assert.equal(timers.at(-1), null);
    delete input.latched[b];
    part('#t-' + b).fire('pointerdown'); timers.at(-1)(); part('#t-' + b).fire('pointerup');
    assert.equal(opened.at(-1), b); assert.equal(input.latched[b], undefined, 'choosing one casts nothing');
  }
  part('#t-pet').fire('pointerdown'); assert.equal(opened.at(-1), 'pets');
  part('#t-block').fire('pointerdown'); assert.equal(touch.hold.has('block'), true);
  window.fire('pointerup'); assert.equal(touch.hold.size, 0);
});

test('the game\'s messages wait until you are in the game, the settings\' own don\'t', () => {
  const from = page.indexOf('  toast(msg, secs = 2) {'), code = page.slice(from, page.indexOf('\n  }\n', from) + 4), menu = { hidden: true }, window = { __homeOpen: true };
  const H = vm.runInNewContext(`(class { ${code} })`, { window, document: { getElementById: () => menu }, performance, setTimeout() {}, clearTimeout() {} });
  const say = (m) => { const h = new H(), t = { hidden: true, classList: { add() {}, remove() {} } }; h.el = { toast: t }; h.toast(m); return !t.hidden; };
  assert.equal(say('No clothes yet!'), false);
  menu.hidden = false; assert.equal(say('Saved.'), true);
  menu.hidden = true; window.__homeOpen = false; assert.equal(say('No clothes yet!'), true);
});

test('two fingers can\'t zoom the page on a phone, where the game couldn\'t zoom back', () => {
  assert.match(page, /body\.touch \{ touch-action: pan-x pan-y; \}/);
});

// ---------- L69
test('the online forms keep above the keyboard, and "Tap to chat" keeps away from the left thumb', () => {
  const from = page.indexOf('  _fit(root, vv) {'), code = page.slice(from, page.indexOf('\n  }\n', from) + 4), vars = {}, cls = {}, shown = [];
  const field = { tagName: 'INPUT', scrollIntoView: () => shown.push(1) }, root = { style: { setProperty: (k, v) => { vars[k] = v; } }, classList: { toggle: (k, on) => { cls[k] = on; } } };
  const form = vm.runInNewContext(`new (class { ${code} })`, { document: { activeElement: field }, Math }); form.box = { contains: (e) => e === field };
  for (const [width, height, flat, tight] of [[750, 342, true, false], [750, 170, true, true], [390, 664, false, false], [390, 330, false, true]]) {
    form._fit(root, { width, height, offsetTop: 40 });
    assert.deepEqual([vars['--see'], vars['--see-top'], cls.flat, cls.tight], [height + 'px', '40px', flat, tight], `${width}x${height}`);
  }
  assert.equal(shown.length, 4, 'the field you type in stays in sight');
  const badge = page.match(/@media \(max-width: 620px\) and \(orientation: portrait\) \{[^]*?body\.touch #netbadge \{([^}]*)\}/)[1];
  assert.match(badge, /top:/); assert.doesNotMatch(badge, /bottom:/);
});

test('H10: on a phone the quest box, chat line and party stand below the Training bar', () => {
  const top = (from, what) => { const at = page.indexOf(from); assert.ok(at >= 0, from); const m = new RegExp(what + ' \\{[^}]*top: calc\\(env\\(safe-area-inset-top, 0px\\) \\+ (\\d+)px\\)').exec(page.slice(at)); assert.ok(m, what); return +m[1]; };
  // the bars are 20 + 5 + 20 + 5 + 17 high: they start at 58 upright and at 10 sideways
  const upright = '@media (max-width: 620px) and (orientation: portrait) {\n  body.touch #vitals';
  for (const w of ['body\\.touch #quest-hud', 'body\\.touch #netchat\\.open', 'body\\.touch #netbadge']) {
    if (w.includes('netbadge')) { assert.match(page.replace(/\r/g, ''), /body\.touch #netbadge \{ position: fixed;[^}]*top: calc\(env\(safe-area-inset-top, 0px\) \+ 131px\)/); continue; }
    assert.ok(top(page.includes(upright) ? upright : upright.replace('\n', '\r\n'), w) >= 125, w);
  }
  assert.ok(top('@media (max-width: 620px) and (orientation: portrait) { body.touch #party-hud', 'body\\.touch #party-hud') >= 125);
  assert.ok(top('@media (max-height: 480px) and (orientation: landscape) { body.touch #party-hud', 'body\\.touch #party-hud') >= 77);
  assert.match(page, /touchUi\(\) \? 'Tap a star to see what it does/);
});

test('M16: building by touch: ⟲ ⟳ turn furniture as well as walls, and Decor stands still beside the material', () => {
  const from = page.indexOf("if ((k === 'l' || k === 'r') && this.decorOn)"), code = page.slice(from, page.indexOf('else if (k === \'place\')', from));
  assert.ok(from > 0);
  const turn = new Function('k', code), b = { decorOn: false, rot: 0 }, tap = (...ks) => { for (const k of ks) turn.call(b, k); return [b.rot, b.drot]; };
  assert.deepEqual(tap('r', 'r', 'l', 'l', 'l'), [3, undefined], 'a wall by a quarter');
  b.decorOn = true;
  assert.deepEqual(tap('r', 'r'), [3, 2], 'a chair by an eighth, and the wall stays as it was');
  assert.deepEqual(tap('l', 'l', 'l'), [3, 7]);
  // the tab is not in the row you swipe along, and the quest box doesn't take the finger that turns the view
  assert.match(page, /<div class="mid"><span class="tab"><\/span><span class="tier">/);
  assert.match(page, /row = touch \? '' : tab;/);
  assert.match(page, /body\.touch\.building #quest-hud \{ display: none; \}/);
});

test('F175: a quick tap on Slash strikes once, also when it began and ended between two frames', () => {
  const from = page.indexOf("  } else if (input.device === 'touch' || (input.device === 'gamepad' && padLayout().holdHeavy))"), to = page.indexOf('  } else {\n    atkHold = -1;', from);
  assert.ok(from > 0 && to > from);
  const code = page.slice(page.indexOf('\n', from), to), struck = [], ctx = vm.createContext({ M() {}, wheel: { isOpen: false }, HEAVY_HOLD: 0.35, atkHold: -1, atkFired: false, attackPress: (k) => struck.push(k), real: 1 / 60 });
  const frame = (tapped, held) => { Object.assign(ctx, { f: { attackHeld: held }, input: { takeUiEdge: () => tapped } }); vm.runInContext(`{${code}}`, ctx); return struck.splice(0); };
  assert.deepEqual(frame(true, false), ['L'], 'down and up between two frames');
  assert.deepEqual(frame(false, false), []);
  assert.deepEqual([frame(true, true), frame(false, true), frame(false, false), frame(false, false)].flat(), ['L'], 'a slower tap: once');
  assert.deepEqual([frame(true, true), ...Array.from({ length: 30 }, () => frame(false, true)), frame(false, false)].flat(), ['H'], 'held: one heavy attack');
  ctx.wheel.isOpen = true; assert.deepEqual(frame(true, false), [], 'not while the wheel is open');
});

test('F175: the body of somebody without a class is not a Knight, and nothing is pinged before you are in the game', () => {
  assert.match(page, /CORPSE_TYPE\[state\.outfit\] \|\| 'Adventurer Human'/);
  assert.match(page, /CT\['Adventurer Human'\] = \{ \.\.\.CT\['Adventurer Knight'\], puppet: 'none' \}/);
  assert.match(page, /const src = !hud\.started \? '' : pad \?/);
});

// ---------- L207: thumbs only
test('by touch, a button that has just come under your thumb does not take the tap', () => {
  const from = page.indexOf('function steadyThumb('), code = page.slice(from, page.indexOf('\n}\n', from) + 3), steadyThumb = vm.runInNewContext(`${code}\nsteadyThumb`, { performance });
  let t = 1000, rows = [], done = [];
  const button = (y, name) => ({ dataset: { a: name }, title: '', getBoundingClientRect: () => ({ left: 0, right: 300, top: y, bottom: y + 44 }), closest(q) { return q === 'button' ? this : null; } });
  const ui = { el: Object.assign(el(), { querySelectorAll: () => rows }), show(...names) { this.next = names; this.render(); }, render() { rows = this.next.map((n, i) => button(i * 52, n)); } };
  steadyThumb(ui, () => t);
  const tap = (y, pointerType = 'touch') => {
    const target = rows.find((b) => { const r = b.getBoundingClientRect(); return y >= r.top && y < r.bottom; }); let stopped = false;
    ui.el.fire('pointerdown', { target, pointerType, clientX: 20, clientY: y });
    ui.el.fire('click', { target, stopImmediatePropagation: () => { stopped = true; } });
    if (!stopped) done.push(target.dataset.a);
    return done.splice(0)[0];
  };
  ui.show('invite Cid', 'leave'); t += 1000;
  assert.equal(tap(60), 'leave');
  ui.show('leave'); t += 100;                                   // Cid has gone, "Leave" slid up to where "Invite" was
  assert.equal(tap(10), undefined, 'the thumb was on its way to Invite');
  assert.equal(tap(10, 'mouse'), 'leave', 'a mouse is as it was');
  t += 400; assert.equal(tap(10), 'leave', 'and a moment later it works');
  ui.show('leave'); t += 60; assert.equal(tap(10), 'leave', 'drawn again in the same place: tap as fast as you like');
  ui.show('shop'); t += 60; ui.show('buy'); t += 60; ui.show('buy'); t += 60;
  assert.equal(tap(10), undefined, 'drawn several times: what counts is what you saw a moment ago');
  assert.match(page, /\nsteadyThumb\(npcs\); steadyThumb\(invUI\);\n/);
});
