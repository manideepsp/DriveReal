// Everything at street level that is not a building: real place names, stalls, parked bikes, awnings and overhead wires.
// Names on buildings come only from OpenStreetMap (data/map.js and data/places.js). Stalls carry generic words, never a business name.
(function () {
  'use strict';
  const T = THREE, W = window.World, S = window.Street = {};

  // ------------------------------------------------------------------ names
  S.names = function (U, M) {
    const { quad, beam } = W.landmarkKit, text = [], boards = new U.Geo(), frame = new U.Geo(), letters = new U.Geo(), roof = new U.Geo();
    const m2 = document.createElement('canvas').getContext('2d'), FONT = px => `600 ${px}px "Segoe UI", "Nirmala UI", Arial, sans-serif`, width = (s, px) => { m2.font = FONT(px); return m2.measureText(s).width; };
    const edges = b => b.o.map((a, i) => { const c = b.o[(i + 1) % b.o.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1e-6, ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L; return { a, c, L, ux, uz, nx: uz, nz: -ux }; });
    // how well a wall faces a street: bigger road, closer, and with room for the name
    const facing = e => { let best = -9; for (const t of [.25, .5, .75]) for (const o of [6, 16, 28]) { const x = e.a[0] + e.ux * e.L * t + e.nx * o, z = e.a[1] + e.uz * e.L * t + e.nz * o; for (const s of U.roadGrid.at(x, z)) if (s.r.drive && !s.r.bridge) { const d = U.nearest(s, x, z).d; if (d < s.hw + 5) best = Math.max(best, s.r.rank * 2 - o / 5); } } return best; };
    const put = (s, px, h, e, t, y, off, colour) => text.push({ s, px, h, w: width(s, px) / px * h * 1.25, e, t, y, off, colour }); // h: height of capitals in metres, roughly
    const DARK = ['#1c2b45', '#7c1f22', '#1e1f22', '#134b5f'].map(U.col), WHITE = U.col('#f6f5f1');
    let nb = 0, np = 0;
    for (const b of U.buildings) {
      if (!b.name || b.skip || b.custom || b.type === 'roof' || b.type === 'train_station') continue;
      const es = edges(b).filter(e => e.L > 3.5); if (!es.length) continue;
      const e = es.map(e => [facing(e) + Math.min(e.L, 40) / 7, e]).sort((p, q) => q[0] - p[0])[0][1], unit = width(b.name, 40) / 40 * 1.25, tall = b.h > 11, h = Math.min(tall ? Math.min(2.4, .8 + b.h / 22) : .8, e.L * .86 / unit); if (h < .22) continue;
      if (tall) { // letters standing on the roof edge
        put(b.name, 40, h, e, e.L / 2, b.h + .45 + h * .6, -.3, DARK[Math.floor(Math.abs(b.cx * 7 + b.cz)) % 4]); text[text.length - 1].roof = true;
        const w = unit * h / 2, at = (d, y, k) => [e.a[0] + e.ux * (e.L / 2 + d) - e.nx * k, y, e.a[1] + e.uz * (e.L / 2 + d) - e.nz * k]; for (const y of [.3, .3 + h * 1.1]) beam(frame, at(-w, b.h + y, .4), at(w, b.h + y, .4), .07, .07, U.col('#8a8f93')); const n = Math.max(1, Math.round(w / 2)); for (let i = 0; i <= n; i++) beam(frame, at(-w + 2 * w * i / n, b.h, .4), at(-w + 2 * w * i / n, b.h + .4 + h * 1.1, .4), .07, .07, U.col('#8a8f93'));
      } else board(b.name, 40, h, e, e.L / 2, Math.max(2.6, b.h - h * 1.1), U.col('#f1eee6'), DARK[0]);
      nb++;
    }
    function board(s, px, h, e, t, y, bg, fg) {
      const w = width(s, px) / px * h * 1.25 / 2 + h * .45, k = h * .85, at = (d, yy, o) => [e.a[0] + e.ux * (t + d) + e.nx * o, yy, e.a[1] + e.uz * (t + d) + e.nz * o], q = [at(w, y - k, .16), at(-w, y - k, .16), at(-w, y + k, .16), at(w, y + k, .16)], r = [at(w, y - k, 0), at(-w, y - k, 0), at(-w, y + k, 0), at(w, y + k, 0)];
      quad(boards, ...q, bg); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(boards, r[i], r[j], q[j], q[i], bg); }
      put(s, px, h, e, t, y, .19, fg);
    }
    // shops, eateries, offices and clinics on the building they are mapped in
    const used = new Map(), BG = { food: ['#b3261e', '#e0a21b', '#7a2e1d', '#d8541c'], shop: ['#1f5fa8', '#c02a55', '#1c7a4a', '#f3f1ea'], bank: ['#173f7a', '#f3f1ea'], health: ['#1c7a4a', '#f3f1ea'], office: ['#24282e', '#f3f1ea', '#33506e'], hotel: ['#5a2d3f', '#24282e'], civic: ['#f0ead8', '#2f5a3b'] };
    for (const [s, kind, X, Z] of window.PLACES || []) {
      const x = X / 10, z = Z / 10, unit = width(s, 30) / 30 * 1.25; let hit = null; if (U.bldGrid.at(x, z).some(b => b.gone && U.inPoly(b.o, x, z))) continue; // its building was demolished, or shows its shops itself
      for (const b of U.bldGrid.at(x, z)) {
        if (b.skip || b.custom || b.name === s || b.type === 'roof' || b.type === 'train_station' || b.h < 3) continue; const inside = U.inPoly(b.o, x, z);
        for (const e of edges(b)) { if (e.L < 2.6) continue; const n = Object.assign({}, U.nearest({ ax: e.a[0], az: e.a[1], bx: e.c[0], bz: e.c[1] }, x, z)); if (!inside && n.d > 9) continue; const f = facing(e), score = (inside ? 0 : 30) + n.d - f * 2.5; if (!hit || score < hit.score) hit = { b, e, t: n.t * e.L, score, i: b.o.indexOf(e.a) }; }
      }
      if (!hit) continue; const { b, e } = hit, h = Math.min(.55, (e.L * .92 - .5) / (unit + .9)); if (h < .2) continue;
      const w = unit * h / 2 + h * .45, t = U.clamp(hit.t, w + .1, e.L - w - .1), id = U.buildings.indexOf(b) + ':' + hit.i, l = used.get(id) || []; used.set(id, l);
      let y = b.h < 5 ? b.h - .6 : 3.95; const slot = [t]; let ok = false; for (let r = 0; r < 4 && !ok; r++, y += 1.25) { if (r && y + .8 > b.h) break; if (l.every(q => Math.abs(q.y - y) > .6 || Math.abs(q.t - t) > q.w + w + .15)) { ok = true; break; } }
      if (!ok) continue; l.push({ y, t, w }); const bg = BG[kind][Math.abs(X + Z) % BG[kind].length], light = /f3f1ea|f0ead8|e0a21b/.test(bg);
      board(s, 30, h, e, t, y, U.col(bg), light ? DARK[Math.abs(X) % 4] : WHITE); np++;
    }
    // every name shares one sheet of white lettering, coloured per vertex
    const AW = 4096, rows = []; let cx = 0, cy = 0, rh = 0; const seen = new Map();
    for (const t of text.sort((a, b) => b.px - a.px)) { const k = t.px + t.s; if (!seen.has(k)) { const w = Math.ceil(width(t.s, t.px)) + 8, h = Math.ceil(t.px * 1.35); if (cx + w > AW) { cx = 0; cy += rh; rh = 0; } seen.set(k, { x: cx, y: cy, w, h }); cx += w; rh = Math.max(rh, h); } t.r = seen.get(k); }
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = AW; c.height = Math.max(64, Math.ceil((cy + rh) / 64) * 64); g.fillStyle = '#fff'; g.textBaseline = 'middle';
    for (const t of text) if (!t.r.done) { t.r.done = true; g.font = FONT(t.px); g.fillText(t.s, t.r.x + 4, t.r.y + t.r.h * .53); }
    for (const t of text) {
      const k = t.h * 1.25 / t.px, w = t.r.w * k / 2, h = t.r.h * k / 2, e = t.e, at = (d, y) => [e.a[0] + e.ux * (t.t + d) + e.nx * t.off, t.y + y, e.a[1] + e.uz * (t.t + d) + e.nz * t.off];
      quad(t.roof ? roof : letters, at(w, -h), at(-w, -h), at(-w, h), at(w, h), t.colour, 1, [t.r.x / AW, 1 - (t.r.y + t.r.h) / c.height, (t.r.x + t.r.w) / AW, 1 - t.r.y / c.height]);
    }
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    const ink = f => window.Air.flag(new T.MeshStandardMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), f, '1.'), lm = letters.mesh(ink('AIR_SIGN')), rm = roof.mesh(ink('AIR_LETTERS')); lm.castShadow = rm.castShadow = false; // at night boards are lit and roof letters glow
    W.group.add(boards.mesh(window.Air.flag(M.paint.clone(), 'AIR_SIGN', '.55')), frame.mesh(M.paint), lm, rm); W.stats.names = nb; W.stats.places = np; W.stats.atlas = c.height;
  };

  // ------------------------------------------------------------------ street life
  const LABELS = [['CHAI', '#1f5fa8', '#ffffff'], ['TIFFINS', '#b3261e', '#ffe08a'], ['MEALS', '#1c7a4a', '#ffffff'], ['JUICE', '#e8a317', '#5a1d10'], ['FRUITS', '#f1ead6', '#1c6a35'], ['TEA & SNACKS', '#7a2e1d', '#ffe9b8'], ['COCONUT', '#2b7a4b', '#f6f1dc']];
  S.life = function (U, M) {
    const { quad, beam, blob } = W.landmarkKit; let seed = 20260611; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, pick = a => a[Math.floor(rnd() * a.length)], C = U.col;
    // one small sheet holds the generic words; plain parts sample its white corner
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 512; c.height = 512; g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.textAlign = 'center'; g.textBaseline = 'middle';
    LABELS.forEach(([t, bg, fg], i) => { g.fillStyle = bg; g.fillRect(0, i * 72, 400, 70); g.fillStyle = fg; g.font = '700 52px "Segoe UI", Arial, sans-serif'; g.fillText(t, 200, i * 72 + 37, 380); });
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const mat = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .7 });
    const label = (g3, i, w, y0, y1, z) => quad(g3, [-w / 2, y0, z], [w / 2, y0, z], [w / 2, y1, z], [-w / 2, y1, z], [1, 1, 1], 1, [2 / 512, 1 - (i * 72 + 69) / 512, 398 / 512, 1 - (i * 72 + 1) / 512]);
    const prop = (make, lab) => { const q = new U.Geo(); make(q); for (let i = 0; i < q.u.length; i++) q.u[i] = .97 * (i % 2 ? .02 : 1) + (i % 2 ? .01 : 0); if (lab) lab(q); return q.mesh(mat).geometry; };
    const box = (q, x, z, y0, y1, hx, hz, col) => { q.box(x, z, y0, y1, hx, hz, 1, 0, C(col)); }, cyl = (q, x, y, z, r, h, col, n = 8, rot) => blob(q, new T.CylinderGeometry(r, r, h, n), [x, y, z], [1, 1, 1], C(col), rot);
    const stool = (q, x, z, col) => { box(q, x, z, .4, .45, .16, .16, col); for (const [i, j] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) box(q, x + i * .12, z + j * .12, 0, .4, .025, .025, col); };
    const sheet = (q, w, z0, y0, z1, y1, a, b) => { const n = Math.round(w / .4); for (let i = 0; i < n; i++) { const x0 = -w / 2 + w * i / n, x1 = -w / 2 + w * (i + 1) / n, k = C(i % 2 ? a : b); quad(q, [x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0], k); quad(q, [x1, y1, z1], [x0, y1, z1], [x0, y0, z0], [x1, y0, z0], k); } };
    // front of each stall is +z
    const kiosk = (w, d, wall, a, b, lab, tables) => prop(q => {
      box(q, 0, -d / 2 + .05, 0, 2.5, w / 2, .05, wall); for (const s of [-1, 1]) { box(q, s * (w / 2 - .04), -.1, 0, 2.4, .04, d / 2 - .1, wall); box(q, s * (w / 2 - .05), d / 2 - .1, 0, 2.35, .04, .04, '#6a6d70'); }
      box(q, 0, d / 2 - .35, 0, .95, w / 2 - .05, .25, wall); box(q, 0, d / 2 - .35, .95, 1, w / 2, .32, '#b9bcbd'); sheet(q, w + .4, -d / 2 - .1, 2.72, d / 2 + .7, 2.3, a, b);
      cyl(q, -w * .28, 1.13, d / 2 - .35, .17, .26, '#a8abad'); cyl(q, -w * .28 + .42, 1.09, d / 2 - .35, .13, .18, '#8b6b3a'); for (let i = 0; i < 4; i++) cyl(q, w * .08 + i * .2, 1.12, d / 2 - .35, .07, .24, ['#d9a441', '#b5522e', '#e6dcc0', '#7d3f22'][i], 6);
      box(q, 0, -d / 2 + .2, 1.45, 1.5, w / 2 - .1, .12, '#7a5a3c'); for (let i = 0; i < 5; i++) box(q, -w * .36 + i * w * .18, -d / 2 + .2, 1.5, 1.72, .08, .07, ['#c0392b', '#e1b12c', '#2f7d4f', '#2a6fb0', '#d8d4c8'][i]);
      for (const x of tables) { const col = x < 0 ? '#b8322a' : '#2a62a8'; box(q, x, .3, .68, .72, .36, .36, col); box(q, x, .3, 0, .68, .05, .05, col); stool(q, x, .95, col); stool(q, x, -.4, col); }
    }, q => label(q, lab, Math.min(w, 2.6), 2.42, 2.92, d / 2 + .42));
    const cart = prop(q => {
      box(q, 0, 0, .72, .82, 1, .55, '#8a6238'); for (const s of [-1, 1]) { box(q, 0, s * .55, .8, .95, 1, .03, '#2d7a4b'); for (const t of [-1, 1]) { cyl(q, t * .7, .34, s * .5, .34, .06, '#2a2a2a', 12, [Math.PI / 2, 0, 0]); box(q, t * .92, s * .5, .8, 2.1, .03, .03, '#77706a'); } }
      sheet(q, 2.3, -.85, 2.25, .85, 2.05, '#d8c23a', '#2d7a4b'); [['#d9731f', -.68], ['#c9372c', -.23], ['#d9c12e', .23], ['#6fa03a', .68]].forEach(([k, x]) => { for (const [a, b, y] of [[-.1, -.2, .9], [.1, -.05, .9], [-.1, .1, .9], [.1, .25, .9], [0, 0, 1.03]]) blob(q, new T.IcosahedronGeometry(.13, 0), [x + a, y, b], [1, 1, 1], C(k)); });
    }, q => label(q, 4, 1.5, .45, .8, .6));
    // more kinds: a coconut cart, a flower table under an umbrella and a glass snack cart
    const wheels = (q, x, z) => { for (const s of [-1, 1]) for (const t of [-1, 1]) cyl(q, t * x, .32, s * z, .32, .06, '#2a2a2a', 12, [Math.PI / 2, 0, 0]); };
    const coconut = prop(q => { box(q, 0, 0, .6, .7, 1.05, .6, '#7a5634'); wheels(q, .7, .52); for (let i = 0; i < 26; i++) blob(q, new T.IcosahedronGeometry(.14, 0), [-.85 + (i % 9) * .21, .83 + (i > 17 ? .2 : 0), i > 17 ? 0 : i > 8 ? .22 : -.22], [1, 1.1, 1], C(i % 4 ? '#5f8f3a' : '#7fa348')); box(q, -.95, -.5, .7, 2.1, .03, .03, '#77706a'); box(q, .95, -.5, .7, 2.1, .03, .03, '#77706a'); }, q => label(q, 6, 1.7, .2, .56, .64));
    const flowers = prop(q => { box(q, 0, 0, .55, .62, .9, .45, '#6e4a2f'); for (const x of [-.8, .8]) for (const z of [-.38, .38]) box(q, x, z, 0, .55, .03, .03, '#5a3c26'); ['#e8a21a', '#f2f0ea', '#c8325a', '#e8641e', '#f0c93a', '#8d2a6b'].forEach((k, i) => { cyl(q, -.7 + i * .28, .68, .08, .13, .14, '#a88a58'); blob(q, new T.IcosahedronGeometry(.13, 1), [-.7 + i * .28, .78, .08], [1, .7, 1.2], C(k)); }); cyl(q, 0, 1.3, -.5, .025, 2.6, '#8a8d90', 6); blob(q, new T.ConeGeometry(1.25, .42, 8), [0, 2.5, -.3], [1, 1, 1], C('#c0392b')); stool(q, .5, -.8, '#2a62a8'); });
    const snacks = prop(q => { box(q, 0, 0, .5, 1, .8, .5, '#b9372c'); wheels(q, .5, .46); box(q, 0, 0, 1, 1.5, .76, .46, '#9fb4bb'); box(q, 0, 0, 1.5, 1.56, .82, .52, '#e6c14a'); for (const x of [-.75, .75]) box(q, x, -.45, 1.5, 2.15, .025, .025, '#77706a'); sheet(q, 2, -.7, 2.25, .75, 2.05, '#e0791f', '#f7ecc8'); cyl(q, -.35, 1.68, 0, .16, .22, '#a8abad'); cyl(q, .3, 1.65, .05, .13, .18, '#8b6b3a'); });
    const scooter = prop(q => { for (const z of [-.6, .6]) { cyl(q, 0, .27, z, .27, .11, '#1c1c1d', 12, [0, 0, Math.PI / 2]); cyl(q, 0, .27, z, .14, .13, '#8f9396', 8, [0, 0, Math.PI / 2]); } box(q, 0, -.42, .3, .74, .17, .4, '#ffffff'); box(q, 0, .08, .27, .34, .16, .3, '#55595c'); box(q, 0, .4, .3, .98, .2, .06, '#ffffff'); box(q, 0, -.32, .74, .84, .14, .42, '#17181a'); beam(q, [-.33, 1.02, .38], [.33, 1.02, .38], .04, .04, C('#1c1c1d')); box(q, 0, .5, .8, .95, .09, .06, '#ffffff'); box(q, 0, -.83, .58, .68, .07, .02, '#8c1512'); });
    const person = (top, leg, long) => prop(q => { for (const s of [-1, 1]) { beam(q, [s * .09, .84, 0], [s * .1, 0, .02], .13, .13, C(leg)); beam(q, [s * .22, 1.38, 0], [s * .25, 1.08, .06], .085, .085, C(top)); beam(q, [s * .25, 1.1, .05], [s * .16, 1.02, .28], .06, .06, C('#8a5a3c')); } blob(q, new T.CylinderGeometry(.17, long ? .22 : .16, long ? .87 : .6, 8), [0, long ? .985 : 1.12, 0], [1.2, 1, .75], C(top)); blob(q, new T.IcosahedronGeometry(.115, 1), [0, 1.58, .01], [.95, 1.15, 1], C('#8a5a3c')); blob(q, new T.IcosahedronGeometry(.12, 1), [0, 1.62, -.03], [1, 1.1, 1], C('#15110f')); });
    const bike = prop(q => { // lengthways on z, front towards +z; the white parts take the paint colour
      for (const z of [-.63, .63]) { cyl(q, 0, .3, z, .3, .1, '#1c1c1d', 12, [0, 0, Math.PI / 2]); cyl(q, 0, .3, z, .17, .12, '#8f9396', 8, [0, 0, Math.PI / 2]); }
      box(q, 0, -.02, .3, .55, .13, .24, '#3a3c3f'); box(q, 0, .16, .62, .86, .13, .24, '#ffffff'); box(q, 0, -.36, .68, .8, .13, .38, '#17181a'); box(q, 0, -.55, .5, .68, .1, .2, '#ffffff');
      for (const s of [-1, 1]) beam(q, [s * .07, .32, .64], [s * .07, .98, .4], .05, .05, C('#7d8184')); beam(q, [-.34, 1.02, .34], [.34, 1.02, .34], .04, .04, C('#1c1c1d')); box(q, 0, .5, .8, .98, .1, .07, '#ffffff'); box(q, 0, .575, .83, .95, .07, .01, '#dfe6ea'); box(q, 0, .64, .58, .61, .07, .2, '#ffffff'); beam(q, [.15, .3, -.05], [.15, .36, -.75], .07, .07, C('#a9adaf'));
    });
    const auto = prop(q => { // three-wheeler, front towards +z
      const Y = '#e8b21c', K = '#1d1e1f'; box(q, 0, -.55, .3, .95, .65, .75, Y); box(q, 0, .45, .3, .42, .62, .4, K); box(q, 0, .98, .3, 1, .42, .16, Y); quad(q, [-.42, 1, 1.14], [.42, 1, 1.14], [.5, 1.62, .8], [-.5, 1.62, .8], C('#55666e')); box(q, 0, -.25, 1.62, 1.76, .66, 1.1, K); box(q, 0, -1.28, .95, 1.65, .64, .03, K);
      for (const s of [-1, 1]) { box(q, s * .6, -.55, .95, 1.62, .03, .06, K); beam(q, [s * .46, .95, 1.08], [s * .56, 1.65, .78], .06, .06, C(Y)); cyl(q, s * .55, .24, -.75, .24, .12, '#19191a', 12, [0, 0, Math.PI / 2]); cyl(q, s * .3, .78, 1.15, .08, .04, '#f0efe6', 8, [Math.PI / 2, 0, 0]); } box(q, 0, -.6, .6, 1.25, .55, .12, '#3b3230'); cyl(q, 0, .24, .98, .24, .12, '#19191a', 12, [0, 0, Math.PI / 2]);
    });
    const kinds = [[kiosk(2.2, 1.5, '#4f86b0', '#2f6ea5', '#e9e6db', 0, []), 1.1, .8], [kiosk(3.2, 2, '#c9b08a', '#b3322a', '#f0e6cf', 1, [-2.2, 2.2]), 2.7, 1.05], [kiosk(3.2, 2, '#8fae8c', '#2b7a4b', '#f0ecd9', 2, [2.2]), 2.7, 1.05], [kiosk(2, 1.5, '#e0a83a', '#e0791f', '#f7ecc8', 3, []), 1, .8], [cart, 1.1, .65], [kiosk(2.4, 1.6, '#8b5a44', '#7a2e1d', '#e8d9b8', 5, [2]), 2.3, .85], [coconut, 1.1, .65], [flowers, 1, .85], [snacks, .95, .6]].map(([geo, hw, hd]) => ({ geo, hw, hd, at: [] }));
    const bikes = [], autos = [], poles = [], wires = new Map(), PAINT = ['#b3201c', '#1d1f22', '#23252a', '#2453a0', '#8d9296', '#0f6b6b', '#c7c9ca', '#5c1220'];
    const clear = (x, z, r) => U.solidGrid.at(x, z).every(s => U.nearest(s, x, z).d > r + (s.r || 0)), near = (x, z) => U.bldGrid.at(x, z).some(b => !b.skip);
    const strand = (a, b, sag) => { const k = Math.floor(a[0] / 400) + ',' + Math.floor(a[2] / 400); let l = wires.get(k); if (!l) wires.set(k, l = []); const n = 7, p = i => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }; for (let i = 0; i < n; i++) l.push(...p(i), ...p(i + 1)); };
    for (const r of U.roads) {
      if (r.rank < 2 || r.bridge || r.tunnel) continue; const kerb = r.rank >= 3 ? 1.9 : .8, last = [null, null]; let gapS = 18 + rnd() * 30, gapB = 8 + rnd() * 20, gapP = 0;
      for (let i = 1; i < r.pts.length; i++) {
        const a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
        for (let d = 1; d < L; d += 2) {
          gapS -= 2; gapB -= 2; gapP -= 2; const s = rnd() < .5 ? -1 : 1, nx = -uz * s, nz = ux * s, P = (t, o) => [a[0] + ux * (d + t) + nx * (r.hw + o), a[1] + uz * (d + t) + nz * (r.hw + o)];
          if (gapP <= 0) { // power poles keep to the left, wires sag between them, a drop runs to the nearest building
            const o = kerb + .35, x = a[0] + ux * d + uz * (r.hw + o), z = a[1] + uz * d - ux * (r.hw + o);
            if (U.free(x, z, .3, .8) && clear(x, z, .5)) {
              const now = { x, z, ax: uz, az: -ux }, was = last[0]; poles.push({ x, z, s: 1, r: Math.atan2(-uz, ux) + Math.PI / 2 }); U.solid(x, z, x, z, 0, 8.5, 'lamp').r = .16; gapP = 30 + rnd() * 6;
              if (was && Math.hypot(was.x - x, was.z - z) < 48 && [.3, .5, .7].every(t => !U.bldGrid.at(was.x + (x - was.x) * t, was.z + (z - was.z) * t).some(q => !q.skip && U.inPoly(q.o, was.x + (x - was.x) * t, was.z + (z - was.z) * t)))) { for (const k of [-.75, 0, .75]) strand([was.x + was.ax * k, 8.35, was.z + was.az * k], [x + now.ax * k, 8.35, z + now.az * k], .55); for (const [y, g0] of [[6.6, .8], [6.35, 1.05], [6.1, .7], ...(r.rank >= 3 ? [[6.45, .5 + rnd() * .5], [6.2, 1.1 + rnd() * .5]] : rnd() < .4 ? [[6.25, 1.2 + rnd() * .4]] : [])]) strand([was.x, y, was.z], [x, y, z], g0); }
              for (const q of U.bldGrid.at(x + uz * 7, z - ux * 7)) if (!q.skip && !q.custom && q.h > 5 && q.solid) { let m = null; q.o.forEach((e, j) => { const f = q.o[(j + 1) % q.o.length], n = U.nearest({ ax: e[0], az: e[1], bx: f[0], bz: f[1] }, x, z); if (!m || n.d < m.d) m = Object.assign({}, n); }); if (m && m.d > 1.5 && m.d < 13) { strand([x, 7.2, z], [m.x, Math.min(q.h - .5, 5.6), m.z], .35); break; } }
              last[0] = now;
            } else gapP = 4;
          }
          if (gapS <= 0) {
            const q = P(0, kerb + 6); if (!near(q[0], q[1]) && rnd() < .85) { gapS = 14; continue; }
            const k = pick(kinds), o = kerb + .5 + k.hd; if ([[0, 0], [-k.hw, -k.hd], [k.hw, -k.hd], [-k.hw, k.hd], [k.hw, k.hd]].every(([t, e]) => { const w = P(t, o + e); return U.free(w[0], w[1], .5, .3) && clear(w[0], w[1], .45); }) && [-.5, 0, .5].every(t => { const w = P(t * k.hw, o); return !U.nearRoad(w[0], w[1], k.hd + .2, true); })) {
              const w = P(0, o), e0 = P(-k.hw + .3, o), e1 = P(k.hw - .3, o); k.at.push({ x: w[0], z: w[1], s: 1, r: Math.atan2(-nx, -nz) }); U.solid(e0[0], e0[1], e1[0], e1[1], 0, 2.4, 'stall').r = k.hd; gapS = r.rank >= 3 ? 20 + rnd() * 40 : 60 + rnd() * 60; gapB = Math.max(gapB, 10);
            } else gapS = 4;
          } else if (gapB <= 0) {
            const q = P(0, kerb + 6); if (!near(q[0], q[1]) && rnd() < .9) { gapB = 12; continue; }
            const isAuto = rnd() < .16, n = isAuto ? 1 + Math.floor(rnd() * 2) : 2 + Math.floor(rnd() * 5), w = isAuto ? 1.6 : .78, half = isAuto ? 1.35 : .95, o = Math.max(.35, kerb - half * 2 + .5) + half; let ok = true; for (let j = 0; j < n && ok; j++) { const v = P(j * w, o); ok = !U.nearRoad(v[0], v[1], half + .1, true); } for (let j = 0; j < n && ok; j++) for (const e of [-half, 0, half]) { const v = P(j * w, o + e); if (!U.free(v[0], v[1], .2, .25) || !clear(v[0], v[1], .45)) { ok = false; break; } }
            if (ok) { for (let j = 0; j < n; j++) { const v = P(j * w, o); (isAuto ? autos : bikes).push({ x: v[0], z: v[1], s: 1, r: Math.atan2(nx, nz) + (rnd() - .5) * .3 + (isAuto && rnd() < .5 ? Math.PI : 0), c: isAuto ? '#ffffff' : pick(PAINT) }); } const v0 = P(0, o), v1 = P((n - 1) * w, o); U.solid(v0[0], v0[1], v1[0], v1[1], 0, 1.1, 'bike').r = half * .9; gapB = r.rank >= 3 ? 11 + rnd() * 20 : 16 + rnd() * 46; } else gapB = 3;
          }
        }
      }
    }
    const extra = W.extra || { bikes: [], stalls: [], autos: [] }; bikes.push(...extra.bikes); autos.push(...extra.autos); for (const e of extra.stalls) kinds[e.k].at.push(e); // placed by hand in js/landmarks/
    for (const k of kinds) U.scatter(k.geo, mat, k.at, false, { tile: 200, to: 380 }); U.scatter(bike, mat, bikes.filter((b, i) => i % 5 < 3), true, { tile: 130, to: 240 }); U.scatter(scooter, mat, bikes.filter((b, i) => i % 5 > 2), true, { tile: 130, to: 240 });
    const folk = [['#b8453f', '#2b3b59'], ['#d9d4c8', '#39424f'], ['#c24d7c', '#e6dfd0', 1], ['#3f6d9e', '#5b5245'], ['#e2b04a', '#7a3b52', 1]].map(([a, b, l]) => ({ geo: person(a, b, l), at: [] })); // customers at the stalls
    for (const k of kinds) for (const e of k.at) for (let n = Math.floor(rnd() * 3.4); n > 0; n--) { const t = (rnd() - .5) * Math.min(1.8, k.hw * 1.4), o = k.hd + .45 + rnd() * .35, x = e.x + Math.cos(e.r) * t + Math.sin(e.r) * o, z = e.z - Math.sin(e.r) * t + Math.cos(e.r) * o; if (!U.nearRoad(x, z, .25, true)) pick(folk).at.push({ x, z, s: .94 + rnd() * .1, r: e.r + Math.PI + (rnd() - .5) * 1.2 }); }
    for (const f of folk) U.scatter(f.geo, mat, f.at, false, { tile: 200, to: 150 }); U.scatter(auto, mat, autos, true, { tile: 200, to: 350 }); // small things are dropped once they are only a few pixels tall
    const pole = prop(q => { box(q, 0, 0, 0, 8.6, .11, .11, '#a9a69e'); box(q, 0, 0, 8.15, 8.27, .95, .05, '#6e6a64'); for (const x of [-.75, 0, .75]) cyl(q, x, 8.33, 0, .05, .14, '#7b3f2c', 6); box(q, .2, 0, 5.9, 6.5, .1, .14, '#55595c'); });
    const poleT = prop(q => { for (const x of [-.7, .7]) box(q, x, 0, 0, 8.6, .1, .1, '#a9a69e'); box(q, 0, 0, 8.15, 8.27, 1.05, .05, '#6e6a64'); box(q, 0, 0, 4.2, 4.3, .85, .3, '#6e6a64'); box(q, 0, 0, 4.3, 5.35, .45, .32, '#7d8786'); for (let i = -4; i <= 4; i++) box(q, i * .1, .36, 4.45, 5.2, .015, .07, '#6b7574'); for (const x of [-.25, 0, .25]) cyl(q, x, 5.5, 0, .05, .3, '#7b3f2c', 6); box(q, .7, .18, 1.3, 2, .2, .1, '#8d9494'); }); // with a transformer
    const poleC = prop(q => { cyl(q, 0, 4.3, 0, .1, 8.6, '#8f8b83', 8); box(q, 0, 0, 8.15, 8.27, .95, .05, '#6e6a64'); for (const x of [-.75, 0, .75]) cyl(q, x, 8.33, 0, .05, .14, '#e4e2dc', 6); for (const [x, y, r] of [[.22, 6.3, .26], [.2, 6.1, .2], [-.2, 6.45, .22]]) blob(q, new T.TorusGeometry(r, .035, 4, 12), [x, y, .12], [1, 1, 1], C('#1b1b1d')); box(q, 0, .16, 5.4, 5.75, .16, .08, '#d8d6cf'); }); // round, with coiled cable
    const kind = i => i % 9 === 4 ? 1 : i % 3 === 1 ? 2 : 0; [pole, poleT, poleC].forEach((g, n) => U.scatter(g, mat, poles.filter((p, i) => kind(i) === n), false, { tile: 250, to: 600 }));
    const wm = new T.LineBasicMaterial({ color: '#1b1b1d' }); let nw = 0; for (const [k, l] of wires) { const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute(l, 3)); const m = new T.LineSegments(w, wm), [i, j] = k.split(',').map(Number); W.group.add(m); W.lods.push({ m, x: (i + .5) * 400, z: (j + .5) * 400, half: 200, from: 0, to: 450 }); nw += l.length / 6; }
    // striped awnings over the shopfronts
    const tiles = new Map(), CL = [['#b3322a', '#f0e9da'], ['#2b6a9e', '#f0e9da'], ['#2b7a4b', '#efe7cf'], ['#c98a1e', '#f3ead2'], ['#4a4f55', '#d8d6cf']]; let na = 0;
    for (const w of U.awnings) {
      const n = Math.max(1, Math.round(w.L / 4)), k = Math.floor(w.a[0] / 400) + ',' + Math.floor(w.a[1] / 400); let q = tiles.get(k); if (!q) tiles.set(k, q = new U.Geo()); const ux = (w.b[0] - w.a[0]) / w.L, uz = (w.b[1] - w.a[1]) / w.L;
      for (let i = 0; i < n; i++) { if (rnd() < .38) continue; const t0 = w.L * i / n + .15, t1 = w.L * (i + 1) / n - .15, m = Math.max(2, Math.round((t1 - t0) / .55)), [a, b] = pick(CL), out = 1.05 + rnd() * .35, at = (t, o, y) => [w.a[0] + ux * t + w.nx * o, y, w.a[1] + uz * t + w.nz * o]; na++;
        for (let j = 0; j < m; j++) { const x0 = t0 + (t1 - t0) * j / m, x1 = t0 + (t1 - t0) * (j + 1) / m, kc = C(j % 2 ? a : b); quad(q, at(x1, out, 2.12), at(x0, out, 2.12), at(x0, .02, 2.5), at(x1, .02, 2.5), kc); quad(q, at(x0, out, 2.12), at(x1, out, 2.12), at(x1, .02, 2.5), at(x0, .02, 2.5), kc); quad(q, at(x1, out, 1.95), at(x0, out, 1.95), at(x0, out, 2.12), at(x1, out, 2.12), kc); } }
    }
    for (const q of tiles.values()) W.group.add(q.mesh(M.paint));
    W.stats.life = { stalls: kinds.map(k => k.at.length), bikes: bikes.length, autos: autos.length, poles: poles.length, wires: nw, awnings: na };
    S.items = { stalls: kinds.flatMap(k => k.at), bikes, autos, poles };
  };
})();