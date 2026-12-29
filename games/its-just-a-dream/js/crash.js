// The controls stop belonging to you, and then the game itself falls over. Nothing real is touched: it is a picture of a crash, drawn by the game, and it puts everything back.
const FILES = ['marigold/hallway_a', 'marigold/hallway_b', 'marigold/day_room/telly', 'marigold/day_room/mrs_adler', 'marigold/christmas', 'nana/glasses', 'nana/teeth', 'nana/hair', 'nana/smile', 'nana/humming', 'nana/face', 'you/bedroom', 'you/way_home', 'you/first_day_of_school', 'you/what_she_smelled_like', 'you/name'];
export function crash(X, o = {}) {
  X.A.pack?.(8); const { Z, A, S, G, P, R, after } = X, D = document, calm = X.opt.calm; let t = 0, box = null, dead = false; if (Z.ctl) return;
  const stage = () => t < 3.4 ? 0 : t < 6.6 ? 1 : 2, junk = '#%&/\\|?!<>*@', garble = s => [...s].map(c => c !== ' ' && Math.random() < .35 ? junk[Math.random() * junk.length | 0] : c).join('');
  Z.ctl = {
    look: (a, b) => stage() === 0 ? [-a, -b] : stage() === 1 ? [b, a] : [-a * 1.6, b * .4], move: (x, z) => stage() === 0 ? [-x, -z] : stage() === 1 ? [z, x] : [Math.sin(X.T * 2.3) * .7 - x * .3, .75 - z * .5],
    hint: () => t > 1.2 ? garble(['Press E to wake up', 'Press E to wake up', 'Press nothing', 'She is holding the other one'][Math.min(3, t / 2.5 | 0)]) : '',
    tick(dt) { t += dt; Z.base(Math.min(1, .15 + t * .09)); if (stage() === 2 && !calm) { P.yaw += Math.sin(X.T * 1.3) * dt * .9; P.tilt = .22 * Math.sin(X.T * 1.9); } },
  };
  Z.kill = () => { dead = true; Z.ctl = null; Z.kill = null; box?.remove(); box = null; };
  X.fx({ echo: .25, swirl: .12 }, 5); A.play('glitch', .5, 4); G.quiet = 1; after(.9, () => X.floatText('My feet are going|the wrong way.', P.x - Math.sin(P.yaw) * 1.8, 1.4, P.z - Math.cos(P.yaw) * 1.8)); after(3.4, () => Z.tear(.35, .8, .5)); after(6.6, () => Z.faces(['lady'], { v: .6 })); after(8.6, () => A.play('riser'));
  after(9.6, () => {
    if (dead) return; Z.ctl = null; Z.base(0); X.setMode('crash'); X.fx({ echo: 0, swirl: 0 }, .1); P.vx = P.vz = 0; P.tilt = 0; A.humStop(.02); A.hush(10.5); A.play('stuck', 1.1); Z.burst([{ t: .7, hold: 1, gl: 0 }, { t: .3, hold: 1, gl: .5 }], { force: 1, snd: false });
    after(.95, () => { if (dead) return; box = D.createElement('div'); box.id = 'crash'; box.setAttribute('aria-live', 'off'); box.innerHTML = '<div><b>The dream has stopped responding.</b><p>Something was left open, and something else came in through it. If this is the first time you have seen this screen, you are not awake yet. If you have seen this screen before, do not look round.</p><p>*** STOP: 0x000N4N4 &nbsp; HALLWAY_NOT_EMPTY</p><p id="cw"></p><pre id="cf"></pre><p id="cb"></p></div>'; D.body.append(box); A.play('switch'); });
    [0, 1, 2].forEach(i => after(1.15 + i * 2.75, () => { if (!dead) A.clip('warn', null, .5, { rate: 1 - i * .045, wet: .12 }); })); // the beep, three times, and a little lower each time
    const q = id => D.getElementById(id), W = 'deleting all files'; for (let i = 0; i <= W.length; i++) after(2.6 + i * .055, () => { if (q('cw')) { q('cw').textContent = W.slice(0, i) + (i < W.length ? '_' : ''); if (i % 2) A.play('tick', [P.x, 1.2, P.z]); } });
    const L = []; FILES.forEach((f, i) => after(4 + i * .24 - i * i * .0045, () => { if (!q('cf')) return; L.push(f.padEnd(30, '.') + ' deleted'); q('cf').textContent = L.slice(-8).join('\n'); const p = Math.round((i + 1) / FILES.length * 99), n = Math.round(p / 5); q('cb').textContent = '[' + '#'.repeat(n) + '-'.repeat(20 - n) + '] ' + p + '%'; A.play('tick', [P.x, 1.2, P.z]); }));
    after(7.7, () => { if (q('cf')) { L.push('nana'.padEnd(30, '.') + ' cannot delete:', '    she is still in use'); q('cf').textContent = L.slice(-8).join('\n'); A.play('whisper', [P.x + .4, 1.1, P.z]); } });
    after(9.3, () => { if (!box) return; box.classList.add('torn'); if (calm) box.classList.add('calm'); A.clip('glitchA', null, 1.1, { wet: .1 }) || A.play('glitch', .9, 9); }); after(9.75, () => { box?.remove(); box = null; Z.kill = null; X.setMode('play'); Z.faces(['daynurse', 'gown'], { force: 1, v: .9 }); X.lampsOut(1.1); G.shake = calm ? .1 : .5; G.quiet = 0; X.after(.5, () => { A.play('gasp', .8); X.scare(.7); }); o.back?.(); }); after(12.4, () => X.floatText('It put everything back.|Nearly everything.', P.x - Math.sin(P.yaw) * 1.8, 1.4, P.z - Math.cos(P.yaw) * 1.8));
  });
}
