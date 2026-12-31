// The metro: four stations, the way up on both sides of the road, dividers, footpaths, crossings, and trains to a fixed timetable.
// Track, station positions, crossings and signals come from OpenStreetMap. What is taken from photos and what is guessed is listed in reference/metro/SOURCES.md.
(function () {
  'use strict';
  const T = THREE, W = window.World, L = window.Landmarks, K = W.landmarkKit, { quad, beam, plate, sign, blob, unit, cross } = K, D = window.METRO_DATA, X = window.Metro = { t: 0, people: [], stats: {} };
  let U, M; const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const Y0 = 15.5, PF = 16.6, EDGE = 3.65, B0 = 8.2, B1 = 15.4, P1 = 16.9; // track bed, platform, platform edge from the middle, concourse floor and ceiling, parapet
  window.MAP_DATA.rails.push(['subway', D.rail]); // one stop past the map edge, so trains leave out of sight
  const lines = window.MAP_DATA.rails.filter(r => r[0] === 'subway').map(r => { const p = []; for (let i = 0; i < r[1].length; i += 2) p.push([r[1][i] / 10, r[1][i + 1] / 10]); return p; });

  // ------------------------------------------------------------------ stations. c: middle of the station on the map
  const ST = X.stations = [
    { en: 'HITEC City', te: 'హైటెక్ సిటీ', hi: 'हाईटेक सिटी', ur: 'ہائی ٹیک سٹی', c: [-82, -328], HL: 68, spot: { x: -23, z: -243, face: [-72, -312] } },
    { en: 'Madhapur', te: 'మాధాపూర్', hi: 'माधापुर', ur: 'مادھا پور', c: [1744, 966], HL: 68 },
    { en: 'Durgam Cheruvu', te: 'దుర్గం చెరువు', hi: 'दुर्गम चेरुवु', ur: 'درگم چیروو', c: [379.5, 340], HL: 68 },
    { en: 'Raidurg', te: 'రాయదుర్గం', hi: 'रायदुर्ग', ur: 'رائے درگ', c: [-724, 420.5], HL: 60 }];
  for (const S of ST) { // the straight line that fits both tracks best
    const q = []; for (const p of lines) for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < l; d += 2) { const x = a[0] + (b[0] - a[0]) * d / l - S.c[0], z = a[1] + (b[1] - a[1]) * d / l - S.c[1]; if (Math.hypot(x, z) < S.HL) q.push([x, z]); } }
    let mx = 0, mz = 0, xx = 0, zz = 0, xz = 0; for (const [x, z] of q) { mx += x / q.length; mz += z / q.length; } for (const [x, z] of q) { xx += (x - mx) ** 2; zz += (z - mz) ** 2; xz += (x - mx) * (z - mz); }
    const t = .5 * Math.atan2(2 * xz, xx - zz), u = [Math.cos(t), 0, Math.sin(t)]; if (u[2] > 0) { u[0] *= -1; u[2] *= -1; } const k = -(mx * u[0] + mz * u[2]); S.u = u; S.v = [-u[2], 0, u[0]]; S.O = [S.c[0] + mx + u[0] * k, 0, S.c[1] + mz + u[2] * k];
    S.at = (a, b, y = 0) => [S.O[0] + S.u[0] * a + S.v[0] * b, y, S.O[2] + S.u[2] * a + S.v[2] * b]; S.loc = (x, z) => [(x - S.O[0]) * S.u[0] + (z - S.O[2]) * S.u[2], (x - S.O[0]) * S.v[0] + (z - S.O[2]) * S.v[2]]; S.access = [];
  }
  const near = (x, z, r) => ST.some(S => { const [a, b] = S.loc(x, z); return Math.abs(a) < S.HL + r && Math.abs(b) < 30; });
  X.open = (x, z, nx, nz) => { // no parapet between the two tracks, nor along a platform
    if (ST.some(S => { const [a, b] = S.loc(x, z); return Math.abs(a) < S.HL && Math.abs(b) < 8; })) return true; const px = x + nx * .6, pz = z + nz * .6;
    for (const p of lines) for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; if (Math.min(a[0], b[0]) - 3 > px || Math.max(a[0], b[0]) + 3 < px || Math.min(a[1], b[1]) - 3 > pz || Math.max(a[1], b[1]) + 3 < pz) continue; if (W.nearest({ ax: a[0], az: a[1], bx: b[0], bz: b[1] }, px, pz).d < 2.25) return true; } return false; };
  const inside = (x, z, pad) => U.bldGrid.at(x, z).some(b => !b.skip && b.type !== 'roof' && b.type !== 'train_station' && (U.inPoly(b.o, x, z) || pad && b.o.some((p, i) => { const q = b.o[(i + 1) % b.o.length]; return W.nearest({ ax: p[0], az: p[1], bx: q[0], bz: q[1] }, x, z).d < pad; })));

  function station(S) {
    const { O, u, v, HL, at } = S, HW = 12.3;
      const c = new U.Geo(), p = new U.Geo(), roof = new U.Geo(), cream = U.col('#e9dcc0'), shade = U.col('#cdbfa4'), steel = U.col('#8d959a'), sheet = U.col('#aab1b5'), dark = U.col('#2b2d2f'), red = U.col('#a5322c');
      const Y = [0, 1, 0];
      for (const s of [-1, 1]) { // long sides: concourse openings, projecting ledge, platform parapet
        const ax = [u[0] * -s, 0, u[2] * -s], o = at(0, s * HW), holes = [];
        for (let k = -3; k <= 3; k++) if (k) holes.push([[k * 8.6 - 1.6, B0 + 3], [k * 8.6 + 1.6, B0 + 3], [k * 8.6 + 1.6, B0 + 4.2], [k * 8.6 - 1.6, B0 + 4.2]]); // a few narrow slits
        plate(c, o, ax, Y, [[-HL, B0], [HL, B0], [HL, P1], [-HL, P1]], holes, .5, cream);
        quad(c, at(-HL * -s * -1, s * (HW - 1.2), B0), at(HL * -s * -1, s * (HW - 1.2), B0), at(HL * -s * -1, s * (HW - 1.2), B1), at(-HL * -s * -1, s * (HW - 1.2), B1), dark);
        beam(c, at(-HL, s * (HW + .5), B1 + .1), at(HL, s * (HW + .5), B1 + .1), .9, .35, cream); beam(p, at(-HL, s * (HW + .35), P1 + .1), at(HL, s * (HW + .35), P1 + .1), .5, .22, red);
        for (let a = -HL; a < HL; a += 4) { beam(p, at(a, s * (HW - .1), P1), at(a, s * (HW - .1), P1 + 1.1), .06, .06, steel); } for (const h of [.4, .75, 1.1]) beam(p, at(-HL, s * (HW - .1), P1 + h), at(HL, s * (HW - .1), P1 + h), .05, .05, steel);
        // platform slab beside the track, then the raking half-vault above it
        const e = [at(-HL, s * EDGE, PF), at(HL, s * EDGE, PF), at(HL, s * HW, PF), at(-HL, s * HW, PF)]; quad(c, ...(s > 0 ? e : e.slice().reverse()), shade); quad(c, ...(s > 0 ? e.slice().reverse() : e), U.col('#a39c90')); beam(p, at(-HL, s * (EDGE + .7), PF + .012), at(HL, s * (EDGE + .7), PF + .012), .16, .02, U.col('#e0b52a')); beam(c, at(-HL, s * (EDGE + .1), PF - .3), at(HL, s * (EDGE + .1), PF - .3), .2, .6, shade);
        const n = 9, cv = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [s * (HW + 1.6 - t * (HW - .9)), P1 + 4.5 + 3.4 * Math.sin(t * 1.35)]; });
        for (let i = 0; i < n; i++) { const [b0, y0] = cv[i], [b1, y1] = cv[i + 1], w = [at(-HL + .3, b0, y0), at(HL - .3, b0, y0), at(HL - .3, b1, y1), at(-HL + .3, b1, y1)]; quad(roof, ...(s > 0 ? w.slice().reverse() : w), sheet, .5); quad(roof, ...(s > 0 ? w : w.slice().reverse()), U.col('#4a4b4a'), .5); }
        for (let a = -HL + .3; a <= HL - .3 + .1; a += (2 * HL - .6) / 11) { for (let i = 0; i < n; i++) beam(p, at(a, cv[i][0], cv[i][1] - .25), at(a, cv[i + 1][0], cv[i + 1][1] - .25), .25, .4, steel); beam(p, at(a, s * 11.6, B1 + .9), at(a, s * 11.6, P1 + 2.5), .4, .4, steel); beam(p, at(a, s * 11.6, P1 + 2.5), at(a, cv[2][0], cv[2][1] - .3), .28, .28, steel); beam(p, at(a, s * 11.6, P1 + 2.5), at(a, cv[6][0], cv[6][1] - .3), .28, .28, steel); }
      }
      for (const s of [-1, 1]) { // end walls either side of the viaduct, with the station name
        const ax = [v[0] * s, 0, v[2] * s], o = at(s * HL, 0), wall = m => [[m * 2.9, B0], [m * HW, B0], [m * HW, P1], [m * 4.7, P1], [m * 4.7, 13.7], [m * 2.9, 13.7]], hole = m => [[m * 3.4, B0 + 1.4], [m * 6.5, B0 + 1.4], [m * 6.5, B0 + 3.9], [m * 3.4, B0 + 3.9]], h2 = m => [[m * 7, B0 + 1.4], [m * 11.9, B0 + 1.4], [m * 11.9, B0 + 3.9], [m * 7, B0 + 3.9]];
        const flip = cross(ax, Y); const A = (flip[0] * u[0] * s + flip[2] * u[2] * s > 0) === (s > 0) ? ax : ax.map(q => -q);
        plate(c, o, A, Y, wall(-1), [hole(-1), h2(-1)], .5, cream);
        const sq = []; for (let k = 0; k < 6; k++) if (k !== 3) sq.push([[4 + k * 1.3, B0 + 2.4], [4.7 + k * 1.3, B0 + 2.4], [4.7 + k * 1.3, B0 + 3.1], [4 + k * 1.3, B0 + 3.1]]); plate(c, o, A, Y, wall(1), sq, .5, cream);
        quad(c, ...[[-HW, B0], [HW, B0], [HW, B1], [-HW, B1]].map(q => { const w = add(add(o, A, q[0]), u, -s * 1.4); return [w[0], q[1], w[2]]; }), U.col('#6b5d4c')); quad(c, ...[[HW, B0], [-HW, B0], [-HW, B1], [HW, B1]].map(q => { const w = add(add(o, A, q[0]), u, -s * 1.4); return [w[0], q[1], w[2]]; }), U.col('#6b5d4c'));
        plate(c, add(o, u, s * .3), A, Y, [[-2.95, B0 - .1], [2.95, B0 - .1], [2.95, 14], [-2.95, 14]], [], 1.2, cream); // solid pilaster under the viaduct
        for (const w of [-1, 1]) { for (const h of [.4, .75, 1.1]) beam(p, at(s * (HL - .1), w * 4.7, P1 + h), at(s * (HL - .1), w * HW, P1 + h), .05, .05, steel); for (let b = 4.7; b <= HW; b += 1.5) beam(p, at(s * (HL - .1), w * b, P1), at(s * (HL - .1), w * b, P1 + 1.1), .06, .06, steel); }
        // name in four scripts, with the round emblem above
        const n = [u[0] * s, 0, u[2] * s], R = [n[2], 0, -n[0]], t = add(add(o, A, -7.5), u, s * .3), ink = { color: '#2a2c30' }, put = (text, dx, y, h, f) => sign(text, t[0] + R[0] * dx, B0 + y, t[2] + R[2] * dx, n[0], n[2], h, f ? { ...ink, font: f } : ink);
        put(S.te, -1.6, 5.72, S.te.length > 12 ? .5 : .66, '"Nirmala UI", Gautami, sans-serif'); put(S.hi, -1.6, 5.02, S.hi.length > 12 ? .5 : .62, '"Nirmala UI", Mangal, sans-serif'); put(S.en, 1.6, 5.68, S.en.length > 11 ? .5 : .7); put(S.ur, 1.6, 5, .6);
        const PT = (dx, y, k = .04) => [t[0] + R[0] * dx + n[0] * k, B0 + y, t[2] + R[2] * dx + n[2] * k]; beam(p, PT(0, 4.7), PT(0, 6.05), .06, .05, U.col('#2a2c30'));
        const blue = U.col('#2f4f86'), turn = Math.atan2(n[0], n[2]), logo = (geo, k, col) => blob(p, geo, PT(0, 7.15, k), [1, 1, 1], col, [0, turn, 0]); logo(new T.CircleGeometry(.62, 24), .02, U.col('#e6e8ea')); logo(new T.TorusGeometry(.56, .09, 6, 24), .05, blue); for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * Math.PI * 2 / 3; beam(p, PT(0, 7.15, .06), PT(Math.cos(a) * .55, 7.15 + Math.sin(a) * .55, .06), .12, .05, blue); }
      }
      const under = [at(-HL, -HW, B0), at(HL, -HW, B0), at(HL, HW, B0), at(-HL, HW, B0)]; quad(c, ...under, U.col('#4a443b')); // dark underside
      for (let a = -HL + 4; a < HL; a += 11) { beam(c, at(a, -HW + .3, B0 - .25), at(a, HW - .3, B0 - .25), 1, .5, U.col('#5d564a')); for (const m of [-1, 1]) beam(c, at(a, m * (HW - .3), B0 - .3), at(a, 0, B0 - 1.1), 1, .7, U.col('#5d564a')); } // ribs deepen towards the middle
      for (let a = -HL + 9; a < HL; a += 16.6) for (const da of [0, 3, -3, 6, -6]) { const w = at(a + da, 0); if (U.pier(c, w[0], w[2], B0 - .7, 1.2, 1.1, u[0], u[2]) || U.medianPier(c, w[0], w[2], B0 - .7, 1.1, .8, 9)) break; }
    access(S, c, p, roof, { cream, shade, steel, sheet, dark, HW });
    W.group.add(c.mesh(M.concrete), p.mesh(M.paint), roof.mesh(M.sheet));
  }

  // Covered stairs, an escalator and a lift on each side of the road, joined to the concourse by a bridge
  function access(S, c, p, roof, { cream, shade, steel, sheet, dark, HW }) {
    const { u, v, at, HL } = S, y0 = B0 + .6, N = 24, step = .95, white = U.col('#dfe2e2'), glassy = U.col('#7f98a3'), blue = U.col('#2f4f86');
    for (const s of [-1, 1]) {
      const all = []; for (const hw of [2.35, 1.45, 1.2]) for (let b = HW + hw + .5; b < 38; b += hw < 2 ? .3 : .8) for (let a = -HL + 8; a <= HL - 8; a += 4) for (const d of [-1, 1]) {
        if (Math.abs(a + d * 24) > HL + 34) continue; let ok = true;
        for (let k = -6; k <= 25 && ok; k += 1.5) for (const e of [-hw - .1, 0, hw + .1]) { const w = at(a + d * k, s * b + e); if (U.nearRoad(w[0], w[2], hw < 1.4 ? .15 : .45, true) || inside(w[0], w[2], hw < 1.4 ? .08 : .3) || W.solidAt(w[0], w[2]).some(q => W.nearest(q, w[0], w[2]).d < (q.r || 0) + .4)) { ok = false; break; } }
        for (let e = HW; e < b && ok; e += 1.5) { const w = at(a - d * 1.5, s * e); if (inside(w[0], w[2], hw < 1.4 ? .1 : 1.4)) ok = false; if (hw < 1.4) for (const k of [0, 3]) { const m = at(a - d * k, s * e); if (inside(m[0], m[2], .05)) ok = false; } } if (ok) all.push({ a, b: s * b, d, hw, q: b + Math.abs(a) * .04 + (hw < 2 ? 14 : 0) }); }
      all.sort((m, n) => m.q - n.q); const got = []; for (const f of all) if (got.length < 2 && got.every(g => Math.abs(g.a + g.d * 9 - f.a - f.d * 9) > 36 || Math.abs(g.b - f.b) > 6)) got.push(f);
      if (!got.length) folded(S, s, c, p, roof, { cream, shade, steel, sheet, dark, HW, y0, blue });
      for (const f of got) {
        const { a, b, d, hw } = f, wide = hw > 2, sb = b + (wide ? .95 : 0) * s, sw = wide ? 1.25 : hw - .1, eb = b - 1.5 * s, A = k => a + d * k, box = (g, k, bb, h0, h1, hk, hb, col) => { const w = at(A(k), bb); g.box(w[0], w[2], h0, h1, hk, hb, u[0], u[2], col); };
        const slab = (k0, k1, b0, b1, y, col) => beam(c, at(A((k0 + k1) / 2), b0, y - .25), at(A((k0 + k1) / 2), b1, y - .25), Math.abs(k1 - k0), .5, col);
        slab(-3, .2, b - hw * s, b + hw * s, y0, shade); slab(-3, 0, s * (HW - .4), b - hw * s, y0, cream); // landing and bridge
        for (const k of [-3, 0]) { for (const h of [.45, .8, 1.1]) beam(p, at(A(k), s * HW, y0 + h), at(A(k), b - hw * s, y0 + h), .05, .05, steel); for (let e = HW; e < Math.abs(b) - hw; e += 1.5) beam(p, at(A(k), s * e, y0), at(A(k), s * e, y0 + 1.1), .06, .06, steel); }
        { const e = [at(A(-3.3), s * HW, y0 + 3), at(A(.3), s * HW, y0 + 3), at(A(.3), b + hw * s, y0 + 3), at(A(-3.3), b + hw * s, y0 + 3)]; quad(roof, ...e, sheet, .5); quad(roof, ...e.slice().reverse(), sheet, .5); for (const k of [-3, 0]) for (const e2 of [HW + .4, Math.abs(b) - hw]) beam(p, at(A(k), s * e2, y0), at(A(k), s * e2, y0 + 3), .12, .12, steel); }
        for (let k = 0; k < N; k++) { const y = y0 * (1 - k / N); box(c, .5 + k * step, sb, Math.max(0, y - .75), y, step / 2 + .02, sw, shade); }
        const run = N * step + .5, rail = (bb, h, w = .06) => beam(p, at(A(.3), bb, y0 + h), at(A(run), bb, h), w, w, steel);
        for (const e of [-sw, sw]) { rail(sb + e, 1); rail(sb + e, .55); for (let k = 0; k <= N; k += 3) { const y = y0 * (1 - k / N); beam(p, at(A(.4 + k * step), sb + e, y), at(A(.4 + k * step), sb + e, y + (k % 6 ? 1 : 3.2)), .09, .09, steel); } }
        if (wide) { // escalator: dark steps between bright skirts and black handrails, with a comb plate at each end
          beam(c, at(A(.2), eb, y0 - .3), at(A(run), eb, -.3), 1.5, .6, shade); beam(p, at(A(.2), eb, y0 + .04), at(A(run), eb, .04), .9, .08, U.col('#33383b')); for (let k = 0; k < 44; k++) { const t = k / 44; beam(p, at(A(.2 + (run - .2) * t), eb - .45, y0 * (1 - t) + .1), at(A(.2 + (run - .2) * t), eb + .45, y0 * (1 - t) + .1), .05, .04, U.col('#c9a53a')); }
          for (const e of [-.62, .62]) { beam(p, at(A(-.4), eb + e, y0 + .5), at(A(run + .6), eb + e, .5), .07, .85, U.col('#b9bfc1')); beam(p, at(A(-.6), eb + e, y0 + .98), at(A(run + .8), eb + e, .98), .12, .09, dark); } box(p, run + .6, eb, 0, .05, .7, .75, steel);
        }
        for (let k = 0; k < 4; k++) { const yy = y0 * (1 - k / 4) + 3, x0 = -1.4 + k * 6; for (let i = 0; i < 6; i++) { const q = j => [x0 + j * 1.25, yy + .9 * Math.sin(j / 6 * Math.PI) - j * .18], [m, ym] = q(i), [m1, y1] = q(i + 1), w = [at(A(m), b - hw - .5, ym), at(A(m1), b - hw - .5, y1), at(A(m1), b + hw + .5, y1), at(A(m), b + hw + .5, ym)]; quad(roof, ...w, sheet, .5); quad(roof, ...w.slice().reverse(), sheet, .5); } } // stepped vaults over both
        box(c, -4.5, b, 0, y0 + 4, 1.35, 1.35, cream); box(c, -4.5, b, y0 + 4, y0 + 4.25, 1.55, 1.55, shade); for (const [k, g] of [[-5.87, 1], [-3.13, 0]]) for (const h of g ? [0] : [y0]) { box(p, k, b, h + .05, h + 2.25, .03, .62, U.col('#aeb5b8')); box(p, k, b, h + .05, h + 2.25, .04, .02, dark); box(p, k, b + .95, h + 1, h + 1.25, .04, .09, dark); } // lift shaft with doors at the street and at the bridge
        for (const e of [-1.37, 1.37]) { box(p, -4.5, b + e, 1, y0 + 3.2, .7, .03, glassy); } { const n = [u[0] * -d, 0, u[2] * -d], w = at(A(-5.9), b, 2.75); sign('LIFT', w[0], w[1], w[2], n[0], n[2], .34, { bg: '#2f4f86', color: '#ffffff' }); }
        { const n = [u[0] * d, 0, u[2] * d], w = at(A(run + 1), b, 3.35); for (const e of [-hw, hw]) beam(p, at(A(run + .9), b + e, 0), at(A(run + .9), b + e, 3.8), .14, .14, steel); beam(p, at(A(run + .9), b - hw, 3.35), at(A(run + .9), b + hw, 3.35), .1, .85, blue); sign(S.en + ' Metro', w[0], w[1], w[2], n[0], n[2], S.en.length > 11 ? .36 : .44, { color: '#ffffff' }); }
        const q = [at(A(-5.9), b - hw), at(A(-5.9), b + hw), at(A(run - 3.4), b + hw), at(A(run - 3.4), b - hw)]; q.forEach((w, i) => { const e = q[(i + 1) % 4]; U.solid(w[0], w[2], e[0], e[2], 0, 9, 'wall'); }); for (const k of [-2.6, 7, 14]) for (const e of [-hw + .3, hw - .3]) box(c, k, b + e, 0, y0 * (1 - Math.max(0, k) / N / step) - .5, .22, .22, cream);
        for (const k of [-5, 4, 13, 22]) { const w = at(A(k), b); U.keep(w[0], w[2], 7); } S.access.push({ s, wide, way: [at(A(run + 3), sb), at(A(run), sb), at(A(.3), sb, y0), at(A(-1.5), sb, y0), at(A(-1.5), s * (HW - 1), y0)], lift: true });
      }
    }
  }

  // Where there is no room for a straight stair: two flights back to back, with the lift beside them
  function folded(S, s, c, p, roof, { cream, shade, steel, sheet, dark, HW, y0, blue }) {
    const { u, at, HL } = S, hw = 1.75, R = 7.6; let f = null; for (let b = HW + hw + .5; b < 40; b += .2) for (let a = -HL + 4; a <= HL - 4; a += 1) for (const d of [-1, 1]) { const q = b + Math.abs(a) * .02; if (f && q >= f.q) continue; let ok = true; for (let k = -5.8; k <= 9.4 && ok; k += .95) for (const e of [-hw - .1, 0, hw + .1]) { const w = at(a + d * k, s * b + e); if (U.nearRoad(w[0], w[2], .2, true) || inside(w[0], w[2], .1) || W.solidAt(w[0], w[2]).some(q => W.nearest(q, w[0], w[2]).d < (q.r || 0) + .15)) { ok = false; break; } } for (let e = HW; e < b && ok; e += 1) for (const k of [-3, 0]) { const w = at(a + d * k, s * e); if (inside(w[0], w[2], .05)) ok = false; } if (ok) f = { a, b: s * b, d, q }; }
    if (!f) return; const { a, b, d } = f, A = k => a + d * k, m = y0 / 2, bA = b + .88 * s, bB = b - .88 * s, box = (g, k, bb, h0, h1, hk, hb, col) => { const w = at(A(k), bb); g.box(w[0], w[2], h0, h1, hk, hb, u[0], u[2], col); }, slab = (k0, k1, b0, b1, y, col) => beam(c, at(A((k0 + k1) / 2), b0, y - .2), at(A((k0 + k1) / 2), b1, y - .2), Math.abs(k1 - k0), .4, col);
    slab(-3, .1, b - hw * s, b + hw * s, y0, shade); slab(-3, 0, s * (HW - .4), b - hw * s, y0, cream); slab(R, R + 1.6, b - hw * s, b + hw * s, m, shade);
    for (let k = 0; k < 14; k++) { const t = (k + .5) / 14 * R, y = y0 - m * k / 14, y2 = m * (k + 1) / 14; box(c, t, bA, y - .55, y, R / 28 + .02, .82, shade); box(c, t, bB, Math.max(0, y2 - .55), y2, R / 28 + .02, .82, shade); }
    for (const [bb, h0, h1] of [[bA + .84 * s, y0, m], [bA - .82 * s, y0, m], [bB - .84 * s, 0, m]]) { for (const h of [.55, 1]) beam(p, at(A(0), bb, h0 + h), at(A(R), bb, h1 + h), .06, .06, steel); for (let k = 0; k <= 4; k++) { const y = h0 + (h1 - h0) * k / 4; beam(p, at(A(R * k / 4), bb, y), at(A(R * k / 4), bb, y + 1), .07, .07, steel); } }
    for (const k of [-3, 0]) { for (const h of [.45, .8, 1.1]) beam(p, at(A(k), s * HW, y0 + h), at(A(k), b - hw * s, y0 + h), .05, .05, steel); } for (const h of [.55, 1.05]) beam(p, at(A(R + 1.55), b - hw, m + h), at(A(R + 1.55), b + hw, m + h), .06, .06, steel);
    for (const [k, h] of [[-2.8, 0], [.1, 0], [R + 1.4, 0]]) for (const e of [-hw + .15, hw - .15]) { box(c, k, b + e, 0, (k > 1 ? m : y0) - .4, .16, .16, cream); beam(p, at(A(k), b + e, k > 1 ? m : y0), at(A(k), b + e, y0 + 3), .1, .1, steel); } { const e = [at(A(-3.2), s * HW, y0 + 3), at(A(R + 1.8), s * HW, y0 + 3), at(A(R + 1.8), b + (hw + .3) * s, y0 + 3), at(A(-3.2), b + (hw + .3) * s, y0 + 3)], n = [at(A(-3.2), b - (hw + .3) * s, y0 + 3), at(A(R + 1.8), b - (hw + .3) * s, y0 + 3), e[2], e[3]]; for (const q of [n, [e[0], at(A(.2), s * HW, y0 + 3), at(A(.2), b - (hw + .3) * s, y0 + 3), n[0]]]) { quad(roof, ...q, sheet, .5); quad(roof, ...q.slice().reverse(), sheet, .5); } }
    box(c, -4.4, b, 0, y0 + 4, 1.3, 1.3, cream); box(c, -4.4, b, y0 + 4, y0 + 4.25, 1.5, 1.5, shade); { const w = at(A(-4.4), b - 1.32 * s); p.box(w[0], w[2], .05, 2.25, .62, .03, u[0], u[2], U.col('#aeb5b8')); p.box(w[0], w[2], .05, 2.25, .02, .04, u[0], u[2], dark); box(p, -3.08, b, y0 + .05, y0 + 2.2, .03, .62, U.col('#aeb5b8')); const n = [-S.v[0] * s, 0, -S.v[2] * s], t = at(A(-4.4), b - 1.36 * s, 2.75); sign('LIFT', t[0], t[1], t[2], n[0], n[2], .34, { bg: '#2f4f86', color: '#ffffff' }); const g = at(A(4.4), b - (hw + .1) * s, m + 2.2), g0 = at(A(1.4), b - (hw + .02) * s, m + 2.2), g1 = at(A(7.4), b - (hw + .02) * s, m + 2.2); beam(p, g0, g1, .08, .85, blue); sign(S.en + ' Metro', g[0], g[1], g[2], n[0], n[2], .42, { color: '#ffffff' }); }
    const q = [at(A(-5.7), b - hw), at(A(-5.7), b + hw), at(A(R + 1.6), b + hw), at(A(R + 1.6), b - hw)]; q.forEach((w, i) => { const e = q[(i + 1) % 4]; U.solid(w[0], w[2], e[0], e[2], 0, 9, 'wall'); }); for (const k of [-4, 3, 8]) { const w = at(A(k), b); U.keep(w[0], w[2], 6); }
    S.access.push({ s, wide: false, folded: true, narrow: .4, way: [at(A(-1.6), b - (hw + .5) * s), at(A(-.7), bB), at(A(0), bB), at(A(R), bB, m), at(A(R + .8), bB, m), at(A(R + .8), bA, m), at(A(R), bA, m), at(A(0), bA, y0), at(A(-1.5), bA, y0), at(A(-1.5), s * (HW - 1), y0)] });
  }

  // ------------------------------------------------------------------ the street around the line: dividers, footpaths with guard rails, crossings
  function tiled() { const m = new Map(); return { at(x, z) { const k = Math.round(x / 240) + ',' + Math.round(z / 240); let g = m.get(k); if (!g) m.set(k, g = new U.Geo()); return g; }, done(mat, order, cast) { for (const g of m.values()) { const q = g.mesh(mat, order); q.castShadow = !!cast; W.group.add(q); } return m.size; } }; }
  function street() {
    const g = tiled(), pv = tiled(), blk = U.col('#23262a'), wht = U.col('#dedfd9'), con = U.col('#b4b1a8'), soil = U.col('#6a5238'), leaf = [U.col('#4f7a38'), U.col('#5f8a40'), U.col('#44692f')], pave = U.col('#a9a49a'), rail = U.col('#c9ccc8'), st = X.stats; st.divider = st.path = 0;
    const byRail = (x, z, r) => lines.some(p => p.some((b, i) => i && W.nearest({ ax: p[i - 1][0], az: p[i - 1][1], bx: b[0], bz: b[1] }, x, z).d < r)), done = new Set();
    for (const r of U.roads) if (r.one && r.rank === 6 && !r.bridge && !r.tunnel) for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1], b = r.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
      for (let d = 1; d < l; d += 2) { const x = a[0] + ux * d, z = a[1] + uz * d; if (Math.abs(x) > 1960 || Math.abs(z) > 1800 || !byRail(x, z, 16)) continue; let o = null;
        for (const q of U.roadGrid.at(x - uz * r.hw, z + ux * r.hw)) { if (!q.r.one || q.r.bridge || q.r.rank !== 6 || q.r === r) continue; const k = Math.hypot(q.bx - q.ax, q.bz - q.az) || 1; if (((q.bx - q.ax) * ux + (q.bz - q.az) * uz) / k > -.8) continue; const n = W.nearest(q, x, z); if (n.d < 19 && (n.x - x) * -uz + (n.z - z) * ux > 0 && (!o || n.d < o.d)) o = { d: n.d, x: n.x, z: n.z, hw: q.hw }; }
        if (o) { const gap = o.d - r.hw - o.hw, t = (r.hw + gap / 2) / o.d, mx = x + (o.x - x) * t, mz = z + (o.z - z) * t, k = Math.round(mx / 1.6) + ',' + Math.round(mz / 1.6); let clear = 0; // midway between the two directions
          if (gap > (near(x, z, 60) ? -4.6 : -1.6) && (clear = Math.min(9, ...[-1.2, 0, 1.2].flatMap(e => U.roadGrid.at(mx + ux * e, mz + uz * e).filter(q => !q.r.bridge && q.r.rank >= 5).map(q => W.nearest(q, mx + ux * e, mz + uz * e).d - q.hw)))) > (near(x, z, 60) ? -2.4 : -.8) && !done.has(k) && !U.roadGrid.at(mx, mz).some(q => !q.r.bridge && q.r.rank !== 6 && W.nearest(q, mx, mz).d < q.hw + 5) && !D.crossings.some(q => Math.hypot(q[0] / 10 - mx, q[1] / 10 - mz) < 4) && !U.roadGrid.at(mx, mz).some(q => q.r.rank === 6 && !q.r.bridge && Math.abs((q.bx - q.ax) * ux + (q.bz - q.az) * uz) / (Math.hypot(q.bx - q.ax, q.bz - q.az) || 1) < .8 && W.nearest(q, mx, mz).d < q.hw + 6)) {
            done.add(k); st.divider += 2; const w = clamp(Math.min(gap / 2 - .15, clear + .1), .2, 1.5), G = g.at(mx, mz), col = Math.floor(st.divider / 2) % 2 ? blk : wht;
            G.box(mx, mz, 0, .38, 1.02, w, ux, uz, col); if (w > .55) { G.box(mx, mz, .38, .7, 1.02, w - .12, ux, uz, con); G.box(mx, mz, .7, .72, 1.02, w - .25, ux, uz, soil); const c = leaf[(st.divider >> 1) % 3], h = .45 + (st.divider * 7 % 5) * .08; blob(G, new T.IcosahedronGeometry(.62, 0), [mx, .72 + h * .5, mz], [1.25, h * 1.3, Math.min(1, w)], c, [0, Math.atan2(-uz, ux), 0]); } else G.box(mx, mz, .38, .85, 1.02, .14, ux, uz, con);
            U.solid(mx - ux, mz - uz, mx + ux, mz + uz, 0, w > .55 ? 1.1 : .85, 'divider').r = w; } }
        // raised footpath with a guard rail, near the stations
        if (near(x, z, 90)) { const e = r.hw + .35, px = x + uz * (e + 1.15), pz = z - ux * (e + 1.15); if (!U.nearRoad(px, pz, 1.3, true) && !inside(px, pz, 1.2) && !W.solidAt(px, pz).some(q => W.nearest(q, px, pz).d < (q.r || 0) + 1.2)) {
          st.path += 2; pv.at(px, pz).box(px, pz, 0, .1, 1.02, 1.15, ux, uz, pave); const kx = x + uz * (e - .1), kz = z - ux * (e - .1), G = g.at(kx, kz); G.box(kx, kz, 0, .16, 1.02, .1, ux, uz, Math.floor(st.path / 2) % 2 ? blk : wht); const door = ST.some(S => S.access.some(q => Math.hypot(q.way[0][0] - px, q.way[0][2] - pz) < 7));
          if (!door && st.path % 40 > 5) { const hx = x + uz * (e + .15), hz = z - ux * (e + .15); for (const h of [.5, 1]) G.box(hx, hz, h, h + .06, 1.02, .03, ux, uz, rail); for (const m of [-.75, -.25, .25, .75]) G.box(hx + ux * m, hz + uz * m, .1, 1, .02, .02, ux, uz, rail); U.solid(hx - ux, hz - uz, hx + ux, hz + uz, 0, 1.05, 'rail'); } } }
      } }
    const z = new U.Geo(); X.zebra = []; for (const q of D.crossings) { const x0 = q[0] / 10, z0 = q[1] / 10; let b = null; for (const s of U.roadGrid.at(x0, z0)) if (!s.r.bridge && s.r.rank >= 2) { const n = W.nearest(s, x0, z0); if (n.d < 9 && (!b || n.d < b.d)) b = { d: n.d, x: n.x, z: n.z, s }; } if (!b) continue;
      const l = Math.hypot(b.s.bx - b.s.ax, b.s.bz - b.s.az) || 1, ux = (b.s.bx - b.s.ax) / l, uz = (b.s.bz - b.s.az) / l, hw = b.s.hw; for (let o = -hw + .5; o < hw - .3; o += 1) { const P = (a, e) => [b.x + ux * a - uz * (o + e), 0, b.z + uz * a + ux * (o + e)], w = [P(-1.5, 0), P(1.5, 0), P(1.5, .5), P(-1.5, .5)]; z.up(...w[0], ...w[1], ...w[2], 1, wht); z.up(...w[0], ...w[2], ...w[3], 1, wht); }
      X.zebra.push({ x: b.x, z: b.z, ux, uz, hw }); }
    W.group.add(z.mesh(M.mark, 141)); g.done(M.paint, undefined, false); pv.done(M.concrete, undefined, false); st.zebra = X.zebra.length;
  }

  // ------------------------------------------------------------------ track: chain the mapped pieces, one point a metre
  function smooth(p, w = 9) { const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const n = Math.floor(cum[cum.length - 1]), o = []; for (let i = 0, k = 1; i <= n; i++) { while (k < p.length - 1 && cum[k] < i) k++; const t = clamp((i - cum[k - 1]) / (cum[k] - cum[k - 1] || 1), 0, 1); o.push([p[k - 1][0] + (p[k][0] - p[k - 1][0]) * t, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * t]); } return o.map((q, i) => { const m = Math.min(w, i, o.length - 1 - i); let x = 0, z = 0; for (let j = i - m; j <= i + m; j++) { x += o[j][0]; z += o[j][1]; } return [x / (2 * m + 1), z / (2 * m + 1)]; }); }
  const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .15, last = p => p[p.length - 1];
  const LEN = 66, VMAX = 14.5, TA = 21, HEAD = X.headway = 180, DWELL = 25, TURN = 60; // three cars; top speed 52 km/h; one train every three minutes each way
  let RUN = [];
  function tracks() {
    const chain = s => { const o = s.slice(); for (let g = 0; g < 30; g++) { const n = lines.find(p => p !== s && same(p[0], last(o))); if (!n) break; o.push(...n.slice(1)); } return o; };
    const full = lines.filter(p => !lines.some(q => q !== p && same(last(q), p[0]))).map(chain).filter(p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l > 2000; });
    const R = ST[3], toR = p => Math.hypot(p[0] - R.O[0], p[1] - R.O[2]), inb = full.find(p => toR(last(p)) < 200), out0 = full.find(p => toR(p[0]) < 200), cutAt = p => { const k = p.findIndex(q => q[0] > 3150); return k > 0 ? p.slice(0, k + 1) : p; }, out = cutAt(out0), x1 = lines.find(p => p.length === 2 && Math.hypot(p[0][0] + 724.2, p[0][1] - 277.5) < 1), x2 = lines.find(p => p.length === 2 && Math.hypot(p[0][0] + 729.6, p[0][1] - 210.5) < 1);
    const idx = (p, q) => { let b = 0, d = 1e9; p.forEach((m, i) => { const k = Math.hypot(m[0] - q[0], m[1] - q[1]); if (k < d) { d = k; b = i; } }); return b; }, I = smooth(inb, 0), Q = smooth(out, 0), sI = idx(I, [R.O[0], R.O[2]]), sQ = idx(Q, [R.O[0], R.O[2]]);
    const viaE = smooth([...I.slice(0, idx(I, x1[0]) + 1), ...Q.slice(sQ, idx(Q, x1[1]) + 1).reverse()]), outE = smooth(Q.slice(sQ)), inW = smooth(I.slice(0, sI + 1)), outW = smooth([...I.slice(idx(I, x2[1]), sI + 1).reverse(), ...Q.slice(idx(Q, x2[0]))]);
    const leg = (p, order) => { const n = p.length - 1, s = order.map(k => idx(p, [ST[k].O[0], ST[k].O[2]])); return { p, n, s }; };
    RUN = [{ in: leg(viaE, [1, 2, 0]), out: leg(outE, [0, 2, 1]), side: 0 }, { in: leg(inW, [1, 2, 0]), out: leg(outW, [0, 2, 1]), side: 1 }];
    for (const r of RUN) { r.a = plan(r.in, 0, true, 0); r.turn = r.a.end; r.b = plan(r.out, r.turn + TURN, false); r.end = r.b.end; }
    X.stats.run = Math.round(RUN[0].end); X.RUN = RUN;
  }
  // Timetable of one leg: moves with an even pull-away and an even stop, and waits in between
  const hop = d => { const v = Math.min(VMAX, d / TA); return { d, v, T: v < VMAX ? 2 * TA : 2 * TA + (d - VMAX * TA) / VMAX }; };
  const ease = u => u * u * u - u * u * u * u / 2; // distance covered while speed follows a smooth S from 0 to 1
  function hopAt(h, t) { if (t <= 0) return [0, 0]; if (t >= h.T) return [h.d, 0]; const S = u => u * u * (3 - 2 * u); if (t < TA) return [h.v * TA * ease(t / TA), h.v * S(t / TA)]; if (t > h.T - TA) { const k = (h.T - t) / TA; return [h.d - h.v * TA * ease(k), h.v * S(k)]; } return [h.v * TA / 2 + h.v * (t - TA), h.v]; }
  function plan(l, t0, inbound) { const s = l.s, o = [], E = l.n; let t = t0, at = 0; const stops = [...s, E]; stops.forEach((q, i) => { const h = hop(q - at); o.push({ t0: t, h, from: at }); t += h.T; at = q; if (i < s.length) { o.push({ t0: t, hold: inbound ? [1, 2, 0][i] : [0, 2, 1][i], T: DWELL, from: q }); t += DWELL; } }); return { list: o, end: t, l }; }
  function state(r, t) { // where a train is, t seconds into its run
    const turn = t >= r.turn && t < r.turn + TURN; if (turn) return { l: r.in, s: r.in.n, v: 0, hold: 3, ht: t - r.turn, HT: TURN, dir: 1, inb: true }; const out = t >= r.turn, pl = out ? r.b : r.a; let e = pl.list[0]; for (const q of pl.list) if (q.t0 <= t) e = q; const k = t - e.t0;
    if (e.hold !== undefined) return { l: pl.l, s: e.from, v: 0, hold: e.hold, ht: k, HT: e.T, inb: !out }; const [d, v] = hopAt(e.h, k); return { l: pl.l, s: e.from + d, v, inb: !out };
  }
  X.trains = t => { const o = [], n0 = Math.floor(t / HEAD); for (let n = n0; n > n0 - 12; n--) { const m = ((n % 2) + 2) % 2, r = RUN[m], q = t - n * HEAD; if (q < 0 || q > r.end) continue; const s = state(r, q); s.n = n; s.side = m; s.open = s.hold === undefined ? 0 : clamp(Math.min(s.ht - 1.5, s.HT - 3 - s.ht) / 1.6, 0, 1); o.push(s); } return o; };
  X.next = (S, t = X.t) => { const i = ST.indexOf(S); let b = [1e9, 1e9]; for (let d = 0; d < HEAD * 2 + 5; d += 1) for (const s of X.trains(t + d)) if (s.hold === i && s.open > 0) { const k = s.inb && i !== 3 ? 0 : 1; b[k] = Math.min(b[k], d); } return b; }; // seconds to the next train towards Raidurg and away from it
  const along = (l, s) => { const p = l.p, f = clamp(s, 0, l.n), i = Math.min(l.n - 1, Math.floor(f)), t = f - i, a = p[i], b = p[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ex = s - f; return [a[0] + (b[0] - a[0]) * t + (b[0] - a[0]) / d * ex, a[1] + (b[1] - a[1]) * t + (b[1] - a[1]) / d * ex]; };
  X.along = along;
  X.lights = () => { const l = []; for (const S of ST) for (let a = -S.HL + 6; a < S.HL; a += 13) for (const b of [-7, 7]) { const w = S.at(a, b); l.push([w[0], 5.2, w[2], 13, 1, .92, .78, .8]); } return l; }; // under each station

  // ------------------------------------------------------------------ train models: plain steel cars with a blue band, no operator marks
  const CAR = 21.4, GAP = 22, HWID = 1.45, FL = PF, DOORS = [-7.6, -2.55, 2.55, 7.6]; let cars = [], leaves, dim, lamps;
  function models() {
    const C = U.col, steel = C('#c3c9cc'), blue = C('#1f55a0'), glass = C('#1d262c'), roofC = C('#8f979b'), under = C('#2f3336'), mat = window.Air.flag(new T.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .35 }), 'AIR_TRAIN'), H = CAR / 2;
    const make = cab => { const g = new U.Geo(), b = (x, z, y0, y1, hx, hz, c) => g.box(x, z, y0, y1, hx, hz, 1, 0, c), y = FL; b(0, 0, y - .25, y + 2.55, HWID, H - (cab ? .9 : 0) , steel); for (const s of [-1, 1]) { beam(g, [s * (HWID - .28), y + 2.55, -H + (cab ? .9 : 0)], [s * (HWID - .28), y + 2.55, H - (cab ? .9 : 0)], .56, .5, roofC); b(s * (HWID + .005), 0, y + .32, y + .62, .012, H - .95, blue); b(s * (HWID + .005), 0, y + 2.25, y + 2.42, .012, H - .95, blue);
        for (const z of [-10, -5.07, 0, 5.07, 10]) if (!(cab && z === 10)) b(s * (HWID + .008), z, y + .95, y + 1.95, .012, Math.abs(z) > 9 ? .5 : 1.35, glass); for (const z of DOORS) { b(s * (HWID + .012), z, y + .02, y + 2.1, .012, .72, C('#aab2b6')); for (const e of [-.36, .36]) b(s * (HWID + .02), z + e, y + .95, y + 1.85, .012, .24, glass); b(s * (HWID + .02), z, y + .02, y + 2.1, .012, .015, under); } }
      b(0, 0, y + 2.6, y + 2.95, HWID - .5, H - 1, roofC); for (const z of [-5, 4]) b(0, z, y + 2.95, y + 3.2, .85, 1.7, C('#a9b0b3')); for (const z of [-7.3, 7.3]) { b(0, z, Y0 + .25, y - .25, 1.05, 1.5, under); for (const e of [-1, 1]) for (const s of [-1, 1]) blob(g, new T.CylinderGeometry(.42, .42, .14, 12), [s * .75, Y0 + .6, z + e], [1, 1, 1], C('#55595c'), [0, 0, Math.PI / 2]); } b(0, 0, Y0 + .55, y - .25, 1.15, 5, under);
      if (cab) { const z0 = H - .9, w = HWID, q = (y1, z) => [[-w, y1, z], [w, y1, z]], [a0, a1] = q(y - .25, H), [b0, b1] = q(y + .95, H), [c0, c1] = q(y + 2.35, z0 + .25), [d0, d1] = q(y + 2.6, z0); quad(g, a0, a1, b1, b0, blue); quad(g, b0, b1, c1, c0, glass); quad(g, c0, c1, d1, d0, steel); for (const s of [-1, 1]) { const f = [[s * w, y - .25, z0], [s * w, y - .25, H], [s * w, y + .95, H], [s * w, y + 2.35, z0 + .25], [s * w, y + 2.6, z0]]; for (let i = 1; i < 4; i++) { const t = [f[0], f[i], f[i + 1]]; if (s > 0) t.reverse(); quad(g, t[0], t[1], t[2], t[2], steel); } } quad(g, d0, d1, [w, y + 2.6, z0 - .3], [-w, y + 2.6, z0 - .3], roofC); }
      return g.mesh(mat).geometry; };
    X.group = new T.Group(); const inst = (geo, m, n, cast) => { const q = new T.InstancedMesh(geo, m, n); q.count = 0; q.frustumCulled = false; q.castShadow = cast; q.receiveShadow = true; X.group.add(q); return q; };
    cars = [inst(make(true), mat, 24, true), inst(make(false), mat, 12, true)];
    const lg = new U.Geo(); lg.box(0, 0, 0, 2.08, .02, .36, 1, 0, C('#b7bec1')); lg.box(0, 0, .93, 1.83, .03, .24, 1, 0, glass); leaves = inst(lg.mesh(mat).geometry, mat, 200, false); const dg = new U.Geo(); dg.box(0, 0, 0, 2.08, .015, .7, 1, 0, [1, 1, 1]); dim = inst(dg.mesh(mat).geometry, new T.MeshBasicMaterial({ color: '#5d5a50' }), 100, false);
    const hg = new U.Geo(); for (const s of [-1, 1]) hg.box(s * 1, 0, -.1, .1, .16, .03, 1, 0, [1, 1, 1]); lamps = inst(hg.mesh(mat).geometry, new T.MeshBasicMaterial({ color: '#ffffff' }), 24, false); lamps.setColorAt(0, new T.Color());
    // running rails and overhead line masts
    const g = tiled(), steelR = C('#8d8f90'), mast = C('#9aa1a4'); for (const p of lines) { if (p.length < 2) continue; let run = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, G = g.at(a[0], a[1]); for (const o of [-.75, .75]) beam(G, [a[0] - uz * o, Y0 + .1, a[1] + ux * o], [b[0] - uz * o, Y0 + .1, b[1] + ux * o], .09, .2, steelR); beam(G, [a[0], Y0 + 5.1, a[1]], [b[0], Y0 + 5.1, b[1]], .035, .035, under); if (p.length > 2) for (let d = 0; d < l; d += 5) { run += 5; if (run < 45) continue; for (const s of [-1, 1]) { const x = a[0] + ux * d - uz * 2.15 * s, z = a[1] + uz * d + ux * 2.15 * s; if (X.open(x, z, -uz * s, ux * s)) continue; run = 0; beam(G, [x, Y0, z], [x, Y0 + 6.2, z], .2, .2, mast); beam(G, [x, Y0 + 5.7, z], [a[0] + ux * d, Y0 + 5.5, a[1] + uz * d], .08, .08, mast); break; } } } }
    g.done(M.paint, undefined, false);
  }

  // ------------------------------------------------------------------ passengers: they wait at the doors, board and get off
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, CLOTH = ['#d9d4c8', '#8fb0cc', '#b8453f', '#3f6d9e', '#e2b04a', '#6f9a6a', '#8a5a94', '#f0ede6', '#38495c', '#d07b56'], LEGS = ['#23262d', '#39424f', '#5b5245', '#2b3b59'];
  const body = o => Object.assign({ yaw: 0, ph: rnd() * 6, h: .92 + rnd() * .14, g: rnd() < .42 ? 1 : 0, top: CLOTH[Math.floor(rnd() * 10)], leg: LEGS[Math.floor(rnd() * 4)], stop: 0, v: 1.1 + rnd() * .4 }, o);
  const go = (p, a, b, dt) => { const w = p.S.at(a, b), dx = w[0] - p.x, dz = w[2] - p.z, d = Math.hypot(dx, dz), q = Math.min(d, p.v * dt); if (d > .02) { p.x += dx / d * q; p.z += dz / d * q; p.yaw = Math.atan2(dx, dz); p.ph += q * 4.4; } p.stop = d > .05 ? 0 : 1; return d < .06; };
  let here = null; function passengers(dt, now, px, pz) {
    let S = null, bd = 170; for (const q of ST) { const d = Math.hypot(q.O[0] - px, q.O[2] - pz); if (d < bd) { bd = d; S = q; } } const P = X.people; if (S !== here) { P.length = 0; here = S; if (S) { for (let i = 0; i < 26; i++) wait(S, i % 2 ? 1 : -1, true); S.access.forEach((q, i) => { for (let k = 0; k < 5; k++) climb(S, q, rnd()); }); } } if (!S) return;
    const at = {}; for (const s of now) if (s.hold === ST.indexOf(S)) { const w = along(s.l, s.s), b = S.loc(w[0], w[1])[1]; at[b > 0 ? 1 : -1] = s; }
    for (const side of [-1, 1]) { const s = at[side]; if (s && s.open === 1) { if (S['off' + side] !== s.n + (s.inb ? 0 : .5)) { S['off' + side] = s.n + (s.inb ? 0 : .5); for (let i = 0; i < 9; i++) { const a = doorA(i), w = S.at(a, side * (EDGE + .2)); P.push(body({ S, side, x: w[0], y: PF, z: w[2], mode: 'off', to: [a, side * (EDGE + 2 + rnd() * 4)], t: rnd() * 5 })); } } for (const p of P) if (p.mode === 'wait' && p.side === side && p.a !== undefined) { p.mode = 'on'; p.t = 2 + rnd() * 5; } } }
    if (rnd() < dt * .3 && P.filter(p => p.mode === 'wait' || p.mode === 'come').length < 26) wait(S, rnd() < .5 ? 1 : -1, false);
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; let gone = false; if (p.t > 0) { p.t -= dt; p.stop = 1; }
      else if (p.mode === 'come' && go(p, p.a, p.b, dt)) { p.mode = 'wait'; p.yaw = Math.atan2(-S.v[0] * p.side, -S.v[2] * p.side); } else if (p.mode === 'wait') p.stop = 1;
      else if (p.mode === 'on') { const s = at[p.side]; if (!s || s.open < .6) { p.mode = 'come'; } else gone = go(p, p.door, p.side * (EDGE - .3), dt); }
      else if (p.mode === 'off') { if (go(p, p.to[0], p.to[1], dt)) { p.mode = 'leave'; } } else if (p.mode === 'leave') gone = go(p, headA(p), p.side * 9.6, dt);
      else if (p.mode === 'climb') { const w = p.q.way; let s = p.s + p.dir * p.v * .75 * dt, k = 0, d = s; if (s < 0 || s > p.L) { p.dir = -p.dir; s = clamp(s, 0, p.L); p.t = rnd() * 6; d = s; } p.s = s; const l = j => Math.hypot(w[j + 1][0] - w[j][0], w[j + 1][1] - w[j][1], w[j + 1][2] - w[j][2]); while (k < w.length - 2 && d > l(k)) d -= l(k++); const f = clamp(d / l(k), 0, 1), a = w[k], b = w[k + 1]; p.x = a[0] + (b[0] - a[0]) * f + S.v[0] * p.o; p.z = a[2] + (b[2] - a[2]) * f + S.v[2] * p.o; p.y = a[1] + (b[1] - a[1]) * f; p.yaw = Math.atan2((b[0] - a[0]) * p.dir, (b[2] - a[2]) * p.dir); p.ph += p.v * dt * 3.6; p.stop = 0; }
      if (gone) { P[i] = P[P.length - 1]; P.pop(); } }
  }
  const doorA = i => (Math.floor(i / 4) % 3 - 1) * GAP + DOORS[i % 4], headA = p => (p.hd = p.hd || (rnd() < .5 ? -14 : 14));
  function wait(S, side, there) { const door = doorA(Math.floor(rnd() * 12)), a = door + (rnd() - .5) * 2.4, b = side * (EDGE + 1.2 + rnd() * 2.6), h = rnd() < .5 ? -14 : 14, w = there ? S.at(a, b) : S.at(h, side * 9.6); X.people.push(body({ S, side, a, b, door, x: w[0], y: PF, z: w[2], mode: there ? 'wait' : 'come', yaw: Math.atan2(-S.v[0] * side, -S.v[2] * side) })); }
  function climb(S, q, f) { let l = 0; for (let i = 1; i < q.way.length; i++) l += Math.hypot(...[0, 1, 2].map(k => q.way[i][k] - q.way[i - 1][k])); X.people.push(body({ S, q, mode: 'climb', L: l, s: f * l, dir: rnd() < .5 ? 1 : -1, o: (rnd() - .5) * (q.narrow || 1.5), x: 0, y: 0, z: 0 })); }

  // ------------------------------------------------------------------ every frame
  const dummy = new T.Object3D(), tint = new T.Color(), eul = new T.Euler(0, 0, 0, 'YXZ'); let now = [];
  X.step = function (dt, x, z) { X.t += dt; now = X.trains(X.t); X.now = now; passengers(Math.min(dt, .5), now, x, z); };
  X.draw = function (cam) {
    if (!X.group) return; const n = [0, 0], ex = cam.position.x, ez = cam.position.z; let k = 0, d = 0, h = 0; const set = (m, i, x, y, z, yaw, sz = 1) => { dummy.position.set(x, y, z); eul.set(0, yaw, 0); dummy.quaternion.setFromEuler(eul); dummy.scale.set(1, 1, sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
    for (const s of now) { const mid = along(s.l, s.s); if (Math.hypot(mid[0] - ex, mid[1] - ez) > 1500) continue; const close = Math.hypot(mid[0] - ex, mid[1] - ez) < 260;
      for (let c = -1; c <= 1; c++) { const f = along(s.l, s.s + c * GAP + 7.3), b = along(s.l, s.s + c * GAP - 7.3), x = (f[0] + b[0]) / 2, z = (f[1] + b[1]) / 2, yaw = Math.atan2(f[0] - b[0], f[1] - b[1]), y1 = c < 0 ? yaw + Math.PI : yaw, m = c ? 0 : 1; if (n[m] < cars[m].instanceMatrix.count) set(cars[m], n[m]++, x, 0, z, y1);
        if (c && h < 24) { set(lamps, h, x + Math.sin(y1) * (CAR / 2 + .02), FL + .55, z + Math.cos(y1) * (CAR / 2 + .02), y1); lamps.setColorAt(h++, tint.set(c > 0 ? '#fff6dc' : '#e01c12')); }
        if (close && s.open > 0) { const S = ST[s.hold], w = S.loc(x, z)[1] > 0 ? 1 : -1, ox = S.v[0] * w, oz = S.v[2] * w, tx = Math.sin(yaw), tz = Math.cos(yaw); for (const q of DOORS) { const px = x + tx * q, pz = z + tz * q; if (d < 100) set(dim, d++, px + ox * (HWID + .035), FL + .02, pz + oz * (HWID + .035), yaw, s.open); for (const e of [-1, 1]) if (k < 200) { const o = e * (.36 + s.open * .68); set(leaves, k++, px + tx * o + ox * (HWID + .06), FL + .02, pz + tz * o + oz * (HWID + .06), yaw); } } } } }
    cars.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; }); for (const [m, c] of [[leaves, k], [dim, d], [lamps, h]]) { m.count = c; m.visible = c > 0; m.instanceMatrix.needsUpdate = true; } lamps.instanceColor.needsUpdate = true;
  };

  // ------------------------------------------------------------------ the four stations as landmarks. HITEC City keeps key 4; N goes round all four
  const entry = S => ({ name: S.en + ' Metro Station', spot: S.spot || { x: 0, z: 0, face: [0, 0] }, key: 'KeyN', metro: S,
    claim() { U = K.U; M = K.M; for (const b of U.buildings) if (b.type === 'train_station' || b.type === 'roof') { const [a, q] = S.loc(b.cx, b.cz); if (Math.abs(a) < S.HL + 5 && Math.abs(q) < 14) { b.skip = true; b.solid = false; X.stats.roofs = (X.stats.roofs || 0) + 1; } }
      if (!S.spot) { let best = null; for (const r of U.roads) if (r.one && r.rank === 6 && !r.bridge) for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], q = r.pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; for (let d = 0; d < l; d += 3) { const x = p[0] + (q[0] - p[0]) * d / l, z = p[1] + (q[1] - p[1]) * d / l, [a, b] = S.loc(x, z), t = ((q[0] - p[0]) * S.u[0] + (q[1] - p[1]) * S.u[2]) / l; if (Math.abs(b) > 16 || a * t > 0 || Math.abs(t) < .8) continue; const e = Math.abs(Math.abs(a) - S.HL - 38); if (!best || e < best.e) best = { e, x, z, f: [x + (q[0] - p[0]) / l * 60, z + (q[1] - p[1]) / l * 60] }; } } if (best) this.spot = S.spot = { x: best.x, z: best.z, face: best.f }; } },
    build() { station(S); } });
  L.splice(3, 0, entry(ST[0])); X.finish = () => { street(); tracks(); models(); }; X.add = () => { for (const S of ST.slice(1)) L.push(entry(S)); };
})();