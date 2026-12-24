// The coach bar. Outside the tutorial it always names one useful thing to do next, with an arrow
// that can be hidden. In tutorial mode it teaches step by step.
//
// Tutorial mode. A coach at the top of the screen gives one instruction at a time, a gold arrow
// points the way, and the button to press glows. It only watches the game and never changes the
// rules, so it can be switched on or off at any moment, in any case.
import { $, store } from './ui.js';

const BY = { // the same instruction for each kind of control
  walk: { touch: 'Put your left thumb on the lower left of the screen and slide it to walk.', keyboard: 'Hold W, A, S or D to walk. The arrow keys work too.', pad: 'Push the left stick to walk.' },
  turn: { touch: 'Now drag on the right side of the screen to turn the view.', keyboard: 'Now press Q or R, or drag with the mouse, to turn the view.', pad: 'Now push the right stick to turn the view.' },
  use: { touch: 'Tap the gold button', keyboard: 'Press E', pad: 'Press A' },
};
export function createTutorial(G, ui, view) {
  const T = { on: store.get('tutorial', false), at: 0, walked: 0, turned: 0 };
  const say = k => BY[k][G.input.device] || BY[k].touch, clues = () => [...G.clues.values()];
  const asked = id => ['alibi', 'seen', 'gossip', 'about'].filter(t => G.clues.has(`ask:${id}:${t}`)).length;
  // The closest on foot. The choice is kept until it is dealt with, so the arrow never changes its mind halfway.
  let goal = null;
  const nearest = list => { const l = list.filter(Boolean); if (l.some(o => o.id === goal?.id)) return goal; const len = new Map(l.map(o => [o, view.distance(o)])); return goal = l.sort((a, b) => len.get(a) - len.get(b))[0] || null; };
  const unfound = () => view.markers().filter(m => !G.clues.has(m.id)), untalked = () => view.npcs().filter(n => !asked(n.id));
  const goTo = (o, far, near) => view.nearby() === o ? { text: near, press: '#interact' } : { text: far, go: o };
  // done(): finished? show(): { text, press: selector to glow, go: place to point at }
  const steps = [
    { done: () => T.walked > 2, show: () => ({ text: say('walk') }) },
    { done: () => T.turned > 0.15, show: () => ({ text: say('turn') }) },
    { done: () => clues().some(c => c.kind === 'evidence'), show: () => goTo(nearest(unfound()), 'Follow the gold arrow to your first clue.', `${say('use')} to look at the clue.`) },
    { done: () => clues().some(c => c.detail), show: () => ui.open === 'clue' || ui.open === 'log' ? { text: 'Choose Look closer. It often tells you more.', press: '#exam,[data-exam]' } : { text: 'Open Clues, then choose Look closer on the clue you found.', press: '#evidence' } },
    { done: () => G.case.suspects.some(s => asked(s.id)), show: () => ui.talk ? { text: 'Choose a question to ask.', press: '[data-topic]' } : ui.open ? { text: 'Close this window to go and meet a suspect.', press: '#go,.close' } : goTo(nearest(view.npcs()), 'Follow the gold arrow to a suspect.', `${say('use')} to talk.`) },
    { done: () => G.case.suspects.some(s => asked(s.id) === 4), show: () => ui.talk ? { text: 'Ask all four questions. A tick marks the ones you have asked.', press: '[data-topic]:not(.done)' } : { text: 'Go back to the suspect and ask all four questions.', go: nearest(view.npcs().filter(n => asked(n.id))) } },
    { done: () => G.shown > 0, show: () => ui.talk ? { text: 'Now show them a clue. Watch how they react.', press: '[data-show]' } : { text: 'Talk to a suspect again and show them a clue.', go: nearest(view.npcs()) } },
    { done: () => ui.open === 'log' && ui.tab === 'alibis', show: () => ui.open === 'log' ? { text: 'Choose Alibis. It lists where everyone says they were.', press: '[data-tab="alibis"]' } : ui.open ? { text: 'Good. Close this window.', press: '.close' } : { text: 'Open Clues to see everything you have learned.', press: '#evidence' } },
    { done: () => G.nb.pages.some(p => p.text || p.strokes.length || p.labels.length || p.photos.length), show: () => ui.open === 'notebook' ? { text: 'Write or draw anything you like. Only you can see it, unless a rival peeks.', press: '[data-tool="pen"]' } : ui.open ? { text: 'If two people cannot both be right, one is lying. Close this window.', press: '.close' } : { text: 'Open your Notebook and make a note.', press: '#notebook' } },
    { done: () => T.sawTricks, show: () => ui.open ? { text: 'Close this window.', press: '.close' } : { text: 'Open Tricks. These cards help you or slow down rivals.', press: '#tricks' } },
    { done: () => G.found >= G.case.total, show: () => { if (ui.open === 'tricks') return { text: 'You earn a card for every three finds. Close this window.', press: '.close' }; if (ui.talk && !asked(ui.talk)) return { text: 'Choose a question to ask.', press: '[data-topic]' }; if (ui.open) return { text: 'Close this window when you have finished reading.', press: '#go,.close' }; const o = nearest([...unfound(), ...untalked()]); return { ...goTo(o, `Follow the arrow to find every clue and meet every suspect. ${G.case.total - G.found} to go.`, `${say('use')}. ${G.case.total - G.found} to go.`) }; } },
    { done: () => !!G.solved, show: () => ui.open === 'accuse' ? { text: 'Choose who did it, what they used, where, and why. Your clues hold all four answers.' } : ui.open ? { text: 'Close this window when you have finished reading.', press: '.close' } : { text: 'You have everything you need. Read your Clues again, then open Accuse.', press: '#accuse' } },
  ];
  // The next useful thing to do. It uses only what this player can already see on their own map.
  const free = o => !G.locks.has(o.room || o.name) && !((G.refused.get(o.id) || 0) > G.time);
  const next = () => {
    if (G.solved) return { text: 'Case closed. Open Menu when you want to leave.' };
    if (['suspect', 'weapon', 'room', 'motive'].every(k => G.ready[k])) return { text: 'You have enough clues! Open Accuse and answer the four questions.', press: '#accuse' };
    const o = nearest([...unfound(), ...view.plants().filter(p => !G.clues.has(p.id)), ...view.npcs().filter(n => asked(n.id) < 4)].filter(o => view.known(o.room) && free(o)).concat(view.unseen().filter(free)));
    if (!o) return { text: 'Read your clues again, then open Accuse.', press: '#evidence' };
    if (o.kind === 'room') return { text: `Search the ${o.name}.`, go: o };
    if (o.kind === 'talk') return goTo(o, asked(o.id) ? `Ask ${o.name} the rest of your questions.` : `Question ${o.name} in the ${o.room}.`, `${say('use')} to talk to ${o.name}.`);
    return goTo(o, `Look at the clue in the ${o.room}.`, `${say('use')} to look at the clue.`);
  };
  const el = $('#coach'), text = $('#coachText'), count = $('#coachStep'), skip = $('#coachSkip'); let lit = [], last = '';
  const size = () => document.documentElement.style.setProperty('--coach', el.hidden ? '0px' : `${Math.ceil(el.offsetHeight) + 10}px`); new ResizeObserver(size).observe(el);
  const glow = sel => { const want = sel ? [...document.querySelectorAll(sel)].filter(e => !e.disabled) : []; for (const e of lit) if (!want.includes(e)) e.classList.remove('glow'); for (const e of want) if (!e.classList.contains('glow')) e.classList.add('glow'); lit = want; };
  T.set = (on, quiet) => { T.on = on; store.set('tutorial', on); if (!on && !quiet) ui.toast('Tutorial off. You can turn it on again in the menu.'); T.update(); };
  T.restart = () => { T.at = 0; T.walked = T.turned = 0; T.sawTricks = false; last = ''; goal = null; T.update(); };
  skip.onclick = () => { if (T.at >= steps.length) T.set(false, true); else { T.at++; last = ''; T.update(); } }; $('#coachOff').onclick = () => { if (T.on) T.set(false); else { store.set('arrow', !store.get('arrow', true)); T.update(); } };
  T.update = () => {
    const show = G.case && !ui.titleOpen && !ui.peeking && (T.on ? ui.open !== 'intro' : !ui.open); if (el.hidden === !!show) { el.hidden = !show; size(); } if (!show) { glow(null); G.guide = null; return; }
    if (el.classList.contains('plain') === T.on) { el.classList.toggle('plain', !T.on); goal = null; last = ''; }
    if (!T.on) {
      const s = next(), arrow = store.get('arrow', true); if (s.text !== last) { text.textContent = last = s.text; count.textContent = 'Next'; } skip.hidden = true; $('#coachOff').hidden = !s.go; $('#coachOff').textContent = arrow ? 'Hide arrow' : 'Show arrow'; G.guide = arrow && s.go || null; glow(s.press); return;
    }
    skip.hidden = false; $('#coachOff').textContent = 'Turn off';
    if (ui.open === 'tricks') T.sawTricks = true;
    while (T.at < steps.length && steps[T.at].done()) T.at++;
    const end = T.at >= steps.length, s = end ? { text: G.solved ? 'You did it! That is the whole game. Try a random mystery next.' : 'That is every lesson. Good luck, detective.' } : steps[T.at].show();
    if (s.text !== last) { text.textContent = last = s.text; count.textContent = end ? 'Tutorial complete' : `Step ${T.at + 1} of ${steps.length}`; skip.textContent = end ? 'Finish' : 'Skip step'; $('#coachOff').hidden = end; }
    G.guide = ui.open ? null : s.go || null; glow(s.press);
  };
  return T;
}
