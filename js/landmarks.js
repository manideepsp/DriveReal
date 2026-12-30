// Hand-built landmarks. Shapes follow OpenStreetMap outlines and the openly licensed photos in reference/.
// Each entry: name, spot (where the number key puts the car, and what it faces), claim() to take over OSM buildings, build().
(function () {
  'use strict';
  const T = THREE, W = window.World, L = window.Landmarks = [];
  let U, M; // world.js helpers and materials, set in build
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // Flat quad, corners counter-clockwise seen from the front. uv in metres * s unless given.
  function quad(g, a, b, c, d, col, s = .2, uv) {
    const n = unit(cross(sub(b, a), sub(d, a))), w = Math.hypot(...sub(b, a)) * s, h = Math.hypot(...sub(d, a)) * s, t = uv || [0, 0, w, h];
    const v = (p, x, y) => g.v(p[0], p[1], p[2], n[0], n[1], n[2], x, y, col);
    v(a, t[0], t[1]); v(b, t[2], t[1]); v(c, t[2], t[3]); v(a, t[0], t[1]); v(c, t[2], t[3]); v(d, t[0], t[3]);
  }
  // Straight member between two points with a w x h section.
  function beam(g, a, b, w, h, col, up = [0, 1, 0]) {
    const d = unit(sub(b, a)); let x = cross(d, up); if (Math.hypot(...x) < .01) x = cross(d, [1, 0, 0]); x = unit(x); const y = cross(x, d);
    const c = p => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(add(p, x, i * w / 2), y, j * h / 2)), A = c(a), B = c(b);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(g, A[j], A[i], B[i], B[j], col); }
    quad(g, A[0], A[1], A[2], A[3], col); quad(g, B[1], B[0], B[3], B[2], col);
  }
  // Extruded outline: pts [[u, v]...] in the plane (origin o, axes u and v), thickness t along the front normal u x v.
  function plate(g, o, u, v, pts, holes, t, col, s = .2, rim = g, rimCol = col) {
    const n = cross(u, v), at = (p, k) => add(add(add(o, u, p[0]), v, p[1]), n, k), V = q => q.map(p => new T.Vector2(p[0], p[1]));
    if (T.ShapeUtils.area(V(pts)) < 0) pts = pts.slice().reverse(); holes = holes.map(h => T.ShapeUtils.area(V(h)) > 0 ? h.slice().reverse() : h);
    const all = pts.concat(...holes), put = (p, k, m) => { const q = at(p, k); g.v(q[0], q[1], q[2], n[0] * m, n[1] * m, n[2] * m, p[0] * s, p[1] * s, col); };
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(V(pts), holes.map(V))) { put(all[i], t / 2, 1); put(all[j], t / 2, 1); put(all[k], t / 2, 1); put(all[k], -t / 2, -1); put(all[j], -t / 2, -1); put(all[i], -t / 2, -1); }
    for (const r of [pts, ...holes]) r.forEach((p, i) => { const q = r[(i + 1) % r.length]; quad(rim, at(p, -t / 2), at(q, -t / 2), at(q, t / 2), at(p, t / 2), rimCol, s); });
  }
  const arc = (cx, cz, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r, Math.cos(a), Math.sin(a)]; });
  // Plain raised lettering on a transparent sheet. (nx,nz) is the direction it faces.
  function sign(text, x, y, z, nx, nz, h, o = {}) {
    const px = 96, c = document.createElement('canvas'), g = c.getContext('2d'), rows = Array.isArray(text) ? text : [text], font = `${o.weight || 700} ${px * .8}px ${o.font || '"Segoe UI", Arial, sans-serif'}`;
    g.font = font; const pad = o.bg ? px * .35 : 4, tw = Math.max(...rows.map(r => g.measureText(r).width)); c.width = Math.ceil(tw + pad * 2); c.height = Math.ceil(px * rows.length * (o.lead || 1) + (o.bg ? pad : 0));
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, c.width, c.height); }
    g.font = font; g.fillStyle = o.color || '#222'; g.textAlign = 'center'; g.textBaseline = 'middle'; rows.forEach((r, i) => g.fillText(r, c.width / 2, (o.bg ? pad / 2 : 0) + px * (o.lead || 1) * (i + .53)));
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const H = h * rows.length * (o.lead || 1), m = new T.Mesh(new T.PlaneGeometry(H * c.width / c.height, H), new T.MeshStandardMaterial({ map: t, roughness: .5, alphaTest: o.bg ? 0 : .4, emissive: o.glow ? '#ffffff' : '#000000', emissiveMap: o.glow ? t : null, emissiveIntensity: o.glow || 0 }));
    m.position.set(x, y, z); m.rotation.y = Math.atan2(nx, nz); m.receiveShadow = true; W.group.add(m); return m;
  }
  const stack = s => s.split('').map(c => c === ' ' ? '' : c); // vertical lettering, one letter per row
  const claim = test => { const b = U.buildings.find(test); if (b) { b.custom = true; b.skip = false; b.solid = true; } return b; };
  // One wall seen from outside: s runs left to right in metres, y up, out is the distance in front of the wall.
  function face(A, B) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, 0, (B[1] - A[1]) / L], n = [-u[2], 0, u[0]], at = (s, y = 0, out = 0) => [A[0] + u[0] * s + n[0] * out, y, A[1] + u[2] * s + n[2] * out];
    const rect = (g, s0, s1, y0, y1, out, c, k = .2, kv = k) => { const a = at(s0, 0, out), b = at(s1, 0, out); g.wall(a[0], a[2], b[0], b[2], y0, y1, y0, y1, n[0], n[2], s0 * k, s1 * k, y0 * kv, y1 * kv, c); };
    const box = (g, s0, s1, y0, y1, o0, o1, c) => { const m = at((s0 + s1) / 2, 0, (o0 + o1) / 2); g.box(m[0], m[2], y0, y1, (s1 - s0) / 2, (o1 - o0) / 2, u[0], u[2], c); };
    return { L, u, n, at, rect, box };
  }
  // Any three.js shape, moved, turned and stretched, into a Geo.
  function blob(g, geo, pos, scale, col, rot = [0, 0, 0], base) {
    const m = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...scale)); if (base) m.premultiply(base);
    geo = geo.index ? geo.toNonIndexed() : geo.clone(); geo.applyMatrix4(m); const a = geo.attributes.position, n = geo.attributes.normal; for (let i = 0; i < a.count; i++) g.v(a.getX(i), a.getY(i), a.getZ(i), n.getX(i), n.getY(i), n.getZ(i), 0, 0, col);
  }
  W.landmarkKit = { blob, quad, beam, plate, arc, sign, stack, claim, unit, cross, face, get U() { return U; }, get M() { return M; } }; // U and M are ready once claim() and build() run; used by the files in js/landmarks/

  // ------------------------------------------------------------------ 1. Cyber Towers
  // Two terracotta crescents wrapped in a white diagrid, a glass atrium in each gap, and a pergola crown.
  const CT = { x: -306, z: -495.6, R: 46.5 };
  L.push({
    name: 'Cyber Towers', spot: { x: -422, z: -419, face: [-318, -484] },
    claim() { const b = claim(b => Math.hypot(b.cx - CT.x, b.cz - CT.z) < 12 && b.A > 4000); b.name = 'Cyber Towers'; b.h = 43; this.b = b; },
    build() {
      const { x: X, z: Z, R } = CT, F = 3.9, TOP = 10 * F + 1, rad = Math.PI / 180, white = U.col('#eceae4'), dark = U.col('#6f6a64');
      const face = U.facade('#c08e6b', 225, (g, S, glass, i, lift, matte) => { // long spandrels, ribbon windows between them
        for (const x of [4, 45, 86]) glass(x, 46, 38, 42, `hsl(212,30%,${22 + U.rnd() * 14}%)`, 18, 150);
        g.fillStyle = '#a87552'; g.fillRect(0, 38, S, 8); lift(0, 36, S, 10, 175); lift(0, 88, S, 6, 160); if (i % 2) { g.fillStyle = '#c08e6b'; g.fillRect(112, 46, 16, 42); lift(112, 46, 16, 42, 128); matte(112, 46, 16, 42); }
      }, { grain: 40, tilt: .02 });
      const wall = new U.Geo(), p = new U.Geo(), gl = new U.Geo(), tc = new U.Geo();
      const wings = [[-13.7, 127.6], [166.2, 307]];
      for (const [d0, d1] of wings) {
        const n = 39, a = arc(X, Z, R, d0 * rad, d1 * rad, n), low = arc(X, Z, R - 3, d0 * rad, d1 * rad, n);
        for (let i = 0; i < n; i++) {
          const s = a[i], e = a[i + 1], m = [(s[2] + e[2]) / 2, (s[3] + e[3]) / 2];
          wall.wall(s[0], s[1], e[0], e[1], F, TOP, F, TOP, m[0], m[1], i / 4, (i + 1) / 4, 0, 10 / 4 - .22, [1, .97, .93]);
          gl.wall(low[i][0], low[i][1], low[i + 1][0], low[i + 1][1], 0, F, 0, F, m[0], m[1], i / 4, (i + 1) / 4, 0, .25, [.5, .55, .58]); // shaded ground floor
          quad(tc, [s[0], F, s[1]], [e[0], F, e[1]], [low[i + 1][0], F, low[i + 1][1]], [low[i][0], F, low[i][1]], dark); quad(tc, [e[0], F, e[1]], [s[0], F, s[1]], [low[i][0], F, low[i][1]], [low[i + 1][0], F, low[i + 1][1]], dark);
          if (i % 3 === 0) beam(p, [s[0] - s[2], 0, s[1] - s[3]], [s[0] - s[2], F, s[1] - s[3]], .8, .8, white);
        }
        // white diagrid: diamonds two floors tall, held off the wall on hub plates
        const nb = 22, off = arc(X, Z, R + .95, (d0 + .8) * rad, (d1 - .8) * rad, nb), node = (i, j) => [off[i][0], F + .3 + j * F * .985, off[i][1]];
        for (let i = 0; i < nb; i++) for (let j = 0; j < 9; j++) { const e = (i + j) % 2 === 0; beam(p, node(i, e ? j : j + 1), node(i + 1, e ? j + 1 : j), .36, .42, white); }
        for (let i = 0; i <= nb; i++) for (let j = 0; j <= 9; j++) if ((i + j) % 2 === 0) { const q = node(i, j), o = off[i]; beam(p, [q[0] - o[2] * .95, q[1], q[2] - o[3] * .95], [q[0] + o[2] * .35, q[1], q[2] + o[3] * .35], 1, 1, white); }
        // crown: two rings joined by raking ribs
        const nc = 34, inr = arc(X, Z, R - .6, d0 * rad, d1 * rad, nc), our = arc(X, Z, R + 3.4, d0 * rad, d1 * rad, nc);
        for (let i = 0; i <= nc; i++) {
          beam(p, [inr[i][0], TOP + .2, inr[i][1]], [our[i][0], TOP + 3.3, our[i][1]], .3, .55, white);
          if (i < nc) { beam(p, [our[i][0], TOP + 3.3, our[i][1]], [our[i + 1][0], TOP + 3.3, our[i + 1][1]], .5, 1, white); beam(p, [inr[i][0], TOP + .1, inr[i][1]], [inr[i + 1][0], TOP + .1, inr[i + 1][1]], .5, .5, white); }
        }
      }
      // the two entrance gaps: fin walls, atrium glass, name box
      const gaps = [[[-333.9, -459.3], [-325.1, -470.4], [-336.2, -487.1], [-350.9, -484.5]], [[-277.8, -533], [-287.7, -519.7], [-276.4, -502.7], [-260.6, -506.6]]];
      for (const [o1, i1, i2, o2] of gaps) {
        const mid = [(i1[0] + i2[0]) / 2, (i1[1] + i2[1]) / 2], n = unit([(o1[0] + o2[0]) / 2 - mid[0], 0, (o1[1] + o2[1]) / 2 - mid[1]]), side = [-n[2], 0, n[0]];
        for (const [o, i, q] of [[o1, i1, i2], [o2, i2, i1]]) {
          const d = unit([o[0] - i[0], 0, o[1] - i[1]]), e = [o[0] + d[0] * 3.2, o[1] + d[2] * 3.2], s0 = [i[0] - d[0] * 5, i[1] - d[2] * 5], H = TOP + 2.8;
          beam(tc, [s0[0], H / 2, s0[1]], [e[0], H / 2, e[1]], 1.7, H, U.col('#c9956f'));
          const inward = unit([q[0] - i[0], 0, q[1] - i[1]]), k = Math.sign(inward[0] * -d[2] + inward[2] * d[0]), fn = [-d[2] * k, 0, d[0] * k]; // slit windows on the face towards the entrance
          for (let f = 1; f < 10; f++) { const w = [e[0] - d[0] * 2.2 + fn[0] * .87, f * F + 1.6, e[1] - d[2] * 2.2 + fn[2] * .87]; beam(tc, w, [w[0] - d[0] * .7, w[1], w[2] - d[2] * .7], .06, 1.7, U.col('#22282e')); }
          sign(stack('CYBER TOWERS'), e[0] + fn[0] * .9 - d[0] * 1, TOP - 13, e[1] + fn[2] * .9 - d[2] * 1, fn[0], fn[2], 1.25, { color: '#4a2f22', font: 'Georgia, serif', lead: .92 });
        }
        const HG = 33.5, wide = Math.hypot(i1[0] - i2[0], i1[1] - i2[1]) + 1, steps = 10; let prev = null;
        for (let i = 0; i <= steps; i++) { // bowed atrium glass
          const t = i / steps * 2 - 1, b = 5.5 * Math.sqrt(1 - t * t * .96), c = [mid[0] + side[0] * t * wide / 2 + n[0] * b, mid[1] + side[2] * t * wide / 2 + n[2] * b];
          if (prev) { const nn = unit([n[0] * 1.2 + side[0] * t * .8, 0, n[2] * 1.2 + side[2] * t * .8]); gl.wall(prev[0], prev[1], c[0], c[1], 0, HG, 0, HG, nn[0], nn[2], (i - 1) / 5, i / 5, 0, 3.6, [.78, 1.06, .84]); }
          prev = c;
        }
        const bw = wide / 2 + 4.2, c = [mid[0] + n[0] * 3.6, mid[1] + n[2] * 3.6]; p.box(c[0], c[1], HG, HG + 6.2, bw, 3.4, side[0], side[2], U.col('#dcdedd'));
        for (let i = 1; i < 14; i++) { const t = (i / 14 * 2 - 1) * bw; beam(p, [c[0] + side[0] * t + n[0] * 3.42, HG, c[1] + side[2] * t + n[2] * 3.42], [c[0] + side[0] * t + n[0] * 3.42, HG + 6.2, c[1] + side[2] * t + n[2] * 3.42], .07, .07, U.col('#aab0b2')); }
        sign('CYBER TOWERS', c[0] + n[0] * 3.56, HG + 3.5, c[1] + n[2] * 3.56, n[0], n[2], 2.5, { color: '#2a2c30', font: 'Georgia, serif' });
      }
      const roof = new U.Geo(); U.fill(roof, this.b.o, [], TOP, .1, U.col('#a89c8e')); roof.box(X, Z, TOP, TOP + 3.4, 9, 7, .8, .6, U.col('#cfc8bd'));
      // roof mast and satellite dish
      const mast = [X + 14, TOP, Z - 14]; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam(p, [mast[0] + i * 1.1, TOP, mast[2] + j * 1.1], [mast[0] + i * .3, TOP + 13, mast[2] + j * .3], .14, .14, white);
      for (let k = 1; k < 7; k++) { const r = 1.1 - k * .11, y = TOP + k * 1.9; beam(p, [mast[0] - r, y, mast[2] - r], [mast[0] + r, y, mast[2] + r], .08, .08, white); beam(p, [mast[0] + r, y, mast[2] - r], [mast[0] - r, y, mast[2] + r], .08, .08, white); }
      const dish = new T.Mesh(new T.SphereGeometry(5, 24, 6, 0, Math.PI * 2, 0, .75), new T.MeshStandardMaterial({ color: '#f1f0ec', roughness: .6, side: T.DoubleSide })); dish.scale.y = -1; dish.position.set(X - 10, TOP + 10, Z + 16); dish.castShadow = true; W.group.add(dish);
      beam(p, [X - 10, TOP, Z + 16], [X - 10, TOP + 5.2, Z + 16], .7, .7, white);
      W.group.add(wall.mesh(face), p.mesh(M.paint), gl.mesh(M.glass), tc.mesh(M.concrete), roof.mesh(M.solid));
    }
  });

  // ------------------------------------------------------------------ 2. Cyber Gateway
  // Two office bars tied together at each end by a giant white portal that overhangs both sides.
  L.push({
    name: 'Cyber Gateway', spot: { x: -697, z: 6, face: [-746, -52] },
    claim() { const b = claim(b => b.name === 'Nexiilabs'); b.name = 'Cyber Gateway'; b.h = 27; b.solid = false; // walls are added in build, so the open centre can be driven through
      this.b = b; },
    build() {
      const O = [-740, 0, -62.2], u = [.952, 0, .306], v = [.306, 0, -.952], H = 27, at = (a, b, y = 0) => [O[0] + u[0] * a + v[0] * b, y, O[2] + u[2] * a + v[2] * b];
      const white = [1, 1, 1], panel = new U.Geo(), gl = new U.Geo(), ofc = new U.Geo(), p = new U.Geo(), conc = new U.Geo(), roof = new U.Geo(), grey = U.col('#c9cbc9'), P = 1 / 6;
      const Y = [0, 1, 0], round = (cx, cy, r, sy = 1) => Array.from({ length: 16 }, (_, i) => [cx + Math.cos(i / 8 * Math.PI) * r, cy + Math.sin(i / 8 * Math.PI) * r * sy]);
      for (const [a, dir, half] of [[-1.8, 1, 45.7], [-105.2, -1, 45.7]]) { // end portals
        const ax = [v[0] * -dir, 0, v[2] * -dir], o = at(a, 0); // seen from outside, x runs left to right
        const outline = [[-half, 0], [-17.5, 0], [-10, 22.6], [10, 22.6], [17.5, 0], [half, 0], [half, H], [-half, H]], holes = [];
        for (const s of [-1, 1]) { // stacked raking openings by the outer edges
          holes.push([[s * 43, 14.8], [s * 43, 24], [s * 32.5, 24], [s * 31.6, 23], [s * 34.2, 15.6], [s * 35.2, 14.8]], [[s * 43, 3], [s * 43, 13], [s * 35.6, 13], [s * 35, 12], [s * 38, 3.8], [s * 38.8, 3]]);
        }
        for (let i = -2; i <= 2; i++) holes.push(round(i * 3.5, 24.9, 1.1, .85)); // the five portholes over the opening
        plate(panel, o, ax, Y, outline, holes, 3.6, white, P);
        for (const s of [-1, 1]) { // zig-zag escape stairs down the face
          for (let f = 0; f < 6; f++) { const y = 3 + f * 3.8, c = s * (25.5 - f * .9), d = f % 2 ? 1 : -1, q = (x, yy, out) => { const w = add(o, ax, c + x); return [w[0] + u[0] * dir * out, yy, w[2] + u[2] * dir * out]; };
            beam(p, q(-2.6 * d, y, 2.9), q(2.6 * d, y + 3.8, 2.9), 1.7, .4, grey); beam(p, q(2.4 * d, y + 3.7, 2.9), q(4.2 * d, y + 3.7, 2.9), 1.9, .35, grey);
            for (const k of [.9, 1.3]) beam(p, q(-2.6 * d, y + k, 3.75), q(2.6 * d, y + 3.8 + k, 3.75), .07, .07, U.col('#8d9294')); }
        }
        if (dir === 1) for (const s of [-1, 1]) { const e = at(a, s * (half + .06)); sign(stack('CYBER GATEWAY'), e[0], 14.5, e[2], v[0] * s, v[2] * s, 1.75, { color: '#2d4668', font: 'Georgia, serif', lead: .98 }); }
      }
      for (const s of [-1, 1]) { // office bars
        const q = (a, b, y) => at(a, s * b, y), face = (g, a0, a1, b, y0, y1, out, c, su, sv) => { const A = q(a0, b), B = q(a1, b); g.wall(A[0], A[2], B[0], B[2], y0, y1, y0, y1, v[0] * s * out, v[2] * s * out, 0, Math.abs(a1 - a0) * su, 0, (y1 - y0) * sv, c); };
        face(gl, -3.5, -103.5, 37, 0, H - 1.2, 1, [.72, .95, 1.2], 1 / 12, 1 / 15); face(panel, -3.5, -103.5, 37.05, H - 1.8, H, 1, white, P, P);
        face(ofc, -3.5, -103.5, 11, 0, H, -1, white, 1 / 16, 1 / 15.4);
        U.fill(roof, [q(-3, 11), q(-103.6, 11), q(-103.6, 37), q(-3, 37)].map(w => [w[0], w[2]]), [], H - .6, .1, U.col('#b9b6ae'));
        // rounded stair core half way along, with raking white cheeks cut into the glass
        const o = q(-53.5, 37.12), ax = [u[0] * -s, 0, u[2] * -s]; plate(panel, o, ax, Y, [[-6, 0], [6, 0], [13.5, H], [-13.5, H]], [], .3, white, P);
        const c = q(-53.5, 37), n = 14; let prev = null; const base = Math.atan2(v[2] * s, v[0] * s);
        for (let i = 0; i <= n; i++) { const t = base - 1.75 + 3.5 * i / n, w = [c[0] + Math.cos(t) * 7.2, c[2] + Math.sin(t) * 7.2, Math.cos(t), Math.sin(t)]; if (prev) { const nx = (prev[2] + w[2]) / 2, nz = (prev[3] + w[3]) / 2, mid = Math.abs(i - n / 2 - .5) < 2.2; panel.wall(prev[0], prev[1], w[0], w[1], 0, H + 3, 0, H + 3, nx, nz, i * .3, (i + 1) * .3, 0, 5, white);
          if (mid) for (const [y0, y1] of [[3, 11.5], [14, 24]]) gl.wall(prev[0] + nx * .08, prev[1] + nz * .08, w[0] + nx * .08, w[1] + nz * .08, y0, y1, y0, y1, nx, nz, i / 8, (i + 1) / 8, 0, .6, [.72, .95, 1.2]); } prev = w; }
        U.fill(roof, arc(c[0], c[2], 7.2, 0, Math.PI * 2 * 15 / 16, 15).map(w => [w[0], w[1]]), [], H + 3, .1, grey);
        const pl = q(-70, 24); roof.box(pl[0], pl[2], H - .6, H + 2.6, 13, 5, u[0], u[2], U.col('#a7aaab'));
      }
      const hard = (a0, b0, a1, b1, r = 0) => { const A = at(a0, b0), B = at(a1, b1); U.solid(A[0], A[2], B[0], B[2], 0, H, 'wall').r = r; };
      for (const s of [-1, 1]) { for (const a of [-1.8, -105.2]) hard(a, s * 18.5, a, s * 44.7, 1.8); hard(-3.5, s * 11, -103.5, s * 11); hard(-3.5, s * 37, -103.5, s * 37); hard(-53.5, s * 37, -53.5, s * 37, 7.2); }
      for (let k = 1; k < 7; k++) { const a = -104 * k / 7; beam(p, at(a, -11, 21), at(a, 11, 21), 1.4, 1.2, grey); } // ties across the open centre
      // folded concrete entrance canopy on ribbed piers, beside the main road
      let c0 = null; for (let a = 30; a < 70 && !c0; a += 4) for (let b = -26; b < 30; b += 4) { const w = at(a, b); if ([[0, 0], [9, 0], [-9, 0], [0, 3], [0, -3], [14, 0]].every(([i, j]) => { const q = at(a + j, b + i); return !U.nearRoad(q[0], q[2], 1.5, true); })) { c0 = [a, b]; break; } }
      if (c0) {
        const [a, b] = c0; U.keep(at(a, b)[0], at(a, b)[2], 17); const q = (x, y, z) => at(a + z, b + x, y), C = U.col('#cfccc2'), tip = q(15, 9.2, 0), l = [q(-13, 13, -3), q(-13, 13, 3)], m = [q(1, 8.2, -2.6), q(1, 8.2, 2.6)], mt = [q(1, 10.4, -2.6), q(1, 10.4, 2.6)], lt = [q(-13, 14.4, -3), q(-13, 14.4, 3)];
        const two = (...w) => { quad(conc, ...w, C); quad(conc, ...w.slice().reverse(), C); };
        two(lt[0], lt[1], mt[1], mt[0]); two(l[0], l[1], m[1], m[0]); two(l[0], m[0], mt[0], lt[0]); two(l[1], m[1], mt[1], lt[1]); two(l[0], l[1], lt[1], lt[0]); two(mt[0], mt[1], tip, tip); two(m[0], m[1], tip, tip); two(m[0], tip, tip, mt[0]); two(m[1], tip, tip, mt[1]);
        for (const [x, w] of [[-8, 1.6], [0, 2.2]]) { const f = q(x, 0, 0); conc.box(f[0], f[2], 0, x < 0 ? 11.5 : 8.6, w / 2, 1.5, v[0], v[2], C); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const A = q(x + i * w / 2, 0, j * 1.5), B = q(x - j * w / 2 * (i * j), 0, i * j * j * 1.5); U.solid(A[0], A[2], B[0], B[2], 0, 9, 'wall'); } }
        const t = q(-4, 3.2, 1.7); sign('HITEC CITY', t[0], t[1], t[2], u[0], u[2], .95, { color: '#5b5e60', bg: '#d9d7cf', font: 'Georgia, serif' });
      }
      W.group.add(panel.mesh(M.panel), gl.mesh(M.glass), ofc.mesh(M.office), p.mesh(M.paint), conc.mesh(M.concrete), roof.mesh(M.solid));
    }
  });

  // ------------------------------------------------------------------ 3. Durgam Cheruvu cable bridge
  // One faceted pylon at each bank, standing between the carriageways, with a single fan of white stays each way.
  L.push({
    name: 'Durgam Cheruvu Cable Bridge', spot: { x: 0, z: 0, face: [0, 0] },
    claim() { // centre line between the two mapped carriageways, over the water
      const rs = U.roads.filter(r => r.bridge && r.name === 'Durgam Cheruvu Bridge'), lake = U.parks.filter(q => q.kind === 'water');
      const all = rs.map(r => r.pts.filter(q => lake.some(l => U.inPoly(l.o, q[0], q[1])))).sort((a, b) => b.length - a.length)[0], e0 = all[0], e1 = all[all.length - 1], l = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
      const ux = (e1[0] - e0[0]) / l, uz = (e1[1] - e0[1]) / l, mid = [(e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2], far = rs.find(r => !r.pts.includes(e0)), own = rs.find(r => r.pts.includes(e0));
      const offset = (r, x, z) => { let b = null; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], c = r.pts[i], n = W.nearest({ ax: a[0], az: a[1], bx: c[0], bz: c[1] }, x, z); if (!b || n.d < b.d) b = { d: n.d, o: -(n.x - x) * uz + (n.z - z) * ux, i, t: n.t, h: r.h[i - 1] + (r.h[i] - r.h[i - 1]) * n.t, x: n.x, z: n.z }; } return b; };
      this.axis = { ux, uz, mid, rs: [own, far], offset };
      const at = d => { const x = mid[0] + ux * d, z = mid[1] + uz * d, a = offset(own, x, z), b = offset(far, x, z); return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: (a.h + b.h) / 2, gap: Math.abs(a.o - b.o) - own.hw - far.hw }; };
      this.at = at; this.half = 117;
      const s = offset(own, mid[0] - ux * 62, mid[1] - uz * 62), k = own.pts[s.i], j = own.pts[s.i - 1], fwd = own.one ? 1 : 1, dir = [(k[0] - j[0]) * fwd, (k[1] - j[1]) * fwd];
      const start = dir[0] * ux + dir[1] * uz > 0 ? s : offset(far, mid[0] - ux * 62, mid[1] - uz * 62);
      const f = at(100); this.spot = { x: start.x, z: start.z, y: start.h, face: [f.x, f.z] };
      W.stats.cable = { x: mid[0], z: mid[1], ux, uz, gap: at(0).gap, gapPylon: [at(-117).gap, at(117).gap] };
    },
    build() {
      const { ux, uz, rs, offset, mid } = this.axis, p = new U.Geo(), k = new U.Geo(), white = U.col('#dfe2e4'), edge = U.col('#c3c8cb'), px = -uz, pz = ux;
      const lines = [];
      for (const s of [-1, 1]) {
        const c = this.at(s * this.half), Y = c.y, sec = [[-Y, 1.9, 1], [15, 1.8, 1], [22, 1.85, 1.15], [33, 2.9, 3], [38, 2.85, 2.95], [54, 1.5, 1.5]]; // [height above deck, half length, half width]
        const ring = ([y, a, b]) => { const m = Math.min(a, b) * .45; return [[a, -b + m], [a, b - m], [a - m, b], [-a + m, b], [-a, b - m], [-a, -b + m], [-a + m, -b], [a - m, -b]].map(([i, j]) => [c.x + ux * i + px * j, Y + y, c.z + uz * i + pz * j]); };
        for (let q = 1; q < sec.length; q++) { const A = ring(sec[q - 1]), B = ring(sec[q]); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; quad(p, A[j], A[i], B[i], B[j], i % 2 ? edge : white); } }
        const top = ring(sec[5]); for (let i = 1; i < 7; i++) p.up(top[0][0], top[0][1], top[0][2], top[i][0], top[i][1], top[i][2], top[i + 1][0], top[i + 1][1], top[i + 1][2], .2, white);
        for (const w of [-1, 1]) quad(p, ...[[-.55, 35], [.55, 35], [.35, 52], [-.35, 52]].map(([a, y]) => { const b = 2.98 - Math.max(0, (y - 38) / 16) * 1.45; return [c.x + ux * a * w * -1 + px * (b + .03) * w, Y + y, c.z + uz * a * w * -1 + pz * (b + .03) * w]; }), U.col('#8f979c')); // recessed slot in the head
        p.box(c.x, c.z, 0, Y - 1.3, 3.2, 4.2, ux, uz, edge); // broad pier below the deck
        for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const n = [-j, i], P = (a, b) => [c.x + ux * 3.2 * a + px * 4.2 * b, c.z + uz * 3.2 * a + pz * 4.2 * b], A = P(i, j), B = P(n[0], n[1]); U.solid(A[0], A[1], B[0], B[1], 0, Y - 1.4, 'pier'); }
        for (let n = 0; n < 12; n++) for (const d of [-1, 1]) { const e = this.at(s * this.half + d * (13 + n * 6.6)); lines.push([[c.x + ux * d * 1.95, Y + 14 + n * 1.7, c.z + uz * d * 1.95], [e.x, e.y + .4, e.z]]); }
      }
      const g = new T.CylinderGeometry(.13, .13, 1, 6), m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: '#f4f5f3', roughness: .4 }), lines.length), O = new T.Object3D(), up = new T.Vector3(0, 1, 0), v = new T.Vector3();
      lines.forEach(([a, b], i) => { v.set(...sub(b, a)); const l = v.length(); O.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); O.quaternion.setFromUnitVectors(up, v.normalize()); O.scale.set(1, l, 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); });
      m.castShadow = true; m.computeBoundingSphere(); W.group.add(m);
      // median between the carriageways, black and yellow kerbs, rails and slim lamps
      const yel = U.col('#e3b21c'), blk = U.col('#1d1e20'), rail = U.col('#b9bec2'); let n = 0;
      for (let d = -230; d < 230; d += 2) {
        const a = this.at(d), b = this.at(d + 2); if (a.gap > 0 && a.gap < 12 && a.y > 1.2) { const w = a.gap / 2 + .1, l = [a.x - px * w, a.y - .02, a.z - pz * w], r = [a.x + px * w, a.y - .02, a.z + pz * w], l1 = [b.x - px * w, b.y - .02, b.z - pz * w], r1 = [b.x + px * w, b.y - .02, b.z + pz * w]; quad(p, l, r, r1, l1, edge); quad(p, l1, r1, r, l, edge); }
        for (const r of rs) { const q = offset(r, mid[0] + ux * d, mid[1] + uz * d); if (q.h < 1.2) continue; const e = offset(r, mid[0] + ux * (d + 2), mid[1] + uz * (d + 2)); for (const w of [-1, 1]) { const o = (r.hw - .14) * w; beam(k, [q.x + px * o, q.h + .16, q.z + pz * o], [e.x + px * o, e.h + .16, e.z + pz * o], .24, .34, n % 2 ? yel : blk);
          const o2 = (r.hw + .15) * w; for (const y of [1.2, 1.5]) beam(p, [q.x + px * o2, q.h + y, q.z + pz * o2], [e.x + px * o2, e.h + y, e.z + pz * o2], .07, .07, rail); if (n % 2) beam(p, [q.x + px * o2, q.h + .9, q.z + pz * o2], [q.x + px * o2, q.h + 1.5, q.z + pz * o2], .08, .08, rail); } }
        n++;
      }
      W.group.add(p.mesh(M.paint), k.mesh(M.paint));
    }
  });

  // ------------------------------------------------------------------ 4. HITEC City metro station
  // Cream concourse box straddling the viaduct above the road, half-vault platform roofs, covered stairs to the pavement.
  L.push({
    name: 'HITEC City Metro Station', spot: { x: -23, z: -243, face: [-72, -312] },
    build() {
      const O = [-81.6, 0, -328], u = unit([-86.6, 0, -107]), v = [-u[2], 0, u[0]], HL = 68, HW = 12.3, at = (a, b, y = 0) => [O[0] + u[0] * a + v[0] * b, y, O[2] + u[2] * a + v[2] * b];
      const c = new U.Geo(), p = new U.Geo(), roof = new U.Geo(), cream = U.col('#e9dcc0'), shade = U.col('#cdbfa4'), steel = U.col('#8d959a'), sheet = U.col('#aab1b5'), dark = U.col('#2b2d2f'), red = U.col('#a5322c');
      const B0 = 8.2, B1 = 15.4, P1 = 16.9, Y = [0, 1, 0];
      for (const s of [-1, 1]) { // long sides: concourse openings, projecting ledge, platform parapet
        const ax = [u[0] * -s, 0, u[2] * -s], o = at(0, s * HW), holes = [];
        for (let k = -7; k <= 7; k++) if (k % 4) holes.push([[k * 8.6 - 3.3, B0 + 2.6], [k * 8.6 + 3.3, B0 + 2.6], [k * 8.6 + 3.3, B0 + 5], [k * 8.6 - 3.3, B0 + 5]]);
        plate(c, o, ax, Y, [[-HL, B0], [HL, B0], [HL, P1], [-HL, P1]], holes, .5, cream);
        quad(c, at(-HL * -s * -1, s * (HW - 1.2), B0), at(HL * -s * -1, s * (HW - 1.2), B0), at(HL * -s * -1, s * (HW - 1.2), B1), at(-HL * -s * -1, s * (HW - 1.2), B1), dark);
        beam(c, at(-HL, s * (HW + .5), B1 + .1), at(HL, s * (HW + .5), B1 + .1), .9, .35, cream); beam(p, at(-HL, s * (HW + .35), P1 + .1), at(HL, s * (HW + .35), P1 + .1), .5, .22, red);
        for (let a = -HL; a < HL; a += 4) { beam(p, at(a, s * (HW - .1), P1), at(a, s * (HW - .1), P1 + 1.1), .06, .06, steel); } for (const h of [.4, .75, 1.1]) beam(p, at(-HL, s * (HW - .1), P1 + h), at(HL, s * (HW - .1), P1 + h), .05, .05, steel);
        // platform slab beside the track, then the raking half-vault above it
        const e = [at(-HL, s * 3.1, B1 + .9), at(HL, s * 3.1, B1 + .9), at(HL, s * HW, B1 + .9), at(-HL, s * HW, B1 + .9)]; quad(c, ...(s > 0 ? e : e.slice().reverse()), shade);
        const n = 9, cv = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [s * (HW + 1.6 - t * (HW - .9)), P1 + 2.6 + 6.2 * Math.sin(t * 1.35)]; });
        for (let i = 0; i < n; i++) { const [b0, y0] = cv[i], [b1, y1] = cv[i + 1], w = [at(-HL + 3, b0, y0), at(HL - 3, b0, y0), at(HL - 3, b1, y1), at(-HL + 3, b1, y1)]; quad(roof, ...(s > 0 ? w.slice().reverse() : w), sheet, .5); quad(roof, ...(s > 0 ? w : w.slice().reverse()), U.col('#7d8589'), .5); }
        for (let a = -HL + 3; a <= HL - 3 + .1; a += 12.4) { for (let i = 0; i < n; i++) beam(p, at(a, cv[i][0], cv[i][1] - .25), at(a, cv[i + 1][0], cv[i + 1][1] - .25), .25, .4, steel); beam(p, at(a, s * 9.6, B1 + .9), at(a, s * 9.6, P1 + 3.4), .4, .4, steel); beam(p, at(a, s * 9.6, P1 + 3.4), at(a, cv[2][0], cv[2][1] - .3), .28, .28, steel); beam(p, at(a, s * 9.6, P1 + 3.4), at(a, cv[6][0], cv[6][1] - .3), .28, .28, steel); }
      }
      for (const s of [-1, 1]) { // end walls either side of the viaduct, with the station name
        const ax = [v[0] * s, 0, v[2] * s], o = at(s * HL, 0), wall = m => [[m * 2.9, B0], [m * HW, B0], [m * HW, P1], [m * 2.9, P1]], hole = m => [[m * 4.2, B0 + 1.4], [m * 7.4, B0 + 1.4], [m * 7.4, B0 + 3.9], [m * 4.2, B0 + 3.9]], h2 = m => [[m * 8.1, B0 + 1.4], [m * 11.3, B0 + 1.4], [m * 11.3, B0 + 3.9], [m * 8.1, B0 + 3.9]];
        const flip = cross(ax, Y); const A = (flip[0] * u[0] * s + flip[2] * u[2] * s > 0) === (s > 0) ? ax : ax.map(q => -q);
        plate(c, o, A, Y, wall(-1), [hole(-1), h2(-1)], .5, cream);
        const sq = []; for (let k = 0; k < 6; k++) if (k !== 3) sq.push([[4 + k * 1.3, B0 + 2.4], [4.7 + k * 1.3, B0 + 2.4], [4.7 + k * 1.3, B0 + 3.1], [4 + k * 1.3, B0 + 3.1]]); plate(c, o, A, Y, wall(1), sq, .5, cream);
        quad(c, ...[[-HW, B0], [HW, B0], [HW, B1], [-HW, B1]].map(q => { const w = add(add(o, A, q[0]), u, -s * 1.4); return [w[0], q[1], w[2]]; }), dark); quad(c, ...[[HW, B0], [-HW, B0], [-HW, B1], [HW, B1]].map(q => { const w = add(add(o, A, q[0]), u, -s * 1.4); return [w[0], q[1], w[2]]; }), dark);
        const t = add(add(o, A, -7.4), u, s * .3); sign('HITEC City', t[0], B0 + 6.1, t[2], u[0] * s, u[2] * s, 1.5, { color: '#2a2c30' });
        const r = add(add(o, A, -7.4), u, s * .3), ring = new T.Mesh(new T.TorusGeometry(.55, .13, 8, 24), new T.MeshStandardMaterial({ color: '#2f4f86', roughness: .4 })); ring.position.set(r[0], B0 + 7.6, r[2]); ring.rotation.y = Math.atan2(u[0] * s, u[2] * s); W.group.add(ring);
      }
      const under = [at(-HL, -HW, B0), at(HL, -HW, B0), at(HL, HW, B0), at(-HL, HW, B0)]; quad(c, ...under, shade); // underside
      for (let a = -HL + 4; a < HL; a += 11) beam(c, at(a, -HW + .3, B0 - .35), at(a, HW - .3, B0 - .35), 1, .7, cream);
      for (let a = -HL + 9; a < HL; a += 16.6) for (const da of [0, 3, -3, 6, -6]) { const w = at(a + da, 0); if (U.pier(c, w[0], w[2], B0 - .7, 1.2, 1.1, u[0], u[2]) || U.medianPier(c, w[0], w[2], B0 - .7, 1.1, .8, 9)) break; }
      // covered stairs: the nearest strip of pavement on each side that is clear of every carriageway
      for (const s of [-1, 1]) {
        let f = null; for (let b = 14; b < 34 && !f; b += 1) for (const a of [30, 10, -10, -30, 44, -44]) { let ok = true; for (let k = 0; k <= 24 && ok; k += 3) for (const e of [-1.7, 1.7]) { const w = at(a + k * -1, s * b + e); if (U.nearRoad(w[0], w[2], .4, true)) ok = false; } if (ok) { f = [a, s * b]; break; } }
        if (!f) continue; const [a, b] = f, y0 = B0 + .6; p.box(at(a + 2, b)[0], at(a + 2, b)[2], y0 - .5, y0, 2.4, 1.9, u[0], u[2], shade); beam(c, at(a + 2, s * HW, y0 - .3), at(a + 2, b - s * 1.8, y0 - .3), 3, .5, cream);
        for (const e of [-1, 1]) { beam(p, at(a + 2 + e * 1.4, s * HW, y0 + 1), at(a + 2 + e * 1.4, b, y0 + 1), .08, .9, steel); }
        for (let k = 0; k < 24; k++) { const y = y0 * (1 - k / 24), w = at(a - k * .95, b); c.box(w[0], w[2], Math.max(0, y - .7), y, .48, 1.7, u[0], u[2], shade); }
        for (const e of [-1.75, 1.75]) { beam(p, at(a, b + e, y0 + 1), at(a - 22.8, b + e, 1), .08, .08, steel); beam(p, at(a, b + e, y0 + .5), at(a - 22.8, b + e, .5), .06, .06, steel); for (let k = 0; k <= 24; k += 3) { const y = y0 * (1 - k / 24); beam(p, at(a - k * .95, b + e, y), at(a - k * .95, b + e, y + (k % 6 ? 1 : 3.2)), .1, .1, steel); } }
        for (let k = 0; k < 4; k++) { const yy = y0 * (1 - k / 4) + 3, x0 = a + 1.4 - k * 6; for (let i = 0; i < 6; i++) { const q = j => [x0 - j * 1.25, yy + .9 * Math.sin(j / 6 * Math.PI) - j * .18], [m, ym] = q(i), [m1, y1] = q(i + 1), w = [at(m, b - 2.3, ym), at(m1, b - 2.3, y1), at(m1, b + 2.3, y1), at(m, b + 2.3, ym)]; quad(roof, ...w, sheet, .5); quad(roof, ...w.slice().reverse(), sheet, .5); } }
        for (const k of [0, -10, -20]) { const w = at(a + k, b); U.keep(w[0], w[2], 8); }
        const q = [at(a + 4.4, b - 1.9), at(a + 4.4, b + 1.9), at(a - 23, b + 1.9), at(a - 23, b - 1.9)]; q.forEach((w, i) => { const e = q[(i + 1) % 4]; U.solid(w[0], w[2], e[0], e[2], 0, 9, 'wall'); }); for (const e of [-1.5, 1.5]) for (const k of [3.4, .6]) beam(c, at(a + k, b + e, 0), at(a + k, b + e, y0), .5, .5, cream);
      }
      W.group.add(c.mesh(M.concrete), p.mesh(M.paint), roof.mesh(M.sheet));
    }
  });

  // ------------------------------------------------------------------ 5. Inorbit Mall
  L.push({
    name: 'Inorbit Mall', spot: { x: 171, z: 1415.3, face: [228, 1376] },
    claim() { const b = claim(b => /^Inorbit Mall/.test(b.name || '')); b.h = 27; this.b = b; },
    build() {
      const o = this.b.o, N = o.length, H = 27, G = () => new U.Geo(), white = G(), cop = G(), tri = G(), gl = G(), p = G(), roof = G(), W1 = [1, 1, 1], grey = U.col('#7f858a'), lite = U.col('#eeece6'), navy = U.col('#1f4c9a'), black = U.col('#1b1d20');
      const cum = [0]; for (let i = 0; i < N; i++) { const a = o[i], b = o[(i + 1) % N]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
      const each = (s0, s1, f) => { for (let i = 0; i < N; i++) { const a = Math.max(s0, cum[i]), b = Math.min(s1, cum[i + 1]); if (b - a < .01) continue; const A = o[i], B = o[(i + 1) % N], l = cum[i + 1] - cum[i], ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l, at = (t, k = 0) => [A[0] + ux * (t - cum[i]) + uz * k, A[1] + uz * (t - cum[i]) - ux * k]; f(at, a, b, uz, -ux); } };
      const strip = (g, s0, s1, y0, y1, out, c, k = .2, kv = k) => each(s0, s1, (at, a, b, nx, nz) => { const q = at(a, out), r = at(b, out); g.wall(q[0], q[1], r[0], r[1], y0, y1, y0, y1, nx, nz, a * k, b * k, y0 * kv, y1 * kv, c); });
      const ledge = (s0, s1, y, d, h, c) => each(s0, s1, (at, a, b) => { const q = at(a, d / 2), r = at(b, d / 2); beam(p, [q[0], y, q[1]], [r[0], y, r[1]], d, h, c); });
      const post = (t, y0, y1, w, out, c) => each(t, t + .02, (at, a) => { const q = at(a, out); beam(p, [q[0], y0, q[1]], [q[0], y1, q[1]], w, w, c); });
      const E = cum[13], S0 = cum[27], C0 = cum[38], C1 = cum[50], NW = cum[53], END = cum[N];
      // lake side: grey podium, white faceted band, copper fin screen with window bays, black panel at the north end
      strip(p, 0, E, 0, 8, 0, grey); strip(tri, 0, E, 8, 14, 0, W1, 1 / 12); strip(cop, 21, E, 14, H, .5, W1, 1 / 14); strip(p, 0, 21, 14, H, .5, black); ledge(0, E, 14, .6, .25, lite);
      for (const [a, b, y0, rows] of [[64, 77, 14.4, 3], [88, 119, 16.6, 2], [131, E - .5, 14.4, 3]]) { strip(p, a, b, y0, y0 + rows * 3.7 + .3, .56, lite); for (let r = 0; r < rows; r++) { const n = Math.round((b - a) / 6.3); for (let k = 0; k < n; k++) strip(gl, a + (b - a) * k / n + .3, a + (b - a) * (k + 1) / n - .3, y0 + r * 3.7 + .5, y0 + r * 3.7 + 3.5, .62, [.7, .8, .85], 1 / 14); } }
      strip(p, 31, 55, 17.4, 24, .75, navy); each(43, 43.02, (at, a, b, nx, nz) => { const q = at(a, .85); sign('Inorbit', q[0], 20.7, q[1], nx, nz, 6.2, { color: '#f6c22d' }); });
      // terrace bays between the lake side and the south wall
      strip(white, E, S0, 0, H - 3, 0, W1, 1 / 6); for (let f = 0; f < 5; f++) { strip(gl, E + 1, S0 - 1, 1 + f * 4.8, 4 + f * 4.8, .08, [.8, .9, .9], 1 / 14); ledge(E, S0, 4.7 + f * 4.8, 1, .35, lite); }
      strip(white, E, S0, H - 3, H, 0, W1, 1 / 6);
      // curved south wall: glazed ground floor, plain white above with grooves and blank display panels
      strip(p, S0, C0, 0, 5, 0, grey); for (let t = S0 + 4; t < C0 - 6; t += 12) strip(gl, t, t + 6, .3, 4, .06, [.5, .56, .6], 1 / 14); strip(p, S0, C0, 5, H, .1, lite); for (let y = 8; y < H; y += 2.4) strip(p, S0, C0, y, y + .1, .13, U.col('#a9a8a2')); ledge(S0, C0, 5.2, 2.4, .5, lite); ledge(S0, C0, H, .5, .5, lite);
      for (const [a, w, y0, y1, c] of [[C0 - 7, 3.5, 17, 23, '#b8242c'], [C0 - 7, 3.5, 8, 16.4, '#2a3f4e'], [C0 - 21, 11, 17.5, 22.5, '#24282e'], [C0 - 15, 5, 12.6, 16.8, '#c9447c'], [C0 - 21, 5, 12.6, 16.8, '#c9447c'], [C0 - 15, 5, 7.8, 12, '#c9447c'], [C0 - 21, 5, 7.8, 12, '#c9447c'], [C0 - 32, 8, 19.6, 22.6, '#b4aea3'], [C0 - 32, 8, 16.6, 19.4, '#24282e'], [C0 - 28, 4, 7.8, 16, '#4fa08e'], [C0 - 40, 6, 7.8, 17, '#2f74b5']]) strip(p, a, a + w, y0, y1, .4, U.col(c)); // hoardings, left blank
      // corner cylinder with its metal band
      const cx = 224.4, cz = 1369.6, R = 9.8, ring = arc(cx, cz, R, 0, Math.PI * 2, 40), cyl = (g, r, y0, y1, c, k = .2) => { for (let i = 0; i < 40; i++) { const a = ring[i], b = ring[i + 1], n = unit([a[2] + b[2], 0, a[3] + b[3]]), q = w => [cx + w[2] * r, cz + w[3] * r], A = q(b), B = q(a); g.wall(A[0], A[1], B[0], B[1], y0, y1, y0, y1, n[0], n[2], i * 1.54 * k, (i + 1) * 1.54 * k, y0 * k, y1 * k, c); } };
      cyl(p, R, 0, 5, U.col('#5d6063')); cyl(p, R, 5, 31, lite); cyl(p, R + .25, 27, 30.4, U.col('#b7a27a')); cyl(p, R + .3, 28.6, 28.75, U.col('#7d5f2c')); cyl(p, R + 1.3, 5, 5.6, lite);
      roof.box; U.fill(roof, ring.slice(0, 40).map(a => [cx + a[2] * R, cz + a[3] * R]), [], 30.6, .1, U.col('#b9b6ae'));
      for (let i = 0; i < 40; i += 2) { const a = ring[i]; beam(p, [cx + a[2] * (R + .3), 27, cz + a[3] * (R + .3)], [cx + a[2] * (R + .3), 30.4, cz + a[3] * (R + .3)], .08, .08, U.col('#8a6a34')); }
      for (let i = 0; i < 10; i++) { const a = arc(cx, cz, R, i * .628, (i + 1) * .628, 1); U.solid(a[0][0], a[0][1], a[1][0], a[1][1], 0, 31, 'wall'); }
      // west and north: grey louvred base, white upper floors with ledges
      strip(p, C1, END, 0, 9, 0, grey); strip(white, C1, END, 9, H, 0, W1, 1 / 6); for (const y of [9.2, 13.6, 18, 22.4, 26.9]) ledge(C1, END, y, y === 9.2 ? 1 : .6, .4, lite);
      for (let t = C1 + 5; t < NW - 6; t += 8) { strip(p, t, t + 5, 5.2, 7.8, .06, black); for (let y = 5.5; y < 7.8; y += .5) ledge(t, t + 5, y, .16, .08, U.col('#a3a9ad')); if (t % 3 < 1.6) strip(p, t, t + 5, .1, 4, .06, U.col('#4b5156')); strip(gl, t + .5, t + 4.5, 19.2, 21.6, .06, [.7, .8, .85], 1 / 14); }
      U.fill(roof, o, [], H - .4, .1, U.col('#c3c0b8'));
      for (const [x, z, a, b, h] of [[300, 1200, 7, 12, 3], [288, 1245, 6, 9, 3.6], [262, 1310, 5, 12, 2.6], [248, 1348, 8, 6, 3]]) roof.box(x, z, H - .4, H + h, a, b, .27, -.96, U.col('#a9adae'));
      { const n = 8, u = [-.29, .957], c = [276, 1275]; for (let i = 0; i < n; i++) { const f = k => [Math.cos(k / n * Math.PI) * 9, Math.sin(k / n * Math.PI) * 5], [x0, y0] = f(i), [x1, y1] = f(i + 1), P = (x, y, t) => [c[0] + u[1] * x + u[0] * t, H - .4 + y, c[1] - u[0] * x + u[1] * t]; quad(gl, P(x0, y0, 28), P(x0, y0, -28), P(x1, y1, -28), P(x1, y1, 28), [.8, .9, .95], 1 / 14); quad(gl, P(x0, y0, -28), P(x0, y0, 28), P(x1, y1, 28), P(x1, y1, -28), [.8, .9, .95], 1 / 14); } }
      // roadside pylon
      for (const [x, z] of [[228, 1402], [232, 1402], [224, 1402], [240, 1402], [250, 1402]]) if (!U.nearRoad(x, z, 1.8, true)) { p.box(x, z, 0, 14, 1.7, .4, .8, .6, navy); p.box(x, z, 0, .8, 2.1, .8, .8, .6, grey); U.solid(x - 1.5, z - 1.1, x + 1.5, z + 1.1, 0, 14, 'wall').r = .5; for (const k of [-1, 1]) { sign('Inorbit', x - .6 * k * .45, 9, z + .8 * k * .45, -.6 * k, .8 * k, 3.2, { color: '#f6c22d' }).rotation.z = Math.PI / 2; for (const [r, c] of [[1.3, '#f0b429'], [.95, '#27407c'], [.6, '#f6d873'], [.3, '#27407c']]) { const m = new T.Mesh(new T.CircleGeometry(r, 28), new T.MeshStandardMaterial({ color: c, roughness: .6 })), d = .43 + (1.4 - r) * .02; m.position.set(x - .6 * k * d, 2.6, z + .8 * k * d); m.rotation.y = Math.atan2(-.6 * k, .8 * k); W.group.add(m); } } U.keep(x, z, 9); break; }
      for (const [x, z, r] of [[208, 1394, 16], [190, 1406, 13], [226, 1402, 12], [168, 1424, 10]]) U.keep(x, z, r);
      W.group.add(white.mesh(M.panel), cop.mesh(M.copper), tri.mesh(M.tri), gl.mesh(M.glass), p.mesh(M.paint), roof.mesh(M.solid));
    }
  });

  // ------------------------------------------------------------------ 6. Shilparamam entrance
  // Terracotta gatehouse painted with white folk patterns, tiled roof, and a horse and rider on each side.
  L.push({
    name: 'Shilparamam', spot: { x: -482, z: -768, face: [-506, -762.6] },
    build() {
      const O = [-506, 0, -762.8], n = unit([.985, 0, .05]), A = [n[2], 0, -n[0]], at = (a, y, d = 0) => [O[0] + A[0] * a + n[0] * d, y, O[2] + A[2] * a + n[2] * d], Y = [0, 1, 0];
      const clay = U.col('#c07350'), red = U.col('#8f3a30'), white = U.col('#ece7dc'), gold = U.col('#c39a3f'), wood = U.col('#7d4a2c'), S = 1024, k = S / 14.8;
      // painted face: x runs from the middle and wraps, y from the ground
      const c = document.createElement('canvas'), x = c.getContext('2d'), X = a => ((a * k) % S + S) % S, y = h => S - h * k; c.width = c.height = S;
      const rect = (a, b, h0, h1, f) => { x.fillStyle = f; for (const o of [-S, 0, S]) x.fillRect(a * k + o, y(h1), (b - a) * k, (h1 - h0) * k); };
      x.fillStyle = '#c07350'; x.fillRect(0, 0, S, S); for (let i = 0; i < 5000; i++) { x.fillStyle = i % 2 ? 'rgba(70,20,5,.07)' : 'rgba(255,200,160,.07)'; x.fillRect(U.rnd() * S, U.rnd() * S, 6, 5); }
      rect(-7.4, 7.4, 0, .35, '#7f2a22'); rect(-7.4, 7.4, .35, .8, '#e6e0d3'); rect(-4.75, 4.75, 7.35, 8.4, '#e9e5da'); rect(-4.75, 4.75, 7.1, 7.4, '#d9a62e');
      const dots = (a0, h0, a1, h1) => { const m = Math.max(1, Math.round(Math.hypot(a1 - a0, h1 - h0) / .22)); x.fillStyle = '#f1e9da'; for (let i = 0; i <= m; i++) { const px = X(a0 + (a1 - a0) * i / m), py = y(h0 + (h1 - h0) * i / m); x.beginPath(); x.arc(px, py, 3.2, 0, 7); x.fill(); x.fillRect(px - 1, py - 8, 2, 16); x.fillRect(px - 8, py - 1, 16, 2); } };
      const kolam = (a, h, r) => { x.strokeStyle = '#f1e9da'; x.lineWidth = 2; for (let i = 0; i < 8; i++) { x.beginPath(); x.ellipse(X(a) + Math.cos(i * .785) * r * k * .5, y(h) - Math.sin(i * .785) * r * k * .5, r * k * .5, r * k * .16, -i * .785, 0, 7); x.stroke(); } };
      for (const s of [-1, 1]) {
        dots(s * 4.3, .9, s * 4.3, 4.1); dots(s * 4.3, 4.1, s * 3.3, 5.7); dots(s * 7.2, .9, s * 7.2, 6.1); dots(s * 4.6, 5.9, s * 4.6, 7); dots(s * 4.55, 1, s * 4.55, 4.2);
        rect(Math.min(s * 4.8, s * 7), Math.max(s * 4.8, s * 7), .95, 2.45, '#8e2f26'); for (let r = 0; r < 3; r++) for (let i = 0; i < 3 + r % 2; i++) { const a = s * 5.9 + (i - 1 - (r % 2) / 2) * .6, h = 1.08 + r * .45; x.fillStyle = '#f1e9da'; x.beginPath(); x.moveTo(X(a) - 11, y(h)); x.lineTo(X(a) + 11, y(h)); x.lineTo(X(a), y(h + .28)); x.fill(); x.fillStyle = '#4b1712'; x.beginPath(); x.moveTo(X(a) - 6, y(h + .04)); x.lineTo(X(a) + 6, y(h + .04)); x.lineTo(X(a), y(h + .2)); x.fill(); }
        kolam(s * 5.9, 4.75, .36); kolam(s * 3.7, 6.35, .42);
        for (const [a, h, r0, r1] of [[s * 5.9, 3.3, .62, .86]]) { x.fillStyle = '#8e2f26'; x.beginPath(); x.arc(X(a), y(h), r1 * k, 0, 7); x.fill(); x.fillStyle = '#f1e9da'; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(X(a) + Math.cos(i * .2417) * .75 * k, y(h) + Math.sin(i * .2417) * .75 * k, 3, 0, 7); x.fill(); } }
      }
      dots(-3.3, 5.75, 3.3, 5.75); dots(-4.6, 7, 4.6, 7);
      for (const a of [-2, 0, 2]) { x.fillStyle = '#8e2f26'; for (const o of [-S, 0, S]) { x.beginPath(); x.arc(a * k + o, y(7.35), .62 * k, 0, 7); x.fill(); } for (const o of [-S, 0, S]) x.fillRect(a * k - .62 * k + o, y(7.35), 1.24 * k, .95 * k); }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
      const wall = new U.Geo(), p = new U.Geo(), roof = new U.Geo(), W1 = [1, 1, 1], half = [[4.1, 0]];
      for (let i = 0; i < 5; i++) half.push([4.1 - i * .2, 4.2 + i * .28], [3.9 - i * .2, 4.2 + i * .28]); half.push([3.1, 5.45]); // corbelled steps
      const scoop = []; for (let i = 0; i <= 10; i++) { const q = i / 10 * Math.PI / 2; scoop.push([5.82 + 1.07 * Math.cos(q * 2), 6.3 - 1.05 * Math.sin(q * 2)]); }
      const right = [...half.slice().reverse(), [7.4, 0], [7.4, 6.3], ...scoop, [4.75, 8.3]], outline = [...right, ...right.slice().reverse().map(q => [-q[0], q[1]])], circ = (a, h, r) => Array.from({ length: 20 }, (_, i) => [a + Math.cos(i * Math.PI / 10) * r, h + Math.sin(i * Math.PI / 10) * r]);
      const arched = a => [[a - .42, 6.5], [a + .42, 6.5], ...Array.from({ length: 9 }, (_, i) => [a + Math.cos(i * Math.PI / 8) * .42, 7.3 + Math.sin(i * Math.PI / 8) * .42])];
      plate(wall, at(0, 0), A, Y, outline, [circ(5.9, 3.3, .62), circ(-5.9, 3.3, .62), arched(-2), arched(0), arched(2)], 1.7, W1, 1 / 14.8, p, clay); // rims go to p as plain clay
      for (const s of [-1, 1]) beam(p, at(s * 7.15, 6.38), at(s * 6.7, 6.38), 2, .2, red);
      p.box(...[O[0], O[2]], 5.4, 5.6, 1, 3, n[0], n[2], red);
      // hipped roof in clay tiles, on a white soffit
      const e = 5.7, d = 2.5, y0 = 8.15, y1 = 9.75, R = [at(-e, y0, d), at(e, y0, d), at(e, y0, -d), at(-e, y0, -d)], r0 = at(-4.1, y1), r1 = at(4.1, y1);
      const tri = (a, b, c2, col2, g) => { const m = unit(cross(sub(b, a), sub(c2, a))); for (const [v, i, j] of [[a, 0, 0], [b, 1, 0], [c2, .5, 1]]) g.v(v[0], v[1], v[2], m[0], m[1], m[2], i * 1.2, j * .7, col2); };
      const tile = U.col('#a24a33'), slope = (a, b, c2, f, uv) => quad(roof, a, b, c2, f, tile, 1, uv);
      slope(R[0], R[1], r1, r0, [0, 0, 6, 1.5]); slope(R[2], R[3], r0, r1, [0, 0, 6, 1.5]); tri(R[1], R[2], r1, tile, roof); tri(R[3], R[0], r0, tile, roof);
      quad(p, R[3], R[2], R[1], R[0], white); for (let i = 0; i < 4; i++) beam(p, R[i], R[(i + 1) % 4], .16, .22, red); beam(p, r0, r1, .3, .25, red);
      // name board
      p.box(at(0, 0, .95)[0], at(0, 0, .95)[2], 4.35, 5.5, .08, 2.9, n[0], n[2], U.col('#8c2620'));
      { const a = at(.0, 4.97, 1.06), f = '"Nirmala UI", Gautami, "Noto Sans Telugu", sans-serif'; sign('శిల్పారామం', ...a, n[0], n[2], .72, { color: '#f3c331', font: f }); const b = at(-2.08, 4.9, 1.06), w = at(2.15, 4.9, 1.06); sign('Shilparamam', ...b, n[0], n[2], .3, { color: '#f4efe4' }); sign('شلپارامم', ...w, n[0], n[2], .34, { color: '#f4efe4' }); }
      // timber gate, standing open so the car can drive through
      for (const s of [-1, 1]) {
        for (let i = 0; i < 7; i++) { const h = 1.9 + i * .3, q = at(s * 3.6, 0, -1.2 - i * .5); p.box(q[0], q[2], .15, h, .14, .07, n[0], n[2], wood); }
        for (const h of [.4, 1.1, 1.8]) beam(p, at(s * 3.6, h, -1.1), at(s * 3.6, h, -4.3), .06, .06, U.col('#4a2c1c'));
        for (const m of [-1, 1]) blob(p, new T.CylinderGeometry(.42, .42, .05, 20), at(s * 3.6 + m * .11, 1.6, -2.9), [1, 1, 1], gold, [0, 0, Math.PI / 2]);
        const g0 = at(s * 3.6, 0, -1.1), g1 = at(s * 3.6, 0, -4.3); U.solid(g0[0], g0[2], g1[0], g1[2], 0, 3, 'wall');
        const pp = at(s * 3.55, 0, 1.3); p.box(pp[0], pp[2], 0, 3.2, .17, .17, n[0], n[2], U.col('#3d3527')); for (const h of [.8, 1.8, 2.8]) p.box(pp[0], pp[2], h, h + .14, .2, .2, n[0], n[2], gold); blob(p, new T.IcosahedronGeometry(.28, 1), at(s * 3.55, 3.45, 1.3), [1, 1.2, .8], gold); U.solid(pp[0], pp[2], pp[0], pp[2], 0, 3, 'pier').r = .2;
        for (const [a0, a1] of [[4.1, 7.4]]) for (const f of [-.85, .85]) { const w0 = at(s * a0, 0, f), w1 = at(s * a1, 0, f); U.solid(w0[0], w0[2], w1[0], w1[2], 0, 6, 'wall'); }
        for (const a0 of [4.1, 7.4]) { const w0 = at(s * a0, 0, -.85), w1 = at(s * a0, 0, .85); U.solid(w0[0], w0[2], w1[0], w1[2], 0, 6, 'wall'); }
        // horse and rider on a planted plinth, facing the gate
        const c0 = at(s * 8.6, 0, 3), F = [-A[0] * s, -A[2] * s], base = new T.Matrix4().makeRotationY(Math.atan2(-F[1], F[0])).setPosition(c0[0], .9, c0[2]);
        blob(p, new T.CylinderGeometry(2.3, 2.4, .7, 24), [c0[0], .35, c0[2]], [1, 1, 1], U.col('#a7583a')); blob(p, new T.CylinderGeometry(2.05, 2.15, .55, 18), [c0[0], .9, c0[2]], [1, 1, 1], U.col('#5c7d35'));
        U.solid(c0[0], c0[2], c0[0], c0[2], 0, 6, 'wall').r = 2.35; U.keep(c0[0], c0[2], 5);
        const ball = new T.IcosahedronGeometry(1, 2), tube = new T.CylinderGeometry(1, 1, 1, 14), hr = U.col('#9c3b2b'), B = (g3, q, sc, col2, rot) => blob(p, g3, q, sc, col2, rot, base);
        B(ball, [-.15, 1.75, 0], [1.35, .78, .68], hr); B(ball, [.75, 1.85, 0], [.72, .85, .66], hr); B(ball, [-1.05, 1.8, 0], [.7, .78, .66], hr); // body, chest, rump
        for (const [lx, lz] of [[.95, .32], [.95, -.32], [-1.15, .34], [-1.15, -.34]]) { B(tube, [lx, .75, lz], [.2, 1.5, .2], hr); B(tube, [lx, .5, lz], [.23, .12, .23], gold); }
        B(new T.CylinderGeometry(.34, .62, 1.9, 14), [1.15, 2.95, 0], [1, 1, .85], hr, [0, 0, -.28]); for (const [i, r] of [[0, .6], [1, .53], [2, .46]]) B(tube, [.98 + i * .16, 2.45 + i * .5, 0], [r, .1, r * .9], gold, [0, 0, -.28]); // arched neck with bands
        B(ball, [1.62, 3.85, 0], [.62, .32, .28], hr, [0, 0, -.75]); B(ball, [1.9, 3.5, 0], [.27, .22, .2], hr); B(tube, [1.72, 3.7, 0], [.31, .07, .29], gold, [0, 0, .8]); for (const z of [-.15, .15]) B(new T.ConeGeometry(.1, .42, 6), [1.32, 4.28, z], [1, 1, 1], hr); B(ball, [.93, 3.4, 0], [.14, .95, .1], red, [0, 0, -.22]);
        B(new T.TorusGeometry(.42, .13, 8, 14, 4), [-1.8, 2.1, 0], [1, 1, 1], red, [0, 0, 1.2]); B(tube, [-.2, 1.85, 0], [.72, .9, .72], gold, [0, 0, Math.PI / 2]); B(tube, [-.2, 1.85, 0], [.74, .62, .74], red, [0, 0, Math.PI / 2]); // tail, saddle cloth
        B(tube, [-.2, 3, 0], [.32, .9, .3], hr); B(tube, [-.2, 2.75, 0], [.36, .16, .34], gold); B(ball, [-.18, 3.72, 0], [.25, .3, .24], U.col('#a94a35')); B(new T.ConeGeometry(.24, .5, 10), [-.2, 4.12, 0], [1, 1, 1], gold); // rider
        for (const z of [-.72, .72]) { B(tube, [.05, 2.15, z], [.16, 1.1, .16], hr, [0, 0, .5]); B(tube, [.12, 3.1, z * .55], [.11, .8, .11], hr, [0, 0, 1]); } B(new T.BoxGeometry(.07, 1.3, .12), [.55, 3.75, .4], [1, 1, 1], gold, [0, 0, -.25]);
      }
      U.keep(O[0], O[2], 9); U.keep(...[at(0, 0, 10)[0], at(0, 0, 10)[2]], 9);
      W.group.add(wall.mesh(new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .9 })), p.mesh(M.paint), roof.mesh(M.tiles));
    }
  });

  W.initLandmarks = (util, mats) => {
    U = util; M = mats;
    M.sheet = U.facade('#d2d5d6', 95, (g, S, glass, i, lift) => { for (let x = 0; x < S; x += 16) { lift(x, 0, 8, S, 185); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 7, 0, 2, S); } }, { grain: 4 }); // ribbed metal roofing
    M.tiles = U.facade('#d9cfc8', 200, (g, S, glass, i, lift) => { for (let y = 0; y < S; y += S / 2) for (let x = 0; x < S; x += S / 4) { lift(x, y, S / 6, S / 2, 215); g.fillStyle = 'rgba(40,10,5,.35)'; g.fillRect(x + S / 6, y, S / 12, S / 2); g.fillRect(x, y + S / 2 - 6, S / 4, 6); } }, { grain: 12 }); // half-round clay tiles
    M.copper = U.facade('#9a6242', 150, (g, S, glass, i, lift) => { // folded triangular fins with light slots between them
      for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) { const x = (k + (j ? .5 : 0)) * S / 2 % S, y = j * S / 2, h = S / 2; for (const X of [x, x - S]) { g.fillStyle = '#cf9268'; g.beginPath(); g.moveTo(X, y); g.lineTo(X + h * .5, y); g.lineTo(X + h * .25, y + h); g.fill(); g.fillStyle = '#e9d9c6'; g.beginPath(); g.moveTo(X + h * .78, y + h * .12); g.lineTo(X + h * .9, y + h * .5); g.lineTo(X + h * .78, y + h * .88); g.lineTo(X + h * .66, y + h * .5); g.fill(); } }
    }, { grain: 6 });
    M.tri = U.facade('#e9e8e3', 170, (g, S) => { g.strokeStyle = 'rgba(90,95,100,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(S / 2, S); g.lineTo(S, 0); g.moveTo(0, S - 1); g.lineTo(S, S - 1); g.stroke(); }, { grain: 5 });
    M.panel = U.facade('#e4e5e2', 130, (g, S, glass, i, lift) => { g.fillStyle = 'rgba(60,66,70,.34)'; g.fillRect(0, 0, S, 2.5); g.fillRect(0, 0, 2.5, S); lift(0, 0, S, 4, 60); lift(0, 0, 4, S, 60); }, { grain: 5 }); // clad in square metal panels
  };
})();