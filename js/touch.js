// Thumb controls: steering under the left thumb, brake and accelerator under the right, and a handbrake bar between them.
// Phones and tablets have them from the start; on a computer with a touch screen they appear at the first touch while driving.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), X = window.TouchPad = { on: false }, was = {}, held = new Map(); // pointer id -> what it is pressing
  function apply() {
    const now = new Set(held.values());
    for (const k of ['up', 'down', 'left', 'right', 'hand']) if (now.has(k) !== !!was[k]) { was[k] = now.has(k); if (window.Game) Game.inp[k] = was[k]; }
    for (const b of document.querySelectorAll('#touch [data-k]')) b.classList.toggle('on', now.has(b.dataset.k));
  }
  function pad(el) { // a thumb may slide from one button to its neighbour: the nearer one counts
    const read = e => { let best = null, d = 1e9; for (const b of el.querySelectorAll('[data-k]')) { const r = b.getBoundingClientRect(), q = Math.abs(e.clientX - (r.left + r.right) / 2); if (q < d) { d = q; best = b.dataset.k; } } return best; };
    const go = e => { e.preventDefault(); held.set(e.pointerId, read(e)); apply(); }, end = e => { if (held.delete(e.pointerId)) apply(); };
    el.addEventListener('pointerdown', e => { try { el.setPointerCapture(e.pointerId); } catch (_) { /* a made-up pointer in a test */ } go(e); }); el.addEventListener('pointermove', e => { if (held.has(e.pointerId)) go(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, end);
  }
  for (const id of ['steer', 'pedals', 'hand']) pad($(id));
  X.drop = () => { held.clear(); apply(); }; addEventListener('blur', X.drop);
  X.enable = v => { X.on = v; document.body.classList.toggle('touch', v); $('touch').hidden = !v; if (!v) X.drop(); };
  if (window.MOBILE) X.enable(true); else addEventListener('touchstart', e => { if (!X.on && e.target.tagName === 'CANVAS') X.enable(true); }, { passive: true });
  addEventListener('contextmenu', e => { if (X.on) e.preventDefault(); }); document.addEventListener('gesturestart', e => e.preventDefault());
})();