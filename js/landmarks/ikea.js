// IKEA Hyderabad. Measured from Mapillary and Wikimedia Commons photos, listed in reference/ikea/SOURCES.md.
// The mapped outline counts the raised entrance plaza as building; bearings from five panoramas put the real front on one straight line.
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { quad, beam, plate, sign, blob } = K, H = 20.5, DROP = 2.2, LOW = H - DROP, PLAZA = 4.4, PF = PLAZA + DROP; // the dock block is higher; the rest is laid out from its own roof down
  const SW = [-948.5, 865.5], S1 = [-918.4, 839], S2 = [-912.8, 845.5], Y = [-838.4, 776.3], R = [-851.4, 762.5], E = [-819, 735.6], N = [-888.4, 660.7];
  const LETTERS = [ // I K A E on a height of 1, a made-up name: [x offset, outline, holes]
    [0, [[0, 0], [.62, 0], [.62, 1], [0, 1]], []],
    [.76, [[0, 0], [.6, 0], [.6, .38], [.98, 0], [1.65, 0], [1.05, .58], [1.5, 1], [.93, 1], [.6, .66], [.6, 1], [0, 1]], []],
    [4.24, [[0, 0], [1.2, 0], [1.2, .26], [.58, .26], [.58, .39], [1.05, .39], [1.05, .61], [.58, .61], [.58, .74], [1.17, .74], [1.17, 1], [0, 1]], []],
    [2.5, [[0, 0], [.5, 0], [.58, .2], [1.02, .2], [1.1, 0], [1.66, 0], [1.15, 1], [.47, 1]], [[[.67, .41], [.92, .41], [.8, .72]]]]], WIDE = 5.44;

  // One wall seen from outside: s runs left to right in metres, y up, out is the distance in front of the wall.
  function face(A, B) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, 0, (B[1] - A[1]) / L], n = [-u[2], 0, u[0]];
    const at = (s, y = 0, out = 0) => [A[0] + u[0] * s + n[0] * out, y, A[1] + u[2] * s + n[2] * out];
    const rect = (g, s0, s1, y0, y1, out, c, k = .2, kv = k) => { const a = at(s0, 0, out), b = at(s1, 0, out); g.wall(a[0], a[2], b[0], b[2], y0, y1, y0, y1, n[0], n[2], s0 * k, s1 * k, y0 * kv, y1 * kv, c); };
    const box = (g, s0, s1, y0, y1, o0, o1, c) => { const m = at((s0 + s1) / 2, 0, (o0 + o1) / 2); g.box(m[0], m[2], y0, y1, (s1 - s0) / 2, (o1 - o0) / 2, u[0], u[2], c); };
    return { L, u, n, at, rect, box };
  }

  window.Landmarks.push({
    name: 'IKEA', spot: { x: -896, z: 893, face: [-872, 822] },
    claim() {
      const b = K.claim(b => b.name === 'IKEA'), i = b.o.findIndex(p => Math.hypot(p[0] - SW[0], p[1] - SW[1]) < 2), turn = b.o.slice(i).concat(b.o.slice(0, i));
      const back = turn.filter(p => { const near = (q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d; return !(near(SW, 2) || near(S1, 2) || near(S2, 2) || near(E, 2) || near(N, 2) || near([-867.2, 807.2], 2) || near([-862.8, 812], 2) || near([-806.6, 760.9], 2) || near([-807.2, 738.3], 2) || near([-814.7, 731.2], 2)); });
      const front = [N, E, R, Y, S2, S1, SW], w = back.findIndex(p => Math.hypot(p[0] + 965.5, p[1] - 847.3) < 3); // order of the map: north corner first, then along the front
      b.o = front.concat(back.slice(w), back.slice(0, w)); b.h = LOW; b.photo = true; this.b = b;
    },
    build() {
      const { U, M } = K, G = () => new U.Geo(), C = U.col, o = this.b.o, sheet = G(), yel = G(), gl = G(), p = G(), conc = G(), roof = G(), green = G();
      const blue = C('#2a529f'), yellow = C('#f0b41c'), white = C('#d9dcdc'), grey = C('#8d9398'), pale = C('#c3c6c8'), dark = C('#1a1d21'), sign1 = C('#f5b912'), pane = [.5, .66, .74], low = [.4, .5, .55], one = 1 / 16.8;
      const steel = (F, s, y0, y1, out = .17) => { for (const q of s) beam(p, F.at(q, y0, out), F.at(q, y1, out), .1, .14, C('#56636c')); };
      const glaze = (F, s0, s1, y0, y1, c, step = 2.1) => { // glass set in a frame, one row of transoms
        F.rect(gl, s0, s1, y0, y1, .1, c, one, 1 / 18); const n = Math.max(1, Math.round((s1 - s0) / step)); steel(F, Array.from({ length: n + 1 }, (_, i) => s0 + (s1 - s0) * i / n), y0, y1);
        for (const y of [y0, y0 + (y1 - y0) * .26, y1]) beam(p, F.at(s0, y, .17), F.at(s1, y, .17), .1, .12, C('#56636c'));
      };
      const ikea = (F, s, y, h, wide, c = sign1, out = .55, g = p) => { const k = wide / WIDE, m = F.at(s, y, out); for (const [x, pts, holes] of LETTERS) { const f = q => q.map(a => [(a[0] + x) * k, a[1] * h]); plate(g, m, F.u, [0, 1, 0], f(pts), holes.map(f), .42, c); } };
      const lamps = (F, s0, s1, n) => { for (let i = 0; i < n; i++) { const s = s0 + (s1 - s0) * i / (n - 1); beam(p, F.at(s, H - .1, 0), F.at(s, H + .5, 1.7), .07, .07, white); beam(p, F.at(s, H + .5, 1.7), F.at(s, H + .3, 2.15), .28, .16, dark); } };
      const words = (F, text, s, y, h, c, o2 = {}) => { const m = F.at(s, y, .3); return sign(text, m[0], m[1], m[2], F.n[0], F.n[2], h, Object.assign({ color: c }, o2)); };
      const down = F => ({ ...F, at: (s, y = 0, out = 0) => F.at(s, y - DROP, out), rect: (g, a, b, y0, y1, ...r) => F.rect(g, a, b, y0 - DROP, y1 - DROP, ...r), box: (g, a, b, y0, y1, ...r) => F.box(g, a, b, y0 - DROP, y1 - DROP, ...r) });
      const stairs = (F, s0, s1, out, top, side) => { // open steel escape stair
        const c = C('#cfd4d6'); for (const s of [s0, s1]) for (const d of side ? [.4, out / 2, out] : [.4, out]) beam(p, F.at(s, 0, d), F.at(s, top + 1.1, d), .28, .28, c);
        for (let f = 0, y = .1; y <= top + .1; y += 3.1, f++) {
          F.box(p, s0, s1, y, y + .18, .3, out, c); for (const h of [.4, .75, 1.1]) beam(p, F.at(s0, y + h, out), F.at(s1, y + h, out), .05, .05, c); for (let s = s0; s <= s1; s += .45) beam(p, F.at(s, y + .1, out), F.at(s, y + 1.1, out), .035, .035, c);
          for (const s of [s0, s1]) beam(p, F.at(s, y + 1.1, .3), F.at(s, y + 1.1, out), .05, .05, c);
          if (side && y + 3 < top + .2) { const x = s0 + .75 + f % 2 * 1.5, d0 = f % 2 ? out - 1.3 : 1.4, d1 = out + .1 - d0; beam(p, F.at(x, y + .2, d0), F.at(x, y + 3.1, d1), 1.3, .24, C('#a9afb2')); for (const h of [.6, 1.05]) beam(p, F.at(s0, y + h, d0), F.at(s0, y + h + 2.9, d1), .05, .05, c); } else if (y + 3 < top + .2) { const d = f % 2 ? 1 : -1, m = (s0 + s1) / 2, l = (s1 - s0) / 2 - .6; beam(p, F.at(m - d * l, y + .2, out * .5), F.at(m + d * l, y + 3.1, out * .5), out * .42, .22, C('#a9afb2')); beam(p, F.at(m - d * l, y + 1.2, out * .72), F.at(m + d * l, y + 4.1, out * .72), .05, .05, c); }
        }
      };

      // every wall in ribbed blue first; the yellow part and the openings go on top of it
      for (let i = 0; i < o.length; i++) { // the map runs so that the outside is on the left of a -> b
        const a = o[i], b = o[(i + 1) % o.length], F = face(b, a); if (F.L < .2) continue; const m = F.at(F.L / 2, 0, .6), f = U.inPoly(o, m[0], m[2]) ? face(a, b) : F;
        const hi = [a, b].every(q => [SW, S1, [-965.5, 847.3]].some(r => Math.hypot(q[0] - r[0], q[1] - r[1]) < 2.5)) ? H : LOW; f.rect(sheet, 0, f.L, 0, hi, 0, blue, .45); beam(p, f.at(-.05, hi, .05), f.at(f.L + .05, hi, .05), .3, .3, C('#1d3a78'));
      }

      { const X0 = [-965.5, 847.3], S0 = [S1[0] + X0[0] - SW[0], S1[1] + X0[1] - SW[1]]; for (const [a, b] of [[S1, S0], [S0, X0]]) { const F = face(a, b); F.rect(sheet, 0, F.L, LOW - 1, H, 0, blue, .45); beam(p, F.at(0, H, .05), F.at(F.L, H, .05), .3, .3, C('#1d3a78')); } U.fill(roof, [SW, S1, S0, X0], [], H - .1, .1, C('#b7b8b5')); }

      // 1. loading docks, below the first yellow letters
      const A = face(SW, S1);
      glaze(A, 1.4, 34, 15.2, 16.5, pane, 2.6); glaze(A, 1.4, 34, 10.5, 11.8, low, 2.6); glaze(A, 21, 34, 5.6, 6.9, low, 2.6); for (const y of [16.6, 11.9]) beam(p, A.at(1.2, y, .3), A.at(34.2, y, .3), .6, .12, C('#1a3570'));
      ikea(A, 1.6, 7.5, 2.7, 13.2); A.box(p, 0, 8, 4.1, 4.3, 0, 1.4, C('#1a3570')); A.rect(p, .8, 7.6, 0, 3.8, .07, dark);
      for (const s of [9.8, 14.6, 19.4, 24.2, 29]) { A.rect(p, s, s + 3.8, .9, 4.9, .06, dark); A.box(p, s - .25, s + .15, 0, 5.2, 0, 1.1, pale); A.box(p, s + 3.65, s + 4.05, 0, 5.2, 0, 1.1, pale); A.box(p, s - .35, s + 4.15, 4.9, 5.25, 0, 1.3, white); A.box(p, s, s + 3.8, 0, .9, 0, .5, C('#33373b')); }
      stairs(A, 34.6, 39.4, 7.6, 15.7, true);

      // 2. the long road front: blue, then yellow over the entrance
      const B0 = face(S2, Y), B = down(B0), split = 43.5, end = 90.7, L = B.L;
      B.box(p, 4.5, 16.1, 14.5, 20.2, 0, .18, C('#d9a9bf')); B.box(p, 9.7, 16.05, 14.55, 20.15, .1, .22, C('#b9b7ae')); lamps(B, 6.5, 14.5, 3); // advertising sheet, left without its advert
      glaze(B, 5, 22, 13.1, 14.2, low, 2.1); beam(p, B.at(4.6, 14.35, .4), B.at(22.2, 14.35, .4), .8, .12, C('#1a3570'));
      B.rect(yel, split, L, 15.8, H, .04, yellow, .096, .385); B.rect(yel, end, L, PF, 15.8, .04, yellow, .096, .385); beam(p, B.at(split, H, .1), B.at(L + .1, H, .1), .34, .34, C('#cf9c18'));
      glaze(B, 22.3, end, 11.9, 15.8, pane); B.rect(yel, split, end, 11, 11.9, .07, yellow, .096, .385); glaze(B, 5.2, 59.5, 7.1, 11, low); for (const y of [9.7]) beam(p, B.at(5.2, y, .1), B.at(59.5, y, .1), .08, .1, C('#56636c'));
      for (const s of [26, 34, 47.5, 56]) B.rect(p, s, s + 1.5, 12.1, 15.6, .13, C('#9db3b4')); // curtains in the showroom windows
      B.box(p, 4.4, 59, 6.2, 7.1, 0, .35, C('#6f7376')); B.rect(p, 4.6, 59, 0, 6.2, .05, dark); for (let s = 4.4; s < 59; s += 8.1) B.box(p, s, s + 1.1, 0, 6.2, 0, .5, pale); // car park under the shop
      B.rect(p, 59.5, end, PF, 11, .05, dark); for (let s = 61; s < end - 3; s += 4.6) B.rect(gl, s, s + 3.6, PF, 9.6, .08, [.75, .66, .45], one, .1);
      const canopy = L + 36; B.box(p, 59.5, L, 9.95, 10.75, .1, 6.2, yellow); B.box(p, L, canopy, 9.95, 10.25, 1.6, 6.2, white); B.box(p, L, canopy, 9.9, 10.45, 6.1, 6.3, yellow);
      for (let s = 60.5; s < canopy; s += 7.6) for (const d of s < L ? [5.7] : [2.2, 5.7]) beam(p, B.at(s, PF, d), B.at(s, 10, d), .28, .28, white);
      B.box(p, 78, 89, 10.7, 11.9, 6, 6.25, yellow); { const F = (s, d) => B.at(s, 0, d); let q = F(82.5, 6.4); sign('Entrance', q[0], 11.35 - DROP, q[2], B.n[0], B.n[2], 1.5, { color: '#c8321f' }); q = F(61.6, 6.4); sign('Exit', q[0], 11.15 - DROP, q[2], B.n[0], B.n[2], .95, { color: '#f2f2ee' }); }
      words(B, 'Every day 11-22', 40, 19.2, .8, '#e8ebee', { weight: 400 });
      beam(p, B.at(30, H, -6), B.at(30, H + 3.4, -6), .1, .1, white); for (const s of [29.4, 30.6]) beam(p, B.at(s, H + 3, -6), B.at(s, H + 3, -6.4), .06, .5, white);

      // 3. yellow end wall, and the second blue block set back behind the plaza
      const D = down(face(Y, R)); D.rect(yel, 0, D.L, PF, H, .04, yellow, .096, .385); beam(p, D.at(0, H, .1), D.at(D.L, H, .1), .34, .34, C('#cf9c18')); glaze(D, 5, 17, 11.9, 15.8, pane);
      { const q = D.at(2.5, 12.4, .2); sign('Entrance', q[0], q[1], q[2], D.n[0], D.n[2], 1.8, { color: '#c8321f' }).rotation.set(0, Math.atan2(D.n[0], D.n[2]), -Math.PI / 2, 'YXZ'); }
      const Q = down(face(R, E)), q0 = Q.L; glaze(Q, 1, 13, 12.2, 14.4, [.95, .85, .55]); stairs({ ...Q, at: (s, y, d) => Q.at(s, y + PF, d), box: (g, a, b, y0, y1, d0, d1, c) => Q.box(g, a, b, y0 + PF, y1 + PF, d0, d1, c) }, 6, 13.5, 3.4, 5.2);
      ikea(Q, q0 * .47, 16, 3.3, 16.4); words(Q, 'Home furnishings', q0 * .47 + 8.2, 14.4, 2.5, '#f4f5f4'); lamps(Q, q0 * .5, q0 * .84, 5);
      const P = down(face(E, N)); ikea(P, 9.2, 15.9, 3.7, 16.6); words(P, 'ఐకయి', 5, 17.2, 2.5, '#f5b912', { font: '"Nirmala UI", Gautami, "Noto Sans Telugu", sans-serif' }); beam(p, P.at(0, 14.9, .06), P.at(P.L, 14.9, .06), .12, .12, C('#1a3570')); lamps(P, 4, 25, 6); stairs(P, 29, 37, 3.6, 14);

      // 4. the west wing, with its own sign towards the junction
      const V = down(face([-1036.3, 794.6], [-977, 858])); glaze(V, 10, 24, 7, 14.5, low); glaze(V, 80, 85.5, 9, 12, low); for (const s of [28, 60, 82]) V.box(p, s, s + 2.6, 0, 5, -.1, .1, C('#1c2f57')); ikea(V, 36, 14.6, 3.6, 17.6); words(V, 'Home furnishings', 43.6, 12.4, 3, '#f4f5f4'); V.box(p, 67, 78, 10.6, 16.8, 0, .18, C('#cfc6b4')); lamps(V, 38, 52, 4);
      const X = face([-965.5, 847.3], SW); stairs(X, 1.2, 7.4, 3.6, 15.7); glaze(X, 16, 21.5, 10.5, 11.8, low, 1.4); glaze(X, 9, 24, 15.2, 16.5, low, 2.1);
      [[-985.4, 913.4, '#c8342c'], [-982.6, 912.5, '#e6b21e'], [-978.9, 911.7, '#2a4a94'], [-976.8, 911.4, '#e6b21e'], [-986.4, 902.2, '#2a4a94'], [-982.6, 901.2, '#c8342c'], [-979.2, 900.6, '#2a4a94']].forEach(([x, z, c]) => { if (U.nearRoad(x, z, .2, true)) return; beam(p, [x, 0, z], [x, 14.5, z], .12, .12, white); for (const k of [1, -1]) { const q = [[x, 9, z], [x + 1.3, 8.7, z + .5], [x + 1.3, 13.8, z + .5], [x, 14.2, z]]; quad(p, ...(k > 0 ? q : q.reverse()), C(c)); } });

      // 5. raised plaza behind its grey retaining wall, and the planted ramp up to it
      const J = B.at(59, 0, 0), edge = [[J[0], J[2]], [-862.8, 812], [-806.6, 760.9], [-807.2, 738.3], [-814.7, 731.2], E, R, Y];
      U.fill(conc, edge, [], PLAZA, .2, C('#b9b6ad'));
      const wall = (a, b, h0, h1) => { const F = face(a, b), m = F.at(F.L / 2, 0, .5), n = U.inPoly(edge, m[0], m[2]) ? -1 : 1; conc.wall(a[0], a[1], b[0], b[1], 0, h0, 0, h1, F.n[0] * n, F.n[2] * n, 0, F.L * .2, 0, Math.max(h0, h1) * .2, C('#b3bac1')); U.solid(a[0], a[1], b[0], b[1], 0, Math.max(h0, h1), 'wall'); };
      for (let i = 0; i < 5; i++) { const a = edge[i], b = edge[i + 1]; wall(a, b, PLAZA + .5, PLAZA + .5); beam(conc, [a[0], PLAZA + .5, a[1]], [b[0], PLAZA + .5, b[1]], .4, .2, C('#a9afb4')); for (const h of [.95, 1.35]) beam(p, [a[0], PLAZA + h, a[1]], [b[0], PLAZA + h, b[1]], .06, .06, C('#5d6a72')); }
      let foot = 59; for (let s = 57; s > 4; s -= 2) { const a = B.at(s, 0, 10.2), b = B.at(s, 0, 11.5); if (U.nearRoad(a[0], a[2], 1.2, true) || U.nearRoad(b[0], b[2], .6, true)) break; foot = s; }
      if (foot < 50) {
        const lift = s => .7 + (PLAZA - .2) * (s - foot) / (59 - foot), W2 = [-862.8, 812], wf = B.at(foot, 0, 10), wb = B.at(foot, 0, 5), jb = B.at(59, 0, 5);
        const r0 = [wf[0], lift(foot), wf[2]], r1 = [W2[0], PLAZA + .5, W2[1]], r2 = [jb[0], PLAZA + .5, jb[2]], r3 = [wb[0], lift(foot), wb[2]]; quad(green, r0, r1, r2, r3, C('#7d9a4a'), .3);
        for (const [a, b, s] of [[r0, r1, 1], [r3, r2, -1]]) { conc.wall(a[0], a[2], b[0], b[2], 0, a[1] + .15, 0, b[1] + .15, B.n[0] * s, B.n[2] * s, 0, 8, 0, 1.3, C('#9aa1a8')); U.solid(a[0], a[2], b[0], b[2], 0, 3, 'wall'); for (const h of [.6, 1.05]) beam(p, [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], .06, .06, C('#5d6a72')); }
        conc.wall(r0[0], r0[2], r3[0], r3[2], 0, .85, 0, .85, -B.u[0], -B.u[2], 0, 1, 0, .2, C('#9aa1a8')); U.solid(r0[0], r0[2], r3[0], r3[2], 0, 1, 'wall');
        for (let s = foot + 4; s < 59; s += 7.4) { const c = B0.at(s, lift(s), 7.6), k = .9 + U.rnd() * .35; beam(p, c, [c[0], c[1] + 1.7, c[2]], .16, .16, C('#5b4632')); blob(green, new T.IcosahedronGeometry(1.35, 2), [c[0], c[1] + 2.3, c[2]], [k, k * .82, k], C(U.rnd() < .5 ? '#5f8f3a' : '#6b9a42')); }
      }
      for (let s = 64; s < L + 22; s += 8.5) { const c = B.at(s, PLAZA, 8.6), k = .85 + U.rnd() * .3; if (!U.inPoly(edge, c[0], c[2])) continue; blob(green, new T.IcosahedronGeometry(1.2, 2), [c[0], PLAZA + 1.7, c[2]], [k, k * .85, k], C('#64943c')); beam(p, c, [c[0], PLAZA + 1, c[2]], .14, .14, C('#5b4632')); }

      for (let s = 6; s < L + 40; s += 10) for (const d of [16, 25, 38, 52]) { const c = B.at(s, 0, d); U.keep(c[0], c[2], 7.5); } for (let s = -4; s < 40; s += 10) for (const d of [16, 32, 46]) { const c = A.at(s, 0, d); U.keep(c[0], c[2], 9); } // no street trees in front: the photos show an open frontage

      // 6. roof
      U.fill(roof, o, [], LOW - .5, .1, C('#b7b8b5')); B0.box(sheet, 18, 62, LOW - .5, H, -42, -20, C('#a9adae')); for (const [x, z, a, b, h] of [[-905, 780, 9, 5, 2.4], [-935, 800, 6, 4, 2], [-880, 730, 8, 5, 2.6], [-950, 750, 10, 5, 2.2], [-866, 790, 3, 2, 1.4], [-985, 790, 5, 7, 2]]) if (U.inPoly(o, x, z)) roof.box(x, z, LOW - .5, LOW + h, a, b, B.u[0], B.u[2], C('#a5aaac'));

      // 7. three-sided pole sign beside the road
      let spot = null; for (const [x, z] of [[-794, 739], [-797, 742], [-800, 746], [-803, 750], [-808, 748]]) if (!U.nearRoad(x, z, 1.4, true)) { spot = [x, z]; break; }
      if (spot) {
        const [x, z] = spot, y0 = 25.6, y1 = 30.8, side = 14.5, r = side / Math.sqrt(3), base = Math.atan2(B.n[2], B.n[0]) + .15, v = [0, 1, 2].map(i => { const a = base + Math.PI / 3 + i * Math.PI * 2 / 3; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; }), logo = C('#23478f');
        blob(conc, new T.CylinderGeometry(.8, 1, y0 + 3, 20), [x, (y0 + 3) / 2, z], [1, 1, 1], C('#c2c0b8')); U.solid(x, z, x, z, 0, y0, 'pier').r = 1; U.keep(x, z, 7);
        for (let i = 0; i < 3; i++) {
          let a = v[i], b = v[(i + 1) % 3], F = face(a, b); if ((x - a[0]) * F.n[0] + (z - a[1]) * F.n[2] > 0) { F = face(b, a); [a, b] = [b, a]; }
          F.box(p, 0, side, y0, y1, -.5, 0, logo); ikea(F, 1.5, y0 + .95, 3.3, 11.5, C('#ffd21a'), .12);
          for (const y of [y0 + .1, y0 + 1.8]) beam(p, [a[0], y, a[1]], [x, y - 1.2, z], .22, .22, white); beam(p, F.at(side / 2, y0 + .1, -.3), [x, y0 - 1.3, z], .18, .18, white); for (let k = 1; k < 6; k++) beam(p, F.at(side * k / 6, y0 + .05, -.4), [x + (F.at(side * k / 6, 0, 0)[0] - x) * .45, y0 - .5, z + (F.at(side * k / 6, 0, 0)[2] - z) * .45], .1, .1, white);
        }
      }
      W.group.add(sheet.mesh(M.sheet), yel.mesh(M.panel), gl.mesh(M.glass), p.mesh(M.paint), conc.mesh(M.concrete), roof.mesh(M.solid), green.mesh(M.solid));
    }
  });
})();
