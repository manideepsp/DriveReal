// Particles: spray, thrown water, exhaust, dust, tyre smoke, sparks, steam and leaves, in one draw call.
// A particle is written once, at birth. The graphics card works out its whole flight from that, so living particles cost the processor nothing.
(function () {
  'use strict';
  const T = THREE, A = window.Air, X = window.Particles = { N: window.MOBILE ? 320 : 1500, t: 0, on: true, born: {} }, F = 12, r = Math.random;
  //         kind: drag, pull up or down, growth, density, life, colour
  const KINDS = { spray: [2.6, -.9, 2.8, .095, .7, [.8, .84, .88]], drop: [.5, -9.8, 0, .75, .7, [.9, .95, 1]], exhaust: [1.6, .35, 5, .17, 1.7, [.3, .3, .32]], dust: [1.7, .12, 3.4, .22, 2.2, [.86, .66, .43]], smoke: [1.4, .4, 3.6, .24, 1.9, [.82, .82, .84]], spark: [.8, -9.8, 0, 1, .55, [14, 6, 1.6]], steam: [.9, .3, 3.2, .16, 2.4, [.95, .95, .95]], leaf: [1.2, 0, 0, 1, 6, [.42, .36, .1]], chip: [.6, -9.8, 0, 1, 1.1, [.75, .78, .8]] }, ID = Object.keys(KINDS), V = Object.values(KINDS);
  const u = Object.assign({ t: { value: 0 }, tone: { value: new T.Vector3(.6, .6, .6) } }, A.u);
  let mesh, buf, at = 0, from = 0, count = 0, until = 0;

  X.init = function (scene) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); buf = new T.InstancedInterleavedBuffer(new Float32Array(X.N * F).fill(-99), F); buf.setUsage(T.DynamicDrawUsage);
    for (const [k, n, o] of [['p0', 3, 0], ['v0', 3, 3], ['q', 4, 6], ['e', 2, 10]]) g.setAttribute(k, new T.InterleavedBufferAttribute(buf, n, o)); g.instanceCount = X.N;
    const table = (n, f) => `float ${n}(int k){ return ${V.map((v, i) => i < V.length - 1 ? `k == ${i} ? ${f(v).toFixed(3)} : ` : f(v).toFixed(3)).join('')}; }\n`;
    mesh = X.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `
      ${window.Hills.GLSL} attribute vec3 p0, v0; attribute vec4 q; attribute vec2 e; uniform float t; uniform vec3 tone; varying vec2 c; varying float a, up, seed; varying vec3 col; flat varying int kind;
      ${A.LIGHT}${table('drag', v => v[0])}${table('pull', v => v[1])}${table('grow', v => v[2])}${table('dense', v => v[3])}
      vec3 paint(int k){ return ${V.map((v, i) => (i < V.length - 1 ? `k == ${i} ? ` : '') + `vec3(${v[5].map(n => n.toFixed(2))})` + (i < V.length - 1 ? ' : ' : '')).join('')}; }
      void main(){ float s = t - q.x, n = s / q.y; kind = int(q.w + .5); if (n < 0. || n >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
        float k = drag(kind), f = exp(-k * s); vec3 w = p0 + v0 * (1. - f) / k + vec3(.25, .5 * pull(kind) * s, .15) * s, sp = v0 * f + vec3(0., pull(kind) * s, 0.); seed = e.x; c = position.xy; float z = q.z * (1. + grow(kind) * n);
        vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), hi = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), o;
        if (kind == 1 || kind == 5 || kind == 8) { vec3 d = normalize(sp + 1e-4), side = normalize(cross(d, cameraPosition - w)); o = d * c.y * (z + length(sp) * .012) + side * c.x * z * .45; if (w.y < e.y) a = 0.; else a = 1. - n * n; }
        else if (kind == 7) { float b = seed * 40. + s * (2. + seed * 2.), y = seed * 90. + s * 1.7; w.y = max(e.y + .03, p0.y - s * .95); if (w.y > e.y + .04) w.xz += vec2(sin(s * 2.1 + seed * 30.), cos(s * 1.7 + seed * 50.)) * .35; else { b = 0.; y = seed * 6.; } vec3 ax = vec3(cos(y), 0., sin(y)), ay = vec3(-sin(y) * cos(b), sin(b), cos(y) * cos(b)); o = (ax * c.x * .55 + ay * c.y) * z; a = smoothstep(0., .06, n) * (1. - smoothstep(.85, 1., n)); }
        else { float b = seed * 6.28 + s * (seed - .5) * 1.4; vec2 m = mat2(cos(b), sin(b), -sin(b), cos(b)) * c; o = (rt * m.x + hi * m.y) * z; a = smoothstep(0., .12, n) * pow(1. - n, 1.4) * smoothstep(.8, 3., distance(cameraPosition, w)); }
        w += o; up = (w.y - e.y) / max(z * .6, .05); a *= dense(kind); col = paint(kind); if (kind != 5) col *= tone + lampLight(w) * .8; w.y += hill(p0); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `varying vec2 c; varying float a, up, seed; varying vec3 col; flat varying int kind;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
      void main(){ float d = length(c), k = a; vec3 o = col; if (kind == 1 || kind == 5 || kind == 8) k *= 1. - smoothstep(.3, 1., d); else if (kind == 7) { if (abs(c.x) > (1. - c.y * c.y) * .9) discard; o *= .7 + .5 * seed + .25 * step(abs(c.x), .06); }
        else { k *= smoothstep(1., .15, d + (no(c * 2.2 + seed * 60.) - .5) * .5) * smoothstep(0., 1., up); if (k < .003) discard; } // a ragged puff that fades where it meets the ground
        gl_FragColor = vec4(o, k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
    mesh.frustumCulled = false; mesh.renderOrder = 490; mesh.layers.set(1); mesh.visible = false; scene.add(mesh);
  };

  X.add = function (kind, x, y, z, vx, vy, vz, size, ground = 0, life = 1) {
    const k = ID.indexOf(kind), l = V[k][4] * life * (.75 + r() * .5); buf.array.set([x, y, z, vx, vy, vz, X.t, l, size, k, r(), ground], at * F); at = (at + 1) % X.N; count++; until = Math.max(until, X.t + l); X.born[kind] = (X.born[kind] || 0) + 1;
  };
  X.alive = kind => { let n = 0; const k = ID.indexOf(kind); for (let i = 0; i < X.N; i++) { const o = i * F; if ((k < 0 || buf.array[o + 9] === k) && buf.array[o + 6] >= 0 && X.t - buf.array[o + 6] < buf.array[o + 7]) n++; } return n; };

  // The puddles of the road shader (air.js), in the same single precision, so that water flies where water is seen
  const f32 = Math.fround, fr = v => f32(v - Math.floor(v)), hash = (x, y) => { let a = fr(f32(x * f32(123.34))), b = fr(f32(y * f32(456.21))); const d = f32(a * f32(a + f32(45.32)) + b * f32(b + f32(45.32))); a = f32(a + d); b = f32(b + d); return fr(f32(a * b)); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
  X.puddle = (x, z) => noise(x * .085, z * .085) * .62 + noise(x * .37 + 5, z * .37 + 5) * .38 > .56;

  let hit = 0, trees = null, stalls = null, near = [], look = 0;
  X.step = function (dt, car) {
    X.t += dt; if (!X.on || !dt) return; const wet = !!A.wet, P = X.add, times = k => { for (let i = Math.floor(k * dt + r()); i > 0; i--) return i; return 0; }, j = s => (r() - .5) * s, few = window.MOBILE ? .35 : 1;
    const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw), v = car.speed, av = Math.abs(v), g = car.y, side = car.vx * -fz + car.vz * fx, dir = Math.sign(v), dirt = !car.road || car.road.type === 'track';
    const wheel = (f, s) => [car.x + fx * f - fz * s, car.z + fz * f + fx * s];
    if (wet) {
      if (av > 3) for (let i = times(av * 5 * few); i > 0; i--) { const s = r() < .5 ? -1 : 1, [x, z] = wheel(-dir * (1.3 + r() * .6), s * .77); P('spray', x, g + .15, z, car.vx * .35 + j(1.4), .5 + r() * av * .085, car.vz * .35 + j(1.4), .2 + av * .016, g); }
      if (av > 4 && g < .5) for (const s of [-1, 1]) { const [x, z] = wheel(dir * 1.3, s * .77); if (X.puddle(x, z)) for (let i = times(av * 7 * few); i > 0; i--) { const o = 1 + r() * av * .2; P('drop', x + j(.3), g + .06, z + j(.3), car.vx * .55 - fz * s * o + j(.8), 1 + r() * av * .17, car.vz * .55 + fx * s * o + j(.8), .012 + r() * .014, g); if (i % 4 === 0) P('spray', x, g + .15, z, car.vx * .5 - fz * s * o, .8 + r(), car.vz * .5 + fx * s * o, .3, g); } }
    } else {
      if (dirt && av > 2 && g < .5) for (let i = times(av * 3 * few); i > 0; i--) { const s = r() < .5 ? -1 : 1, [x, z] = wheel(-dir * 1.4, s * .77); P('dust', x, g + .15, z, car.vx * .25 + j(1.2), .4 + r() * .8, car.vz * .25 + j(1.2), .3 + av * .02, g); }
      const slide = Math.abs(side) > 2 || car.braking && av > 13; if (!dirt && slide && av > 4) for (let i = times(60 * few); i > 0; i--) { const s = r() < .5 ? -1 : 1, [x, z] = wheel(-1.35, s * .77); P('smoke', x, g + .1, z, car.vx * .18 + j(.8), .3 + r() * .5, car.vz * .18 + j(.8), .22, g); }
    }
    if (car.hit > hit + .12) { const [nx, nz] = car.struck || [fx, fz], f = Math.min(1, car.hit); for (let i = 0; i < 26 * f * few; i++) P('spark', car.x + nx * 1.1 + fx * 1.2 * (nx * fx + nz * fz), g + .45 + r() * .3, car.z + nz * 1.1 + fz * 1.2 * (nx * fx + nz * fz), -nx * r() * 4 + j(5), 1 + r() * 3.5, -nz * r() * 4 + j(5), .012, g); if (f > .3) for (let i = 0; i < 34 * f * few; i++) P('chip', car.x + nx * 1.1 + fx * 1.2 * (nx * fx + nz * fz), g + .4 + r() * .5, car.z + nz * 1.1 + fz * 1.2 * (nx * fx + nz * fz), car.vx * .4 - nx * r() * 3 + j(6), 1 + r() * 3, car.vz * .4 - nz * r() * 3 + j(6), .016 + r() * .03, g); } hit = car.hit; // sparks, and bits of glass and plastic
    if (car.damage > .35) for (let i = times(16 * car.damage * few); i > 0; i--) P(car.damage > .75 ? 'smoke' : 'steam', car.x + fx * 1.5 + j(.6), g + .95, car.z + fz * 1.5 + j(.6), car.vx * .5 + j(.3), .9 + r() * .6, car.vz * .5 + j(.3), .14, g); // a broken radiator
    for (const o of window.Traffic.vehicles) { const d = Math.abs(o.x - car.x) + Math.abs(o.z - car.z); if (d > 75) continue; const y = o.y || 0, b = -o.k.hl, w = o.k.c ? o.k.w * .4 : 0, big = o.k.k === 'bus';
      if (wet && o.v > 4) for (let i = times(o.v * (o.k.c === 3 ? 2.2 : 1) * few); i > 0; i--) { const s = r() < .5 ? -1 : 1; P('spray', o.x + o.hx * b * .8 + o.hz * w * s, y + .14, o.z + o.hz * b * .8 - o.hx * w * s, o.hx * o.v * .35 + j(1.2), .5 + r() * o.v * .08, o.hz * o.v * .35 + j(1.2), .2 + o.v * .015, y); }
      if (d < 50 && (big || o.k.k === 'auto' || o.k.k === 'van')) for (let i = times((o.v < 5 ? 7 : 4) * few); i > 0; i--) P('exhaust', o.x + o.hx * b + o.hz * w * .7, y + (big ? .5 : .32), o.z + o.hz * b - o.hx * w * .7, o.hx * (o.v * .3 - .8) + j(.3), .15 + r() * .3, o.hz * (o.v * .3 - .8) + j(.3), big ? .16 : .1, y); }
    if ((look -= dt) <= 0) { look = 1; trees = trees || window.World.treeSpots || []; stalls = stalls || window.Street.items.stalls; const c = o => Math.abs(o.x - car.x) < 38 && Math.abs(o.z - car.z) < 38; near = [trees.filter(c), stalls.filter(c)]; }
    if (near.length) { const [t, s] = near; if (t.length && !wet) for (let i = times(Math.min(5, t.length * .45) * few); i > 0; i--) { const o = t[r() * t.length | 0], a = r() * 6.28, l = r() * 2.4; P('leaf', o.x + Math.cos(a) * l, 3.2 + r() * 1.6, o.z + Math.sin(a) * l, 0, 0, 0, .045 + r() * .03, 0); } for (const o of s) if (times(2.5 * few)) P('steam', o.x + Math.sin(o.r) * .75 + j(.2), 1.1, o.z + Math.cos(o.r) * .75 + j(.2), j(.1), .35, j(.1), .06, 0); }
  };
  X.draw = function () { // send only the particles born since the last picture
    mesh.visible = X.on && X.t < until; u.t.value = X.t; u.tone.value.copy(A.tone); if (!count) return; buf.clearUpdateRanges(); if (count >= X.N) buf.addUpdateRange(0, X.N * F); else if (from + count <= X.N) buf.addUpdateRange(from * F, count * F); else { buf.addUpdateRange(from * F, (X.N - from) * F); buf.addUpdateRange(0, (from + count - X.N) * F); } buf.needsUpdate = true; from = at; count = 0;
  };
})();