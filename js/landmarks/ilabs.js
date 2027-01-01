// iLabs campus by the western end of the cable bridge: the egg-shaped glass Oval Office, iLabs Centre with its rounded end, and the small building with dark panels on its roof.
// Outlines are OpenStreetMap's. Shapes and colours come from two open aerial photos (reference/durgam-cheruvu-bridge/SOURCES.md, iMahesh, CC BY-SA 4.0). Sides the photos do not show repeat the ones they do.
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { quad, face, claim } = K, LITE = window.LITE;
  const hash = (a, k) => { const q = Math.sin(a * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); };
  window.Landmarks.push({
    name: 'iLabs Oval Office', spot: { x: 491, z: 1574, face: [467, 1541] },
    claim() {
      const at = (x, z, a) => claim(b => Math.hypot(b.cx - x, b.cz - z) < 9 && Math.abs(b.A - a) < 250);
      this.b = at(467, 1541, 1182); this.c = at(341, 1497, 3628); this.d = at(411, 1429, 2347); this.b.h = 20.5; this.c.h = 39.5; // both from satellite heights
    },
    build() {
      const { U } = K, C = U.col, p = new U.Geo(), gl = new U.Geo(), white = C('#eceae4'), teal = C('#3f8583'), dark = C('#1c3336'), cream = C('#d8ccb2'), ribC = C('#8d8f8c'), line = C('#9fb9b6');
      { // the egg: rings of an oval, widest a little above the ground
        const cx = 466.5, cz = 1539.5, H = 20.5, A = 28.4, B = 12.5, l = Math.hypot(7, 60), ax = 7 / l, az = 60 / l, N = LITE ? 32 : 56;
        const S = [[0, .93], [.08, .975], [.18, 1], [.3, .995], [.42, .965], [.54, .91], [.66, .83], [.77, .73], [.86, .615], [.92, .52], [.965, .4], [1, .24]];
        const s = t => { let i = 0; while (i < S.length - 2 && t > S[i + 1][0]) i++; const [a, b] = [S[i], S[i + 1]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); };
        const pt = (k, t, out = 0) => { const q = k / N * Math.PI * 2, r = s(t), c = Math.cos(q), d = Math.sin(q), g = (s(Math.min(1, t + .03)) - s(Math.max(0, t - .03))) / (Math.min(1, t + .03) - Math.max(0, t - .03)) / H; let nu = c / A, nv = d / B; const m = Math.hypot(nu, nv); nu /= m; nv /= m; const ny = -g * (A * c * nu + B * d * nv), L = Math.hypot(1, ny), a = A * r * c + nu * out, b = B * r * d + nv * out; return { p: [cx + ax * a - az * b, t * H + ny / L * out, cz + az * a + ax * b], n: [(ax * nu - az * nv) / L, ny / L, (az * nu + ax * nv) / L] }; };
        const patch = (g, k0, k1, t0, t1, col, out = 0) => { const q = [pt(k0, t0, out), pt(k1, t0, out), pt(k1, t1, out), pt(k0, t1, out)], e = (a, b) => b.map((v, i) => v - a[i]), x = K.cross(e(q[0].p, q[1].p), e(q[0].p, q[3].p)), f = x[0] * q[0].n[0] + x[1] * q[0].n[1] + x[2] * q[0].n[2] > 0; for (const i of f ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) g.v(...q[i].p, ...q[i].n, i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0, col); };
        const R = 14, CAP = .86; for (let r = 0; r < R; r++) for (let k = 0; k < N; k++) { const v = hash(k, r), t0 = CAP * r / R, t1 = CAP * (r + 1) / R; patch(gl, k, k + 1, t0, t1, U.mul(teal, (.72 + .34 * r / R) * (.9 + v * .2))); }
        for (const t of [.005, .2, .4, .6]) for (let k = 0; k < N; k++) patch(p, k, k + 1, t, t + .022, dark, .05); // the floors show through as dark bands
        if (!LITE) { for (let r = 1; r < R; r++) for (let k = 0; k < N; k++) patch(p, k, k + 1, CAP * r / R - .002, CAP * r / R + .002, line, .035); for (let k = 0; k < N; k++) for (let r = 0; r < R; r++) patch(p, k - .03, k + .03, CAP * r / R, CAP * (r + 1) / R, line, .03); }
        for (const [t0, t1] of [[CAP, .92], [.92, .965], [.965, 1]]) for (let k = 0; k < N; k++) patch(p, k, k + 1, t0, t1, white); for (let k = 0; k < N; k++) patch(p, k + .3, k + .7, .885, .97, ribC, .04); // white cap with slots, flat top
        const top = Array.from({ length: N }, (_, k) => { const q = pt(k, 1).p; return [q[0], q[2]]; }); U.fill(p, top, [], H, .1, cream);
      }
      // white bands and ribbon windows, floor by floor
      const bands = (o, y0, y1, fl, roof, sill = .52) => { const n = Math.max(1, Math.round((y1 - y0) / fl)), h = (y1 - y0) / n; o.forEach((a, i) => { const b = o[(i + 1) % o.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .1) return; let f = face(a, b); const m = f.at(L / 2, 0, .4); if (U.inPoly(o, m[0], m[2])) f = face(b, a);
          for (let j = 0; j < n; j++) { const y = y0 + j * h, g = y + h * sill; f.rect(p, 0, L, y, g, .12, white); const w = Math.max(1, Math.round(L / 3.2)); for (let k = 0; k < w; k++) { f.rect(gl, L * k / w, L * (k + 1) / w, g, y + h, 0, U.mul(C('#2d4a4e'), .8 + hash(k + i, j) * .4)); if (k && !LITE) f.rect(p, L * k / w - .06, L * k / w + .06, g, y + h, .05, white); } }
          f.rect(p, 0, L, y1, y1 + 1, .12, white); }); U.fill(p, o, [], y1 + .05, .1, roof); };
      { // iLabs Centre: eight floors to the rounded end, one more block behind it
        const o = this.c.o, top = 33; bands(o, 0, top, 4.1, cream);
        const cut = [], side = q => (355 - q[0]) * .8 + (1490 - q[1]) * .6; o.forEach((a, i) => { const b = o[(i + 1) % o.length], u = side(a), v = side(b); if (u > 0) cut.push(a); if (u > 0 !== v > 0) { const t = u / (u - v); cut.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
        bands(cut, top, 38.5, 5.5, C('#77797a')); for (const [x, z, hx, hz, h] of [[318, 1480, 5, 3, 3.2], [333, 1492, 3, 3, 2.4], [300, 1466, 4, 2.5, 2.6]]) if (U.inPoly(cut, x, z)) p.box(x, z, 38.5, 38.5 + h, hx, hz, .8, .6, C('#d9d8d2'));
      }
      { // the low building: four floors, rows of dark panels on the roof
        const o = this.d.o, h = this.d.h; bands(o, 0, h - 1.2, 4, C('#b9b6ac')); const cx = this.d.cx, cz = this.d.cz; for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const x = cx + i * 4.4, z = cz + j * 3.4, e = 2.6; if (![[e, e], [e, -e], [-e, e], [-e, -e]].every(k => U.inPoly(o, x + k[0], z + k[1]))) continue; quad(gl, [x - 2, h + .5, z + 1.5], [x + 2, h + .5, z + 1.5], [x + 2, h + 1.3, z - 1.5], [x - 2, h + 1.3, z - 1.5], C('#1a2230')); }
      }
      W.group.add(p.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .65 })), gl.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .1, metalness: .5 })));
    }
  });
})();