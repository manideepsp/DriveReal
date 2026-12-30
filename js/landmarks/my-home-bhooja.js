// My Home Bhooja, Hyderabad: six residential towers, the clubhouse and the Sri Trivikrama Perumal temple.
// Measured from Wikimedia Commons photos whose camera positions were solved against the mapped outlines; see reference/my-home-bhooja/SOURCES.md.
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { quad, beam, sign, blob } = K;
  const F = 3.01, Y0 = 2.15, at = k => Y0 + F * k; // storey height, and the height of floor line k
  const C1 = at(5), C2 = at(11), C2B = at(13), C3 = at(22), C3B = at(24), C4 = at(31), TOP = at(37), LEDGE = at(36) + .7, CROWN = 117.6; // cornice lines; the middle west wings have their own
  const EX = [.985, -.171], TURN = Math.atan2(.171, .985); // the towers stand 9.85 degrees off the map grid
  const A = [[-796.3, 1463, 0], [-766.1, 1667.7, 0], [-704.4, 1453.1, Math.PI], [-672.9, 1652.8, Math.PI]], B = [[-784.6, 1568.5, 0], [-683.2, 1553.4, 0]]; // centre and half turn of each tower
  const COLS = [['win', 288], ['balc', 288], ['grid', 224], ['strip', 224], ['panel', 240], ['ribs', 96], ['plain', 128], ['stone', 160], ['rail', 224], ['small', 176]];

  // Clubhouse: drawn in units of 1.218 m, e east and d south of the main block's north-west corner; club() gives the world position.
  const CK = 1.218, CE = 72, CD = 11.5, CW = 14.2, CAM = [-902.847, 1367.988], cu = [.9931, -.1176], cv = [.1176, .9931], clubLocal = (e, d) => [-817.2 + cu[0] * e + cv[0] * d, 1385.8 + cu[1] * e + cv[1] * d], club = (e, d) => clubLocal(e, d).map((q, i) => CAM[i] + CK * (q - CAM[i]));

  // One wall seen from outside: s runs left to right in metres, y up, out is the distance in front of the wall.
  function face(a, b) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, 0, (b[1] - a[1]) / L], n = [-u[2], 0, u[0]];
    return { L, u, n, at: (s, y = 0, out = 0) => [a[0] + u[0] * s + n[0] * out, y, a[1] + u[2] * s + n[2] * out] };
  }
  const slab = (g, x, z, y0, y1, hx, hz, u, c) => { // box with an underside, for anything seen from below
    g.box(x, z, y0, y1, hx, hz, u[0], u[1], c); if (y0 < .1) return; const q = (i, j) => [x + u[0] * hx * i - u[1] * hz * j, y0, z + u[1] * hx * i + u[0] * hz * j]; quad(g, q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), [c[0] * .6, c[1] * .6, c[2] * .6]);
  };
  // Moulding swept along a path that has the building on its right; prof is [distance out, height] from the bottom up.
  function sweep(put, path, y, prof, cols, closed) {
    const N = path.length, dir = i => { const a = path[(i + N) % N], b = path[(i + 1 + N) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const off = path.map((p, i) => { const d0 = closed || i > 0 ? dir(i - 1) : dir(0), d1 = closed || i < N - 1 ? dir(i) : dir(N - 2), a = [d0[1], -d0[0]], b = [d1[1], -d1[0]], k = 1 + a[0] * b[0] + a[1] * b[1]; return k < .1 ? a : [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; });
    const P = (i, q) => [path[i][0] + off[i][0] * q[0], y + q[1], path[i][1] + off[i][1] * q[0]];
    for (let i = 0; i < (closed ? N : N - 1); i++) { const j = (i + 1) % N; for (let k = 0; k + 1 < prof.length; k++) put(P(j, prof[k]), P(i, prof[k]), P(i, prof[k + 1]), P(j, prof[k + 1]), cols[k % cols.length]); }
  }

  // ---------------------------------------------------------------- tower skin: one atlas, a column per kind of bay, four storeys tall
  function atlas(U) {
    const w = 2048, S = 256, h = S * 4, [mc, g] = U.canvas(w, h), [oc, o] = U.canvas(w, h), [, k] = U.canvas(w, h), panes = [], rnd = U.rnd, uv = {};
    g.clearRect(0, 0, w, h); o.fillStyle = 'rgb(0,225,0)'; o.fillRect(0, 0, w, h); k.fillStyle = '#808080'; k.fillRect(0, 0, w, h);
    const paint = (x, y, a, b, c, lift, rough, metal = 0) => { g.fillStyle = c; g.fillRect(x, y, a, b); if (lift !== undefined) { k.fillStyle = `rgb(${lift},${lift},${lift})`; k.fillRect(x, y, a, b); } if (rough !== undefined) { o.fillStyle = `rgb(0,${rough},${metal})`; o.fillRect(x, y, a, b); } };
    const pane = (x, y, a, b, c, m = 120) => { paint(x, y, a, b, c, 70, 22, m); panes.push([Math.round(x), Math.round(y), Math.round(a), Math.round(b), (rnd() - .5) * .02, (rnd() - .5) * .02]); };
    const window_ = (x, y, a, b, split) => { // white frame, two tall sashes over a low row of small panes
      paint(x - 5, y - 5, a + 10, b + 10, '#efeee8', 175, 150); const low = b * .24, tone = () => `hsl(${206 + rnd() * 6},${14 + rnd() * 10}%,${32 + rnd() * 20}%)`;
      let q = x; for (const f of split) { const c = tone(); pane(q + 2, y + 2, a * f - 4, b - low - 5, c); if (rnd() < .5) { g.fillStyle = `rgba(226,226,220,${.25 + rnd() * .35})`; g.fillRect(q + 2 + (rnd() < .5 ? 0 : a * f * .5), y + 2, a * f * .45, b - low - 5); } pane(q + 2, y + b - low, a * f - 4, low - 3, tone()); q += a * f; }
    };
    const draw = {
      win(x, y, a, r) { paint(x, y, a, S, '#d9cdb4', 128); g.fillStyle = 'rgba(70,50,25,.18)'; g.fillRect(x, y, a, 14); window_(x + a * .15, y + 34, a * .7, 148, r % 2 ? [.27, .46, .27] : [.5, .5]); g.fillStyle = 'rgba(70,50,25,.25)'; g.fillRect(x + a * .12, y + 187, a * .76, 8); },
      small(x, y, a) { paint(x, y, a, S, '#c9baa0', 128); window_(x + a * .22, y + 58, a * .56, 112, [.5, .5]); g.fillStyle = 'rgba(60,45,25,.22)'; g.fillRect(x, y + S - 5, a, 3); },
      balc(x, y, a, r) { // deep shade, glazed doors at the back; some flats have closed the balcony in
        paint(x, y, a, S, '#8d8170', 128); const q = g.createLinearGradient(0, y, 0, y + S); q.addColorStop(0, 'rgba(12,9,7,.86)'); q.addColorStop(.55, 'rgba(16,13,10,.6)'); q.addColorStop(1, 'rgba(20,16,12,.3)'); g.fillStyle = q; g.fillRect(x, y, a, S);
        const l = r === 2 ? .08 : .3, wide = r === 2 ? .84 : .58; for (let i = 0; i < 3; i++) pane(x + a * (l + wide * i / 3) + 3, y + 62, a * wide / 3 - 6, 150, `hsl(210,${8 + rnd() * 10}%,${r === 2 ? 40 : 17 + rnd() * 9}%)`, 60);
        g.fillStyle = r === 2 ? '#dedcd4' : '#9b968b'; for (let i = 0; i <= 3; i++) g.fillRect(x + a * (l + wide * i / 3) - 3, y + 60, 6, 154); g.fillRect(x + a * l, y + 58, a * wide, 6);
      },
      grid(x, y, a) { paint(x, y, a, S, '#1d262e', 175, 90, 60); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) pane(x + a * i / 5 + 4, y + S * j / 3 + 4, a / 5 - 8, S / 3 - 8, `hsl(${203 + rnd() * 6},${20 + rnd() * 6}%,${55 + rnd() * 6}%)`, 110); },
      strip(x, y, a) { // glass spandrel, and a dark window with pale sashes
        for (const [t, b] of [[0, 74], [178, 78]]) for (let i = 0; i < 2; i++) pane(x + a * i / 2 + 1, y + t + 2, a / 2 - 2, b - 4, `hsl(${204 + rnd() * 6},27%,${50 + rnd() * 6}%)`, 110);
        paint(x, y + 72, a, 108, '#1b232a', 160, 80, 60); paint(x + a * .16, y + 82, a * .72, 92, '#b9c4ca', 170, 110); for (let i = 0; i < 2; i++) pane(x + a * (.175 + i * .355), y + 86, a * .335, 84, `hsl(208,18%,${19 + rnd() * 10}%)`, 120);
        paint(x, y, a, 3, '#1f2830', 170); },
      panel(x, y, a) { paint(x, y, a, S, '#d9cdb4', 128); paint(x + 20, y + 28, a - 40, 158, '#c4a67e', 175); paint(x + 26, y + 34, a - 52, 146, '#ddd3bd', 118); g.fillStyle = 'rgba(70,50,25,.16)'; g.fillRect(x, y, a, 12); g.fillRect(x, y + 192, a, 8); },
      ribs(x, y, a) { paint(x, y, a, S, '#41201a', 60); for (let i = 0; i < 4; i++) { const r = x + a * (i + .5) / 4 - a * .085; paint(r, y, a * .17, S, '#7d4335', 215); g.fillStyle = 'rgba(255,205,175,.24)'; g.fillRect(r + 2, y, 4, S); } for (const q of [40, 168]) paint(x, y + q, a, 5, '#a88a72', 190); },
      plain(x, y, a) { paint(x, y, a, S, '#f3f1ec', 128); },
      stone(x, y, a) { paint(x, y, a, S, '#efeae2', 128); for (let r = 0; r < 10; r++) { const q = y + r * 25.6; paint(x, q, a, 2, '#b9ab95', 95); for (let i = 0; i < 2; i++) paint(x + a * (i * .5 + (r % 2 ? .25 : 0)), q, 2, 26, '#b9ab95', 95); g.fillStyle = `rgba(${rnd() < .5 ? '255,250,240' : '150,115,80'},${rnd() * .1})`; g.fillRect(x, q + 2, a, 23); } },
      rail(x, y, a) { const c = '#1c1c1d'; paint(x, y + 108, a, 9, c, 200, 130, 40); paint(x, y + 131, a, 4, c); paint(x, y + 201, a, 6, c); for (let i = 0; i < 18; i++) paint(x + a * i / 18, y + 108, 6, 96, c); g.strokeStyle = c; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + a * (i + .5) / 6, y + 167, 12, 0, 6.3); g.stroke(); } }
    };
    let x = 0; for (const [n, a] of COLS) { for (let r = 0; r < 4; r++) draw[n](x, r * S, a, r); uv[n] = [(x + 5) / w, (x + a - 5) / w]; x += a; }
    { const x0 = Math.round(uv.plain[0] * w) - 5; for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(110,90,60,${rnd() * .035})`; g.fillRect(x0 + rnd() * 120, 0, 2 + rnd() * 5, h); } for (let r = 0; r < 4; r++) { g.fillStyle = 'rgba(90,70,45,.1)'; g.fillRect(x0, r * S, 128, 2); } }
    const orm = U.texture(oc, false, 4), m = new T.MeshStandardMaterial({ map: U.texture(mc, true, 16), roughnessMap: orm, metalnessMap: orm, normalMap: U.normalMap(k, w, h, 2.4, panes, 8), roughness: 1, metalness: 1, vertexColors: true, alphaTest: .3, envMapIntensity: 1.1 });
    return { m, uv };
  }

  // ---------------------------------------------------------------- tower walls
  function skin(U, uv) {
    const C = U.col, one = [1, 1, 1], cream = C('#dccdb6'), stone = C('#d3c0a2'), tan = C('#c89f76'), cap = C('#bc9a80'), capLit = C('#d2b294'), under = C('#94795f'), shade = (c, k) => U.mul(c, k), V = y => (y - Y0) / (4 * F);
    const skinOf = y => y < C2 - .1 ? ['stone', stone] : ['plain', cream];
    const put = (g, kind, a, b, c, d, col) => { const t = uv[kind]; quad(g, a, b, c, d, col, 1, [t[0], V(a[1]), t[1], V(d[1])]); };
    const flat = (g, a, b, c, d, col) => { const t = uv.plain; quad(g, a, b, c, d, col, 1, [t[0], .02, t[1], .2]); };
    const rect = (g, W1, s0, s1, y0, y1, out, kind, col) => { if (s1 - s0 > .02 && y1 - y0 > .02) put(g, kind, W1.at(s0, y0, out), W1.at(s1, y0, out), W1.at(s1, y1, out), W1.at(s0, y1, out), col); };
    const jamb = (g, W1, s, side, y0, y1, d0, d1, kind, col) => side > 0 ? put(g, kind, W1.at(s, y0, d1), W1.at(s, y0, d0), W1.at(s, y1, d0), W1.at(s, y1, d1), col) : put(g, kind, W1.at(s, y0, d0), W1.at(s, y0, d1), W1.at(s, y1, d1), W1.at(s, y1, d0), col); // reveal at s, facing +s or -s
    const shelf = (g, W1, s0, s1, y0, y1, d0, d1, col, low = .6, top) => { flat(g, W1.at(s0, y0, d1), W1.at(s1, y0, d1), W1.at(s1, y1, d1), W1.at(s0, y1, d1), col); if (top) flat(g, W1.at(s0, y1, d1), W1.at(s1, y1, d1), W1.at(s1, y1, d0), W1.at(s0, y1, d0), col); flat(g, W1.at(s0, y0, d0), W1.at(s1, y0, d0), W1.at(s1, y0, d1), W1.at(s0, y0, d1), shade(col, low)); };
    function arch(g, W1, s0, s1, top, spring, d, kind, col, N = 8) { // arched head filling s0..s1 up to top, with a tan band around it
      const r = (s1 - s0) / 2, m = (s0 + s1) / 2, P = (i, q = 0) => { const a = Math.PI * (1 - i / N); return [m + Math.cos(a) * (r + q), spring + Math.sin(a) * (r + q)]; }, t = uv[kind], mid = (t[0] + t[1]) / 2;
      for (let i = 0; i < N; i++) {
        const a = P(i), b = P(i + 1), e = P(i, .34), f = P(i + 1, .34); const v = (p, o) => W1.at(p[0], p[1], o), n = W1.n;
        for (const [p, y] of [[a], [b], [b, 1], [a], [b, 1], [a, 1]]) { const q = W1.at(p[0], y ? top : p[1], 0); g.v(q[0], q[1], q[2], n[0], n[1], n[2], t[0] + (t[1] - t[0]) * (p[0] - s0) / (s1 - s0), V(q[1]), col); }
        quad(g, v(a, -d), v(b, -d), v(b, 0), v(a, 0), shade(col, .72), 1, [mid, .02, mid, .1]); quad(g, v(a, .07), v(b, .07), v(f, .07), v(e, .07), tan, 1, [uv.plain[0], .02, uv.plain[1], .1]);
      }
    }
    const DEPTH = { W: .5, P: .4, B: 1.5, S: .25, V: .12, R: -.14, A: .3, G: .25 };
    // bays: [kind, s0, s1]. W arched window, P arched blank panel, B balcony, D balcony with an arched top, S plain window, V small window, A small window under an arch, G small window that turns to glass in the crown, R ribbed terracotta strip.
    // secs: [bottom, top, arched, crown]; in the crown the openings are filled with blue glass.
    function wall(g, a, b, secs, bays) {
      const W1 = face(a, b);
      for (const [y0, y1, arched, crown] of secs) {
        const [kind, col] = skinOf(y0), n0 = Math.ceil((y0 - Y0) / F - .01), head = y1 - .95; let s = 0;
        const pier = (a0, a1) => { if (a1 - a0 < .05) return; rect(g, W1, a0, a1, y0, y1, 0, kind, col); };
        for (let [t, s0, s1] of bays) { const D = t === 'D'; if (D) t = 'B';
          pier(s, s0); s = s1; const d = DEPTH[t], w = s1 - s0, ar = arched && (t === 'W' || t === 'P' || t === 'A' || D) && w < 6, spring = head - w / 2, top = ar ? head : t === 'B' || t === 'R' ? y1 : y1 - .35;
          if (t === 'R') { rect(g, W1, s0, s1, y0, y1, .14, 'ribs', one); jamb(g, W1, s0, -1, y0, y1, 0, .14, 'plain', C('#5a2c22')); jamb(g, W1, s1, 1, y0, y1, 0, .14, 'plain', C('#5a2c22')); continue; }
          const back = crown ? { W: 'strip', S: 'strip', G: 'strip', P: 'grid' }[t] : { W: 'win', S: 'win', P: 'panel' }[t], tex = back || (t === 'B' ? 'balc' : 'small');
          rect(g, W1, s0, s1, y0, top, -d, tex, t === 'B' ? one : shade(one, .97));
          const jc = shade(col, t === 'B' ? .5 : crown ? .42 : .86); jamb(g, W1, s0, 1, y0, ar ? spring : top, -d, 0, kind, jc); jamb(g, W1, s1, -1, y0, ar ? spring : top, -d, 0, kind, jc);
          if (ar) { arch(g, W1, s0, s1, y1, spring, d, kind, col); for (const [p, q] of [[s0 - .75, s0], [s1, s1 + .75]]) rect(g, W1, Math.max(0, p), Math.min(W1.L, q), spring - .55, spring, .05, 'plain', tan); }
          else if (top < y1) { rect(g, W1, s0, s1, top, y1, 0, kind, col); flat(g, W1.at(s0, top, -d), W1.at(s1, top, -d), W1.at(s1, top, 0), W1.at(s0, top, 0), shade(col, .6)); }
          for (let k = n0; at(k) < y1 - 1; k++) {
            const y = at(k); if (t === 'B') shelf(g, W1, s0, s1, Math.max(y0, y - .28), y + .3, -d, .04, cream, .2);
            else if (t !== 'V' && (!crown || t === 'A')) shelf(g, W1, s0, s1, y + .08, y + .52, -d, -d + .42, tan);
          }
          if (t === 'B') { rect(g, W1, s0, s1, y0, ar ? spring : y1, -.06, 'rail', one); if (!ar) shelf(g, W1, s0, s1, y1 - .6, y1, -d, 0, cream, .2); }
        }
        pier(s, W1.L);
      }
    }
    // The gaps between paired wings are bridged by arches under the main cornices and by a tie beam every second floor.
    function bridge(g, a, b, heads, ties, deep = .8) {
      const W1 = face(a, b), L = W1.L, e = .35;
      for (const y1 of heads) { const [kind, col] = skinOf(y1 - 4), r = L / 2 - e, spring = y1 - 1 - r; for (const [p, q] of [[0, e], [L - e, L]]) rect(g, W1, p, q, spring - 2.4, y1, 0, kind, col); arch(g, W1, e, L - e, y1, spring, deep, kind, col, 10); }
      for (const y of ties) shelf(g, W1, 0, L, y - .3, y + .3, -deep, 0, cream, .6, 1);
    }
    const PROF = [[0, -.55], [.3, -.5], [.55, -.12], [.85, 0], [.85, .32], [0, .42]], BIG = [[0, -.9], [.35, -.8], [.45, -.1], [1.05, .75], [1.05, 1.25], [.2, 1.5], [-.5, 1.5]];
    const cornice = (g, path, y, big) => sweep((a, b, c, d, col) => flat(g, a, b, c, d, col), path, y, big ? BIG : PROF, big ? [under, tan, cap, capLit, capLit, cream] : [tan, tan, under, cap, capLit]);
    const roof = (g, pts, y) => { const v = pts.map(p => new T.Vector2(p[0], p[1])), t = uv.plain; for (const f of T.ShapeUtils.triangulateShape(v, [])) { const q = f.map(i => pts[i]), up = (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) > 0; for (const p of up ? q : [q[0], q[2], q[1]]) g.v(p[0], y, p[1], 0, 1, 0, t[0], .1, C('#b5aa98')); } };
    return { wall, bridge, cornice, roof, rect, face, cream, tan, shade, one, flat };
  }
  // Copies g into h with one horizontal axis reflected about m.
  function reflect(h, g, axis, m) {
    for (let i = 0; i < g.p.length / 3; i += 3) for (const j of [i, i + 2, i + 1]) {
      const p = g.p.slice(j * 3, j * 3 + 3), n = g.n.slice(j * 3, j * 3 + 3); p[axis] = 2 * m - p[axis]; n[axis] = -n[axis]; h.v(p[0], p[1], p[2], n[0], n[1], n[2], g.u[j * 2], g.u[j * 2 + 1], [g.c[j * 3], g.c[j * 3 + 1], g.c[j * 3 + 2]]);
    }
  }
  const std = [[0, C1, 1], [C1, C2, 1], [C2, C3, 1], [C3, C4, 0], [C4, TOP + .6, 1, 1]], mid = [[0, C1, 1], [C1, C2, 0], [C2, C2B, 1], [C2B, C3B, 1], [C3B, C4, 0], [C4, LEDGE, 1, 1]], east = [[0, C1, 1], [C1, C2, 1], [C2, C3B, 1], [C3B, C4, 0], [C4, TOP + .6, 1, 1]], spine = [[0, C1, 1], [C1, at(12), 1], [at(12), at(23), 1], [at(23), at(30), 0], [at(30), TOP + .6, 1, 1]], bare = [[0, C2, 0], [C2, TOP + .6, 0]];

  // Large tower: 82 m long, four wings towards the street. One half is built twice, the second time mirrored. Plan metres: x east, z south, from the north-west corner.
  function towerA(U, S) {
    const h = halfA(U, S, false), o = new U.Geo(); reflect(o, halfA(U, S, true), 2, 41); for (const k of ['p', 'n', 'u', 'c']) for (const v of o[k]) h[k].push(v);
    S.bridge(h, [50.6, 43], [50.6, 39], [TOP + .5, C4, C3B, C2], []); for (const [y, big] of [[C1], [C2], [C3B], [C4], [TOP + .5, 1]]) S.cornice(h, [[50.7, 39], [50.7, 43]], y, big);
    for (let i = 0; i < h.p.length; i += 3) { h.p[i] -= 25; h.p[i + 2] -= 41; }
    return h;
  }
  function halfA(U, S, south) {
    const g = new U.Geo(), Q = S.wall;
    Q(g, [0, 0], [0, 16.3], std, [['W', 1.5, 6], ['B', 7.3, 10.4], ['W', 12.4, 15.5]]);
    Q(g, [.6, 22.6], [.6, 37], mid, [['W', 1.9, 4.6], ['B', 5.4, 9.2], ['W', 10, 13]]);
    Q(g, [16.5, 0], [0, 0], std, south ? [['W', 1.3, 4.1], ['R', 5.6, 6.4], ['S', 7, 9.8], ['D', 11.6, 15.3]] : [['W', 2.1, 4.1], ['B', 5.2, 8.8], ['R', 8.9, 9.9], ['P', 11, 15.3]]); // the far end differs: photo 3 shows it on the tower behind the clubhouse
    Q(g, [35, 3.9], [16.5, 3.9], std, [['P', 2.3, 5.4], ['R', 7.1, 8.3], ['S', 8.9, 11.8], ['R', 12.5, 13.5], ['W', 14.6, 16.7]]);
    Q(g, [35, 17], [35, 3.9], std, [['W', 1, 3.7], ['B', 4.8, 8.5], ['W', 9.5, 12.2]]);
    Q(g, [50.7, 39], [50.7, 20.8], east, [['W', 1.4, 5.4], ['B', 6.6, 11.6], ['P', 13, 17]]);
    Q(g, [50.7, 20.8], [19.5, 20.8], east, [['R', .5, 2.8], ['B', 3.2, 7.5], ['S', 8.2, 10.9], ['R', 11.6, 12.6], ['W', 13.6, 16.2], ['S', 19, 21.6], ['S', 25, 27.6]]);
    // side walls of the wings, light wells and core
    const V = [['V', 3, 5.2], ['V', 9, 11.2]];
    Q(g, [16.5, 3.9], [16.5, 0], bare, []); Q(g, [0, 16.3], [15.6, 16.3], bare, [['V', 10, 12.2]]); Q(g, [15.6, 22.6], [.6, 22.6], bare, []); Q(g, [.6, 37], [15.6, 37], bare, [['V', 11, 13.2]]);
    Q(g, [15.6, 16.3], [15.6, 22.6], bare, [['V', 2, 4.2]]); Q(g, [15.6, 37], [15.6, 41], bare, []); Q(g, [19.5, 17], [35, 17], bare, V); Q(g, [19.5, 20.8], [19.5, 17], bare, []);
    Q(g, [33, 39], [50.7, 39], bare, [['V', 3, 5.2], ['V', 10, 12.2]]); Q(g, [33, 29.5], [33, 39], bare, []); Q(g, [28.6, 29.5], [33, 29.5], bare, [['V', 1, 3.2]]); Q(g, [28.6, 39], [28.6, 29.5], bare, [['V', 3, 5.2]]); Q(g, [19.1, 39], [28.6, 39], bare, [['V', 3.5, 5.7]]); Q(g, [19.1, 41], [19.1, 39], bare, []);
    S.bridge(g, [.45, 16.3], [.45, 22.6], [C4, C2], [28, 26, 24, 22, 20, 18, 16, 14, 12].map(at));
    // cornices: they run on across the arched gap, and turn a short way round the free corners
    const north = [[1.2, 16.3], [0, 16.3], [0, 0], [16.5, 0], [16.5, 3.9], [35, 3.9], [35, 17], [33.6, 17]], join = [[1.8, 37], [.6, 37], [.6, 16.3], [0, 16.3], ...north.slice(2)], wing = [[1.8, 37], [.6, 37], [.6, 22.6], [1.8, 22.6]], e2 = [[31, 20.8], [50.7, 20.8], [50.7, 39]];
    for (const y of [C1, C3]) S.cornice(g, north, y); for (const y of [C2, C4]) S.cornice(g, join, y); for (const y of [C2B, C3B, LEDGE + .1]) S.cornice(g, wing, y); for (const y of [C1, C2, C3B, C4]) S.cornice(g, e2, y);
    S.cornice(g, [[19.5, 41], [15.6, 41], [15.6, 16.3], ...north.slice(1, 7), [19.5, 17]], TOP + .5, 1); S.cornice(g, [[19.5, 20.8], [50.7, 20.8], [50.7, 39], [33, 39]], TOP + .5, 1);
    // glazed crown of the two middle wings
    const crown = [[14, 37], [.6, 37], [.6, 22.6], [14, 22.6]], cr = [[LEDGE, CROWN, 0]]; Q(g, crown[2], crown[1], [[LEDGE, CROWN, 0]], []); const F1 = S.face(crown[2], crown[1]); S.rect(g, F1, .3, 7.2, LEDGE + .5, CROWN - .3, .06, 'grid', [.7, .7, .72]); S.rect(g, F1, 7.2, 14.1, LEDGE + .5, CROWN - .3, .06, 'grid', [.7, .7, .72]);
    Q(g, crown[1], crown[0], [[TOP, CROWN, 0]], []); Q(g, crown[3], crown[2], [[TOP, CROWN, 0]], []); Q(g, crown[0], crown[3], [[TOP, CROWN, 0]], []); S.cornice(g, [[14, 37], [.6, 37], [.6, 22.6], [14, 22.6]], CROWN - .2, 1); S.roof(g, crown, CROWN + .6);
    S.roof(g, [[0, 0], [16.5, 0], [16.5, 3.9], [35, 3.9], [35, 17], [19.5, 17], [19.5, 20.8], [50.7, 20.8], [50.7, 39], [33, 39], [33, 29.5], [28.6, 29.5], [28.6, 39], [19.1, 39], [19.1, 41], [15.6, 41], [15.6, 16.3], [0, 16.3]], TOP + .6);
    for (const [x, z, a, b, t] of [[21, 9, 4, 3, 4], [40, 28, 4, 3, 3.6]]) { const o = [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]]; for (let i = 0; i < 4; i++) Q(g, o[(i + 1) % 4], o[i], [[TOP, TOP + t + 1, 0]], []); S.roof(g, o, TOP + t + 1); } // lift rooms: not visible in any photo
    return g;
  }
  // Smaller tower: two bars joined by a narrow spine.
  function towerB(U, S) {
    const h = new U.Geo(), Q = S.wall;
    const bar = notch => { // west half of a bar, seen from the north, then mirrored
      const g = new U.Geo(), o = new U.Geo(), m = 20.2; Q(g, [0, 0], [0, 17.4], std, notch ? [['W', 1.2, 4.8], ['B', 6, 10.9], ['P', 12.4, 16.5]] : [['P', .9, 5], ['B', 6.5, 11.4], ['W', 12.6, 16.2]]); // photo 6: both bars read panel, balcony, window from north to south
      Q(g, [notch ? 17.2 : m, 0], [0, 0], east, (notch ? [['P', 0, 0]] : [['S', .8, 2.6], ['P', 0, 0]]).filter(b => b[2]).concat([['P', 2, 6], ['R', 7.6, 8.8], ['S', 9, 13], ['B', 13.2, 17.4], ['R', 17.7, 19.9]].map(([t, a, b]) => notch ? [t, a - 3, b - 3] : [t, a + 0, b + 0]).filter(b => b[1] > (notch ? .2 : 2.8))));
      if (notch) { Q(g, [17.2, 9.6], [17.2, 0], bare, []); Q(g, [m, 9.6], [17.2, 9.6], bare, [['V', .4, 2.4]]); }
      Q(g, [0, 17.4], [19.4, 17.4], east, [['R', 1, 3], ['S', 4, 8], ['S', 9.6, 13.4], ['V', 15.5, 17.7]]);
      const path = [[19.4, 17.4], [0, 17.4], [0, 0], [notch ? 17.2 : m, 0]]; for (const y of [C1, C2, C3B, C4]) S.cornice(g, path, y); S.cornice(g, path, TOP + .5, 1);
      S.roof(g, notch ? [[0, 0], [17.2, 0], [17.2, 9.6], [m, 9.6], [m, 17.4], [0, 17.4]] : [[0, 0], [m, 0], [m, 17.4], [0, 17.4]], TOP + .6);
      reflect(o, g, 0, m); for (const k of ['p', 'n', 'u', 'c']) for (const v of g[k]) o[k].push(v); if (notch) { S.bridge(o, [23.2, 0], [17.2, 0], [TOP + .5, C4, C3B, C2], []); for (const [y, big] of [[C1], [C2], [C3B], [C4], [TOP + .5, 1]]) S.cornice(o, [[17.2, 0], [23.2, 0]], y, big); }
      return o;
    };
    const n = bar(false), s = bar(true); for (const k of ['p', 'n', 'u', 'c']) for (const v of n[k]) h[k].push(v);
    const t = new U.Geo(); reflect(t, s, 2, 34.4); for (let i = 0; i < t.p.length; i += 3) t.p[i] -= 1.9; for (const k of ['p', 'n', 'u', 'c']) for (const v of t[k]) h[k].push(v);
    // spine and its short east wing: no photo shows these, so they repeat the plain parts of the other walls
    const plan = [[19.4, 17.4], [24.5, 17.4], [24.5, 29.3], [39.1, 29.3], [39.1, 42], [24.5, 42], [24.5, 51.4], [19.2, 51.4], [19.2, 46.4], [11.7, 46.4], [11.7, 24.3], [19.4, 24.3]], bays = { 2: [['S', 3, 6], ['S', 9, 12]], 3: [['W', 1, 3.8], ['B', 4.7, 8], ['W', 8.9, 11.7]], 4: [['S', 3, 6], ['S', 9, 12]], 9: [['A', 2.4, 6.6], ['G', 7.9, 14.2], ['A', 15.5, 19.7]], 1: [['V', 4, 6.2]], 5: [['V', 3, 5.2]] };
    plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length]; if (i !== 0 && i !== 6) Q(h, b, a, i === 3 ? east : i === 9 ? spine : bays[i] && i > 1 && i !== 5 ? std : bare, (bays[i] || []).map(([k, p, q]) => { const L = Math.hypot(a[0] - b[0], a[1] - b[1]); return [k, L - q, L - p]; }).reverse()); });
    S.cornice(h, plan.slice(2, 6), C4); S.cornice(h, plan.slice(2, 6), C3B); S.cornice(h, plan.slice(2, 6), C2); S.cornice(h, plan.slice(1, 7), TOP + .5, 1); S.cornice(h, plan.slice(8), TOP + .5, 1); for (const y of [C1, at(12), at(23), at(30)]) S.cornice(h, plan.slice(9, 11), y);
    for (const [a, b] of [[[11.7, 17.4], [11.7, 24.3]], [[9.8, 46.4], [9.8, 51.4]]]) for (let k = 6; k < 36; k++) S.bridge(h, a, b, [], [at(k)]); // open galleries in the two slots beside the spine
    S.roof(h, plan, TOP + .6);
    for (let i = 0; i < h.p.length; i += 3) { h.p[i] -= 20.2; h.p[i + 2] -= 34.6; }
    return h;
  }

  window.Landmarks.push({
    name: 'My Home Bhooja', spot: { x: -889, z: 1368.5, face: [-812, 1440] },
    claim() {
      const near = (x, z) => K.claim(b => Math.hypot(b.cx - x, b.cz - z) < 14 && b.A > 1200 && !b.custom);
      this.towers = [...A, ...B].map(([x, z]) => near(x, z)); this.towers.forEach(b => { b.name = 'My Home Bhooja'; b.h = TOP + 2; b.photo = true; });
      const c = near(-756, 1384) || near(-744, 1381); c.name = 'My Home Bhooja clubhouse'; c.h = 23; c.photo = true; this.club = c;
      c.o = [club(-CW, .4), club(CE + CW, .4), club(CE + CW, 9), club(CE, 9), club(CE, CD), club(0, CD), club(0, 9), club(-CW, 9)]; // photos 3, 8 and 9: the mapped outline is the main block with a terrace wing at each end, about 6 m further south
      if (W.util && T.ShapeUtils.area(c.o.map(p => new T.Vector2(p[0], p[1]))) < 0) c.o.reverse();
    },
    build() {
      const { U, M } = K, C = U.col, { m, uv } = atlas(U), S = skin(U, uv), o = new T.Object3D(); this.tris = 0; // triangle total, for checking
      for (const [make, spots] of [[towerA, A], [towerB, B]]) {
        const one = make(U, S).mesh(m), I = new T.InstancedMesh(one.geometry, m, spots.length); I.castShadow = I.receiveShadow = true;
        spots.forEach(([x, z, r], i) => { o.position.set(x, 0, z); o.rotation.set(0, TURN + r, 0); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.computeBoundingSphere(); W.group.add(I); this.tris += one.geometry.attributes.position.count / 3 * spots.length;
      }
      const G = { p: new U.Geo(), gl: new U.Geo(), st: new U.Geo() };
      clubhouse(U, G, C); temple(U, G, C); this.tris += front(U, G, C, M);
      { // the towers' own name board on the roof of the north-east tower, on a lattice frame, facing north-east
        const u = [.85, .527], c = [-691.8, 1415.8], q = (s, y, o = 0) => [c[0] + u[0] * s - u[1] * o, y, c[1] + u[1] * s + u[0] * o], g = C('#5b5d60'); slab(G.p, c[0], c[1], TOP + 3.6, TOP + 10, 8, .1, u, C('#232322'));
        for (let i = -4; i <= 4; i++) { const s = i * 1.95; beam(G.p, q(s, TOP + .5, .3), q(s, TOP + 10, .3), .14, .14, g); beam(G.p, q(s, TOP + .5, 3), q(s, TOP + 9.4, .3), .12, .12, g); if (i < 4) for (const y of [1, 5]) beam(G.p, q(s, TOP + y, .3), q(s + 2, TOP + y + 3, .3), .1, .1, g); }
        const n = [u[1], -u[0]], a = q(0, 0, -.2); sign('MY HOME', a[0], TOP + 8.8, a[2], n[0], n[1], 1.5, { color: '#e8e4da', font: 'Georgia, serif', weight: 400 }); sign('Bhooja', a[0], TOP + 6, a[2], n[0], n[1], 3.9, { color: '#d3a546', font: 'Georgia, serif', weight: 700 }); }
      G.st.u.fill(0); const ms = [G.p.mesh(M.paint), G.gl.mesh(M.glass), G.st.mesh(M.solid)]; for (const q of ms) this.tris += q.geometry.attributes.position.count / 3; W.group.add(...ms);
    }
  });

  // ---------------------------------------------------------------- clubhouse
  function clubhouse(U, G, C) {
    const p = new U.Geo(), gl = new U.Geo(), E = CE, u = cu, v = cv, P = clubLocal, white = C('#b4b6b8'), lit = C('#c6c8ca'), dim = C('#85888b'), pale = [.78, .6, .52], dark = [.55, .32, .23];
    const box = (e0, e1, d0, d1, y0, y1, c, g = p) => { const m = P((e0 + e1) / 2, (d0 + d1) / 2); slab(g, m[0], m[1], y0, y1, Math.abs(e1 - e0) / 2, (d1 - d0) / 2, u, c); };
    const pane = (g, a, b, y0, y1, w, c) => { const F1 = face(a, b), q = F1.at(0), r = F1.at(F1.L); g.wall(q[0], q[2], r[0], r[2], y0, y1, y0, y1, F1.n[0], F1.n[2], 0, F1.L / w, 0, (y1 - y0) / 14, c); };
    const wallN = (e0, e1, d, y0, y1, c) => pane(gl, P(Math.max(e0, e1), d), P(Math.min(e0, e1), d), y0, y1, 6, c), wallE = (d0, d1, e, y0, y1, c, west, g = gl) => west ? pane(g, P(e, d0), P(e, d1), y0, y1, 12, c) : pane(g, P(e, d1), P(e, d0), y0, y1, 12, c);
    const PROF = [[0, -.15], [.15, 0], [.2, .35], [.75, .85], [.75, 1.15], [0, 1.25]], ledge = (e0, e1, d0, d1, y, prof = PROF) => sweep((a, b, c, d, col) => quad(p, a, b, c, d, col), [P(e0, d1), P(e0, d0), P(e1, d0), P(e1, d1)], y, prof, [dim, white, white, lit, lit], true);
    const BAY = 3.38, post = i => 1 + i * BAY; // 20 equal bays, counted from the roof posts
    // main block: two tall panes to a bay, a double pier on the post line and a single fin between
    box(0, E, .35, CD, 0, 18, white); wallN(.8, E - .8, .3, 0, 18, pale); for (const e of [0, E - .9]) box(e, e + .9, -.1, .9, 0, 18, white);
    for (let i = 0; i <= 20; i++) { const e = post(i); if (i) for (const s of [-.21, .21]) box(e + s - .13, e + s + .13, .02, .4, 0, 18, white); if (i < 20) box(e + 1.66, e + 1.84, 0, .4, 0, 18, lit); }
    ledge(0, E, 0, CD, 17.95); box(0, E, 0, CD, 18.9, 19.15, white);
    // ends above the terraces: two rows of dark windows between piers
    for (const west of [true, false]) { const X = e => west ? e : E - e; for (let i = 0; i < 6; i++) { const d = .4 + i * 2.08; box(X(-.12), X(.3), d, d + .5, 0, 18, lit); if (i < 5) { wallE(d + .5, d + 2.08, X(-.02), 11.7, 14.4, dark, west); wallE(d + .5, d + 2.08, X(-.02), 14.9, 17.7, dark, west); } } box(X(-.08), X(.2), .9, 11.2, 14.4, 14.9, white); }
    // upper storey, set back at the rear
    box(.5, E - .5, .7, 8.6, 19.1, 21.6, white); wallN(.6, E - .6, .62, 19.35, 21.4, pale); for (let e = post(0) + BAY / 2; e < E - 1.5; e += BAY / 2) box(e - .22, e + .22, .45, .8, 19.15, 21.5, lit);
    for (const west of [true, false]) { const X = e => west ? e : E - e; wallE(.8, 8.4, X(.4), 19.35, 21.4, dark, west); for (let i = 1; i < 5; i++) box(X(.3), X(.6), .6 + i * 1.6, .85 + i * 1.6, 19.15, 21.5, lit); }
    ledge(.4, E - .4, .6, 8.7, 21.5); box(.4, E - .4, .6, 8.7, 22.4, 22.65, white);
    // roof frame: posts, a deep beam, a pierced screen in every bay, raised hoods over bays 1, 6-7, 14-15 and 20
    for (let i = 0; i <= 20; i++) { const e = post(i) - .4; box(e, e + .8, 1, 1.8, 22.6, 26.85, lit); box(e + .1, e + .7, 4.9, 5.5, 22.6, 26.85, white); box(e + .2, e + .6, 1.8, 4.9, 26.45, 26.95, white); if (i < 20) lattice(post(i) + 1.08, 1.7); }
    box(.6, post(20) + .4, 1, 1.9, 26.75, 27.35, white); box(.6, post(20) + .4, 4.9, 5.5, 26.75, 27.35, white); box(1, post(20), 5, 5.1, 22.6, 23.2, dim);
    for (const [a, b] of [[0, 1], [5, 7], [13, 15], [19, 20]]) { ledge(post(a) - .45, post(b) + .45, .85, 5.6, 26.8, [[0, 0], [.1, .3], [.4, .65], [.4, .9], [0, 1]]); box(post(a) - .45, post(b) + .45, .85, 5.6, 27.6, 27.85, white); }
    function lattice(e, d) { const w = 1.34, c = C('#a8967c'), n = 4; for (let i = -n; i < n; i++) for (const s of [1, -1]) { const a = Math.max(0, i / n), b = Math.min(1, i / n + 1); if (b - a < .1) continue; const x = t => e + w * (s > 0 ? t : 1 - t), y = t => 23.75 + 3 * (t - i / n), A1 = P(x(a), d), B1 = P(x(b), d); beam(p, [A1[0], y(a), A1[1]], [B1[0], y(b), B1[1]], .1, .1, c); } }
    for (const i of [.5, 5.5, 11.5, 14.5, 16.5, 17.6, 19.5]) { const q = P(post(i), 3.3); blob(p, new T.CylinderGeometry(1.1, 1.1, 1.7, 12), [q[0], 24.2, q[1]], [1, 1.85, 1], C('#5f9c62')); blob(p, new T.SphereGeometry(1.1, 12, 5, 0, 6.3, 0, 1.6), [q[0], 25.75, q[1]], [1, .8, 1], C('#7cb548')); } // green water tanks
    { const q = P(25, 3), g1 = C('#8d9196'); beam(p, [q[0], 27, q[1]], [q[0], 29.6, q[1]], .12, .12, g1); for (const s of [-1, 1]) beam(p, [q[0] + s * .5, 27.4, q[1]], [q[0] + s * .5, 30.2, q[1]], .3, .16, C('#b9bdc0')); beam(p, [q[0] - .5, 28.6, q[1]], [q[0] + .5, 28.6, q[1]], .08, .08, g1); }
    // a terrace wing at each end, glazed below, with an open frame on top
    for (const west of [true, false]) {
      const X = e => west ? e : E - e, L = CW, D = 9, b = (e0, e1, ...r) => box(X(e0), X(e1), ...r);
      b(-L, 0, .75, D, 0, 11.2, white); wallN(X(-L + .1), X(0), .68, 0, 11, pale); for (let i = 0; i <= 8; i++) { const e = -L + i * 1.775; b(e, e + .34, .4, .8, 0, 11.2, lit); if (i < 8) b(e, e + .34, .4, .74, 11.7, 14.2, lit); } b(-L - .2, 0, .2, D + .2, 11.1, 11.7, lit);
      wallE(.9, D - .1, X(-L - .05), 0, 11, dark, west); if (west) wallE(.9, 2.2, -L - .07, 0, 11, C('#4a2c1f'), true, p);
      for (let i = 0; i <= 5; i++) { const d = .4 + i * 1.68; b(-L - .2, -L + .15, d, d + .3, 0, 11.2, lit); b(-L, -L + .34, d, d + .3, 11.7, 14.2, lit); if (i) b(-L, -10.8, d + .03, d + .27, 14.2, 14.45, lit); }
      b(-L - .15, 0, .35, .85, 14.15, 14.7, lit); b(-L - .15, -L + .4, .35, D, 14.15, 14.7, lit); b(-11, -10.7, .5, D, 14.15, 14.7, white);
      for (const [e, d, r] of [[-7.5, 2.4, .9], [-5.4, 2.2, .75], [-3.2, 2.6, 1], [-10, 5, .9]]) { const q = P(X(e), d); blob(p, new T.IcosahedronGeometry(r, 1), [q[0], 11.6 + r, q[1]], [1, .95, 1], C('#4f7a35')); }
    }
    // entrance canopy on seven flared columns, with the club's name standing on its edge
    box(20, 50, -9.2, .2, 4.6, 6, lit); box(19.8, 50.2, -9.4, .2, 5.85, 6.05, white); box(19.9, 50.1, -9.3, .2, 4.55, 4.8, white);
    for (let i = 0; i < 7; i++) { const q = P(23 + i * 4, -6.6); blob(p, new T.LatheGeometry([[.42, 0], [.42, 2.9], [.5, 3.5], [.8, 4.2], [1.15, 4.6]].map(a => new T.Vector2(a[0], a[1])), 8), [q[0], 0, q[1]], [1, 1, 1], white); }
    for (const [from, to] of [[p, G.p], [gl, G.gl]]) { for (let i = 0; i < from.p.length; i += 3) { from.p[i] = CAM[0] + CK * (from.p[i] - CAM[0]); from.p[i + 1] = from.p[i + 1] * CK - .35; from.p[i + 2] = CAM[1] + CK * (from.p[i + 2] - CAM[1]); } for (const k of ['p', 'n', 'u', 'c']) for (const q of from[k]) to[k].push(q); }
    const q = club(34.8, -8.9); sign('CLUB LUXE', q[0], 7.95, q[1], -v[0], -v[1], 1.9, { color: '#e6e2d8', font: 'Georgia, serif', weight: 700 });
  }
  // ---------------------------------------------------------------- Sri Trivikrama Perumal temple
  // Pillared hall on a raised concrete podium. Carved figures are not modelled: niches and medallions carry plain mouldings only.
  function temple(U, { p, st }, C) {
    const stone = C('#c39c8d'), light = C('#d4ae9f'), deep = C('#98736a'), gold = C('#d3a13a'), grey = C('#cdc7ba'), u = [.9931, -.1176], v = [.1176, .9931], O = [-849.7, 1389.9], WID = 16.5, LEN = 18, Y = 7.5, EAVE = 10.35;
    const P = (e, d, y) => { const x = O[0] + u[0] * e + v[0] * d, z = O[1] + u[1] * e + v[1] * d; return y === undefined ? [x, z] : [x, y, z]; };
    const box = (g, e, d, y0, y1, he, hd, c) => { const m = P(e, d); slab(g, m[0], m[1], y0, y1, he, hd, u, c); };
    const yaw = Math.atan2(-u[1], u[0]), turned = (g, prof, seg, e, d, y, c, k = 1, start = 0) => blob(g, new T.LatheGeometry(prof.map(q => new T.Vector2(q[0] * k, q[1] * k)), seg, start), P(e, d, y), [1, 1, 1], c, [0, yaw, 0]);
    const ring = (e0, e1, d0, d1) => [P(e0, d1), P(e0, d0), P(e1, d0), P(e1, d1)], mould = (r, y, prof, cols) => sweep((a, b, c, d, col) => quad(st, a, b, c, d, col), r, y, prof, cols, true);
    // podium
    box(st, 8.6, 13.7, 0, Y, 7.5, 12.8, grey); box(st, 8.6, .95, Y - 1.5, Y + .02, 7.75, .15, C('#b8b2a2')); box(st, -.15, 10.8, 0, EAVE + .15, .25, 7.1, grey); box(st, -.15, 22.1, 0, EAVE - .1, .22, 4.2, C('#a3a19c')); for (let i = 0; i < 9; i++) box(st, -.38, 18.4 + i * .9, .3, EAVE - .1, .012, .02, C('#74726e')); for (const d of [8.4, 13.2]) box(st, -.41, d, .3, EAVE + .1, .012, .02, C('#a29b8e')); // screen wall on the west side
    for (let i = 0; i < 5; i++) box(p, .95, 2.4, 4 + i * .42, 4.24 + i * .42, .12, 1.3, C('#d3cbb8')); box(p, 1.12, 2.4, 3.7, 6.2, .06, 1.4, C('#2c2a27'));
    for (let d = 6; d < 17; d += 1.6) box(p, -.15, d, EAVE + .15, EAVE + 1.05, .025, .025, C('#a9adb0')); for (const y of [.6, 1.05]) box(p, -.15, 11.4, EAVE + y + .1, EAVE + y + .15, .025, 5.5, C('#a9adb0'));
    // pillars
    const pillar = (e, d) => { for (const [y0, y1, h] of [[0, .3, .42], [.3, .42, .36], [.42, .55, .4], [.55, 1.15, .31], [1.15, 1.25, .37], [1.25, 1.75, .28], [1.75, 1.87, .35], [1.87, 2.2, .28], [2.2, 2.32, .36], [2.32, 2.5, .36], [2.5, 2.75, .41]]) box(st, e, d, Y + y0, Y + y1, h, h, h > .35 ? light : stone); for (const s of [-1, 1]) { box(st, e + s * .32, d, Y + .75, Y + 1.05, .03, .14, deep); box(st, e, d + s * .32, Y + .75, Y + 1.05, .14, .03, deep); } };
    const eN = [1.35, 4.2, 12.3, 15.15], dW = [1.35, 4.2, 9, 13.8, 16.65]; for (const e of eN) for (const d of [dW[0], dW[4]]) pillar(e, d); for (const d of dW.slice(1, 4)) for (const e of [eN[0], eN[3]]) pillar(e, d); for (const d of [4.2, 9]) for (const e of [4.2, 12.3]) pillar(e, d);
    // cusped arches in the narrow bays, curved brackets in the wide one
    const cusp = (a, b, t0, t1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) - .56, w = [(b[0] - a[0]) / (L + .56), (b[1] - a[1]) / (L + .56)], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = L / 2, N = 20, pt = (t, q, o) => { const an = Math.PI * (1 - t), k = q ? r : r - .3 - .13 * (1 - Math.abs(Math.sin(t * Math.PI * 5))); return P(m[0] + w[0] * Math.cos(an) * k - w[1] * o, m[1] + w[1] * Math.cos(an) * k + w[0] * o, Y + 1.32 + Math.sin(an) * k * (1.12 / r)); }; for (let i = Math.round(t0 * N); i < Math.round(t1 * N); i++) { const x = i / N, y = (i + 1) / N; quad(st, pt(x, 0, .12), pt(y, 0, .12), pt(y, 1, .12), pt(x, 1, .12), light); quad(st, pt(y, 0, -.12), pt(x, 0, -.12), pt(x, 1, -.12), pt(y, 1, -.12), light); quad(st, pt(x, 0, -.12), pt(y, 0, -.12), pt(y, 0, .12), pt(x, 0, .12), deep); quad(st, pt(y, 1, -.12), pt(x, 1, -.12), pt(x, 1, .12), pt(y, 1, .12), stone); } };
    for (const d of [dW[0], dW[4]]) { cusp([eN[0], d], [eN[1], d], 0, 1); cusp([eN[2], d], [eN[3], d], 0, 1); cusp([eN[1], d], [eN[1] + 2.9, d], 0, .4); cusp([eN[2] - 2.9, d], [eN[2], d], .6, 1); } cusp([eN[3], dW[0]], [eN[3], dW[1]], 0, 1);
    // balustrade
    const post = [[.05, 0], [.085, .06], [.05, .16], [.1, .36], [.045, .58], [.07, .76]]; const rail = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / .3), h = [Math.abs(b[0] - a[0]) / 2 + .09, Math.abs(b[1] - a[1]) / 2 + .09], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; box(st, ...m, Y, Y + .13, ...h, stone); box(st, ...m, Y + .87, Y + 1, ...h, light); for (let i = 0; i < n; i++) { const t = (i + .5) / n; turned(st, post, 6, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Y + .12, stone); } };
    const runs = q => q.slice(1).map((b, i) => [q[i] + .38, b - .38]); for (const [a, b] of runs(eN)) rail([a, dW[0]], [b, dW[0]]); for (const [a, b] of runs(dW).slice(0, 2)) rail([eN[0], a], [eN[0], b]);
    // hall ceiling, sloping eave with its drip edge, and roof slab
    box(st, WID / 2, LEN / 2, EAVE - .12, EAVE + .3, WID / 2 - .9, LEN / 2 - .9, C('#6a4c44')); box(st, WID / 2, 11.6, Y, EAVE, 5.2, 4.8, C('#3a2822')); box(st, WID - 1.2, 11.6, Y, EAVE, .1, 5, C('#4a342d')); // closed sanctum
    mould(ring(.9, WID - .9, .9, LEN - .9), EAVE, [[0, 0], [.9, -.22], [.92, -.02], [.45, .24], [.12, .42], [.12, .56], [.3, .66], [.3, .84], [0, .95]], [C('#7d5d53'), light, stone, stone, stone, light, light, stone]);
    for (let i = 0; i < 110; i++) for (const [e, d, a, b] of [[(i + .5) * WID / 110, -.02, .045, .03], ...(i < 100 ? [[-.02, (i + .5) * LEN / 100, .03, .045]] : [])]) box(st, e, d, EAVE - .32, EAVE - .1, a, b, light);
    const R = EAVE + .95; box(st, WID / 2, LEN / 2, R - .1, R, WID / 2 - .9, LEN / 2 - .9, stone);
    for (let i = 0; i < 60; i++) for (const [e, d, a, b] of [[1 + (i + .5) * (WID - 2) / 60, .72, .07, .06], [.72, 1 + (i + .5) * (LEN - 2) / 60, .06, .07]]) box(st, e, d, EAVE + .57, EAVE + .66, a, b, deep); // dentils under the roof edge
    // small roof shrines
    const kuta = (e, d, y, k) => { for (const [a, b, h] of [[0, .1, .5], [.1, .5, .32], [.5, .6, .52], [.6, .7, .4], [.7, .78, .46], [.78, .88, .32], [.88, .94, .36]]) box(st, e, d, y + a * k, y + b * k, h * k, h * k, h > .45 ? light : stone); for (const i of [-1, 1]) for (const j of [-1, 1]) box(st, e + i * .36 * k, d + j * .36 * k, y + .1 * k, y + .5 * k, .07 * k, .07 * k, stone); turned(st, [[.3, 0], [.34, .08], [.28, .2], [.12, .28], [.07, .32], [.09, .38], [0, .5]], 8, e, d, y + .94 * k, light, k); };
    const horseshoe = (e, d, y, r, ax, dir, t = .1) => { // ring with a plain disc inside, facing along one axis
      const g1 = new T.TorusGeometry(r * .78, r * .22, 4, 10), g2 = new T.CylinderGeometry(r * .7, r * .7, t, 10), rot = ax ? yaw + Math.PI / 2 : yaw, q = P(e, d, y); blob(st, g1, q, [1, 1, 1], light, [0, rot, 0]); g2.rotateX(Math.PI / 2); blob(st, g2, q, [1, 1, 1], C('#bb8c7e'), [0, rot, 0]); turned(st, [[r * .2, 0], [r * .24, r * .15], [0, r * .5]], 6, e, d, y + r * .9, light); };
    const shrine = (e, d, y, ax, dir, k = 1) => { const b = (a, h, y0, y1, o = 0, c = stone) => ax ? box(st, e + dir * o, d, y + y0 * k, y + y1 * k, h * k, a * k, c) : box(st, e, d + dir * o, y + y0 * k, y + y1 * k, a * k, h * k, c); b(.62, .36, 0, .12, 0, light); b(.42, .26, .12, 1, 0, deep); for (const s of [-1, 1]) ax ? box(st, e + dir * .28 * k, d + s * .42 * k, y + .12 * k, y + .85 * k, .07 * k, .08 * k, light) : box(st, e + s * .42 * k, d + dir * .28 * k, y + .12 * k, y + .85 * k, .08 * k, .07 * k, light); b(.6, .36, 1, 1.12, 0, light); b(.5, .3, 1.12, 1.24); b(.55, .32, 1.24, 1.32, 0, light); b(.42, .26, 1.32, 1.46); const g1 = new T.CylinderGeometry(.27 * k, .27 * k, .95 * k, 10); g1.rotateZ(Math.PI / 2); blob(st, g1, P(e, d, y + 1.62 * k), [1, 1, 1], light, [0, ax ? yaw + Math.PI / 2 : yaw, 0]); ax ? horseshoe(e + dir * .34 * k, d, y + .98 * k, .42 * k, ax, dir) : horseshoe(e, d + dir * .34 * k, y + .98 * k, .42 * k, ax, dir); for (const s of [-.4, 0, .4]) ax ? turned(st, [[.05, 0], [.07, .05], [0, .2]], 5, e, d + s * k, y + 1.86 * k, light) : turned(st, [[.05, 0], [.07, .05], [0, .2]], 5, e + s * k, d, y + 1.86 * k, light); };
    const side = (L, place) => { const k = L / WID; for (const s of [1.15, 4.1, 12.4, 15.35]) place('kuta', s * k); for (const s of [2.4, 8.25, 14.1]) place('shrine', s * k); for (const s of [5.6, 6.8, 9.7, 11]) place('disc', s * k); for (let s = 1.2; s < L - 1.1; s += .24) place('bar', s); };
    const put = (ax, line, dir) => (t, s) => { const [e, d] = ax ? [line, s] : [s, line]; if (t === 'kuta') { if (!(ax && (s < 1.5 || s > LEN - 1.5))) kuta(e, d, R, .6); } else if (t === 'shrine') shrine(e, d, R, ax, dir, .62); else if (t === 'disc') horseshoe(e, d, R + .52, .26, ax, dir); else box(st, e, d, R + .08, R + .5, .05, .05, stone); };
    side(WID, put(0, 1.12, -1)); side(WID, put(0, LEN - 1.12, 1)); side(LEN, put(1, 1.12, -1)); side(LEN, put(1, WID - 1.12, 1));
    for (const [e, d, a, b] of [[WID / 2, 1.12, WID / 2 - 1.1, .1], [WID / 2, LEN - 1.12, WID / 2 - 1.1, .1], [1.12, LEN / 2, .1, LEN / 2 - 1.1], [WID - 1.12, LEN / 2, .1, LEN / 2 - 1.1]]) { box(st, e, d, R, R + .09, a, b, light); box(st, e, d, R + .49, R + .58, a, b, light); }
    for (const s of [2.2, 5.4, 8.25, 11.1, 14.3]) { horseshoe(s, .28, EAVE + .28, .22, 0, -1); horseshoe(.28, s * LEN / WID, EAVE + .28, .22, 1, -1); }
    // tower over the sanctum: two storeys, neck and ribbed dome
    const e = 7.4, d = 4.3, h2 = 1.1, tier = (y, h, prof) => mould(ring(e - h, e + h, d - h, d + h), y, prof, [light, stone, light, deep, light, stone]);
    box(st, e, d, R, 13.15, 1.35, 1.35, stone); tier(R, 1.35, [[.35, 0], [.35, .2], [.2, .3], [.28, .42], [.28, .55], [0, .62]]); for (const i of [-1, -.35, .35, 1]) for (const s of [-1, 1]) { box(st, e + i * 1.3, d + s * 1.42, R + .6, 12.95, .1, .09, light); box(st, e + s * 1.42, d + i * 1.3, R + .6, 12.95, .09, .1, light); }
    for (const s of [-1, 1]) { shrine(e, d + s * 1.6, R + .55, 0, s); shrine(e + s * 1.6, d, R + .55, 1, s); for (const t of [-1, 1]) kuta(e + s * 1.65, d + t * 1.65, R + .1, 1); }
    box(st, e, d, 12.9, 14.3, h2, h2, stone); tier(13.35, h2, [[0, -.25], [.16, -.1], [.34, .08], [.46, .2], [.46, .42], [.22, .64], [.22, .85], [0, .95]]); for (const i of [-.9, -.3, .3, .9]) for (const s of [-1, 1]) { horseshoe(e + i, d + s * 1.52, 13.8, .22, 0, s); horseshoe(e + s * 1.52, d + i, 13.8, .22, 1, s); }
    turned(st, [[1.15, 0], [1.15, .1], [.68, .14], [.68, .6], [1, .68], [1.08, .8]], 8, e, d, 14.25, stone, 1, Math.PI / 8); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; box(st, e + Math.cos(a) * .86, d + Math.sin(a) * .86, 14.35, 14.92, .08, .08, light); }
    for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) turned(st, [[.24, 0], [.26, .14], [.13, .2], [.2, .42], [.1, .6], [.13, .72], [0, .9]], 7, e + i * 1.12, d + j * 1.12, 14.28, light, .85); // plain finials where the photo has seated figures
    const dome = [[1.08, 0], [1.14, .08], [1.02, .14], [1.05, .35], [1, .65], [.83, .94], [.54, 1.16], [.28, 1.24], [.33, 1.29], [0, 1.34]], DY = 15.02; turned(st, dome, 24, e, d, DY, stone);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; for (let k = 3; k < 7; k++) { const q = z => P(e + Math.cos(a) * (dome[z][0] + .02), d + Math.sin(a) * (dome[z][0] + .02), DY + dome[z][1]); beam(st, q(k), q(k + 1), .12, .09, light); } }
    for (const s of [-1, 1]) { horseshoe(e, d + s * 1.08, 15.3, .37, 0, s, .16); horseshoe(e + s * 1.08, d, 15.3, .37, 1, s, .16); }
    turned(p, [[.2, 0], [.22, .05], [.1, .1], [.24, .22], [.24, .32], [.09, .44], [.13, .52], [.06, .6], [.08, .7], [0, .74]], 14, e, d, 16.36, gold); { const g1 = new T.CylinderGeometry(.17, .17, .06, 16); g1.rotateX(Math.PI / 2); blob(p, g1, P(e, d, 17.2), [1, 1, 1], gold, [0, yaw, 0]); }
    // gilded flagstaff behind the hall, located from two photos
    { const f = [10.3, 24.9]; turned(p, [[.55, 0], [.55, .3], [.3, .4], [.3, .8], [.16, 1], [.14, 7.4], [.24, 7.5], [.1, 7.65], [.1, 9.2]], 12, ...f, Y, gold); for (const y of [8, 8.4, 8.8]) box(p, ...f, Y + y, Y + y + .07, .62, .12, gold); for (const s of [-.55, 0, .55]) turned(p, [[.05, 0], [.1, .1], [0, .4]], 8, f[0] + s, f[1], Y + 8.88, gold); }
    const q = (a, b) => P(a, b), ed = [[.1, 1], [16.1, 1], [16.1, 26.4], [-.4, 26.4], [-.4, 3.6], [.1, 3.6]]; ed.forEach((a, i) => { const b = ed[(i + 1) % ed.length], A1 = q(...a), B1 = q(...b); U.solid(A1[0], A1[1], B1[0], B1[1], 0, 12, 'wall'); });
  }

  // ---------------------------------------------------------------- street side: boundary wall, gate sign, palms
  function front(U, { p, st }, C, M) {
    const road = x => 1372.3 - (x + 860.9) * .11662, wall = C('#cdb792'), band = C('#b99f78'), clear = (x, z, r) => !U.nearRoad(x, z, r, true), palms = []; // centre line of the carriageway in front
    for (let x = -849; x < -684; x += 4) { if (x >= -809 && x < -718) continue; // the wall stops at the entrance court
      const a = [x, road(x) + 8.6], b = [x + 4, road(x + 4) + 8.6], F1 = face(b, a); if (!clear(a[0], a[1], 1) || !clear(b[0], b[1], 1)) continue; beam(st, [a[0], 1.35, a[1]], [b[0], 1.35, b[1]], .25, 2.7, wall); beam(st, [a[0], 2.78, a[1]], [b[0], 2.78, b[1]], .42, .2, band); beam(st, [a[0], .25, a[1]], [b[0], .25, b[1]], .4, .5, band); const m = F1.at(4, 0, .02); p.box(m[0], m[2], 0, 3.05, .3, .22, F1.u[0], F1.u[2], wall); U.solid(a[0], a[1], b[0], b[1], 0, 3, 'wall');
      const t = F1.at(1.6 + U.rnd() * .8, 0, 1.25); if (clear(t[0], t[2], .3)) palms.push(t);
    }
    for (let x = -786; x < -725; x += 7.5) { const z = road(x) + 7.2; if (clear(x, z, .5)) palms.push([x, 0, z]); }
    { const x = -804, z = road(x) + 7.6; if (clear(x, z, 1.4)) { const a = [.05, -.9987], u = [.9987, .05]; p.box(x, z, 0, .55, .95, .95, u[0], u[1], C('#b6ab98')); p.box(x, z, .55, 3.7, .2, .75, u[0], u[1], C('#37231f')); sign(['MY HOME', 'Bhooja', 'Gate No.', '06'], x - .22, 2.3, z, -1, -.05, .36, { color: '#cdb48a', font: 'Georgia, serif', weight: 400, lead: 1.25 }); U.solid(x, z, x, z, 0, 3, 'pier').r = .9; U.keep(x - 6, z - 1, 5); } }
    // feather palms, one shared shape
    const g = new U.Geo(), bark = C('#8a7a63'), leaf = [C('#56803a'), C('#48702f'), C('#6a9446')]; for (let i = 0; i < 4; i++) beam(g, [Math.sin(i) * .05, i * 1.1, 0], [Math.sin(i + 1) * .05, (i + 1) * 1.1, 0], .22 - i * .02, .22 - i * .02, bark);
    for (let i = 0; i < 15; i++) { const a = i * 2.4, up = 1.6 - (i % 5) * .4, c = Math.cos(a), s = Math.sin(a), q = [[0, 4.3], [.9, 4.7 + up * .6], [1.8, 4.6 + up * .75], [2.5, 3.9 + up * .6]], w = [.04, .2, .24, .03]; for (let k = 0; k < 3; k++) { const e = (j, m) => [c * q[j][0] - s * w[j] * m, q[j][1] - Math.abs(m) * w[j] * .55, s * q[j][0] + c * w[j] * m], mid0 = [c * q[k][0], q[k][1], s * q[k][0]], mid1 = [c * q[k + 1][0], q[k + 1][1], s * q[k + 1][0]]; for (const m of [-1, 1]) { quad(g, mid0, e(k, m), e(k + 1, m), mid1, leaf[i % 3]); quad(g, mid1, e(k + 1, m), e(k, m), mid0, leaf[i % 3]); } } }
    const shape = g.mesh(M.paint).geometry; U.scatter(shape, M.paint, palms.map(t => ({ x: t[0], z: t[2], s: .68 + U.rnd() * .2, r: U.rnd() * 6.3 })));
    for (const [x, z, r] of [[-889, 1372, 9], [-875, 1378, 9], [-868, 1390, 8], [-860, 1376, 7], [-790, 1367, 9], [-775, 1366, 9], [-760, 1364, 9], [-745, 1362, 9], [-757, 1353, 8]]) U.keep(x, z, r); // the photographed views stay open
    return shape.attributes.position.count / 3 * palms.length;
  }
})();
