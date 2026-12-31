// Rain: falling drops, splashes, tyre spray, umbrellas, and the mirror picture the puddles show.
(function () {
  'use strict';
  const T = THREE, A = window.Air, X = window.Rain = { mirror: !window.MOBILE, group: new T.Group() }, U = A.u, fract = v => v - Math.floor(v);
  const u = { t: U.nTime, cam: { value: new T.Vector3() }, go: { value: new T.Vector3() }, tone: { value: new T.Color() }, cover: { value: 0 }, ground: { value: 0 }, scale: { value: 500 } };
  let drops, splash, spray, umb, rt, mcam, renderer, scene, cover = 0, ct = 0, turn = 0;

  function build() {
    const n = window.MOBILE ? 1600 : 5200, g = new T.BufferGeometry(), p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = [fract(i * .7548776), fract(i * .5698402 + .3), fract(i * .3819660 + .7)]; for (const k of [0, 1]) { p.set(a, i * 6 + k * 3); e[i * 2 + k] = k; } }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('end', new T.BufferAttribute(e, 1));
    drops = new T.LineSegments(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
      vertexShader: 'uniform float t, cover; uniform vec3 cam, go; attribute float end; varying float a; const vec3 B = vec3(34., 17., 34.); const vec3 V = vec3(1.6, -15., .9); void main(){ vec3 q = mod(position * B * (1. + fract(position.yzx * 7.) * .0) + V * t * (.85 + .3 * position.x) - cam, B) - B * .5; float d = length(q.xz); a = (1. - smoothstep(10., 17., d)) * mix(1., smoothstep(7., 13., d), cover) * (1. - end * .7) * smoothstep(.6, 2., d); q += cam - (V - go) * .024 * end; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); if (q.y < .0) a = 0.; }',
      fragmentShader: 'uniform vec3 tone; varying float a; void main(){ gl_FragColor = vec4(tone, a * .42);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    const m = window.MOBILE ? 180 : 650, sg = new T.BufferGeometry(), sp = new Float32Array(m * 3); for (let i = 0; i < m; i++) sp.set([i, fract(i * .618034), fract(i * .4142)], i * 3); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
    splash = new T.Points(sg, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
      vertexShader: 'uniform float t, ground, scale, cover; uniform vec3 cam; varying float a; varying float k; float h(float n){ return fract(sin(n) * 43758.5453); } void main(){ float c = t * 4.5 + position.y, i = floor(c); k = fract(c); vec2 r = vec2(h(position.x * 1.31 + i * 7.7), h(position.x * 2.17 + i * 3.3)) * 30.; vec2 q = mod(r - cam.xz, 30.) - 15.; float d = length(q); a = (1. - k) * (1. - smoothstep(9., 15., d)) * mix(1., smoothstep(7., 13., d), cover); vec4 p = viewMatrix * vec4(q.x + cam.x, ground + .05, q.y + cam.z, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(40., (.05 + .13 * k) * scale / max(-p.z, .5)); }',
      fragmentShader: 'uniform vec3 tone; varying float a, k; void main(){ vec2 p = gl_PointCoord * 2. - 1.; p.y *= 2.2; float d = length(p); float r = smoothstep(.95, .75, d) * smoothstep(.35, .7, d) + smoothstep(.3, .0, length(vec2(p.x, p.y + .4))) * (1. - k); gl_FragColor = vec4(tone * 1.2, a * r * .5);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    // spray behind wheels: a ring of soft puffs
    const N = X.N = window.MOBILE ? 160 : 620, q = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['fade', 2]]) { const a = new T.BufferAttribute(new Float32Array(N * s), s); a.setUsage(T.DynamicDrawUsage); q.setAttribute(k, a); } X.vel = new Float32Array(N * 3); X.life = new Float32Array(N); X.at = 0;
    spray = new T.Points(q, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'uniform float scale; attribute vec2 fade; varying float a; void main(){ a = fade.x; vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = clamp(fade.y * scale / max(-p.z, .5), 1., 170.); if (a <= 0.) gl_Position = vec4(2., 2., 2., 1.); }',
      fragmentShader: 'uniform vec3 tone; varying float a; void main(){ float d = length(gl_PointCoord * 2. - 1.); gl_FragColor = vec4(tone, a * smoothstep(1., .1, d) * .2);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    const cone = new T.ConeGeometry(.62, .26, 8, 1, true); cone.translate(0, 2.08, 0); umb = new T.InstancedMesh(cone, new T.MeshStandardMaterial({ roughness: .5, side: T.DoubleSide }), 160); umb.count = 0; umb.setColorAt(0, u.tone.value); umb.castShadow = true;
    for (const o of [drops, splash, spray, umb]) { o.frustumCulled = false; X.group.add(o); } drops.renderOrder = 500; splash.renderOrder = 480; spray.renderOrder = 490; X.group.visible = false;
  }
  X.init = function (r, s) { renderer = r; scene = s; build(); s.add(X.group); mcam = new T.PerspectiveCamera(); };

  function puff(x, y, z, vx, vy, vz, size) { const i = X.at; X.at = (i + 1) % X.N; const p = spray.geometry.attributes; p.position.array.set([x, y, z], i * 3); X.vel.set([vx, vy, vz], i * 3); X.life[i] = 1; p.fade.array[i * 2 + 1] = size; }
  X.step = function (dt, car) {
    if (!A.wet) return; const r = Math.random, throwUp = (o, fx, fz, v, hl, w, n) => { for (let i = 0; i < n; i++) { const s = r() < .5 ? -1 : 1, b = -hl * (.62 + r() * .35); puff(o.x + fx * b - fz * w * s, o.y + .12, o.z + fz * b + fx * w * s, fx * v * .35 + (r() - .5) * 1.2, .6 + r() * v * .09, fz * v * .35 + (r() - .5) * 1.2, .35 + v * .028); } };
    const chance = k => Math.floor(k * dt + r()); const v = Math.abs(car.speed); if (v > 3) throwUp(car, -Math.sin(car.yaw) * Math.sign(car.speed), -Math.cos(car.yaw) * Math.sign(car.speed), v, 2, .75, chance(v * 5));
    for (const o of window.Traffic.vehicles) if (o.v > 4 && Math.abs(o.x - car.x) + Math.abs(o.z - car.z) < 80) throwUp(o, o.hx, o.hz, o.v, o.k.hl, o.k.c ? o.k.w * .4 : 0, chance(o.v * (o.k.c === 3 ? 2 : .9)));
    const p = spray.geometry.attributes, P = p.position.array, F = p.fade.array; for (let i = 0; i < X.N; i++) { if (X.life[i] <= 0) { F[i * 2] = 0; continue; } X.life[i] -= dt * 1.7; const l = Math.max(0, X.life[i]); for (let k = 0; k < 3; k++) P[i * 3 + k] += X.vel[i * 3 + k] * dt; X.vel[i * 3 + 1] -= 2.6 * dt; if (P[i * 3 + 1] < .05 && car.y < 1) X.vel[i * 3 + 1] = 0; F[i * 2] = l * Math.min(1, (1 - l) * 6); F[i * 2 + 1] += dt * 1.1; } p.position.needsUpdate = p.fade.needsUpdate = true;
    if ((ct -= dt) <= 0) { ct = .2; const c = u.cam.value; let up = false; for (const s of window.World.util.roadGrid.at(c.x, c.z)) if (s.r.bridge) { const n = window.World.nearest(s, c.x, c.z), h = s.ah + (s.bh - s.ah) * n.t; if (n.d < s.hw && h > c.y + 1) up = true; } for (const S of window.Metro.stations) { const l = S.loc(c.x, c.z); if (Math.abs(l[0]) < S.HL && Math.abs(l[1]) < 9) up = true; } X.sheltered = up; }
    cover += ((X.sheltered ? 1 : 0) - cover) * Math.min(1, dt * 4); u.cover.value = cover;
  };
  const o = new T.Object3D(), k = new T.Color();
  X.draw = function (camera, car) { // once a frame, before the scene is drawn
    const on = !!A.wet; X.group.visible = on; U.nMirOn.value = on && X.mirror && rt ? 1 : 0; if (!on) return;
    u.cam.value.copy(camera.position); u.go.value.set(car.vx, 0, car.vz); u.ground.value = car.y; u.scale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); u.tone.value.set(A.time === 'night' ? '#6f7683' : A.time === 'evening' ? '#a39c9a' : '#c6ced3');
    let n = 0; for (const p of window.Traffic.people.concat(window.Traffic.crossers)) { if ((p.y || 0) > 1 || p.h * 977 % 1 > .6 || n >= 160) continue; o.position.set(p.x, 0, p.z); o.rotation.set(0, p.yaw, .06); o.scale.setScalar(p.h); o.updateMatrix(); umb.setMatrixAt(n, o.matrix); umb.setColorAt(n++, k.set(p.h * 331 % 1 < .5 ? '#16181c' : p.top)); } umb.count = n; umb.instanceMatrix.needsUpdate = umb.instanceColor.needsUpdate = true;
    if (X.mirror && (++turn % 2 || !rt)) reflect(camera); // every second frame; the matrix belongs to the picture, so nothing swims
  };
  const d = new T.Vector3(), up = new T.Vector3(), size = new T.Vector2(), bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  function reflect(camera) { // the same view from under the road, at a third of the size
    renderer.getDrawingBufferSize(size); const w = Math.max(64, size.x * .4 | 0), h = Math.max(64, size.y * .4 | 0); if (!rt) rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); else if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    camera.updateMatrixWorld(); d.set(0, 0, -1).transformDirection(camera.matrixWorld); up.set(0, 1, 0).transformDirection(camera.matrixWorld); const p = camera.position; mcam.position.set(p.x, -p.y, p.z); mcam.up.set(up.x, -up.y, up.z); mcam.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z); mcam.fov = camera.fov; mcam.aspect = camera.aspect; mcam.near = .3; mcam.far = 800; mcam.updateProjectionMatrix(); mcam.updateMatrixWorld();
    U.nMirM.value.copy(bias).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse); const keep = U.nMir.value, sh = renderer.shadowMap.autoUpdate, wet = U.nWet.value; U.nMir.value = X.blank; U.nMirOn.value = 0; renderer.shadowMap.autoUpdate = false; X.group.visible = false; const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, mcam); renderer.setRenderTarget(old); X.calls = renderer.info.render.calls; renderer.shadowMap.autoUpdate = sh; X.group.visible = true; U.nMir.value = rt.texture; U.nMirOn.value = 1; U.nWet.value = wet;
  }
  X.blank = U.nMir.value;
})();