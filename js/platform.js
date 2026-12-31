// Everything the game asks of the machine around it. In a browser this file does it; an Android, iOS or Windows wrapper can put its own functions in window.NativePlatform, loaded before this file, and any it leaves out fall back to these.
(function () {
  'use strict';
  const root = document.documentElement, d = document;
  const web = {
    name: 'web',
    // settings and the like. Kept small; load must answer at once, so a wrapper should read its store before the game starts
    load(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } },
    save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (_) { /* private window */ } },
    // the game left the screen (true) or came back (false)
    onHide(f) { d.addEventListener('visibilitychange', () => f(d.hidden)); addEventListener('pagehide', () => f(true)); },
    vibrate(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (_) { /* not allowed yet */ } },
    canFull: !!(root.requestFullscreen || root.webkitRequestFullscreen),
    isFull: () => !!(d.fullscreenElement || d.webkitFullscreenElement),
    async full(on) { if (on && !P.isFull() && P.canFull) await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen()); if (!on && P.isFull()) await (d.exitFullscreen || d.webkitExitFullscreen).call(d); },
    onFull(f) { for (const t of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(t, f); },
    canTurn: !!(screen.orientation && screen.orientation.lock), async landscape() { try { await screen.orientation.lock('landscape'); } catch (_) { /* iPhones and computers do not allow it */ } },
    open(url) { window.open(url, '_blank', 'noopener'); }, // links leave the game
    restart() { location.reload(); }
  };
  const P = window.Platform = Object.assign({}, web, window.NativePlatform);
  // keep the screen on while driving, where the browser can
  let lock = null; P.awake = P.awake && window.NativePlatform && window.NativePlatform.awake || (async on => { try { if (on && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch (_) { lock = null; } });
  d.addEventListener('click', e => { const a = e.target.closest('a[target="_blank"]'); if (a && window.NativePlatform && window.NativePlatform.open) { e.preventDefault(); P.open(a.href); } });
  // A phone may take the graphics away from a game in the background. The place is remembered and the game loads again there.
  P.guard = function (canvas) {
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); const g = window.Game; if (P.quiet || !g) return; P.save('hitec-drive-back', { x: g.car.x, z: g.car.z, yaw: g.car.yaw, at: Date.now() }); if (window.UI) window.UI.pause(); if (d.hidden) { const f = () => { if (!d.hidden) P.restart(); }; d.addEventListener('visibilitychange', f); } else P.restart(); });
  };
  P.back = function () { const b = P.load('hitec-drive-back'); if (!b) return null; P.save('hitec-drive-back', null); return Date.now() - b.at < 36e5 && isFinite(b.x) && isFinite(b.z) ? b : null; };
})();