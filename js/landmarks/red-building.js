// The red building with the folded mesh skin at the Kavuri Hills Road junction. Its name is not known, so it carries none.
// Corner positions were worked out from one photo; see reference/red-building/SOURCES.md for sources and guesses.
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { beam, face, claim, blob, unit, cross } = K;
  window.Landmarks.push({
    name: 'Red building, Kavuri Hills Road', spot: { x: 966, z: 907.5, face: [980, 890] },
    claim() {
      this.bs = [[974.8, 885.6], [978.9, 874.2]].map(q => claim(b => Math.hypot(b.cx - q[0], b.cz - q[1]) < 4 && b.A > 150)); for (const b of this.bs) b.photo = true; /* one building in the photos, two outlines on the map; review passed 30 December 2026 */ for (const [x, z] of [[972, 899], [985, 899], [992, 886], [978, 900]]) K.U.keep(x, z, 6);
    },
    build() {
      const { U } = K, C = U.col, p = new U.Geo(), gl = new U.Geo(), mesh = new U.Geo(), W0 = [964.9, 886.9], S0 = [980.6, 894.2], E0 = [991, 873.8], N0 = [971.5, 865.7];
      const A = face(W0, S0), B = face(S0, E0), N = face(E0, N0), V = face(N0, W0), LA = A.L, LB = B.L, red = C('#6f141d'), mid = C('#5a1219'), dark = C('#3c1014'), pale = C('#747b78'), edge = C('#d9b7b2'), inner = [[966, 886.6], [980, 892.9], [989.4, 874.2], [972, 867]];
      // a flat panel of mesh: thin upright joints, both sides visible
      const tri = (a, b, c, col) => {
        let n = unit(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])); const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], out = (m[0] - 977) * n[0] + (m[2] - 880) * n[2]; let q = [a, b, c]; if (out < 0) { n = n.map(v => -v); q = [a, c, b]; }
        for (const [w, k] of [[q, 1], [q.slice().reverse(), -1]]) for (const v of w) mesh.v(v[0], v[1], v[2], n[0] * k, n[1] * k, n[2] * k, (v[0] + v[2]) / 1.25, v[1] / 1.25, col);
      };
      const rib = (...q) => { for (let i = 1; i < q.length; i++) beam(p, q[i - 1], q[i], .13, .13, edge); };
      // dark glass building behind the skin, with pale floor edges
      inner.forEach((q, i) => { const f = face(q, inner[(i + 1) % 4]); f.rect(gl, 0, f.L, 0, 15.2, 0, [.055, .06, .07]); for (let y = 3.2; y < 15.3; y += 3) f.box(p, 0, f.L, y - .22, y + .1, 0, .12, C('#8d8880')); for (let s = 1.4; s < f.L; s += 2.6) f.box(p, s - .05, s + .05, 0, 15.2, 0, .06, C('#4b4a49')); }); U.fill(p, inner, [], 15.2, .1, C('#9b9790'));
      // south-west side, points read from the photo: distance along the wall, height, distance in front of it
      const P = (s, y, o) => A.at(s * LA / 17, y, o), a = P(-.5, 16.8, .5), top = P(17, 22.7, .5), peak = P(17.1, 25.7, .6), fin = P(10.6, 20.7, .5), c = P(17, 13.4, 1.4), d = P(4.4, 13.4, 0), e = P(.2, 8.3, .5), f = P(17.6, 7.8, 2.2), g = P(1.7, 4.8, 1.5), h = P(-1.3, 2.3, 1.4), i = P(17.2, 3, .9), g1 = P(12.8, 21.3, .5), g2 = P(17, 17.6, 1), k1 = P(15.2, 8, 1.95);
      tri(a, fin, c, mid); tri(fin, g1, g2, mid); tri(fin, g2, c, mid); tri(g1, top, g2, pale); tri(fin, peak, top, red);
      tri(a, c, d, dark); tri(d, c, e, dark); tri(e, c, k1, red); tri(k1, c, f, pale); tri(e, f, g, red);
      const f0 = P(17.5, 5.9, 1.74); tri(g, f, f0, dark); tri(g, f0, h, dark); tri(h, f0, i, dark); const l2 = P(1.8, 15.2, .3); tri(a, l2, e, pale); tri(l2, d, e, red); tri(a, l2, d, mid); tri(e, g, h, pale);
      { const w = [P(6, 12.85, .75), P(8.6, 11.5, .95), P(8.6, 13.2, .95)]; const n = A.n.map(v => v * .1); gl.v(w[0][0] + n[0], w[0][1], w[0][2] + n[2], ...A.n, 0, 0, [.12, .13, .15]); gl.v(w[1][0] + n[0], w[1][1], w[1][2] + n[2], ...A.n, 0, 0, [.12, .13, .15]); gl.v(w[2][0] + n[0], w[2][1], w[2][2] + n[2], ...A.n, 0, 0, [.12, .13, .15]); }
      rib(a, fin, peak, top, g2, c, k1, f); rib(fin, g1, top); rib(g1, g2); rib(a, c, d, a); rib(d, e, c, f, e, a); rib(e, g, f); rib(e, h, g); rib(h, i, f);
      // side along the road running north-east, read from a photo taken close by
      const Q = (s, y, o) => B.at(s * LB / 22.9, y, o), q1 = Q(10, 4.6, 1.7), q2 = Q(16, 12, 1.5), r = Q(20.5, 17.4, .6), z = Q(23.4, 8.2, 1.3), b0 = Q(10, 2.6, .8), b1 = Q(14.6, 2.1, .7), b2 = Q(17.6, 1.6, .7), g3 = Q(2.6, 16.6, 1.1), n0 = Q(23.2, 16.4, .4), m1 = Q(12.6, 13, 1.5), m2 = Q(14.4, 9.3, 1.6);
      tri(c, g2, g3, pale); tri(g2, peak, g3, red); tri(c, g3, m1, mid); tri(g3, peak, m1, dark); tri(m1, peak, q2, dark); tri(peak, r, q2, red);
      tri(f, c, q1, red); tri(c, m2, q1, red); tri(c, m1, m2, mid); tri(m1, q2, m2, pale); tri(m2, q2, q1, mid);
      tri(q2, r, n0, pale); tri(q2, n0, z, dark); tri(q1, q2, b1, dark); tri(q2, b2, b1, red); tri(q2, z, b2, dark); tri(i, f, q1, dark); tri(i, q1, b0, dark); tri(b0, q1, b1, dark);
      rib(peak, r, n0, z, b2, b1, b0, i); rib(f, q1, c); rib(c, q2, peak); rib(q1, q2, r); rib(q1, b1, q2, b2); rib(q2, z); rib(q1, b0); rib(g2, g3, c);
      // the two sides no photo shows: plain mesh, lower than the corner
      const plain = (F, y0, y1, l, rr) => { const m = F.at(F.L * .55, 9, .9); const u = [l, F.at(0, 2.2, .5), F.at(F.L, 2.2, .5), rr]; tri(u[0], u[1], m, mid); tri(u[1], u[2], m, dark); tri(u[2], u[3], m, mid); tri(u[3], u[0], m, red); rib(...u, u[0]); for (const v of u) rib(v, m); };
      const nw = N.at(N.L, 16.6, .4); plain(N, 0, 0, n0, nw); plain(V, 0, 0, nw, a); tri(z, n0, N.at(0, 2.2, .5), dark); tri(z, N.at(0, 2.2, .5), b2, dark); tri(a, e, V.at(V.L, 2.2, .5), mid); tri(e, h, V.at(V.L, 2.2, .5), dark);
      // low compound wall with a bamboo hedge, left out wherever a road is too close
      const wallC = C('#8d877b'), green = [C('#5e7a35'), C('#4c6a2c'), C('#738d44')]; for (const [F, s0, s1, o] of [[A, -1, LA + 1.6, 3], [B, -1.6, LB, 2.8]]) for (let s = s0; s < s1; s += 1.5) { const q0 = F.at(s, 0, o), w = F.at(Math.min(s1, s + 1.5), 0, o), m = F.at(s + .75, 0, o); if (U.nearRoad(m[0], m[2], .7, true)) continue; beam(p, [q0[0], .75, q0[2]], [w[0], .75, w[2]], .22, 1.5, wallC); U.solid(q0[0], q0[2], w[0], w[2], 0, 1.5, 'wall'); const k = Math.round(s * 7 + o * 10), t = F.at(s + .7, 1.7 + (k % 3) * .22, o - .9); blob(p, new T.IcosahedronGeometry(1, 0), t, [1.1, .95 + (k % 4) * .13, .7], green[((k % 3) + 3) % 3], [k, k * 2, 0]); }
      const tex = document.createElement('canvas'); tex.width = tex.height = 64; const x = tex.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(0,0,0,.09)'; for (let j = 0; j < 64; j += 8) for (let k = 0; k < 64; k += 8) x.fillRect(k + (j % 16 ? 4 : 0), j, 4, 4); x.fillStyle = 'rgba(30,0,5,.4)'; x.fillRect(0, 0, 2, 64); const m = new T.CanvasTexture(tex); m.wrapS = m.wrapT = T.RepeatWrapping; m.colorSpace = T.SRGBColorSpace; m.anisotropy = 8;
      W.group.add(p.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .7 })), gl.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .5 })), mesh.mesh(new T.MeshStandardMaterial({ map: m, vertexColors: true, roughness: .8, metalness: 0 })));
    }
  });
})();
