// Fronts along Road No. 36, Jubilee Hills, after street photos of February 2026. Each stands on its mapped outline.
// Sources, and what is measured and what is guessed: reference/real-buildings/SOURCES.md
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { face, sign, claim } = K; W.pubs = W.pubs || []; W.parkLamps = W.parkLamps || [];
  // paved ground between a front and the footpath, as far as the road allows
  const yards = [], yard = (F, ends) => { const out = s => { let d = 0; for (; d < 14; d += .5) { const q = F.at(s, 0, d + .5); if (K.U.nearRoad(q[0], q[2], 2.2, true)) break; } return d; }; for (let s = -1; s < F.L + 1; s += 2) { const e = Math.min(s + 2, F.L + 1), d = Math.min(out(s), out(e)); if (d > .9) yards.push([F.at(s, .02, 0), F.at(s, .02, d), F.at(e, .02, d), F.at(e, .02, 0)]); } };
  // R: corners, seen from the road the front runs from R[0] on the left to R[1] on the right
  function front(name, R, o, draw) {
    const F = face(R[0], R[1]), near = (b, p) => b.o.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.6), mid = F.at(F.L / 2, 0, 0), out = F.at(F.L / 2 - 9, 0, 17);
    window.Landmarks.push({
      name, hidden: !!o.hidden, spot: { x: out[0], z: out[2], face: [mid[0], mid[2]] },
      claim() {
        const b = this.b = claim(b => !b.custom && near(b, R[0]) && near(b, R[1])); if (!b) return; if (o.h) b.h = o.h; if (!o.hidden) b.name = name; b.photo = true;
        let q = null; for (const r of K.U.roads) if (r.drive && !r.bridge) for (let i = 1; i < r.pts.length; i++) { const n = K.U.nearest({ ax: r.pts[i - 1][0], az: r.pts[i - 1][1], bx: r.pts[i][0], bz: r.pts[i][1] }, out[0], out[2]); if (!q || n.d < q.d) q = { d: n.d, x: n.x, z: n.z }; } this.spot = { x: q.x, z: q.z, face: [mid[0], mid[2]] };
        const k = yards.length; yard(F); for (const y of yards.slice(k)) K.U.keep((y[0][0] + y[2][0]) / 2, (y[0][2] + y[2][2]) / 2, Math.hypot(y[0][0] - y[2][0], y[0][2] - y[2][2]) / 2);
      },
      build() {
        if (!this.b) return; const { U, M } = K, C = U.col, p = new U.Geo(), g = new U.Geo(), H = this.b.h, L = F.L, wall = C(o.wall), trim = C(o.trim || '#3a3f44');
        R.forEach((a, i) => { const f = face(a, R[(i + 1) % R.length]); f.rect(p, 0, f.L, 0, H, 0, wall); f.box(p, -.05, f.L + .05, H, H + .9, -.25, .05, trim); if (i >= (o.fronts || 1) && f.L > 6 && H > 8) for (let y = 4.6; y < H - 2; y += 3.6) for (let s = 1.6; s < f.L - 2; s += 4) { f.box(p, s - .1, s + 1.9, y - .1, y + 1.6, 0, .07, trim); f.rect(g, s, s + 1.8, y, y + 1.5, .1, [.5, .57, .63], 1 / 14); } });
        U.fill(p, R, [], H, .1, C('#9c9f9d'));
        const t = { C, H, L, p, g, F, W,
          put(s, y, d, h, text, color, glow = .5, f = F, weight = 800) { const a = f.at(s, y, d); sign(text, a[0], a[1], a[2], f.n[0], f.n[2], h, { color, glow, weight }); },
          glass(s0, s1, y0, y1, col, step = 1.8, d = .1, f = F, bar = '#4a5a66') { f.rect(g, s0, s1, y0, y1, d, col, 1 / 14); const n = Math.max(1, Math.round((s1 - s0) / step)), m = Math.max(1, Math.round((y1 - y0) / (step > 3 ? 3.6 : 1.9))); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; f.box(p, s - .04, s + .04, y0, y1, d, d + .08, C(bar)); } for (let i = 0; i <= m; i++) { const y = y0 + (y1 - y0) * i / m; f.box(p, s0, s1, y - .04, y + .04, d, d + .08, C(bar)); } },
          shutter(s0, s1, y1, col, y0 = .3) { F.box(p, s0, s1, y0, y1, .02, .1, C(col)); const dark = C(col).map ? C(col).map(v => v * .7) : C(col); for (let y = y0 + .3; y < y1; y += .3) F.box(p, s0, s1, y, y + .07, .1, .13, dark); },
          lamp(s, y = 3.2, d = 1.6) { const a = F.at(s, 0, d); W.parkLamps.push([a[0], y, a[2]]); } };
        draw(t); W.group.add(p.mesh(M.paint), g.mesh(M.glass));
      }
    });
  }
  const BLUE = [.2, .52, .85], PALE = [.62, .7, .74], DIM = [.4, .45, .48];

  front('Vijay Sales', [[1791, 1093], [1783, 1079], [1770, 1067], [1758, 1083], [1781, 1104]], { wall: '#a98468', trim: '#4b4a4b', fronts: 2 }, t => {
    const { C, H, p } = t, slat = C('#55565a'), brick = C('#8f6c54'); [[[1791, 1093], [1783, 1079]], [[1783, 1079], [1770, 1067]]].forEach(([a, b], i) => { const f = face(a, b), L = f.L, s0 = i ? .2 : 3.4, s1 = i ? L - 2.5 : L - .1; for (let y = .6; y < H; y += .6) f.box(p, 0, L, y, y + .05, 0, .02, brick);
      t.glass(s0, s1, .9, 4.4, PALE, 2.4, .14, f); t.glass(s0, s1, 6, 8.3, PALE, 2.4, .14, f); t.glass(s0, s1, 9.3, 11.2, PALE, 2.4, .14, f); for (const [y0, y1, d] of [[4.4, 6, .6], [8.3, 9.3, .35], [11.2, 14.6, .5]]) { f.box(p, s0 - .3, s1 + .1, y0, y1, 0, d, slat); for (let s = s0; s < s1; s += .5) f.box(p, s, s + .08, y0, y1, d, d + .05, C('#3f4044')); }
      f.box(p, s0, s1, 0, .9, 0, .9, C('#c9c7c0')); t.put((s0 + s1) / 2, 5.2, .72, 1.0, 'VIJAY SALES', '#ffffff', .8, f); t.put((s0 + s1) / 2, 12.9, .62, 1.55, 'VIJAY SALES', '#ffffff', .8, f); }); t.lamp(8); });

  front('Trisha Silks', [[2009, 1270], [1996, 1261], [1982, 1281], [1994, 1289]], { h: 5.6, wall: '#d9d2c6', trim: '#cfc8bb' }, t => {
    const { C, L, p, F } = t; t.shutter(.5, L * .58, 3.5, '#b3aaa0', .1); t.shutter(L * .6, L - .4, 3.5, '#b3aaa0', .1); F.box(p, -.2, L + .2, 3.6, 5.9, 0, .7, C('#e6ded2')); t.put(L * .36, 4.75, .78, 1.35, 'Trisha silks', '#c8203c', .5); for (const s of [1, L * .59, L - 1]) F.box(p, s - .35, s + .35, 0, .5, 1.1, 1.7, C('#b5694a')), F.box(p, s - .3, s + .3, .5, 1.1, 1.15, 1.65, C('#4a7a38')); t.lamp(5); });

  front('Skechers', [[2051, 1299], [2037, 1286], [2019, 1306], [2033, 1319]], { h: 6.6, wall: '#8d9194', trim: '#4d5358' }, t => {
    const { C, L, p, F } = t, a = L * .29, b = L * .7; for (const [s0, s1, c, d] of [[0, a, '#5a6468', .5], [a, b, '#2b4472', .62], [b, L, '#4a545c', .5]]) { F.box(p, s0, s1, 4.7, 6.9, 0, d, C(c)); F.box(p, s0, s0 + .4, 0, 4.7, 0, .45, C('#4a5257')); } F.box(p, L - .4, L, 0, 4.7, 0, .45, C('#4a5257'));
    t.shutter(.5, a - .1, 4.6, '#7d7b77', .1); t.shutter(a + .5, b - .1, 4.6, '#5f5d5a', .1); t.shutter(b + .5, L - .5, 4.6, '#75736f', .1); t.put(a / 2, 5.8, .6, .7, 'ecco', '#e6e9ea', .5); t.put((a + b) / 2, 5.8, .74, .95, 'SKECHERS', '#ffffff', .8); t.put((b + L) / 2, 5.8, .6, .55, 'BIRKENSTOCK', '#5c83ff', .7); t.lamp(a + 3); });

  front('Nike', [[2116, 1321], [2102, 1321], [2086, 1348], [2096, 1354]], { wall: '#dfe2e3', trim: '#c2c8cb' }, t => {
    const { C, H, L, p, F } = t; t.glass(.8, L - .8, 7.4, H - .6, BLUE, 1.9, .12); F.box(p, 0, L, 6.5, 7.4, 0, .5, C('#eef0f0')); t.glass(3.6, L - 3.4, .3, 6.3, [.34, .38, .36], 2.3, .14);
    for (const [s0, s1, c] of [[.5, 3.6, '#e0a51c'], [L - 3.4, L - .4, '#e7b020']]) F.box(p, s0, s1, .3, 6.4, 0, .16, C(c)); // painted panels: bands of colour, not the artwork in the photo
    for (const [s, w, y0, y1, c] of [[1.2, .9, .6, 4.9, '#b5502a'], [2.4, .6, 1.6, 5.8, '#d8742c'], [L - 2.9, .9, .9, 4.2, '#2c3fb0'], [L - 1.8, .7, 2.2, 5.9, '#d33a3a'], [L - 1, .4, .5, 3.4, '#2c3fb0']]) F.box(p, s, s + w, y0, y1, .16, .19, C(c)); t.put(L / 2, 5.5, .3, .8, 'NIKE', '#ffffff', .8); t.lamp(L / 2); });

  front('Manyavar', [[2256, 1384], [2232, 1373], [2221, 1398], [2233, 1404], [2232, 1407], [2243, 1413]], { wall: '#c9ced2', trim: '#8f989e' }, t => {
    const { C, H, L, p, F } = t, red = C('#a8402c'), rib = C('#8a301f'), gold = C('#c79a45'); F.box(p, 0, L, 0, 13, 0, .3, red); for (let s = .4; s < L; s += .6) F.box(p, s, s + .1, 6.6, 13, .3, .36, rib); t.glass(.6, L - .6, 13.6, H - .6, BLUE, 3.4, .12);
    F.box(p, L - 15.5, L - .5, 5.4, 6.5, .3, 1.5, gold); for (let s = L - 15; s < L - .7; s += .55) F.box(p, s, s + .07, 4.5 + .5 * Math.abs(Math.sin(s * 2.1)), 5.4, 1.1, 1.17, C('#f0d27c')); for (const s of [L - 15.2, L - .9]) F.box(p, s - .25, s + .25, 0, 5.4, 1, 1.5, gold); t.glass(L - 13.5, L - 2, .5, 4.6, [.72, .7, .62], 2.9, .34, F, '#b08a3c'); F.box(p, L - 15.5, L - .5, 0, .4, 0, 2, C('#b9b2a6')); t.shutter(1, L - 16.5, 4.4, '#a5432f', .1);
    t.put(L - 15, 8.4, .5, 1.35, 'Manyavar', '#ffffff', .8); t.put(L - 5.5, 8.4, .5, 1.35, 'Mohey', '#ffffff', .8); t.lamp(L - 8, 4, 2.6); t.lamp(L - 3, 4, 2.6); });

  front('Buffalo Wild Wings', [[2273, 1395], [2255, 1387], [2242, 1419], [2261, 1426]], { wall: '#cfd3d6', trim: '#8f989e' }, t => {
    const { C, H, L, p, F } = t, yel = C('#e3cf1f'), line = C('#b9a816'), dark = C('#2f353d'), m = L * .58; F.box(p, 0, m, 0, 7.2, 0, .35, yel); for (let y = .6; y < 7; y += .6) F.box(p, 0, m, y, y + .05, .35, .38, line); F.box(p, m, L, 0, 7.2, 0, .6, dark); for (let s = m + .4; s < L; s += .5) F.box(p, s, s + .08, 0, 7.2, .6, .65, C('#3d444d')); t.glass(1.6, m - 1.4, 1.6, 4.7, [.55, .64, .72], 1.7, .42, F, '#2b3038'); t.glass(m + 1, L - 1, .3, 3.3, [.6, .55, .4], 1.8, .68, F, '#15181c');
    for (let i = 0, n = 6, w = L / n; i < n; i++) { F.box(p, i * w, i * w + w, 7.2, 10.6, 0, .25, C(i % 2 ? '#3a3f48' : '#c96a2b')); if (i % 2) t.glass(i * w + .3, i * w + w - .3, 7.6, 10.2, DIM, 1.6, .3); } F.box(p, 0, L * .3, 10.6, 15, 0, .2, C('#9b7f9c')); t.glass(L * .3, L - .3, 10.8, H - 4.4, BLUE, 1.9, .14); F.box(p, L * .25, L, H - 4.2, H - .6, 0, .6, C('#1f5fbf')); t.put(L * .63, H - 2.4, .7, 1.9, 'FOID', '#ffffff', .8);
    t.put((m + L) / 2, 6.1, .78, .55, 'BUFFALO WILD WINGS', '#ffffff', .9); t.put((m + L) / 2, 4.5, .78, .42, 'WINGS. BEER. SPORTS.', '#ffd21f', .9); for (const s of [3, 8, L - 3]) t.lamp(s); t.W.pubs.push({ name: 'Buffalo Wild Wings', x: 2258, z: 1407, h: 7 }); });

  front('Aertsen and Priyam', [[1933, 1208], [1918, 1197], [1899, 1227], [1912, 1239]], { wall: '#d5d9da', trim: '#aab1b4' }, t => {
    const { C, H, L, p, F } = t, white = C('#eceeed'); t.shutter(.6, L - .6, 3.6, '#a9a7a2', .5); F.box(p, 0, L, 3.7, 5.1, 0, .6, white); t.put(L * .4, 4.4, .68, .6, 'FOREVER NEW', '#b08a3c', .6); t.glass(.4, L - .4, 5.2, 7.5, [.4, .68, .5], 2.6, .14); F.box(p, 0, L, 7.5, 8.4, 0, .5, white); t.put(L * .45, 7.95, .58, .65, 'PRIYAM', '#3a3f44', .5); F.box(p, 0, L, 8.4, 11.4, 0, .35, C('#4b6069')); t.put(L * .6, 10, .43, 1.15, 'Aertsen', '#ffffff', .8); F.box(p, 0, L, 11.5, 12.3, 0, .6, C('#33506a')); t.glass(.4, L - .4, 12.4, H - .5, PALE, 2.6, .14); F.box(p, 0, L, 0, .45, 0, 1.3, C('#4a4b4c')); t.lamp(6); });

  front('Blue glass front with the golden portal, Road 36', [[1890, 1183], [1879, 1176], [1876, 1180], [1872, 1177], [1864, 1188], [1871, 1193], [1873, 1190], [1881, 1196]], { hidden: true, wall: '#d9dcdc', trim: '#aab1b4' }, t => {
    const { C, H, L, p, F } = t, gold = C('#b9953f'), red = C('#8c3a30'); F.box(p, 0, L, 0, 6.4, 0, .2, red); F.box(p, 2, L, 5.1, 6.4, 0, 1.3, gold); for (const s of [2, L - .9]) F.box(p, s, s + .9, 0, 5.1, 0, 1.3, gold); for (let s = 2.2; s < L; s += .6) F.box(p, s, s + .08, 5.1, 6.4, 1.3, 1.36, C('#8f7029')); t.shutter(2.9, L - .9, 5, '#a98f5a', .6); for (let i = 0; i < 4; i++) F.box(p, 2, L, 0, .6 - i * .15, 0, 1.6 + i * .35, C('#77777a')); t.glass(3.6, L - .3, 6.8, H - .5, BLUE, 1.6, .14); for (let y = 7; y < H - 2.6; y += .32) F.box(p, .3, 3.3, y, y + .16, .02, .12, C('#8b9092')); t.lamp(L / 2, 4, 2.4); });

  window.Landmarks.push({ name: 'Forecourts, Road 36', hidden: true, spot: { x: 1947, z: 1187, face: [1925, 1203] }, claim() {}, build() {
    const { U } = K, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const v = 150 + 12 * Math.sin(i * 7 + j * 13); g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(i * 32 + (j % 2) * 16 - (i === 3 && j % 2 ? 128 : 0), j * 16, 32, 16); g.fillRect(i * 32 + (j % 2) * 16, j * 16, 32, 16); } g.fillStyle = '#77736c'; for (let j = 0; j < 8; j++) { g.fillRect(0, j * 16, 128, 1); for (let i = 0; i < 4; i++) g.fillRect(i * 32 + (j % 2) * 16, j * 16, 1, 16); }
    const tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const geo = new U.Geo(); for (const o of yards) for (const k of [[0, 1, 2], [0, 2, 3]]) { let [a, b, d] = k.map(i => o[i]); if ((b[0] - a[0]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[0] - a[0]) > 0) [b, d] = [d, b]; for (const q of [a, b, d]) geo.v(q[0], .02, q[2], 0, 1, 0, q[0] * .5, q[2] * .5, [1, 1, 1]); }
    if (yards.length) U.lay(geo, new T.MeshStandardMaterial({ map: tx, roughness: .9, vertexColors: true }), 2.4, 118);
  } });
})();