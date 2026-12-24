/* What the Deck?! — the full screen button. The website's bookshelf puts its whole player in full screen, not this page,
   so the button works on the page around the game when there is one it may touch, and on this page otherwise. */
(function (root) {
  'use strict';
  const A = root.WTD.art, buttons = [...document.querySelectorAll('[data-full]')];
  let host = document, target = document.documentElement;
  try { const shelf = parent !== root && parent.document.getElementById('bookPlayerScreen'); if (shelf) { host = parent.document; target = shelf; } } catch (e) { /* another site's page */ }
  const now = () => host.fullscreenElement || host.webkitFullscreenElement || null;
  const enter = target.requestFullscreen || target.webkitRequestFullscreen, leave = host.exitFullscreen || host.webkitExitFullscreen;
  const can = !!(enter && leave && (host.fullscreenEnabled || host.webkitFullscreenEnabled));
  function draw() {
    const on = !!now(), text = on ? 'Exit full screen' : 'Full screen';
    for (const b of buttons) { b.hidden = !can && !on; b.title = text; b.setAttribute('aria-label', text); b.innerHTML = A.ui(on ? 'shrink' : 'expand') + `<span>${text}</span>`; }
  }
  const toggle = () => { const p = now() ? leave.call(host) : enter.call(target, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); };
  for (const b of buttons) b.addEventListener('click', toggle);
  /* The page around the game outlives it, so stop listening there when the game closes. */
  const listen = how => ['fullscreenchange', 'webkitfullscreenchange'].forEach(t => host[how](t, draw));
  addEventListener('pageshow', () => { listen('addEventListener'); draw(); });
  addEventListener('pagehide', () => listen('removeEventListener'));
  draw();
})(globalThis);
