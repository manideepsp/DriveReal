// Scene, camera, input, HUD and the main loop.
(function () {
  'use strict';
  const T = THREE, W = window.World, $ = id => document.getElementById(id);
  const SUN = new T.Vector3(-.5, .62, .42).normalize(), HAZE = new T.Color('#d3d5d0');
  const START = { x: -355, z: -480 }; // HITEC City Road, near Cyber Towers

  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { $('load').textContent = 'This game needs WebGL. Turn on hardware acceleration in your browser settings and reload.'; return; }
  const full = Math.min(window.devicePixelRatio || 1, window.MOBILE ? 1.3 : 1.75); let ratio = full;
  renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
  document.body.prepend(renderer.domElement);

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(62, 1, .3, 6000);
  scene.fog = new T.FogExp2(HAZE, .00085);

  // The sky (haze, blue, clouds, sun) is painted once into a cube map. It is the backdrop and also what glass and paint reflect.
  function bakeSky(size, sunDisc, zenith, ground) {
    const s = new T.Scene(), mat = new T.ShaderMaterial({
      side: T.BackSide, uniforms: { sun: { value: SUN }, haze: { value: HAZE }, top: { value: new T.Color(zenith) }, low: { value: new T.Color(ground) }, disc: { value: sunDisc } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 sun, haze, top, low; uniform float disc; varying vec3 d;
        float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
        float fbm(vec2 p){ float a = .5, r = 0.; for (int i = 0; i < 6; i++) { r += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return r; }
        void main(){ vec3 v = normalize(d); float h = max(v.y, 0.), s = max(dot(v, sun), 0.);
          vec3 c = mix(haze, top, 1. - exp(-h * 3.4));
          vec2 p = v.xz / (h + .16) * 1.5 + 7.; float n = fbm(p), cover = smoothstep(.5, .78, n) * smoothstep(.03, .22, h) * .85;
          float lit = clamp(.75 + (n - fbm(p + sun.xz * .18)) * 2.2, .5, 1.15); // brighter on the side facing the sun
          c = mix(c, vec3(1., .985, .96) * lit, cover);
          c += vec3(1., .85, .6) * (pow(s, 12.) * .16 + pow(s, 1400.) * disc * (1. - cover * .8));
          gl_FragColor = vec4(mix(c, low, smoothstep(0., .06, -v.y)), 1.); }` });
    s.add(new T.Mesh(new T.SphereGeometry(50, 48, 32), mat));
    const rt = new T.WebGLCubeRenderTarget(size, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    new T.CubeCamera(.1, 100, rt).update(renderer, s); mat.dispose(); return rt.texture;
  }

  // Sun shadows. The map covers SPAN metres, is shifted ahead of the car, and fades out at its rim instead of ending in a line.
  const SPAN = window.MOBILE ? 150 : 230, SHADOW = window.MOBILE ? 1024 : 2048;
  T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace('return mix( 1.0, shadow, shadowIntensity );',
    'vec2 rim = abs( shadowCoord.xy - 0.5 ) * 2.0; return mix( 1.0, shadow, shadowIntensity * ( 1.0 - smoothstep( 0.82, 0.99, max( rim.x, rim.y ) ) ) );');
  const sunLight = new T.DirectionalLight('#fff0d6', 3.3); sunLight.castShadow = true; sunLight.shadow.mapSize.set(SHADOW, SHADOW);
  Object.assign(sunLight.shadow.camera, { left: -SPAN / 2, right: SPAN / 2, top: SPAN / 2, bottom: -SPAN / 2, near: 10, far: 700 }); sunLight.shadow.bias = -.0005; sunLight.shadow.normalBias = .14;
  scene.add(sunLight, sunLight.target);
  const lx = new T.Vector3(0, 1, 0).cross(SUN).normalize(), ly = SUN.clone().cross(lx), centre = new T.Vector3();
  function aimSun() { // move in whole shadow-map texels, measured across the light, so edges do not shimmer
    centre.set(car.x - Math.sin(cam.yaw) * 45, car.y, car.z - Math.cos(cam.yaw) * 45); const q = SPAN / SHADOW, a = Math.round(centre.dot(lx) / q) * q, b = Math.round(centre.dot(ly) / q) * q, c = centre.dot(SUN);
    sunLight.target.position.set(0, 0, 0).addScaledVector(lx, a).addScaledVector(ly, b).addScaledVector(SUN, c); sunLight.position.copy(sunLight.target.position).addScaledVector(SUN, 330);
  }
  function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // ---------------------------------------------------------------- input
  const inp = { up: false, down: false, left: false, right: false, hand: false };
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Space: 'hand' };
  let view = 0, car, bigMap = false;
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (KEYS[e.code]) { inp[KEYS[e.code]] = true; e.preventDefault(); $('help').classList.add('gone'); return; }
    if (e.repeat || !car) return;
    if (e.code === 'KeyC') { view = (view + 1) % 3; snap = true; }
    if (e.code === 'KeyB') toggleMatch();
    if (e.code === 'KeyT') { const X = window.Traffic; X.setLevel((X.level + 1) % 3); toast('Traffic: ' + X.names[X.level]); }
    if (e.code === 'KeyR') { car.toRoad(car.x, car.z, 1); snap = true; }
    const lm = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (lm && window.Landmarks[lm[2] - 1]) goTo(window.Landmarks[lm[2] - 1]);
    const own = window.Landmarks.filter(l => l.key === e.code); if (own.length) goTo(own[(own.indexOf(window.Landmarks[lastLm]) + 1) % own.length]); // places with their own key take turns
    if (e.code === 'KeyL') goTo(window.Landmarks[(lastLm + (e.shiftKey ? window.Landmarks.length - 1 : 1)) % window.Landmarks.length]); // next one, Shift for the one before
    if (e.code === 'KeyM' || (e.code === 'Escape' && bigMap)) toggleMap();
  });
  addEventListener('keyup', e => { if (KEYS[e.code]) inp[KEYS[e.code]] = false; });
  addEventListener('blur', () => { for (const k in inp) inp[k] = false; });

  let toastT = 0; function toast(s) { const e = $('toast'); e.textContent = s; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 1800); }
  let lastLm = -1;
  function goTo(l) { lastLm = window.Landmarks.indexOf(l); const s = l.spot, dx = s.face[0] - s.x, dz = s.face[1] - s.z; car.place(s.x, s.z, dx, dz); if (s.y) { car.y = s.y; car.deck = true; } snap = true; if (bigMap) toggleMap(); if (l.metro) { const n = window.Metro.next(l.metro), f = s => s < 1 ? 'now' : s > 1e6 ? '-' : Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0'); toast(l.metro.en + ': next train ' + (l.metro.en === 'Raidurg' ? f(n[1]) : 'to Raidurg ' + f(n[0]) + ', to Madhapur side ' + f(n[1]))); } }

  // ---------------------------------------------------------------- camera
  let snap = true; const cam = { x: 0, y: 0, z: 0, yaw: 0 }, look = new T.Vector3();
  function clearDistance(x, z, dx, dz, d, y) { // pull the chase camera in front of walls
    const ray = { ax: x, az: z, bx: x + dx * d, bz: z + dz * d }; let t = 1;
    for (const k of [0, .5, 1]) for (const s of W.solidAt(x + dx * d * k, z + dz * d * k)) { if (s.kind !== 'wall' || s.top < y) continue; const h = W.util.cross(ray, s); if (h >= 0 && h < t) t = h; }
    return Math.max(2.2, d * t - .4);
  }
  function moveCamera(dt) {
    const v = car.speed, k = snap ? 1 : 1 - Math.exp(-5 * dt);
    if (view === 1) { // bonnet
      const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw); camera.position.set(car.x + fx * .35, car.y + 1.32, car.z + fz * .35);
      look.set(car.x + fx * 20, car.y + 1.1 + Math.sin(car.slope) * 20, car.z + fz * 20);
    } else if (view === 2) { camera.position.set(car.x, car.y + 85, car.z + 30); look.set(car.x, car.y, car.z); }
    else {
      let d = car.yaw - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * k;
      const bx = Math.sin(cam.yaw), bz = Math.cos(cam.yaw), dist = clearDistance(car.x, car.z, bx, bz, 6.4 + Math.abs(v) * .045, car.y + 2.6);
      cam.y = snap ? car.y : cam.y + (car.y - cam.y) * (1 - Math.exp(-8 * dt));
      camera.position.set(car.x + bx * dist, cam.y + 2.55, car.z + bz * dist); look.set(car.x - bx * 4, cam.y + 1.15, car.z - bz * 4);
    }
    camera.lookAt(look);
    if (car.hit > .05 && view !== 2) camera.position.y += Math.sin(performance.now() * .06) * car.hit * .06;
    let fov = 62 + Math.min(12, Math.abs(v) * .3); if (camera.aspect < .95) fov = Math.max(fov, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(1.75, .95 / camera.aspect)) * 180 / Math.PI * .92); /* upright phones see more road */ if (Math.abs(fov - camera.fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
    snap = false;
  }

  // ---------------------------------------------------------------- HUD
  const mini = $('mini'), big = $('big'), bg = big.getContext('2d');
  function arrow(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(-car.yaw); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .7, r * .8); g.lineTo(0, r * .4); g.lineTo(-r * .7, r * .8); g.closePath(); g.fillStyle = '#b3161b'; g.strokeStyle = '#fff'; g.lineWidth = r * .22; g.stroke(); g.fill(); g.restore(); }
  const MINI = .39 / W.mapScale; // css pixels per map pixel
  function drawMini() { // the map canvas is slid around by the compositor; nothing is redrawn
    W.map.style.transform = `translate(${-(car.x - W.bounds.x0) * W.mapScale * MINI}px,${-(car.z - W.bounds.z0) * W.mapScale * MINI}px) scale(${MINI})`;
    $('me').style.transform = `rotate(${-car.yaw}rad)`;
  }
  const setText = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };  function drawBig() {
    bg.drawImage(W.map, 0, 0); const s = W.mapScale; bg.textAlign = 'center'; bg.lineJoin = 'round';
    bg.font = '600 44px "Segoe UI", system-ui, sans-serif';
    for (const [n, x, z] of [['HITEC City', -65, -550], ['Madhapur', 800, 561], ['Kondapur', -1160, -1410], ['Ayyappa Society', 672, -386], ['Kavuri Hills', 1100, 825], ['Durgam Cheruvu', 640, 1250]]) { const X = (x - W.bounds.x0) * s, Y = (z - W.bounds.z0) * s; bg.strokeStyle = 'rgba(255,255,255,.9)'; bg.lineWidth = 10; bg.strokeText(n, X, Y); bg.fillStyle = '#2b2a26'; bg.fillText(n, X, Y); }
    arrow(bg, (car.x - W.bounds.x0) * s, (car.z - W.bounds.z0) * s, 36);
  }
  function toggleMap() { bigMap = !bigMap; $('mapwrap').hidden = !bigMap; if (bigMap) drawBig(); }
  mini.addEventListener('click', toggleMap); $('close').addEventListener('click', toggleMap);
  big.addEventListener('click', e => { const r = big.getBoundingClientRect(); car.toRoad((e.clientX - r.left) / r.width * big.width / W.mapScale + W.bounds.x0, (e.clientY - r.top) / r.height * big.height / W.mapScale + W.bounds.z0, 1); snap = true; toggleMap(); });
  // Debug view: which buildings rest on real data
  let skin = null;
  function toggleMatch() {
    if (!skin) {
      skin = W.matchView(); skin.visible = false; scene.add(skin); const n = W.matchCounts(), box = $('matchrows');
      for (const [k, t] of [['photo', 'Photo-matched'], ['data', 'Data-matched'], ['low', 'Low confidence, not matched'], ['guessed', 'Guessed height']]) { const r = document.createElement('div'), i = document.createElement('i'); i.style.background = W.matchColours[k]; r.append(i, t + ': ' + n[k].toLocaleString('en') + ' (' + (100 * n[k] / n.total).toFixed(1) + '%)'); box.append(r); }
      const r = document.createElement('div'); r.append('Matched in total: ' + (100 * (n.photo + n.data) / n.total).toFixed(1) + '% of ' + n.total.toLocaleString('en')); r.className = 'sum'; box.append(r);
    }
    skin.visible = !skin.visible; window.Facades.hidden = skin.visible; seen.x = 1e9; $('match').hidden = !skin.visible; hudT = 0;
  }
  let hudT = 0, fpsN = 0, fpsT = 0;
  function hud(dt) {
    setText('kmh', String(Math.round(Math.abs(car.speed) * 3.6))); drawMini();
    if ((hudT -= dt) > 0) return; hudT = .15;
    setText('road', car.road ? car.road.name || { service: 'Service road', residential: 'Residential street', living_street: 'Residential street', track: 'Dirt track' }[car.road.type] || 'Unnamed road' : 'Off road');
    const l = W.landmark(car.x, car.z); setText('near', car.edge ? 'Edge of the map' : l ? 'Near ' + l : ''); setText('gear', car.speed < -.3 ? 'R' : 'D');
    if (skin && skin.visible) { const b = W.buildingAhead(car.x, car.z, car.yaw); setText('ahead', b ? 'Ahead: ' + (b.name || 'unnamed building') + ', ' + (b.custom ? 'modelled by hand' : (b.src === 1 ? '' : 'about ') + b.h.toFixed(b.src === 1 ? 1 : 0) + ' m') + '. Height data: ' + W.SOURCES[b.src] : 'No building ahead'); }
  }
  function countFps(t) { // average over half a second
    if (!fpsT || t - fpsT > 2000) { fpsT = t; fpsN = 0; return; }
    fpsN++; if (t - fpsT < 500) return;
    const f = Math.round(fpsN * 1000 / (t - fpsT)); setText('fps', f + ' fps' + (ratio < full ? ' at ' + Math.round(ratio / full * 100) + '% resolution' : '')); fpsN = 0; fpsT = t;
  }
  // ---------------------------------------------------------------- loop
  const H = 1 / 120; let acc = 0, last = 0, slow = 0, frames = 0;
  function advance(dt) { acc += dt; while (acc >= H) { car.step(H, inp); acc -= H; } window.Metro.step(dt, car.x, car.z); window.Traffic.step(dt); }
  const seen = { x: 1e9, z: 1e9 };
  function lod() { const p = camera.position; if (Math.hypot(p.x - seen.x, p.z - seen.z) < 6) return; seen.x = p.x; seen.z = p.z; window.Facades.lod(p.x, p.z); W.lod(p.x, p.z); } // what is worth drawing from here
  function draw(dt) { moveCamera(dt); window.Metro.draw(camera); window.Traffic.draw(camera); lod(); aimSun(); renderer.render(scene, camera); hud(dt); }
  function frame(t) {
    requestAnimationFrame(frame); const raw = (t - last) / 1000, dt = Math.min(raw, .1); last = t;
    if (!bigMap) advance(dt);
    draw(dt); countFps(t);
    // Sustained drop below about 57 fps: lower the render resolution a step.
    if (raw < .5 && ++frames > 60) { slow = slow ? slow * .98 + raw * .02 : raw; if (frames > 70 && slow > .0175 && ratio > full * .55 && !window.LOCK_RESOLUTION) { ratio = Math.max(full * .55, ratio * .85); renderer.setPixelRatio(ratio); frames = 0; slow = 0; } }
  }

  setTimeout(() => {
    W.build(); scene.add(W.group, window.Traffic.group, window.Metro.group);
    scene.background = bakeSky(1024, 7, '#4d86c2', '#d3d5d0');
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromCubemap(bakeSky(256, 0, '#8ea3b5', '#8a7f68')).texture; scene.environmentIntensity = .95; // reflections use a slightly greyer sky, or every shadow turns blue
    pm.dispose();
    $('mapbox').append(W.map);
    big.width = W.map.width; big.height = W.map.height;
    if (window.MOBILE) window.Traffic.level = 1; car = new window.Car(); scene.add(car.g); car.toRoad(START.x, START.z, 5);
    $('load').remove(); $('hud').hidden = false;
    window.Game = { goTo, car, inp, advance, draw, renderer, scene, camera, setView: v => { view = v; snap = true; }, snap: () => { snap = true; } };
    if (!window.MANUAL_LOOP) requestAnimationFrame(t => { last = t; frame(t); });
  }, 60);
})();
