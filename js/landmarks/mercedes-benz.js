// Mercedes-Benz showroom (Mahavir Motors), Madhapur. Photos: reference/mercedes-benz/SOURCES.md.
// Green glass showroom under a dark canopy, blue ribbon-glazed floors above, white sheet-metal hall on the roof.
(function () {
  'use strict';
  const W = window.World, K = W.landmarkKit, { quad, beam, plate, sign, face } = K;
  const A = [1288.4, 765.4], B = [1281.3, 783.1], C0 = [1301.5, 791.1], D = [1308.6, 773.4], CAN = 10.2, TOP = 17.6, FRONT = 23, REAR = 21.9;
  window.Landmarks.push({
    name: 'Mercedes-Benz Showroom', spot: { x: 1283, z: 722, face: [1297, 768] },
    claim() { const b = K.claim(b => Math.hypot(b.cx - 1294.9, b.cz - 778.3) < 6 && b.A > 300); b.name = 'Mercedes-Benz Showroom'; b.h = 23; b.photo = true; this.b = b; },
    build() {
      const { U, M } = K, G = () => new U.Geo(), C = U.col, p = G(), gl = G(), pan = G(), roof = G(), sheet = G(), white = C('#e2e5e6'), dark = C('#23282b'), green = [1.1, 1.08, .78], pale = [1.5, 1.6, 1.2], blue = [.5, .92, 1.25], lite = C('#8fb5ac');
      const F = face(D, A), S = face(A, B), R = face(C0, D), Q = face(B, C0), text = (f, t, s, y, h, c, out, o = {}) => { const q = f.at(s, y, out); return sign(t, q[0], q[1], q[2], f.n[0], f.n[2], h, Object.assign({ color: c }, o)); };

      // showroom: tall green glass in three bays with spandrels, posts and fins
      for (const [f, street] of [[F, 1], [S, 1], [R, 0], [Q, 0]]) {
        const L = f.L; if (!street) { f.rect(pan, 0, L, 0, TOP, 0, white, 1 / 6); for (let y = 2; y < TOP - 2; y += 3.7) for (let s = 2; s < L - 3; s += 4.6) f.box(gl, s, s + 2.4, y, y + 1.5, -.1, .06, [.6, .7, .75]); continue; }
        const E = f === F ? L : 13.5, mid = f === F ? [L * .28, L * .7] : [L * .35, L * .35];
        f.rect(gl, 0, mid[0], .3, CAN, 0, green, 1 / 9, 1 / 13.6); f.rect(gl, mid[1], E, .3, CAN, 0, green, 1 / 9, 1 / 13.6); if (f === F) { f.rect(gl, mid[0], mid[1], .3, CAN, -.55, green, 1 / 9, 1 / 13.6); for (const s of mid) f.box(p, s - .06, s + .06, 0, CAN, -.6, .05, dark); }
        f.box(p, -.1, L + .1, 0, .35, -.2, .3, C('#4b4f50')); for (const [y, y1] of [[4.6, 5.5], [8.1, 8.7]]) { f.box(gl, 0, mid[0], y, y1, -.1, .08, pale); f.box(gl, mid[1], E, y, y1, -.1, .08, pale); if (f === F) f.box(gl, mid[0], mid[1], y, y1, -.7, -.47, pale); }
        if (f === S) { f.rect(p, E, L, .3, CAN, .02, C('#8d9396')); for (const y of [.4, 3.9, 7.4]) { f.box(pan, E, L - 1, y, y + 1.1, 0, .2, white); f.rect(gl, E + .4, L - 1.3, y + 1.2, y + 2.7, .06, [.35, .42, .45], 1 / 9); } f.box(p, E - .1, E + .1, 0, CAN, 0, .25, C('#c9cdd0')); }
        for (let s = 0; s <= E + .01; s += E / 6) { const o = f === F && s > mid[0] + .1 && s < mid[1] - .1 ? -.5 : .06; beam(p, f.at(s, .3, o), f.at(s, CAN, o), .05, .1, C('#6c827b')); }
        for (const s of f === F ? [.25, mid[0], mid[1], L - .25] : [L * .35, L * .7, L - .25]) { beam(p, f.at(s, 0, .6), f.at(s, CAN + .1, .6), .34, .34, dark); f.box(p, s - .2, s + .2, CAN - 1.9, CAN - 1.7, .38, .82, C('#c9cdd0')); beam(p, f.at(s, CAN - 1.6, .6), f.at(s, CAN + .15, 2.2), .12, .12, dark); }
      }
      // entrance, blank banner and the names on the glass
      F.box(p, F.L * .4, F.L * .62, 4.1, 4.4, -.4, 1.7, dark); F.rect(gl, F.L * .4, F.L * .62, .3, 4.1, -.45, [.3, .36, .36], 1 / 9); for (const s of [.4, .47, .55, .62]) beam(p, F.at(F.L * s, .3, -.4), F.at(F.L * s, 4.1, -.4), .1, .1, C('#c7cbcc'));
      F.box(p, F.L * .38, F.L * .62, 5.7, 8, .2, .32, C('#1f2529')); for (const s of [.38, .62]) beam(p, F.at(F.L * s, 5.8, -.4), F.at(F.L * s, 5.8, .3), .08, .08, dark); F.box(p, F.L * .84, F.L * .97, 2.9, 4.7, .15, .25, C('#24282b'));
      text(F, 'Mercedes-Benz', F.L * .162, 8.1, 1.25, '#f6f7f6', .85, { weight: 400, font: 'Georgia, "Times New Roman", serif', glow: .25 }); text(F, 'AMG', F.L * .2, 6.5, 1.45, '#f6f7f6', .85, { weight: 900, font: '"Arial Black", Arial, sans-serif', glow: .25 });
      for (let i = 0; i < 5; i++) { const s = F.L * .04 + i * .38, a = F.at(s, 6.02, .85), b = F.at(s + .55, 6.98, .85); beam(p, a, b, .13, .05, white); }
      text(F, 'Mahavir Motors', F.L * .84, 8.1, 1.1, '#f6f7f6', .85, { glow: .25 });

      // dark canopy round the two street sides, rising a little to the front
      { const o0 = F.at(-.8, CAN + .1, -.2), o1 = F.at(-.8, CAN + .75, 2.8), c = [[F.at(F.L, 0, 2.8)[0] + S.n[0] * 2.8, CAN + .75, F.at(F.L, 0, 2.8)[2] + S.n[2] * 2.8]], a = [A[0], CAN + .1, A[1]], s0 = S.at(S.L + .8, CAN + .1, -.2), s1 = S.at(S.L + .8, CAN + .75, 2.8), dn = q => [q[0], q[1] - .28, q[2]];
        for (const [i, j, k, l] of [[o0, a, c[0], o1], [a, s0, s1, c[0]]]) { quad(p, i, j, k, l, C('#a9adb0')); quad(p, l, k, j, i, C('#a9adb0')); const m = [i, j, k, l].map(dn); quad(p, m[3], m[2], m[1], m[0], C('#33393c')); quad(p, m[0], m[1], m[2], m[3], C('#33393c')); }
        beam(p, [o1[0], CAN + .62, o1[2]], [c[0][0], CAN + .62, c[0][2]], .14, .34, C('#a9adb0')); beam(p, [c[0][0], CAN + .62, c[0][2]], [s1[0], CAN + .62, s1[2]], .14, .34, C('#a9adb0')); }

      // office floors: blue glass between light slats, in a white panelled frame
      for (const f of [F, S]) { const L = f.L; f.rect(pan, 0, L, CAN, TOP, .1, white, 1 / 5); f.rect(gl, 1, L - 1, CAN + .5, TOP - .75, .16, blue, 1 / 8, 1 / 6.6); const n = 6, h = (TOP - 1.25 - CAN) / n; for (let i = 0; i <= n; i++) { const y = CAN + .5 + i * h; f.box(p, 1, L - 1, y, y + .15, .12, .42, C('#c9cdd0')); f.box(p, 1, L - 1, y - .07, y, .12, .36, C('#2b3a44')); } for (let s = 1; s <= L - .9; s += (L - 2) / 14) beam(p, f.at(s, CAN + .5, .2), f.at(s, TOP - .75, .2), .05, .07, C('#8fb6cf')); f.box(p, -.05, L + .05, TOP - .1, TOP + .15, -.3, .2, white); }
      text(F, 'LUXURY HOME CINEMA', F.L * .16, TOP - .35, .5, '#33383c', .16); F.box(p, F.L * .35, F.L * .66, TOP - 1.25, TOP + .1, .1, .3, C('#17191b')); text(F, 'MAHAVIR SOUND ROOM', F.L * .505, TOP - .6, .72, '#f2f2f0', .34, { weight: 400 }); text(F, 'SMART HOME AUTOMATION', F.L * .83, TOP - .35, .5, '#33383c', .16);
      S.box(p, S.L * .37, S.L * .68, TOP - 1.25, TOP + .1, .1, .3, C('#17191b')); text(S, 'MERIDIAN', S.L * .525, TOP - .6, .9, '#f2f2f0', .34, { weight: 'italic 700' });

      // roof deck and the white metal hall: a box with one gentle slope down to the rear, and the tall white pillar behind it
      U.fill(roof, this.b.o, [], TOP, .1, C('#a7a8a5'));
      const w = C('#eceeed'), P = (s, y, d) => F.at(s, y, -d), L = F.L, a = 1, b = L - 1, f0 = 1.6, f1 = S.L - 1.4, two = (...q) => { quad(sheet, ...q, w, .5); quad(sheet, ...q.slice().reverse(), w, .5); };
      two(P(a, TOP, f0), P(b, TOP, f0), P(b, FRONT, f0), P(a, FRONT, f0)); two(P(b, TOP, f1), P(a, TOP, f1), P(a, REAR, f1), P(b, REAR, f1)); for (const s of [a, b]) two(P(s, TOP, f0), P(s, TOP, f1), P(s, REAR, f1), P(s, FRONT, f0));
      two(P(a - .3, FRONT + .06, f0 - .3), P(b + .3, FRONT + .06, f0 - .3), P(b + .3, REAR + .06, f1 + .3), P(a - .3, REAR + .06, f1 + .3)); for (const [q, r] of [[P(a - .3, FRONT, f0 - .3), P(b + .3, FRONT, f0 - .3)], [P(b + .3, FRONT, f0 - .3), P(b + .3, REAR, f1 + .3)], [P(b + .3, REAR, f1 + .3), P(a - .3, REAR, f1 + .3)], [P(a - .3, REAR, f1 + .3), P(a - .3, FRONT, f0 - .3)]]) beam(p, q, r, .12, .2, C('#4a5053'));
      for (const s of [3.9, 8.2, 12.6]) F.box(p, s, s + 1.2, TOP + .35, TOP + 1.35, -1.62, -1.5, C('#3c4347'));
      S.box(pan, S.L - 1, S.L + .05, 0, 22, -1, .35, white);
      // paved forecourt with flag poles
      for (const s of [-2, -.4, 1.2]) { const q = F.at(s, 0, 5); if (!U.nearRoad(q[0], q[2], .6, true)) { beam(p, q, [q[0], 6, q[2]], .08, .08, C('#c5c9cb')); const t = F.at(s - .9, 0, 5); quad(p, [q[0], 3.4, q[2]], [t[0], 3.2, t[2]], [t[0], 5.7, t[2]], [q[0], 5.9, q[2]], C('#1d2124')); quad(p, [q[0], 5.9, q[2]], [t[0], 5.7, t[2]], [t[0], 3.2, t[2]], [q[0], 3.4, q[2]], C('#1d2124')); } }
      for (const d of [8, 18, 28]) for (const s of [0, L / 2, L]) { const q = F.at(s, 0, d); U.keep(q[0], q[2], 7); } for (const d of [7, 16]) { const q = S.at(S.L / 2, 0, d); U.keep(q[0], q[2], 7); }
      W.group.add(p.mesh(M.paint), gl.mesh(M.glass), pan.mesh(M.panel), roof.mesh(M.solid), sheet.mesh(M.sheet));
    }
  });
})();
