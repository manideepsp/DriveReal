// What the game is running on. Loaded first: many files choose lighter settings when MOBILE is true.
(function () {
  'use strict';
  const n = navigator, ua = n.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && n.maxTouchPoints > 1, android = /Android/.test(ua); // iPads call themselves Macs
  const coarse = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-hover: hover)').matches;
  window.MOBILE = /[?&]touch/.test(location.search) || ios || android || !!(n.userAgentData && n.userAgentData.mobile) || coarse;
  window.Device = { ios, android, mobile: window.MOBILE, phone: window.MOBILE && Math.min(screen.width, screen.height) < 600, installed: matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || n.standalone === true };
  document.documentElement.classList.toggle('mobile', window.MOBILE);
  if (/^http/.test(location.protocol)) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); } // lets phones install it; not allowed when opened as a file
})();