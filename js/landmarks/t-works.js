// T-Works: a low black and pale grey box with a deep black entrance at its south corner and a mirror-glass end.
// Measured from one open photo; see reference/t-works/SOURCES.md for the source and for what is guessed.
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { quad, beam, sign, face, blob, claim } = K, H = 14.3;
  window.Landmarks.push({
    name: 'T-Works', spot: { x: -586, z: 1243, face: [-583, 1205] },
    claim() { const b = this.b = claim(b => Math.hypot(b.cx + 596, b.cz - 1174.5) < 6 && b.A > 2000); b.h = H; b.photo = true; /* passed a separate review against the photo on 30 December 2026 */ for (const [x, z] of [[-586, 1230], [-600, 1222], [-615, 1208], [-570, 1236], [-560, 1215]]) K.U.keep(x, z, 11); },
    build() {
      const { U } = K, C = U.col, b = this.b, near = (x, z) => b.o.reduce((a, p) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? p : a);
      const n = near(-611, 1137), e = near(-555, 1183), s = near(-580, 1212), w = near(-638, 1166), p = new U.Geo(), gl = new U.Geo(), red = C('#c1222c');
      const F = face(w, s), E = face(s, e), B = face(e, n), N = face(n, w), L = F.L, black = C('#23262c'), joint = C('#15171b'), pale = C('#7f92a4'), conc = C('#8a8b8a');
      const hash = (a, k) => { const q = Math.sin(a * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); };
      const panels = (f, s0, s1, y0, y1, c, step, line) => { f.rect(p, s0, s1, y0, y1, 0, line); const k = Math.max(1, Math.round((s1 - s0) / step)), q = (s1 - s0) / k; for (let i = 0; i < k; i++) f.rect(p, s0 + i * q + .015, s0 + (i + 1) * q - .015, y0 + .015, y1 - .015, .03, U.mul(c, .96 + hash(i, s0) * .08)); };
      const glass = (f, s0, s1, y0, y1, step, rows, out = 0, dark = 1, jw = .03) => { const k = Math.max(1, Math.round((s1 - s0) / step)), q = (s1 - s0) / k; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < k; i++) { const v = dark * (.8 + hash(i + s0, j + y0) * .45); f.rect(gl, s0 + i * q, s0 + (i + 1) * q, rows[j], rows[j + 1], out, [.045 * v, .06 * v, .08 * v]); }
        for (let i = 0; i <= k; i++) f.box(p, s0 + i * q - jw, s0 + i * q + jw, y0, y1, out, out + .05, joint); for (const y of rows) f.box(p, s0, s1, y - jw, y + jw, out, out + .06, joint); };
      // south-west front, measured from the entrance corner (s = L)
      const P0 = L - 9.3, W1 = L - 32.5, W0 = L - 46;
      panels(F, W1, P0, 4.5, H - .25, pale, 1.25, C('#74838f')); panels(F, 0, W0, 4.5, H - .25, pale, 1.25, C('#74838f')); panels(F, W0, W1, 12.2, H - .25, black, 2.7, joint); panels(F, W0, W1, 4.5, 6.6, pale, 1.25, C('#74838f'));
      F.rect(p, W0, W1, 6.6, 12.2, -1.6, C('#17191d')); glass(F, W0 + .3, W1 - .3, 6.9, 11.9, 2.6, [6.9, 9.4, 11.9], -1.5); F.box(p, W0, W1, 9.1, 9.5, -1.5, -.4, C('#30343a')); for (const q of [W0, W1]) { const o = [F.at(q, 6.6, 0), F.at(q, 6.6, -1.6), F.at(q, 12.2, -1.6), F.at(q, 12.2, 0)]; quad(p, ...o, black); quad(p, ...o.reverse(), black); } for (const y of [6.6, 12.2]) { const o = [F.at(W0, y, 0), F.at(W1, y, 0), F.at(W1, y, -1.6), F.at(W0, y, -1.6)]; quad(p, ...o, black); quad(p, ...o.reverse(), black); }
      F.rect(p, W1, P0, 0, 1.5, 0, conc); glass(F, W1, P0, 1.5, 4.5, 1.25, [1.5, 4.5]); F.rect(p, 0, W0, 0, 4.5, 0, conc); F.rect(p, W0, W1, 0, 4.5, -2.5, C('#101215')); { const o = [F.at(W0, 4.5, 0), F.at(W1, 4.5, 0), F.at(W1, 4.5, -2.5), F.at(W0, 4.5, -2.5)]; quad(p, ...o, black); quad(p, ...o.reverse(), black); for (const q of [W0, W1]) { const v = [F.at(q, 0, 0), F.at(q, 0, -2.5), F.at(q, 4.5, -2.5), F.at(q, 4.5, 0)]; quad(p, ...v, black); quad(p, ...v.reverse(), black); } }
      F.box(p, 0, L, H - .25, H, -.4, .06, black);
      // the entrance: a black opening 9 m wide, 6 m deep, with a glass wall and a door box inside
      const D = 6, top = 13.1, x1 = L - .6; F.rect(p, x1, L, 0, H - .25, .02, black); F.rect(p, P0, x1, top, H - .25, .02, black); F.rect(p, P0, x1, 0, top, -D, C('#181b20'));
      for (const q of [P0, x1]) { const v = [F.at(q, 0, .02), F.at(q, 0, -D), F.at(q, top, -D), F.at(q, top, .02)]; quad(p, ...v, black); quad(p, ...v.reverse(), black); } { const v = [F.at(P0, top, 0), F.at(x1, top, 0), F.at(x1, top, -D), F.at(P0, top, -D)]; quad(p, ...v, joint); quad(p, ...v.reverse(), joint); }
      glass(F, P0 + 2.6, x1 - .1, 3.2, 12.4, 1.5, [3.2, 5.6, 8, 10.4, 12.4], -D + .1); for (const y of [5.6, 8, 10.4]) F.box(p, P0 + 2.6, x1 - .1, y - .14, y + .14, -D + .1, -D + .45, C('#343941')); F.box(p, P0 + 3.4, x1 - .3, 0, 3.2, -D, -D + 2.2, joint); F.rect(gl, P0 + 4.4, x1 - 1.3, 0, 2.7, -D + 2.23, [.13, .12, .1]); F.box(p, P0 + 5.9, P0 + 5.97, 0, 2.7, -D + 2.2, -D + 2.3, C('#777a7d'));
      // south-east end: black panels with the name, then mirror glass on a low plinth
      panels(E, 0, 8.8, .5, H - .25, black, 1.6, joint); E.rect(p, 0, E.L, 0, .55, .06, conc); glass(E, 8.8, E.L, .55, H - .25, 1.55, [.55, 3.9, 7.2, 10.5, H - .25], 0, .42, .014); E.box(p, 0, E.L, H - .25, H, -.4, .06, black); for (const y of [5, 9.5]) E.box(p, 0, 8.8, y, y + .03, .03, .04, joint);
      { const q = E.at(2.15, 9.7, .16), m = sign('T-WORKS', q[0], q[1], q[2], E.n[0], E.n[2], 1.94, { color: '#c8202b', weight: 800 }); m.rotation.z = Math.PI / 2; }
      // the two sides no photo shows, kept plain
      for (const f of [B, N]) { panels(f, 0, f.L, 4.5, H - .25, pale, 1.25, C('#74838f')); f.rect(p, 0, f.L, 0, 1.5, 0, conc); glass(f, 0, f.L, 1.5, 4.5, 2.5, [1.5, 4.5]); f.box(p, 0, f.L, H - .25, H, -.4, .06, black); }
      U.fill(p, b.o, [], H - .1, .1, C('#8f9294')); for (const [i, j] of [[-14, 0], [0, 3], [14, -2]]) p.box(b.cx + F.u[0] * i + F.n[0] * j, b.cz + F.u[2] * i + F.n[2] * j, H - .35, H + 1, 2.4, 1.6, F.u[0], F.u[2], C('#a9adaf'));
      // forecourt: black planters with hedges, a small red name and a lamp
      const planter = (a, d, l, k) => { const q = F.at(a, 0, d); if (U.nearRoad(q[0], q[2], .3, true)) return; p.box(q[0], q[2], 0, .55, l, k, F.u[0], F.u[2], C('#25272b')); p.box(q[0], q[2], .55, 1.15, l - .15, k - .15, F.u[0], F.u[2], C('#3f6a2c')); const c = [[-l, -k], [l, -k], [l, k], [-l, k]].map(([i, j]) => [q[0] + F.u[0] * i + F.n[0] * j, q[2] + F.u[2] * i + F.n[2] * j]); c.forEach((v, i) => { const t = c[(i + 1) % 4]; U.solid(v[0], v[1], t[0], t[1], 0, 1.1, 'wall'); }); };
      planter(L - 24, 7, 7, 1); planter(L - 21, 12.5, 6.5, 1.2); { const q = F.at(L - 35, .95, 6.5); sign('T-WORKS', q[0], q[1], q[2], F.n[0], F.n[2], 1.3, { color: '#c8202b', weight: 800 }); const a = F.at(L - 37.6, .2, 6.4), c = F.at(L - 32.4, .2, 6.4); beam(p, a, c, .5, .4, C('#25272b')); }
      { const q = F.at(L - 12, 0, 5); beam(p, [q[0], 0, q[2]], [q[0], 6, q[2]], .16, .16, C('#2c2f33')); beam(p, [q[0], 5.95, q[2]], [q[0] + F.u[0] * .9, 5.95, q[2] + F.u[2] * .9], .14, .1, C('#2c2f33')); U.solid(q[0], q[2], q[0], q[2], 0, 6, 'lamp').r = .14; }
      // the tall name board by the road, seen in a photo of T-Hub
      { const x = -604, z = 1312; if (!U.nearRoad(x, z, 1.5, true)) { const f = face([x - 1.3, z], [x + 1.3, z]); f.box(p, 0, f.L, 0, 13, -.5, 0, C('#3a2a30')); U.solid(x - 1.3, z, x + 1.3, z, 0, 13, 'wall'); U.keep(x, z, 5); const q = f.at(1.3, 7.6, .06), m = sign('T-WORKS', q[0], q[1], q[2], f.n[0], f.n[2], 1.5, { color: '#a8323a', weight: 800 }); m.rotation.z = Math.PI / 2; } }
      W.group.add(p.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .1 })), gl.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .05, metalness: .75 })));
    }
  });
})();
