// the start page: remembers the last address, and takes a controller (up, down, A)
const box = document.getElementById('server'), stops = [document.getElementById('alone'), box, document.querySelector('button')];
document.getElementById('say').textContent = new URLSearchParams(location.search).get('say') || '';
try { box.value = localStorage.getItem('server') || ''; } catch { /* storage off */ }
document.querySelector('form').addEventListener('submit', () => { try { localStorage.setItem('server', box.value.trim()); } catch { /* storage off */ } });
stops[box.value ? 2 : 0].focus();
let held = true;
(function look() {
  const p = [...navigator.getGamepads()].find(Boolean);
  if (p) {
    const on = (n) => !!p.buttons[n]?.pressed, y = p.axes[1] || 0, d = on(13) || y > 0.6 ? 1 : on(12) || y < -0.6 ? -1 : 0, a = on(0);
    if (!held && d) stops[(Math.max(0, stops.indexOf(document.activeElement)) + d + 3) % 3].focus();
    if (!held && a) document.activeElement.click();
    held = !!(d || a);
  }
  requestAnimationFrame(look);
})();
