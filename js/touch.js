// Touch controls: a direction pad under the left thumb, brake and accelerator under the right, and a menu for everything that has a key.
// On a phone or tablet they show at once; elsewhere they appear at the first touch.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), X = window.TouchPad = { on: false };
  const press = code => dispatchEvent(new KeyboardEvent('keydown', { code })); // the menu presses the same keys a keyboard would
  const held = new Map(); // pointer id -> what it is pressing
  function apply() {
    if (!window.Game) return; const now = new Set(); for (const l of held.values()) for (const k of l) now.add(k);
    for (const k of ['up', 'down', 'left', 'right', 'hand']) if (now.has(k) !== !!X.was[k]) { Game.inp[k] = X.was[k] = now.has(k); }
    for (const b of document.querySelectorAll('#touch [data-k]')) b.classList.toggle('on', now.has(b.dataset.k));
    if (now.size) $('help').classList.add('gone');
  }
  X.was = {};
  function pad(el, read) {
    const go = e => { e.preventDefault(); held.set(e.pointerId, read(e)); apply(); }, end = e => { if (held.delete(e.pointerId)) apply(); };
    el.addEventListener('pointerdown', e => { try { el.setPointerCapture(e.pointerId); } catch (_) { /* a made-up pointer in a test */ } go(e); }); el.addEventListener('pointermove', e => { if (held.has(e.pointerId)) go(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end);
  }
  // the pad reads the direction from its middle, so one thumb can steer and accelerate together
  pad($('dpad'), e => { const r = $('dpad').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.hypot(x, y), o = []; if (l < .16) return o; if (x < -.38 * l) o.push('left'); if (x > .38 * l) o.push('right'); if (y < -.38 * l) o.push('up'); if (y > .38 * l) o.push('down'); return o; });
  pad($('pedals'), e => { for (const b of $('pedals').children) { const r = b.getBoundingClientRect(); if (e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 14 && e.clientY <= r.bottom + 14) return [b.dataset.k]; } return []; });
  const drop = () => { held.clear(); apply(); }; addEventListener('blur', drop); document.addEventListener('visibilitychange', drop);

  const menu = $('menu'), open = v => { menu.hidden = !v; $('menub').setAttribute('aria-expanded', v); };
  $('menub').addEventListener('click', () => open(menu.hidden)); $('cam').addEventListener('click', () => press('KeyC')); $('back').addEventListener('click', () => press('KeyR'));
  menu.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'full') { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } else press(b.dataset.code); if (!b.dataset.stay) open(false); });
  if (!document.documentElement.requestFullscreen) $('full').hidden = true; // iPhones do not offer it to web pages
  X.enable = v => { X.on = v; document.body.classList.toggle('touch', v); $('touch').hidden = !v; if (!v) drop(); };
  if (window.MOBILE) X.enable(true); else addEventListener('touchstart', () => { if (!X.on) X.enable(true); }, { passive: true });
  addEventListener('contextmenu', e => { if (X.on) e.preventDefault(); }); document.addEventListener('gesturestart', e => e.preventDefault());
})();