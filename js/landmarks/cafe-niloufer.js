// Cafe Niloufer, Raidurg. Photos and measurements: reference/cafe-niloufer/SOURCES.md.
// Blue curtain wall in a pale gold frame, open louvred screen along the top with the big gold sign.
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { quad, beam, blob, face } = K;
  const A = [-720.9, 1303.5], B = [-751, 1276], C0 = [-758.9, 1277.1], D = [-753.8, 1312.6], E = [-719.3, 1309], H = 22, LOUV = 15.7;
  window.Landmarks.push({
    name: 'Cafe Niloufer', spot: { x: -720, z: 1249, face: [-737, 1290] },
    claim() { const b = K.claim(b => Math.hypot(b.cx + 741, b.cz - 1295) < 9 && b.A > 500 && b.A < 1300); b.name = 'Cafe Niloufer'; b.h = H; b.photo = true; this.b = b; },
    build() {
      const { U, M } = K, G = () => new U.Geo(), C = U.col, p = G(), gl = G(), roof = G(), conc = G(), green = G();
      const gold = C('#d8cba2'), slat = C('#3a3d42'), blue = [.1, .33, .66], dusk = [.13, .26, .45], dark = C('#1e2329');
      const F = face(A, B), sides = [face(B, C0), face(C0, D), face(D, E), face(E, A)], L = F.L, bays = [0, 6.2, 31.6, L];
      const curtain = (f, top) => { // three storeys: tall panes, a narrow spandrel row, thin dark joints
        const n = Math.max(2, Math.round(f.L / 1.08)); f.rect(gl, 0, f.L, 0, top, 0, blue, 1 / 9); for (const y of [5, 8.7, 12.4]) f.rect(gl, 0, f.L, y - .5, y + .5, .02, dusk, 1 / 9);
        for (let i = 0; i <= n; i++) beam(p, f.at(f.L * i / n, .2, .05), f.at(f.L * i / n, top, .05), .045, .07, slat); for (const y of [2.6, 4.5, 5.5, 6.4, 8.2, 9.2, 11.9, 12.9]) if (y < top) beam(p, f.at(0, y, .05), f.at(f.L, y, .05), .045, .07, slat);
      };
      curtain(F, LOUV); for (const f of sides) curtain(f, LOUV);
      { const s0 = 31.6, top = H - .3; F.rect(gl, s0, L, LOUV, top, 0, blue, 1 / 9); F.rect(gl, s0, L, 15.5, 16.55, .02, dusk, 1 / 9); for (let i = 30; i <= 38; i++) beam(p, F.at(L * i / 38, LOUV, .05), F.at(L * i / 38, top, .05), .045, .07, slat); for (const y of [15.5, 16.55, 19.15]) beam(p, F.at(s0, y, .05), F.at(L, y, .05), .045, .07, slat); F.box(conc, s0, L - .1, LOUV, top, -8, -.1, C('#a8a9a7')); } // the right-hand bay is glazed to the top

      // open screen of dark slats on posts, in the gold frame
      for (const f of [F, ...sides]) {
        const L = f.L, e = f === F ? 31.6 : L, n = Math.max(1, Math.round(e / 4)); for (let y = LOUV + .3, i = 0; y < H - .5; y += .42, i++) f.box(p, 0, e, y, y + (i % 4 ? .1 : .22), -.12, .1, slat);
        for (let i = 0; i <= n; i++) beam(p, f.at(e * i / n, LOUV, -.2), f.at(e * i / n, H - .3, -.2), .16, .16, slat);
        f.box(p, -.25, L + .25, H - .3, H + .15, -.9, .75, gold); { const y = H - .3; quad(p, f.at(-.25, y, -.9), f.at(L + .25, y, -.9), f.at(L + .25, y, .75), f.at(-.25, y, .75), gold); } f.box(p, 0, e, LOUV - .1, LOUV + .12, -.2, .12, slat); f.box(p, -.2, .2, 0, H, -.2, .7, gold);
      }
      for (const s of bays.slice(1)) F.box(p, s - .2, s + .2, 0, H, -.1, .7, gold);
      U.fill(roof, this.b.o, [], LOUV, .1, C('#9b9c9a')); const mid = F.at(L / 2, 0, -13); conc.box(mid[0], mid[2], LOUV, LOUV + 3.6, 7, 3.2, F.u[0], F.u[2], C('#a8a9a7'));

      // sign: gold letters on a dark board; the word has level tops and an arched foot, CAFE stands on a narrower panel
      {
        const [c, g] = U.canvas(2048, 1040), X = 1007, gold1 = '#dfa650', cond = '"Bahnschrift Condensed", Bahnschrift, Impact, sans-serif'; g.fillStyle = '#2b2624'; g.fillRect(0, 277, 2048, 763); g.fillRect(729, 0, 564, 1040);
        const put = (g, t, x, y, w, h, col, font) => { g.save(); g.font = `700 200px ${font}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const m = g.measureText(t); g.translate(x, y); g.scale(w / m.width, h / m.actualBoundingBoxAscent); g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); };
        const [c2, g2] = U.canvas(1928, 624); put(g2, 'NILOUFER', 964, 622, 1920, 620, gold1, cond); for (let x = 0; x < 1928; x += 4) g.drawImage(c2, x, 0, 4, 624, 35 + x, 329, 4, 486 + 138 * (x / 964 - 1) ** 2);
        put(g, 'CAFE', X, 288, 417, 269, '#d9a14c', cond); put(g, 'SINCE 1978', X, 965, 903, 87, '#eceae4', 'Arial, sans-serif'); g.strokeStyle = gold1; g.lineWidth = 9; g.beginPath(); g.arc(1996, 270, 40, 0, 7); g.stroke(); g.font = '700 54px Arial'; g.textAlign = 'center'; g.fillStyle = gold1; g.fillText('R', 1996, 290);
        const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const s = G(), a = F.at(13.3, 0, .55), b = F.at(25.1, 0, .55); s.wall(a[0], a[2], b[0], b[2], 15.6, 21.6, 15.6, 21.6, F.n[0], F.n[2], 0, 1, 0, 1, [1, 1, 1]); W.group.add(s.mesh(window.Air.flag(new T.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .5, alphaTest: .5 }), 'AIR_SIGN', '1.'))); F.box(p, 13.3, 25.1, 15.6, 20, .1, .52, C('#2b2624')); F.box(p, 17.5, 20.75, 20, 21.6, .1, .52, C('#2b2624'));
      }
      // entrance box, planter with hedge, palms and the teal umbrellas; anything that would touch a road is left out
      const free = (q, r) => !U.nearRoad(q[0], q[2], r, true);
      { const q = F.at(3.4, 0, 2.6); if (free(q, 3.4)) { F.box(gl, .4, 6.4, 0, 4.6, 0, 4.8, [.03, .07, .14]); F.box(p, .3, 6.5, 4.6, 4.85, 0, 4.95, gold); for (const s of [.4, 1.9, 3.4, 4.9, 6.4]) F.box(p, s - .04, s + .04, 0, 4.6, 4.75, 4.86, slat); F.box(p, .4, 6.4, 2.6, 2.68, 4.75, 4.86, slat); const a = F.at(.4, 0, 4.8), b = F.at(6.4, 0, 4.8); U.solid(a[0], a[2], b[0], b[2], 0, 4.6, 'wall'); } }
      for (let s = 12; s < L - 1; s += 1.5) { const q = F.at(s, 0, 5), e = F.at(s + 1.5, 0, 5); if (!free(q, 1.2) || !free(e, 1.2)) continue; F.box(conc, s, s + 1.5, 0, 1.35, 4.3, 5.7, C('#9a9994')); for (let k = 0; k < 2; k++) blob(green, new T.IcosahedronGeometry(1, 1), F.at(s + .4 + k * .8, 1.75 + (s + k) % 2 * .15, 5), [.75, .7, .8], C(k ? '#5f8f33' : '#76a53f')); if (s % 3 === 0) { const a = F.at(s, 0, 5.7), b = F.at(Math.min(L, s + 3), 0, 5.7); U.solid(a[0], a[2], b[0], b[2], 0, 1.3, 'wall'); } }
      for (const s of [9, 15, 21, 27, 33]) { const q = F.at(s, 0, 8.2); if (!free(q, .8)) continue; beam(p, q, [q[0], 2.1, q[2]], .13, .13, C('#8a7a58')); for (let i = 0; i < 9; i++) { const a = i * .7, d = [Math.cos(a), Math.sin(a)], m = [q[0] + d[0] * .7, 2.9, q[2] + d[1] * .7], t = [q[0] + d[0] * 1.5, 2.3, q[2] + d[1] * 1.5], o = [q[0], 2.1, q[2]]; for (const [x, y] of [[o, m], [m, t]]) beam(green, x, y, .3, .04, C('#7ea33c')); } U.solid(q[0], q[2], q[0], q[2], 0, 2, 'pier').r = .12; }
      for (const [s, d] of [[8.4, 4.4], [11, 7]]) { const q = F.at(s, 0, d); if (!free(q, 2)) continue; beam(p, q, [q[0], 3.2, q[2]], .08, .08, slat); for (const [y, r, h] of [[2.55, 1.9, .55], [3.05, .9, .35]]) for (let i = 0; i < 8; i++) { const v = k => [q[0] + Math.cos(k * Math.PI / 4) * r, y, q[2] + Math.sin(k * Math.PI / 4) * r], a = v(i), b = v(i + 1), o = [q[0], y + h, q[2]], n = K.unit([a[0] + b[0] - 2 * q[0], r * 2.4, a[2] + b[2] - 2 * q[2]]); for (const w of [[a, o, b], [b, o, a]]) for (const t of w) green.v(t[0], t[1], t[2], n[0], n[1], n[2], 0, 0, C('#1f6f6c')); } }
      for (const d of [4, 12, 20, 28]) for (const s of [2, 12, 22, 32, 40]) { const q = F.at(s, 0, d); U.keep(q[0], q[2], 6); }
      W.group.add(p.mesh(M.paint), gl.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .1, metalness: .45, envMapIntensity: 1.15 })), roof.mesh(M.solid), conc.mesh(M.concrete), green.mesh(M.solid));
    }
  });
})();
