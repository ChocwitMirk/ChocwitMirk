// Hallway E, the first time. It starts as a hallway. Every step down it is a little darker, and a little redder, and somebody is crying at the end.
import { CS } from './world.js';
const m = c => c * CS, mixc = (a, b, k) => a.map((q, i) => q + (b[i] - q) * k);
function shout(t, calm) { const e = document.createElement('div'); e.textContent = t; e.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font:min(34vw,250px)/1 Reenie,cursive;color:#ff2a17;text-shadow:0 0 34px #a00000,0 0 5px #300;pointer-events:none;z-index:5'; document.body.append(e); if (!calm) e.animate([0, 1, 2, 3, 4, 5].map(i => ({ transform: `translate(${[0, -9, 7, -5, 9, 0][i]}px,${[0, 6, -8, 7, -4, 0][i]}px) scale(${1 + i * .02})` })), { duration: 260, iterations: 9 }); e.animate([{ opacity: 1 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 2300, fill: 'forwards' }); setTimeout(() => e.remove(), 2350); return e; }
export function wing(X, T) {
  const { S, A, P, G, Z, R, U } = X, { think, first, letter } = T, far = [m(2), 1.1, m(28.4)], c0 = [.92, .88, .74], c1 = [.95, .13, .06]; let t = 0, on = 0, k = 0, front = m(31), last = 0, dark = 0, step = 0, beat = 1, sob = 0, exit = 0;
  A.mix({ room: .07, buzz: .06, drone: .05, high: 0, breath: 0, static: 0 }, 2); letter(S, 'E', [m(2), 2.45, m(2) + .09], 0); S.lampK = [1, 1, 1, 1]; S.dOut.locked = true; S.dOut.msg = 'It\'s locked.'; S.deep = () => k; X.after(.05, () => X.prepare(32));
  S.dIn.onTry = () => { // the same door, and it opens on the inside of her wardrobe. Nothing shuts in between
    if (!on) { X.say(k < .15 ? 'I only just got here.' : 'It\'s stuck.', 2.5); A.play('locked', [S.dIn.cx, 1, S.dIn.cz]); return true; } if (S.gone) return true; S.gone = 1; S.dIn.want = 1; S.dIn.speed = 6; A.clip('open', [S.dIn.cx, 1, S.dIn.cz], 1); P.lock = 1; X.setMode('leave'); exit = .001; return true; };
  S.move = dt => { if (!exit) return; exit += dt; const a = Math.atan2(-(S.dIn.cx - P.x), -(S.dIn.cz - .5 - P.z)); P.yaw += Math.atan2(Math.sin(a - P.yaw), Math.cos(a - P.yaw)) * Math.min(1, dt * 12); P.pitch *= 1 - Math.min(1, dt * 8); if (exit > .16) { P.x += (S.dIn.cx - P.x) * Math.min(1, dt * 7); P.z = Math.max(S.dIn.cz - .25, P.z - 3 * dt); } if (exit > .3) G.blackTo = 1; if (P.z < S.dIn.cz + .12 || exit > .9) { exit = 0; G.black = G.blackTo = 1; A.hush?.(5); S.move = null; X.after(.03, () => { X.setMode('play'); X.next(); }); } };
  const scream = v => { A.play('scream', far, v); last = R(.75, 1.15); };
  S.slip = dt => {
    if (X.mode !== 'play') return; t += dt;
    k = Math.max(k, Math.min(1, (P.z - m(4)) / (m(19) - m(4)))); const e = k * k * (3 - 2 * k), dim = 1 - .5 * e; U.uLampCol.value.setRGB(...mixc(c0, c1, on ? 1 : e));
    if (k > .62) { if ((sob -= dt) < 0 && !on) { sob = 8; A.play('sob', far, .35 + .6 * k, 9); } } // before that it is only somebody behind a door
    if (k > .38 || on) { if ((beat -= dt) < 0) { beat = on ? .42 : 1.05 - .5 * k; A.play('heart', on ? 3.6 : .5 + 4.2 * k * k); X.Pad.rumble(.2 + .6 * k, 0, 110); X.fx({ beat: .25 + .5 * k, red: .16 * e, echo: .14 * k }, 1); } }
    if (!on) {
      const f = Math.sin(t * 31) > .2 && Math.sin(t * 1.7) > .93 ? .45 : 1; S.lampK = [dim, dim * (X.opt.calm ? 1 : f), dim * .92, dim * .7]; A.mix({ drone: .05 + .22 * k, high: .05 * e, room: .07 * (1 - k) }, 1);
      if (first(X, 'cry', k > .16)) X.after(.6, () => think(X, 'Somebody\'s|crying.', { far: 2.2 })); if (first(X, 'sorry', k > .74)) think(X, 'Maybe I shouldn\'t|have come here.', { far: 2.3 });
      if (k >= 1) { on = 1; t = 0; A.hush?.(2.0); G.quiet = 1; A.clip('rise', null, 1.15, { wet: .15 }) || (t = 1.1); X.fx({ red: .3, beat: .6 }, 1.5); } return;
    }
    if (t < 1.66) { const q = Math.min(1, t / 1.5); S.lampK = [.5 * (1 - q), .5 * (1 - q), .5 * (1 - q * .8), .4 * (1 - q * .5)]; return; } // everything draws in
    if (first(X, 'scream', true)) { scream(1.1); A.play('screech', far); A.play('sting', 1); A.play('gasp', .9); X.scare(1); G.shake = X.opt.calm ? .15 : 1; X.Pad.rumble(1, 1, 900); Z.tear(.3, .7, .4); A.play('off'); front = m(27.5); A.mix({ drone: .34, high: .09, buzz: .12, room: 0 }, .3); A.play('tension'); X.after(.3, () => { S.shout = shout('RUN!', X.opt.calm); }); S.rooms.forEach((d, i) => X.after(.2 + i * .13, () => { d.shake = 1.4; A.play('bang', [d.cx, 1.1, d.cz], 5); })); return; }
    S.puff = 1; if ((last -= dt) < 0) { scream(R(.75, 1.15)); if (Math.random() < .5) { const d = S.rooms[Math.random() * 12 | 0]; d.shake = 1; A.play('bang', [d.cx, 1.1, d.cz], 4); } }
    // the lights go out behind you, a little slower than you can run
    front -= dt * (P.z < front - 5 ? 4.2 : 2.15); S.lampK = [front < m(3) ? 0 : .75, front < m(9) ? 0 : .7, front < m(17) ? 0 : .6, 0]; for (const [q, z] of [['o2', 17], ['o1', 9], ['o0', 3]]) if (first(X, q, front < m(z))) A.play('off');
    if ((step -= dt) < 0) { step = .27; A.play('slap', [P.x, .1, Math.min(m(27), Math.max(front, P.z + 2.2))]); } G.shake = Math.max(G.shake || 0, X.opt.calm ? 0 : .10);
    if (front < P.z) { if ((dark += dt) > 3.2) { X.grabbed(P.x, P.z + .8, 1.4); } } else dark = 0;
  };
}
