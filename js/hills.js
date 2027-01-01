// The lie of the land. Driving, traffic and collisions are worked out on a flat map; the graphics card then lifts everything it draws by the height of the ground at that spot.
// Two heights are kept for each spot: the ground, and the deck of a flyover above it. Things higher than about 4.5 m follow the deck, so piers and pylons stretch from the one to the other by themselves.
// All heights are drawn relative to the ground under the camera, so the camera, the mirror in the puddles and the shaders go on working near height 0.
(function () {
  'use strict';
  const T = THREE, U = {}, X = window.Hills = { on: true, base: 0, stats: {}, u: U }, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const flat = new T.DataTexture(new Float32Array(2), 1, 1, T.RGFormat, T.FloatType); flat.needsUpdate = true;
  U.nHill = { value: flat }; U.nHillBox = { value: new T.Vector4(0, 0, 0, 0) }; U.nHillAt = { value: new T.Vector4(0, 0, 0, 0) }; // box: corner, cells a metre. at: height under the camera, 1 when lifting

  // ------------------------------------------------------------------ every material learns to stand on the ground
  const smooth = Device.smooth && !/[?&]fetch=1/.test(location.search); // one reading of the height map for each point instead of four
  X.GLSL = `
#ifndef HILLS
#define HILLS
  uniform highp sampler2D nHill; uniform vec4 nHillBox, nHillAt; uniform float nPush;
  float hill(vec3 w){ vec2 n = vec2(textureSize(nHill, 0)), g = clamp((w.xz - nHillBox.xy) * nHillBox.z, vec2(0.), max(n - 1.001, 0.)); ${smooth ? 'vec2 h = textureLod(nHill, (g + .5) / n, 0.).rg;' : 'ivec2 i = ivec2(g); vec2 f = g - vec2(i); ivec2 j = min(i + 1, ivec2(n) - 1); vec2 h = mix(mix(texelFetch(nHill, i, 0).rg, texelFetch(nHill, ivec2(j.x, i.y), 0).rg, f.x), mix(texelFetch(nHill, ivec2(i.x, j.y), 0).rg, texelFetch(nHill, j, 0).rg, f.x), f.y);'} return (mix(h.x, h.y, smoothstep(3.5, 5.5, w.y)) - nHillAt.x) * nHillAt.y; }
#endif
`;
  const C = T.ShaderChunk, plain = C.project_vertex; T.ShaderLib.backgroundCube.vertexShader = T.ShaderLib.backgroundCube.vertexShader.replace('#include <project_vertex>', plain); T.ShaderLib.background.vertexShader = T.ShaderLib.background.vertexShader.replace('#include <project_vertex>', plain);
  C.logdepthbuf_pars_vertex += X.GLSL;
  C.project_vertex = plain.replace('mvPosition = modelViewMatrix * mvPosition;', '#ifdef HILL_CAR\nfloat lift = (nHillAt.z - nHillAt.x) * nHillAt.y;\n#elif defined(HILL_ONE) && defined(USE_INSTANCING)\nfloat lift = hill((modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz);\n#else\nfloat lift = hill((modelMatrix * mvPosition).xyz);\n#endif\nmvPosition = modelViewMatrix * mvPosition; mvPosition.xyz += viewMatrix[1].xyz * lift;') + `
#ifdef AIR_PUSH // the layers of the ground lie on one another: each is drawn as if a little further away than the one on top of it
  { vec4 back = projectionMatrix * vec4(mvPosition.xyz * (1. + nPush * (.01 + min(.03, .6 / max(length(mvPosition.xyz), 1.)))), 1.); gl_Position.z = back.z / back.w * gl_Position.w; }
#endif
`;
  C.worldpos_vertex = C.worldpos_vertex.replace(/#endif\s*$/, '\tworldPosition.y += lift;\n#endif');
  C.beginnormal_vertex += `
#ifdef AIR_PUSH // the light falls on a slope
  { vec3 q = (modelMatrix * vec4(position, 1.)).xyz; q.y = 0.; float e = 6.; objectNormal = normalize(objectNormal + vec3(hill(q - vec3(e, 0., 0.)) - hill(q + vec3(e, 0., 0.)), 0., hill(q - vec3(0., 0., e)) - hill(q + vec3(0., 0., e))) / (2. * e)); }
#endif
`;
  const know = s => { s.uniforms.nHill = U.nHill; s.uniforms.nHillBox = U.nHillBox; s.uniforms.nHillAt = U.nHillAt; }; T.Material.prototype.onBeforeCompile = know;

  // Culling: the spheres round the objects are lifted as well
  const old = T.Frustum.prototype.intersectsSphere, ball = new T.Sphere(); T.Frustum.prototype.intersectsSphere = function (s) { if (!U.nHillAt.value.y || s.radius > 2500) return old.call(this, s); ball.center.copy(s.center); const r = Math.min(s.radius, 300); ball.center.y += X.h(s.center.x, s.center.z, s.center.y) - X.base; ball.radius = s.radius + 1 + r * .16; return old.call(this, ball); };

  // ------------------------------------------------------------------ heights
  let nx = 0, nz = 0, q = 6, x0 = 0, z0 = 0, G = null, K = null; // G: ground, K: deck
  const read = (A, x, z) => { if (!A) return 0; const u = clamp((x - x0) / q, 0, nx - 1.001), v = clamp((z - z0) / q, 0, nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * nx + i; return (A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + nx] * (1 - a) + A[o + nx + 1] * a) * b; };
  const step = y => { const t = clamp((y - 3.5) / 2, 0, 1); return t * t * (3 - 2 * t); };
  X.h = (x, z, y = 0) => { const k = step(y), g = read(G, x, z); return k ? g + (read(K, x, z) - g) * k : g; };
  X.up = (x, z, y = 0) => X.h(x, z, y) - X.base; // how far a thing is drawn above its place on the flat map
  X.slope = (x, z, y, fx, fz) => (X.h(x + fx * 4, z + fz * 4, y) - X.h(x - fx * 4, z - fz * 4, y)) / 8;
  // Vehicles are stiff: the whole of one is lifted by the height at its middle and tilted here, along and across. HILL_CAR: the player's, HILL_ONE: each instance by its own place
  X.tilt = (x, z, y, dx, dz, r) => Math.atan((X.h(x + dx * r, z + dz * r, y) - X.h(x - dx * r, z - dz * r, y)) / (2 * r));
  X.seat = (x, z, y) => { U.nHillAt.value.z = X.h(x, z, y); }; X.stiff = { car: null, one: null }; for (const [k, d] of [['car', 'HILL_CAR'], ['one', 'HILL_ONE']]) { const m = X.stiff[k] = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.defines = { [d]: '' }; }
  X.stand = h => { X.base = h; U.nHillAt.value.x = h; };
  X.lift = v => { U.nHillAt.value.y = v && X.on && G ? 1 : 0; };

  X.init = function (parks, roads, mobile) {
    const D = window.GROUND; if (!D) return; const t0 = performance.now(), bin = atob(D.data), n = D.nx * D.nz, h = new Float32Array(n); for (let i = 0; i < n; i++) { let v = bin.charCodeAt(i * 2) | bin.charCodeAt(i * 2 + 1) << 8; if (v > 32767) v -= 65536; h[i] = v / 100; }
    // near roads the slopes are eased, as road builders do; rock faces elsewhere stay
    const near = new Float32Array(n), Q = D.q, W0 = D.nx, H0 = D.nz; for (const r of roads) if (r.rank >= 1 && !r.tunnel) for (let k = 1; k < r.pts.length; k++) { const a = r.pts[k - 1], b = r.pts[k], m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12) || 1; for (let s = 0; s <= m; s++) { const u = Math.round((a[0] + (b[0] - a[0]) * s / m - D.x0) / Q), v = Math.round((a[1] + (b[1] - a[1]) * s / m - D.z0) / Q); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const x = u + i, z = v + j; if (x > 0 && z > 0 && x < W0 - 1 && z < H0 - 1) near[z * W0 + x] = Math.max(near[z * W0 + x], i * i + j * j > 5 ? .5 : 1); } } }
    for (let p = 0; p < 260; p++) for (let z = 1; z < H0 - 1; z++) for (let x = 1 + (z + p & 1); x < W0 - 1; x += 2) { const o = z * W0 + x, w = near[o]; const l = h[o - 1], r = h[o + 1], u = h[o - W0], d = h[o + W0], s = Math.max(Math.abs(l - h[o]), Math.abs(r - h[o]), Math.abs(u - h[o]), Math.abs(d - h[o])) / Q, lim = w ? .065 : .32; if (s > lim) h[o] += ((l + r + u + d) / 4 - h[o]) * (w || .5) * .9; }
    // finer grid
    q = mobile ? 10 : 6; x0 = D.x0; z0 = D.z0; nx = Math.floor((W0 - 1) * Q / q); nz = Math.floor((H0 - 1) * Q / q); G = new Float32Array(nx * nz); const cub = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const u = i * q / Q, v = j * q / Q, a = Math.min(W0 - 2, u | 0), b = Math.min(H0 - 2, v | 0), e = k => { const z = clamp(b + k, 0, H0 - 1) * W0, X_ = m => h[z + clamp(a + m, 0, W0 - 1)]; return cub(X_(-1), X_(0), X_(1), X_(2), u - a); }; G[j * nx + i] = cub(e(-1), e(0), e(1), e(2), v - b); }
    // lakes are level, and their banks rise from them
    X.lakes = []; for (const w of parks) if (w.kind === 'water') { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of w.o) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); } const big = Math.min(b - a, d - c), R = clamp(big * .3, 10, 46), i0 = Math.max(0, Math.floor((a - R - x0) / q)), i1 = Math.min(nx - 1, Math.ceil((b + R - x0) / q)), j0 = Math.max(0, Math.floor((c - R - z0) / q)), j1 = Math.min(nz - 1, Math.ceil((d + R - z0) / q)); if (i1 < i0 || j1 < j0) continue;
      const S = []; for (const p of w.o) S.push(read(G, p[0], p[1])); S.sort((m, k) => m - k); const L = S[Math.floor(S.length * (big > 200 ? .12 : .3))]; X.lakes.push({ o: w.o, y: L, name: w.name, big, x0: a, x1: b, z0: c, z1: d });
      const E = w.o.map((p, k) => { const e = w.o[(k + 1) % w.o.length]; return { ax: p[0], az: p[1], bx: e[0], bz: e[1] }; }); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + i * q, z = z0 + j * q; let m = 0; if (!X.inPoly(w.o, x, z)) { m = 1e9; for (const s of E) m = Math.min(m, X.nearest(s, x, z).d); } const t = clamp((m - q * 1.5) / (R - q * 1.5), 0, 1), k = t * t * (3 - 2 * t), o = j * nx + i; G[o] = L + (G[o] - L) * k; } }
    { // roads lie level from side to side, as they are built: across its width a road has the height of its middle, and the land beside it slopes up or down to meet it
      const all = new Float32Array(nx * nz), sum = new Float32Array(nx * nz), far = new Float32Array(nx * nz).fill(1e9), soft = q * 2.2; let size = 1 << 20, m = 0, at = new Int32Array(size), w4 = new Float32Array(size * 3); // once: which cell takes its height from which place on a road, and how strongly
      for (const r of roads) if (r.drive && !r.bridge && !r.tunnel) for (let k = 1; k < r.pts.length; k++) { const ax = r.pts[k - 1][0], az = r.pts[k - 1][1], dx = r.pts[k][0] - ax, dz = r.pts[k][1] - az, L2 = dx * dx + dz * dz || 1, L = Math.sqrt(L2), R = r.hw + q * 1.5 + soft, i0 = Math.max(0, Math.floor((Math.min(ax, ax + dx) - R - x0) / q)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, ax + dx) + R - x0) / q)), j0 = Math.max(0, Math.floor((Math.min(az, az + dz) - R - z0) / q)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, az + dz) + R - z0) / q));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + i * q - ax, z = z0 + j * q - az, t = clamp((x * dx + z * dz) / L2, 0, 1), ex = x - dx * t, ez = z - dz * t, d2 = ex * ex + ez * ez; if (d2 > R * R) continue; const d = Math.sqrt(d2), o = j * nx + i, e = Math.max(0, d - r.hw), f = 1 + e / q * 2, c = L / (f * f * f * f) * (1 + r.rank) * Math.max(.05, 1 - d / (r.hw + R));
          if (m === size) { size *= 2; const a = new Int32Array(size), b = new Float32Array(size * 3); a.set(at); b.set(w4); at = a; w4 = b; } at[m] = o; w4[m * 3] = ax + dx * t; w4[m * 3 + 1] = az + dz * t; w4[m++ * 3 + 2] = c; all[o] += c; if (e < far[o]) far[o] = e; } }
      const wet = (x, z) => X.lakes.some(l => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 && X.inPoly(l.o, x, z)), near = [], on = []; for (let o = 0; o < nx * nz; o++) if (all[o] && !wet(x0 + o % nx * q, z0 + Math.floor(o / nx) * q)) { near.push(o); if (far[o] < q * .8 && o >= nx && o < nx * nz - nx) on.push(o); }
      for (let round = 0; round < 2; round++) { sum.fill(0); for (let k = 0; k < m; k++) sum[at[k]] += read(G, w4[k * 3], w4[k * 3 + 1]) * w4[k * 3 + 2]; for (const o of near) { const t = clamp(1 - (far[o] - q * 1.5) / soft, 0, 1); G[o] += (sum[o] / all[o] - G[o]) * t * t * (3 - 2 * t); }
        if (round < 1) for (let p = 0, lim = .06 * q; p < 90; p++) { let c0 = 0; for (let n = 0; n < on.length; n++) { const o = on[p & 1 ? on.length - 1 - n : n]; let s = 0, c = 0, f = 0; for (let e = 0; e < 4; e++) { const k = o + (e === 0 ? -1 : e === 1 ? 1 : e === 2 ? -nx : nx); if (far[k] < q * .8) { s += G[k]; c++; f = Math.max(f, Math.abs(G[k] - G[o])); } } if (f > lim) { G[o] += (s / c - G[o]) * .8; c0++; } } if (!c0) break; } } // too steep a stretch is eased along its length
    }
    // decks: where a flyover is up in the air it runs evenly from one end to the other instead of following the ground
    K = G.slice(); const V = new Map(), key = p => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10), br = roads.filter(r => r.bridge && r.h);
    for (const r of br) r.pts.forEach((p, i) => { const k = key(p); let v = V.get(k); if (!v) V.set(k, v = { x: p[0], z: p[1], g: read(G, p[0], p[1]), a: [], hw: r.hw, fix: r.h[i] < 5.5 }); v.y = v.g; if (i) { const u = V.get(key(r.pts[i - 1])), l = Math.max(.5, Math.hypot(p[0] - r.pts[i - 1][0], p[1] - r.pts[i - 1][1])); if (u !== v) { u.a.push([v, 1 / l]); v.a.push([u, 1 / l]); } } });
    { const L = [...V.values()].sort((a, b) => a.x - b.x); for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length && L[k].x - L[i].x < 40; k++) { const u = L[i], v = L[k], d = Math.hypot(u.x - v.x, u.z - v.z); if (d < u.hw + v.hw + q * 2 && !(u.fix && v.fix) && !u.a.some(e => e[0] === v)) { const w = 2 / Math.max(3, d); u.a.push([v, w]); v.a.push([u, w]); } } } // flyovers that cross or run side by side share one height of the land
    const all = [...V.values()].filter(v => !v.fix && v.a.length); for (let p = 0; p < 6000; p++) { let m = 0; for (const v of p & 1 ? all : all.slice().reverse()) { let s = 0, w = 0; for (const [u, k] of v.a) { s += u.y * k; w += k; } const y = Math.max(s / w, v.g - 1.2), d = (y - v.y) * 1.85; v.y = Math.max(v.y + d, v.g - 1.2); m = Math.max(m, Math.abs(d)); } if (m < 1e-3) break; }
    const best = new Float32Array(nx * nz).fill(1e9); for (const r of br) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], ya = V.get(key(a)).y, yb = V.get(key(b)).y, R = r.hw + q * 1.6, s = { ax: a[0], az: a[1], bx: b[0], bz: b[1] }; for (let j = Math.max(0, Math.floor((Math.min(a[1], b[1]) - R - z0) / q)); j <= Math.min(nz - 1, Math.ceil((Math.max(a[1], b[1]) + R - z0) / q)); j++) for (let k = Math.max(0, Math.floor((Math.min(a[0], b[0]) - R - x0) / q)); k <= Math.min(nx - 1, Math.ceil((Math.max(a[0], b[0]) + R - x0) / q)); k++) { const w = X.nearest(s, x0 + k * q, z0 + j * q), o = j * nx + k; if (w.d < R && w.d < best[o]) { best[o] = w.d; K[o] = ya + (yb - ya) * w.t; } } }
    { const on = []; best.forEach((d, o) => { if (d < 1e9) on.push(o); }); const lim = .05 * q; for (let p = 0; p < 400; p++) { let m = 0; for (let n = 0; n < on.length; n++) { const o = on[p & 1 ? on.length - 1 - n : n]; let s = 0, c = 0, far = 0; for (const e of [o - 1, o + 1, o - nx, o + nx]) if (best[e] < 1e9) { s += K[e]; c++; far = Math.max(far, Math.abs(K[e] - K[o])); } if (far > lim) { K[o] += (s / c - K[o]) * .8; m++; } } if (!m) break; } } // and no slope between them is steeper than a road
    const a = new Float32Array(nx * nz * 2); let lo = 1e9, hi = -1e9; for (let i = 0; i < nx * nz; i++) { a[i * 2] = G[i]; a[i * 2 + 1] = K[i]; lo = Math.min(lo, G[i]); hi = Math.max(hi, G[i]); } const t = new T.DataTexture(a, nx, nz, T.RGFormat, T.FloatType); if (smooth) t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; U.nHill.value = t; U.nHillBox.value.set(x0, z0, 1 / q, 0); X.lift(1); Object.assign(X.stats, { lo, hi, ms: Math.round(performance.now() - t0) });
  };
  X.lakeAt = (x, z) => { let b = null, m = 1e9; for (const l of X.lakes || []) { const d = Math.hypot(Math.max(l.x0 - x, 0, x - l.x1), Math.max(l.z0 - z, 0, z - l.z1)); if (d < m || d === m && l.big > b.big) { m = d; b = l; } } return b; };

  // Long triangles are cut up, so that the ground bends where the land does. Works on the plain lists of a Geo.
  X.dice = function (g, max = 13) {
    const out = new g.constructor(), M2 = max * max, S = [], k0 = [0, 0, 0]; const push = v => { k0[0] = v[8]; k0[1] = v[9]; k0[2] = v[10]; out.v(v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], k0); }, d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2, mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
    const { p: P, n: N, u: U, c: C } = g.views, far2 = (a, b) => { const x = P[a] - P[b], z = P[a + 2] - P[b + 2]; return x * x + z * z > M2; }, n = P.length / 3; for (let i = 0; i < n; i += 3) { const o = i * 3; if (!far2(o, o + 3) && !far2(o + 3, o + 6) && !far2(o + 6, o)) { for (let j = i; j < i + 3; j++) { const q = j * 3; k0[0] = C[q]; k0[1] = C[q + 1]; k0[2] = C[q + 2]; out.v(P[q], P[q + 1], P[q + 2], N[q], N[q + 1], N[q + 2], U[j * 2], U[j * 2 + 1], k0); } continue; } S.push([0, 1, 2].map(k => { const j = i + k, q = j * 3; return [P[q], P[q + 1], P[q + 2], N[q], N[q + 1], N[q + 2], U[j * 2], U[j * 2 + 1], C[q], C[q + 1], C[q + 2]]; }));
      while (S.length) { const [a, b, c] = S.pop(), x = d2(a, b), y = d2(b, c), z = d2(c, a), m = Math.max(x, y, z); if (m <= M2) { push(a); push(b); push(c); } else if (m === x) { const k = mid(a, b); S.push([a, k, c], [k, b, c]); } else if (m === y) { const k = mid(b, c); S.push([a, b, k], [a, k, c]); } else { const k = mid(c, a); S.push([a, b, k], [k, b, c]); } } }
    g.take(out); return g;
  };

  // Houses stand level: their walls and roofs are moved so that lifting them afterwards brings every storey to one height. Only the foot of a wall follows the slope.
  X.level = function (root, buildings, skip) {
    const t0 = performance.now(), c = 2, w = Math.ceil((nx - 1) * q / c), hgt = Math.ceil((nz - 1) * q / c), id = new Uint16Array(w * hgt), H = [0]; if (!G) return; let moved = 0;
    for (const b of buildings) { if (b.skip || b.type === 'train_station' || H.length > 65000) continue; let s = 0; for (const p of b.o) s += read(G, p[0], p[1]); b.ground = s / b.o.length; const k = H.push(b.ground) - 1; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of b.o) { a0 = Math.min(a0, p[0]); a1 = Math.max(a1, p[0]); b0 = Math.min(b0, p[1]); b1 = Math.max(b1, p[1]); }
      const P = 3, i0 = Math.max(0, Math.floor((a0 - P - x0) / c)), i1 = Math.min(w - 1, Math.ceil((a1 + P - x0) / c)), j0 = Math.max(0, Math.floor((b0 - P - z0) / c)), j1 = Math.min(hgt - 1, Math.ceil((b1 + P - z0) / c)); const E = b.o.map((p, m) => { const e = b.o[(m + 1) % b.o.length]; return { ax: p[0], az: p[1], bx: e[0], bz: e[1] }; });
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + (i + .5) * c, z = z0 + (j + .5) * c, o = j * w + i; if (X.inPoly(b.o, x, z)) id[o] = k; else if (!id[o] && E.some(s => X.nearest(s, x, z).d < P)) id[o] = k; } }
    const at = (x, z) => { const i = Math.floor((x - x0) / c), j = Math.floor((z - z0) / c); return i < 0 || j < 0 || i >= w || j >= hgt ? 0 : id[j * w + i]; };
    root.traverse(m => { if (!m.isMesh && !m.isLineSegments || skip.has(m)) return; m.updateWorldMatrix(true, false); const e = m.matrixWorld.elements, turned = Math.abs(e[0] - 1) + Math.abs(e[5] - 1) + Math.abs(e[10] - 1) + Math.abs(e[4]) > 1e-3;
      if (m.isInstancedMesh) { const a = m.instanceMatrix.array; for (let i = 12; i < a.length; i += 16) { const x = a[i] + e[12], y = a[i + 1] + e[13], z = a[i + 2] + e[14]; if (y < .3) continue; const k = at(x, z); if (k) { a[i + 1] += H[k] - X.h(x, z, y); moved++; } } m.instanceMatrix.needsUpdate = true; m.boundingSphere = null; m.computeBoundingSphere(); return; }
      if (turned || m.geometry.attributes.position.count < 7) { const x = e[12], y = e[13], z = e[14], k = y > .3 && at(x, z); if (k) { m.position.y += H[k] - X.h(x, z, y); moved++; } return; } // signs and other small things move as a whole
      const p = m.geometry.attributes.position, n = m.geometry.attributes.normal; if (!p.isBufferAttribute || !(p.array instanceof Float32Array)) return; const a = p.array; for (let i = 0; i < a.length; i += 3) { const x = a[i] + e[12], y = a[i + 1] + e[13], z = a[i + 2] + e[14], k = at(x, z); if (!k) continue; if (y > .3) a[i + 1] += H[k] - X.h(x, z, y); else if (y < .06 && n && Math.abs(n.array[i + 1]) < .3) a[i + 1] -= .5; else continue; moved++; } p.needsUpdate = true; m.geometry.boundingSphere = null; m.geometry.computeBoundingSphere(); });
    X.stats.levelMs = Math.round(performance.now() - t0); X.stats.moved = moved;
  };
})();