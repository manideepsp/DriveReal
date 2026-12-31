// NOT LOADED BY THE GAME. This building has been demolished; index.html leaves this file out and a plain unnamed building stands there instead.
// Qualcomm, Mindspace Building 7, as it looked in 2019 to 2021. Photos and measurements: reference/qualcomm/SOURCES.md.
// Grey stone with teal glass bands, blocks of deep square windows beside a recessed entrance, curved glass end, green roof canopy.
(function () {
  'use strict';
  const W = window.World, K = W.landmarkKit, { quad, beam, sign, face } = K;
  const A = [-454.4, 630.1], B = [-386.5, 684.4], C0 = [-364.8, 657], D = [-434.4, 603.7], H = 22.6, BOW = 4;
  const BANDS = [[5.9, 7.7], [10.2, 11.9], [14.2, 15.9], [18.4, 20.1]];
  window.Landmarks.push({
    name: 'Qualcomm (Mindspace Building 7)', spot: { x: -468, z: 655, face: [-424, 654] },
    claim() { const b = K.claim(b => Math.hypot(b.cx + 410, b.cz - 644) < 8 && b.A > 1500); b.name = 'Qualcomm (Mindspace Building 7)'; b.h = H; this.b = b; },
    build() {
      const { U, M } = K, G = () => new U.Geo(), C = U.col, p = G(), gl = G(), st = G(), pan = G(), roof = G(), sheet = G();
      const grey = C('#c3c4c0'), sand = C('#b3a796'), teal = [.42, .85, .84], blue = [.5, .85, 1.25], green = C('#8fae9f'), silver = C('#d3d7d9'), dark = C('#2a3133');
      const F = face(A, B), R = face(C0, D), E = face(B, C0), N = face(D, A), L = F.L, mid = L / 2, REC = 5.8, r0 = mid - REC, r1 = mid + REC;
      const both = (g, a, b, c, d, col, s) => { quad(g, a, b, c, d, col, s); quad(g, d, c, b, a, col, s); };
      const bands = (f, s0, s1, rows, out = 0) => { for (const [y0, y1] of rows) { f.rect(gl, s0, s1, y0, y1, out + .06, teal, 1 / 9, 1 / 9); f.box(p, s0, s1, y0 - .16, y0, out, out + .22, silver); f.box(p, s0, s1, y1, y1 + .16, out, out + .3, silver); const n = Math.max(1, Math.round((s1 - s0) / 1.5)); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; beam(p, f.at(s, y0, out + .1), f.at(s, y1, out + .1), .07, .1, C('#7fa5a3')); } } };
      const strip = (f, s0, s1, y0, y1, out, c) => f.rect(st, s0, s1, y0, y1, out, c, 1 / 5);

      // 1. road front: two wings, each with a block of deep square windows next to the entrance recess
      for (const [a, b] of [[BOW, r0], [r1, L]]) strip(F, a, b, 0, H, 0, grey);
      const block = 9, left = [r0 - block, r0 - .4], right = [r1 + .4, r1 + block];
      bands(F, BOW + 1, left[0], BANDS); bands(F, left[0], r0 - 2.2, [BANDS[3]]); bands(F, right[1], L - 1.2, BANDS); bands(F, r1 + 2.2, right[1], [BANDS[3]]);
      for (const [s0, s1] of [left, right]) {
        const top = 16.8, o = 2, w = 1.9, xs = [0, 1, 2].map(i => s0 + 1 + i * ((s1 - s0 - 2 - w) / 2)), ys = [2.4, 6, 9.6, 13]; // stone front built round the openings, so the windows are really deep
        let y = 0; for (const yy of ys) { strip(F, s0, s1, y, yy, o, sand); let s = s0; for (const x of xs) { strip(F, s, x, yy, yy + 2.2, o, sand); s = x + w; } strip(F, s, s1, yy, yy + 2.2, o, sand); y = yy + 2.2; } strip(F, s0, s1, y, top, o, sand);
        for (const yy of ys) for (const x of xs) { F.rect(gl, x, x + w, yy, yy + 2.2, o - 1, [.3, .5, .5], 1 / 9); quad(p, F.at(x, yy, o), F.at(x + w, yy, o), F.at(x + w, yy, o - 1), F.at(x, yy, o - 1), C('#a19684')); quad(p, F.at(x, yy + 2.2, o - 1), F.at(x + w, yy + 2.2, o - 1), F.at(x + w, yy + 2.2, o), F.at(x, yy + 2.2, o), C('#857b6b')); quad(p, F.at(x, yy, o), F.at(x, yy, o - 1), F.at(x, yy + 2.2, o - 1), F.at(x, yy + 2.2, o), C('#978c7b')); quad(p, F.at(x + w, yy, o - 1), F.at(x + w, yy, o), F.at(x + w, yy + 2.2, o), F.at(x + w, yy + 2.2, o - 1), C('#978c7b')); }
        both(st, F.at(s0, 0, 0), F.at(s0, 0, o), F.at(s0, top, o), F.at(s0, top, 0), sand, 1 / 5); both(st, F.at(s1, 0, o), F.at(s1, 0, 0), F.at(s1, top, 0), F.at(s1, top, o), sand, 1 / 5); both(st, F.at(s0, top, o), F.at(s1, top, o), F.at(s1, top, 0), F.at(s0, top, 0), sand, 1 / 5);
      }
      // recess with its paired small windows, and the timber-lined porch
      { const d = -5; strip(F, r0, r1, 0, H - 1.4, d, C('#aeb2b1')); both(st, F.at(r0, 0, 0), F.at(r0, 0, d), F.at(r0, H, d), F.at(r0, H, 0), grey, 1 / 5); both(st, F.at(r1, 0, d), F.at(r1, 0, 0), F.at(r1, H, 0), F.at(r1, H, d), grey, 1 / 5);
        for (const y of [8.8, 13, 17.2]) for (const s of [r0 + 1.8, r0 + 4.7, r1 - 6, r1 - 3.1]) { F.rect(gl, s, s + 1.3, y, y + 2.1, d + .06, teal, 1 / 9); F.box(p, s - .1, s + 1.4, y - .14, y, d, d + .2, silver); }
        F.rect(gl, r0 + .5, r1 - .5, 0, 4.2, d + .08, [.5, .5, .45], 1 / 9); F.box(p, r0 - .2, r1 + .2, 4.4, 5.1, d, 3.4, C('#8a6a4c')); for (const s of [r0 + .5, r1 - .5]) F.box(p, s - .35, s + .35, 0, 4.4, 2.4, 3.1, C('#8a6a4c')); for (let i = 0; i < 4; i++) { const q = F.at(r0 + 1.8 + i * 2.7, 4.36, 1.4); p.box(q[0], q[2], 4.3, 4.39, .22, .22, F.u[0], F.u[2], [3, 2.4, 1.5]); } }
      { const q = F.at(27.2, 21.4, .35); sign('Qualcomm', q[0], q[1], q[2], F.n[0], F.n[2], 1.8, { color: '#2c4596', font: 'Bahnschrift, "Segoe UI", Arial, sans-serif' }); }

      // 2. curved end towards the roundabout: blue glass between silver piers under a white band
      const n = 16, cv = (v, y, o = 0) => N.at(v * N.L, y, o - BOW * (2 * v - 1) ** 2);
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, w = (g, y0, y1, o, c, k) => { const P = cv(a, 0, o), Q = cv(b, 0, o), l = Math.hypot(Q[0] - P[0], Q[2] - P[2]); g.wall(P[0], P[2], Q[0], Q[2], y0, y1, y0, y1, -(Q[2] - P[2]) / l, (Q[0] - P[0]) / l, i * 2 * k, (i + 1) * 2 * k, y0 * k, y1 * k, c); }; w(gl, 0, H - 2.4, 0, blue, 1 / 9); w(pan, H - 2.4, H, .15, silver, 1 / 4); for (const y of [4.4, 8.7, 13, 17.2]) beam(p, cv(a, y, .08), cv(b, y, .08), .12, .4, C('#90a9b8')); beam(p, cv(a, 0, .05), cv(a, H - 2.4, .05), .07, .1, C('#8ba9bd')); }
      for (let i = 0; i <= 4; i++) { const v = .02 + i * .24; beam(p, cv(v, 0, .3), cv(v, H - 2.4, .3), .55, .55, silver); }
      { const q = cv(.5, H - 1.2, .5); sign('Qualcomm', q[0], q[1], q[2], N.n[0], N.n[2], 1.7, { color: '#2c4596', font: 'Bahnschrift, "Segoe UI", Arial, sans-serif' }); }

      // 3. far end and rear: no photo, so the same plain bands
      strip(E, 0, E.L, 0, H, 0, grey); bands(E, 3, E.L - 3, BANDS); strip(R, 0, R.L - BOW, 0, H, 0, grey); bands(R, 3, R.L - BOW - 3, BANDS);

      // 4. roof, plant and the green canopy on struts along the road front and round the curved end
      const o = []; for (let i = 0; i <= n; i++) { const q = cv(i / n, 0); o.push([q[0], q[2]]); } for (const [s, d] of [[r0, 0], [r0, -5], [r1, -5], [r1, 0]]) { const q = F.at(s, 0, d); o.push([q[0], q[2]]); } o.push(B, C0); U.fill(roof, o, [], H - .5, .1, C('#a9aaa6'));
      for (const [s, d, a, b, h] of [[24, -17, 7, 4, 3], [62, -16, 8, 5, 3.4], [43, -20, 4, 3, 2.4]]) { const q = F.at(s, 0, d); pan.box(q[0], q[2], H - .5, H + h, a, b, F.u[0], F.u[2], C('#c9cbc9')); }
      const path = []; for (let i = 0; i <= n; i++) path.push([cv(i / n, H + .7, -2.6), cv(i / n, H + 1.5, 2.2)]);
      for (let s = BOW + 2; s < L + 1.5; s += 3) path.push([F.at(s, H + .7, -2.6), F.at(s, H + 1.5, 2.4)]); path.push([F.at(L + 1.5, H + .7, -2.6), F.at(L + 1.5, H + 1.5, 2.4)]);
      for (let i = 1; i < path.length; i++) { const [a, b] = path[i - 1], [c, d] = path[i], dn = q => [q[0], q[1] - .22, q[2]]; both(sheet, a, b, d, c, green, .5); both(sheet, dn(a), dn(c), dn(d), dn(b), C('#7d9a8c'), .5); beam(p, b, d, .5, .5, C('#9dbbad')); beam(p, a, c, .2, .3, C('#7d9a8c'));
        const m = [0, 1, 2].map(k => a[k] * .55 + b[k] * .45); if (i % 2) beam(p, [m[0], H - .6, m[2]], [m[0], m[1] - .1, m[2]], .2, .2, silver); }
      { const [a, b] = path[path.length - 1]; beam(p, a, b, .3, .3, green); }

      // 5. boundary fence and hedge on the road side
      for (let s = 2; s < L; s += 2.4) { if (s > r0 - 3 && s < r1 + 3) continue; const a = F.at(s, 0, 7), b = F.at(s + 2.4, 0, 7); if (U.nearRoad(a[0], a[2], .6, true) || U.nearRoad(b[0], b[2], .6, true)) continue; for (const y of [.5, 2]) beam(p, [a[0], y, a[2]], [b[0], y, b[2]], .05, .05, dark); for (let k = 0; k < 8; k++) { const q = F.at(s + k * .3, 0, 7); beam(p, [q[0], 0, q[2]], [q[0], 2.2, q[2]], .035, .035, dark); } U.solid(a[0], a[2], b[0], b[2], 0, 2, 'wall'); }
      for (const d of [6, 15, 24]) for (let s = 4; s < mid + 8; s += 9) { const q = F.at(s, 0, d); U.keep(q[0], q[2], 6); } for (const v of [.2, .5, .8]) for (const d of [6, 15]) { const q = cv(v, 0, d); U.keep(q[0], q[2], 6); }
      W.group.add(p.mesh(M.paint), gl.mesh(M.glass), st.mesh(M.panel), pan.mesh(M.panel), roof.mesh(M.solid), sheet.mesh(M.sheet));
    }
  });
})();
