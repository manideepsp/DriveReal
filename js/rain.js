// Rain: falling drops, splashes, umbrellas, and the mirror picture the puddles show.
(function () {
  'use strict';
  const T = THREE, A = window.Air, X = window.Rain = { mirror: !window.MOBILE, lens: 1, cover: 0, group: new T.Group() }, U = A.u, fract = v => v - Math.floor(v);
  const u = { t: U.nTime, cam: { value: new T.Vector3() }, go: { value: new T.Vector3() }, tone: { value: A.tone }, cover: { value: 0 }, ground: { value: 0 }, scale: { value: 500 } };
  let drops, splash, umb, rt, mcam, renderer, scene, cover = 0, ct = 0, turn = 0;

  function build() {
    // drops: thin ribbons turned to the camera. corner: x is the side, y the end
    const n = window.MOBILE ? 1500 : 5200, g = new T.BufferGeometry(), p = new Float32Array(n * 12), e = new Float32Array(n * 8), ix = []; for (let i = 0; i < n; i++) { const a = [fract(i * .7548776), fract(i * .5698402 + .3), fract(i * .3819660 + .7)]; for (let k = 0; k < 4; k++) { p.set(a, i * 12 + k * 3); e.set([k & 1 ? 1 : -1, k >> 1], i * 8 + k * 2); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('corner', new T.BufferAttribute(e, 2)); g.setIndex(ix); Object.assign(u, U);
    drops = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'uniform float t, cover, scale; uniform vec3 cam, go, tone; attribute vec2 corner; varying float a, x; varying vec3 c;\n' + A.LIGHT + 'const vec3 B = vec3(34., 17., 34.); const vec3 V = vec3(1.6, -15., .9); void main(){ vec3 q = mod(position * B + V * t * (.85 + .3 * position.x) - cam, B) - B * .5; float d = length(q.xz); a = (1. - smoothstep(11., 17., d)) * mix(1., smoothstep(7., 13., d), cover) * smoothstep(.6, 2., d) * (1. - corner.y * .6); vec3 s = V - go, w = cam + q; c = tone + lampLight(w) * 1.3; w -= s * .024 * corner.y; vec3 side = normalize(cross(s, q)); float px = d / scale, wide = max(.0035, px * .6); a *= min(1., .0035 * (.7 + .8 * position.y) / wide + .28); w += side * corner.x * wide; x = corner.x; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); if (w.y < 0.) a = 0.; }',
      fragmentShader: 'varying float a, x; varying vec3 c; void main(){ gl_FragColor = vec4(c, a * (1. - x * x * .8) * .5);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    const m = window.MOBILE ? 180 : 650, sg = new T.BufferGeometry(), sp = new Float32Array(m * 3); for (let i = 0; i < m; i++) sp.set([i, fract(i * .618034), fract(i * .4142)], i * 3); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
    splash = new T.Points(sg, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
      vertexShader: window.Hills.GLSL + 'uniform float t, ground, scale, cover; uniform vec3 cam, tone; varying float a, k; varying vec3 c;\n' + A.LIGHT + 'float h(float n){ return fract(sin(n) * 43758.5453); } void main(){ float o = t * 4.5 + position.y, i = floor(o); k = fract(o); vec2 r = vec2(h(position.x * 1.31 + i * 7.7), h(position.x * 2.17 + i * 3.3)) * 30.; vec2 q = mod(r - cam.xz, 30.) - 15.; float d = length(q); a = (1. - k) * (1. - smoothstep(9., 15., d)) * mix(1., smoothstep(7., 13., d), cover); vec3 w = vec3(q.x + cam.x, ground + .05, q.y + cam.z); c = tone + lampLight(w); w.y += hill(w); vec4 p = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(40., (.05 + .13 * k) * scale / max(-p.z, .5)); }',
      fragmentShader: 'varying float a, k; varying vec3 c; void main(){ vec2 p = gl_PointCoord * 2. - 1.; p.y *= 2.2; float d = length(p); float r = smoothstep(.95, .75, d) * smoothstep(.35, .7, d) * .7 + smoothstep(.3, .0, length(vec2(p.x, p.y + .4))) * (1. - k); gl_FragColor = vec4(c * 1.1, a * r * .45);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    const cone = new T.ConeGeometry(.62, .26, 8, 1, true); cone.translate(0, 2.08, 0); umb = new T.InstancedMesh(cone, new T.MeshStandardMaterial({ roughness: .5, side: T.DoubleSide }), 160); umb.count = 0; umb.setColorAt(0, new T.Color()); umb.castShadow = true;
    for (const o of [drops, splash, umb]) { o.frustumCulled = false; X.group.add(o); } drops.renderOrder = 500; splash.renderOrder = 480; X.group.visible = false;
  }
  X.init = function (r, s) { renderer = r; scene = s; build(); s.add(X.group); mcam = new T.PerspectiveCamera(); };

  X.step = function (dt, car) {
    if (!A.wet) return;
    if ((ct -= dt) <= 0) { ct = .2; const c = u.cam.value; let up = false; for (const s of window.World.util.roadGrid.at(c.x, c.z)) if (s.r.bridge) { const n = window.World.nearest(s, c.x, c.z), h = s.ah + (s.bh - s.ah) * n.t; if (n.d < s.hw && h > c.y + 1) up = true; } for (const S of window.Metro.stations) { const l = S.loc(c.x, c.z); if (Math.abs(l[0]) < S.HL && Math.abs(l[1]) < 9) up = true; } X.sheltered = up; }
    cover += ((X.sheltered ? 1 : 0) - cover) * Math.min(1, dt * 4); X.cover = u.cover.value = cover;
  };
  const o = new T.Object3D(), k = new T.Color();
  X.draw = function (camera, car) { // once a frame, before the scene is drawn
    const on = !!A.wet; X.group.visible = on; if (!on) { mirror(camera, car); return; }
    u.cam.value.copy(camera.position); u.go.value.set(car.vx, 0, car.vz); u.ground.value = car.y; u.scale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
    let n = 0; for (const p of window.Traffic.people.concat(window.Traffic.crossers)) { if ((p.y || 0) > 1 || p.h * 977 % 1 > .6 || n >= 160) continue; o.position.set(p.x, 0, p.z); o.rotation.set(0, p.yaw, .06); o.scale.setScalar(p.h); o.updateMatrix(); umb.setMatrixAt(n, o.matrix); umb.setColorAt(n++, k.set(p.h * 331 % 1 < .5 ? '#16181c' : p.top)); } umb.count = n; umb.instanceMatrix.needsUpdate = umb.instanceColor.needsUpdate = true;
    mirror(camera, car);
  };
  const d = new T.Vector3(), up = new T.Vector3(), size = new T.Vector2(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), plane = new T.Plane(), cp = new T.Vector4(), cq = new T.Vector4(), Y = new T.Vector3(0, 1, 0);
  X.size = .5; // share of the screen size, by quality level (effects.js)
  // Is the lake near enough to need a mirror? A few hundred points of it are kept for that.
  let lake = null, far = 1e9, lt = 0; function shore(camera) { const p = camera.position; camera.getWorldDirection(d); const l = Math.hypot(d.x, d.z) || 1, fx = d.x / l, fz = d.z / l; if (!lake) { lake = []; for (const m of window.World.group.children) if (m.material && m.material.defines && 'AIR_WATER' in m.material.defines) { const a = m.geometry.attributes.position.array, step = Math.max(1, Math.floor(a.length / 3 / 600)) * 3; for (let i = 0; i < a.length; i += step) lake.push(a[i], a[i + 2]); } } let b = 1e9; for (let i = 0; i < lake.length; i += 2) { const x = lake[i] - p.x, z = lake[i + 1] - p.z, q = x * x + z * z; if (q < b && (q < 1600 || x * fx + z * fz > .4 * Math.sqrt(q))) b = q; } return Math.sqrt(b); } // only water in front counts
  let was = -1;
  function mirror(camera, car) { // which height is the mirror at, and is there anything to reflect in it
    const p = camera.position, w = window.World; if (--lt <= 0) { lt = 20; far = X.shore = shore(camera); } const deck = car.deck && car.y > .5, wet = !!A.wet; X.lake = far < 170 && !(wet && deck); const shoreY = X.lake && window.Hills.lakeAt(p.x + d.x * far, p.z + d.z * far), real = !!shoreY && (!wet || far < 25); X.level = real ? shoreY.y + .05 - window.Hills.base : wet && deck ? car.y : 0; // a lake lies at its own height, a puddle under the wheels
    const on = X.mirror && p.y > X.level + .2 && (wet || X.lake), k = !wet ? Math.min(1, (170 - far) / 50) : !deck ? 1 : 1 - Math.min(1, Math.max(0, (Math.abs(car.slope) - .012) / .03)); if (!on || k <= 0) { U.nMirOn.value = 0; return; }
    turn = A.tick === was ? turn + 1 : (was = A.tick); if (turn % 3 === 1 || !rt || Math.abs(U.nMirY.value - X.level) > .3) reflect(camera, real); U.nMirOn.value = k; U.nMirLake.value = real ? 1 : 0; // every third frame, never together with the wide shadow map; the matrix belongs to the picture, so nothing swims
  }
  function reflect(camera, real) { // the same view from under the road. Things on layer 1 (ground, marks, grass, small details) cannot be seen in it and are left out
    renderer.getDrawingBufferSize(size); const w = Math.max(64, size.x * X.size | 0), h = Math.max(64, size.y * X.size | 0), L = X.level; if (!rt) rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); else if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    camera.updateMatrixWorld(); d.set(0, 0, -1).transformDirection(camera.matrixWorld); up.set(0, 1, 0).transformDirection(camera.matrixWorld); const p = camera.position, py = real ? p.y : p.y - (window.Hills.h(p.x, p.z, window.Game ? window.Game.car.y : 0) - window.Hills.base), my = 2 * L - py; mcam.position.set(p.x, my, p.z); mcam.up.set(up.x, -up.y, up.z); mcam.lookAt(p.x + d.x, my - d.y, p.z + d.z); mcam.fov = camera.fov; mcam.aspect = camera.aspect; mcam.near = .3; mcam.far = 900; mcam.updateProjectionMatrix(); mcam.updateMatrixWorld();
    // slant the near plane so that it lies on the water: nothing below it is drawn
    plane.setComponents(0, 1, 0, -(L + .02)).applyMatrix4(mcam.matrixWorldInverse); const e = mcam.projectionMatrix.elements; cp.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); cq.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(cq)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    U.nMirM.value.copy(bias).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse); U.nMirY.value = L; const sh = renderer.shadowMap.autoUpdate, vis = X.group.visible; U.nMir.value = X.blank; U.nMirOn.value = 0; renderer.shadowMap.autoUpdate = false; X.group.visible = false; const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); window.Hills.lift(real); renderer.render(scene, mcam); window.Hills.lift(1); renderer.setRenderTarget(old); /* puddles: the city on the flat map, which near the car is the same */ X.calls = renderer.info.render.calls; renderer.shadowMap.autoUpdate = sh; X.group.visible = vis; U.nMir.value = rt.texture;
  }  X.blank = U.nMir.value;
})();