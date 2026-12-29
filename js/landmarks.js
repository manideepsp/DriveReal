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
  function plate(g, o, u, v, pts, holes, t, col, s = .2) {
    const n = cross(u, v), at = (p, k) => add(add(add(o, u, p[0]), v, p[1]), n, k), V = q => q.map(p => new T.Vector2(p[0], p[1]));
    if (T.ShapeUtils.area(V(pts)) < 0) pts = pts.slice().reverse(); holes = holes.map(h => T.ShapeUtils.area(V(h)) > 0 ? h.slice().reverse() : h);
    const all = pts.concat(...holes), put = (p, k, m) => { const q = at(p, k); g.v(q[0], q[1], q[2], n[0] * m, n[1] * m, n[2] * m, p[0] * s, p[1] * s, col); };
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(V(pts), holes.map(V))) { put(all[i], t / 2, 1); put(all[j], t / 2, 1); put(all[k], t / 2, 1); put(all[k], -t / 2, -1); put(all[j], -t / 2, -1); put(all[i], -t / 2, -1); }
    for (const r of [pts, ...holes]) r.forEach((p, i) => { const q = r[(i + 1) % r.length]; quad(g, at(p, -t / 2), at(q, -t / 2), at(q, t / 2), at(p, t / 2), col, s); });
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
  W.landmarkKit = { quad, beam, plate, arc, sign };

  // ------------------------------------------------------------------ 1. Cyber Towers
  // Two terracotta crescents wrapped in a white diagrid, a glass atrium in each gap, and a pergola crown.
  const CT = { x: -306, z: -495.6, R: 46.5 };
  L.push({
    name: 'Cyber Towers', spot: { x: -418, z: -409, face: [-318, -484] },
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

  W.initLandmarks = (util, mats) => { U = util; M = mats; };
})();