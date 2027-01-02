// Scene, camera, input, HUD and the main loop.
(function () {
  'use strict';
  const T = THREE, W = window.World, $ = id => document.getElementById(id);
  const SUN = new T.Vector3(-.5, .62, .42).normalize(), HAZE = new T.Color('#d3d5d0'), Air = window.Air;
  const START = { x: -355, z: -480 }; // HITEC City Road, near Cyber Towers

  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { window.Loading.fail('This game needs WebGL. Turn on hardware acceleration in your browser settings and reload.'); return; }
  const full = Math.min(window.devicePixelRatio || 1, window.MOBILE ? 1.3 : 1.75); let ratio = full;
  renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  // Film curve for every quality level: soft foot, straight middle, long shoulder. A third of it works on brightness instead of on each colour, which keeps the hue of lamps and sunsets.
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
    vec3 filmCurve(vec3 x){ const float m = .22, a = 1.04, foot = 1.28, s0 = .532, s1 = .54448, k = 2.2832; vec3 w0 = 1. - smoothstep(vec3(0.), vec3(m), x), w2 = step(vec3(s0), x); return (m * pow(max(x, 0.) / m, vec3(foot))) * w0 + (m + a * (x - m)) * (1. - w0 - w2) + (1. - (1. - s1) * exp(-k * (x - s0))) * w2; }
    vec3 CustomToneMapping( vec3 color ) { vec3 x = max(color, 0.) * toneMappingExposure * 1.1; float y = dot(x, vec3(.2126, .7152, .0722)), f = filmCurve(vec3(y)).r; vec3 c = filmCurve(x), h = x * (f / max(y, 1e-4)); float over = max(h.r, max(h.g, h.b)); h = mix(h, vec3(f), clamp((over - 1.) / max(over - f, 1e-4), 0., 1.) * step(1., over)); return clamp(mix(c, h, .35), 0., 1.); }`);
  renderer.toneMapping = T.CustomToneMapping; renderer.toneMappingExposure = 1.2;
  document.body.prepend(renderer.domElement); window.Packs.init(renderer);

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(62, 1, .3, 6000); camera.layers.enable(1); // layer 1: what the mirror leaves out (rain.js)
  scene.fog = new T.FogExp2(HAZE, .00085);

  // Sun shadows, in two maps. The wide one covers SPAN metres ahead of the car and fades out at its rim; the sharp one covers NEAR metres round the car (see air.js for how they are joined).
  const SPAN = window.LITE ? 150 : 230, SHADOW = window.LITE ? 1024 : 2048, NEAR = window.LITE ? 36 : 44, SHARP = window.LITE ? 1024 : 2048;
  T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace('return mix( 1.0, shadow, shadowIntensity );',
    'vec2 rim = abs( shadowCoord.xy - 0.5 ) * 2.0; return mix( 1.0, shadow, shadowIntensity * ( 1.0 - smoothstep( 0.82, 0.99, max( rim.x, rim.y ) ) ) );').replace('/*NEAR*/', (690 * SHARP / NEAR).toFixed(1)).replace('/*FAR*/', (690 * SHADOW / SPAN).toFixed(1));
  const sunLight = new T.DirectionalLight('#fff0d6', 3.3), sharp = new T.DirectionalLight('#000000', 0); // the second gives no light, only its map
  for (const [l, span, size, bias, nb] of [[sunLight, SPAN, SHADOW, -.0005, .14], [sharp, NEAR, SHARP, -.00006, .025]]) { l.castShadow = true; l.span = span; l.texel = span / size; l.shadow.mapSize.set(size, size); Object.assign(l.shadow.camera, { left: -span / 2, right: span / 2, top: span / 2, bottom: -span / 2, near: 10, far: 700 }); l.shadow.bias = bias; l.shadow.normalBias = nb; scene.add(l, l.target); }
  sunLight.shadow.autoUpdate = false; let stale = true;
  const lx = new T.Vector3(), ly = new T.Vector3(), centre = new T.Vector3(), drawn = new T.Vector3(1e9, 0, 0); Air.aim = d => { SUN.copy(d); lx.set(0, 1, 0).cross(SUN).normalize(); ly.copy(SUN).cross(lx); stale = true; };
  function aim(l, ahead) { // move in whole shadow-map texels, measured across the light, so edges do not shimmer
    centre.set(car.x - Math.sin(cam.yaw) * ahead, car.y + window.Hills.up(car.x, car.z, car.y), car.z - Math.cos(cam.yaw) * ahead); const q = l.texel, a = Math.round(centre.dot(lx) / q) * q, b = Math.round(centre.dot(ly) / q) * q, c = centre.dot(SUN);
    l.target.position.set(0, 0, 0).addScaledVector(lx, a).addScaledVector(ly, b).addScaledVector(SUN, c); l.position.copy(l.target.position).addScaledVector(SUN, 330);
  }
  function aimSun() { aim(sharp, NEAR * .3); aim(sunLight, 45); if (stale || centre.distanceTo(drawn) > 6) { stale = false; drawn.copy(centre); sunLight.shadow.needsUpdate = true; } } // the wide map every third frame, every sixth when drawing light
  function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // ---------------------------------------------------------------- input
  const inp = { up: false, down: false, left: false, right: false, hand: false };
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Space: 'hand' };
  let view = 0, car;
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!window.UI.playing) return;
    if (KEYS[e.code]) { inp[KEYS[e.code]] = true; e.preventDefault(); $('help').classList.add('gone'); return; }
    if (e.repeat || !car) return;
    if (e.code === 'KeyC') { view = (view + 1) % 3; snap = true; }
    if (e.code === 'KeyB') toggleMatch();
    if (e.code === 'KeyT') { const X = window.Traffic; X.setLevel((X.level + 1) % 3); toast('Traffic: ' + X.names[X.level]); }
    if (e.code === 'KeyK') { const l = ['dawn', 'noon', 'day', 'evening', 'night'], h = window.Sun.hour, t = l.find(n => window.Sun.preset[n]() > h + .05) || l[0]; Air.setTime(t); toast('Time: ' + Air.names[t] + ', ' + window.Sun.text()); }
    if (e.code === 'KeyU') { Air.setWet(!Air.wet); toast(Air.wet ? 'Rain: the road is slippery' : 'Rain: off'); }
    if (e.code === 'KeyV') { const q = window.Effects.chosen; setQuality(q < 0 ? 2 : q - 1); toast('Picture quality: ' + (window.Effects.chosen < 0 ? 'automatic' : window.Effects.names[window.Effects.chosen])); }
    if (e.code === 'KeyR') { car.toRoad(car.x, car.z, 1); snap = true; }
    const lm = /^(Digit|Numpad)([1-9])$/.exec(e.code); if (lm && window.Landmarks[lm[2] - 1]) goTo(window.Landmarks[lm[2] - 1]);
    const own = window.Landmarks.filter(l => l.key === e.code); if (own.length) goTo(own[(own.indexOf(window.Landmarks[lastLm]) + 1) % own.length]); // places with their own key take turns
    if (e.code === 'KeyL') goTo(window.Landmarks[(lastLm + (e.shiftKey ? window.Landmarks.length - 1 : 1)) % window.Landmarks.length]); // next one, Shift for the one before
    window.UI.save();
  });
  function setQuality(q) { window.Effects.choose(q); if (q < 0 || q === 2) { ratio = full; renderer.setPixelRatio(ratio); } steady(); }
  addEventListener('keyup', e => { if (KEYS[e.code]) inp[KEYS[e.code]] = false; });
  addEventListener('blur', () => { for (const k in inp) inp[k] = false; });

  let toastT = 0; function toast(s) { const e = $('toast'); e.textContent = s; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 1800); }
  let lastLm = -1;
  function goTo(l) { lastLm = window.Landmarks.indexOf(l); const s = l.spot, dx = s.face[0] - s.x, dz = s.face[1] - s.z; car.place(s.x, s.z, dx, dz); if (s.y) { car.y = s.y; car.deck = true; } snap = true; if (l.metro) { const n = window.Metro.next(l.metro), f = s => s < 1 ? 'now' : s > 1e6 ? '-' : Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0'); toast(l.metro.en + ': next train ' + (l.metro.en === 'Raidurg' ? f(n[1]) : 'to Raidurg ' + f(n[0]) + ', to Madhapur side ' + f(n[1]))); } }

  // ---------------------------------------------------------------- camera
  let snap = true, spin = 0; const cam = { x: 0, y: 0, z: 0, yaw: 0 }, look = new T.Vector3();
  function clearDistance(x, z, dx, dz, d, y) { // pull the chase camera in front of walls
    const ray = { ax: x, az: z, bx: x + dx * d, bz: z + dz * d }; let t = 1;
    for (const k of [0, .5, 1]) for (const s of W.solidAt(x + dx * d * k, z + dz * d * k)) { const stall = s.kind === 'stall' && s.base < y; if (!stall && (s.kind !== 'wall' || s.top < y)) continue; const h = W.util.cross(ray, s); if (h >= 0) t = Math.min(t, Math.max(0, h - (stall ? (s.r + .5) / d : 0))); } // stalls have a roof just above the camera
    return Math.max(2.2, d * t - .4);
  }
  let flatY = 0; const every = window.LITE ? 6 : 3; // flatY: height of the camera on the flat map
  function moveCamera(dt) { place(dt); // then up or down with the land: the heights are counted from the ground under the camera, taken anew whenever the wide shadow map is
    const p = camera.position, X = window.Hills, h = X.h(p.x, p.z, car.y); flatY = p.y; if (stale || (Air.tick + 1) % every === 0 || Math.abs(h - X.base) > 1) { X.stand(h); stale = true; } p.y += h - X.base; look.y += X.up(look.x, look.z, look.y > car.y + 8 ? 0 : car.y); camera.lookAt(look); if (car.hit > .05 && view !== 2) p.y += Math.sin(performance.now() * .06) * car.hit * .11; }
  function place(dt) {
    const v = car.speed, k = snap ? 1 : 1 - Math.exp(-5 * dt);
    if (window.UI.title) { // behind the menu: slowly round the car, which stands to the right of the buttons
      spin += dt * .07; const a = car.yaw + 2.5 + spin, bx = Math.sin(a), bz = Math.cos(a), d = clearDistance(car.x, car.z, bx, bz, 7.2, car.y + 2); camera.position.set(car.x + bx * d, car.y + 1.75, car.z + bz * d); look.set(car.x - bz * d * .28, car.y + 1, car.z + bx * d * .28);
    } else if (view === 1) { // bonnet
      const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw); const [ef, eh] = car.spec.eye; camera.position.set(car.x + fx * ef, car.y + eh, car.z + fz * ef);
      look.set(car.x + fx * 20, car.y + 1.1 + Math.sin(car.slope) * 20, car.z + fz * 20);
    } else if (view === 2) { camera.position.set(car.x, car.y + 85, car.z + 30); look.set(car.x, car.y, car.z); }
    else {
      let d = car.yaw - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); cam.yaw += d * k;
      const bx = Math.sin(cam.yaw), bz = Math.cos(cam.yaw), dist = clearDistance(car.x, car.z, bx, bz, 6.4 + Math.abs(v) * .045, car.y + 2.6);
      cam.y = snap ? car.y : cam.y + (car.y - cam.y) * (1 - Math.exp(-8 * dt));
      camera.position.set(car.x + bx * dist, cam.y + 2.55, car.z + bz * dist); look.set(car.x - bx * 4, cam.y + 1.15, car.z - bz * 4);
    }
    let fov = 62 + Math.min(12, Math.abs(v) * .3); if (camera.aspect < .95) fov = Math.max(fov, 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.min(1.75, .95 / camera.aspect)) * 180 / Math.PI * .92); /* upright phones see more road */ if (Math.abs(fov - camera.fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
    snap = false;
  }

  // ---------------------------------------------------------------- HUD
  const big = $('big'), bg = big.getContext('2d');
  function arrow(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(-car.yaw); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .7, r * .8); g.lineTo(0, r * .4); g.lineTo(-r * .7, r * .8); g.closePath(); g.fillStyle = '#b3161b'; g.strokeStyle = '#fff'; g.lineWidth = r * .22; g.stroke(); g.fill(); g.restore(); }
  const MINI = .39 / W.mapScale; // css pixels per map pixel
  function drawMini() { // the map canvas is slid around by the compositor; nothing is redrawn
    W.map.style.transform = `translate(${-(car.x - W.bounds.x0) * W.mapScale * MINI}px,${-(car.z - W.bounds.z0) * W.mapScale * MINI}px) scale(${MINI})`;
    $('me').style.transform = `rotate(${-car.yaw}rad)`;
  }
  const setText = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };  function drawBig() {
    bg.drawImage(W.map, 0, 0); const s = W.mapScale; bg.textAlign = 'center'; bg.lineJoin = 'round';
    bg.font = '600 44px "Segoe UI", system-ui, sans-serif';
    for (const [n, x, z] of [['HITEC City', -65, -550], ['Madhapur', 800, 561], ['Kondapur', -1160, -1410], ['Ayyappa Society', 672, -386], ['Kavuri Hills', 1100, 825], ['Durgam Cheruvu', 640, 1250], ['Jubilee Hills', 2560, 1900], ['Jubilee Hills Check Post', 3240, 2060]]) { const X = (x - W.bounds.x0) * s, Y = (z - W.bounds.z0) * s; bg.strokeStyle = 'rgba(255,255,255,.9)'; bg.lineWidth = 10; bg.strokeText(n, X, Y); bg.fillStyle = '#2b2a26'; bg.fillText(n, X, Y); }
    for (const m of marks()) { const X = (m.x - W.bounds.x0) * s, Y = (m.z - W.bounds.z0) * s; bg.beginPath(); bg.arc(X, Y, 20, 0, 7); bg.fillStyle = COLOUR[m.kind]; bg.fill(); bg.lineWidth = 6; bg.strokeStyle = '#fff'; bg.stroke(); }
    arrow(bg, (car.x - W.bounds.x0) * s, (car.z - W.bounds.z0) * s, 36);
  }
  // What is worth finding: shown on the map and at the top of the list of places
  const COLOUR = { park: '#128a4a', super: '#e8541e', pub: '#a03fc0', view: '#1f6fd0' }; let all = null;
  function marks() {
    if (all) return all; all = []; for (const n of ['Durgam Cheruvu Lakefront', 'Durgam Cheruvu Lake Park']) { const lake = window.Landmarks.find(l => l.name === n); if (lake) all.push({ kind: 'park', name: 'Lake park', x: lake.spot.x, z: lake.spot.z, go: () => goTo(lake) }); }
    for (const p of window.Traffic.parkedSupers || []) { const fx = Math.sin(p.r), fz = Math.cos(p.r); all.push({ kind: 'super', name: 'Parked supercars', x: p.x, z: p.z, go: () => { car.place(p.x - fx * 11 - fz * 3.4, p.z - fz * 11 + fx * 3.4, fx, fz); snap = true; } }); } // behind it, in the lane beside
    for (const p of W.pubs || []) all.push({ kind: 'pub', name: 'Pubs and cafes', x: p.x, z: p.z, go: () => { car.toRoad(p.x, p.z, 1); snap = true; } });
    const b = window.Landmarks.find(l => l.name === 'Durgam Cheruvu Cable Bridge'); if (b) all.push({ kind: 'view', name: 'Cable bridge', x: b.spot.x, z: b.spot.z, go: () => goTo(b) }); return all;
  }
  const turns = {}; function visit(kind) { const l = marks().filter(m => m.kind === kind); if (l.length) l[turns[kind] = ((turns[kind] === undefined ? -1 : turns[kind]) + 1) % l.length].go(); } // the next one each time
  function paintLand() { // hills, forest and the promenade on the map
    const g = W.map.getContext('2d'), s = W.mapScale, B = W.bounds, q = 12, w = Math.ceil((B.x1 - B.x0) / q), h = Math.ceil((B.z1 - B.z0) / q), c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'), im = k.createImageData(w, h), H = window.Hills.h;
    for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) { const x = B.x0 + (i + .5) * q, z = B.z0 + (j + .5) * q, e = ((H(x - q, z) - H(x + q, z)) + (H(x, z - q) - H(x, z + q))) / q, v = Math.max(-1, Math.min(1, -e * 2.6)); im.data[o] = v < 0 ? 40 : 255; im.data[o + 1] = v < 0 ? 34 : 250; im.data[o + 2] = v < 0 ? 20 : 225; im.data[o + 3] = Math.abs(v) * (v < 0 ? 125 : 150); }
    k.putImageData(im, 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(52,120,48,.3)'; const F = W.forest || []; for (let i = 0; i < F.length; i += 2) { g.beginPath(); g.arc((F[i] - B.x0) * s, (F[i + 1] - B.z0) * s, 3.2, 0, 7); g.fill(); }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w * q * s, h * q * s); const lake = window.Landmarks.find(l => l.name === 'Durgam Cheruvu Lake Park'); g.strokeStyle = '#d98a2b'; g.lineWidth = 3; g.lineJoin = 'round'; for (const p of lake && lake.paths || []) { g.beginPath(); p.forEach((a, i) => g[i ? 'lineTo' : 'moveTo'](((Array.isArray(a) ? a[0] : a.x) - B.x0) * s, ((Array.isArray(a) ? a[1] : a.z) - B.z0) * s)); g.stroke(); } g.restore();
  }
  big.addEventListener('click', e => { const r = big.getBoundingClientRect(); { const x = (e.clientX - r.left) / r.width * big.width, y = (e.clientY - r.top) / r.height * big.height, s = W.mapScale, near = Math.max(34, 20 / r.width * big.width); let b = null, bd = near; for (const m of marks()) { const d = Math.hypot((m.x - W.bounds.x0) * s - x, (m.z - W.bounds.z0) * s - y); if (d < bd) { bd = d; b = m; } } if (b) { b.go(); window.UI.play(); return; } } car.toRoad((e.clientX - r.left) / r.width * big.width / W.mapScale + W.bounds.x0, (e.clientY - r.top) / r.height * big.height / W.mapScale + W.bounds.z0, 1); snap = true; window.UI.play(); });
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
  let shown = -1, hudT = 0, fpsN = 0, fpsT = 0;
  function hud(dt) {
    const v = Math.round(Math.abs(car.speed) * 3.6); if (v !== shown) { shown = v; setText('kmh', String(v)); $('arc').setAttribute('stroke-dasharray', Math.min(270, v * 270 / Math.max(180, window.Car.stats(car.kind).top + 10)) + ' 360'); } drawMini();
    if ((hudT -= dt) > 0) return; hudT = .15;
    setText('clock', window.Sun.text()); setText('road', car.road ? window.Shown(car.road.name) || { service: 'Service road', residential: 'Residential street', living_street: 'Residential street', track: 'Dirt track' }[car.road.type] || 'Unnamed road' : 'Off road');
    const l = W.landmark(car.x, car.z); setText('near', car.edge ? 'Edge of the map' : l ? 'Near ' + l : ''); setText('gear', car.speed < -.3 ? 'R' : 'D');
    if (skin && skin.visible) { const b = W.buildingAhead(car.x, car.z, car.yaw); setText('ahead', b ? 'Ahead: ' + ((b.custom ? window.Shown(b.name) : window.Shown.all(b.name)) || 'unnamed building') + ', ' + (b.custom ? 'modelled by hand' : (b.src === 1 ? '' : 'about ') + b.h.toFixed(b.src === 1 ? 1 : 0) + ' m') + '. Height data: ' + W.SOURCES[b.src] : 'No building ahead'); }
  }
  function countFps(t) { // average over half a second
    if (!fpsT || t - fpsT > 2000) { fpsT = t; fpsN = 0; return; }
    fpsN++; if (t - fpsT < 500) return;
    const f = Math.round(fpsN * 1000 / (t - fpsT)); setText('fps', f + ' fps' + (ratio < full ? ' at ' + Math.round(ratio / full * 100) + '% resolution' : '')); fpsN = 0; fpsT = t;
  }
  // ---------------------------------------------------------------- loop
  const H = 1 / 120; let acc = 0, last = 0, sum = 0, frames = 0, bad = 0, idle = 0, limit = 60, due = 0, calm = 0, since = 99, patience = 15; const steady = () => { sum = frames = 0; bad = -1; };
  function advance(dt) { Air.step(dt); acc += dt; while (acc >= H) { car.step(H, inp); acc -= H; } window.Metro.step(dt, car.x, car.z); window.Traffic.step(dt); window.Lake.step(dt, car.x, car.z); W.bridgeLights(dt, car.x, car.z); window.Rain.step(dt, car); window.Particles.step(dt, car); }
  const seen = { x: 1e9, z: 1e9 };
  function lod() { const p = camera.position; if (Math.hypot(p.x - seen.x, p.z - seen.z) < 6) return; seen.x = p.x; seen.z = p.z; window.Facades.lod(p.x, p.z); W.lod(p.x, p.z); } // what is worth drawing from here
  function draw(dt) { moveCamera(dt); window.Metro.draw(camera); Air.draw(camera, car, dt); window.Traffic.draw(camera); window.Lake.draw(camera); lod(); window.Grass.draw(camera); aimSun(); window.Particles.draw(); window.Rain.draw(camera, car); window.Effects.draw(camera, car, dt); hud(dt); }
  function easier() { if (window.Effects.lower()) toast('Picture quality lowered to ' + window.Effects.names[window.Effects.level] + ' to keep the game smooth'); else if (ratio > full * .55) { ratio = Math.max(full * .55, ratio * .85); renderer.setPixelRatio(ratio); } steady(); }
  function better() { // after a long smooth spell: back up one step, resolution first
    calm = 0; if (ratio < full) { ratio = Math.min(full, ratio / .85); renderer.setPixelRatio(ratio); } else if (!window.Effects.raise()) return; since = 0; steady();
  }
  function frame(t) {
    requestAnimationFrame(frame); if (limit) { const step = 1000 / limit; if (t < due - 4) return; due = Math.max(due + step, t); } // 60 a second on fast screens too: cooler graphics card, longer battery
    const raw = (t - last) / 1000, dt = Math.min(raw, .1); last = t;
    const UI = window.UI, live = UI.playing || UI.title; if (UI.blocked || !live && ++idle % 6) return; // paused: the picture is redrawn now and then, to spare the battery
    if (live) advance(dt); draw(live ? dt : 0); if (!UI.playing) { steady(); fpsT = 0; return; } countFps(t);
    // Below about 54 fps for two spells of 2 seconds in a row: fewer effects, and after that a lower resolution. One hitch counts little. After 30 smooth seconds one step is tried back up; if that fails, the next try waits four times as long.
    if (raw < .5) { frames++; sum += Math.min(raw, .05); if (sum > 2) { const slow = sum / frames > .0185; bad = slow ? bad + 1 : Math.min(bad, 0); calm = slow ? 0 : calm + 1; since++; sum = frames = 0; if (!window.LOCK_RESOLUTION) { if (bad >= 2) { if (since < 8) patience *= 4; easier(); } else if (calm >= patience) better(); } } }
  }

  function* parts() {
    yield* W.build(); yield ['Switching on the lights', .612]; scene.add(W.group, window.Traffic.group, window.Metro.group, window.Grass.mesh, window.Lake.group);
    yield ['Switching on the lights', .613, window.Sun.ready]; window.Rain.init(renderer, scene); window.Particles.init(scene); Air.init(renderer, scene, sunLight); window.Effects.init(renderer, scene); W.release(W.group);
    $('mapbox').append(W.map);
    paintLand(); big.width = W.map.width; big.height = W.map.height;
    if (window.MOBILE) window.Traffic.level = 1; car = new window.Car(); scene.add(car.g); car.toRoad(START.x, START.z, 5); { const l = window.Landmarks.find(l => l.name === 'Durgam Cheruvu Lakefront'); if (l && !window.MANUAL_LOOP) { goTo(l); spin = -3; } } // the first picture is the lake, seen over the car
    window.Platform.guard(renderer.domElement); { const b = window.Platform.back(); if (b) car.toRoad(b.x, b.z, 5); }
    window.Game = { drawMap: drawBig, marks, visit, setQuality, toast, press: code => dispatchEvent(new KeyboardEvent('keydown', { code })), get view() { return view; }, get limit() { return limit; }, set limit(v) { limit = v; }, get sharpness() { return ratio / full; }, goTo, car, inp, advance, draw, renderer, scene, camera, setView: v => { view = v; snap = true; }, snap: () => { snap = true; } };
    W.everything(); W.group.traverse(o => { const d = o.material && o.material.defines; if (d && ('AIR_GROUND' in d || 'AIR_WATER' in d) || o.isLineSegments) o.layers.set(1); }); for (const t of window.Facades.tiles) for (const m of t.near.children) m.layers.set(1); window.Grass.mesh.layers.set(1); window.UI.init();
    yield ['Preparing the picture', .665]; const ready = window.Effects.warm(camera); yield ['Preparing the picture', .905, ready]; yield ['Preparing the picture', 1]; draw(0); // the first picture is the slowest: it is drawn behind the loading screen
  }
  window.Loading.run(parts()).then(() => { window.UI.start(); if (!window.MANUAL_LOOP) requestAnimationFrame(t => { last = t; frame(t); }); }, e => { window.Loading.fail('The city could not be built. Reload the page to try again.'); throw e; });
})();
