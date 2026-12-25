// Xbox-style controllers. Same stick curves as It's Just a Dream; buttons follow the design brief.
export const now = { on: false, used: false, mx: 0, my: 0, lx: 0, ly: 0, rumbleOn: true, held: {}, hit: {} };
const MAP = { use: 0, back: 1, crouch: 1, use2: 2, connect: 4, inspect: 6, grab: 7, journal: 8, menu: 9, run: 10, torch: 12, up: 12, down: 13, left: 14, right: 15 };
let prev = {}, cb = () => {}, pad = null, idx = -1, rep = 0; export const onChange = f => { cb = f; };
const curve = (x, y, dead) => { const l = Math.hypot(x, y); if (l < dead) return [0, 0, 0]; return [x / l, y / l, Math.min(1, (l - dead) / (.95 - dead))]; };
function find() { let L; try { L = [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected); } catch { return null; } return L.find(p => p.index !== idx && p.buttons.some(b => b.pressed)) || L.find(p => p.index === idx) || L.find(p => p.mapping === 'standard') || L[0] || null; }
export function poll(dt) {
  pad = find(); now.hit = {}; if (pad) idx = pad.index; if (!!pad !== now.on) { now.on = !!pad; prev = {}; if (!pad) Object.assign(now, { used: false, mx: 0, my: 0, lx: 0, ly: 0, held: {} }); cb(now.on); } if (!pad) return now;
  const b = i => !!pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > .4), a = i => pad.axes[i] || 0; let [x, y, m] = curve(a(0), a(1), .2); now.mx = x * m; now.my = y * m; const [u, v, w] = curve(a(2), a(3), .14); now.lx = u * w * w; now.ly = v * w * w;
  const h = {}; for (const k in MAP) h[k] = b(MAP[k]); h.up ||= a(1) < -.6; h.down ||= a(1) > .6; h.left ||= a(0) < -.6; h.right ||= a(0) > .6; rep = h.up || h.down || h.left || h.right ? rep + dt : 0; const again = rep > .45; if (again) rep -= .1;
  for (const k in h) now.hit[k] = h[k] && (!prev[k] || (again && ['up', 'down', 'left', 'right'].includes(k))); prev = h; now.held = h; if (m || w || Object.values(h).some(Boolean)) now.used = true; return now;
}
export function rumble(s, w, ms) { if (!now.rumbleOn || !now.used || !pad) return; try { pad.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, s), weakMagnitude: Math.min(1, w) })?.catch?.(() => {}); } catch {} }
for (const e of ['mousemove', 'keydown', 'touchstart']) addEventListener(e, () => { now.used = false; }, { passive: true });
