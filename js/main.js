// Scene, camera, input, HUD and the main loop.
(function () {
  'use strict';
  const T = THREE, W = window.World, $ = id => document.getElementById(id);
  const SUN = new T.Vector3(-.5, .62, .42).normalize(), HAZE = new T.Color('#d3d5d0');
  const START = { x: -355, z: -480 }; // HITEC City Road, near Cyber Towers

  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { $('load').textContent = 'This game needs WebGL. Turn on hardware acceleration in your browser settings and reload.'; return; }
  let ratio = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
  document.body.prepend(renderer.domElement);

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(62, 1, .3, 6000);
  scene.fog = new T.FogExp2(HAZE, .00085);
  const sky = new T.Mesh(new T.SphereGeometry(4500, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { sun: { value: SUN }, haze: { value: HAZE }, top: { value: new T.Color('#5a8fc4') } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 sun, haze, top; varying vec3 d;
      void main(){ vec3 v = normalize(d); float h = max(v.y, 0.), s = max(dot(v, sun), 0.);
        vec3 c = mix(haze, top, 1. - exp(-h * 3.2)); c += vec3(1., .85, .6) * (pow(s, 12.) * .18 + pow(s, 900.) * 6.);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  sky.renderOrder = -200; sky.frustumCulled = false;
  const sunLight = new T.DirectionalLight('#fff0d6', 3.1); sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048);
  Object.assign(sunLight.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 10, far: 600 }); sunLight.shadow.bias = -.0004; sunLight.shadow.normalBias = .12;
  scene.add(sunLight, sunLight.target);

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
    if (e.code === 'KeyR') { car.toRoad(car.x, car.z, 1); snap = true; }
    if (e.code === 'KeyM' || (e.code === 'Escape' && bigMap)) toggleMap();
  });
  addEventListener('keyup', e => { if (KEYS[e.code]) inp[KEYS[e.code]] = false; });
  addEventListener('blur', () => { for (const k in inp) inp[k] = false; });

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
    const fov = 62 + Math.min(12, Math.abs(v) * .3); if (Math.abs(fov - camera.fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
    snap = false;
  }

  // ---------------------------------------------------------------- HUD
  const mini = $('mini'), mg = mini.getContext('2d'), big = $('big'), bg = big.getContext('2d');
  function arrow(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(-car.yaw); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .7, r * .8); g.lineTo(0, r * .4); g.lineTo(-r * .7, r * .8); g.closePath(); g.fillStyle = '#b3161b'; g.strokeStyle = '#fff'; g.lineWidth = r * .22; g.stroke(); g.fill(); g.restore(); }
  function drawMini() {
    const s = W.mapScale, w = mini.width, h = mini.height, span = 560 * s, sh = span * h / w; mg.fillStyle = '#d8d3c5'; mg.fillRect(0, 0, w, h);
    mg.drawImage(W.map, (car.x - W.bounds.x0) * s - span / 2, (car.z - W.bounds.z0) * s - sh / 2, span, sh, 0, 0, w, h); arrow(mg, w / 2, h / 2, 13);
  }
  function drawBig() {
    bg.drawImage(W.map, 0, 0); const s = W.mapScale; bg.textAlign = 'center'; bg.lineJoin = 'round';
    bg.font = '600 44px "Segoe UI", system-ui, sans-serif';
    for (const [n, x, z] of [['HITEC City', -65, -550], ['Madhapur', 800, 561], ['Kondapur', -1160, -1410], ['Ayyappa Society', 672, -386], ['Kavuri Hills', 1100, 825], ['Durgam Cheruvu', 640, 1250]]) { const X = (x - W.bounds.x0) * s, Y = (z - W.bounds.z0) * s; bg.strokeStyle = 'rgba(255,255,255,.9)'; bg.lineWidth = 10; bg.strokeText(n, X, Y); bg.fillStyle = '#2b2a26'; bg.fillText(n, X, Y); }
    arrow(bg, (car.x - W.bounds.x0) * s, (car.z - W.bounds.z0) * s, 36);
  }
  function toggleMap() { bigMap = !bigMap; $('mapwrap').hidden = !bigMap; if (bigMap) drawBig(); }
  mini.addEventListener('click', toggleMap); $('close').addEventListener('click', toggleMap);
  big.addEventListener('click', e => { const r = big.getBoundingClientRect(); car.toRoad((e.clientX - r.left) / r.width * big.width / W.mapScale + W.bounds.x0, (e.clientY - r.top) / r.height * big.height / W.mapScale + W.bounds.z0, 1); snap = true; toggleMap(); });
  let hudT = 0;
  function hud(dt) {
    $('kmh').textContent = Math.round(Math.abs(car.speed) * 3.6);
    if ((hudT -= dt) > 0) return; hudT = .15; drawMini();
    $('road').textContent = car.road ? car.road.name || { service: 'Service road', residential: 'Residential street', living_street: 'Residential street', track: 'Dirt track' }[car.road.type] || 'Unnamed road' : 'Off road';
    const l = W.landmark(car.x, car.z); $('near').textContent = car.edge ? 'Edge of the map' : l ? 'Near ' + l : ''; $('gear').textContent = car.speed < -.3 ? 'R' : 'D';
  }

  // ---------------------------------------------------------------- loop
  const H = 1 / 120; let acc = 0, last = 0, slow = 0, frames = 0;
  function advance(dt) { acc += dt; while (acc >= H) { car.step(H, inp); acc -= H; } }
  function draw(dt) {
    moveCamera(dt); sky.position.copy(camera.position);
    const q = 220 / 2048 * 4, sx = Math.round(car.x / q) * q, sz = Math.round(car.z / q) * q; // coarse steps keep shadow edges from crawling
    sunLight.target.position.set(sx, 0, sz); sunLight.position.copy(sunLight.target.position).addScaledVector(SUN, 300);
    renderer.render(scene, camera); hud(dt);
  }
  function frame(t) {
    requestAnimationFrame(frame); const raw = (t - last) / 1000, dt = Math.min(raw, .1); last = t;
    if (!bigMap) advance(dt);
    draw(dt);
    if (raw < .5 && ++frames > 60) { slow = slow * .97 + raw * .03; if (slow > .03 && ratio > .7) { ratio = Math.max(.7, ratio * .85); renderer.setPixelRatio(ratio); frames = 0; slow = 0; } } // drop resolution on slow GPUs
  }

  setTimeout(() => {
    W.build(); scene.add(W.group, sky);
    const env = new T.Scene(), sky2 = sky.clone(); sky2.material = sky.material.clone(); sky2.material.uniforms.top.value.set('#a3adb5'); env.add(sky2); // greyer sky for ambient light keeps shadows neutral
    const under = new T.Mesh(new T.CircleGeometry(4000, 24), new T.MeshBasicMaterial({ color: '#8f8a76' })); under.rotation.x = -Math.PI / 2; under.position.y = -40; env.add(under);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0, 1, 6000).texture; scene.environmentIntensity = .95;
    big.width = W.map.width; big.height = W.map.height;
    car = new window.Car(); scene.add(car.g); car.toRoad(START.x, START.z, 5);
    $('load').remove(); $('hud').hidden = false;
    window.Game = { car, inp, advance, draw, renderer, scene, camera, setView: v => { view = v; snap = true; }, snap: () => { snap = true; } };
    if (!window.MANUAL_LOOP) requestAnimationFrame(t => { last = t; frame(t); });
  }, 60);
})();
