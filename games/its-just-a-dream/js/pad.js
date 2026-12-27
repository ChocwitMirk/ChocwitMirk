// Xbox-style controllers through the browser's Gamepad API (standard mapping).
export const now = { on: false, used: false, mx: 0, my: 0, lx: 0, ly: 0, run: false, rumbleOn: true };
let prev = {}, cb = () => {}, blocked = false, rep = 0, pad = null, idx = -1;
export const onChange = f => { cb = f; };
const curve = (x, y, dead) => { const l = Math.hypot(x, y); if (l < dead) return [0, 0, 0]; const m = Math.min(1, (l - dead) / (.95 - dead)); return [x / l, y / l, m]; };
function find() {
  if (blocked || !navigator.getGamepads) return null; let list; try { list = [...navigator.getGamepads()].filter(p => p && p.connected); } catch { blocked = true; cb(false, true); return null; }
  // whichever controller was touched last wins
  const live = list.find(p => p.index !== idx && p.buttons.some(b => b.pressed)); return live || list.find(p => p.index === idx) || list.find(p => p.mapping === 'standard') || list[0] || null;
}
export function poll(dt) {
  pad = find(); const on = !!pad; for (const k of ['up', 'down', 'left', 'right', 'use', 'back', 'menu', 'lt', 'rt']) now[k] = false; if (pad) idx = pad.index;
  if (on !== now.on) { now.on = on; if (!on) Object.assign(now, { used: false, mx: 0, my: 0, lx: 0, ly: 0, run: false }); prev = {}; if (!blocked) cb(on, false); } if (!on) return now;
  const b = i => !!pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > .4), a = i => pad.axes[i] || 0;
  const [x, y, m] = curve(a(0), a(1), .2); now.mx = x * m; now.my = y * m; const [u, v, w] = curve(a(2), a(3), .14); now.lx = u * w * w; now.ly = v * w * w;
  now.run = b(6) || b(4) || b(10); const c = { use: b(0) || b(2) || b(7), lt: b(6) || b(4), rt: b(7) || b(5), back: b(1), menu: b(9), up: b(12) || a(1) < -.6, down: b(13) || a(1) > .6, left: b(14) || a(0) < -.6, right: b(15) || a(0) > .6 };
  rep = c.up || c.down || c.left || c.right ? rep + dt : 0; const again = rep > .45; if (again) rep -= .1; // hold to keep moving through a menu or slider
  for (const k in c) now[k] = c[k] && (!prev[k] || (again && ['up', 'down', 'left', 'right'].includes(k))); prev = c; if (m || w || now.run || Object.values(c).some(Boolean)) now.used = true; return now;
}
export function rumble(strong, weak, ms) { if (!now.rumbleOn || !now.used || !pad) return; try { pad.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.max(0, Math.min(1, strong)), weakMagnitude: weak })?.catch?.(() => {}); } catch {} }
for (const e of ['mousemove', 'keydown', 'touchstart']) addEventListener(e, () => { now.used = false; }, { passive: true });
