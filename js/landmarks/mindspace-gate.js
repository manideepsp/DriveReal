// Mindspace gate: a long grey canopy with a timber underside across both carriageways of Mindspace Madhapur Road.
// Measured from one open photo; see reference/mindspace-gate/SOURCES.md for the source and for what is guessed.
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { quad, beam, sign, blob } = K;
  const O = [-673.5, 553.4], ang = -.13, H = 7.7, TOP = 9.8; // middle of the central pier, on the median; H is the underside of the canopy
  const N = [Math.sin(ang), Math.cos(ang)], E = [Math.cos(ang), -Math.sin(ang)]; // N runs along the canopy (south), E into the campus
  const P = (a, y, d) => [O[0] + N[0] * a + E[0] * d, y, O[1] + N[1] * a + E[1] * d]; // a: along the canopy, d: depth, negative towards the photographer
  const A0 = -25, A1 = 26, D0 = -4.2, D1 = 4.2;
  window.Landmarks.push({
    name: 'Mindspace Gate', spot: { x: -704, z: 541, face: [-673.5, 553.4] },
    claim() { const { U } = K; for (const d of [-13, -21, -29]) { const q = P(0, 0, d); U.keep(q[0], q[2], 9); } for (const a of [-22, -12, 0, 12, 22]) for (const d of [-6, 5]) { const q = P(a, 0, d); U.keep(q[0], q[2], 7); } },
    build() {
      const { U } = K, C = U.col, p = new U.Geo(), wood = new U.Geo(), gl = new U.Geo(), grey = C('#5a5c61'), deep = C('#4b4d52'), seam = C('#36383c'), brown = C('#6e4435');
      const flat = (g, y, a0, a1, d0, d1, c, down) => { const q = [P(a0, y, d0), P(a0, y, d1), P(a1, y, d1), P(a1, y, d0)]; quad(g, ...(down ? q : q.reverse()), c); };
      // an upright quad facing towards sign * E, between a0 and a1, with its own ends at the top and at the bottom
      const front = (g, d, sg, [b0, b1], [t0, t1], y0, y1, c) => { const q = [P(b0, y0, d), P(b1, y0, d), P(t1, y1, d), P(t0, y1, d)]; quad(g, ...(sg < 0 ? q : [q[1], q[0], q[3], q[2]]), c); };
      // canopy: fascia in two bands with panel joints, timber boards underneath
      for (const [d, sg] of [[D0, -1], [D1, 1]]) { front(p, d, sg, [A0, A1], [A0, A1], H + .42, TOP, grey); front(p, d + sg * .14, sg, [A0, A1], [A0, A1], H, H + .42, deep); front(p, d + sg * .1, sg, [A0, A1], [A0, A1], TOP - .3, TOP, U.mul(grey, 1.12)); for (let a = A0; a <= A1; a += 1.7) front(p, d + sg * .02, sg, [a, a + .035], [a, a + .035], H + .42, TOP - .3, seam); }
      for (const [a, sg] of [[A0, -1], [A1, 1]]) { const q = [P(a, H, D0), P(a, H, D1), P(a, TOP, D1), P(a, TOP, D0)]; quad(p, ...(sg < 0 ? [q[1], q[0], q[3], q[2]] : q), grey); quad(p, ...(sg < 0 ? q : [q[1], q[0], q[3], q[2]]), grey); }
      flat(p, TOP, A0, A1, D0, D1, C('#8d9094')); flat(p, TOP, A0, A1, D0, D1, C('#8d9094'), true); for (const dn of [true, false]) { flat(p, H, A0, A1, D0 - .14, D0 + .4, deep, dn); flat(p, H, A0, A1, D1 - .4, D1 + .14, deep, dn); }
      for (let i = 0, d = D0 + .4; d < D1 - .45; d += .42, i++) for (let a = A0, j = 0; a < A1 - .01; j++) { const l = Math.min(A1 - a, j ? 3.4 : 1.2 + (i * 7 % 5) * .5), c = U.mul(C('#d8b39c'), .84 + ((i * 5 + j * 3) % 7) * .05); flat(wood, H + .02, a + .03, a + l - .03, d + .03, d + .39, c, true); flat(wood, H + .05, a, a + l, d, d + .42, C('#4a3024'), true); a += l; }
      // piers: timber faces between sloping grey edges, wider at the top
      const pier = (b, t, d0, d1) => {
        for (const [d, sg] of [[d0, -1], [d1, 1]]) { front(wood, d, sg, b, t, 0, H, brown); for (let y = 1.2; y < H; y += 1.3) { const k = y / H, m = i => b[i] + (t[i] - b[i]) * k; front(wood, d + sg * .012, sg, [m(0), m(1)], [m(0), m(1)], y, y + .025, C('#4d2e23')); } for (let a = b[0] + .3; a < b[1]; a += .3) front(wood, d + sg * .012, sg, [a, a + .02], [a, a + .02], 0, H, C('#56352a')); }
        for (const i of [0, 1]) { const o = i ? 1 : -1, w = .85; for (const [d, sg] of [[d0 - .2, -1], [d1 + .2, 1]]) front(p, d, sg, i ? [b[1] - w * .5, b[1] + w * .5] : [b[0] - w * .5, b[0] + w * .5], i ? [t[1] - w * .5, t[1] + w * .5] : [t[0] - w * .5, t[0] + w * .5], 0, H, U.mul(grey, .9));
          for (const s of [.5, -.5]) { const q = [P(b[i] + o * w * s, 0, d0 - .2), P(b[i] + o * w * s, 0, d1 + .2), P(t[i] + o * w * s, H, d1 + .2), P(t[i] + o * w * s, H, d0 - .2)]; quad(p, ...q, deep); quad(p, ...q.reverse(), deep); } }
        const c = [[b[0] - .4, d0 - .2], [b[1] + .4, d0 - .2], [b[1] + .4, d1 + .2], [b[0] - .4, d1 + .2]].map(q => P(q[0], 0, q[1])); c.forEach((q, i) => { const r = c[(i + 1) % 4]; U.solid(q[0], q[2], r[0], r[2], 0, H, 'wall'); });
      };
      for (const [b, t] of [[[-3.3, 3.3], [-4.6, 4.6]], [[16.6, 22], [15.5, 23]], [[-22, -16.6], [-23, -15.5]]]) pier(b, t, -1.6, -1.2); // the north pier is outside the photo and mirrors the south one
      // glass gatehouse in front of the middle pier
      const k0 = -2.9, k1 = 3, kd = -5.2, kb = -1.9, box = (g, a0, a1, y0, y1, d0, d1, c) => { const m = P((a0 + a1) / 2, 0, (d0 + d1) / 2); g.box(m[0], m[2], y0, y1, (a1 - a0) / 2, (d1 - d0) / 2, N[0], N[1], c); };
      box(gl, k0, k1, .55, 3.4, kd, kb, [.32, .36, .37]); for (let i = 0; i <= 5; i++) { const a = k0 + (k1 - k0) * i / 5; box(p, a - .05, a + .05, .5, 3.45, kd - .06, kd + .04, C('#2c2e32')); } for (let i = 0; i <= 3; i++) for (const a of [k0, k1]) { const d = kd + (kb - kd) * i / 3; box(p, a - .06, a + .06, .5, 3.45, d - .05, d + .05, C('#2c2e32')); }
      for (const y of [.5, 1.4, 3.05]) { box(p, k0 - .05, k1 + .05, y, y + .09, kd - .07, kd + .02, C('#2c2e32')); for (const a of [k0, k1]) box(p, a - .07, a + .07, y, y + .09, kd, kb, C('#2c2e32')); } box(p, k0 - .3, k1 + .3, 3.65, 4.3, kd - .3, kb, grey); box(p, k0 - .42, k1 + .42, 3.45, 3.67, kd - .42, kb, C('#8f9398')); flat(p, 3.45, k0 - .42, k1 + .42, kd - .42, kb, C('#6a6c70'), true); flat(p, 3.45, k0 - .42, k1 + .42, kd - .42, kb, C('#6a6c70'));
      const bed = [[-5, kb]]; for (let i = 0; i <= 10; i++) { const k = i / 10; bed.push([-5 + k * 9.6, -6.9 - Math.sin(k * Math.PI * .75) * 1.5]); } for (let i = 1; i <= 8; i++) { const q = i / 8 * Math.PI * .62; bed.push([4.6 + Math.sin(q) * 2.6, -5.1 - Math.cos(q) * 2.86]); } bed.push([6.9, kb]);
      const line = bed.map(q => P(q[0], 0, q[1])).map(q => [q[0], q[2]]); U.fill(p, line, [], .5, .1, C('#3d4a2c')); line.forEach((q, i) => { const s = line[(i + 1) % line.length]; beam(p, [q[0], .27, q[1]], [s[0], .27, s[1]], .22, .54, C('#4d4543')); U.solid(q[0], q[1], s[0], s[1], 0, 3, 'wall'); });
      for (let i = 0, n = 0; i < 900 && n < 330; i++) { const h = q => { const s = Math.sin(i * 12.9898 + q * 78.233) * 43758.5453; return s - Math.floor(s); }, a = -4.8 + h(1) * 11.8, d = -8.3 + h(2) * 3, q = P(a, .58 + h(3) * .08, d); if (!U.inPoly(line, q[0], q[2]) || !U.inPoly(line, P(a, 0, d - .3)[0], P(a, 0, d - .3)[2])) continue; n++; blob(p, new T.OctahedronGeometry(.11 + h(4) * .06), q, [1, .8, 1], C(h(5) < .75 ? '#b3202c' : '#4f6b35')); }
      // two polished broken rings, flat bands, in front of the glass
      const chrome = new U.Geo(), turn = Math.atan2(-E[0], -E[1]); for (const [a, y, r, w, s, g0] of [[.9, 1.85, 1.3, .2, 4.7, .75], [1.3, 1.5, .68, .26, 4.4, -2.2]]) for (let i = 0; i < 40; i++) { const q = k => g0 + s * k / 40, V = (k, R, d) => P(a + Math.cos(q(k)) * R, y + Math.sin(q(k)) * R, d), c = C('#e6e1d8'), m = r - w, F = -7.25, B = -6.9; for (const f of [[V(i, m, F), V(i + 1, m, F), V(i + 1, r, F), V(i, r, F)], [V(i, m, B), V(i + 1, m, B), V(i + 1, r, B), V(i, r, B)], [V(i, r, F), V(i + 1, r, F), V(i + 1, r, B), V(i, r, B)], [V(i, m, F), V(i + 1, m, F), V(i + 1, m, B), V(i, m, B)]]) { quad(chrome, ...f, c); quad(chrome, ...f.reverse(), c); } }
      // name on the middle pier: two coloured globes and plain lettering
      blob(p, new T.SphereGeometry(1.35, 24, 16), P(-1.1, 6.05, -1.7), [1, 1, .13], C('#1f3f9a'), [0, turn, 0]); for (let i = 1, u = C('#1f3f9a'), v = C('#2a9482'); i <= 9; i++) blob(p, new T.CylinderGeometry(1.3 - i * .12, 1.3 - i * .12, .02, 28).rotateX(Math.PI / 2), P(-1.1 + i * .06, 6.05 + i * .055, -1.87 - i * .008), [1, 1, 1], u.map((q, k) => q + (v[k] - q) * i / 9), [0, turn, 0]); blob(p, new T.SphereGeometry(.36, 16, 12), P(.35, 7.1, -1.7), [1, 1, .3], C('#2b8f8a'), [0, turn, 0]);
      const put = (t, a, y, h, c) => { const q = P(a, y, -2.02); sign(t, q[0], q[1], q[2], -E[0], -E[1], h, { color: c, weight: 'italic 800' }); }; put('MIND', -.98, 6.1, .9, '#f3f4f2'); put('SPACE', 1.34, 6.1, .9, '#58b5ae'); put('BUSINESS PARKS REIT', 1.5, 5.4, .27, '#1d2540'); beam(p, P(.3, 5.6, -1.95), P(2.9, 5.6, -1.95), .03, .04, C('#1d2540'));
      W.group.add(p.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .2 })), wood.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .75 })), gl.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .08, metalness: .45 })), chrome.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .06, metalness: 1 })));
    }
  });
})();
