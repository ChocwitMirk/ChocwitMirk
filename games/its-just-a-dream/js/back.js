// The right size again, on the floor of Nana's room, in the middle of the night. There is only one way to go, and it is the way you came.
import { THREE, CS } from './world.js';
const m = c => c * CS;
export function back(X, T) {
  const { S, A, P, G } = X, { first, letter } = T, at = [m(23), 1.1, 3.6]; let t = 0, weep = null, wait = 3, gone = 0; A.pack?.(7); /* Hallway E is loaded in the dark between the two, not while you are crawling out */
  A.mix({ room: .14, buzz: .08, drone: .20, high: .03, breath: 0, static: 0 }, 2); G.flick = 1; G.torchOn = true; if (S.nurse) S.nurse.visible = false; for (const r of S.residents) r.stare = true;
  for (const d of S.doors) if (d !== S.roomDoor && d !== S.eL && d !== S.eR) { d.locked = true; d.msg = 'It\'s locked.'; d.onTry = null; } S.roomDoor.locked = false;
  // Hallway E is open a crack, and it is red in there
  letter(S, 'E', [27.52, 2.42, 3.6], -Math.PI / 2); { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.2), new THREE.MeshBasicMaterial({ color: 0x7a0a04 })); w.position.set(m(23) + .16, 1.1, 3.6); w.rotation.y = -Math.PI / 2; S.group.add(w); const l = new THREE.PointLight(0xff1a08, 3.2, 6, 1.7); l.position.set(m(23) - .35, 1.1, 3.6); S.group.add(l); }
  for (const d of [S.eL, S.eR]) { d.locked = false; d.speed = .4; d.want = d.open = .16; d.onTry = () => { if (gone) return true; gone = 1; S.eL.want = S.eR.want = 1; S.eL.speed = S.eR.speed = .75; A.clip('open', at, 1) || A.play('creak', at); weep?.stop?.(.1); A.play('gasp', .5); X.after(.9, () => { if (X.mode === 'play') X.way.veil('rush', { nx: 14, push: .7 }); }); return true; }; }
  const old = S.dispose; S.dispose = () => { weep?.stop?.(.1); old(); };
  X.after(3.9, () => X.floatText('I\'m big again.', 4.6, 1.3, 4.1)); X.after(8, () => X.inFront('I have to go back.'));
  S.slip = dt => { if (X.mode !== 'play') return; t += dt; const near = Math.max(0, Math.min(1, (P.x - 8) / 17)); if (!gone && (wait -= dt) < 0) { wait = 19; weep = A.clip('weep', [m(23) + 1.2, 1, 3.6], 3, { wet: .5, from: 7, dur: 15 }) || null; } if (first(X, 'nud', t > 45 && P.x < 20)) X.say('Hallway E. It\'s at the end of the hall.', 4);
    if (near > .3) { S.bt = (S.bt || 0) - dt; if (S.bt < 0) { S.bt = 1.15 - .5 * near; A.play('heart', .6 + 2.4 * near); X.Pad.rumble(.1 + .4 * near, 0, 100); X.fx({ beat: .4 * near, red: .08 * near, vein: .7 * near }, 1); } } };
}
