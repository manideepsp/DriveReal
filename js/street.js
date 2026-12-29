// Everything at street level that is not a building: real place names, stalls, parked bikes, awnings and overhead wires.
// Names on buildings come only from OpenStreetMap (data/map.js and data/places.js). Stalls carry generic words, never a business name.
(function () {
  'use strict';
  const T = THREE, W = window.World, S = window.Street = {};

  // ------------------------------------------------------------------ names
  S.names = function (U, M) {
    const { quad, beam } = W.landmarkKit, text = [], boards = new U.Geo(), frame = new U.Geo(), letters = new U.Geo();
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
        put(b.name, 40, h, e, e.L / 2, b.h + .45 + h * .6, -.3, DARK[Math.floor(Math.abs(b.cx * 7 + b.cz)) % 4]);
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
      const x = X / 10, z = Z / 10, unit = width(s, 30) / 30 * 1.25; let hit = null;
      for (const b of U.bldGrid.at(x, z)) {
        if (b.skip || b.custom || b.name === s || b.type === 'roof' || b.type === 'train_station' || b.h < 3) continue; const inside = U.inPoly(b.o, x, z);
        for (const e of edges(b)) { if (e.L < 2.6) continue; const n = U.nearest({ ax: e.a[0], az: e.a[1], bx: e.c[0], bz: e.c[1] }, x, z); if (!inside && n.d > 9) continue; const f = facing(e), score = (inside ? 0 : 30) + n.d - f * 2.5; if (!hit || score < hit.score) hit = { b, e, t: n.t * e.L, score, i: b.o.indexOf(e.a) }; }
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
      quad(letters, at(w, -h), at(-w, -h), at(-w, h), at(w, h), t.colour, 1, [t.r.x / AW, 1 - (t.r.y + t.r.h) / c.height, (t.r.x + t.r.w) / AW, 1 - t.r.y / c.height]);
    }
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    const lm = letters.mesh(new T.MeshStandardMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); lm.castShadow = false;
    W.group.add(boards.mesh(M.paint), frame.mesh(M.paint), lm); W.stats.names = nb; W.stats.places = np; W.stats.atlas = c.height;
  };

  S.life = function () {};
})();