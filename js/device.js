// What the game is running on. Loaded first: many files choose lighter settings when MOBILE is true.
(function () {
  'use strict';
  const n = navigator, ua = n.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && n.maxTouchPoints > 1, android = /Android/.test(ua); // iPads call themselves Macs
  const coarse = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-hover: hover)').matches;
  window.MOBILE = /[?&]touch/.test(location.search) || ios || android || !!(n.userAgentData && n.userAgentData.mobile) || coarse;
  window.Device = { ios, android, mobile: window.MOBILE, phone: window.MOBILE && Math.min(screen.width, screen.height) < 600, installed: matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || n.standalone === true };
  // Phones and weak graphics chips get the light way of drawing: same city, cheaper light, shadows and far detail. ?lite=1 or ?lite=0 forces it, for tests.
  let chip = ''; try { const c = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }), e = c.getExtension('WEBGL_debug_renderer_info'); chip = String(c.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : c.RENDERER)); Device.smooth = !!c.getExtension('OES_texture_float_linear'); /* the chip can blend between heights by itself: hills.js */ c.getExtension('WEBGL_lose_context').loseContext(); } catch (_) { /* no WebGL: main.js says so */ }
  Device.weak = !window.MOBILE && /Intel|SwiftShader|Basic Render/i.test(chip) && !/Arc/i.test(chip); const force = /[?&]lite=([01])/.exec(location.search); window.LITE = force ? force[1] === '1' : window.MOBILE || Device.weak;
  document.documentElement.classList.toggle('mobile', window.MOBILE);
  if (/^http/.test(location.protocol)) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); } // lets phones install it; not allowed when opened as a file
})();