// Turns window.MAP_DATA (OpenStreetMap) into Three.js meshes plus the lookup grids the car drives on.
// Units are metres. x = east, z = south, y = up.
(function () {
  'use strict';
  const T = THREE, D = window.MAP_DATA;
  const W = window.World = { group: new T.Group(), stats: {} };
  const B = D.bounds.map(v => v / 10);
  W.bounds = { x0: B[0], z0: B[1], x1: B[2], z1: B[3] };

  let seed = 7;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ------------------------------------------------------------------ spatial hash
  const CELL = 24;
  class Grid {
    constructor() { this.m = new Map(); }
    add(x0, z0, x1, z1, pad, item) {
      const ax = Math.floor((Math.min(x0, x1) - pad) / CELL), bx = Math.floor((Math.max(x0, x1) + pad) / CELL);
      const az = Math.floor((Math.min(z0, z1) - pad) / CELL), bz = Math.floor((Math.max(z0, z1) + pad) / CELL);
      for (let i = ax; i <= bx; i++) for (let j = az; j <= bz; j++) {
        const k = (i + 2048) * 4096 + j + 2048, l = this.m.get(k);
        if (l) l.push(item); else this.m.set(k, [item]);
      }
    }
    at(x, z) { return this.m.get((Math.floor(x / CELL) + 2048) * 4096 + Math.floor(z / CELL) + 2048) || []; }
  }
  // Nearest point on segment s to (x,z). The result object is reused.
  const NP = { t: 0, d: 0, x: 0, z: 0 };
  function nearest(s, x, z) {
    const dx = s.bx - s.ax, dz = s.bz - s.az, l = dx * dx + dz * dz;
    const t = l ? clamp(((x - s.ax) * dx + (z - s.az) * dz) / l, 0, 1) : 0;
    NP.t = t; NP.x = s.ax + dx * t; NP.z = s.az + dz * t; NP.d = Math.hypot(x - NP.x, z - NP.z);
    return NP;
  }
  function cross(a, b) { // segment/segment intersection, returns t along a or -1
    const rx = a.bx - a.ax, rz = a.bz - a.az, sx = b.bx - b.ax, sz = b.bz - b.az, d = rx * sz - rz * sx;
    if (Math.abs(d) < 1e-9) return -1;
    const qx = b.ax - a.ax, qz = b.az - a.az, t = (qx * sz - qz * sx) / d, u = (qx * rz - qz * rx) / d;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
  }
  function inPoly(p, x, z) {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++)
      if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    return c;
  }
  const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
  const toPts = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };
  const toRing = (f, positive) => { const p = toPts(f); const a = p[0], b = p[p.length - 1]; if (a[0] === b[0] && a[1] === b[1]) p.pop(); if ((area(p) > 0) !== positive) p.reverse(); return p; };

  const roadGrid = new Grid(), solidGrid = new Grid(), bldGrid = new Grid();
  W.nearest = nearest; W.solidAt = (x, z) => solidGrid.at(x, z);

  // ------------------------------------------------------------------ geometry buffer (non-indexed triangles)
  const EMPTY = new Float32Array(0);
  class Geo {
    // Plain memory that grows, not lists: a list takes twice the room and leaves copies behind, and a phone closes a page that grows too large while the city is built
    constructor() { this.count = 0; this.size = 0; this.P = this.N = this.U = this.C = EMPTY; this.seen = null; }
    room() { this.size = Math.max(192, this.size * 1.7 | 0); const g = (a, k) => { const b = new Float32Array(this.size * k); b.set(a); return b; }; this.P = g(this.P, 3); this.N = g(this.N, 3); this.U = g(this.U, 2); this.C = g(this.C, 3); }
    v(x, y, z, nx, ny, nz, u, v, c) { if (this.count === this.size) this.room(); const i = this.count++, j = i * 3, P = this.P, N = this.N, C = this.C; P[j] = x; P[j + 1] = y; P[j + 2] = z; N[j] = nx; N[j + 1] = ny; N[j + 2] = nz; this.U[i * 2] = u; this.U[i * 2 + 1] = v; C[j] = c[0]; C[j + 1] = c[1]; C[j + 2] = c[2]; this.seen = null; }
    // positions, normals, texture places and colours so far; numbers in them may be changed, but adding goes through v() or add()
    get views() { const n = this.count; return this.seen || (this.seen = { p: this.P.subarray(0, n * 3), n: this.N.subarray(0, n * 3), u: this.U.subarray(0, n * 2), c: this.C.subarray(0, n * 3) }); }
    get p() { return this.views.p; } get n() { return this.views.n; } get u() { return this.views.u; } get c() { return this.views.c; }
    add(g) { const { p, n, u, c } = g.views; for (let i = 0, j = 0; i < p.length; i += 3, j += 2) this.v(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2], u[j], u[j + 1], [c[i], c[i + 1], c[i + 2]]); }
    take(g) { for (const k of ['count', 'size', 'P', 'N', 'U', 'C']) this[k] = g[k]; this.seen = null; }
    up(ax, ay, az, bx, by, bz, cx, cy, cz, s, c) { // upward facing triangle, world-space uv
      if ((bz - az) * (cx - ax) - (bx - ax) * (cz - az) < 0) { let t = bx; bx = cx; cx = t; t = by; by = cy; cy = t; t = bz; bz = cz; cz = t; }
      this.v(ax, ay, az, 0, 1, 0, ax * s, az * s, c); this.v(bx, by, bz, 0, 1, 0, bx * s, bz * s, c); this.v(cx, cy, cz, 0, 1, 0, cx * s, cz * s, c);
    }
    // vertical quad facing (nx,nz); a and b are its two feet
    wall(ax, az, bx, bz, a0, a1, b0, b1, nx, nz, u0, u1, v0, v1, c) {
      if ((bx - ax) * -nz + (bz - az) * nx < 0) { let t = ax; ax = bx; bx = t; t = az; az = bz; bz = t; t = a0; a0 = b0; b0 = t; t = a1; a1 = b1; b1 = t; t = u0; u0 = u1; u1 = t; }
      this.v(bx, b0, bz, nx, 0, nz, u1, v0, c); this.v(ax, a0, az, nx, 0, nz, u0, v0, c); this.v(ax, a1, az, nx, 0, nz, u0, v1, c);
      this.v(bx, b0, bz, nx, 0, nz, u1, v0, c); this.v(ax, a1, az, nx, 0, nz, u0, v1, c); this.v(bx, b1, bz, nx, 0, nz, u1, v1, c);
    }
    box(x, z, y0, y1, hx, hz, ux, uz, c) { // hx along (ux,uz)
      const px = -uz, pz = ux;
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + ux * hx * i + px * hz * j, z + uz * hx * i + pz * hz * j]);
      const n = [[-px, -pz], [ux, uz], [px, pz], [-ux, -uz]];
      for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; this.wall(a[0], a[1], b[0], b[1], y0, y1, y0, y1, n[i][0], n[i][1], 0, (i % 2 ? hz : hx) * .4, y0 * .2, y1 * .2, c); }
      this.up(q[0][0], y1, q[0][1], q[1][0], y1, q[1][1], q[2][0], y1, q[2][1], .1, c); this.up(q[0][0], y1, q[0][1], q[2][0], y1, q[2][1], q[3][0], y1, q[3][1], .1, c);
    }
    mesh(mat, order) {
      const g = new T.BufferGeometry();
      for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new T.BufferAttribute(a.slice(), s));
      const m = new T.Mesh(g, mat); m.receiveShadow = true;
      if (order !== undefined) { m.renderOrder = order; } else m.castShadow = true;
      this.P = this.N = this.U = this.C = this.seen = null;
      return m;
    }
  }
  const col = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  // ------------------------------------------------------------------ textures
  // Textures draw from their own random stream, so changing how they look can never move a tree or a building.
  const WORLD_SEED = -1956260576;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  function texture(c, srgb, aniso = 8) {
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  function speckle(g, w, h, base, amp, blobs) {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < blobs; i++) {
      const x = rnd() * w, y = rnd() * h, r = 15 + rnd() * 60, a = (rnd() - .5) * .16;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue;
        const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r), k = a > 0 ? 255 : 0;
        q.addColorStop(0, `rgba(${k},${k},${k},${Math.abs(a)})`); q.addColorStop(1, `rgba(${k},${k},${k},0)`);
        g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
    const d = g.getImageData(0, 0, w, h);
    for (let i = 0; i < d.data.length; i += 4) { const n = (rnd() - .5) * amp; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
    g.putImageData(d, 0, 0);
  }
  // Turns a grey height canvas into a tangent-space normal map. `panes` are flat glass areas with a slight tilt of their own.
  function normalMap(g, w, h, strength, panes = [], aniso = 8) {
    const s = g.getImageData(0, 0, w, h).data, [c, o] = canvas(w, h), out = o.createImageData(w, h), d = out.data;
    const put = (i, x, y) => { const l = 127.5 / Math.sqrt(x * x + y * y + 1); d[i] = 127.5 + x * l; d[i + 1] = 127.5 + y * l; d[i + 2] = 127.5 + l; d[i + 3] = 255; };
    const k = strength / 510;
    for (let y = 0; y < h; y++) {
      const up = ((y + h - 1) % h) * w, dn = ((y + 1) % h) * w, row = y * w;
      for (let x = 0; x < w; x++) put((row + x) * 4, (s[(row + (x + w - 1) % w) * 4] - s[(row + (x + 1) % w) * 4]) * k, (s[(dn + x) * 4] - s[(up + x) * 4]) * k);
    }
    for (const [px, py, pw, ph, tx, ty] of panes) for (let y = Math.max(0, py + 2); y < Math.min(h, py + ph - 2); y++) for (let x = Math.max(0, px + 2); x < Math.min(w, px + pw - 2); x++) put((y * w + x) * 4, tx, ty);
    o.putImageData(out, 0, 0); return texture(c, false, aniso);
  }
  // A facade is a 4 bay x 4 floor tile. `cell` paints one window bay; colour, roughness/metalness and relief are drawn together.
  // glass() cuts a recessed reflective pane, lift() raises or sinks a rectangle (128 = wall face).
  function facade(base, rough, cell, opt = {}) {
    const floors = opt.floors || 4, S = 128, w = S * 4, h = S * floors, panes = [], tilt = opt.tilt || .012;
    const [mc, g] = canvas(w, h), [oc, o] = canvas(w, h), [, k] = canvas(w, h);
    speckle(g, w, h, base, 10, 14); speckle(k, w, h, '#808080', opt.grain || 14, 0);
    o.fillStyle = `rgb(0,${rough},0)`; o.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < floors; j++) {
      const lift = (x, y, ww, hh, v) => { k.fillStyle = `rgb(${v},${v},${v})`; k.fillRect(x, y, ww, hh); };
      const glass = (x, y, ww, hh, c, r = 25, m = 150) => {
        g.fillStyle = c; g.fillRect(x, y, ww, hh); o.fillStyle = `rgb(0,${r},${m})`; o.fillRect(x, y, ww, hh); lift(x, y, ww, hh, 70);
        if (r < 100) panes.push([Math.round(i * S + x), Math.round(j * S + y), Math.round(ww), Math.round(hh), (rnd() - .5) * tilt, (rnd() - .5) * tilt]);
      };
      const matte = (x, y, ww, hh) => { o.fillStyle = `rgb(0,${rough},0)`; o.fillRect(x, y, ww, hh); };
      for (const q of [g, o, k]) { q.save(); q.translate(i * S, j * S); }
      cell(g, S, glass, i, lift, matte);
      for (const q of [g, o, k]) q.restore();
    }
    const orm = texture(oc, false, 4);
    return new T.MeshStandardMaterial({ map: texture(mc, true), roughnessMap: orm, metalnessMap: orm, normalMap: normalMap(k, w, h, opt.relief || 3.2, panes, 4), roughness: 1, metalness: 1, vertexColors: true, envMapIntensity: opt.env || 1 });
  }
  const pick = a => a[Math.floor(rnd() * a.length)];

  function buildMaterials() {
    const M = {};
    // Flat ground layers share one plane: drawn after everything solid, in painter's order, without writing depth.
    const flat = o => new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .95, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }, o));

    // asphalt: stone chips standing out of the binder, hairline cracks, slightly polished patches
    const N = 1024, [ac, ag] = canvas(N, N), [, ah] = canvas(N, N), [rc, rg] = canvas(N, N);
    speckle(ag, N, N, '#8a8a8a', 30, 90); speckle(ah, N, N, '#808080', 70, 0); speckle(rg, N, N, '#dcdcdc', 26, 150);
    for (let i = 0; i < 30000; i++) { const x = rnd() * N, y = rnd() * N, r = .6 + rnd() * rnd() * 2, v = 150 + rnd() * 95; ah.fillStyle = `rgba(${v},${v},${v},.8)`; ah.beginPath(); ah.arc(x, y, r, 0, 6.3); ah.fill(); const c = 105 + rnd() * 90; ag.fillStyle = `rgba(${c},${c},${c - 4},.5)`; ag.beginPath(); ag.arc(x, y, r, 0, 6.3); ag.fill(); }
    for (let i = 0; i < 9; i++) {
      let x = rnd() * N, y = rnd() * N, a = rnd() * 6.3; const pts = [[x, y]]; for (let k = 0; k < 34; k++) { a += (rnd() - .5) * 1.1; pts.push([x += Math.cos(a) * 9, y += Math.sin(a) * 9]); }
      for (const [q, c, l] of [[ag, 'rgba(45,45,45,.3)', 1.4], [ah, 'rgba(20,20,20,.5)', 2]]) { q.strokeStyle = c; q.lineWidth = l; q.beginPath(); pts.forEach((a, n) => n ? q.lineTo(a[0], a[1]) : q.moveTo(a[0], a[1])); q.stroke(); }
    }
    const asphalt = { map: texture(ac, true), normalMap: normalMap(ah, N, N, 2.6), roughnessMap: texture(rc, false, 4), roughness: 1.05 };

    const [sc, sg] = canvas(512, 512), [, sh] = canvas(512, 512); speckle(sg, 512, 512, '#c9c9c9', 60, 70); speckle(sh, 512, 512, '#808080', 80, 120);
    const soil = { map: texture(sc, true), normalMap: normalMap(sh, 512, 512, 1.6) };

    // open ground: dust, pebbles and dry stalks
    const [ec, eg] = canvas(N, N), [, eh] = canvas(N, N); speckle(eg, N, N, '#c4c4c2', 44, 80); speckle(eh, N, N, '#808080', 50, 60);
    for (let i = 0; i < 2600; i++) { const x = rnd() * N, y = rnd() * N, q = .8 + rnd() * rnd() * 4, v = 130 + rnd() * 110; eg.fillStyle = `rgb(${v},${v * .97},${v * .92})`; eh.fillStyle = `rgba(235,235,235,.8)`; for (const g of [eg, eh]) { g.beginPath(); g.ellipse(x, y, q, q * .75, rnd() * 3, 0, 6.3); g.fill(); } }
    for (let i = 0; i < 9000; i++) { const x = rnd() * N, y = rnd() * N, a = rnd() * 6.3, l = 5 + rnd() * 13, v = 110 + rnd() * 135; eg.strokeStyle = `rgba(${v},${v},${v * .85},.6)`; eh.strokeStyle = 'rgba(215,215,215,.55)'; for (const g of [eg, eh]) { g.lineWidth = 1 + (i % 3) * .4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 2, y + Math.sin(a) * l * .5 - 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
    const earth = { map: texture(ec, true), normalMap: normalMap(eh, N, N, 2) };

    // cast concrete: 5 m tile with formwork seams, tie holes, blowholes and rain streaks
    const [cc, cg] = canvas(512, 512), [, ch] = canvas(512, 512), [qc, qg] = canvas(512, 512);
    speckle(cg, 512, 512, '#d2d1cd', 14, 60); speckle(ch, 512, 512, '#a0a0a0', 16, 40); speckle(qg, 512, 512, '#d8d8d8', 20, 50);
    for (let i = 0; i < 26; i++) { const x = rnd() * 512, l = 60 + rnd() * 220, y = Math.floor(rnd() * 2) * 256, q = cg.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(60,56,48,${.05 + rnd() * .1})`); q.addColorStop(1, 'rgba(60,56,48,0)'); cg.fillStyle = q; cg.fillRect(x, y, 3 + rnd() * 12, l); }
    for (let i = 0; i < 500; i++) { const x = rnd() * 512, y = rnd() * 512, r = .6 + rnd() * 1.4; ch.fillStyle = 'rgba(50,50,50,.8)'; ch.beginPath(); ch.arc(x, y, r, 0, 6.3); ch.fill(); cg.fillStyle = 'rgba(70,68,62,.35)'; cg.beginPath(); cg.arc(x, y, r, 0, 6.3); cg.fill(); }
    for (const a of [0, 256]) { ch.fillStyle = '#484848'; ch.fillRect(a, 0, 3, 512); ch.fillRect(0, a, 512, 3); cg.fillStyle = 'rgba(50,48,44,.32)'; cg.fillRect(a, 0, 3, 512); cg.fillRect(0, a, 512, 3); for (const x of [64, 192, 320, 448]) for (const y of [64, 192]) { ch.fillStyle = '#303030'; ch.beginPath(); ch.arc(x, a + y, 4, 0, 6.3); ch.fill(); cg.fillStyle = 'rgba(50,48,44,.4)'; cg.beginPath(); cg.arc(x, a + y, 4, 0, 6.3); cg.fill(); } }
    const concrete = { map: texture(cc, true), normalMap: normalMap(ch, 512, 512, 2.4), roughnessMap: texture(qc, false, 4), roughness: 1 };

    const wets = (m, k) => window.Air.flag(m, 'AIR_GROUND', k); const surf = (m, n) => window.Air.flag(m, 'AIR_SURF', n); M.ground = surf(wets(flat(earth), '.45'), 2); M.area = surf(wets(flat(soil), '.6'), 4); M.road = surf(wets(flat(asphalt), '1.'), 1); M.mark = window.Air.flag(wets(flat({ roughness: .6 }), '1.'), 'AIR_MARK'); // how much of it turns to puddles in the rain
    M.water = window.Air.flag(surf(flat({ roughness: .09, metalness: .1 }), 5), 'AIR_WATER');
    M.deck = wets(window.Air.flag(new T.MeshStandardMaterial(Object.assign({ vertexColors: true }, asphalt)), 'AIR_DECK'), '.7'); surf(M.deck, 1);
    M.concrete = surf(new T.MeshStandardMaterial(Object.assign({ vertexColors: true }, concrete)), 3);
    M.solid = new T.MeshStandardMaterial(Object.assign({ vertexColors: true }, soil, { roughness: .9 }));

    // curtain wall: coated panes in proud aluminium mullions, each pane a hair out of plane so reflections break up
    M.glass = facade('#a9b4bc', 90, (g, S, glass, i, lift) => {
      const l = 40 + rnd() * 9, m = S / 2;
      for (const x of [3, m + 2]) glass(x, 26, m - 5, S - 29, `hsl(${203 + rnd() * 8},30%,${l + rnd() * 5}%)`, 12, 190);
      glass(3, 3, S - 6, 20, '#5d707d', 60, 160);
      lift(0, 0, 3, S, 215); lift(m - 2, 26, 4, S - 26, 190); lift(S - 3, 0, 3, S, 215); lift(0, 23, S, 3, 200);
    }, { tilt: .03, env: 1.25 });
    M.office = facade('#dedcd6', 215, (g, S, glass, i, lift, matte) => {
      const m = S / 2;
      for (const x of [0, m]) glass(x, 41, m, 58, `hsl(207,26%,${34 + rnd() * 9}%)`, 14, 170);
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 34, S, 7); lift(0, 30, S, 11, 175);
      g.fillStyle = '#b9bdc0'; for (const [x, b] of [[0, 4], [m, 3]]) { g.fillRect(x, 41, b, 58); lift(x, 41, b, 58, 120); matte(x, 41, b, 58); }
      g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, S - 3, S, 3); lift(0, S - 3, S, 3, 90); lift(0, 99, S, 4, 160);
    }, { tilt: .025, env: 1.15 });
    M.home = facade('#efeeea', 230, (g, S, glass, i, lift, matte) => {
      g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, S - 5, S, 5); lift(0, S - 6, S, 6, 165);
      if (i % 2 === 0) { // balcony bay
        glass(16, 18, S - 32, S - 26, '#3a4147', 120, 30); g.fillStyle = '#6d5a48'; g.fillRect(24, 28, 34, S - 36); matte(24, 28, 34, S - 36); lift(24, 28, 34, S - 36, 85);
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(16, 18, S - 32, 12);
        g.fillStyle = '#d8d6d0'; g.fillRect(8, S - 46, S - 16, 40); lift(8, S - 46, S - 16, 40, 190); matte(8, S - 46, S - 16, 40);
        g.fillStyle = 'rgba(70,70,70,.6)'; for (let x = 14; x < S - 8; x += 9) { g.fillRect(x - 1, S - 42, 2, 32); lift(x - 1, S - 42, 2, 32, 120); }
        if (rnd() < .5) { const x = 26 + rnd() * 40; g.fillStyle = pick(['#a5413c', '#3f6fa0', '#d0a43a', '#4f8a5b']); g.fillRect(x, S - 50, 20, 26); lift(x, S - 50, 20, 26, 205); }
      } else {
        lift(26, 34, S - 52, 60, 150);
        glass(30, 38, S / 2 - 31, 52, `hsl(208,18%,${32 + rnd() * 10}%)`, 25, 120); glass(S / 2 + 1, 38, S / 2 - 31, 52, `hsl(208,18%,${32 + rnd() * 10}%)`, 25, 120);
        g.fillStyle = '#c9c6be'; g.fillRect(24, 26, S - 48, 9); lift(22, 26, S - 44, 9, 215); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(28, 35, S - 56, 5);
        g.strokeStyle = '#e9e7e1'; g.lineWidth = 3; g.strokeRect(30, 38, S - 60, 52); g.fillStyle = '#e9e7e1'; g.fillRect(S / 2 - 1, 38, 3, 52);
        if (rnd() < .4) { g.fillStyle = '#f2f2f0'; g.fillRect(S - 28, 92, 24, 17); lift(S - 28, 92, 24, 17, 225); g.fillStyle = '#888'; g.fillRect(S - 25, 95, 13, 11); lift(S - 25, 95, 13, 11, 190); }
      }
      g.fillStyle = `rgba(60,50,40,${rnd() * .1})`; g.fillRect(rnd() * 100, 0, 10, S);
    }, { grain: 26 });
    // older walk-up flats: grilled windows, deep sunshades, a painted stair stripe and pipes down the wall
    M.flats = facade('#efece5', 235, (g, S, glass, i, lift, matte) => {
      g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, S - 7, S, 7); lift(0, S - 9, S, 9, 185);
      if (i === 3) { g.fillStyle = '#b5796a'; g.fillRect(14, 0, S - 28, S); lift(14, 0, S - 28, S, 205); for (let y = 16; y < S - 10; y += 22) for (let x = 34; x < S - 40; x += 20) { g.fillStyle = '#3a2f2a'; g.fillRect(x, y, 13, 14); lift(x, y, 13, 14, 80); } return; }
      const w = i === 1 ? 40 : 68, x = (S - w) / 2; g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x - 8, 40, w + 16, 9); g.fillStyle = '#d9d3c6'; g.fillRect(x - 11, 28, w + 22, 12); lift(x - 11, 28, w + 22, 12, 235);
      glass(x, 42, w, 50, `hsl(200,12%,${22 + rnd() * 12}%)`, 40, 90); g.fillStyle = '#e8e4da'; for (let q = x; q <= x + w; q += 9) { g.fillRect(q, 42, 2, 50); lift(q, 42, 2, 50, 150); } for (const y of [42, 66, 90]) g.fillRect(x, y, w, 2);
      if (i === 1) { g.fillStyle = '#8c8a84'; g.fillRect(8, 0, 5, S); lift(8, 0, 5, S, 220); g.fillRect(S - 14, 0, 4, S); lift(S - 14, 0, 4, S, 220); }
      else if (rnd() < .5) { g.fillStyle = '#eceae4'; g.fillRect(x + w - 26, 96, 26, 18); lift(x + w - 26, 96, 26, 18, 235); g.fillStyle = '#7d7f80'; g.beginPath(); g.arc(x + w - 16, 105, 7, 0, 7); g.fill(); }
      g.fillStyle = `rgba(50,45,35,${.05 + rnd() * .12})`; g.fillRect(rnd() * 110, 0, 14, S);
    }, { grain: 30 });
    // newer apartments: full-width balconies with glass or railing, contrasting fins
    M.tower = facade('#f2f0eb', 225, (g, S, glass, i, lift, matte) => {
      if (i % 2) { g.fillStyle = '#8d7b6c'; g.fillRect(0, 0, 14, S); lift(0, 0, 14, S, 235); glass(34, 22, 66, 78, `hsl(205,20%,${30 + rnd() * 10}%)`, 22, 130); g.fillStyle = '#e4e1da'; g.fillRect(65, 22, 3, 78); g.fillRect(34, 46, 66, 3); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, S - 4, S, 4); return; }
      glass(0, 14, S, S - 24, '#343a3f', 90, 40); g.fillStyle = '#5a4a3d'; g.fillRect(70, 26, 34, S - 40); matte(70, 26, 34, S - 40); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 14, S, 14);
      if (i === 0) { glass(0, S - 50, S, 38, '#9cb6bd', 25, 100); lift(0, S - 50, S, 38, 200); } else { g.fillStyle = '#d6d1c7'; for (let y = S - 50; y < S - 12; y += 9) { g.fillRect(0, y, S, 3); lift(0, y, S, 3, 200); } }
      g.fillStyle = '#dedad1'; g.fillRect(0, S - 13, S, 13); lift(0, S - 13, S, 13, 235); matte(0, S - 13, S, 13);
    }, { grain: 18 });
    // metal-composite cladding with punched glazing, common on Madhapur's mid-size offices
    M.clad = facade('#d9dbdc', 95, (g, S, glass, i, lift) => {
      const dark = i === 2; g.fillStyle = dark ? '#7b3b34' : '#d9dbdc'; g.fillRect(0, 0, S, S);
      if (!dark) { glass(10, 30, S - 20, 66, `hsl(206,34%,${30 + rnd() * 9}%)`, 14, 175); g.fillStyle = '#c4c8ca'; for (const x of [44, 82]) { g.fillRect(x, 30, 3, 66); lift(x, 30, 3, 66, 150); } }
      g.fillStyle = 'rgba(20,20,20,.45)'; for (const y of [0, 26, 99]) { g.fillRect(0, y, S, 2); lift(0, y, S, 2, 60); } g.fillRect(0, 0, 2, S); lift(0, 0, 2, S, 60); if (dark) { g.fillRect(S / 2, 0, 2, S); lift(S / 2, 0, 2, S, 60); }
    }, { tilt: .02, env: 1.1, grain: 5 });
    // green-tinted ribbon glass behind horizontal sun fins
    M.fins = facade('#b9c4c0', 110, (g, S, glass, i, lift) => {
      glass(0, 20, S / 2 - 1, S - 30, `hsl(${165 + rnd() * 25},22%,${32 + rnd() * 7}%)`, 12, 180); glass(S / 2 + 1, 20, S / 2 - 1, S - 30, `hsl(${165 + rnd() * 25},22%,${32 + rnd() * 7}%)`, 12, 180);
      for (const y of [0, 38, 74]) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y + 9, S, 6); g.fillStyle = '#e2e5e3'; g.fillRect(0, y, S, 9); lift(0, y, S, 9, 245); }
      g.fillStyle = '#8b9694'; g.fillRect(0, 9, S, 11);
    }, { tilt: .025, env: 1.2 });
    M.shop = facade('#d5d2ca', 210, (g, S, glass, i, lift) => {
      g.fillStyle = pick(['#b3332c', '#1f5fa8', '#e0a21b', '#1c7a4a', '#f3f1ea', '#5a2d82', '#d95b1e']); g.fillRect(2, 4, S - 4, 32); lift(2, 4, S - 4, 32, 205);
      g.fillStyle = 'rgba(255,255,255,.85)'; if (rnd() < .8) g.fillRect(16 + rnd() * 10, 15, 50 + rnd() * 30, 9);
      if (rnd() < .5) { glass(6, 40, S - 12, S - 44, '#39434a', 20, 130); g.fillStyle = 'rgba(255,225,170,.25)'; g.fillRect(12, 48, S - 24, 40); }
      else { g.fillStyle = pick(['#7f8b94', '#5c7f8f', '#94806a']); g.fillRect(6, 40, S - 12, S - 42); lift(6, 40, S - 12, S - 42, 90); g.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 44; y < S - 2; y += 6) { g.fillRect(6, y, S - 12, 2); lift(6, y, S - 12, 3, 125); } }
    }, { floors: 1 });
    M.paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .05 });
    M.frame = facade('#a9a69f', 240, (g, S, glass, i, lift) => { glass(12, 14, S - 24, S - 24, '#2b2a28', 250, 0); if (rnd() < .3) { g.fillStyle = '#9c5b42'; g.fillRect(12, 60, S - 24, S - 70); lift(12, 60, S - 24, S - 70, 105); } }, { grain: 26 });
    return M;
  }
  // ------------------------------------------------------------------ roads
  const RANK = { motorway: 7, motorway_link: 6, trunk: 7, primary: 6, primary_link: 5, secondary: 5, secondary_link: 4, tertiary: 4, tertiary_link: 3, unclassified: 2, residential: 2, living_street: 2, service: 1, track: 0 };
  function roadWidth(type, lanes, one) {
    const r = RANK[type];
    if (r === undefined) return type === 'pedestrian' ? 4 : 1.8;
    if (r === 0) return 3;
    if (r === 1) return 4.6;
    if (r === 2) return type === 'living_street' ? 5.2 : 6.4;
    if (/_link/.test(type)) return (lanes || (one ? 2 : 2)) * 3.2 + 1;
    return (lanes || (type === 'primary' ? (one ? 3 : 4) : 2)) * 3.3 + 1.6;
  }
  const key = p => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10);
  const roads = [], nodes = new Map();

  function parseRoads() {
    for (const [type, name, lanes, one, br, tunnel, xz] of D.roads) {
      const pts = toPts(xz); if (one === -1) pts.reverse();
      const rank = RANK[type], drive = rank !== undefined;
      if (br && !drive) continue; // footbridges
      const w = roadWidth(type, lanes, !!one);
      const r = { type, name, rank: drive ? rank : -1, drive, one: !!one, bridge: br, tunnel, pts, hw: w / 2, lanes: lanes || (type === 'primary' ? (one ? 3 : 4) : 2), h: null };
      roads.push(r);
      if (drive) pts.forEach((p, i) => { const k = key(p), l = nodes.get(k), e = { r, i, end: i === 0 || i === pts.length - 1 }; if (l) l.push(e); else nodes.set(k, [e]); });
    }
  }

  // Flyovers have no elevation in OSM. Height is derived from the distance along the bridge graph to the nearest ground connection.
  const LEVEL = [0, 7, 13.5];
  function elevateBridges() {
    const br = roads.filter(r => r.bridge), V = new Map();
    const vert = (p, orig) => { const k = key(p); let v = V.get(k); if (!v) V.set(k, v = { adj: [], d: Infinity, level: 0, ground: false }); return v; };
    for (const r of br) {
      const o = []; // subdivide so that ramps are smooth
      r.pts.forEach((p, i) => { if (i) { const q = r.pts[i - 1], n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 6); for (let k = 1; k < n; k++) o.push([q[0] + (p[0] - q[0]) * k / n, q[1] + (p[1] - q[1]) * k / n]); } o.push(p); });
      const ends = [r.pts[0], r.pts[r.pts.length - 1]];
      for (const p of r.pts) { const l = nodes.get(key(p)); if (l.some(e => !e.r.bridge)) vert(p).ground = true; }
      for (const p of ends) if (nodes.get(key(p)).length === 1) vert(p).ground = true;
      r.pts = o; r.verts = o.map(p => vert(p));
      r.verts.forEach((v, i) => { v.level = Math.max(v.level, r.bridge); if (r.name === 'Durgam Cheruvu Bridge') v.steep = true; /* the lake road passes under close to its end */ if (i) { const L = Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]), u = r.verts[i - 1]; v.adj.push([u, L]); u.adj.push([v, L]); } });
    }
    const all = [...V.values()], q = all.filter(v => v.ground); q.forEach(v => v.d = 0);
    while (q.length) { const v = q.shift(); for (const [u, L] of v.adj) if (v.d + L < u.d - 1e-6) { u.d = v.d + L; q.push(u); } }
    const seen = new Set();
    for (const s of all) { // per connected bridge
      if (seen.has(s)) continue;
      const comp = [], st = [s]; seen.add(s); let far = 0, level = 0, steep = false;
      while (st.length) { const v = st.pop(); comp.push(v); if (v.d < Infinity) far = Math.max(far, v.d); level = Math.max(level, v.level); steep = steep || v.steep; for (const [u] of v.adj) if (!seen.has(u)) { seen.add(u); st.push(u); } }
      const H = far < 32 ? 0 : LEVEL[Math.min(level, 2)], ramp = Math.min(steep ? 72 : level > 1 ? 150 : 95, far);
      for (const v of comp) { const t = clamp((v.d === Infinity ? far : v.d) / ramp, 0, 1); v.h = H * t * t * (3 - 2 * t); }
    }
    for (const r of br) { r.h = r.verts.map(v => v.h); r.raised = r.h.some(h => h > .3); if (!r.raised) { r.bridge = 0; r.h = null; } delete r.verts; }
  }

  // Ways that cross the download box continue past it; let the car follow them up to 500 m out.
  function growBounds() {
    const b = W.bounds, o = Object.assign({}, b);
    for (const r of roads) if (r.drive) for (const p of r.pts) { b.x0 = Math.min(b.x0, Math.max(p[0], o.x0 - 500)); b.x1 = Math.max(b.x1, Math.min(p[0], o.x1 + 500)); b.z0 = Math.min(b.z0, Math.max(p[1], o.z0 - 500)); b.z1 = Math.max(b.z1, Math.min(p[1], o.z1 + 500)); }
  }

  function indexRoads() {
    for (const r of roads) for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i];
      const s = { ax: a[0], az: a[1], bx: b[0], bz: b[1], ah: r.h ? r.h[i - 1] : 0, bh: r.h ? r.h[i] : 0, hw: r.hw, r };
      if (r.drive) roadGrid.add(s.ax, s.az, s.bx, s.bz, r.hw + 6, s);
    }
  }

  // What is under a point for a car at height y: { y, road, deck }
  const SURF = { y: 0, road: null, deck: false };
  W.surface = function (x, z, y) {
    // A flyover is a row of short pieces. Pieces the point lies beside count, each by how far inside it the point is, so the height glides from one to the next; the rounded end of a piece only counts in the gap outside a bend.
    SURF.y = 0; SURF.road = null; SURF.deck = false; let best = -1, top = -1, sum = 0, all = 0, most = 0, road = null, end = -1, endRoad = null;
    for (const s of roadGrid.at(x, z)) {
      const n = nearest(s, x, z); if (n.d > s.hw) continue;
      if (s.r.bridge) { const h = s.ah + (s.bh - s.ah) * n.t; if (h > y + .9 || h < 0) continue;
        if (n.t <= 0 || n.t >= 1) { if (end < 0 || Math.abs(h - y) < Math.abs(end - y)) { end = h; endRoad = s.r; } continue; }
        if (h < top - .9) continue; if (h > top + .9) { top = h; sum = all = most = 0; } const w = (s.hw - n.d + .001) * (Math.min(1, Math.min(n.t, 1 - n.t) * Math.hypot(s.bx - s.ax, s.bz - s.az) / 1.5) + .001); sum += w * h; all += w; if (w > most) { most = w; road = s.r; } }
      else if (!SURF.deck) { const k = s.r.rank + (1 - n.d / s.hw) * .9; if (k > best) { best = k; SURF.road = s.r; } }
    }
    if (all) { SURF.y = sum / all; SURF.road = road; SURF.deck = true; }
    if (end >= 0 && (!all || (SURF.y < y - 1.2 && end > y - .9))) { SURF.y = end; SURF.road = endRoad; SURF.deck = true; }
    return SURF;
  };
  // Keeps the car between flyover parapets, and out of ramp embankments. Returns a push {x,z} or null.
  W.deckPush = function (x, z, y, onDeck, rad) {
    let fix = null, over = Infinity, px = 0, pz = 0, pushed = false;
    for (const s of roadGrid.at(x, z)) {
      if (!s.r.bridge) continue;
      const n = nearest(s, x, z), h = s.ah + (s.bh - s.ah) * n.t, dh = h - y;
      if (onDeck && Math.abs(dh) < 1.3) { const o = n.d - (s.hw - rad - .15); if (o < over) { over = o; fix = n.d > 1e-3 ? { x: (n.x - x) / n.d * o, z: (n.z - z) / n.d * o } : null; } }
      else if (dh > .9 && dh < 2.6 && n.d < s.hw + rad && n.t > 0 && n.t < 1 && n.d > 1e-3) { const o = s.hw + rad - n.d; px += (x - n.x) / n.d * o; pz += (z - n.z) / n.d * o; pushed = true; }
    }
    if (onDeck) return over > 0 && over < 6 ? fix : null;
    return pushed ? { x: px, z: pz } : null;
  };
  W.nearestRoad = function (x, z, minRank = 1) {
    let best = null, bd = Infinity;
    for (const r of roads) if (r.rank >= minRank && !r.bridge && !r.tunnel) for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], n = nearest({ ax: a[0], az: a[1], bx: b[0], bz: b[1] }, x, z);
      if (n.d < bd) { bd = n.d; best = { x: n.x, z: n.z, dx: b[0] - a[0], dz: b[1] - a[1], r }; }
    }
    const l = Math.hypot(best.dx, best.dz) || 1; best.dx /= l; best.dz /= l; best.d = bd;
    return best;
  };
  const nearRoad = (x, z, pad, bridges) => roadGrid.at(x, z).some(s => (bridges || !s.r.bridge) && nearest(s, x, z).d < s.hw + pad);

  // Per-vertex right-hand normals with mitred corners.
  function normals(p) {
    const n = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[Math.min(p.length - 1, i + 1)];
      let ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1]; const lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz);
      if (lu) { ux /= lu; uz /= lu; } if (lv) { vx /= lv; vz /= lv; } if (!lu) { ux = vx; uz = vz; } if (!lv) { vx = ux; vz = uz; }
      let mx = ux + vx, mz = uz + vz; const m = Math.hypot(mx, mz); if (m < .2) { mx = ux; mz = uz; } else { mx /= m; mz /= m; }
      const k = 1 / Math.max(.6, mx * ux + mz * uz); n.push([-mz * k, mx * k]);
    }
    return n;
  }
  function ribbon(g, p, n, hw, y, s, c) {
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], na = n[i - 1], nb = n[i], ya = y ? y[i - 1] : 0, yb = y ? y[i] : 0;
      const l0 = [a[0] - na[0] * hw, a[1] - na[1] * hw], r0 = [a[0] + na[0] * hw, a[1] + na[1] * hw], l1 = [b[0] - nb[0] * hw, b[1] - nb[1] * hw], r1 = [b[0] + nb[0] * hw, b[1] + nb[1] * hw];
      g.up(l0[0], ya, l0[1], r0[0], ya, r0[1], l1[0], yb, l1[1], s, c); g.up(r0[0], ya, r0[1], r1[0], yb, r1[1], l1[0], yb, l1[1], s, c);
    }
  }
  function disc(g, x, z, r, s, c) { for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI, b = (i + 1) / 6 * Math.PI; g.up(x, 0, z, x + Math.cos(a) * r, 0, z + Math.sin(a) * r, x + Math.cos(b) * r, 0, z + Math.sin(b) * r, s, c); } }

  const WHITE = col('#d9d9d2'), YELLOW = col('#d8a936');
  // Painted line at a lateral offset; dash = [on, off] or null. `cuts` are [from,to] arc-length gaps at junctions.
  function paint(g, r, n, off, w, dash, cuts, c, lift) {
    let s = 0; const p = r.pts, step = dash ? dash[0] + dash[1] : 0;
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = s + L; let spans = [];
      if (dash) { for (let k = Math.floor(s / step); k * step < e; k++) { const u = Math.max(s, k * step), v = Math.min(e, k * step + dash[0]); if (v - u > .15) spans.push([u, v]); } } else spans.push([s, e]);
      for (const [c0, c1] of cuts) { const o = []; for (const [u, v] of spans) { if (c1 <= u || c0 >= v) o.push([u, v]); else { if (c0 > u) o.push([u, c0]); if (c1 < v) o.push([c1, v]); } } spans = o; }
      for (const [u, v] of spans) {
        const t0 = (u - s) / L, t1 = (v - s) / L, na = n[i - 1], nb = n[i], q = [];
        for (const t of [t0, t1]) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, nx = na[0] + (nb[0] - na[0]) * t, nz = na[1] + (nb[1] - na[1]) * t, y = r.h ? r.h[i - 1] + (r.h[i] - r.h[i - 1]) * t + lift : 0; q.push([x + nx * (off - w / 2), y, z + nz * (off - w / 2)], [x + nx * (off + w / 2), y, z + nz * (off + w / 2)]); }
        g.up(...q[0], ...q[1], ...q[2], 1, c); g.up(...q[1], ...q[3], ...q[2], 1, c);
      }
      s = e;
    }
  }
  function junctionCuts(r) {
    const cuts = []; let s = 0;
    r.pts.forEach((p, i) => {
      if (i) s += Math.hypot(p[0] - r.pts[i - 1][0], p[1] - r.pts[i - 1][1]);
      const l = nodes.get(key(p)); if (!l || l.length < 2) return;
      const oth = l.filter(e => e.r !== r); if (!oth.length) return;
      if (l.length === 2 && l[0].end && l[1].end && Math.abs(l[0].r.hw - l[1].r.hw) < 1.8) return; // same road carrying on
      const w = Math.max(...oth.map(e => e.r.hw)) + 1.5; cuts.push([s - w, s + w]);
    });
    return cuts;
  }

  // Ground layers: each kind of material once for every place in the pile (hills.js)
  const layers = new Map(), flats = new Set(); function layer(m, push) { const k = m.uuid + push; let c = layers.get(k); if (!c) { layers.set(k, c = m.clone()); c.defines = Object.assign({}, m.defines, { AIR_PUSH: '' }); c.nPush = { value: push }; /* a number in the shader's text would need a shader of its own for every layer */ c.depthWrite = true; c.polygonOffset = false; } return c; }
  const ground = (...l) => { for (const m of l) flats.add(m); W.group.add(...l); };
  function meshRoads(M) {
    const paths = new Geo(), curb = new Geo(), road = new Geo(), mark = new Geo(), deck = new Geo(), dmark = new Geo(), conc = new Geo();
    const cPath = col('#a89f8d'), cWalk = col('#b5afa3'), cDirt = col('#9a8c74'), cTrack = col('#a08a68');
    const order = roads.slice().sort((a, b) => a.rank - b.rank);
    for (const r of order) {
      const n = normals(r.pts), p = r.pts, a = p[0], b = p[p.length - 1];
      if (!r.drive) { ribbon(paths, p, n, r.hw, null, .2, cPath); continue; }
      const shade = r.rank >= 3 ? .36 : r.rank === 2 ? .43 : .5, c = r.rank === 0 ? cTrack : [shade, shade * .99, shade * .97];
      const cuts = r.rank >= 3 ? junctionCuts(r) : [];
      const lines = (g, lift) => {
        if (r.rank < 3) return;
        const k = Math.max(1, r.lanes), lw = (r.hw * 2 - 1) / k;
        if (r.one || r.rank === 3) { for (let i = 1; i < k; i++) paint(g, r, n, -r.hw + .5 + lw * i, .13, [3, 6], cuts, WHITE, lift); }
        else if (k >= 4) { paint(g, r, n, -.14, .12, null, cuts, YELLOW, lift); paint(g, r, n, .14, .12, null, cuts, YELLOW, lift); for (let i = 1; i < k; i++) if (i !== k / 2) paint(g, r, n, -r.hw + .5 + lw * i, .13, [3, 6], cuts, WHITE, lift); }
        else paint(g, r, n, 0, .14, [3, 4.5], cuts, WHITE, lift);
        if (r.rank >= 4) { paint(g, r, n, -r.hw + .35, .13, null, cuts, WHITE, lift); paint(g, r, n, r.hw - .35, .13, null, cuts, r.one ? YELLOW : WHITE, lift); }
      };
      if (r.bridge) { ribbon(deck, p, n, r.hw, r.h, 1 / 11, [.42, .42, .41]); lines(dmark, .025); meshDeckSides(conc, r, n); continue; }
      const edge = r.rank >= 3 ? 1.9 : r.rank >= 1 ? .8 : 0, ce = r.rank >= 3 ? cWalk : cDirt;
      if (edge) { ribbon(curb, p, n, r.hw + edge, null, .25, ce); disc(curb, a[0], a[1], r.hw + edge, .25, ce); disc(curb, b[0], b[1], r.hw + edge, .25, ce); }
      ribbon(road, p, n, r.hw, null, 1 / 11, c); disc(road, a[0], a[1], r.hw, 1 / 11, c); disc(road, b[0], b[1], r.hw, 1 / 11, c);
      lines(mark, 0);
    }
    for (const g of [paths, curb, road, mark]) window.Hills.dice(g, window.LITE ? 18 : 12);
    ground(paths.mesh(layer(M.area, 2.6), 118), curb.mesh(layer(M.area, 2), 120), road.mesh(layer(M.road, 1), 130), mark.mesh(layer(M.mark, 0), 140));
    const dm = deck.mesh(M.deck); ground(dm);
    const mm = dmark.mesh(window.Air.flag(new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 'AIR_DECK')); mm.castShadow = false; ground(mm);
    return conc;
  }

  const CONC = col('#b9b5ac'), CONC2 = col('#99958c');
  const onOtherDeck = (r, x, z, h) => roadGrid.at(x, z).some(s => { if (!s.r.bridge || s.r === r) return false; const n = nearest(s, x, z); return n.d < s.hw - .25 && Math.abs(s.ah + (s.bh - s.ah) * n.t - h) < 1.2; });
  function meshDeckSides(g, r, n) {
    const p = r.pts, W0 = r.hw, W1 = r.hw + .3; let run = 14;
    const bot = h => h < 3.2 ? 0 : h - 1.2;
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], ha = r.h[i - 1], hb = r.h[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, low = Math.max(ha, hb) < 3.2, a0 = low ? 0 : ha - 1.2, b0 = low ? 0 : hb - 1.2;
      for (const s of [-1, 1]) {
        const at = (q, m, w) => [q[0] + m[0] * w * s, q[1] + m[1] * w * s];
        const ai = at(a, n[i - 1], W0), ao = at(a, n[i - 1], W1), bi = at(b, n[i], W0), bo = at(b, n[i], W1), nx = -uz * s, nz = ux * s;
        const open = Math.max(ha, hb) < .35 || onOtherDeck(r, (ai[0] + bi[0]) / 2, (ai[1] + bi[1]) / 2, (ha + hb) / 2), k = open ? 0 : .95;
        g.wall(ao[0], ao[1], bo[0], bo[1], a0, ha + k, b0, hb + k, nx, nz, 0, L * .2, 0, .4, CONC);
        if (!open) {
          g.wall(ai[0], ai[1], bi[0], bi[1], ha, ha + k, hb, hb + k, -nx, -nz, 0, L * .2, 0, .2, CONC);
          g.up(ai[0], ha + k, ai[1], ao[0], ha + k, ao[1], bi[0], hb + k, bi[1], .2, CONC); g.up(ao[0], ha + k, ao[1], bo[0], hb + k, bo[1], bi[0], hb + k, bi[1], .2, CONC);
        }
      }
      if (!low) { // soffit
        const q = (c, m, w, y) => [c[0] + m[0] * w, y, c[1] + m[1] * w], l0 = q(a, n[i - 1], -W1, a0), r0 = q(a, n[i - 1], W1, a0), l1 = q(b, n[i], -W1, b0), r1 = q(b, n[i], W1, b0);
        for (const t of [l0, l1, r0, r0, l1, r1]) g.v(t[0], t[1], t[2], 0, -1, 0, t[0] * .2, t[2] * .2, CONC2);
        const prevLow = i > 1 && Math.max(r.h[i - 2], ha) < 3.2, nextLow = i < p.length - 1 && Math.max(hb, r.h[i + 1]) < 3.2;
        if (prevLow) g.wall(l0[0], l0[2], r0[0], r0[2], 0, ha, 0, ha, ux, uz, 0, W1 * .4, 0, ha * .2, CONC2);
        if (nextLow) g.wall(l1[0], l1[2], r1[0], r1[2], 0, hb, 0, hb, -ux, -uz, 0, W1 * .4, 0, hb * .2, CONC2);
        run += L;
        const span = r.name === 'Durgam Cheruvu Bridge' && parks.some(q => q.kind === 'water' && inPoly(q.o, a[0], a[1])); // the cable-stayed span has no piers in the lake
        if (run > 26 && ha > 4 && !span) { if (pier(g, a[0], a[1], ha - 1.2, .8, Math.min(1.6, r.hw * .3), ux, uz)) { g.box(a[0], a[1], ha - 2.2, ha - 1.2, .9, r.hw * .8, ux, uz, CONC2); run = 0; } }
      }
    }
  }
  function solid(ax, az, bx, bz, base, top, kind) { const s = { ax, az, bx, bz, base, top, kind }; solidGrid.add(ax, az, bx, bz, 3, s); return s; }
  function pier(g, x, z, top, hx, hz, ux, uz) {
    if (nearRoad(x, z, Math.max(hx, hz) + .2, false) || roadGrid.at(x, z).some(s => { if (!s.r.bridge) return false; const n = nearest(s, x, z); const h = s.ah + (s.bh - s.ah) * n.t; return n.d < s.hw + 1 && h < top - 1; })) return false;
    g.box(x, z, 0, top, hx, hz, ux, uz, CONC2);
    const px = -uz, pz = ux; solid(x - px * hz, z - pz * hz, x + px * hz, z + pz * hz, 0, top, 'pier').r = hx;
    return true;
  }

  // Pier standing in the middle of a wide two-way road, as the metro does over the main road.
  const medians = [];
  function medianPier(g, x, z, top, hx, hz, reach = 5) {
    const old = medians.find(q => Math.hypot(q[0] - x, q[1] - z) < 15); if (old) return old; // both tracks share one row of piers
    let b = null; for (const s of roadGrid.at(x, z)) if (s.r.rank >= 4 && !s.r.bridge) {
      const n = Object.assign({}, nearest(s, x, z)), l = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1; if (s.r.one) { n.x -= (s.bz - s.az) / l * (s.r.hw + .3); n.z += (s.bx - s.ax) / l * (s.r.hw + .3); n.d = Math.hypot(n.x - x, n.z - z); } // one-way halves keep left, so the median is on the right
      if (n.d < reach && (!b || n.d < b.n.d)) b = { n, s };
    }
    if (!b) return null; const { n, s } = b, l = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1, ux = (s.bx - s.ax) / l, uz = (s.bz - s.az) / l;
    if (s.r.one) { // stand midway between the two directions
      const own = Object.assign({}, nearest(s, n.x, n.z)); let o = null; for (const q of roadGrid.at(n.x, n.z)) { if (!q.r.one || q.r.bridge || q.r.name !== s.r.name) continue; const k = Math.hypot(q.bx - q.ax, q.bz - q.az) || 1; if (((q.bx - q.ax) * ux + (q.bz - q.az) * uz) / k > -.7) continue; const m = nearest(q, own.x, own.z); if (!o || m.d < o.d) o = Object.assign({}, m); }
      if (!o) return null; n.x = (own.x + o.x) / 2; n.z = (own.z + o.z) / 2;
    }
    if (roadGrid.at(n.x, n.z).some(q => { if (q.r === s.r || q.r.name && q.r.name === s.r.name) return false; const m = nearest(q, n.x, n.z); return m.d < q.hw + 2.5; })) return null; // keep junctions open
    g.box(n.x, n.z, 0, top, hx, hz, ux, uz, CONC2); g.box(n.x, n.z, 0, .9, hx + .5, hz + .2, ux, uz, CONC);
    solid(n.x - ux * hx, n.z - uz * hx, n.x + ux * hx, n.z + uz * hx, 0, top, 'pier').r = hz + .2; medians.push([n.x, n.z]); return [n.x, n.z];
  }

  // ------------------------------------------------------------------ rail
  function meshRails(M, conc) {
    const bed = new Geo(), steel = new Geo(), Y = 15.5;
    for (const [type, xz] of D.rails) {
      const p = toPts(xz), n = normals(p);
      if (type === 'rail') { ribbon(bed, p, n, 1.9, null, .3, col('#6e665c')); for (const o of [-.84, .84]) ribbon(steel, p.map((q, i) => [q[0] + n[i][0] * o, q[1] + n[i][1] * o]), n, .06, null, 1, col('#a7a7a7')); continue; }
      const r = { pts: p, h: p.map(() => Y), hw: 2.3 }; let run = 20;
      ribbon(conc, p, n, 2.3, r.h, .2, CONC);
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, na = n[i - 1], nb = n[i];
        for (const s of [-1, 1]) { if (L < 1 || window.Metro.open((a[0] + b[0]) / 2 - uz * 2.3 * s, (a[1] + b[1]) / 2 + ux * 2.3 * s, -uz * s, ux * s)) continue;
          const x0 = a[0] + na[0] * 2.3 * s, z0 = a[1] + na[1] * 2.3 * s, x1 = b[0] + nb[0] * 2.3 * s, z1 = b[1] + nb[1] * 2.3 * s;
          conc.wall(x0, z0, x1, z1, Y - 1.8, Y + 1, Y - 1.8, Y + 1, -uz * s, ux * s, 0, L * .2, 0, .5, CONC); conc.wall(x0, z0, x1, z1, Y, Y + 1, Y, Y + 1, uz * s, -ux * s, 0, L * .2, 0, .2, CONC);
        }
        const q = [[a, na, -1], [b, nb, -1], [a, na, 1], [a, na, 1], [b, nb, -1], [b, nb, 1]];
        for (const [c, m, s] of q) conc.v(c[0] + m[0] * 2.3 * s, Y - 1.8, c[1] + m[1] * 2.3 * s, 0, -1, 0, 0, 0, CONC2);
        for (let d = 0; d < L; d += 4) { run += 4; if (run < 28) continue; const x = a[0] + ux * d, z = a[1] + uz * d;
          if (pier(conc, x, z, Y - 3, .9, .9, ux, uz)) { conc.box(x, z, Y - 3, Y - 1.8, 1, 2, ux, uz, CONC2); run = 0; } // flared head under the box girder
          else { const m = medianPier(conc, x, z, Y - 3, .9, .75); if (m) { const o = Math.hypot(m[0] - x, m[1] - z) / 2; conc.box((m[0] + x) / 2, (m[1] + z) / 2, Y - 3, Y - 1.8, 1, 2 + o, ux, uz, CONC2); run = 0; } } }
      }
    }
    window.Hills.dice(bed); window.Hills.dice(steel); ground(bed.mesh(layer(M.area, 3), 114), steel.mesh(layer(M.mark, 2.8), 115));
  }

  // ------------------------------------------------------------------ parks, lakes
  const parks = [], keepOut = []; // keepOut: discs where nothing is planted
  function shoreMap(E) { // a picture from above that holds the distance to the nearest bank, up to 16 m: the water shader makes the depth from it
    if (!E.length) return; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const s of E) { x0 = Math.min(x0, s.ax, s.bx); x1 = Math.max(x1, s.ax, s.bx); z0 = Math.min(z0, s.az, s.bz); z1 = Math.max(z1, s.az, s.bz); }
    const N = window.MOBILE ? 1024 : 2048, R = 16, size = Math.max(x1 - x0, z1 - z0) + 2, q = size / N, a = new Uint8Array(N * N).fill(255);
    for (const s of E) { const n = Math.ceil(Math.hypot(s.bx - s.ax, s.bz - s.az) / 24) || 1, dx = (s.bx - s.ax) / n, dz = (s.bz - s.az) / n, l2 = dx * dx + dz * dz || 1;
      for (let k = 0; k < n; k++) { const ax = s.ax + dx * k, az = s.az + dz * k, i0 = Math.max(0, Math.floor((Math.min(ax, ax + dx) - R - x0) / q)), i1 = Math.min(N - 1, Math.ceil((Math.max(ax, ax + dx) + R - x0) / q)), j0 = Math.max(0, Math.floor((Math.min(az, az + dz) - R - z0) / q)), j1 = Math.min(N - 1, Math.ceil((Math.max(az, az + dz) + R - z0) / q));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = x0 + (i + .5) * q - ax, pz = z0 + (j + .5) * q - az, t = clamp((px * dx + pz * dz) / l2, 0, 1), d = Math.hypot(px - dx * t, pz - dz * t) / R * 255; if (d < a[j * N + i]) a[j * N + i] = d; } } }
    const t = new T.DataTexture(a, N, N, T.RedFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; window.Air.u.nShore.value = t; window.Air.u.nShoreBox.value.set(x0, z0, 1 / size, R);
  }
  function meshAreas(M) {
    const land = new Geo(), water = new Geo(), banks = [];
    const C = { grass: col('#7f9a55'), wood: col('#5f7d43'), scrub: col('#8b8f58'), pitch: col('#b08a5a'), water: col('#3d5a5c') };
    for (const [kind, name, ring, ...holes] of D.areas) {
      const o = toRing(ring, true), hs = holes.map(h => toRing(h, false)); if (o.length < 3) continue;
      fill(kind === 'water' ? water : land, o, hs, 0, .05, C[kind]);
      parks.push({ kind, name, o });
      if (kind === 'water') for (const q of [o, ...hs]) q.forEach((a, i) => { const b = q[(i + 1) % q.length]; banks.push(solid(a[0], a[1], b[0], b[1], -1, 1.5, 'water')); });
    }
    window.Hills.dice(land, 24); ground(land.mesh(layer(M.area, 3.6), 110), water.mesh(layer(M.water, 3.2), 112)); shoreMap(banks);
    // ground, tinted by low-frequency noise so the texture repeat is not obvious
    const g = grid();
    const p = g.attributes.position, uv = g.attributes.uv, cs = []; const a = col('#c2b08a'), b = col('#a3a275');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = clamp(.5 + .5 * Math.sin(x * .011 + Math.sin(z * .007) * 2) * Math.cos(z * .013 + Math.sin(x * .005) * 2), 0, 1); uv.setXY(i, x / 9, z / 9); cs.push(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); }
    g.setAttribute('color', new T.Float32BufferAttribute(cs, 3));
    const m = new T.Mesh(g, layer(M.ground, 7)); m.renderOrder = 100; m.receiveShadow = true; ground(m);
  }
  function grid() { // close-meshed where there is height data, wide outside
    const D = window.GROUND, q = window.LITE ? 32 : 24, line = (a, b, f0, f1) => { const l = [-6500, -4500, a - 600, a - 200]; for (let v = a; v < b; v += v >= f0 && v < f1 && !window.LITE ? 12 : q) l.push(v); l.push(b, b + 200, b + 600, 5500, 7500); return l; }, X = line(D.x0, D.x0 + (D.nx - 1) * D.q, 240, 1160), Z = line(D.z0, D.z0 + (D.nz - 1) * D.q, 960, 2280) /* finer round the lake, where the banks are steep */, p = [], n = [], ix = [];
    for (const z of Z) for (const x of X) { p.push(x, 0, z); n.push(0, 1, 0); } for (let j = 1; j < Z.length; j++) for (let i = 1; i < X.length; i++) { const a = (j - 1) * X.length + i - 1, b = a + 1, c = a + X.length, d = c + 1; ix.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); return g;
  }
  function fill(g, o, hs, y, s, c) {
    const v = q => q.map(p => new T.Vector2(p[0], p[1])), all = o.concat(...hs);
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(v(o), hs.map(v))) g.up(all[i][0], y, all[i][1], all[j][0], y, all[j][1], all[k][0], y, all[k][1], s, c);
  }

  // ------------------------------------------------------------------ buildings
  const buildings = [], GONE = new Set([26]); // GONE: map rows whose real building was demolished, so they get no name (26 is Mindspace Building 7, once Qualcomm)
  function parseBuildings() {
    const HT = window.HEIGHTS && window.HEIGHTS.length === D.buildings.length ? window.HEIGHTS : []; // measured heights, row for row with the map
    for (const [row, [tag, lv, type, name, ring, ...holes]] of D.buildings.entries()) {
      const src = tag ? 1 : lv ? 2 : HT[row] ? HT[row][0] : 0, h = tag || (src >= 3 ? HT[row][1] : 0);
      const o = toRing(ring, true); if (o.length < 3) continue;
      const A = area(o); if (A < 6) continue;
      let cx = 0, cz = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (const p of o) { cx += p[0]; cz += p[1]; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
      const b = { type, name: GONE.has(row) ? '' : name, o, hs: holes.map(q => toRing(q, false)), A, cx: cx / o.length, cz: cz / o.length, solid: true, skip: false };
      const R = rnd(), work = /commercial|office|retail|hospital|government|warehouse/.test(type), home = /residential|apartments|house/.test(type);
      let f = lv;
      if (!f) {
        if (/shed|cowshed|parking|roof/.test(type)) f = 1;
        else if (type === 'retail') f = 4;
        else if (work) f = A > 1800 ? 7 + Math.floor(R * 7) : A > 500 ? 4 + Math.floor(R * 4) : 3 + Math.floor(R * 2);
        else if (type === 'apartments') f = A > 700 ? 8 + Math.floor(R * 8) : 5;
        else if (A < 45) f = 1; else if (A < 110) f = 1 + Math.floor(R * 3); else if (A < 700) f = 3 + Math.floor(R * 3.4);
        else if (home) f = 5 + Math.floor(R * 3); else f = A < 1800 ? 4 + Math.floor(R * 5) : 5 + Math.floor(R * 9);
      }
      b.style = type === 'construction' ? 'frame' : (work && A > 500) || (!home && A > 900) ? (R * 97 % 1 < .5 ? 'glass' : 'office') : 'home';
      const fh = b.style === 'home' || b.style === 'frame' ? 3.2 : 3.9;
      b.h = h ? h / 10 : f * fh + .5; b.f = h && !lv ? Math.max(1, Math.round(h / 10 / fh)) : f; b.src = src; b.osmName = b.name; b.gone = GONE.has(row);
      buildings.push(b); bldGrid.add(x0, z0, x1, z1, 4, b);
    }
    // Footprints that OSM has lying across a public carriageway would block it, so they are left out.
    const edges = new Grid();
    for (const b of buildings) b.o.forEach((a, i) => { const c = b.o[(i + 1) % b.o.length]; edges.add(a[0], a[1], c[0], c[1], 0, { ax: a[0], az: a[1], bx: c[0], bz: c[1], b }); });
    for (const r of roads) if (r.drive && r.rank >= 2) for (let i = 1; i < r.pts.length; i++) {
      const p = r.pts[i - 1], q = r.pts[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(L / 10) || 1;
      for (let k = 0; k < n; k++) {
        const s = { ax: p[0] + (q[0] - p[0]) * k / n, az: p[1] + (q[1] - p[1]) * k / n, bx: p[0] + (q[0] - p[0]) * (k + 1) / n, bz: p[1] + (q[1] - p[1]) * (k + 1) / n };
        for (const [x, z] of [[s.ax, s.az], [s.bx, s.bz]]) for (const e of edges.at(x, z)) if (!e.b.skip && cross(s, e) >= 0) {
          if (e.b.type === 'train_station' || e.b.type === 'roof') continue;
          if (r.tunnel) e.b.solid = false; else e.b.skip = true;
        }
      }
    }
  }

  const HOME = ['#f3ead7', '#efe0bd', '#e9cfae', '#f5f2ea', '#d9e2e4', '#e8c9b4', '#d6dcc6', '#f0d9a8', '#cfd3d6', '#e3b9a0', '#f7f5f0', '#c9d8e2', '#f0b98a', '#e7a79a', '#b9d3b4', '#f2cf7a', '#d9d0de', '#bccfd8', '#dfb68c', '#f4e3e0'].map(col);
  const OFFICE = ['#f2f1ed', '#dfe3e6', '#e6d9c6', '#cdd3d8', '#d8c3ae', '#f7f3e8', '#c9b8a2'].map(col), GLASS = ['#ffffff', '#cfe3ee', '#d7eee4', '#c5cfe0', '#e8dcc8'].map(col), PLAIN = [[1, 1, 1]];
  const ROOF = ['#b4afa5', '#a39d92', '#c4beb2', '#9d8f83'].map(col);
  const tanks = [], awnings = []; // awnings: shop walls that face a busy street
  function meshBuildings(M, conc) {
    const TILE = 640, tiles = new Map();
    const geo = (b, mat) => { const k = Math.floor(b.cx / TILE) + ',' + Math.floor(b.cz / TILE) + ',' + mat; let g = tiles.get(k); if (!g) { tiles.set(k, g = new Geo()); g.mat = mat; } return g; };
    let n = 0;
    for (const b of buildings) {
      if (b.skip) continue; n++;
      if (b.custom) { if (b.solid) for (const q of [b.o, ...b.hs]) q.forEach((p, i) => { const e = q[(i + 1) % q.length]; solid(p[0], p[1], e[0], e[1], 0, b.h, 'wall'); }); continue; } // modelled in landmarks.js
      const rings = [b.o, ...b.hs], roof = geo(b, 'solid'), rc = pick(ROOF);
      if (b.type !== 'roof' && b.type !== 'train_station' && window.Facades.covers(b)) { window.Facades.building(b, roof); continue; } // js/facades.js
      if (b.type === 'roof' || b.type === 'train_station') { // canopies and the elevated metro station stand on air
        const y0 = b.type === 'roof' ? 4.7 : 10.5, y1 = b.type === 'roof' ? 5.1 : 22, c = col('#c8ccce'); b.solid = false; b.h = y1;
        for (const q of rings) q.forEach((p, i) => { const e = q[(i + 1) % q.length], L = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1; roof.wall(p[0], p[1], e[0], e[1], y0, y1, y0, y1, (e[1] - p[1]) / L, -(e[0] - p[0]) / L, 0, L * .1, 0, .5, c); });
        fill(roof, b.o, b.hs, y1, .1, c); continue;
      }
      const pal = b.style === 'home' ? HOME : b.style === 'office' ? OFFICE : b.style === 'glass' ? GLASS : PLAIN, tint = mul(pick(pal), .92 + rnd() * .1);
      const look = Math.abs(Math.sin(b.cx * 12.9898 + b.cz * 78.233) * 43758.5453) % 1; // steady per building, separate from the world's random stream
      b.mat = b.style === 'home' ? (b.f > 7 ? (look < .5 ? 'tower' : look < .8 ? 'flats' : 'home') : look < .4 ? 'home' : look < .7 ? 'flats' : 'tower') : b.style === 'office' ? (look < .5 ? 'office' : 'clad') : b.style === 'glass' ? (look < .55 ? 'glass' : 'fins') : b.style;
      const g = geo(b, b.mat), ou = Math.floor(rnd() * 4), ov = Math.floor(rnd() * 4), bay = b.style === 'home' ? 3.4 : 4; let run = ou; // bays carry on around corners, so round towers do not repeat one window
      for (const q of rings) q.forEach((p, i) => {
        const e = q[(i + 1) % q.length], dx = e[0] - p[0], dz = e[1] - p[1], L = Math.hypot(dx, dz); if (L < .05) return;
        const nx = dz / L, nz = -dx / L, bays = L < 1.9 ? .03 : Math.max(1, Math.round(L / bay)); let y0 = 0, f0 = 0;
        if (b.solid) solid(p[0], p[1], e[0], e[1], 0, b.h, 'wall');
        if (b.style === 'home' && b.f >= 2 && b.f < 9 && L > 4) { // shopfronts where a wall faces a busy street
          const mx = p[0] + dx / 2 + nx * 7, mz = p[1] + dz / 2 + nz * 7;
          if (roadGrid.at(mx, mz).some(s => s.r.rank >= 3 && !s.r.bridge && nearest(s, mx, mz).d < s.hw + 5)) { const u = Math.floor(rnd() * 4); y0 = 3.4; f0 = 1; geo(b, 'shop').wall(p[0], p[1], e[0], e[1], 0, y0, 0, y0, nx, nz, u / 4, (u + bays) / 4, 0, 1, [1, 1, 1]); awnings.push({ a: p, b: e, nx, nz, L, bays }); }
        }
        g.wall(p[0], p[1], e[0], e[1], y0, b.h, y0, b.h, nx, nz, run / 4, (run + bays) / 4, (ov + f0) / 4, (ov + b.f) / 4, tint); if (bays >= 1) run += bays;
      });
      fill(roof, b.o, b.hs, b.h, .1, rc);
      if (b.style !== 'frame' && b.A > 70 && b.f > 1 && !b.hs.length && inPoly(b.o, b.cx, b.cz)) {
        const e = b.o[1], p = b.o[0], L = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1, ux = (e[0] - p[0]) / L, uz = (e[1] - p[1]) / L, k = Math.sqrt(b.A);
        const hx = Math.min(b.style === 'home' ? 1.7 : 5, k * .16), hz = Math.min(b.style === 'home' ? 2.2 : 6, k * .2);
        if ([[1, 1], [-1, 1], [1, -1], [-1, -1]].every(([i, j]) => inPoly(b.o, b.cx + ux * hx * i - uz * hz * j, b.cz + uz * hx * i + ux * hz * j))) {
          roof.box(b.cx, b.cz, b.h, b.h + 2.6, hx, hz, ux, uz, b.style === 'home' ? tint : CONC);
          if (b.style === 'home') tanks.push([b.cx, b.h + 2.6, b.cz]);
        }
      }
    }
    window.Facades.finish();
    for (const g of tiles.values()) W.group.add(g.mesh(M[g.mat]));
    const cg = new T.CylinderGeometry(.62, .68, 1.5, 10); cg.translate(0, .75, 0); // rooftop water tanks
    scatter(cg, new T.MeshStandardMaterial({ color: '#1d1e20', roughness: .6 }), tanks.map(t => ({ x: t[0], y: t[1], z: t[2], s: 1, r: 0 })), false, { tile: 400, to: 900 });
    W.stats.buildings = n; W.stats.skipped = buildings.length - n; W.stats.estimated = buildings.filter(b => !b.skip && W.match(b) === 'guessed').length;
  }

  // ------------------------------------------------------------------ how well each building is matched to real data
  W.SOURCES = ['guessed', 'OpenStreetMap height', 'OpenStreetMap floor count', 'Open Buildings 2023 satellite estimate', 'Open Buildings 2022 satellite estimate, low confidence because 2023 disagrees'];
  W.match = b => b.photo ? 'photo' : b.src === 4 ? 'low' : b.src ? 'data' : 'guessed'; // low is never counted as matched; b.photo is set only for landmarks that passed a review against their photos
  W.matchColours = { photo: '#2f7fe0', data: '#2fa866', low: '#e3bd2f', guessed: '#e0662f' };
  W.matchCounts = () => { const n = { photo: 0, data: 0, low: 0, guessed: 0, total: 0, src: [0, 0, 0, 0, 0] }; for (const b of buildings) if (!b.skip) { n[W.match(b)]++; n.total++; n.src[b.src]++; } return n; };
  W.matchView = function () { // a coloured skin over every building, made the first time it is asked for
    const tiles = new Map(), group = new T.Group(), mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
    for (const b of buildings) {
      if (b.skip) continue; const k = Math.floor(b.cx / 320) + ',' + Math.floor(b.cz / 320), c = col(W.matchColours[W.match(b)]); let g = tiles.get(k); if (!g) tiles.set(k, g = new Geo());
      const y0 = b.type === 'roof' ? 4.7 : b.type === 'train_station' ? 10.5 : 0;
      for (const q of [b.o, ...b.hs]) q.forEach((p, i) => { const e = q[(i + 1) % q.length], L = Math.hypot(e[0] - p[0], e[1] - p[1]); if (L > .05) g.wall(p[0], p[1], e[0], e[1], y0, b.h, y0, b.h, (e[1] - p[1]) / L, -(e[0] - p[0]) / L, 0, 1, 0, 1, c); });
      fill(g, b.o, b.hs, b.h, .1, c);
    }
    for (const g of tiles.values()) group.add(g.mesh(mat)); return group;
  };
  W.buildingAhead = function (x, z, yaw) { for (let d = 2; d < 120; d += 1.5) { const px = x - Math.sin(yaw) * d, pz = z - Math.cos(yaw) * d; for (const b of bldGrid.at(px, pz)) if (!b.skip && inPoly(b.o, px, pz)) return b; } return null; };

  // Instances split into tiles so off-screen ones are culled. from and to: only drawn when the tile is that far from the camera, in metres.
  W.everything = () => { if (shown) shown.children = W.lods.filter(l => l.own).map(l => l.m); listed = false; }; // all tiles at once, for work that must miss none; the next W.lod puts it right
  W.lods = []; let shown = null; // drawing light: small things end at 60% of their distance
  // A tile is looked at again only when the camera has come far enough for anything about it to change: of some 19,000 a few hundred are due each time.
  let trip = 0, lx = 1e9, lz = 1e9, at = [], listed = false; const CLOSE = window.LITE ? 36 : 55;
  W.lod = (x, z) => {
    const far = (X, Z, h) => Math.hypot(Math.max(0, Math.abs(X - x) - h), Math.max(0, Math.abs(Z - z) - h)); trip += Math.hypot(x - lx, z - lz); lx = x; lz = z; W.lodSeen = 0; const A = W.lods, n = A.length; if (at.length !== n) at = new Float64Array(n); for (let i = 0; i < n; i++) {
      if (at[i] > trip) continue; const l = A[i]; W.lodSeen++; const d = far(l.x, l.z, l.half), to = l.to * (window.LITE && l.to > 150 && l.to <= 1200 ? .6 : 1), b = l.block ? far(l.block[0], l.block[1], l.block[2]) : 0; let wait = Math.min(Math.abs(d - to), Math.abs(d - l.from));
      if (l.to <= 400 && l.cast) { l.m.castShadow = d < CLOSE; wait = Math.min(wait, Math.abs(d - CLOSE)); } if (l.block) wait = Math.min(wait, Math.abs(b - l.from));
      const on = d >= l.from && d < to && !(l.block && b >= l.from); if (on !== l.m.visible) { l.m.visible = on; listed = false; } at[i] = trip + wait;
    }
    if (shown && !listed) { listed = true; const c = []; for (const l of W.lods) if (l.own && l.m.visible) c.push(l.m); shown.children = c; } // only what is visible stays in the scene, so hidden tiles cost nothing per frame. block: a bigger tile that stands in for this one once all of it is far
  };
  const own = new Map(); // one copy of a material for tinted and one for plain instances: sharing it makes the renderer look its shader up again at every switch
  function copyOf(mat, tint) { let c = own.get(mat); if (!c) own.set(mat, c = {}); const k = tint ? 't' : 'p'; if (!c[k]) { c[k] = mat.clone(); if (mat._obc) c[k].onBeforeCompile = mat._obc; Object.assign(c[k].defines, mat.defines); } return c[k]; }
  function scatter(geo, mat, items, tint, { tile = 500, from = 0, to = 0, shadow = true, block = 0, card = false } = {}) {
    if (card && window.Packs.on) { if (block) cards(geo, mat, items, tile, from, to); return; } /* the larger blocks only save calls, which packs do better */ mat = copyOf(mat, tint); const t = new Map(), o = new T.Object3D(), c = new T.Color();
    for (const i of items) { const k = Math.floor(i.x / tile) + ',' + Math.floor(i.z / tile); if (t.has(k)) t.get(k).push(i); else t.set(k, [i]); }
    for (const [k, l] of t) {
      const m = new T.InstancedMesh(geo, mat, l.length); m.castShadow = shadow; m.receiveShadow = true;
      if (to) { const [i, j] = k.split(',').map(Number); W.lods.push({ m, x: (i + .5) * tile, z: (j + .5) * tile, half: tile / 2, from, to, cast: shadow, block: block && [(Math.floor(i * tile / block) + .5) * block, (Math.floor(j * tile / block) + .5) * block, block / 2] }); }
      l.forEach((i, n) => { o.position.set(i.x, i.y || 0, i.z); o.rotation.y = i.r; o.scale.set(i.s, i.sy || i.s, i.sz || i.s); o.updateMatrix(); m.setMatrixAt(n, o.matrix); if (tint) m.setColorAt(n, i.rgb ? c.setRGB(...i.rgb.map(v => v * 1.5)) : i.c ? c.set(i.c) : c.setHSL(.2 + i.k * .075, .42 + i.k * .14, .2 + i.k * .1)); });
      m.computeBoundingSphere(); W.group.add(m);
    }
  }

  // Far trees, a few triangles each: made as fixed shapes, with their colour painted in, so that they can share one buffer (packs.js). They do not sway, which nobody can see from there.
  function cards(geo, mat, items, tile, from, to) {
    let m0 = own.get(geo); if (!m0) { own.set(geo, m0 = mat.clone()); if (mat._obc) m0.onBeforeCompile = mat._obc; Object.assign(m0.defines, mat.defines); } const A = geo.attributes, P = A.position.array, N = A.normal.array, V = A.uv.array, C = A.color.array, nv = A.position.count, c = new T.Color(), t = new Map();
    const same = new Int32Array(nv), keep = []; for (let i = 0; i < nv; i++) { let k = 0; for (; k < keep.length; k++) { const j = keep[k]; if ([[P, 3], [N, 3], [V, 2], [C, 3]].every(([a, s]) => { for (let q = 0; q < s; q++) if (a[i * s + q] !== a[j * s + q]) return false; return true; })) break; } if (k === keep.length) keep.push(i); same[i] = k; } const u = keep.length;
    for (const i of items) { const k = Math.floor(i.x / tile) * 4096 + Math.floor(i.z / tile); if (t.has(k)) t.get(k).push(i); else t.set(k, [i]); }
    for (const k of [...t.keys()].sort((a, b) => a - b)) { // neighbours follow one another in the buffer
      const l = t.get(k), n = l.length * u, p = new Float32Array(n * 3), d = new Int8Array(n * 4), v = new Float32Array(n * 2), q = new Float32Array(n * 3), ix = new Uint32Array(l.length * nv);
      l.forEach((i, e) => { const s = Math.sin(i.r), g = Math.cos(i.r), sx = i.s, sy = i.sy || i.s, sz = i.sz || i.s; c.setHSL(.2 + i.k * .075, .42 + i.k * .14, .2 + i.k * .1); for (let a = 0; a < u; a++) { const j = keep[a] * 3, o = e * u + a, X = P[j] * sx, Z = P[j + 2] * sz; p[o * 3] = i.x + X * g + Z * s; p[o * 3 + 1] = (i.y || 0) + P[j + 1] * sy; p[o * 3 + 2] = i.z - X * s + Z * g;
        let x = N[j] / sx, y = N[j + 1] / sy, z = N[j + 2] / sz; const h = Math.hypot(x, y, z) || 1; x /= h; y /= h; z /= h; d[o * 4] = Math.round((x * g + z * s) * 127); d[o * 4 + 1] = Math.round(y * 127); d[o * 4 + 2] = Math.round((z * g - x * s) * 127); v[o * 2] = V[keep[a] * 2]; v[o * 2 + 1] = V[keep[a] * 2 + 1]; const bark = C[j] - C[j + 2] >= .02; q[o * 3] = C[j] * (bark ? 1 : c.r); q[o * 3 + 1] = C[j + 1] * (bark ? 1 : c.g); q[o * 3 + 2] = C[j + 2] * (bark ? 1 : c.b); } for (let a = 0; a < nv; a++) ix[e * nv + a] = e * u + same[a]; });
      const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(p, 3)); b.setAttribute('normal', new T.BufferAttribute(d, 4, true)); b.setAttribute('uv', new T.BufferAttribute(v, 2)); b.setAttribute('color', new T.BufferAttribute(q, 3)); b.setIndex(new T.BufferAttribute(ix, 1)); const m = new T.Mesh(b, m0); m.castShadow = false; m.receiveShadow = true; m.name = 'far trees'; flats.add(m); W.group.add(m);
      const I = Math.round(k / 4096), J = k - I * 4096; W.lods.push({ m, x: (I + .5) * tile, z: (J + .5) * tile, half: tile / 2, from, to, cast: false });
    }
  }

  // ------------------------------------------------------------------ trees and street lights
  function free(x, z, pad, bpad) {
    if (nearRoad(x, z, pad, true) || keepOut.some(k => Math.hypot(k[0] - x, k[1] - z) < k[2])) return false;
    for (const b of bldGrid.at(x, z)) { if (b.skip) continue; if (inPoly(b.o, x, z)) return false; for (let i = 0; i < b.o.length; i++) { const p = b.o[i], q = b.o[(i + 1) % b.o.length]; if (nearest({ ax: p[0], az: p[1], bx: q[0], bz: q[1] }, x, z).d < bpad) return false; } }
    return !parks.some(p => p.kind === 'water' && inPoly(p.o, x, z));
  }
  function plant() {
    const trees = [], lamps = [];
    const tree = (x, z, pad = .7) => { if (free(x, z, pad, 1.6)) { const s = .75 + rnd() * .6; trees.push({ x, z, s, sy: s * (.85 + rnd() * .35), r: rnd() * 6.3, k: rnd() }); solid(x, z, x, z, 0, 4, 'tree').r = .22; } };
    for (let i = 0; i < D.trees.length; i += 2) tree(D.trees[i] / 10, D.trees[i + 1] / 10, .3);
    for (const p of parks) {
      const per = { wood: 110, grass: 330, scrub: 420 }[p.kind]; if (!per) continue;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of p.o) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      const want = Math.min(260, area(p.o) / per); for (let i = 0, k = 0; k < want && i < want * 6; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (inPoly(p.o, x, z)) { k++; tree(x, z); } }
    }
    for (const r of roads) if (r.rank >= 2 && !r.bridge) {
      const n = normals(r.pts); let s = rnd() * 20, l = 10; const major = r.rank >= 4;
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
        for (let d = 0; d < L; d += 4) {
          s += 4; l += 4; const x = a[0] + ux * d, z = a[1] + uz * d;
          if (s > (major ? 15 : 34)) { s = rnd() * 8; const side = rnd() < .6 ? -1 : 1, o = (r.hw + (major ? 2.4 : 1.4)) * side; tree(x - uz * o, z + ux * o); }
          if (major && l > 34) { const o = r.hw + .7, px = x - uz * o, pz = z + ux * o; if (free(px, pz, .3, .6)) { lamps.push({ x: px, z: pz, s: 1, r: Math.atan2(uz, -ux) + Math.PI / 2 }); solid(px, pz, px, pz, 0, 9, 'lamp').r = .12; l = 0; } }
        }
      }
    }
    for (const r of roads) if (r.bridge && r.raised && r.rank >= 3) { let l = 20; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; l += L; if (l < 32 || r.h[i] < 2) continue; const x = b[0] + uz * (r.hw + .15), z = b[1] - ux * (r.hw + .15); if (onOtherDeck(r, x, z, r.h[i])) continue; lamps.push({ x, z, y: r.h[i], s: 1, r: Math.atan2(uz, -ux) + Math.PI / 2 }); l = 0; } } // flyovers: on the left parapet
    // Trees: the kind goes by area, so neighbours match. Near ones have leaf cards, far ones are a picture on two crossed cards.
    const { mat: leafy, kinds } = window.Shapes.plants(), TREES = window.LITE ? 110 : 200, byKind = { neem: [], rain: [], ashoka: [], palm: [] }, hash = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
    for (const t of trees) { const area = hash(Math.floor(t.x / 90), Math.floor(t.z / 90)), own = hash(t.x, t.z), q = own < .72 ? area : hash(t.z, t.x), k = q < .42 ? 'neem' : q < .74 ? 'rain' : q < .88 ? 'ashoka' : 'palm'; t.kind = k; byKind[k].push(t); }
    const far = []; for (const k in byKind) { scatter(kinds[k], leafy, byKind[k], true, { tile: 200, to: TREES }); for (const t of byKind[k]) far.push(k === 'ashoka' ? { ...t, s: t.s * .42, sy: t.sy * 1.05 } : k === 'palm' ? { ...t, s: t.s * .8, sy: t.sy * 1.2 } : k === 'rain' ? { ...t, s: t.s * 1.2, sy: t.sy * .9 } : t); }
    const FAR = { from: TREES, to: 2600, shadow: false }; scatter(kinds.far, leafy, far, true, { ...FAR, tile: 200, block: 600, card: true }); scatter(kinds.far, leafy, far, true, { ...FAR, tile: 600, card: true });
    { // forest: so many trees stand close together that only the nearest few get real leaves
      const F = W.forest || [], wood = { neem: [], rain: [] }, all = [], NEAR = window.LITE ? 30 : 50; for (let i = 0; i < F.length; i += 2) { const x = F[i], z = F[i + 1], k = hash(x, z), q = hash(z, x); if (k > .12 && [[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22]].some(e => bldGrid.at(x + e[0], z + e[1]).some(b => !b.skip && !/^iLabs/.test(b.name || ''))) || !free(x, z, 1.8, 3.5)) continue; const s = 1.15 + k * .75, t = { x, z, s, sy: s * (.9 + q * .4), r: q * 6.3, k: q * .8 }; wood[k < .6 ? 'neem' : 'rain'].push(t); all.push(k < .6 ? t : { ...t, s: t.s * 1.2, sy: t.sy * .9 }); solid(x, z, x, z, 0, 4, 'tree').r = .25; }
      for (const k in wood) scatter(kinds[k], leafy, wood[k], true, { tile: 50, to: NEAR }); const o = { from: NEAR, to: 2600, shadow: false }; scatter(kinds.far, leafy, all, true, { ...o, tile: 50, block: 150, card: true }); scatter(kinds.far, leafy, all, true, { ...o, tile: 150, card: true }); W.stats.forest = all.length;
      const low = []; all.forEach((t, i) => { if (window.LITE && i % 2) return; const a = t.r * 2, x = t.x + Math.cos(a) * 3.4, z = t.z + Math.sin(a) * 3.4; if (free(x, z, 1.6, 2)) low.push({ x, z, y: -1.5, s: .62 + t.k * .3, sy: .62 + t.k * .25, r: a, k: .5 + t.k * .5 }); }); scatter(kinds.far, leafy, low, true, { tile: 150, to: 1300, shadow: false, block: window.Packs.on ? 1 : 0, card: true }); // undergrowth, sunk into the ground up to its crown
    }
    scatter(kinds.bush, leafy, W.shrubs, true, { tile: 100, to: 260 }); W.treeSpots = trees; W.stats.shrubs = W.shrubs.length; W.stats.kinds = Object.keys(byKind).map(k => k + ' ' + byKind[k].length).join(', ');    const lg = new Geo(), steel = col('#8b9094'); lg.box(0, 0, 0, 9, .08, .08, 1, 0, steel); lg.box(-1.1, 0, 8.9, 9.02, 1.2, .05, 1, 0, steel); lg.box(-2.2, 0, 8.8, 8.95, .4, .14, 1, 0, col('#e8e6da'));
    const lm = lg.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .4 })); scatter(lm.geometry, lm.material, lamps, false, { tile: 250, to: 700 });
    W.lamps = lamps; W.medians = medians; W.stats.trees = trees.length; W.stats.lamps = lamps.length;
  }

  // ------------------------------------------------------------------ 2D map for the HUD
  W.mapScale = .5;
  function drawMap() {
    const c = document.createElement('canvas'), b = W.bounds, k = W.mapScale; c.width = (b.x1 - b.x0) * k; c.height = (b.z1 - b.z0) * k;
    const g = c.getContext('2d'); g.fillStyle = '#e9e5da'; g.fillRect(0, 0, c.width, c.height); g.scale(k, k); g.translate(-b.x0, -b.z0); g.lineJoin = g.lineCap = 'round';
    const poly = q => { g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
    for (const p of parks) { g.fillStyle = p.kind === 'water' ? '#8fbcd0' : p.kind === 'pitch' ? '#d9c9a5' : '#bdd3a0'; poly(p.o); g.fill(); }
    g.fillStyle = '#cdc6b8'; for (const q of buildings) if (!q.skip) { poly(q.o); g.fill(); }
    const rs = roads.filter(r => r.drive).sort((a, c) => (a.bridge - c.bridge) || a.rank - c.rank);
    for (const r of rs) { g.strokeStyle = '#a59d8c'; g.lineWidth = r.hw * 2 + 4; poly(r.pts); g.stroke(); }
    for (const r of rs) { g.strokeStyle = r.rank >= 5 ? '#f0b64a' : r.rank >= 3 ? '#fbe08a' : '#ffffff'; g.lineWidth = r.hw * 2 + (r.rank >= 3 ? 2 : 0); poly(r.pts); g.stroke(); }
    W.map = c;
  }

  W.landmark = (x, z) => { let n = null, d = 90; for (const b of W.named) { const q = Math.hypot(b.cx - x, b.cz - z) - Math.sqrt(b.A) / 2 - (b.custom ? 40 : 0); if (q < d) { d = q; n = b; } } return n && (n.custom ? window.Shown(n.name) : window.Shown.all(n.name)); };

  // City-wide meshes are cut into tiles, so the parts off screen are skipped in the picture, the shadows and the reflection alike.
  const REACH = { 100: 2600, 110: 2300, 114: 900, 115: 500, 118: 700, 120: 1100, 130: 2300, 140: 800 }; // how far each ground layer is drawn (by renderOrder); beyond that it is under a pixel or lost in the haze
  function split() {
    let n = 0; const list = W.group.children.slice(); W.group.children = []; for (let at = 0; at < list.length; at++) { const m = list[at]; list[at] = null; W.group.children.push(m); // each whole shape can be forgotten as soon as it is cut up
      if (!m.isMesh || m.isInstancedMesh || m.children.length || Array.isArray(m.material)) continue; let g = m.geometry; const tris = (g.index ? g.index.count : g.attributes.position.count) / 3, to = REACH[m.renderOrder]; if (tris < 20000 && !to) continue; g.computeBoundingSphere(); const R = g.boundingSphere.radius; if (R < 700) continue;
      if (g.index) g = g.toNonIndexed(); const T0 = to ? 700 : R > 5000 ? 2200 : 1100, A = Object.entries(g.attributes), p = g.attributes.position.array, cells = new Map(); for (let i = 0; i < p.length / 9; i++) { const k = Math.floor((p[i * 9] + p[i * 9 + 3] + p[i * 9 + 6]) / 3 / T0) + ',' + Math.floor((p[i * 9 + 2] + p[i * 9 + 5] + p[i * 9 + 8]) / 3 / T0); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(i); }
      for (const [k0, l] of cells) { const q = new T.BufferGeometry(); for (const [k, a] of A) { const w = a.itemSize * 3, o = new a.array.constructor(l.length * w); l.forEach((t, i) => o.set(a.array.subarray(t * w, t * w + w), i * w)); q.setAttribute(k, new T.BufferAttribute(o, a.itemSize, a.normalized)); } const c = new T.Mesh(q, m.material); c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.scale.copy(m.scale); c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; c.renderOrder = to ? 240 - m.renderOrder : m.renderOrder; /* the ground from the top down: what a road covers is never shaded */ c.name = m.name; W.group.children.push(c); c.parent = W.group; n++; if (to) { const [i, j] = k0.split(',').map(Number); W.lods.push({ m: c, x: (i + .5) * T0, z: (j + .5) * T0, half: T0 / 2, from: 0, to, cast: false }); } } W.group.children.splice(W.group.children.indexOf(m), 1); m.parent = null; m.geometry = null;
    } W.stats.tiles = n;
    // small things are left out once they are about four pixels tall
    const known = new Set(W.lods.map(l => l.m)); let few = 0; for (const m of W.group.children) { if (!m.isMesh && !m.isLineSegments || known.has(m) || m.children.length || m.renderOrder) continue; m.updateMatrix(); const g = m.geometry; let b; if (m.isInstancedMesh) { if (!m.boundingSphere) m.computeBoundingSphere(); b = m.boundingSphere; } else { if (!g.boundingSphere) g.computeBoundingSphere(); b = g.boundingSphere; } const R = b.radius * m.scale.x, to = R / .0045; if (!(to < 2400)) continue; const c = b.center.clone().applyMatrix4(m.matrix); W.lods.push({ m, x: c.x, z: c.z, half: R * .7, from: 0, to, cast: m.castShadow }); few++; } W.stats.small = few;
  }

  // Triangles that share a corner use one copy of it: less memory, and the card works each corner out once. Neighbouring triangles are near one another in the lists, so only the last few corners are compared.
  function weld(root) {
    const t0 = performance.now(), seen = new Set(); let was = 0, now = 0, lost = 0; root.traverse(o => { const g = o.geometry; if (!o.isMesh || !g || seen.has(g)) return; seen.add(g); if (g.index || g.groups.length || g.morphAttributes.position || o.material.defines && 'AIR_WATER' in o.material.defines) return;
      const A = Object.entries(g.attributes), n = g.attributes.position.count; if (n < 12 || A.some(([, a]) => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute || a.count !== n || a.usage !== T.StaticDrawUsage)) return;
      const P = g.attributes.position.array, N = g.attributes.normal && g.attributes.normal.array; if (N) for (let i = 0; i < n * 3; i += 9) for (let k = i; k < i + 9; k += 3) if (!(Math.abs(N[k]) + Math.abs(N[k + 1]) + Math.abs(N[k + 2]) > 1e-4)) { const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z); if (l > 1e-9) { N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l; } else N[k + 1] = 1; lost++; } // a side without a direction would be drawn as a black hole with a glow round it
      const L = A.filter(([k]) => k !== 'position').map(([, a]) => [a.array, a.itemSize]), ix = new Uint32Array(n), keep = new Uint32Array(n); let m = 0;
      for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let hit = -1; for (let j = m - 1, e = Math.max(0, m - 9); j >= e && hit < 0; j--) { const q = keep[j]; if (P[q * 3] !== x || P[q * 3 + 1] !== y || P[q * 3 + 2] !== z) continue; let same = true; for (let l = 0; l < L.length && same; l++) { const a = L[l][0], s = L[l][1]; for (let c = 0; c < s; c++) if (a[q * s + c] !== a[i * s + c]) { same = false; break; } } if (same) hit = j; } if (hit < 0) { keep[m] = i; hit = m++; } ix[i] = hit; }
      was += n; now += m; if (m > n * .9) { now += n - m; return; } for (const [k, a] of A) { const s = a.itemSize, f = a.array, t = new f.constructor(m * s); for (let j = 0; j < m; j++) for (let c = 0; c < s; c++) t[j * s + c] = f[keep[j] * s + c]; g.setAttribute(k, new T.BufferAttribute(t, s, a.normalized)); } g.setIndex(new T.BufferAttribute(m < 65536 ? Uint16Array.from(ix) : ix, 1)); });
    W.stats.weld = { was, now, lost, ms: Math.round(performance.now() - t0) };
  }

  // Tiles that draw the same shape each get a wrapper of their own round the same data. The renderer keeps one wiring of inputs for each wrapper; with one for all it was wired anew for every tile, in every pass
  function apart(root) {
    const seen = new Set(); let n = 0; root.traverse(o => { const g = o.geometry; if (!o.isInstancedMesh || !g) return; if (!seen.has(g)) { seen.add(g); return; } if (!g.boundingSphere) g.computeBoundingSphere(); const q = new T.BufferGeometry(); q.index = g.index; for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); for (const r of g.groups) q.addGroup(r.start, r.count, r.materialIndex); q.boundingSphere = g.boundingSphere; o.geometry = q; n++; }); W.stats.wrappers = n;
  }

  W.build = function* () { // in parts, for the loading screen: see loading.js
    yield ['Reading the map', .154]; const t0 = performance.now(), M = buildMaterials(); seed = WORLD_SEED;
    parseRoads(); elevateBridges(); growBounds(); indexRoads(); parseBuildings();
    const lay = (geo, mat, push, order, max = 9) => { window.Hills.dice(geo, max); ground(geo.mesh(layer(mat, push), order)); }; // a surface lying on the ground: a smaller push lies on top of a larger one
    const kit = { loose: m => { flats.add(m); return m; }, /* stands on the slope, not level with the house beside it */ lay, Geo, col, facade, texture, normalMap, canvas, fill, solid, pier, medianPier, keep: (x, z, r) => keepOut.push([x, z, r]), nearRoad, inPoly, toPts, ribbon, normals, roads, parks, buildings, rnd: () => rnd(), mul, pick, clamp, nearest, roadGrid, bldGrid, solidGrid, free, scatter, awnings };
    yield ['Laying the roads', .212]; W.initLandmarks(kit, M); window.Facades.init(kit);
    meshAreas(M); window.Hills.inPoly = inPoly; window.Hills.nearest = nearest; window.Hills.init(parks, roads, window.MOBILE); for (const l of window.Landmarks) if (l.claim) l.claim();
    const conc = meshRoads(M); meshRails(M, conc); yield ['Raising the buildings', .273]; meshBuildings(M, conc);
    let i = 0; for (const l of window.Landmarks) { yield ['Building the landmarks', .273 + .143 * ++i / window.Landmarks.length]; const keep = seed; l.build(conc); seed = keep; } window.Metro.finish();
    for (const { spot: q } of window.Landmarks) { const dx = q.face[0] - q.x, dz = q.face[1] - q.z, l = Math.hypot(dx, dz) || 1; for (const d of [-6, 6, 16, 26]) if (d < l) kit.keep(q.x + dx / l * d, q.z + dz / l * d, 6.5); } // clear view from each jump spot
    yield ['Planting the trees', .431]; window.Hills.dice(conc, 24); { const m = conc.mesh(M.concrete); ground(m); } plant(); yield ['Setting up the street stalls', .5]; window.Street.names(kit, M); window.Street.life(kit, M); yield ['Letting the traffic in', .579]; window.Traffic.init(kit); window.Grass.init(kit); yield ['Drawing the map', .592]; window.Hills.level(W.group, buildings, flats); split(); weld(W.group); apart(W.group); window.Packs.gather(W.group, W.lods); drawMap();
    W.named = buildings.filter(b => b.name && !b.skip); W.roads = roads; W.buildings = buildings;
    W.group.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; }); W.group.updateMatrixWorld(true); W.group.updateMatrixWorld = () => {}; const tiles = new Set(); for (const l of W.lods) if (l.own = l.m.parent === W.group) tiles.add(l.m); shown = new T.Group(); shown.matrixAutoUpdate = false; W.group.children = W.group.children.filter(m => !tiles.has(m)); for (const m of tiles) m.parent = shown; W.group.add(shown); // nothing in the city moves, so its thousands of positions are worked out once
    W.stats.roads = roads.length; W.stats.ms = Math.round(performance.now() - t0);
  };
  // Shapes that never change are given up here once the graphics card has them. After a lost picture the game loads again anyway (platform.js)
  W.release = function (root) {
    const drop = function () { this.array = NONE; }, seen = new Set(), one = m => { const g = m.geometry; if (!g || seen.has(m)) return; seen.add(m); if (m.isInstancedMesh) { if (!m.boundingSphere) m.computeBoundingSphere(); if (m.instanceMatrix.usage === T.StaticDrawUsage) { m.instanceMatrix.onUpload(drop); if (m.instanceColor) m.instanceColor.onUpload(drop); } }
      if (!g.boundingSphere) g.computeBoundingSphere(); if (m.material.defines && 'AIR_WATER' in m.material.defines) return; /* rain.js looks for the shore in it */ for (const k in g.attributes) { const a = g.attributes[k]; if (a.usage === T.StaticDrawUsage && !a.isInterleavedBufferAttribute) a.onUpload(drop); } if (g.index) g.index.onUpload(drop); };
    root.traverse(o => { if (o.isMesh) one(o); }); for (const l of W.lods) if (l.m.isMesh) one(l.m);
    // the same for painted pictures: a canvas is emptied once every texture made from it is on the card
    const use = new Map(), take = t => { const c = t && t.isCanvasTexture && t.image; if (!c || !c.getContext) return; let u = use.get(c); if (!u) use.set(c, u = new Set()); if (u.has(t)) return; u.add(t); t.onUpdate = () => { u.delete(t); t.onUpdate = null; if (!u.size) c.width = c.height = 0; }; };
    const all = m => { for (const k in m) if (m[k] && m[k].isTexture) take(m[k]); }; root.traverse(o => [o.material].flat().forEach(all)); for (const l of W.lods) if (l.m.material) [l.m.material].flat().forEach(all); take(window.Air.u.nMap && window.Air.u.nMap.value);
  }; const NONE = new Float32Array(0);
  W.util = { cross, inPoly, roadGrid };
})();
