// T-Hub (phase 2): a grey panelled block floating over a dark recessed floor and a second block, with a steel frame on the roof.
// Heights and proportions were measured from two open photos; see reference/t-hub/SOURCES.md for sources and guesses.
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { quad, beam, sign, face, blob, claim } = K;
  const LOW = 18, SOFFIT = 22, TOP = 36, FRAME = 39.5; // metres, from the photos; the frame's top agrees with the mapped height
  const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  window.Landmarks.push({
    name: 'T-Hub', spot: { x: -636, z: 1395, face: [-540, 1350] },
    claim() { const b = this.b = claim(b => Math.hypot(b.cx + 512.6, b.cz - 1327.8) < 6 && b.A > 3000); b.h = FRAME; b.photo = true; /* passed a separate review against the photos on 30 December 2026 */ K.U.keep(-622, 1388, 12); K.U.keep(-600, 1378, 9); },
    build() {
      const { U } = K, C = U.col, b = this.b, near = (x, z) => b.o.reduce((a, p) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? p : a);
      const w = near(-559, 1350), s = near(-527, 1375), e = near(-465, 1307), n = near(-499, 1279); // the four corners
      const SW = face(w, s), SE = face(s, e), NE = face(e, n), NW = face(n, w), all = [SW, SE, NE, NW], p = new U.Geo(), gl = new U.Geo(), steel = new U.Geo(); // the steel buffer also holds the signs
      const wall = (f, y0, y1, open) => { // metal panels in a loose chequer, with paler rows where windows sit behind the mesh
        const nx = Math.round(f.L / 1.7), ny = Math.round((y1 - y0) / 1.42), sx = f.L / nx, sy = (y1 - y0) / ny; f.rect(p, 0, f.L, y0, y1, 0, C('#33373e')); if (open) { const a = f.L - sx; for (let q = 0; q < 3; q++) f.rect(p, a + .12, f.L - .12, 26.6 + q * 3.13, 26.6 + (q + 1) * 3.13 - .3, .03, C('#8b939d')); for (const x of [a + .05, a + sx / 2, f.L - .08]) f.box(p, x - .05, x + .05, 26.4, y1, 0, .12, C('#4a515c')); for (let y = 26.4; y < y1; y += 1.04) f.box(p, a, f.L, y, y + .07, 0, .12, C('#4a515c')); }
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          if (open && i >= nx - 1 && j >= 3) continue; // openwork at the end of the block, drawn below
          const r = hash(i + f.L, j + y0), dark = j % 3 !== 1 && (i + (j % 3 ? 1 : 0)) % 2 === 0, c = C(dark ? '#424852' : j % 3 === 1 ? '#535b67' : '#4a515c') /* window rows between rows of alternating panels */; f.rect(p, i * sx + .03, (i + 1) * sx - .03, y0 + j * sy + .03, y0 + (j + 1) * sy - .03, dark ? .03 : .07, U.mul(c, .98 + r * .04)); }
      };
      for (const f of all) { wall(f, 4.6, LOW, false); wall(f, SOFFIT, TOP, f === SW);
        f.rect(gl, 0, f.L, 0, 4.4, -.1, [.05, .065, .08]); f.box(p, 0, f.L, 4.35, 4.65, -.1, .15, C('#44464b')); for (let q = 0; q <= f.L; q += 3.4) f.box(p, Math.max(0, q - .09), Math.min(f.L, q + .09), 0, 4.4, -.1, .08, C('#3a3c40')); // street level: guessed
        f.box(p, 0, f.L, LOW, LOW + .9, -.12, 0, C('#4f545c')); f.box(p, 0, f.L, TOP, TOP + .25, -.4, .1, C('#55575c')); }
      // points inside the plan: a along the short south-west side, d away from it
      const at = (a, d, y) => [w[0] + SW.u[0] * a + SE.u[0] * d, y, w[1] + SW.u[2] * a + SE.u[2] * d], S = SW.L, D = SE.L;
      U.fill(p, b.o, [], LOW, .1, C('#77797c')); U.fill(p, b.o, [], TOP, .1, C('#8b8d8f')); const under = [w, s, e, n].map(q => [q[0], SOFFIT, q[1]]); quad(p, ...under, C('#2f3135')); quad(p, ...under.reverse(), C('#2f3135'));
      const cr = [at(5, 6, 0), at(S - 9, 6, 0), at(S - 9, D - 8, 0), at(5, D - 8, 0)].map(q => [q[0], q[2]]); // the recessed floor between the blocks
      cr.forEach((q, i) => { const f = face(q, cr[(i + 1) % 4]); f.rect(gl, 0, f.L, LOW, SOFFIT, 0, [.045, .055, .065]); for (let x = 0; x <= f.L; x += 3) f.box(p, Math.max(0, x - .08), Math.min(f.L, x + .08), LOW, SOFFIT, 0, .1, C('#2b2d31')); });
      for (const [a, d] of [[2.5, 14], [S - 3, 20], [2.5, 40], [S - 3, 46], [2.5, 66], [S - 3, 72]]) { const q = at(a, d, 0); p.box(q[0], q[2], LOW, SOFFIT, .4, .4, SW.u[0], SW.u[2], C('#3c3e43')); }
      // open steel frame round the roof
      const grey = C('#54575b'), F0 = [3, 3], F1 = [S * .83, D - 2], side = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.round(L / 1.2), P = (t, y) => at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, y); for (let i = 0; i <= k; i++) beam(steel, P(i / k, TOP), P(i / k, FRAME), .12, i % 4 ? .12 : .3, grey); for (const [y, h] of [[FRAME, .28], [TOP + 1.9, .22], [TOP + .9, .1]]) beam(steel, P(0, y), P(1, y), .16, h, grey); };
      side([F0[0], F0[1]], [F1[0], F0[1]]); side([F1[0], F0[1]], [F1[0], F1[1]]); side([F1[0], F1[1]], [F0[0], F1[1]]); side([F0[0], F1[1]], [F0[0], F0[1]]);
      for (const [a, d, x, z, h] of [[S * .42, 20, 6, 8, 2.4], [S * .45, 48, 7, 10, 2.7], [S * .4, 74, 5, 6, 2.2]]) { const q = at(a, d, 0); p.box(q[0], q[2], TOP, TOP + h, x, z, SW.u[0], SW.u[2], C('#9a9d9f')); } beam(steel, at(4.5, 5, TOP), at(4.5, 5, TOP + 7.6), .12, .12, grey);
      // round signs on both sides of the west corner: the state emblem as a plain disc, and the hub's red ring
      const disc = (f, s0, y, r, rim, body) => { const q = f.at(s0, y, .12), rot = [0, Math.atan2(f.n[0], f.n[2]), 0], base = new T.Matrix4().compose(new T.Vector3(...q), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(1, 1, 1)), put = (R, z, c) => blob(steel, new T.CylinderGeometry(R, R, .16, 32).rotateX(Math.PI / 2), [0, 0, z], [1, 1, 1], C(c), [0, 0, 0], base); put(r, .1, rim); put(r * .9, .16, body); return base; };
      const eb = disc(SW, 2.9, 31, 2.2, '#8fa39b', '#dfe6e0'); { const ring = (R, z, c) => blob(steel, new T.TorusGeometry(R, .07, 6, 32), [0, 0, z], [1, 1, 1], C(c), [0, 0, 0], eb); ring(1.45, .27, '#5e7a70'); const bar = (x, y, x1, y1, t) => { const v = q => new T.Vector3(q[0], q[1], .28).applyMatrix4(eb).toArray(); beam(steel, v([x, y]), v([x1, y1]), t, t, C('#5e7a70')); }; for (const x of [-.7, -.35, .35, .7]) bar(x, -.8, x, .45, .13); bar(-.9, .5, .9, .5, .16); bar(-.9, -.85, .9, -.85, .14); }
      disc(NW, NW.L - 2.9, 31, 2.2, '#b3262d', '#f0efec'); { const q = NW.at(NW.L - 2.9, 31, .42); sign('T-Hub', q[0], q[1], q[2], NW.n[0], NW.n[2], 1.75, { color: '#b3262d', weight: 800 }); }
      const panel = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: 0 });
      W.group.add(p.mesh(panel), steel.mesh(panel), gl.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .1, metalness: .5 })));
    }
  });
})();
