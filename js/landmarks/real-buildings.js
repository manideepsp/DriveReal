// Buildings modelled from street photos: NCC House and the Mouri Tech block by the lake road, and four fronts along the Road 45 flyover, Prost and Broadway among them.
// Sources, and what is measured and what is guessed: reference/real-buildings/SOURCES.md
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { face, sign, blob, beam, claim } = K, turn = o => o.reduce((s, a, i) => { const b = o[(i + 1) % o.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  W.pubs = W.pubs || []; W.parkLamps = W.parkLamps || [];
  const near = (x, z, r = 4) => b => Math.hypot(b.cx - x, b.cz - z) < r && !b.custom;
  // A front of length L from the left end A, looking along (ux, uz) as seen from the road, and a house of depth D behind it. Moved back from the road if it would stand on it. Joins the list of buildings, so that walls, map and hills know it.
  function plot(A, ux, uz, L, D, h, name) {
    const { U } = K, n = [-uz, ux]; let back = 0; const at = (s, d) => [A[0] + ux * s - n[0] * (d + back), A[1] + uz * s - n[1] * (d + back)], clash = () => { for (let s = 0; s <= L; s += 3) for (let d = -1; d <= D; d += 3) { const q = at(s, d); if (U.nearRoad(q[0], q[1], .8, true)) return true; } return false; }; while (back < 24 && clash()) back += 1;
    let o = [at(0, 0), at(L, 0), at(L, D), at(0, D)]; const P = o[0], Q = o[1], cx = (o[0][0] + o[2][0]) / 2, cz = (o[0][1] + o[2][1]) / 2; for (const b of U.buildings) if (!b.custom && !b.skip && (U.inPoly(o, b.cx, b.cz) || U.inPoly(b.o, cx, cz))) b.skip = b.gone = true; const ref = U.buildings.find(b => b.o.length > 2); if (turn(o) * turn(ref.o) < 0) o = o.slice().reverse();
    const b = { type: 'commercial', name, osmName: '', o, hs: [], A: L * D, cx, cz, solid: true, skip: false, custom: true, style: 'office', h, f: Math.round(h / 3.6), src: 0, photo: true }, X = o.map(p => p[0]), Z = o.map(p => p[1]); U.buildings.push(b); U.bldGrid.add(Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z), 4, b); return { b, P, Q, D, back };
  }
  const view = (me, F, L, far = 20, along = 15) => { const a = F.at(L / 2 + along, 0, far), m = F.at(L / 2, 0, 0); let q = null; for (const r of K.U.roads) if (r.drive && !r.bridge) for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], e = r.pts[i], n = K.U.nearest({ ax: p[0], az: p[1], bx: e[0], bz: e[1] }, a[0], a[2]); if (!q || n.d < q.d) q = { d: n.d, x: n.x, z: n.z }; } me.spot = { x: q.x, z: q.z, face: [m[0], m[2]] }; };
  const sheets = () => ({ p: new K.U.Geo(), g: new K.U.Geo() }), done = ({ p, g }) => W.group.add(p.mesh(K.M.paint), g.mesh(K.M.glass)), leaf = new T.IcosahedronGeometry(1, 1);
  const green = (p, F, s0, s1, y, o) => { const C = K.U.col; F.box(p, s0, s1, y, y + .55, o - .35, o + .35, C('#b9b4a8')); for (let s = s0 + .4; s < s1; s += .95) { const k = Math.sin(s * 7.3 + y); blob(p, leaf, F.at(s, y + .75 + k * .12, o + .1 + k * .1), [.68, .5 + k * .14, .55], C(k > .3 ? '#5d8a3c' : '#426f31')); } };

  window.Landmarks.push({
    name: 'NCC House', spot: { x: 470, z: 1100, face: [449, 1062] },
    claim() { this.b = claim(b => b.name === 'NCC House'); this.b.h = 43; this.b.photo = true; view(this, face([448.8, 1082.3], [449.2, 1043.1]), 39, 20, -24); },
    build() {
      const { U, M } = K, C = U.col, { p, g } = sheets(), white = C('#e4e8ea'), joint = C('#b7bdc1'), dark = C('#26333d'), blue = [.5, .72, .92], R = [[353.9, 1078.1], [448.8, 1082.3], [449.2, 1043.1], [355.5, 1063.9]], H = 43, FL = 3.9;
      R.forEach((a, i) => { const F = face(a, R[(i + 1) % 4]), L = F.L, e = Math.min(6.5, L * .3), n = Math.max(1, Math.round((L - 2 * e) / 8.2)), w = (L - 2 * e) / n; F.rect(p, 0, L, 0, H, 0, white); F.rect(g, e, L - e, .4, 4.3, .05, [.45, .55, .62], 1 / 14); F.box(p, 0, L, 4.3, 4.9, 0, .5, joint);
        const holes = (s0, s1) => { for (let y = 6; y < H - 2; y += FL) for (let s = s0 + 1.5; s < s1 - 1; s += 2.6) F.box(p, s - .55, s + .55, y, y + 1.15, 0, .05, dark); }; holes(0, e); holes(L - e, L); for (let y = 4.9; y < H; y += FL / 2) for (const [s0, s1] of [[0, e], [L - e, L]]) F.box(p, s0, s1, y, y + .05, 0, .03, joint);
        for (let k = 0; k < n; k++) { const s0 = e + k * w, s1 = s0 + w; F.rect(g, s0 + .9, s1 - .9, 5, H - 1.4, .06, blue, 1 / 14); for (let y = 5 + FL; y < H - 2; y += FL) F.box(p, s0 + .9, s1 - .9, y - .12, y + .12, .05, .16, C('#5d7f9b')); F.box(p, s0 - .9, s0 + .9, 4.9, H + (k % 2 ? 0 : 1.2), 0, .75, white); }
        // open frame round the roof
        for (let s = .8; s < L; s += (L - 1.6) / Math.max(1, Math.round(L / 7.5))) F.box(p, s - .5, s + .5, H, H + 5.2, -1.3, -.2, white); F.box(p, -.2, L + .2, H + 5.2, H + 6.4, -4.6, .3, white); F.box(p, 0, L, H, H + 1, -.3, 0, white); });
      U.fill(p, R, [], H, .1, C('#9fa3a3')); p.box(400, 1068, H, H + 4, 16, 6, 1, .04, C('#c9cdcf'));
      const E = face(R[1], R[2]), S = face(R[0], R[1]); for (const [F, s] of [[E, 32], [E, 6], [S, 84]]) { const a = F.at(s, H - 2.2, .9); sign('NCC', a[0], a[1], a[2], F.n[0], F.n[2], 2.5, { color: '#1d3f8f', glow: .5, weight: 800 }); }
      { const c = [438, 1078], st = C('#b9bec2'), y0 = H, y1 = H + 15; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { beam(p, [c[0] + i, y0, c[1] + j], [c[0] + i, y1, c[1] + j], .12, .12, st); for (let y = y0; y < y1; y += 2) { const q = i * j > 0 ? [i, -j] : [-i, j]; beam(p, [c[0] + i, y, c[1] + j], [c[0] + q[0], y + 2, c[1] + q[1]], .07, .07, st); } } }
      done({ p, g });
    }
  });

  window.Landmarks.push({
    name: 'Mouri Tech', spot: { x: 455, z: 1225, face: [432, 1194] },
    claim() { this.b = claim(near(429.8, 1176, 8)); if (!this.b) return; this.b.h = 25; this.b.photo = true; view(this, face([445.6, 1195.2], [448.2, 1159.7]), 35, 12, -48); this.spot.face = [438, 1190]; },
    build() {
      if (!this.b) return; const { U } = K, C = U.col, { p, g } = sheets(), cream = C('#d8c49c'), edge = C('#e6d9bd'), dark = C('#1f2730'), R = [[416.5, 1193], [445.6, 1195.2], [448.2, 1159.7], [419.1, 1157.6]], H = 25;
      R.forEach((a, i) => { const F = face(a, R[(i + 1) % 4]), L = F.L, s0 = i === 0 ? L * .32 : i === 1 ? 0 : L; F.rect(p, 0, L, 0, H, 0, cream); for (let y = 4; y < H - 4; y += 3.5) { F.box(p, 0, s0, y - .1, y + .1, 0, .12, edge); for (let s = 1.6; s < s0 - 1.2; s += i === 0 ? 3.9 : 4.4) { F.box(p, s - .15, s + 2.15, y + .75, y + 2.75, 0, .1, edge); F.rect(g, s, s + 2, y + .9, y + 2.6, .12, [.5, .55, .6], 1 / 14); } }
        if (i < 2) { F.rect(g, s0, L, 3.6, H - 5, .25, [.34, .42, .52], 1 / 14); for (let y = 3.6; y < H - 5; y += 3.6) F.box(p, s0, L, y - .08, y + .08, .2, .34, dark); for (let s = s0; s <= L + .01; s += (L - s0) / 8) F.box(p, s - .05, s + .05, 3.6, H - 5, .2, .34, dark); F.rect(g, s0 + .5, L - .5, .3, 3.3, .1, [.6, .6, .6], 1 / 14); }
        F.box(p, 0, L, H - 5, H - 3.9, -.2, .7, edge); F.box(p, 0, L, H - 1, H, -.2, .7, edge); for (let s = 1; s < L - 2; s += 4.6) F.box(p, s, s + 3.4, H - 3.3, H - 1.5, .02, .1, dark); });
      U.fill(p, R, [], H, .1, C('#a9a498')); const S = face(R[0], R[1]), E = face(R[1], R[2]); for (const [F, s0, s1] of [[S, 9, 27], [E, 3, 21]]) { F.box(p, s0, s1, H + .2, H + 3, -.6, -.3, C('#eef1f4')); for (const s of [s0 + 1, s1 - 1]) F.box(p, s - .1, s + .1, H, H + .4, -.9, -.3, dark); const a = F.at((s0 + s1) / 2, H + 1.6, -.24); sign('MOURI TECH', a[0], a[1], a[2], F.n[0], F.n[2], 1.9, { color: '#1b4f9c', glow: .45, weight: 800 }); }
      done({ p, g });
    }
  });

  window.Landmarks.push({
    name: 'Broadway', spot: { x: 2100, z: 1870, face: [2078, 1871] },
    claim() { const q = this.q = plot([2090, 1881], -.764, -.645, 45, 22, 16.5, 'Broadway'); view(this, face(q.P, q.Q), 45, 14, -24); },
    build() {
      const { U } = K, C = U.col, { p, g } = sheets(), { P, Q, D } = this.q, F = face(P, Q), L = F.L, white = C('#e9e8e2'), slab = C('#d3d1ca'), dark = C('#2b2e30'), end = face([F.at(0, 0, -D)[0], F.at(0, 0, -D)[2]], P), pane = (a, b, y0, y1, o) => { F.box(p, a - .12, b + .12, y0 - .12, y1 + .12, o, o + .08, slab); F.rect(g, a, b, y0, y1, o + .1, [.55, .62, .66], 1 / 14); };
      // three planted terraces step back from the road
      for (const [y0, y1, o] of [[0, 7.8, 0], [7.8, 11.4, -3.6], [11.4, 15, -7.2]]) { F.box(p, y0 ? 12 : 0, L, y0, y1, -D, o, white); F.box(p, 12, L, y1 - .2, y1 + .12, -D, o + .25, slab); if (y0) for (let s = 14; s < L - 3; s += 4.4) pane(s, s + 3.3, y0 + .7, y1 - .8, o); } for (let s = 2; s < L - 3; s += 5) { pane(s, s + 3.8, .3, 3.1, 0); pane(s + .4, s + 3.2, 4.9, 6.6, 0); }
      F.box(p, 0, 12, 7.8, 15, -D, 0, white); F.box(p, 12, 24, 7.8, 11.4, -4, 0, white); for (const s of [3, 7.5]) pane(s, s + 1.8, 9, 10.6, 0), pane(s, s + 1.8, 12.3, 13.8, 0); pane(15, 18, 8.9, 10.5, 0); green(p, F, 24, L - .5, 7.8, -.5); green(p, F, 12.5, L - .5, 11.4, -4.1); green(p, F, 12.5, 23.5, 11.5, -.5);
      // dark roof, a little higher on the road's far side
      { const a = [-.6, L + .6], q = (s, y, o) => F.at(s, y, o), y0 = 15.5, y1 = 17; for (const [A, B, E, G] of [[q(a[0], y0, .6), q(a[1], y0, -6.4), q(a[1], y1, -D - .5), q(a[0], y1, -D - .5)]]) { K.quad(p, A, B, E, G, dark); K.quad(p, G, E, B, A, dark); } for (let s = 1; s < L; s += 7) { const o = -.4 - 7 * s / L; beam(p, q(s, 15, o), q(s, 15.6, o), .14, .14, dark); beam(p, q(s, 15, -D + 1), q(s, 16.9, -D + 1), .14, .14, dark); } }
      for (let s = 3; s < D - 3; s += 6) for (const y of [5, 9, 12.3]) { end.box(p, s, s + 1.7, y, y + 1.5, 0, .08, slab); end.rect(g, s + .1, s + 1.6, y + .1, y + 1.4, .1, [.55, .62, .66], 1 / 14); }
      const put = (f, t, s, y, o, h, c, w = 700, glow = .25) => { const a = f.at(s, y, o); sign(t, a[0], a[1], a[2], f.n[0], f.n[2], h, { color: c, weight: w, glow }); }; end.box(p, D - 11, D - .5, 13.6, 15.3, .05, .2, C('#f4f4f1')); put(end, 'TRANCEFORM', D - 5.7, 14.4, .26, 1.1, '#3d5c48'); F.box(p, 13, 23, 10.6, 11.7, .05, .2, C('#f4f4f1')); put(F, 'HOME AFFAIRS', 18, 11.1, .26, .75, '#5a5d5f');
      F.box(p, 27, 41, 3.3, 4.7, .05, .45, dark); put(F, 'BROADWAY', 34, 3.95, .5, 1.15, '#ff4d5e', 800, .95); W.parkLamps.push([F.at(34, 0, 2)[0], 3, F.at(34, 0, 2)[2]]); for (let s = 20; s < 42; s += 6) { const a = F.at(s, 14.2, -5.4); W.parkLamps.push([a[0], a[1], a[2]]); } W.pubs.push({ name: 'Broadway', x: this.q.b.cx, z: this.q.b.cz, h: 15 }); done({ p, g });
    }
  });

  window.Landmarks.push({
    name: 'Prost', spot: { x: 1985, z: 1775, face: [1965, 1781] },
    claim() { const q = claim(near(1959.9, 1786.7, 6)); this.b = q; if (q) { q.h = 12; q.name = 'Prost'; q.photo = true; view(this, face([1978, 1791.1], [1951.3, 1770.3]), 34, 14, -20); } },
    build() {
      if (!this.b) return; const { U } = K, C = U.col, { p, g } = sheets(), R = [[1978, 1791.1], [1951.3, 1770.3], [1941.8, 1782.4], [1968.5, 1803.2]], blue = C('#2458b8'), deep = C('#183f8c'), white = C('#e6ebf0'), dark = C('#23282e');
      R.forEach((a, i) => { const F = face(a, R[(i + 1) % 4]), L = F.L; F.rect(p, 0, L, 0, 8, 0, blue); F.box(p, -.1, L + .1, 4, 4.25, 0, .25, white); F.box(p, -.1, L + .1, 7.7, 8.9, -.2, .2, blue); F.box(p, -.12, L + .12, 8.15, 8.4, .15, .24, white); for (let s = 1.5; s < L - 2.5; s += 4.3) for (const y of [.5, 4.9]) { F.box(p, s - .12, s + 2.9, y - .1, y + 2.5, 0, .07, deep); F.rect(g, s, s + 2.8, y, y + 2.4, .1, [.5, .58, .66], 1 / 14); } });
      U.fill(p, R, [], 8, .1, C('#8b8f92')); const F = face(R[0], R[1]), D = face(R[1], R[2]).L, u0 = 5, u1 = 29, o0 = -2.2, o1 = -D + 1.5; F.box(p, u0, u1, 8, 11.4, o1, o0, blue); for (let s = u0 + 1; s < u1 - 2; s += 3.4) { F.rect(g, s, s + 2.4, 8.9, 11, o0 + .08, [.5, .6, .68], 1 / 14); F.box(p, s + 1.15, s + 1.25, 8.9, 11, o0 + .05, o0 + .14, deep); }
      { const q = [F.at(u0 - 1, 12.4, o0 + 1.3), F.at(u1 + 1, 12.4, o0 + 1.3), F.at(u1 + 1, 11.5, o1 - .6), F.at(u0 - 1, 11.5, o1 - .6)]; K.quad(p, q[0], q[1], q[2], q[3], dark); K.quad(p, q[3], q[2], q[1], q[0], dark); beam(p, q[0], q[1], .16, .3, dark); for (let s = u0; s <= u1; s += 6) beam(p, F.at(s, 11.3, o0 + .05), F.at(s, 12.35, o0 + 1), .1, .1, dark); }
      F.box(p, 9, 25, 3.1, 4.9, .1, .45, dark); { const a = F.at(17, 3.95, .5); sign('PROST', a[0], a[1], a[2], F.n[0], F.n[2], 1.35, { color: '#ffb52e', glow: .95, weight: 800 }); } for (const s of [8, 17, 26]) { const a = F.at(s, 0, 1.8), b = F.at(s, 0, -.9); W.parkLamps.push([a[0], 3, a[2]], [b[0], 10.6, b[2]]); } W.pubs.push({ name: 'Prost', x: this.b.cx, z: this.b.cz, h: 8 }); done({ p, g });
    }
  });

  // Two more fronts seen from the flyover. No sign on them could be read, so they carry none and are not in the list of places.
  window.Landmarks.push({
    name: 'Glass front with the roof frame, Road 45', hidden: true, spot: { x: 1727, z: 1582, face: [1700, 1565] },
    claim() { const q = this.q = plot([1706, 1574], -.669, -.743, 26, 18, 17, ''); view(this, face(q.P, q.Q), 26, 14, -20); },
    build() {
      const { U } = K, C = U.col, { p, g } = sheets(), { P, Q, D } = this.q, F = face(P, Q), L = F.L, a = F.at(0, 0, -D), E = face([a[0], a[2]], P), white = C('#dfe3e2'), grey = C('#6c7174'), brown = C('#5b3b32'), H = 17, o = [F.at(0, 0, 0), F.at(L, 0, 0), F.at(L, 0, -D), F.at(0, 0, -D)].map(q => [q[0], q[2]]);
      o.forEach((q, i) => { const f = face(q, o[(i + 1) % 4]); f.rect(p, 0, f.L, 0, H - 2, 0, white); for (let y = 2; y < H - 2; y += 2) f.box(p, 0, f.L, y, y + .05, 0, .03, C('#b9bebd')); }); U.fill(p, o, [], H - 2, .1, C('#9ba09f'));
      F.rect(g, 1.2, L - 2, .4, H - 2.4, .12, [.36, .55, .66], 1 / 14); for (let y = 3.6; y < H - 3; y += 3.6) F.box(p, 1.2, L - 2, y - .1, y + .1, .1, .24, C('#2e4350')); for (let s = 1.2; s < L - 1.9; s += 2.6) F.box(p, s - .05, s + .05, .4, H - 2.4, .1, .22, C('#2e4350')); F.box(p, L - 2, L, 0, H + 2, -2, .9, brown); // dark pier at the far end
      for (const [s0, s1, y0, y1] of [[15, 23, 4.2, 4.7], [15, 23, 10.3, 10.8], [15, 15.5, 4.2, 10.8], [22.5, 23, 4.2, 10.8]]) F.box(p, s0, s1, y0, y1, .1, 1.1, white); F.box(p, 0, 1.2, 0, H + 2, -6, .9, white); F.box(p, 0, L, H + 1.3, H + 2, -4.5, .9, grey); for (let s = 3; s < L - 2; s += 3.4) F.box(p, s, s + .25, H - 2, H + 1.3, -4.3, -4, grey);
      E.box(p, D - 7, D + .9, H - 3, H + 2, 0, .25, C('#c5d3d4')); for (let y = H - 2.6; y < H + 1.8; y += .9) for (let s = D - 6.6; s < D + .4; s += 1.1) E.box(p, s, s + .5, y, y + .35, .25, .3, C('#8fb0b3')); done({ p, g });
    }
  });
  window.Landmarks.push({
    name: 'White tiled front, Road 45', hidden: true, spot: { x: 2338, z: 2061, face: [2310, 2052] },
    claim() { const q = this.q = plot([2317, 2058], -.795, -.606, 26, 16, 10, ''); view(this, face(q.P, q.Q), 26, 14, -18); },
    build() {
      const { U } = K, C = U.col, { p, g } = sheets(), { P, Q, D } = this.q, F = face(P, Q), L = F.L, tile = C('#dcdcd4'), joint = C('#a9aaa2'), rust = C('#8a3f28'), dark = C('#2a2f33'), H = 10, o = [F.at(0, 0, 0), F.at(L, 0, 0), F.at(L, 0, -D), F.at(0, 0, -D)].map(q => [q[0], q[2]]);
      o.forEach((q, i) => { const f = face(q, o[(i + 1) % 4]); f.rect(p, 0, f.L, 0, H, 0, tile); for (let y = 1.25; y < H; y += 1.25) f.box(p, 0, f.L, y, y + .05, 0, .03, joint); for (let s = 1.6; s < f.L; s += 1.6) f.box(p, s, s + .05, 0, H, 0, .03, joint); f.box(p, -.15, f.L + .15, H, H + .5, -.3, .15, tile); if (i === 3) { f.rect(g, 3, f.L - 3, 4.6, 8.4, .06, [.35, .42, .48], 1 / 14); f.box(p, 3, f.L - 3, 6.4, 6.6, .05, .14, dark); } }); U.fill(p, o, [], H, .1, C('#9da09b'));
      F.rect(g, 5, L - 1.5, .4, 7.2, .1, [.5, .68, .72], 1 / 14); for (let s = 5; s < L - 1; s += 1.9) F.box(p, s - .05, s + .05, .4, 7.2, .08, .22, C('#8f9a9c')); F.box(p, 5, L - 1.5, 7.2, 8.5, .05, .5, dark); // blank board
      for (const [s, w] of [[2.4, 4.2], [L - 2.2, 3.2]]) for (const y of [H + .5, H + 3.2]) { const h = w / 2; for (const t of [[-h, -.4, h, -.4], [-h, -.4 - w, h, -.4 - w], [-h, -.4, -h, -.4 - w], [h, -.4, h, -.4 - w]]) { beam(p, F.at(s + t[0], y, t[1]), F.at(s + t[2], y, t[3]), .3, .3, rust); if (y < H + 1) beam(p, F.at(s + t[0], y, t[1]), F.at(s + t[0], y + 2.7, t[1]), .3, .3, rust), beam(p, F.at(s + t[2], y, t[3]), F.at(s + t[2], y + 2.7, t[3]), .3, .3, rust); } } green(p, F, 6, L - 5, H + .2, -1.2); done({ p, g });
    }
  });
})();