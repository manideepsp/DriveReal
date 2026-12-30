// ITC Kohenur hotel. Wall lines, floor heights and window positions come from a joint fit of eleven photos, listed in reference/itc-kohenur/SOURCES.md.
// Twelve regular floors of 3.25 m above an open base. Two bent long sides, joined by end walls that lean outwards.
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { beam, plate, sign, blob } = K, rad = Math.PI / 180;
  const H = 53.4, F1 = 48.98, P = 3.25, LEAN = .152, top = i => F1 - (i - 1) * P; // top(i): upper edge of floor row i, counted from the roof down
  const HOTEL = [99, 1541], HALL = [121, 1476], PODIUM = [92, 1563];

  // A straight wall: s runs left to right seen from outside, y up, o is the distance in front of the wall.
  const wall = (x, z, deg, len) => { const a = deg * rad; return { x, z, a, len, u: [Math.cos(a), Math.sin(a)], n: [-Math.sin(a), Math.cos(a)], c0: null, c1: null, open: [] }; };
  const NF = wall(157.1, 1496.6, 128.83), CN = wall(132.1, 1527.83, 181), NW = wall(80, 1526.9, 130.43); // towards the road junction: name wall, middle, far wing
  const SW = wall(57.64, 1582.33, -49.57), SC = wall(90.1, 1546.48, 0), SE = wall(135.21, 1544.97, -49.62); // towards Inorbit Mall Road
  const EW = wall(169, 1505.3, 196.24, 15.9), WW = wall(45.9, 1567.2, 62.3, 20.2); // leaning end walls
  EW.sh = [.637 * LEAN, -.77 * LEAN]; WW.sh = [-.648 * LEAN, .763 * LEAN];
  const bend = (A, B, t) => { // rounded joint of two walls: t metres of each wall are bent
    const d = A.u[0] * B.u[1] - A.u[1] * B.u[0], q = ((B.x - A.x) * B.u[1] - (B.z - A.z) * B.u[0]) / d, w = ((B.x - A.x) * A.u[1] - (B.z - A.z) * A.u[0]) / d;
    let f = B.a - A.a; f = Math.atan2(Math.sin(f), Math.cos(f)); const p = [A.x + A.u[0] * (q - t), A.z + A.u[1] * (q - t)], j = { A, B, t, f, p, r: t / Math.tan(Math.abs(f) / 2) * Math.sign(f), sa: q, sb: w }; A.c1 = j; B.c0 = j;
  };
  bend(NF, CN, 3); bend(CN, NW, 5.4); bend(SW, SC, 4); bend(SC, SE, 5); bend(SE, EW, 2); bend(EW, NF, 2.2); bend(NW, WW, 2.2); bend(WW, SW, 2);
  const arcAt = (j, k) => { const a = j.A.a + j.f * k; return [j.p[0] + j.r * (Math.sin(a) - Math.sin(j.A.a)), j.p[1] - j.r * (Math.cos(a) - Math.cos(j.A.a)), -Math.sin(a), Math.cos(a)]; };
  const at = (F, s, y, o = 0) => { // [x, y, z, normal x, normal z]
    let q; const e = F.sh || [0, 0], b = F.c1 && !F.c1.B.sh && !F.sh ? F.c1 : null, a = F.c0 && !F.c0.A.sh && !F.sh ? F.c0 : null;
    if (b && s > b.sa - b.t) q = arcAt(b, (s - b.sa + b.t) / b.t / 2); else if (a && s < a.sb + a.t) q = arcAt(a, .5 + (s - a.sb) / a.t / 2); else q = [F.x + F.u[0] * s, F.z + F.u[1] * s, F.n[0], F.n[1]];
    return [q[0] + q[2] * o + e[0] * (y - 25), y, q[1] + q[3] * o + e[1] * (y - 25), q[2], q[3]];
  };
  const cuts = (F, s0, s1, step = 1) => { const r = [s0], add = (a, b, d) => { const l = Math.max(a, s0), h = Math.min(b, s1); if (h - l < .02) return; const n = Math.max(1, Math.ceil((h - l) / d)); for (let i = 0; i <= n; i++) r.push(l + (h - l) * i / n); };
    if (!F.sh) { if (F.c0 && !F.c0.A.sh) add(F.c0.sb, F.c0.sb + F.c0.t, step); if (F.c1 && !F.c1.B.sh) add(F.c1.sa - F.c1.t, F.c1.sa, step); } r.push(s1); r.sort((a, b) => a - b); return r.filter((v, i) => !i || v - r[i - 1] > .02 || (i === r.length - 1)); };
  // where the skin of a wall starts and stops at height y, clear of the rounded corners
  const from = (F, y) => F.c0.A.sh && !F.sh ? F.c0.sb + F.c0.t - LEAN * (y - 25) : F.c0.sb + (F.sh ? F.c0.t : 0), to = (F, y) => F.c1.B.sh && !F.sh ? F.c1.sa - F.c1.t + LEAN * (y - 25) : F.c1.sa - (F.sh ? F.c1.t : 0);
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const under = (F, s) => F === SW || F === WW || F === NW ? 12.5 : F === SC ? 12.5 - 5.1 * smooth(19, 32, s) : F === CN ? 7.4 + 5.1 * smooth(13, 24, s) : 7.4; // lower edge of the building

  window.Landmarks.push({
    name: 'ITC Kohenur', spot: { x: 106, z: 1366, face: [134, 1500] },
    claim() {
      const near = p => q => Math.hypot(q.cx - p[0], q.cz - p[1]) < 9, best = (p, big) => K.U.buildings.filter(q => near(p)(q) && q.A > big).sort((a, c) => Math.hypot(a.cx - p[0], a.cz - p[1]) - Math.hypot(c.cx - p[0], c.cz - p[1]))[0];
      const hall = best(HALL, 1500), pod = K.U.buildings.find(q => q !== hall && near(PODIUM)(q) && !(q.floors > 5) && q.h < 30 && q.A > 300), hotel = best(HOTEL, 900), b = K.claim(q => q === hotel);
      const lodge = K.U.buildings.find(q => q.A < 80 && near([177.7, 1464.8])(q)); for (const q of [hall, pod, lodge]) if (q) q.skip = true; this.hall = hall && hall.o; this.pod = pod && pod.o;
      const o = []; for (const F of [SW, SC, SE, EW, NF, CN, NW, WW]) for (const s of cuts(F, F.sh ? F.c0.sb + F.c0.t : from(F, 12), F.sh ? F.c1.sa - F.c1.t : to(F, 12), 2)) { const p = at(F, s, 12, -1.2); o.push([p[0], p[2]]); }
      b.o = o; b.hs = []; b.photo = true; b.name = 'ITC Kohenur'; b.h = H; this.b = b;
    },
    build() {
      const { U, M } = K, C = U.col, G = () => new U.Geo(), skin = G(), p = G(), gl = G(), green = G(), roof = G(), stone = G();
      const sand = C('#b5a38b'), pale = C('#c0af98'), shade = C('#94866f'), wood = C('#46322a'), rust = C('#85503c'), dark = C('#1c2023'), white = C('#e4e5e2'), steel = C('#6d767b'), floor = C('#4a453e'), gloom = C('#8f8169');
      const teal = [.72, .92, .62], blue = [.5, .56, .47], deep = [.46, .56, .42], clear = [.56, .68, .52];
      const V = v => [v[0], v[1], v[2]];
      // quad whose winding follows the wanted normal; ns gives a normal per corner for curved walls
      const q4 = (g, a, b, c, d, n, col, ns, k = .12) => {
        const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], ok = x[0] * n[0] + x[1] * n[1] + x[2] * n[2] >= 0, w = Math.hypot(...e) * k, h = Math.hypot(...f) * k;
        const P4 = [a, b, c, d], uv = [[0, 0], [w, 0], [w, h], [0, h]], l = Math.hypot(...n) || 1, m = [n[0] / l, n[1] / l, n[2] / l]; for (const i of ok ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const v = P4[i], r = ns ? ns[i] : m, t = uv[i]; g.v(v[0], v[1], v[2], r[0], r[1], r[2], t[0], t[1], col); }
      };
      const flatN = v => [v[3], 0, v[4]];
      // upright sheet along a wall; heights may differ at the two ends
      const sheet = (g, F, s0, s1, y0, y1, o, col, uv) => { const c = cuts(F, s0, s1); for (let i = 1; i < c.length; i++) { const a = at(F, c[i - 1], y0, o), b = at(F, c[i], y0, o), d = at(F, c[i], y1, o), e = at(F, c[i - 1], y1, o); if (uv) { const n = [flatN(a), flatN(b), flatN(b), flatN(a)], t = [[c[i - 1] * uv, y0 / 13], [c[i] * uv, y0 / 13], [c[i] * uv, y1 / 13], [c[i - 1] * uv, y1 / 13]], q = [a, b, d, e]; for (const j of [0, 1, 2, 0, 2, 3]) g.v(q[j][0], q[j][1], q[j][2], n[j][0], 0, n[j][2], t[j][0], t[j][1], col); } else q4(g, V(a), V(b), V(d), V(e), flatN(a), col, [flatN(a), flatN(b), flatN(b), flatN(a)]); } };
      const shelf = (g, F, s0, s1, y, o0, o1, up, col) => { const c = cuts(F, s0, s1); for (let i = 1; i < c.length; i++) q4(g, V(at(F, c[i - 1], y, o0)), V(at(F, c[i], y, o0)), V(at(F, c[i], y, o1)), V(at(F, c[i - 1], y, o1)), [0, up, 0], col); };
      const cheek = (g, F, s, y0, y1, o0, o1, dir, col) => { const a = at(F, s, y0, o0), n = [a[4] * dir, 0, -a[3] * dir]; q4(g, V(a), V(at(F, s, y0, o1)), V(at(F, s, y1, o1)), V(at(F, s, y1, o0)), n, col); }; // upright sheet square to the wall, facing along +s (dir 1) or -s (dir -1)
      const block = (g, F, s0, s1, y0, y1, o0, o1, col) => { sheet(g, F, s0, s1, y0, y1, o1, col); shelf(g, F, s0, s1, y1, o0, o1, 1, col); shelf(g, F, s0, s1, y0, o0, o1, -1, col); cheek(g, F, s0, y0, y1, o0, o1, -1, col); cheek(g, F, s1, y0, y1, o0, o1, 1, col); };
      const fin = (g, F, s0, s1, y0, y1, o0, o1, col) => { sheet(g, F, s0, s1, y0, y1, o1, col); cheek(g, F, s0, y0, y1, o0, o1, -1, col); cheek(g, F, s1, y0, y1, o0, o1, 1, col); }; // block without top and bottom, for the many slim uprights
      const rail = (F, s0, s1, y, o) => { sheet(gl, F, s0, s1, y + .08, y + 1, o, clear, 1 / 24); block(p, F, s0, s1, y + 1, y + 1.06, o - .04, o + .04, steel); };
      const hole = (F, s0, s1, y0, y1) => F.open.push([s0, s1, y0, y1]);
      const reveal = (F, s0, s1, y0, y1, o0, d, col = shade, l = 1, r = 1) => { shelf(p, F, s0, s1, y1, -d, o0, -1, col); shelf(p, F, s0, s1, y0, -d, o0, 1, col); if (l) cheek(p, F, s0, y0, y1, -d, o0, 1, col); if (r) cheek(p, F, s1, y0, y1, -d, o0, -1, col); };
      const panes = (F, s0, s1, y0, y1, d, step, c, bar = steel) => { sheet(gl, F, s0, s1, y0, y1, -d, c, 1 / 12); const n = Math.max(1, Math.round((s1 - s0) / step)); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; fin(p, F, Math.max(s0, s - .04), Math.min(s1, s + .04), y0, y1, -d, -d + .1, bar); } };

      // window band with upright timber fins; teal is the share of clear green panes without fins
      const slats = (F, s0, s1, y0, y1, o = {}) => {
        hole(F, s0, s1, y0, y1); reveal(F, s0, s1, y0, y1, 0, .75, shade, !o.l, !o.r); sheet(gl, F, s0, s1, y0, y1, -.75, o.c || (F === NF || F === CN || F === NW ? deep : blue), 1 / 12);
        const clearTo = o.glass || 0; for (let s = s0 + .25; s < s1 - .15; s += .42 + U.rnd() * .5) { if (s > s1 - clearTo || s < s0 + (o.glass0 || 0)) { if (U.rnd() < .5) fin(p, F, s, s + .07, y0, y1, -.72, -.62, steel); continue; } if (U.rnd() < .1) continue; fin(p, F, s, s + .11, y0 + .02, y1, -.5, -.06, wood); }
      };
      // glass band that runs round a bay, with curtains behind it
      const bay = (F, s0, s1, y0, y1, l, r) => { hole(F, s0, s1, y0, y1); reveal(F, s0, s1, y0, y1, 0, .45, shade, l, r); sheet(gl, F, s0, s1, y0, y1, -.45, teal, 1 / 12); for (let s = s0 + .4; s < s1 - .1; s += .62) fin(p, F, s, s + (U.rnd() < .3 ? .16 : .06), y0, y1, -.42, -.24, U.rnd() < .3 ? wood : steel); };
      // projecting frame round a recessed balcony
      const frame = (F, s0, s1, y0, y1, out, o = {}) => {
        const r = o.rim || .3, a = s0 + r, b = s1 - r, l = y0 + (o.sill || r), h = y1 - r, d = o.depth || 1.8; hole(F, a, b, l, h);
        sheet(skin, F, s0, s1, y0, l, out, pale); sheet(skin, F, s0, s1, h, y1, out, pale); sheet(skin, F, s0, a, l, h, out, pale); sheet(skin, F, b, s1, l, h, out, pale);
        shelf(skin, F, s0, s1, y1, 0, out, 1, pale); shelf(skin, F, s0, s1, y0, 0, out, -1, pale); cheek(skin, F, s0, y0, y1, 0, out, -1, pale); cheek(skin, F, s1, y0, y1, 0, out, 1, pale);
        shelf(p, F, a, b, h, -d, out, -1, gloom); shelf(p, F, a, b, l, -d, out, 1, floor); cheek(p, F, a, l, h, -d, out, 1, gloom); cheek(p, F, b, l, h, -d, out, -1, gloom);
        if (o.inside) o.inside(a, b, l, h, d); else { panes(F, a, b, l, h, d, 1.2, F.sh || F === NF || F === CN || F === NW ? deep : blue); if (U.rnd() < .4) sheet(p, F, a, a + (b - a) * .22, l, h, -d + .12, gloom); }
        rail(F, a, b, l, out - .14);
      };
      const loggia = (F, s0, s1, y0, y1, d, posts = [], o = {}) => { hole(F, s0, s1, y0, y1); reveal(F, s0, s1, y0, y1, 0, d, o.col || gloom); sheet(p, F, s0, s1, y0, y1, -d, o.col || C('#5a5145')); for (const [a, b] of posts) block(p, F, a, b, y0, y1, -d, -.3, pale); rail(F, s0, s1, y0, -.12); };

      // One row of cells between the column lines: s fins, B balcony, anything else is built separately.
      const row = (F, i, cols, code, start, end, out, o = {}) => {
        const y1 = top(i) - .4, y0 = top(i) - 2.72; let k = 0;
        while (k < code.length) {
          const a = k ? cols[k] : start, m = code[k];
          if (m === 'B') { frame(F, a, k + 1 === code.length ? end : cols[k + 1], top(i + 1) - .02, top(i), out + (k * 7 + i * 3) % 5 * .012); k++; continue; }
          if (m !== 's') { k++; continue; }
          let e = k; while (code[e + 1] === 's') e++; const b = e + 1 === code.length ? end : cols[e + 1], jl = o.joinL && !k, jr = o.joinR && e + 1 === code.length;
          slats(F, a + (jl ? 0 : k ? .15 : 0), b - (jr || e + 1 === code.length ? 0 : .15), y0, y1, { l: jl, r: jr, glass: jr ? 3 : k === 0 ? 0 : o.endGlass, glass0: jl ? (F === CN ? 6 : 2.4) : 0, c: o.c }); k = e + 1;
        }
      };

      // ---- 1. name wall towards the junction
      { const F = NF, c = [[0, 15.4], [16.6, 21.2], [22.2, 26.9], [28, 32.4], [33.6, 38.3]], f = [[10.4, 16.2], [16.3, 21.9], [22.05, 27.7], [27.85, 33.45], [33.5, 39.1]], starts = { 4: 11, 5: 12.1, 6: 10.8, 7: 10.8, 8: 12, 9: 13, 10: 10.7, 11: 11.8, 12: 10.7 }, push = { 5: [4], 6: [3], 7: [4], 8: [2], 9: [3], 10: [2, 4], 11: [3], 12: [1, 4] };
        for (let i = 4; i < 13; i++) for (let k = 0; k < 5; k++) if ((push[i] || []).includes(k)) frame(F, f[k][0], f[k][1], top(i + 1) - .1, top(i), .8, { rim: .42 }); else slats(F, k ? c[k][0] : starts[i], c[k][1], top(i) - 2.72, top(i) - .4);
        hole(F, 7.4, 9.8, top(4) - 2.72, top(4) - .4); reveal(F, 7.4, 9.8, top(4) - 2.72, top(4) - .4, 0, .4); panes(F, 7.4, 9.8, top(4) - 2.72, top(4) - .4, .4, 1.2, teal);
        const five = (list, y0, y1, back) => (a, b, l, h, d) => { sheet(p, F, a, b, l, h, -d, pale); for (const [s, e] of list) { panes(F, s, e, l, h - .25, d - .12, .75, back); for (const y of [l + 1.1, l + 2.3]) block(p, F, s, e, y, y + .07, -d + .1, -d + .2, steel); } };
        hole(F, 10.9, 15.4, 44.75, 48.7); reveal(F, 10.9, 15.4, 44.75, 48.7, 0, .5); panes(F, 10.9, 15.4, 44.75, 48.7, .5, .8, blue); for (const y of [46, 47.4]) block(p, F, 10.9, 15.4, y, y + .07, -.5, -.38, steel);
        frame(F, 15.6, 33.1, 44.5, 49.14, 2, { rim: .5, depth: 1.6, inside: five([[17.6, 21.7], [23.1, 27.2], [28.6, 32.5]], 0, 0, blue) });
        slats(F, 33.8, 38.3, 44.75, 48.6);
        frame(F, 10.23, 39.18, 39.4, 44.45, .75, { rim: .42, sill: .3, depth: 1, inside: five([[11, 15.4], [16.8, 21.2], [22.4, 26.9], [28.2, 32.6], [33.8, 38.5]], 0, 0, blue) });
      }
      // ---- 2. middle, facing the garden block
      { const F = CN, cols = [0, 12.45, 18.2, 23.85, 29.5, 35.1, 40.5, 46.1], e = 46.1, rows = { 3: 'sssBBBB', 4: 'sBBsBss', 5: 'ssBBBBB', 6: 'sBBssBs', 7: 'ssBBBBB', 8: 'sBsBBsB', 9: 'ssBsBss', 10: 'sssssss', 11: 'sssssss' }, s0 = F.c0.sb;
        row(F, 1, cols, 'xsBsBsB', s0, e, 1.25); row(F, 2, cols, 'xBBsBBs', s0, e, 1.25); slats(F, s0, 12.2, 44.6, 48.6, { l: 1, glass0: 9, c: teal }); slats(F, s0, 12.2, 42.95, 43.8, { l: 1 });
        for (const i in rows) row(F, +i, cols, rows[i], s0, e, 1.25, { joinL: 1, c: [.6, .76, .54] }); slats(F, s0, 11.3, top(12) - 2.72, top(12) - .4, { l: 1, glass0: 2 });
        const j = F.c0; for (let i = 3; i < 13; i++) slats(NF, 39.5, j.sa, top(i) - 2.72, top(i) - .4, { r: 1, glass: 2 }); slats(NF, 39.5, j.sa, 44.6, 48.6, { r: 1, glass: 2 }); slats(NF, 39.5, j.sa, 42.95, 43.8, { r: 1 });
        for (let i = 1; i < 12; i++) { bay(CN, 46.9, CN.c1.sa, top(i) - 2.65, top(i) - .35, 1, 0); bay(NW, NW.c0.sb, NW.c0.sb + 4.4, top(i) - 2.65, top(i) - .35, 0, 1); sheet(p, CN, 46.15, 46.85, top(i) - 2.65, top(i) - .35, .02, rust); }
      }
      // ---- 3. far wing; only its first bays are visible in one photo, the rest repeats the same pattern
      { const F = NW, cols = [0, 10.6, 16.2, 21.9, 27.5, 33.2, 38.8], s0 = NW.c0.sb + 4.9, codes = ['BsBsss', 'BsBBss', 'BBsBss', 'sBBsBs', 'BsBBss', 'BBssBs', 'BsBsBs', 'sBBsss', 'BBsBss', 'BsBssB', 'ssssss'], end = [48, 45, 47, 44, 46, 43, 45, 43, 44, 42.5, 43]; codes.forEach((c, i) => row(F, i + 1, cols, c, s0, end[i], 1.3)); }

      // ---- 4. long wing on the road side
      { const F = SW, cols = [0, 8.4, 14, 19.5, 25.1, 30.8, 36.5, 42.4], st = [0, -2.6, 1.4, -2.7, 1.4, .5, 3.1, 1.4, 1.4, 2.8, 2.5, 0], rows = ['', 'sssBBBBs', 'sssBsBBs', 'sBsBBBBs', 'ssBBsBBs', 'ssssBBBs', 'ssssBBss', 'sBsBsBss', 'sssxxBBs', 'sssBBBBs', 'sBsBssBs', 'ssssssss'], e = F.c1.sa;
        for (let i = 1; i < 12; i++) row(F, i, cols, rows[i], st[i], e, 1.3, { joinR: 1, endGlass: 0 });
        frame(F, 19.5, 30.8, top(9) - .02, top(8), 1.3, { depth: 2.4, inside: (a, b, l, h, d) => { sheet(p, F, a, b, l, h, -d, sand); panes(F, a + .6, a + 4, l, h - .3, d - .1, 1.1, blue); block(p, F, 24.9, 25.4, l, h, -d, 1, pale); } });
      }
      // ---- 5. middle on the road side, with the two-storey opening
      { const F = SC, s0 = F.c0.sb, cols = [0, -.15, 5.1, 10.4, 15.75, 21.1, 26.4, 31.9], e = 31.9, rows = ['', 'sssBBss', 'sBBsBBB', 'ssBBBBs', 'sssxxxB', 'sBsBxxs', 'ssBBxxB', 'ssssBBs', 'ssBBBsB', 'ssssBBs', 'sssssss', 'sssssss'];
        for (let i = 1; i < 12; i++) row(F, i, cols, rows[i], s0, e, .8, { joinL: 1 });
        const post = (list, y0, y1, d) => { for (const [a, b] of list) block(p, F, a, b, y0, y1, -d, -.25, pale); };
        loggia(F, 10.6, 26.1, 35.9, 38.75, 4.5); post([[15, 15.45], [20.2, 20.65]], 35.9, 38.75, 4.4);
        loggia(F, 15.55, 26.05, 29.6, 35.4, 7); post([[20.1, 20.7]], 29.6, 35.4, 2.2); sheet(p, F, 17.2, 19.4, 30, 34, -6.95, dark); sheet(p, F, 22, 23.6, 30, 34, -6.95, dark);
        // rounded bay with stacked curtained windows
        const L = 32.5, R = 2.2, put = (y0, y1) => { bay(SC, L, SC.c1.sa, y0, y1, 1, 0); bay(SE, SE.c0.sb, R, y0, y1, 0, 1); sheet(p, SC, 31.95, 32.45, y0, y1, .02, rust); };
        put(44.6, 48.65); put(42.9, 43.85); for (let i = 3; i < 13; i++) put(top(i) - 2.65, top(i) - .3);
      }
      // ---- 6. road-side name wall
      { const F = SE, cols = [2.6, 8.25, 13.95, 19.65, 25.3, 31, 36.6], end = [0, 0, 0, 0, 50.4, 49.6, 48.8, 46.8, 48.7, 46.1, 48.7, 46.8, 46.8], rows = { 4: 'BsBsxxs', 5: 'BBssxxs', 6: 'BBssBss', 7: 'xBBsBss', 8: 'xsBssBs', 9: 'BBsBsBs', 10: 'BsBsBss', 11: 'BBsBsss', 12: 'BsBssBs' }, G0 = 14.65, G1 = 36.25, O = 1.8;
        for (const i in rows) row(F, +i, cols, rows[i], 2.6, end[i], O, { endGlass: [4, 8, 10].includes(+i) ? 2.8 : .8 });
        sheet(p, F, 2.75, 3.7, 39.5, 48.6, .03, rust); hole(F, 3.8, 13.6, 39.5, 48.6); reveal(F, 3.8, 13.6, 39.5, 48.6, 0, .35); panes(F, 3.8, 13.6, 39.5, 48.6, .35, .72, blue, dark); for (const y of [41.8, 44.1, 46.4]) block(p, F, 3.8, 13.6, y, y + .06, -.35, -.24, dark);
        // the great double frame, with a two-storey window under its right half
        const GT = 48.6, mid = 44.95, low = top(4), foot = top(6), X = 25.35; for (const [a, b, l, h] of [[G0 + .5, G1 - 1.1, mid + .25, GT - .4], [G0 + .5, G1 - 1.1, low + .55, mid - .35], [X + .5, G1 - 1.1, foot + .45, low - .1]]) {
          hole(F, a, b, l, h); shelf(p, F, a, b, h, -2.2, O, -1, sand); shelf(p, F, a, b, l, -2.2, O, 1, floor); cheek(p, F, a, l, h, -2.2, O, 1, sand); cheek(p, F, b, l, h, -2.2, O, -1, sand); rail(F, a, b, l, O - .14);
          const tall = h - l > 5; panes(F, a, b, l, h, tall ? .6 : 2.2, .9, tall ? teal : blue, tall ? steel : wood); if (tall) block(p, F, a, b, l + 2.2, l + 2.35, -.6, -.45, steel); }
        const face = (s0, s1, y0, y1) => sheet(skin, F, s0, s1, y0, y1, O, pale); face(G0, G1, GT - .4, GT); face(G0, G0 + .5, low, GT - .4); face(G1 - 1.1, G1, foot, GT - .4); face(G0 + .5, G1 - 1.1, mid - .35, mid + .25); face(G0 + .5, G1 - 1.1, low, low + .55); face(X, X + .5, foot, low); face(X + .5, G1 - 1.1, foot, foot + .45); face(X + .5, G1 - 1.1, low - .1, low);
        shelf(skin, F, G0, G1, GT, 0, O, 1, pale); shelf(skin, F, G0, X, low, 0, O, -1, pale); shelf(skin, F, X, G1, foot, 0, O, -1, pale); cheek(skin, F, G0, low, GT, 0, O, -1, pale); cheek(skin, F, X, foot, low, 0, O, -1, pale); cheek(skin, F, G1, foot, GT, 0, O, 1, pale);
        loggia(F, 37.2, 42.2, 44.4, 48.35, 3, [], { col: rust }); hole(F, 42.6, 47.6, 44.4, 48.35); reveal(F, 42.6, 47.6, 44.4, 48.35, 0, .6, rust); panes(F, 42.6, 47.6, 44.4, 48.35, .6, .85, blue); loggia(F, 48, 51.3, 44.4, 48.35, 3, [], { col: rust }); for (const s of [42.2, 47.6]) sheet(p, F, s, s + .4, 44.4, 48.35, .02, rust);
        hole(F, 37.2, 51.3, 39.7, 43.2); reveal(F, 37.2, 51.3, 39.7, 43.2, 0, .5); panes(F, 37.2, 51.3, 39.7, 43.2, .5, .9, blue); block(p, F, 37.2, 51.3, 42.2, 42.28, -.5, -.38, steel); sheet(p, F, 47.6, 48.5, 39.7, 43.2, -.4, C('#8fb8b0'));
        const y0 = top(9) + .35, y1 = top(7) - .35; hole(F, 2.9, 7.95, y0, y1); reveal(F, 2.9, 7.95, y0, y1, 0, 3.6, sand); sheet(p, F, 2.9, 7.95, y0, y1, -3.6, sand); rail(F, 2.9, 7.95, y0, -.1);
      }
      // ---- 7. end walls: scattered upright windows, and the open lounge at the top of the junction end
      const slot = (F, s, y, w, h) => { hole(F, s, s + w, y - h, y); shelf(p, F, s, s + w, y, -.4, 0, -1, shade); shelf(p, F, s, s + w, y - h, -.4, 0, 1, shade); cheek(p, F, s, y - h, y, -.4, 0, 1, shade); cheek(p, F, s + w, y - h, y, -.4, 0, -1, shade); sheet(gl, F, s, s + w, y - h, y, -.4, [.36, .55, .58], 1 / 12); sheet(p, F, s, s + w, y - .75, y - .05, -.36, C('#5f7f7c')); block(p, F, s, s + w, y - .82, y - .75, -.4, -.3, steel); };
      { const F = EW, q = (s, y) => s + 3.9 + .06 * (y - 25) + F.c0.sb, w = { 3: [-.85, 1.05, 3.4, 6.75], 4: [-.85, 3.6, 6.75], 5: [-.85, 1.4, 3.7, 6.85], 6: [-.2, 1.65, 6.45], 7: [-.1, 1.75, 3.9, 7.6], 8: [-.2, 1.65, 7.2], 9: [.2, 2.1, 8.75], 10: [1.15, 4, 7.65], 11: [.45, 2.55, 5.25, 8.75], 12: [1.6, 5.3, 8.75] };
        for (const i in w) for (const s of w[i]) slot(F, q(s, top(+i)), top(+i) + .05, .86, 2.25);
        const a = q(-1.66, 47), b = q(7.44, 47); hole(F, a, b, 45.14, 48.95); reveal(F, a, b, 45.14, 48.95, 0, 4, gloom); sheet(p, F, a, b, 45.14, 48.95, -4, C('#3a342f')); block(p, F, a + 5.9, a + 6.6, 45.14, 48.95, -4, -.25, pale); rail(F, a, b, 45.14, -.1);
        const m = at(F, q(2.85, 51), 50.95, .12), o = V(m); plate(p, o, [F.u[0], 0, F.u[1]], [0, 1, 0], [[-1, 1], [1, 1], [1, -1.05], [0, -.35], [-1, -1.05]], [[[-.72, .72], [.72, .72], [.72, -.5], [.35, -.28], [.35, .1], [0, .5], [-.35, .1], [-.35, -.28], [-.72, -.5]]], .2, dark); // hotel emblem
      }
      { const F = WW, rows = [[3.1, 4.4, 5.6, 7, 10.2, 12.6, 15.7], [2.9, 4.1, 5.3, 10.1, 16], [2.7, 3.9, 5.3, 9.2, 12.4, 15.5, 18], [2.7, 3.9, 5.3, 7.4, 9.7, 12.4, 15.5], [3.2, 4.5, 5.8, 9.5, 14.4, 17.7], [3.8, 5, 6.3, 9.6, 12.5, 15.9], [4, 5.2, 6.4, 9.9, 14.8, 17.7], [2.8, 4, 5.3, 6.7, 9.6, 14.3, 15.9], [3, 4.2, 5.4, 6.7, 10.2, 12.2, 15.2, 17.6], [3.5, 4.8, 6, 7.3, 9.6, 11.2, 15.7]];
        rows.forEach((r, i) => { for (const s of r) slot(F, s * .95 + F.c0.sb, top(i + 1) - .4, .62, 2.35); }); }

      // ---- 8. the plain skin between all openings
      const RT = 1.4, RB = 1.7, YT = H - RT;
      for (const F of [NF, CN, NW, SW, SC, SE, EW, WW]) {
        const ys = [...new Set([9, YT, ...F.open.flatMap(o => [o[2], o[3]])].map(v => +v.toFixed(2)))].sort((a, b) => a - b);
        const patch = (s0, s1, y0, y1) => { // clipped to the curved lower edge
          const c = [...new Set([...cuts(F, s0, s1), ...(F === SC || F === CN ? Array.from({ length: 40 }, (_, i) => i * 1.2).filter(v => v > s0 + .05 && v < s1 - .05 && y0 < 15) : [])])].sort((a, b) => a - b);
          for (let i = 1; i < c.length; i++) { const la = Math.max(y0, under(F, c[i - 1]) + RB), lb = Math.max(y0, under(F, c[i]) + RB); if (la >= y1 && lb >= y1) continue; const ends = (s, y) => s === s0 && s0 === from(F, y0) ? from(F, y) : s === s1 && s1 === to(F, y0) ? to(F, y) : s, a = at(F, ends(c[i - 1], la), Math.min(la, y1)), b = at(F, ends(c[i], lb), Math.min(lb, y1)), d = at(F, ends(c[i], y1), y1), e = at(F, ends(c[i - 1], y1), y1); q4(skin, V(a), V(b), V(d), V(e), flatN(a), sand, [flatN(a), flatN(b), flatN(d), flatN(e)], .025); } };
        for (let i = 1; i < ys.length; i++) { const y0 = ys[i - 1], y1 = ys[i], m = (y0 + y1) / 2, act = F.open.filter(o => o[2] < m && o[3] > m).sort((a, b) => a[0] - b[0]); if (y1 - y0 < .015) continue; let s = from(F, y0); for (const o of act) { if (o[0] > s + .01) patch(s, o[0], y0, y1); s = Math.max(s, o[1]); } if (to(F, y0) > s + .01) patch(s, to(F, y0), y0, y1); }
      }
      // rounded corners, rounded roof edge and rounded underside, all the way round
      const order = [SW, SC, SE, EW, NF, CN, NW, WW], ring = []; // station: position at height y with offset o, plus its lower edge
      order.forEach(F => {
        const a = y => from(F, y), b = y => to(F, y), inner = F.sh ? [] : cuts(F, from(F, 25), to(F, 25)).slice(1, -1).concat(F === SC || F === CN ? Array.from({ length: 40 }, (_, i) => i * 1.2).filter(v => v > from(F, 25) + 6 && v < to(F, 25) - 6) : []).sort((x, y) => x - y);
        ring.push({ y0: under(F, a(25)), q: (y, o) => at(F, a(y), y, o) }); for (const s of inner) ring.push({ y0: under(F, s), q: (y, o) => at(F, s, y, o) }); ring.push({ y0: under(F, b(25)), q: (y, o) => at(F, b(y), y, o) });
        const j = F.c1; if (j.B.sh || F.sh) { const e = (F.sh || j.B.sh), n = 7; for (let k = 1; k < n; k++) { const c = arcAt(j, k / n); ring.push({ y0: under(F, b(25)), arc: 1, q: (y, o) => [c[0] + c[2] * o + e[0] * (y - 25), y, c[1] + c[3] * o + e[1] * (y - 25), c[2], c[3]] }); } }
      });
      const N = ring.length, lift = (A, B, fa, fb, g, col) => { // strip between two height/offset profiles
        for (let k = 1; k < fa.length; k++) { const a = A.q(fa[k - 1][0], fa[k - 1][1]), b = B.q(fb[k - 1][0], fb[k - 1][1]), c = B.q(fb[k][0], fb[k][1]), d = A.q(fa[k][0], fa[k][1]), nn = (v, t) => [v[3] * t[2], t[3], v[4] * t[2]]; q4(g, V(a), V(b), V(c), V(d), nn(a, fa[k]), col, [nn(a, fa[k - 1]), nn(b, fb[k - 1]), nn(c, fb[k]), nn(d, fa[k])], .025); } };
      const arc = (y, r, up) => Array.from({ length: 6 }, (_, k) => { const t = k / 5 * Math.PI / 2; return up ? [y - r + Math.sin(t) * r, -r + Math.cos(t) * r, Math.cos(t), Math.sin(t)] : [y + r - Math.cos(t) * r, -r + Math.sin(t) * r, Math.sin(t), -Math.cos(t)]; });
      for (let i = 0; i < N; i++) {
        const A = ring[i], B = ring[(i + 1) % N], pa = A.q(25, 0), pb = B.q(25, 0); if (Math.hypot(pa[0] - pb[0], pa[2] - pb[2]) < .02) continue;
        lift(A, B, arc(H, RT, 1), arc(H, RT, 1), skin, pale); lift(A, B, arc(A.y0, RB, 0), arc(B.y0, RB, 0), skin, sand);
        if (A.arc || B.arc) lift(A, B, [[A.y0 + RB, 0, 1, 0], [25, 0, 1, 0], [YT, 0, 1, 0]], [[B.y0 + RB, 0, 1, 0], [25, 0, 1, 0], [YT, 0, 1, 0]], skin, sand);
        // parapet back, roof side, and the flat underside
        const flat = (y0a, y0b, o0, o1, up, g, col) => q4(g, V(A.q(y0a, o0)), V(B.q(y0b, o0)), V(B.q(y0b, o1)), V(A.q(y0a, o1)), [0, up, 0], col); flat(H, H, -RT, -RT - .25, 1, skin, pale); const c = A.q(H - 1.9, -RT - .25), d = B.q(H - 1.9, -RT - .25), e = B.q(H, -RT - .25), f = A.q(H, -RT - .25); q4(p, V(c), V(d), V(e), V(f), [-c[3], 0, -c[4]], shade); flat(A.y0, B.y0, -RB, -6, -1, p, shade);
        // recessed base: glass over a plinth
        const u = A.q(0, -2.3), v = B.q(0, -2.3), g0 = Math.min(A.y0, B.y0) > 10 ? 6.4 : 4.6, g1 = [A.y0, B.y0], w = q => [q[0], 0, q[2]], l = Math.hypot(u[0] - v[0], u[2] - v[2]); q4(skin, w(u), w(v), [v[0], g0, v[2]], [u[0], g0, u[2]], [u[3], 0, u[4]], shade);
        gl.wall(u[0], u[2], v[0], v[2], g0, g1[0] + .1, g0, g1[1] + .1, u[3], u[4], 0, l / 12, 0, .4, [.4, .48, .36]); const n = Math.max(1, Math.round(l / 1.5)); for (let k = 0; k < n; k++) { const x = u[0] + (v[0] - u[0]) * k / n, z = u[2] + (v[2] - u[2]) * k / n; beam(p, [x, g0, z], [x, g1[0], z], .09, .12, steel); }
      }
      // columns: open arcade under the name wall, wide piers along the road side
      for (const [a, b] of [[9.3, 10.8], [15.2, 16.6], [21, 22.4], [26.6, 28], [32.3, 33.7]]) block(skin, NF, a, b, 0, 7.5, -2.3, -.5, sand); for (const [a, b] of [[10.8, 15.2], [16.6, 21], [22.4, 26.6], [28, 32.3], [33.7, 38]]) sheet(p, NF, a, b, .1, 6.6, -2.22, dark);
      for (const [a, b] of [[4, 5.6], [9.4, 11], [14.7, 16.4], [20, 21.7], [25.3, 27], [30.8, 32.4], [41.5, 43], [46.8, 48]]) block(skin, SE, a, b, 0, 7.5, -2.3, -1.2, sand); block(skin, SE, 3, 47, 3.9, 4.7, -2.3, -1.6, pale);

      // ---- 9. names
      const words = (F, s0, s1, y0, y1) => { const m = sign('ITC KOHENUR', 0, 0, 0, F.n[0], F.n[1], (y1 - y0) / .56, { color: '#2b2623', weight: 400, font: '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif' }), w = m.geometry.parameters.width; m.scale.x = (s1 - s0) / w; for (let k = 0; k < 4; k++) { const q = at(F, (s0 + s1) / 2, (y0 + y1) / 2, .1 + k * .07), n = k ? m.clone() : m; n.position.set(q[0], q[1], q[2]); if (k) W.group.add(n); } };
      words(NF, 5.5, 27.3, 50, 52.1); words(SE, 30.7, 51, 49.9, 52);

      // ---- 10. roof plant, placed from the view out of the neighbouring tower
      const top0 = ring.filter((_, i) => i % 1 === 0).map(s => { const q = s.q(H, -RT - .2); return [q[0], q[2]]; }), RY = H - 1.9; U.fill(roof, top0, [], RY, .1, C('#8c857c'));
      const box = (g, x, z, y0, y1, a, b, c, dx = 1, dz = 0) => g.box(x, z, y0, y1, a, b, dx, dz, c), grey = C('#a3a5a4'), duct = C('#93a9bd'), pipe = C('#8fb394');
      box(roof, 126.5, 1539.4, RY, H - .4, 5.5, 4.6, C('#9b8c7c')); box(roof, 122.4, 1542.2, RY, H + .1, 2.6, 2.2, C('#a08b78')); box(roof, 146, 1522, RY, H - .4, 6, 3.6, C('#a99c8d'), .637, -.77); box(roof, 84, 1538, RY, H - .3, 5.5, 6, C('#9b8c7c'));
      for (const x of [115.5, 107, 98.5]) { box(p, x, 1542.2, RY + .6, H + .3, 3.9, 2.1, C('#4a4f50')); box(p, x, 1542.2, H + .3, H + .5, 4, 2.3, C('#c2c3be')); for (const d of [-2, 2]) blob(p, new T.CylinderGeometry(1.25, 1.25, .25, 18), [x + d, H + .6, 1542.2], [1, 1, 1], C('#5a5148')); for (const z of [1540.1, 1544.3]) for (const y of [H + 1, H + 1.5]) beam(p, [x - 4, y, z], [x + 4, y, z], .05, .05, grey); beam(p, [x - 4.2, H + 1.4, 1537.5], [x - 4.2, H + 1.4, 1544.6], .3, .3, pipe); beam(p, [x - 4.2, RY, 1537.5], [x - 4.2, H + 1.4, 1537.5], .3, .3, pipe); beam(p, [x - 4, H + 1.4, 1544.4], [x + 4, H + 1.4, 1544.4], .26, .26, pipe); }
      [117.5, 113.8, 110.2, 106.8, 103.2, 99.8].forEach((x, i) => { box(p, x, 1533.4 + i % 2 * .4, RY + .9, RY + 2.5, 1, .8, grey, .9, .43); beam(p, [x - 1.4, RY + 1.6, 1532.9], [x - .6, RY + 2.2, 1533.3], 1.3, .9, grey); beam(p, [x, RY, 1533.4], [x, RY + 1, 1533.4], .1, .1, steel); });
      beam(p, [118, RY + 1.4, 1537], [96, RY + 1.4, 1537.6], 1, .9, duct); beam(p, [111, RY + 2.5, 1535.6], [97, RY + 2.4, 1535.9], .9, .8, C('#cbbda6')); beam(p, [96, RY + .5, 1539], [118, RY + .5, 1538.6], .4, .4, C('#8a5a5a')); box(p, 120.5, 1534.6, RY, RY + 2.2, 1.9, 1, white);
      box(p, 93, 1537.4, RY, RY + 2.7, 2.2, 1.7, C('#2f6db5')); beam(p, [90.6, RY + 2.75, 1537.4], [95.4, RY + 2.95, 1537.4], 3.8, .1, C('#4a8bd0')); for (let i = 0; i < 9; i++) { const a = i / 9, s = 5 + a * 34, q = at(NF, s, H - .9, -RT - .5); beam(p, [q[0], H - 1.9, q[2]], [q[0], H - .1, q[2]], .4, .4, pale); }
      const mast = (x, z, h, red) => { for (const [i, j] of [[-.4, -.4], [.4, -.4], [0, .5]]) beam(p, [x + i, RY, z + j], [x + i * .4, H + h, z + j * .4], .07, .07, grey); for (let y = H; y < H + h; y += .9) beam(p, [x - .35, y, z - .3], [x + .3, y + .7, z + .2], .05, .05, grey); for (const d of [-.5, .5]) beam(p, [x + d, H + h - 1.8, z], [x + d, H + h, z], .3, .16, white); if (red) blob(p, new T.SphereGeometry(.18, 8, 6), [x, H + h + .2, z], [1, 1, 1], C('#e0281c')); }; mast(135, 1537.7, 4.4); mast(76, 1552, 4, 1);

      // ---- 11. planted hall in front of the hotel (its upper storeys are glass behind a green roof)
      const moss = [C('#3d4a25'), C('#4b5a2c'), C('#33401f'), C('#5a5c33'), C('#473c2a')], tufts = [], tuft = (x, y, z, r, sy = .55) => tufts.push([x, y, z, r * (.85 + U.rnd() * .4), r * sy, r * (.85 + U.rnd() * .4), U.rnd() * 6, moss[Math.floor(U.rnd() * 5)]]);
      const inwards = (o, d) => { const c = o.reduce((a, q) => [a[0] + q[0] / o.length, a[1] + q[1] / o.length], [0, 0]); return o.map(q => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]); return [q[0] + (c[0] - q[0]) * d / l, q[1] + (c[1] - q[1]) * d / l]; }); };
      const plant = (o, holes, y0, y1, top1 = y1) => { // green wall with a planted top edge
        for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .1) continue; const n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], mx = (a[0] + b[0]) / 2 + n[0] * .3, mz = (a[1] + b[1]) / 2 + n[1] * .3, k = U.inPoly(o, mx, mz) ? -1 : 1; green.wall(a[0], a[1], b[0], b[1], y0, y1, y0, y1, n[0] * k, n[1] * k, 0, l * .3, 0, (y1 - y0) * .3, moss[0]);
          for (let s = .4; s < l; s += .95) { const x = a[0] + (b[0] - a[0]) * s / l, z = a[1] + (b[1] - a[1]) * s / l; if (!holes(x, z, n[0] * k, n[1] * k, -1)) tuft(x, top1 + .1, z, 1, .5); for (let y = y0 + .6; y < y1 - .3; y += 1) if (!holes(x, z, n[0] * k, n[1] * k, y)) tuft(x + n[0] * k * .02, y + U.rnd() * .6, z + n[1] * k * .02, .6, .9); } } U.fill(green, o, [], y1, .3, moss[1]);
      };
      if (this.hall) {
        const o = [[78.5, 1524], [133.4, 1445.4], [135, 1443.6], [137.4, 1442.7], [140, 1443], [142.3, 1444.6], [144.1, 1447.4], [151.2, 1472.5], [97, 1520.2], [90, 1524]], up = [[80, 1521.8], [133.4, 1445.4], [135, 1443.6], [137.4, 1442.7], [140, 1443], [142.3, 1444.6], [144.1, 1447.4], [149.4, 1466], [130, 1483], [96, 1517]];
        const nose = [[131.6, 1448], [133.4, 1445.4], [135, 1443.6], [137.4, 1442.7], [140, 1443], [142.3, 1444.6], [144.1, 1447.4], [148.4, 1462.6]], drum = [[149.2, 1465.4], [149.9, 1467.4], [151.4, 1470.4], [151.8, 1473.4], [150, 1475.6], [146, 1478.6], [142, 1482]];
        const inside = (list, d) => (x, z) => list.some((a, i) => { const b = list[i + 1]; if (!b) return false; const dx = b[0] - a[0], dz = b[1] - a[1], t = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz); return t > -.05 && t < 1.05 && Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < d; }), atNose = inside(nose, 1), atDrum = inside(drum, 1.8), panel = [[127.7, 1453.7], [96.5, 1498.4]], atPanel = inside([[126.2, 1455.9], panel[1]], 1);
        plant(o, (x, z, nx, nz, y) => atDrum(x, z) && y > 3.4 || atNose(x, z) && (y < 0 || y > 6.3) || atPanel(x, z) && y > 0, 0, 12); plant(up, (x, z, nx, nz, y) => y > 0 && (atNose(x, z) || atPanel(x, z) && y < 13), 12, 16.9);
        // curved glass on the tip and on the corner by the drive: sloping side frames, two rows of tall panes and three teal bands
        const lens = (list, y0, y1, out, lean, bands) => {
          const c = list.map((a, i) => { const q = list[Math.max(0, i - 1)], r = list[Math.min(list.length - 1, i + 1)], l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [a[0] + (r[1] - q[1]) / l * out, a[1] - (r[0] - q[0]) / l * out, (r[1] - q[1]) / l, -(r[0] - q[0]) / l]; }), pts = []; let L = 0;
          for (let i = 0; i < c.length - 1; i++) { const l = Math.hypot(c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]), n = Math.max(1, Math.round(l / 1.15)); for (let k = 0; k < n + (i === c.length - 2 ? 1 : 0); k++) { const t = k / n, m = [0, 1, 2, 3].map(j => c[i][j] + (c[i + 1][j] - c[i][j]) * t); m.push(L + l * t); pts.push(m); } L += l; }
          const lo = pts[0][4], hi = pts[pts.length - 1][4];
          for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], side = f => { const d = Math.min(f[4] - lo, hi - f[4]); return Math.min(y1, y0 + d / lean * (y1 - y0) + .01); }, ya = side(a), yb = side(b), na = [a[2], 0, a[3]], nb = [b[2], 0, b[3]];
            for (const [u, v, tint] of bands) { const lo2 = y0 + (y1 - y0) * u, hi2 = y0 + (y1 - y0) * v, h1 = Math.max(lo2, Math.min(hi2, ya)), h2 = Math.max(lo2, Math.min(hi2, yb)); if (h1 <= lo2 && h2 <= lo2) continue; const A = [a[0], lo2, a[1]], B = [b[0], lo2, b[1]], D = [b[0], h2, b[1]], E = [a[0], h1, a[1]], t = [[a[4] / 12, lo2 / 13], [b[4] / 12, lo2 / 13], [b[4] / 12, h2 / 13], [a[4] / 12, h1 / 13]], q = [A, B, D, E], nn = [na, nb, nb, na]; const cr = (B[0] - A[0]) * na[2] - (B[2] - A[2]) * na[0]; for (const j of cr > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) gl.v(q[j][0], q[j][1], q[j][2], nn[j][0], 0, nn[j][2], t[j][0], t[j][1], tint); if (h1 >= hi2 - .01 && h2 >= hi2 - .01) beam(p, [a[0], hi2, a[1]], [b[0], hi2, b[1]], .1, .1, steel); }
            beam(p, [a[0], y0, a[1]], [a[0], ya, a[1]], .1, .12, steel); beam(stone, [a[0], ya + .1, a[1]], [b[0], yb + .1, b[1]], .8, .45, C('#7d8382')); beam(stone, [a[0], y0 - .15, a[1]], [b[0], y0 - .15, b[1]], .8, .4, C('#7d8382')); q4(green, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0] - b[2] * out * 1.6, y0, b[1] - b[3] * out * 1.6], [a[0] - a[2] * out * 1.6, y0, a[1] - a[3] * out * 1.6], [0, -1, 0], shade); }
        };
        const tealP = [.8, .95, .66], blueP = [.56, .62, .47]; lens(nose, 7.9, 16.1, 1, 3.6, [[0, .4, blueP], [.4, .55, tealP], [.55, .85, blueP], [.85, 1, tealP]]); lens(drum, 4.2, 10.9, 1.2, 1.4, [[0, .1, tealP], [.1, .52, blueP], [.52, .64, tealP], [.64, 1, blueP]]);
        // timber-look screen on the far side, under a pale curved rim
        { const [a, b] = panel, F = wall(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]) / rad); F.n = F.n[0] * (120 - a[0]) + F.n[1] * (1480 - a[1]) > 0 ? [-F.n[0], -F.n[1]] : F.n; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), rim = [[5, 6.4], [2.4, 10.4], [.2, 12.4], [.5, 13.5], [2, 13.9], [L * .5, 11.6], [L, 9]], yAt = s => { for (let i = 4; i < rim.length; i++) if (s <= rim[i][0]) { const q = rim[i - 1], r = rim[i]; return q[1] + (r[1] - q[1]) * (s - q[0]) / (r[0] - q[0]); } return 13.7; }, P3 = (s, y, o) => [F.x + F.u[0] * s + F.n[0] * o, y, F.z + F.u[1] * s + F.n[1] * o];
          const slope = s => s > 5 ? 0 : s > 2.4 ? 6.4 + (5 - s) * 1.54 : 10.4 + (2.4 - s) * .9; for (let s = .5; s < L; s += .55) { const y0 = Math.max(slope(s), .2), y1 = yAt(s); if (y1 > y0) beam(p, P3(s, y0, .55), P3(s, y1, .55), .5, .3, C(['#8b6d52', '#a5866a', '#7a5d46', '#b59a7d'][Math.floor(U.rnd() * 4)]), [F.n[0], 0, F.n[1]]); } for (let i = 1; i < rim.length; i++) beam(stone, P3(rim[i - 1][0], rim[i - 1][1], .75), P3(rim[i][0], rim[i][1], .75), .9, .55, C('#cdbdab')); beam(stone, P3(5, 0, .75), P3(5, 6.6, .75), .9, .55, C('#cdbdab')); }
        // terrace over the corner glass with a glass rail, and the planted eave above it on one pier
        const eave = [[149.4, 1466], [150.7, 1471], [143, 1477.6], [130, 1483]]; U.fill(green, eave, [], 16.9, .3, moss[1]); eave.forEach((a, i) => { const b = eave[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], k = U.inPoly(eave, (a[0] + b[0]) / 2 + n[0] * .2, (a[1] + b[1]) / 2 + n[1] * .2) ? -1 : 1; green.wall(a[0], a[1], b[0], b[1], 15.9, 16.9, 15.9, 16.9, n[0] * k, n[1] * k, 0, l * .3, 0, .3, moss[2]); if (i < 3) for (let s = 0; s < l; s += .9) tuft(a[0] + (b[0] - a[0]) * s / l, 16.8, a[1] + (b[1] - a[1]) * s / l, .9, .6); });
        q4(p, [149.4, 15.9, 1466], [150.7, 15.9, 1471], [143, 15.9, 1477.6], [130, 15.9, 1483], [0, -1, 0], shade); box(skin, 148.6, 1469.4, 12, 15.9, .5, .5, sand); const rl = [[149.2, 1466], [150.2, 1472], [142, 1479.6], [128, 1491.4], [112, 1505]]; for (let i = 1; i < rl.length; i++) { const a = rl[i - 1], b = rl[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; for (const k of [1, -1]) gl.wall(a[0], a[1], b[0], b[1], 12.2, 13.3, 12.2, 13.3, n[0] * k, n[1] * k, 0, l / 24, 0, .1, clear); beam(p, [a[0], 13.35, a[1]], [b[0], 13.35, b[1]], .07, .07, steel); }
        for (let k = 0; k < 230; k++) { const x = 84 + U.rnd() * 66, z = 1446 + U.rnd() * 74; if (U.inPoly(up, x, z)) tuft(x, 16.9, z, 1.1, .4); else if (U.inPoly(o, x, z)) tuft(x, 12, z, .9, .35); }
        o.forEach((a, i) => { const b = o[(i + 1) % o.length]; U.solid(a[0], a[1], b[0], b[1], 0, 12, 'wall'); });
        // white canopy with a rolled end, along the drive side
        const run = [[153.4, 1471.6], [153.2, 1466], [151.9, 1459], [149.6, 1452], [147, 1447]]; for (let i = 1; i < run.length; i++) { const a = run[i - 1], b = run[i], c = [a[0] - 5.5, a[1] + 1.4], d = [b[0] - 5.5, b[1] + 1.4], n = [b[1] - a[1], 0, a[0] - b[0]], s = n[0] > 0 ? 1 : -1; q4(p, [a[0], 5.6, a[1]], [b[0], 5.6, b[1]], [d[0], 5.6, d[1]], [c[0], 5.6, c[1]], [0, 1, 0], white); q4(p, [a[0], 4.9, a[1]], [b[0], 4.9, b[1]], [d[0], 4.9, d[1]], [c[0], 4.9, c[1]], [0, -1, 0], white); q4(p, [a[0], 4.9, a[1]], [b[0], 4.9, b[1]], [b[0], 5.6, b[1]], [a[0], 5.6, a[1]], [n[0] * s, 0, n[2] * s], white); }
        for (let k = 0; k < 6; k++) { const t0 = k / 6 * Math.PI / 2, t1 = (k + 1) / 6 * Math.PI / 2, y = t => 4 + Math.cos(t) * 1.6, d = t => Math.sin(t) * 1.6; q4(p, [153.4, y(t0), 1471.6 + d(t0)], [147.9, y(t0), 1473 + d(t0)], [147.9, y(t1), 1473 + d(t1)], [153.4, y(t1), 1471.6 + d(t1)], [0, Math.cos(t0), Math.sin(t0)], white); } const px = [151.6, 150.6, 149.9, 149.2, 148.6].find(x => ![-1.6, 0, 1.6].some(d => U.nearRoad(x + d * .24, 1463.6 + d * .97, .5, true))); if (px) box(p, px, 1463.6, 0, 5, .5, 1.7, white, .97, -.24); /* the mapped drive passes under the canopy */ for (let i = 1; i < run.length; i++) { const a = run[i - 1], b = run[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = .3; s < l; s += .55) { const x = a[0] + (b[0] - a[0]) * s / l - 2.45, z = a[1] + (b[1] - a[1]) * s / l; if (z < 1462 && !U.nearRoad(x, z, .1, true)) { box(p, x, z, .1, 2, .04, .2, white, .97, -.24); beam(p, [x, .3, z - .25], [x, 1.9, z + .25], .05, .05, white); } } gl.wall(a[0] - 2.6, a[1], b[0] - 2.6, b[1], 0, 4.9, 0, 4.9, .97, -.24, 0, l / 12, 0, .38, [.3, .34, .32]); }
      }

      // ---- 12. planted pavilions on the road side
      if (this.pod) { const o = this.pod, y1 = 10.6; for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .2) continue; const n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], k = U.inPoly(o, (a[0] + b[0]) / 2 + n[0] * .2, (a[1] + b[1]) / 2 + n[1] * .2) ? -1 : 1; if (U.inPoly(this.b.o, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
        skin.wall(a[0], a[1], b[0], b[1], 0, 6, 0, 6, n[0] * k, n[1] * k, 0, l * .1, 0, .6, sand); gl.wall(a[0], a[1], b[0], b[1], 6, y1 - 1, 6, y1 - 1, n[0] * k, n[1] * k, 0, l / 12, 0, .3, teal); beam(skin, [a[0], y1 - .5, a[1]], [b[0], y1 - .5, b[1]], 1.1, 1.1, pale); for (let s = 0; s < l; s += 1.3) { beam(p, [a[0] + (b[0] - a[0]) * s / l + n[0] * k * .08, 6, a[1] + (b[1] - a[1]) * s / l + n[1] * k * .08], [a[0] + (b[0] - a[0]) * s / l + n[0] * k * .08, y1 - 1, a[1] + (b[1] - a[1]) * s / l + n[1] * k * .08], .1, .1, white); tuft(a[0] + (b[0] - a[0]) * s / l, y1 + .2, a[1] + (b[1] - a[1]) * s / l, .85, .5); } U.solid(a[0], a[1], b[0], b[1], 0, y1, 'wall'); } U.fill(green, o, [], y1, .3, moss[1]); }

      // ---- 13. entrance: gate roof with a green leaf pattern, curved white drive walls, name stone, walls and palms
      { const g = [[191, 1478.7], [185.9, 1484.3], [171.7, 1474.9], [174.7, 1472.5]], y = 5.6; {
        const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], rows = Array.from({ length: 9 }, (_, i) => { const t = i / 8, h = y + Math.sin(t * Math.PI) * .5 - (t > .93 || t < .07 ? .5 : 0); return [L(g[3], g[0], t), L(g[2], g[1], t), h]; });
        for (let i = 1; i < 9; i++) { const [a, b, h] = rows[i - 1], [c, d, k] = rows[i]; for (const [e, up] of [[0, 1], [-.35, -1]]) q4(p, [a[0], h + e, a[1]], [b[0], h + e, b[1]], [d[0], k + e, d[1]], [c[0], k + e, c[1]], [0, up, 0], white); for (const [m, n] of [[a, c], [b, d]]) beam(p, [m[0], h - .2, m[1]], [n[0], k - .2, n[1]], .3, .45, white); for (const f of [.25, .7]) { const q = L(L(a, c, .5), L(b, d, .5), f), r = .55; beam(p, [q[0] - r, (h + k) / 2 + .03, q[1] - r * .4], [q[0] + r, (h + k) / 2 + .03, q[1] + r * .4], .8, .03, C('#8fc7ae')); } }
        for (const [a, b, h] of [rows[0], rows[8]]) { const m = L(a, b, .5); if (!U.nearRoad(m[0], m[1], .5, true)) beam(p, [m[0], 0, m[1]], [m[0], h, m[1]], .5, Math.hypot(a[0] - b[0], a[1] - b[1]) * .8, white, [a[0] - b[0], 0, a[1] - b[1]]); } } }
      const low = list => { for (let i = 1; i < list.length; i++) { const [a, b] = [list[i - 1], list[i]]; if (U.nearRoad((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .4, true) || U.nearRoad(...a, .3, true) || U.nearRoad(...b, .3, true)) continue; beam(p, [a[0], .7, a[1]], [b[0], .7, b[1]], .35, 1.4, white); U.solid(a[0], a[1], b[0], b[1], 0, 1.4, 'wall'); } }, curve = pts => new T.SplineCurve(pts.map(q => new T.Vector2(q[0], q[1]))).getPoints(14).map(v => [v.x, v.y]);
      low(curve([[166.6, 1489.5], [158.8, 1491.9], [151.4, 1495.2], [146.8, 1501.1]])); low(curve([[168.9, 1494.2], [162.5, 1498.9], [156.5, 1501.4]]));
      for (let k = 0; k < 90; k++) { const s = U.rnd(), x = 170.6 + s * 8.6 + (U.rnd() - .5) * 2, z = 1474.6 + s * 2.4 + (U.rnd() - .5) * 2; if (!U.nearRoad(x, z, 1.2, true)) tuft(x, .5 + U.rnd() * 3.6, z, 1, .8); }
      const bed = (x, z, a, b, n) => { for (let k = 0; k < n; k++) { const r = Math.sqrt(U.rnd()), w = U.rnd() * 6.283, q = x + Math.cos(w) * r * a, e = z + Math.sin(w) * r * b; if (!U.nearRoad(q, e, 1.3, true) && !U.inPoly(this.b.o, q, e)) tuft(q, .3, e, .6, .7 + U.rnd() * .5); } };
      for (const q of [[163, 1452, 7, 6, 130], [160, 1464, 5, 6, 50], [157, 1478, 4, 6, 40], [170, 1489, 6, 4, 70], [181, 1487, 6, 4, 40], [172, 1500, 5, 5, 45], [157, 1444, 7, 4, 45]]) bed(...q);
      for (let i = 0; i < 90; i++) { const s = U.rnd(), x = 151 - s * 86, z = 1551 + s * 102; if (!U.nearRoad(x, z, 2.6, true)) tuft(x, 1.6 + U.rnd() * 2.6, z, 1.7, .85); } // shrubs behind the compound wall
      const free = (list, pad) => list.find(q => !U.nearRoad(q[0], q[1], pad, true)); { const q = free([[176.5, 1471.5], [177, 1469.5], [179, 1468], [175, 1470], [173, 1471], [170, 1473], [181, 1467]], 1.6); if (q) { box(stone, q[0], q[1], 0, 2.6, 1.9, .35, C('#2c2a29'), .93, .37); sign('ITC KOHENUR', q[0] + .37 * .4, 1.6, q[1] - .93 * .4, .37, -.93, .42, { color: '#cfc9bd', font: 'Georgia, serif', weight: 400 }); } }
      const palm = (x, z, h) => { if (U.nearRoad(x, z, 1.4, true)) return; beam(p, [x, 0, z], [x, h, z], .3, .3, C('#7d6f5f')); for (let i = 0; i < 24; i++) { const a = i * 2.4, e = -.35 + i / 24 * 1.6, l = 1.5 + U.rnd() * .5, c = C(['#6b7f70', '#5b7061', '#7d9182'][i % 3]), d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], w = [-Math.sin(a) * .5, .1, Math.cos(a) * .5], q = (k, m) => [x + d[0] * l * k + w[0] * m, h + d[1] * l * k + w[1] * m, z + d[2] * l * k + w[2] * m]; for (const n of [1, -1]) q4(p, q(.1, 0), q(.75, 1), q(1.1, 0), q(.75, -1), [-Math.cos(a) * Math.sin(e) * n, Math.cos(e) * n, -Math.sin(a) * Math.sin(e) * n], c); } };
      for (const [x, z, h] of [[178, 1467, 1.6], [173, 1470, 1.4], [168, 1478, 1.8], [166, 1483, 1.4], [164, 1487, 1.6], [172, 1487, 1.5], [177, 1486, 1.4], [171, 1496, 1.6], [174, 1502, 1.7], [60, 1594, 4], [52, 1590, 4.5], [70, 1586, 4], [128, 1560, 4], [118, 1566, 3.6]]) palm(x, z, h);
      for (const [a, b] of [[[154.5, 1553.5], [64, 1661]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 4); for (let i = 0; i < n; i++) { const q = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], c = q(i / n), d = q((i + 1) / n); if (U.nearRoad(...c, .8, true) || U.nearRoad(...d, .8, true)) continue; beam(skin, [c[0], 1.5, c[1]], [d[0], 1.5, d[1]], .3, 3, sand); beam(skin, [c[0], 1.6, c[1]], [c[0] + .01, 1.6, c[1] - .5], .5, 3.3, pale); U.solid(c[0], c[1], d[0], d[1], 0, 3, 'wall'); } }
      for (const [x, z, r] of [[112, 1375, 9], [116, 1390, 9], [120, 1405, 8], [122, 1420, 8], [128, 1432, 8], [177, 1432, 9], [171, 1444, 8], [166, 1456, 7], [200, 1500, 10], [190, 1512, 9]]) U.keep(x, z, r);

      { const leaf = new T.IcosahedronGeometry(1, 0), n = leaf.attributes.position.count; leaf.setAttribute('normal', leaf.attributes.position.clone()); leaf.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); const m = new T.InstancedMesh(leaf, M.solid, tufts.length), o = new T.Object3D(), c = new T.Color(); m.castShadow = m.receiveShadow = true; tufts.forEach(([x, y, z, a, b, d, r, k], i) => { o.position.set(x, y, z); o.scale.set(a, b, d); o.rotation.set(0, r, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setRGB(...k)); }); m.computeBoundingSphere(); W.group.add(m); }
      W.group.add(skin.mesh(M.paint), p.mesh(M.paint), gl.mesh(M.glass), green.mesh(M.solid), roof.mesh(M.solid), stone.mesh(M.paint));
    }
  });
})();
