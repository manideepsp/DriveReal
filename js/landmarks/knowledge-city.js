// Sattva Knowledge City: the blue glass slab by the main road and the C-shaped building behind it.
// Heights and patterns come from two open photos; see reference/knowledge-city/SOURCES.md for sources and guesses.
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { quad, beam, sign, face, claim } = K, HA = 73, HB = 70, FL = 4;
  const hash = (a, k) => { const q = Math.sin(a * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); };
  window.Landmarks.push({
    name: 'Sattva Knowledge City', spot: { x: -186, z: 1490, face: [-232, 1398] },
    claim() { this.a = claim(b => Math.hypot(b.cx + 118, b.cz - 1326) < 8 && b.A > 4000); this.b = claim(b => Math.hypot(b.cx + 194, b.cz - 1312) < 8 && b.A > 8000); this.a.h = HA; this.a.photo = true; /* passed a separate review against the photos on 30 December 2026 */ this.b.h = HB; this.b.photo = true; /* also passed; its height is estimated from the photos */ },
    build() {
      const { U } = K, C = U.col, p = new U.Geo(), gl = new U.Geo(), blue = C('#4a6b92'), dim = C('#2f4868'), grey = C('#93a3b3'), white = C('#dfe3e6'), line = C('#22384f'), roofC = C('#9a9d9f');
      // a wall from one mapped corner to another, turned so that it faces outwards
      const wall = (b, i, j) => { const q = b.o[i], r = b.o[j], f = face(q, r), m = f.at(f.L / 2, 0, 1.2); return U.inPoly(b.o, m[0], m[2]) ? face(r, q) : f; };
      const idx = (b, x, z) => b.o.reduce((a, p, i) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(b.o[a][0] - x, b.o[a][1] - z) ? i : a, 0);
      // flush glass wall: one pane per floor and bay, a darker strip at each floor, thin upright joints
      const curtain = (f, s0, s1, y0, y1, col, bay = 1.5, strip = .16) => { const n = Math.max(1, Math.round((s1 - s0) / bay)), q = (s1 - s0) / n, m = Math.max(1, Math.round((y1 - y0) / FL)), h = (y1 - y0) / m;
        for (let j = 0; j < m; j++) { for (let i = 0; i < n; i++) f.rect(gl, s0 + i * q, s0 + (i + 1) * q, y0 + j * h, y0 + (j + 1) * h, 0, U.mul(col, (.96 + hash(i + s0, j) * .08) * (.93 + hash(j, 7) * .14))); f.rect(p, s0, s1, y0 + j * h - strip / 2, y0 + j * h + strip / 2, .03, U.mul(col, .55)); }
        for (let i = 0; i <= n; i++) f.rect(p, Math.max(s0, s0 + i * q - .025), Math.min(s1, s0 + i * q + .025), y0, y1, .04, line); };
      const lobby = f => { f.rect(gl, 0, f.L, 0, 5.8, -.02, [.05, .065, .085]); for (let s = 0; s <= f.L; s += 6) f.box(p, Math.max(0, s - .3), Math.min(f.L, s + .3), 0, 6, 0, .3, C('#b9bec2')); f.box(p, 0, f.L, 5.7, 6.2, 0, .35, C('#c9cdd0')); };
      const cap = (f, y) => f.box(p, 0, f.L, y - .1, y + .9, -.3, .05, C('#3a5474'));

      { // the slab by the main road
        const b = this.a, E = idx(b, -64, 1297), N = idx(b, -86, 1278), S = idx(b, -146, 1395), F = wall(b, E, S), G = wall(b, E, N);
        b.o.forEach((q, i) => { const f = wall(b, i, (i + 1) % b.o.length); lobby(f); cap(f, HA - .9); if (f.L === G.L && Math.hypot(f.at(0)[0] - G.at(0)[0], f.at(0)[2] - G.at(0)[2]) < .1) return; curtain(f, 0, f.L, 6.2, HA - .9, blue); });
        // end wall: a slanting seam splits blue glass from paler glass
        curtain(G, 0, G.L, 6.2, HA - .9, C('#a3b4c9')); const at = y => 3 + (HA - y) * .36; for (let y = 6.2; y < HA - .95; y += FL) { const y1 = Math.min(HA - .9, y + FL), a = G.at(at(y), y, .06), c = G.at(G.L, y, .06), d = G.at(G.L, y1, .06), e = G.at(at(y1), y1, .06); if (at(y) < G.L) quad(gl, a, c, d, e, U.mul(C('#a9bac9'), .95 + hash(y, 3) * .08)); }
        const y9 = Math.max(6.2, HA - (G.L - 3.4) / .36); { const w = .42, q = [G.at(at(y9) - w, y9, .1), G.at(at(y9) + w, y9, .1), G.at(at(HA - .9) + w, HA - .9, .1), G.at(at(HA - .9) - w, HA - .9, .1)]; quad(p, ...q, C('#1a2430')); } for (let y = 6.2 + FL; y < HA - 1; y += FL) if (at(y) < G.L) G.rect(p, at(y), G.L, y - .06, y + .06, .09, U.mul(grey, .7));
        const put = (f, s, y, h, color) => { const q = f.at(s, y, .25); sign('JPMorgan Chase & Co.', q[0], q[1], q[2], f.n[0], f.n[2], h, { color, font: 'Georgia, serif', weight: 600 }); }; put(F, F.L - 15.5, HA - 5, 3, '#eef1f4'); put(G, 16.8, HA - 5.6, 2.1, '#2b3a52');
        U.fill(p, b.o, [], HA - .9, .1, roofC); for (const [s, d, l, k, h] of [[30, -14, 9, 6, 3.2], [70, -18, 12, 7, 3.6]]) { const q = F.at(s, 0, d); if (U.inPoly(b.o, q[0], q[2])) p.box(q[0], q[2], HA - .9, HA + h, l, k, F.u[0], F.u[2], C('#b6babc')); }
      }
      { // the C-shaped building: a blue tower at the north end, banded offices with white fins at the south end
        const b = this.b, i0 = idx(b, -158, 1214), i1 = idx(b, -120, 1246), i2 = idx(b, -142, 1273), i3 = idx(b, -157, 1260), i4 = idx(b, -232, 1350), i5 = idx(b, -208, 1370), i6 = idx(b, -244, 1413), i7 = idx(b, -292, 1373), TOP = HB - 4;
        const NE = wall(b, i0, i1), SA = wall(b, i1, i2), in1 = wall(b, i2, i3), in2 = wall(b, i3, i4), in3 = wall(b, i4, i5), SE = wall(b, i5, i6), SW = wall(b, i6, i7), NW = wall(b, i7, i0);
        for (const f of [NE, SA, in1, in2, in3, SE, SW, NW]) lobby(f);
        curtain(SA, 0, SA.L, 6.2, HB - .9, blue); curtain(NE, 0, NE.L, 6.2, HB - .9, grey); NE.box(p, NE.L * .52, NE.L * .52 + 1.1, 18, HB - .9, 0, .12, C('#1d2937')); curtain(in1, 0, in1.L, 6.2, HB - .9, blue); curtain(in2, 0, in2.L, 6.2, TOP, blue); curtain(in3, 0, in3.L, 6.2, TOP, blue); curtain(NW, 0, NW.L, 6.2, TOP, blue);
        { const q = SA.at(SA.L * .5, HB - 6.2, .25); sign('SATTVA', q[0], q[1], q[2], SA.n[0], SA.n[2], 4, { color: '#f2f4f5', weight: 600 }); ['#d8412f', '#e98a22', '#e7c22d', '#5aa845'].forEach((c, i) => SA.box(p, SA.L * .5 - 1.8 + i * .95, SA.L * .5 - 1.8 + i * .95 + .7, HB - 3.9, HB - 3 + [.4, 1.3, 2, 1.1][i] * .8, .1, .2, C(c))); }
        // banded wall: pale spandrel, then a ribbon of blue glass, on each floor
        const ribbon = (f, s0, s1, y0, y1, share, k) => { for (let y = y0; y < y1 - .1; y += FL) { const h = Math.min(FL, y1 - y), g0 = y + Math.min(h, FL * (1 - share)); /* one 4 m floor grid; a cut floor keeps its full pale band */ f.rect(p, s0, s1, y, g0, .1, white); const n = Math.max(1, Math.round((s1 - s0) / 3)), q = (s1 - s0) / n; for (let i = 0; i < n; i++) f.rect(gl, s0 + i * q, s0 + (i + 1) * q, g0, y + h, 0, U.mul(dim, .94 + hash(i, y + k) * .12)); for (let i = 1; i < n; i++) f.rect(p, s0 + i * q - .03, s0 + i * q + .03, g0, y + h, .03, line); f.box(p, s0, s1, g0 - .08, g0 + .04, .05, .16, C('#c3c9ce')); } };
        const R0 = 44.4, R1 = 50; ribbon(SE, 0, 7.5, 6, R0, .7, 1); ribbon(SE, 7.5, SE.L, 6, TOP, .7, 2); ribbon(SW, 5, SW.L, 6, R0, .7, 3); ribbon(SW, 5, SW.L, R1, TOP, .7, 4);
        // the corner is on the left of the south-east wall and on the right of the south-west wall
        ribbon(SE, 0, 7.5, R1, TOP, .7, 5); const dark = C('#1c2127'); for (const [f, a, c] of [[SE, 0, 7.5], [SW, 5, SW.L]]) { const n = Math.round((c - a) / 1.5), q = (c - a) / n; f.rect(p, a, c, R0, R1, -1.5, C('#8d93a0')); for (let i = 0; i <= n; i++) f.rect(p, a + i * q - .04, a + i * q + .04, R0, R1, -1.46, C('#5d6470')); for (const y of [R0 + 1.9, R0 + 3.7]) f.rect(p, a, c, y - .04, y + .04, -1.46, C('#5d6470')); f.rect(p, a, c, R1 - 1.1, R1, -1.44, dark); } for (const y of [R0, R1]) for (const [f, a, c] of [[SE, 0, 7.5], [SW, 5, SW.L]]) { const q = [f.at(a, y, 0), f.at(c, y, 0), f.at(c, y, -1.5), f.at(a, y, -1.5)]; quad(p, ...q, y === R0 ? C('#8d9296') : C('#4c5156')); quad(p, ...q.reverse(), C('#4c5156')); } { const q = [SE.at(7.5, R0, 0), SE.at(7.5, R0, -1.5), SE.at(7.5, R1, -1.5), SE.at(7.5, R1, 0)]; quad(p, ...q, dark); quad(p, ...q.reverse(), dark); }
        for (let s = 8; s < SE.L; s += 5.4) { for (const o of [-.45, .45]) SE.box(p, s + o - .16, Math.min(SE.L, s + o + .16), 0, HB - .8, 0, .75, white); } // white fins in pairs
        SW.box(p, 0, 5, 6.2, TOP, -.2, .1, C('#6f7b87')); for (let y = 8; y < TOP; y += FL) SW.rect(gl, 1, 4, y, y + 2.2, .14, dim); for (const s of [.2, 4.8]) SW.box(p, s - .2, s + .2, 0, TOP, 0, .5, C('#aab2b9')); // the narrow grey bay at the far end
        // open top floor over the south wing: a few columns and a thin roof, with sky between them
        const v = i => b.o[i], Q = [v(i7)[0] + v(i5)[0] - v(i6)[0], v(i7)[1] + v(i5)[1] - v(i6)[1]], wing = [v(i5), v(i6), v(i7), Q], cx = wing.reduce((a, q) => a + q[0] / 4, 0), cz = wing.reduce((a, q) => a + q[1] / 4, 0), scale = k => wing.map(q => [cx + (q[0] - cx) * k, cz + (q[1] - cz) * k]);
        U.fill(p, b.o, [], TOP, .1, roofC);
        const lid = scale(1.02); U.fill(p, lid, [], HB, .1, C('#b9bdc0')); lid.forEach((q, i) => { const r = lid[(i + 1) % 4]; beam(p, [q[0], HB - .35, q[1]], [r[0], HB - .35, r[1]], .5, .7, white); }); { const u = lid.map(q => [q[0], HB - .7, q[1]]); quad(p, ...u, C('#76879c')); quad(p, ...u.reverse(), C('#76879c')); }
        for (const f of [SW]) for (let s = 1; s <= f.L; s += 9) f.box(p, s - .3, Math.min(f.L, s + .3), TOP, HB - .6, -.7, -.1, white);
        // the north part rises to the same height
        const nq = [v(i0), v(i1), v(i2), v(i3)]; { const f = NW, w0 = f.L - 62, side = (a, c) => curtain(f, a, c, TOP, HB - .9, blue); side(Math.max(0, w0), f.L); const far = in2.L, d0 = in2; curtain(d0, Math.hypot(d0.at(0)[0] - v(i3)[0], d0.at(0)[2] - v(i3)[1]) < 1 ? 0 : far - 36, Math.hypot(d0.at(0)[0] - v(i3)[0], d0.at(0)[2] - v(i3)[1]) < 1 ? 36 : far, TOP, HB - .9, blue); }
        for (const f of [NE, SA, in1]) cap(f, HB - .9); { const m = [(nq[0][0] + nq[2][0]) / 2, (nq[0][1] + nq[2][1]) / 2], A = NW.at(Math.max(0, NW.L - 62)), l3 = Math.hypot(v(i4)[0] - v(i3)[0], v(i4)[1] - v(i3)[1]), D = [0, 1].map(k => v(i3)[k] + (v(i4)[k] - v(i3)[k]) * 36 / l3), top = [v(i0), v(i1), v(i2), v(i3), D, [A[0], A[2]]], e = [[A[0], TOP, A[2]], [D[0], TOP, D[1]], [D[0], HB - .9, D[1]], [A[0], HB - .9, A[2]]]; quad(gl, ...e, blue); quad(gl, ...e.reverse(), blue); U.fill(p, top, [], HB - .9, .1, roofC); p.box(m[0], m[1], HB - .9, HB + 2.6, 9, 7, NE.u[0], NE.u[2], C('#aeb4b9')); }
        // KNOWLEDGE CITY on a steel frame along the edge of the south wing
        const sgn = (t, s, y, h) => { const q = SW.at(s, y, -.5), m = sign(t.split('').join('\u2009 '), q[0], q[1], q[2], SW.n[0], SW.n[2], h, { color: '#20252b', weight: 800 }); return m; }, m0 = SW.L - 27; sgn('KNOWLEDGE', m0, HB + 4.5, 3.6); sgn('CITY', m0, HB + 1.65, 2.7);
        const st = C('#5b6167'), PT = (s, y, o) => SW.at(s, y, o); for (let s = m0 - 18; s <= m0 + 18.1; s += 4.5) { beam(p, PT(s, HB, -.8), PT(s, HB + 6, -.8), .12, .12, st); beam(p, PT(s, HB, -3.4), PT(s, HB + 6, -.8), .1, .1, st); } for (const y of [.4, 3.1, 6]) beam(p, PT(m0 - 18, HB + y, -.8), PT(m0 + 18, HB + y, -.8), .12, .12, st);
      }
      W.group.add(p.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .7 })), gl.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .1, metalness: .55 })));
    }
  });
})();
