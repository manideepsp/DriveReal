// Cognine Technologies and the lanes beside it in Kavuri Hills, and Sree Lakshmi Heaven's Woman's Hostel near Metro Pillar C-1728.
// What comes from photos and what is guessed is listed in reference/cognine-lane/SOURCES.md.
(function () {
  'use strict';
  const T = THREE, W = window.World, K = W.landmarkKit, { quad, beam, sign, face, blob } = K;
  const LANE = [[1078.4, 872.7], [1105.4, 813.1], [1146.8, 718.8], [1163.1, 687.2], [1179.6, 654.4]]; // from Cognine up to the metro road
  const BACK = [[1007, 840.6], [1027.9, 786.6], [1051.9, 738.6]]; // the next lane west, shown in four Commons photos
  const HOST = [[875.8, 631.1], [878.7, 565.1]];
  const near = (x, z) => K.claim(b => Math.hypot(b.cx - x, b.cz - z) < 1.6);
  let U, M, C, g; // g: one buffer per material, shared by everything here so the lanes stay cheap to draw

  // a point s metres along a lane and d metres to its right (looking from the first point to the last)
  function on(l, s, d = 0) {
    let i = 1, L; for (; ; i++) { L = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (s <= L || i === l.length - 1) break; s -= L; }
    const ux = (l[i][0] - l[i - 1][0]) / L, uz = (l[i][1] - l[i - 1][1]) / L; return { x: l[i - 1][0] + ux * s - uz * d, z: l[i - 1][1] + uz * s + ux * d, ux, uz };
  }
  // the walls of a building, each seen from outside; pick(dx, dz) is the wall facing that way most directly
  function walls(b) {
    const w = b.o.map((p, i) => { const q = b.o[(i + 1) % b.o.length], f = face(p, q), m = [(p[0] + q[0]) / 2 - b.cx, (p[1] + q[1]) / 2 - b.cz]; return f.n[0] * m[0] + f.n[2] * m[1] > 0 ? f : face(q, p); });
    w.pick = (dx, dz) => w.reduce((a, f) => f.n[0] * dx + f.n[2] * dz > a.n[0] * dx + a.n[2] * dz ? f : a); return w;
  }

  // ------------------------------------------------------------------ parts
  const DARK = [.035, .045, .055], tone = (s, y) => { const k = .7 + .6 * Math.abs(Math.sin(s * 12.9 + y * 7.7)); return [DARK[0] * k, DARK[1] * k * 1.1, DARK[2] * k * 1.25]; };
  function win(f, s, y, w, h, o = {}) { // s is the middle of the window
    const fr = o.frame || C('#e9e7e0'), e = o.edge === undefined ? .1 : o.edge, d = o.out || 0;
    f.box(g.paint, s - w / 2 - e, s + w / 2 + e, y - e, y + h + e, d, d + .07, fr); f.rect(g.glass, s - w / 2, s + w / 2, y, y + h, d + .085, o.glass || tone(s + f.L, y));
    const n = o.n || 2; for (let i = 1; i < n; i++) f.box(g.paint, s - w / 2 + w * i / n - .03, s - w / 2 + w * i / n + .03, y, y + h, d + .08, d + .11, o.bar || C('#e9e7e0'));
    if (o.shade) f.box(g.wall, s - w / 2 - .2, s + w / 2 + .2, y + h + .12, y + h + .22, d, d + .5, o.shade);
    if (o.grill) for (let i = 0; i <= 5; i++) f.box(g.paint, s - w / 2 + w * i / 5 - .015, s - w / 2 + w * i / 5 + .015, y, y + h, d + .1, d + .13, C('#6b6a66'));
  }
  function shutter(f, s0, s1, y1, c, d = 0) { for (let y = .15; y < y1; y += .2) f.rect(g.paint, s0, s1, y, Math.min(y1, y + .2), d + .04 + (Math.round(y / .2) % 2) * .015, U.mul(C(c), Math.round(y / .2) % 2 ? 1 : .72)); f.box(g.paint, s0, s1, 0, .16, d, d + .1, U.mul(C(c), .5)); }
  function ac(f, s, y, d = 0) { f.box(g.paint, s - .42, s + .42, y, y + .56, d + .08, d + .42, C('#e4e4df')); f.rect(g.paint, s - .32, s + .12, y + .08, y + .48, d + .43, C('#55585a')); }
  const under = (f, s0, s1, y, d0, d1, c) => { const w = [f.at(s0, y, d0), f.at(s1, y, d0), f.at(s1, y, d1), f.at(s0, y, d1)]; quad(g.wall, ...w, c); quad(g.wall, ...w.reverse(), c); }; // the ceiling under a slab: boxes have no bottom face
  const pipe = (f, s, h, c = '#d9d2bf', d = 0) => { const a = f.at(s, .2, d + .09), b = f.at(s, h, d + .09); beam(g.paint, a, b, .1, .1, C(c)); };
  function clothes(f, s0, s1, y, d) { const p = ['#1c2436', '#7d8791', '#2f7f9e', '#20242b', '#4c5f4a', '#8c2f35', '#d8d4c8']; for (let i = 0, s = s0; s < s1 - .4; i++, s += .55) { const c = C(p[(i * 3 + Math.round(y)) % 7]), h = .55 + (i * 37 % 10) * .03, a = f.at(s, y - h, d), b = f.at(s + .45, y - h, d), e = f.at(s + .45, y, d), k = f.at(s, y, d); quad(g.paint, a, b, e, k, c); quad(g.paint, b, a, k, e, c); } beam(g.paint, f.at(s0, y, d), f.at(s1, y, d), .02, .02, C('#ddd9cc')); }
  function roof(b, h, wall, tanks = 2, edge = .9, room = true) {
    U.fill(g.wall, b.o, [], h, .1, C('#a59f93')); if (edge) for (const f of walls(b)) { f.box(g.wall, 0, f.L, h, h + edge, -.16, 0, wall); f.box(g.wall, -.05, f.L + .05, h + edge, h + edge + .08, -.22, .05, U.mul(wall, .85)); } if (!room) return;
    const f = walls(b)[0]; g.wall.box(b.cx, b.cz, h, h + 2.4, 1.6, 2, f.u[0], f.u[2], wall); for (let i = 0; i < tanks; i++) blob(g.paint, new T.CylinderGeometry(.58, .62, 1.3, 10), [b.cx + f.u[0] * (i * 1.5 - .7), h + 3.05, b.cz + f.u[2] * (i * 1.5 - .7)], [1, 1, 1], C(i % 2 ? '#e6e6df' : '#191a1c'));
  }
  // an ordinary residential block: st gives its colours and window habits
  function block(b, st) {
    const h = b.h, n = Math.max(2, Math.round((h - 3) / 3.05) + 1), fh = (h - 3) / (n - 1), wall = C(st.wall), fr = C(st.frame), F = walls(b);
    for (const f of F) {
      f.rect(g.wall, 0, f.L, 0, h, 0, wall, .2); const front = st.dir && f === F.pick(st.dir[0], st.dir[1]), k = Math.max(1, Math.round(f.L / (front ? 3.1 : 4.2))), bw = f.L / k;
      for (let y = 1; y < n; y++) {
        const y0 = 3 + (y - 1) * fh; if (st.band && front) f.box(g.wall, 0, f.L, y0 - .16, y0 + .12, 0, .16, C(st.band));
        for (let i = 0; i < k; i++) { const s = (i + .5) * bw;
          if (front && st.open && (i + y) % 3 === 0) { f.rect(g.paint, s - 1.05, s + 1.05, y0 + .75, y0 + 2.45, .03, C('#4a3a30')); for (const [a, q, c, e] of [[s - 1.2, s - 1.05, y0 + .6, y0 + 2.6], [s + 1.05, s + 1.2, y0 + .6, y0 + 2.6], [s - 1.2, s + 1.2, y0 + .6, y0 + .75], [s - 1.2, s + 1.2, y0 + 2.45, y0 + 2.6]]) f.box(g.paint, a, q, c, e, 0, .12, fr); if ((i + y) % 2) clothes(f, s - .9, s + .9, y0 + 2.1, .1); }
          else if (!front && i % 2) win(f, s, y0 + 1.7, .55, .5, { frame: fr, n: 1 });
          else { win(f, s, y0 + .95, st.tall ? .8 : 1.25, st.tall ? 1.55 : 1.2, { frame: fr, edge: st.edge || .12, n: st.tall ? 1 : 2, shade: st.shade && wall, grill: st.grill }); if (front && (i * 5 + y * 3) % 7 === 0) ac(f, s, y0 + .15); } }
      }
      if (front) { // open parking and gates at street level
        for (let i = 0; i < k; i++) { const s0 = i * bw + .25, s1 = (i + 1) * bw - .25; if (i % 3 === 1) shutter(f, s0, s1, 2.5, ['#5c7f96', '#8a8d8c', '#3f6b4e'][i % 2 + (n % 2)]); else { f.rect(g.paint, s0, s1, 0, 2.5, .03, C('#2c2824')); if (i % 3 === 0) for (let s = s0; s < s1; s += .22) f.box(g.paint, s, s + .03, .1, 2.1, .06, .1, C('#23211f')); } }
        if (st.pil) for (let i = 0; i <= k; i++) f.box(g.wall, Math.max(0, i * bw - .2), Math.min(f.L, i * bw + .2), 0, h, 0, .28, C(st.pil));
        for (const s of [bw * .98, f.L - bw * .98]) pipe(f, s, h - .3, st.pipe);
      }
    }
    roof(b, h, wall, 1 + n % 2);
  }

  // ------------------------------------------------------------------ street furniture
  const wires = [];
  function strand(a, b, sag) { const n = 6, p = i => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }; for (let i = 0; i < n; i++) wires.push(...p(i), ...p(i + 1)); }
  const inside = (x, z) => U.bldGrid.at(x, z).some(b => !b.skip && U.inPoly(b.o, x, z)), open = (x, z, r) => !U.nearRoad(x, z, .15, true) && [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([i, j]) => !inside(x + i, z + j));
  // concrete poles wrapped in loops of cable, with drops across the lane to both sides
  function poles(l, from, to, step, side) {
    let was = null; for (let s = from, i = 0; s <= to; s += step, i++) {
      let q = null; for (const t of [0, 1.5, -1.5, 3, -3, 4.5]) { const e = on(l, s + t, side * 3.75); if (open(e.x, e.z, .2)) { q = e; break; } } if (!q) continue;
      const { x, z, ux, uz } = q, P = (a, y, o) => [x + ux * a - uz * o, y, z + uz * a + ux * o], grey = C('#a29d92'), black = C('#19191b'); beam(g.paint, P(0, 0, 0), P(0, 8.2, 0), .24, .2, grey); beam(g.paint, P(0, 7.7, -.7), P(0, 7.7, .7), .09, .09, C('#5d564e')); beam(g.paint, P(0, 6.5, -.1), P(.1, 6.8, -side * 1.3), .05, .05, C('#77797a')); beam(g.paint, P(0, 6.75, -side * 1.2), P(.1, 6.82, -side * 1.75), .16, .08, C('#d6d4ca'));
      for (const [y, r, t] of [[5.6, .42, .5], [5.1, .33, 1.1], [4.5, .36, .2]]) blob(g.paint, new T.TorusGeometry(r, .05, 4, 12), P(.06, y, -side * .16), [1, 1, 1], black, [0, Math.atan2(-uz, ux) + t * .4, 0]); beam(g.paint, P(.05, 3.6, -side * .15), P(.05, 7.2, -side * .15), .2, .16, black); g.paint.box(x - ux * .22, z - uz * .22, 3, 3.6, .16, .2, ux, uz, C('#8c9093'));
      U.solid(x, z, x, z, 0, 8, 'lamp').r = .16; U.keep(x, z, 3);
      if (was) { for (let k = 0; k < 9; k++) strand([was[0], 7.7 - k * .33, was[2]], [x, 7.6 - (k * 5 % 9) * .34, z], .35 + (k * 7 % 5) * .14); }
      for (let k = 0; k < 4; k++) { const a = (k * 11 % 7) * 2 - 6; for (let o = 5; o < 19; o += .5) { const e = P(a * o / 8, 0, -side * o), b = U.bldGrid.at(e[0], e[2]).find(b => !b.skip && U.inPoly(b.o, e[0], e[2])); if (b) { strand([x, 6.9 - k * .5, z], [e[0], Math.min(b.h - .3, 5.6 + (k * 3 % 4) * .8), e[2]], .3 + k * .12); break; } } } was = [x, 0, z];
    }
  }
  const PAINT = ['#1d1f22', '#5c1220', '#23252a', '#b3201c', '#2453a0', '#c7c9ca', '#8d9296', '#4f7fb5'];
  function bikes(l, s0, n, side, d = 4.3) { for (let i = 0; i < n; i++) { const q = on(l, s0 + i * .85, side * d); if (!open(q.x, q.z, .8) || U.nearRoad(q.x, q.z, .95, true)) continue; W.extra.bikes.push({ x: q.x, z: q.z, s: 1, r: Math.atan2(-q.uz * side, q.ux * side) + Math.PI + ((i * 7) % 5 - 2) * .07, c: PAINT[(i * 3 + Math.round(s0)) % 8] }); U.solid(q.x, q.z, q.x, q.z, 0, 1.1, 'bike').r = .8; } }
  function stall(l, s, side, k, d = 4.9) { const q = on(l, s, side * d); if (!open(q.x, q.z, 1.2) || U.nearRoad(q.x, q.z, 1.05, true)) return; W.extra.stalls.push({ k, x: q.x, z: q.z, s: 1, r: Math.atan2(q.uz * side, -q.ux * side) }); U.solid(q.x - q.ux * .9, q.z - q.uz * .9, q.x + q.ux * .9, q.z + q.uz * .9, 0, 2.4, 'stall').r = .85; U.keep(q.x, q.z, 3); }
  // a row of single-storey eateries and shops with generic words only
  const SHOPS = [['TIFFINS', '#b3261e', '#ffe08a'], ['CHAI & SNACKS', '#1f5fa8', '#ffffff'], ['MEALS', '#1c7a4a', '#ffffff'], ['FAST FOOD', '#e0a21b', '#5a1d10'], ['XEROX', '#efe9d8', '#1c2b45'], ['JUICE', '#d8541c', '#ffffff'], ['BAKERY', '#7a2e1d', '#ffe9b8'], ['KIRANA', '#2f5a3b', '#ffffff']];
  function row(l, s0, n, side, d0, depth, first, w = 3.6) {
    for (let i = 0; i < n; i++) {
      const a = on(l, s0 + i * w, side * d0), b = on(l, s0 + (i + 1) * w, side * d0), a1 = on(l, s0 + i * w, side * (d0 + depth)), b1 = on(l, s0 + (i + 1) * w, side * (d0 + depth)), m = on(l, s0 + (i + .5) * w, side * (d0 + depth / 2)); if ([a, b, a1, b1, m].some(p => inside(p.x, p.z) || U.nearRoad(p.x, p.z, .3, true))) continue;
      const A = [a.x, a.z], B = [b.x, b.z], out = face(A, B), f = out.n[0] * (m.x - a.x) + out.n[2] * (m.z - a.z) < 0 ? out : face(B, A), [t, bg, fg] = SHOPS[(first + i) % 8], wc = C(['#c9b99a', '#8fa9b5', '#d9d3c4', '#c2a08c', '#b9c4b0'][(first + i) % 5]), h = 3 + (i * 5 % 3) * .2, L = f.L;
      f.box(g.wall, 0, L, 0, h, -depth, -depth + .15, wc); for (const s of [0, L - .14]) f.box(g.wall, s, s + .14, 0, h, -depth, 0, wc); f.box(g.wall, 0, L, h, h + .14, -depth, .1, C('#8f8a80')); f.box(g.wall, 0, L, 0, .22, -depth, .35, C('#8c877d'));
      if ((first + i) % 4 === 3) shutter(f, .14, L - .14, h - .7, '#4f7f9c', -.05); else { // open front: counter, shelves of packets, a lit back wall
        f.box(g.paint, .5, L - 1.1, .22, 1.05, -.5, -.1, C('#b9bcbd')); f.box(g.paint, .5, L - 1.1, 1.05, 1.5, -.42, -.2, C('#8fa4ab')); for (let k = 0; k < 9; k++) f.box(g.paint, .35 + k * .33, .6 + k * .33, 1.45 + (k % 3) * .4, 1.75 + (k % 3) * .4, -depth + .2, -depth + .4, C(['#c94f3a', '#d9a441', '#3f77a8', '#e6e0cf', '#4f8a5b'][k % 5]));
        for (let k = 0; k < 7; k++) f.box(g.paint, .3 + k * .19, .45 + k * .19, h - 1.15 - (k % 2) * .16, h - .75, .02, .05, C(['#c9372c', '#e0a21b', '#2a62a8', '#3f8a4f'][k % 4])); }
      f.box(g.sign, .08, L - .08, h - .62, h + .1, .1, .2, C(bg)); if ((first + i) % 4 !== 3) { const q = f.at(L / 2, h - .8, -.7); (W.shopLamps = W.shopLamps || []).push(q); } { const q = f.at(L / 2, h - .26, .215); sign(t, q[0], q[1], q[2], f.n[0], f.n[2], Math.min(.42, (L - .5) / t.length * 1.35), { color: fg }); }
      { const p = f.at(0, h - .68, .1), q = f.at(L, h - .68, .1), r = f.at(L, h - 1.05, 1.15), s = f.at(0, h - 1.05, 1.15), c = C(['#5f7f95', '#8d8f8e', '#3f6f8f'][i % 3]); quad(g.paint, s, r, q, p, c); quad(g.paint, p, q, r, s, U.mul(c, .6)); }
      U.solid(a.x, a.z, b.x, b.z, 0, h, 'wall'); U.solid(a.x, a.z, a1.x, a1.z, 0, h, 'wall'); U.solid(b.x, b.z, b1.x, b1.z, 0, h, 'wall'); U.keep(m.x, m.z, 4.5);
    }
  }
  function apron(conc, l, s0, s1, side, d1) { for (let s = s0; s < s1 - .1; s += 3) { const e = Math.min(s1, s + 3), a = on(l, s, side * 3.1), b = on(l, e, side * 3.1), c = on(l, e, side * d1), d = on(l, s, side * d1), y = .045; conc.up(a.x, y, a.z, b.x, y, b.z, c.x, y, c.z, .2, C('#a8a297')); conc.up(a.x, y, a.z, c.x, y, c.z, d.x, y, d.z, .2, C('#a8a297')); } }
  function gateWall(f, gap, c, h = 1.5, d = 0) { // compound wall with an opening
    for (const [a, b] of [[0, gap[0]], [gap[1], f.L]]) { if (b - a < .3) continue; f.box(g.wall, a, b, 0, h, d - .1, d + .1, c); f.box(g.wall, a - .05, b + .05, h, h + .1, d - .16, d + .16, U.mul(c, .8)); const p = f.at(a, 0, d), q = f.at(b, 0, d); U.solid(p[0], p[2], q[0], q[2], 0, h, 'wall'); }
    for (const s of gap) f.box(g.wall, s - .22, s + .22, 0, h + .5, d - .22, d + .22, U.mul(c, .9));
  }
  const start = () => { if (g) return; U = K.U; M = K.M; C = U.col; g = { wall: new U.Geo(), paint: new U.Geo(), glass: new U.Geo(), sign: new U.Geo() }; W.extra = W.extra || { bikes: [], stalls: [], autos: [] }; };
  function finish() {
    const gm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .35 }), wm = new T.BufferGeometry(); wm.setAttribute('position', new T.Float32BufferAttribute(wires, 3));
    W.group.add(g.wall.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .94 })), g.paint.mesh(M.paint), g.glass.mesh(gm), g.sign.mesh(window.Air.flag(M.paint.clone(), 'AIR_SIGN', '.6')), new T.LineSegments(wm, new T.LineBasicMaterial({ color: '#151517' }))); wires.length = 0; g = null;
  }

  // ------------------------------------------------------------------ Cognine and its two lanes
  const NORTH = [.449, -.894], EAST = [.894, .449];
  window.Landmarks.push({
    name: 'Cognine Technologies', key: 'KeyO', spot: { x: 1093.3, z: 839.9, face: [1078.4, 872.7] },
    claim() {
      U = K.U; const c = this.c = near(1073.5, 893.1); c.name = 'Cognine Technologies';
      this.ack = near(1165.3, 668.9) || K.claim(b => Math.hypot(b.cx - 1165, b.cz - 669) < 3); this.ack.name = 'A.C.K Bhavan'; this.ack.h = 13.6;
      const at = (x, z, h) => { const b = K.claim(b => Math.hypot(b.cx - x, b.cz - z) < 3); if (h) b.h = h; return b; };
      this.gallery = at(1171, 691); this.blue = at(1191, 678, 17.4); this.shops = at(1182, 673, 3.3); this.mauve = at(1159, 660, 13.6);
      { const m = this.mauve, f = walls(m).pick(...NORTH), west = m.o.map((p, i) => [(p[0] - f.at(0)[0]) * f.u[0] + (p[1] - f.at(0)[2]) * f.u[2], i]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(q => q[1]); let k = 0; while (k < 2.9 && west.every(i => !U.nearRoad(m.o[i][0] + f.u[0] * (k + .2), m.o[i][1] + f.u[2] * (k + .2), .8, true))) k += .1; for (const i of west) m.o[i] = [m.o[i][0] + f.u[0] * k, m.o[i][1] + f.u[2] * k]; this.wider = k; } // the photos show it wider than its mapped outline
      for (const b of [this.ack, this.shops]) { const q = walls(b).pick(...NORTH); for (const s of [.2, .8]) { const p = q.at(q.L * s, 0, 4); U.keep(p[0], p[2], 6); } } // no trees in front of the name boards
      for (const b of [this.ack, this.gallery, this.blue, this.shops]) b.photo = true; // passed a separate review against the photos on 30 December 2026
      this.rear = at(1180.8, 696.3, 18);
      this.back = [ // colours and window styles follow the order seen in the photos; which mapped building is which is a guess
        [at(1007, 812), { wall: '#ecd9a6', frame: '#f3efe2', band: '#f6f2e6', dir: [.93, .36], grill: 1, shade: 1 }], [at(1018, 779), { wall: '#e8dfd0', frame: '#f1ede4', pil: '#8e3b3a', band: '#efe9de', dir: [.93, .36] }], [at(1024, 769), { wall: '#dedfdc', frame: '#ffffff', shade: 1, dir: [.93, .36], open: 1 }], [at(1035, 751), { wall: '#f1ebda', frame: '#8d4a35', edge: .16, dir: [.89, .45] }],
        [at(1031, 818), { wall: '#d9d2c1', frame: '#94504a', edge: .16, dir: [-.93, -.36], open: 1 }], [at(1046, 777), { wall: '#ecebe6', frame: '#d8b45a', shade: 1, dir: [-.89, -.45], band: '#d8b45a' }], [at(1049, 767), { wall: '#e6dd9b', frame: '#6b3f2a', shade: 1, dir: [-.89, -.45], band: '#cfccc4' }], [at(1053, 759), { wall: '#c3d7e2', frame: '#27a9c6', edge: .18, tall: 1, dir: [-.89, -.45] }]];
    },
    build(conc) {
      start(); const white = C('#f1efe9');
      { // 1. Cognine: real position, footprint and satellite height. The look of the building is a guess.
        const b = this.c, h = b.h, F = walls(b), f = F.pick(.4, -.91), L = f.L, fl = (h - 3.4) / 4, grey = C('#5b6670'), pale = C('#e6e4de'), blue = [.03, .07, .12];
        for (const w of F) if (w !== f) { w.rect(g.wall, 0, w.L, 0, h, 0, pale, .2); const k = Math.round(w.L / 3.6); for (let y = 0; y < 5; y++) for (let i = 0; i < k; i++) if (y || i % 2) win(w, (i + .5) * w.L / k, (y ? 3.4 + (y - 1) * fl : 0) + 1, 1.5, 1.3, { shade: pale }); }
        f.rect(g.wall, 0, L, 3.2, h, 0, pale, .2); for (let y = 0; y < 4; y++) { const y0 = 3.4 + y * fl; f.rect(g.glass, 2.2, L - .5, y0 + .7, y0 + fl - .5, .06, blue); f.box(g.paint, 2.1, L - .4, y0 + .55, y0 + .7, 0, .3, grey); f.box(g.paint, 2.1, L - .4, y0 + fl - .5, y0 + fl - .35, 0, .45, grey); for (let i = 0; i <= 6; i++) { const s = 2.2 + (L - 2.7) * i / 6; f.box(g.paint, s - .035, s + .035, y0 + .7, y0 + fl - .5, .05, .13, C('#c9ced1')); } }
        f.box(g.wall, 0, 2, 0, h + 1.4, 0, .45, grey); for (let y = 0; y < 4; y++) f.rect(g.glass, .6, 1.4, 3.9 + y * fl, 5.6 + y * fl, .47, blue);
        f.rect(g.paint, 2, L, 0, 3.2, -.02, C('#3a3f43')); f.rect(g.glass, 4.2, L - 1.4, .15, 2.7, .02, [.05, .08, .1]); for (const s of [4.2, 5.7, 7.2, L - 1.4]) f.box(g.paint, s - .05, s + .05, 0, 2.8, 0, .1, C('#c9ced1')); f.box(g.paint, 3, L - .6, 3, 3.2, 0, 1.9, C('#d5d7d8'));
        f.box(g.paint, 2.2, L - .3, 3.3, 4.05, .1, .22, white); { const q = f.at((L + 1.9) / 2, 3.68, .24); sign('Cognine Technologies', q[0], q[1], q[2], f.n[0], f.n[2], .62, { color: '#1d3557', weight: 600 }); const r = f.at((L + 2) / 2, h + 1.05, .1); sign('COGNINE', r[0], r[1], r[2], f.n[0], f.n[2], 1.7, { color: '#1d3557' }); }
        roof(b, h, pale); gateWall(f, [3.6, 8.2], C('#cfcabd'), 1.4, 4.6);
        for (let i = 0; i < 3; i++) { const q = f.at(.9 + i * .9, 0, 2.4); W.extra.bikes.push({ x: q[0], z: q[2], s: 1, r: Math.atan2(f.n[0], f.n[2]), c: PAINT[i + 2] }); U.solid(q[0], q[2], q[0], q[2], 0, 1.1, 'bike').r = .7; }
        for (let i = 0; i < 2; i++) { const q = f.at(L - .5, 0, 1.2 + i * 1.5); blob(g.paint, new T.IcosahedronGeometry(.55, 1), [q[0], .9, q[2]], [1, 1.2, 1], C('#3f6b35')); blob(g.paint, new T.CylinderGeometry(.32, .25, .5, 8), [q[0], .25, q[2]], [1, 1, 1], C('#9a5638')); } }
      { // 2. A.C.K Bhavan: cream galleries with orange mouldings, open at the lane end, over a white shopfront
        const b = this.ack, F = walls(b), cream = C('#f3dcb0'), or = C('#d98a2b'), pink = C('#d98f7c'), f = F.pick(...NORTH), e = F.pick(...EAST), Y = [6.2, 9.3, 12.4], h = b.h, D = 1.3;
        for (const w of F) { if (w === f) continue; const end = w === e ? w.L - D : w.L; w.rect(g.wall, 0, end, 0, h, 0, cream, .2); if (w === e) w.rect(g.wall, end, w.L, 0, 4.75, 0, cream, .2); for (const y of Y) for (let i = 0; i < 3; i++) win(w, (i + .45) * end / 3, y - 1.9, 1.1, 1.3, { frame: C('#cfc6b0'), shade: cream }); }
        f.rect(g.wall, 0, f.L, 3.2, h, -D, cream, .2); f.rect(g.paint, 0, f.L, 0, 3.2, -.3, C('#cfcac0'));
        for (const y of Y) {
          f.box(g.wall, -.2, f.L + .2, y - .12, y, -D, .16, U.mul(cream, .85)); under(f, -.2, f.L + .2, y - .13, -D, .16, C('#f1ebdc'));
          for (const [w, s0, s1, i0] of [[f, -.12, f.L + .2, 0], [e, e.L - D, e.L + .12, 1]]) { w.box(g.wall, s0, s1, y, y + 1.2, -.05, .12, cream); w.box(g.paint, s0 - .05, s1 + .05, y + 1.17, y + 1.3, -.1, .2, or); w.box(g.paint, s0, s1, y + 1.04, y + 1.16, .12, .16, pink); w.box(g.paint, s0 - .05, s1 + .05, y - .14, y, .1, .2, or); }
          for (let i = 0; i < 3; i++) { const s = (i + .5) * f.L / 3; f.box(g.wall, s - .95, s + .95, y + .32, y + .86, .12, .16, C('#e6cd92')); for (let k = 0; k < 4; k++) { const t = s - .93 + k * .47; beam(g.wall, f.at(t + .04, y + .37, .17), f.at(t + .43, y + .81, .17), .05, .04, C('#fbecc4')); beam(g.wall, f.at(t + .43, y + .37, .17), f.at(t + .04, y + .81, .17), .05, .04, C('#fbecc4')); } } }
        for (const y of [4.75, 7.7, 10.8]) for (const s of [2, f.L - 2]) win(f, s, y, 1.4, 1.15, { out: -D, frame: C('#8d8a80'), n: 3 }); clothes(f, .6, 3.6, Y[1] + 2.4, -.3);
        f.box(g.paint, -.1, f.L + .1, 3.1, 4.75, -.3, .5, C('#f4f4f2')); f.box(g.paint, .2, 3, 4.85, 6.6, .22, .3, C('#e9eef2')); { const q = f.at(1.6, 5.75, .32); sign(["A.C.K MEN'S", 'HOSTEL'], q[0], q[1], q[2], f.n[0], f.n[2], .42, { color: '#2a5fa8' }); }
        for (const [s0, s1] of [[.7, 1.5], [1.9, f.L * .55], [f.L * .55 + .4, f.L - .5]]) shutter(f, s0, s1, 3, '#b7a59b', -.28); for (let i = 0; i < 4; i++) f.box(g.wall, 0, f.L, 0, .55 - i * .14, -.3, .2 + i * .3, C('#75645c'));
        f.box(g.paint, f.L * .24, f.L * .8, Y[1] + .1, Y[1] + 1.2, .18, .3, C('#33203f')); { const q = f.at(f.L * .52, Y[1] + .65, .32); sign('A.C.K BHAVAN', q[0], q[1], q[2], f.n[0], f.n[2], .72, { color: '#f4f2ec', font: 'Georgia, serif' }); }
        roof(b, h, cream, 2, 0); }
      { // 3. white block: three solid bands around two open galleries along the lane, and a tin top storey
        const b = this.gallery, h = b.h, F = walls(b), f = F.pick(-EAST[0], -EAST[1]), nf = F.pick(...NORTH), wt = C('#dfe3e2'), n = 2, fh = (h - 3) / n, T0 = h + .8;
        for (const w of F) if (w !== f) { w.rect(g.wall, 0, w.L, 0, T0, 0, wt, .2); if (w === nf) for (const y of [3.9, 6.7]) win(w, w.L * (y > 5 ? .3 : .45), y, .8, .9, { frame: C('#5b2f22'), n: 1 }); if (w.L > 12) for (let i = 1; i < 5; i++) win(w, w.L * i / 5, 4.4, 1, 1.1, {}); }
        f.rect(g.wall, 0, f.L, 0, T0, -1.5, wt, .2); for (let y = 0; y <= n; y++) { const y0 = 3 + y * fh; f.box(g.wall, 0, f.L, y0 - .16, y0, -1.5, .25, C('#cdd2d2')); under(f, 0, f.L, y0 - .17, -1.5, .25, wt); f.box(g.wall, 0, f.L, y0, y0 + .85, .12, .25, wt); f.box(g.wall, 0, f.L, y0 + .85, y0 + .93, .05, .32, C('#b9a9a6')); if (y < n) for (let s = 1.6; s < f.L - 1; s += 3) { f.box(g.paint, s, s + .85, y0, y0 + 2.05, -1.5, -1.45, C('#5a3527')); win(f, s + 1.8, y0 + .9, .8, 1, { out: -1.5 }); } }
        for (let s = 0; s < f.L - .3; s += f.L / 6) { f.box(g.wall, s, s + .3, 0, 3, -.2, .1, wt); shutter(f, s + .4, s + f.L / 6 - .1, 2.6, ['#5d6f78', '#8a8272', '#46606e'][Math.round(s) % 3], -.6); f.box(g.wall, s, s + f.L / 6, 0, .4, -1.5, .5, C('#7c776d')); }
        const tin = C('#7e98a3'); for (const w of F) { w.rect(g.paint, .2, w.L - .2, T0, T0 + 1.9, -.3, tin); for (let s = .4; s < w.L; s += .55) w.box(g.paint, s, s + .04, T0, T0 + 1.9, -.3, -.25, U.mul(tin, .7)); w.box(g.paint, -.3, w.L + .3, T0 + 1.9, T0 + 2.05, -.8, .5, C('#3f4a50')); under(w, -.3, w.L + .3, T0 + 1.89, -.8, .5, C('#8d9498')); } U.fill(g.wall, b.o, [], T0 + 2, .1, C('#6d777b')); U.fill(g.wall, b.o, [], T0, .1, C('#a59f93')); }
      { // 4. pale blue block: five rows of windows over the ground floor, one more storey at the rear, open balconies at the far end of the lane side
        const b = this.blue, h = b.h, top = h + 2.8, bl = C('#86b3c6'), wh = C('#f4f5f3'), F = walls(b), v = F.pick(-EAST[0], -EAST[1]), back = v.L * .66, deep = F.pick(...NORTH).L;
        const row = (w, y0, s0, s1, k) => { for (let i = 0; i < k; i++) { const q = (s1 - s0) / k, s = s0 + (i + .4) * q; win(w, s, y0 + .8, 1.25, 1.2, { frame: wh, edge: .14, glass: (i * 2 + Math.round(y0)) % 4 ? undefined : [.05, .28, .5] }); win(w, s + 1.4, y0 + 1.5, .42, .4, { frame: C('#dfe6e6'), n: 1, edge: .06 }); } };
        for (const w of F) { const end = w === v ? w.L - 2.7 : w.L, k = w === v ? 3 : Math.max(2, Math.round(w.L / 3.8)); w.rect(g.wall, 0, end, 0, h, 0, bl, .2); for (let y = 0; y < 5; y++) row(w, 3.2 + y * 2.83, 0, end, k); for (let i = 1; i < k; i++) pipe(w, i * end / k - .1, h - .4, '#a9c6d0'); }
        { const s0 = v.L - 2.7, cr = C('#cdb98f'); v.rect(g.wall, s0, v.L, 0, h, -1.1, cr, .2); v.rect(g.wall, s0, v.L, 0, 5.9, 0, bl, .2); for (let y = 1; y < 5; y++) { const y0 = 3.2 + y * 2.83; v.box(g.wall, s0, v.L, y0 - .2, y0 + .95, -.1, .02, bl); v.box(g.wall, s0, v.L, y0 - .2, y0, -1.1, 0, U.mul(cr, .8)); under(v, s0, v.L, y0 - .21, -1.1, .02, cr); } under(v, s0, v.L, h - .02, -1.1, .02, cr); v.box(g.wall, s0 - .05, s0 + .12, 5.9, h, -1.1, .01, bl); v.box(g.wall, v.L - .15, v.L, 5.9, h, -1.1, .01, bl); }
        v.box(g.wall, back, v.L, h, top, -deep, 0, bl); win(v, (back + v.L - 2.6) / 2, h + .8, 1.25, 1.2, { frame: wh, edge: .14 }); v.box(g.paint, v.L - 2.6, v.L + .02, h, top, -.1, .06, C('#1f86c4')); v.box(g.wall, back - .1, v.L + .1, top, top + .15, -deep - .1, .1, U.mul(bl, .85));
        roof(b, h, bl, 2, .9, false); for (const f of F) { f.box(g.paint, 0, f.L, h + 1.55, h + 1.6, -.1, -.05, C('#5a5d5f')); for (let s = 0; s < f.L; s += .5) f.box(g.paint, s, s + .025, h + .95, h + 1.6, -.1, -.07, C('#5a5d5f')); } }
      { // 5. low corner shops. Metro road, left to right: open goods shop, whitewashed wall with blue doors, ochre shutter. Lane side: rubble wall, green milk shop, tiffin counter, shutter
        const b = this.shops, h = b.h, F = walls(b), f = F.pick(...NORTH), v = F.pick(-EAST[0], -EAST[1]), w = f.L / 3, k = v.L / 4; for (const q of F) q.rect(g.wall, 0, q.L, 0, h, 0, C('#a9a59b'), .2); U.fill(g.wall, b.o, [], h, .1, C('#6e6a62'));
        const board = (q, s0, s1, t, bg, fg) => { q.box(g.sign, s0, s1, 2.45, 3.2, .3, .42, C(bg)); const p = q.at((s0 + s1) / 2, 2.83, .44); sign(t, p[0], p[1], p[2], q.n[0], q.n[2], Math.min(.42, (s1 - s0 - .3) / t.length * 1.4), { color: fg }); };
        f.rect(g.paint, .2, w - .1, 0, 2.3, .03, C('#2a2522')); for (let i = 0; i < 12; i++) f.box(g.paint, .25 + i * .18, .4 + i * .18, 1.5 - (i % 3) * .25, 2.2, .06, .16, C(['#c9372c', '#e0a21b', '#3f8a4f', '#d8d4c8', '#a5588a'][i % 5])); f.box(g.paint, w * .6, w - .15, .1, 1.3, .05, .5, C('#d3c7a8')); board(f, .1, w - .05, 'HOME GOODS', '#b8323a', '#ffffff');
        f.rect(g.wall, w, 2 * w, 0, h, .04, C('#dcd8cd'), .2); for (const s of [w * 1.14, w * 1.51]) { f.box(g.paint, s, s + w * .35, .1, 2.15, .05, .1, C('#1f78b4')); f.box(g.paint, s + .1, s + w * .35 - .1, 1.05, 1.12, .1, .13, C('#155a88')); } board(f, w + .1, 2 * w - .1, 'PUNCTURE', '#b8452f', '#ffe08a'); shutter(f, 2 * w + .15, 3 * w - .15, 2.4, '#c9a45a'); f.box(g.paint, 0, f.L, 2.3, 2.38, 0, 1, C('#6f8794'));
        for (let y = 0; y < 5; y++) for (let i = 0; i < 6; i++) v.box(g.wall, i * k / 6 + (y % 2) * .12, (i + 1) * k / 6 - .04 + (y % 2) * .12, y * .5, y * .5 + .46, 0, .06 + (i * 7 + y * 3) % 3 * .02, C(['#8d8a83', '#a19c92', '#7d7b76'][(i + y * 2) % 3]));
        shutter(v, k + .25, 2 * k - .2, 2.3, '#37a04a'); board(v, k + .1, 2 * k - .1, 'MILK', '#2c8a4b', '#ffffff'); v.rect(g.paint, 2 * k + .2, 3 * k - .2, 0, 2.3, .03, C('#2a2522')); v.box(g.paint, 2 * k + .4, 3 * k - 1, .2, 1, .05, .5, C('#b88a3c')); board(v, 2 * k + .1, 3 * k - .1, 'TIFFINS', '#e2b53a', '#8b1f1a'); shutter(v, 3 * k + .2, 4 * k - .2, 2.3, '#4c5b63'); board(v, 3 * k + .1, 4 * k - .1, 'HARDWARE', '#5f8d93', '#ffffff'); v.box(g.paint, k, v.L, 2.3, 2.38, 0, 1.1, C('#5f8194')); v.box(g.wall, k, v.L, 0, .3, 0, .9, C('#807b71')); }
      { // 6. mauve block beside A.C.K Bhavan: upright ribs, square tiles, balconies on the A.C.K side, windows against the middle rib
        const b = this.mauve, h = b.h, F = walls(b), mv = C('#b9a9b8'), rib = C('#a08fa2'), dk = C('#2a2a2e'), jt = U.mul(mv, .78), f = F.pick(...NORTH), m = f.L * .46; for (const w of F) { w.rect(g.wall, 0, w.L, 0, h, 0, mv, .2); for (let y = 4; y < h; y += .6) w.box(g.wall, 0, w.L, y, y + .03, 0, .02, jt); if (w !== f) for (let y = 4.4; y < h - 1.5; y += 3.2) for (let i = 0; i < 2; i++) win(w, w.L * (.28 + i * .44), y, 1, 1.1, {}); }
        for (let s = .6; s < f.L; s += .6) f.box(g.wall, s, s + .03, 7, h, 0, .02, jt); f.rect(g.wall, .4, f.L - .4, 3.6, 6.9, .025, C('#6f7078'), .2); f.box(g.wall, .5, f.L - .5, 6.75, 7.1, 0, .7, mv); for (let s = .9; s < f.L - .6; s += .8) f.box(g.wall, s, s + .4, 6.55, 6.8, .1, .66, mv);
        const four = (s, y, w) => { f.rect(g.paint, s - w / 2, s + w / 2, y - .1, y + 1.55, .03, dk); for (let i = 0; i < 4; i++) { const t = s + (i - 1.5) * w / 4; f.box(g.paint, t - w * .108, t + w * .108, y, y + 1.4, .04, .08, C('#d8d6d6')); f.rect(g.glass, t - w * .062, t + w * .062, y + .12, y + 1.25, .09, tone(t, y)); } };
        for (const s of [0, m, f.L - .5]) f.box(g.wall, s, s + .5, 2.9, h + .8, 0, .8, rib); for (let y = 0; y < 3; y++) { const y0 = 4.4 + y * 3.15; four((1.55 + m - .05) / 2, y0, m - 1.6); four(m + 1.85, y0, 2.4); f.rect(g.paint, .5, 1.4, y0 + .2, y0 + 1.75, .035, C('#3a3436')); f.box(g.wall, .5, 1.4, y0 - .75, y0 + .2, 0, .1, mv); if (y && f.L > 9) win(f, f.L - 1.35, y0 + .6, .9, .7, { n: 1, frame: C('#8d8390'), glass: [.2, .22, .23] }); }
        f.rect(g.paint, .6, 2, 0, 2.7, .04, C('#1d1c1e')); for (let s = .65; s < 2; s += .17) f.box(g.paint, s, s + .04, .1, 2.5, .05, .09, C('#4a4640')); shutter(f, 2.2, m - .1, 2.6, '#2a5f9c'); shutter(f, m + .6, f.L - .6, 2.6, '#2a5f9c'); f.box(g.paint, 2.2, m, 2.8, 3.9, .4, .5, C('#b3322a')); f.box(g.paint, m + .6, f.L - .6, 2.8, 4, .4, .5, C('#26457d')); roof(b, h, mv); }
      if (this.rear) block(this.rear, { wall: '#d5dad8', frame: '#f4f5f3', dir: [-EAST[0], -EAST[1]] }); // tall white block seen behind the corner in the 2026 photo
      for (const [b, st] of this.back) if (b) block(b, st);
      // 7. lane life
      apron(conc, LANE, 2, 72, 1, 6.6); apron(conc, LANE, 6, 74, -1, 9); apron(conc, LANE, 76, 172, 1, 6); apron(conc, LANE, 74, 128, -1, 11.6); apron(conc, LANE, 128, 168, -1, 5.5); apron(conc, LANE, 172, 226, 1, 5); apron(conc, BACK, 4, 108, 1, 5.2); apron(conc, BACK, 4, 108, -1, 5);
      row(LANE, 78, 9, -1, 5.2, 4, 0); row(LANE, 40, 6, 1, 5.2, 4, 4); row(LANE, 104, 4, 1, 5.2, 4, 2); row(LANE, 30, 5, -1, 5.2, 4, 5); row(LANE, 137, 2, 1, 5.2, 3.6, 7);
      poles(LANE, 6, 222, 23, -1); poles(BACK, 6, 106, 20, -1); for (const [s, n, d] of [[14, 4, 1], [66, 4, 1], [92, 4, 1], [126, 5, 1], [150, 5, 1], [172, 3, 1], [24, 4, -1], [66, 5, -1], [114, 4, -1], [132, 5, -1], [160, 4, -1]]) bikes(LANE, s, n, d); for (const [s, n, d] of [[14, 5, 1], [30, 4, 1], [52, 3, 1], [72, 4, 1], [90, 4, 1], [20, 3, -1], [60, 3, -1], [84, 4, -1]]) bikes(BACK, s, n, d, 4.1);
      for (const [s, d, k] of [[34, 1, 0], [122, 1, 4], [146, -1, 1], [60, -1, 3], [168, 1, 5]]) stall(LANE, s, d, k); { const q = on(BACK, 40, 4.6); if (open(q.x, q.z, .6)) W.extra.autos.push({ x: q.x, z: q.z, s: 1, r: Math.atan2(q.ux, q.uz), c: '#ffffff' }); }
    }
  });

  // ------------------------------------------------------------------ the hostel
  window.Landmarks.push({
    name: "Sree Lakshmi Heaven's Woman's Hostel", key: 'KeyO', spot: { x: 878, z: 596, face: [876, 624] },
    claim() { const b = this.b = K.claim(b => Math.hypot(b.cx - 893.8, b.cz - 621.6) < 2); b.name = this.name; b.gone = true; }, // gone: its mapped shops get their boards here, not from street.js
    build(conc) {
      start(); const b = this.b, h = b.h, F = walls(b), f = F.pick(-1, -.1), wall = C('#e9c9b6'), tr = C('#8d3f4c'), n = 3, fh = (h - 3.2) / n;
      for (const w of F) { w.rect(g.wall, 0, w.L, 0, h, 0, wall, .2); if (w === f) continue; const k = Math.round(w.L / 3.4); for (let y = 0; y < n; y++) for (let i = 0; i < k; i++) { const s = (i + .5) * w.L / k; win(w, s, 3.2 + y * fh + .9, 1.1, 1.15, { shade: wall, grill: 1 }); if ((i + y) % 3 === 0) ac(w, s, 3.2 + y * fh + .1); } }
      for (let y = 0; y < n; y++) { const y0 = 3.2 + y * fh, k = 4, w = f.L / k; f.box(g.wall, 0, f.L, y0 - .14, y0 + .06, 0, 1, C('#d9b8a4')); for (let i = 0; i < k; i++) { const s = (i + .5) * w; win(f, s - .45, y0 + .85, .9, 1.2, { grill: 1 }); f.box(g.paint, s + .3, s + 1.05, y0 + .06, y0 + 2.1, 0, .05, C('#6b4433')); if ((i + y) % 2) clothes(f, i * w + .3, i * w + 2.2, y0 + 2.2, .8); } for (let s = 0; s <= f.L; s += .16) f.box(g.paint, s, s + .025, y0 + .06, y0 + 1.05, .94, .97, C('#4b4d50')); f.box(g.paint, 0, f.L, y0 + 1.05, y0 + 1.1, .92, .99, C('#4b4d50')); for (const s of [0, w * 2 - .12, f.L - .24]) f.box(g.wall, s, s + .24, y0, y0 + fh, .76, 1, tr); }
      const w = f.L / 3; for (const [i, t, bg, fg] of [[0, 'Ghar Ka Khaana', '#b3261e', '#ffe9b8'], [2, '4ME', '#1f5fa8', '#ffffff']]) { f.rect(g.paint, i * w + .3, (i + 1) * w - .3, .2, 2.4, .03, C('#2a2522')); f.box(g.paint, i * w + .6, (i + 1) * w - 1.4, .2, 1.05, .05, .5, C('#a9adaf')); f.box(g.sign, i * w + .1, (i + 1) * w - .1, 2.45, 3, .1, .24, C(bg)); const q = f.at((i + .5) * w, 2.73, .26); sign(t, q[0], q[1], q[2], f.n[0], f.n[2], .4, { color: fg }); }
      f.rect(g.glass, w + .9, 2 * w - .9, .2, 2.4, .05, [.05, .07, .09]); f.box(g.wall, w + .5, 2 * w - .5, 2.45, 2.6, 0, 1.3, tr);
      f.box(g.paint, .3, f.L - .3, 3.35, 4.2, 1.02, 1.12, C('#f3f0e8')); { const q = f.at(f.L / 2, 3.78, 1.14); sign("Sree Lakshmi Heaven's Woman's Hostel", q[0], q[1], q[2], f.n[0], f.n[2], .62, { color: '#7a1f3d', weight: 600 }); }
      roof(b, h, wall, 3); apron(conc, HOST, 2, 62, 1, 6.2); apron(conc, HOST, 2, 62, -1, 6); poles(HOST, 4, 56, 24, -1);
      bikes(HOST, 21, 5, 1); bikes(HOST, 44, 4, 1); bikes(HOST, 12, 4, -1); bikes(HOST, 36, 4, -1); stall(HOST, 30, -1, 0); stall(HOST, 52, -1, 1);
      finish();
    }
  });
})();
