// Moving traffic and pedestrians. Only what is near the player exists; everything is drawn with instancing.
// Roads become directed lanes ("edges"). Each edge knows, every 3 m, how far left and right a vehicle can go without touching a wall, pier or ramp.
// Lateral position o is measured in metres to the LEFT of the mapped centre line, so two-way traffic uses o > 0 and keeps left.
(function () {
  'use strict';
  const T = THREE, W = window.World, X = window.Traffic = { level: 2, vehicles: [], people: [], stats: { spawned: 0, removed: 0, stuck: 0, hits: 0 } };
  let ONLY = null; // limits traffic to the roads with that name; null means everywhere
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TICK = 1 / 30;
  let seed = 99; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)];
  // class: 0 two-wheeler, 1 auto, 2 car or van, 3 bus. L length, w width, m mass in kg, v share of the road's speed, a acceleration
  const CLASS = [{ need: 1 }, { need: 1.6 }, { need: 2 }, { need: 2.9 }];
  const KIND = {
    bikeA: { c: 0, L: 1.95, w: .74, m: 210, v: 1.08, a: 2.6 }, bikeB: { c: 0, L: 1.85, w: .74, m: 190, v: .95, a: 2.2 }, bikeC: { c: 0, L: 1.95, w: .74, m: 270, v: .98, a: 2 },
    auto: { c: 1, L: 2.75, w: 1.35, m: 480, v: .82, a: 1.5 }, hatch: { c: 2, L: 3.75, w: 1.66, m: 1050, v: 1, a: 2 }, sedan: { c: 2, L: 4.4, w: 1.74, m: 1250, v: 1.04, a: 2.1 },
    suv: { c: 2, L: 4.5, w: 1.84, m: 1700, v: 1, a: 1.9 }, van: { c: 2, L: 4.2, w: 1.6, m: 1500, v: .8, a: 1.3 }, bus: { c: 3, L: 10.4, w: 2.5, m: 9500, v: .76, a: 1 },
    wedge: { c: 2, L: 4.55, w: 1.98, m: 1450, v: 1.12, a: 3.6, rare: 6 }, tourer: { c: 2, L: 4.7, w: 1.95, m: 1600, v: 1.1, a: 3.2, rare: 6 }, track: { c: 2, L: 4.6, w: 2.02, m: 1400, v: 1.14, a: 3.8, rare: 6 }
  };
  // where the lamps are, for the glow in front of them: head [from the middle, height, z], tail the same
  const LAMPS = { bikeA: [[0, .92, .56], [0, .68, -.9]], bikeB: [[0, .92, .56], [0, .68, -.9]], bikeC: [[0, .92, .56], [0, .68, -.9]], auto: [[.27, .76, 1.18], [.52, .76, -1.3]], van: [[.52, .7, 2.08], [.62, .6, -2.1]], bus: [[.92, .78, 5.22], [1.02, .95, -5.22]], hatch: [[.55, .63, 1.76], [.62, .76, -1.8]], sedan: [[.57, .57, 2.1], [.64, .72, -2.13]], suv: [[.63, .73, 2.15], [.7, .86, -2.18]], wedge: [[.63, .4, 2.2], [.7, .7, -2.24]], tourer: [[.62, .46, 2.28], [.66, .68, -2.32]], track: [[.65, .4, 2.23], [.72, .74, -2.27]] };
  for (const k in KIND) { const q = KIND[k], n = Math.max(2, Math.ceil(q.L / q.w)); q.k = k; q.hl = q.L / 2; q.r = q.w / 2; q.at = Array.from({ length: n }, (_, i) => -q.hl + q.r + (q.L - q.w) * i / (n - 1)); }
  const MIX = [['bikeA', 22], ['bikeB', 16], ['bikeC', 11], ['auto', 21], ['hatch', 10], ['sedan', 7], ['suv', 6], ['van', 3], ['bus', 4], ['wedge', .35], ['tourer', .35], ['track', .3]]; // a supercar is a rare sight
  const SUPER = ['wedge', 'tourer', 'track'];
  const SPEED = { 7: 14, 6: 12.5, 5: 11, 4: 10, 3: 8, 2: 5.5 };
  const CAP = [0, 55, 175], DENSE = [0, .3, 1], FAR = 300;

  let U, edges = [], slots = new Map(), ready = false; const SLOT = 60;
  // ------------------------------------------------------------------ what blocks a road
  function blocked(x, z, y, pad, solidOnly) {
    for (const s of W.solidAt(x, z)) { if (s.kind === 'water' || s.top <= y + .15 || s.base >= y + 3.2) continue; if (W.nearest(s, x, z).d - (s.r || 0) < pad) return true; }
    for (const b of U.bldGrid.at(x, z)) {
      if (b.skip || b.type === 'roof' || b.type === 'train_station' || b.h <= y + .2) continue;
      if (b.rad === undefined) { b.rad = 0; for (const p of b.o) b.rad = Math.max(b.rad, Math.hypot(p[0] - b.cx, p[1] - b.cz)); }
      if ((b.cx - x) ** 2 + (b.cz - z) ** 2 < b.rad * b.rad && U.inPoly(b.o, x, z)) return true;
    }
    if (solidOnly) return false; for (const s of U.roadGrid.at(x, z)) if (s.r.bridge) { const n = W.nearest(s, x, z), h = s.ah + (s.bh - s.ah) * n.t; if (n.d < s.hw + (y > .3 ? 0 : .3 + pad) && h - y > (y > .3 ? 1.3 : .5) && h - 1.2 - y < 3.3) return true; } // flyover ramps
    return false;
  }
  X.blocked = blocked;

  // ------------------------------------------------------------------ road network
  function network() {
    edges = X.edges = []; slots = new Map();
    const V = new Map(), node = (p) => { const k = Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10); let v = V.get(k); if (!v) V.set(k, v = { x: p[0], z: p[1], inc: [], c: null }); return v; };
    for (const r of U.roads) {
      if (r.rank < 2 || ONLY && !ONLY.test(r.name)) continue; const q = [];
      r.pts.forEach((p, i) => { const n = node(p); if (!q.length || q[q.length - 1].n !== n) q.push({ n, y: r.h ? r.h[i] : 0 }); }); if (q.length < 2) continue;
      q.forEach((p, i) => { if (i < q.length - 1) p.n.inc.push({ r, q, i, d: 1 }); if (i) p.n.inc.push({ r, q, i, d: -1 }); });
    }
    const go = h => !h.r.one || h.d === 1, come = h => !h.r.one || h.d === -1; // may leave / arrive along this half
    const junction = n => { if (n.j === undefined) { const [a, b] = n.inc; n.j = n.inc.length !== 2 || a.r.one !== b.r.one || (a.r.one ? (come(a) && go(b)) === (come(b) && go(a)) : false); } return n.j; };
    const raw = [];
    for (const n of V.values()) if (junction(n)) for (const h of n.inc) if (go(h)) {
      let { r, q, i, d } = h; const p = [], sg = []; let y = q[i].y; p.push([n.x, n.z, y]); let u;
      for (let g = 0; g < 4000; g++) { i += d; u = q[i].n; p.push([u.x, u.z, q[i].y]); sg.push(r); if (junction(u)) break; const o = u.inc.find(k => !(k.r === r && k.i === i && k.d === -d && k.q === q)); ({ r, q, i, d } = o); }
      let len = 0; const cum = [0]; for (let k = 1; k < p.length; k++) cum.push(len += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
      if (junction(u) && len > .5) raw.push({ a: n, b: u, p, sg, cum, raw: len, last: sg[sg.length - 1], first: sg[0], lh: h });
    }
    // how much of each end belongs to the junction
    const dir = (e, end) => { const p = e.p, L = e.raw, at = s => { let k = 1; while (k < p.length - 1 && e.cum[k] < s) k++; const t = (s - e.cum[k - 1]) / (e.cum[k] - e.cum[k - 1] || 1); return [p[k - 1][0] + (p[k][0] - p[k - 1][0]) * t, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * t]; }, s = Math.min(8, L), u = end ? at(L - s) : at(0), v = end ? at(L) : at(s), l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[0] - u[0]) / l, (v[1] - u[1]) / l]; };
    const trim = (e, n, end) => { const r = end ? e.last : e.first, d = dir(e, end); let t = 0; for (const h of n.inc) { if (h.r === r) { if (n.inc.length > 2) continue; } const a = h.q[h.i].n, b = h.q[h.i + h.d].n, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, s = Math.abs(d[0] * (b.z - a.z) - d[1] * (b.x - a.x)) / l; t = Math.max(t, h.r.hw * s); const f = (d[0] * (b.x - a.x) + d[1] * (b.z - a.z)) / l * (end ? -1 : 1); if (f > .5) t = Math.max(t, Math.min(22, (h.r.hw + r.hw) / (2 * Math.sqrt(Math.max(.001, (1 - f) / 2))))); /* where roads fork, wait before they overlap */ } return n.inc.length < 2 ? 0 : t + 1.6; };
    for (const e of raw) { e.ta = Math.min(trim(e, e.a, false), e.raw * .42); e.tb = Math.min(trim(e, e.b, true), e.raw * .42); }
    // junction nodes a few metres apart act as one junction
    const find = n => { while (n.up) n = n.up; return n; };
    for (const n of V.values()) if (junction(n)) { n.box = [n.x, n.z, n.x, n.z]; }
    for (const e of raw.slice().sort((a, b) => a.raw - b.raw)) if (e.raw < e.ta + e.tb + 14 || e.raw < 9) { const a = find(e.a), b = find(e.b); if (a === b) continue; const q = [Math.min(a.box[0], b.box[0]), Math.min(a.box[1], b.box[1]), Math.max(a.box[2], b.box[2]), Math.max(a.box[3], b.box[3])]; if (Math.hypot(q[2] - q[0], q[3] - q[1]) > 105) continue; b.up = a; a.box = q; }
    const D = window.MAP_DATA.core.map(v => v / 10) /* dead ends at or beyond the edge of the first map are where roads leave the game */, clusters = new Map();
    for (const n of V.values()) if (junction(n)) { const f = find(n); let c = clusters.get(f); if (!c) clusters.set(f, c = { hold: [], wait: [] }); n.c = c; n.out = []; }
    for (const e of raw) { e.inner = e.a.c === e.b.c && e.raw < 70; e.a.out.push(e); }
    for (const e of raw) if (!e.inner) { sample(e, dir); e.sink = e.b.inc.length < 2 && e.last.rank >= 3 && (e.b.x < D[0] + 40 || e.b.x > D[2] - 40 || e.b.z < D[1] + 40 || e.b.z > D[3] - 40); e.moves = []; edges.push(e); }
    for (const e of edges) if (e.open >= CLASS[0].need) { movements(e); if (ONLY && !e.moves.length) e.sink = true; }
    // a class only uses lanes from which it can carry on
    for (const e of edges) e.alive = CLASS.map((c, k) => e.open >= c.need && (k < 3 || e.rank >= 4));
    for (let ch = true, g = 0; ch && g < 3000; g++) { ch = false; for (const e of edges) for (let k = 0; k < 4; k++) if (e.alive[k] && !e.sink && !e.moves.some(m => m.cls >= k && m.out.alive[k])) { e.alive[k] = false; ch = true; } }
    signals([...V.values()].filter(n => n.c)); for (const e of edges) if (e.alive[0]) for (let i = 0; i < e.n; i += 4) { const k = Math.floor(e.x[i] / SLOT) + ',' + Math.floor(e.z[i] / SLOT), l = slots.get(k), s = { e, i }; if (l) l.push(s); else slots.set(k, [s]); }
  }

  // Junctions with mapped traffic signals. Opposite approaches share a green; the lights run to a fixed cycle.
  X.time = 0; X.lit = [];
  function signals(nodes) {
    const on = new Set(); X.lit = []; for (const q of window.METRO_DATA.signals) { let b = null, d = 32; for (const n of nodes) { const k = Math.hypot(n.x - q[0] / 10, n.z - q[1] / 10); if (k < d) { d = k; b = n.c; } } if (b) on.add(b); }
    let k = 0; for (const c of on) { const l = edges.filter(e => e.b.c === c && e.alive[0] && e.rank >= 3).sort((a, b) => b.rank - a.rank), ph = []; for (const e of l) { const h = [e.tx[e.n - 1], e.tz[e.n - 1]]; let g = ph.find(q => q.l.length < 3 && h[0] * q.h[0] + h[1] * q.h[1] < -.8); if (!g) ph.push(g = { h, l: [], t: 0 }); g.l.push(e); }
      if (ph.length < 2) continue; let t = 0; for (const g of ph) { g.at = t; g.G = g.l.some(e => e.rank >= 5) ? 18 : 11; t += g.G + 5; for (const e of g.l) { e.phase = g; X.lit.push(e); } } c.sig = { cyc: t, off: 7 * k++, ph }; } X.stats.signals = k;
  }
  const light = X.light = e => { const c = e.b.c.sig, g = e.phase; if (!c || !g) return 2; const t = (X.time + c.off) % c.cyc - g.at; return t < 0 || t >= g.G + 3 ? 0 : t < g.G ? 2 : 1; }; // 0 red, 1 amber, 2 green

  // Lays samples every 3 m between the junction ends and finds the clear corridor.
  function sample(e) {
    const s0 = e.ta, L = e.raw - e.ta - e.tb, n = e.n = Math.max(3, Math.ceil(L / 3) + 1), ds = e.ds = L / (n - 1), F = () => new Float32Array(n); e.len = L;
    e.x = F(); e.z = F(); e.y = F(); e.tx = F(); e.tz = F(); e.lo = F(); e.hi = F(); e.vm = F(); e.hw = F(); e.rank = 0; e.name = e.first.name; const one = e.one = e.first.one;
    let k = 1; const road = [];
    for (let i = 0; i < n; i++) { const s = s0 + ds * i; while (k < e.p.length - 1 && e.cum[k] < s) k++; const a = e.p[k - 1], b = e.p[k], t = clamp((s - e.cum[k - 1]) / (e.cum[k] - e.cum[k - 1] || 1), 0, 1); e.x[i] = a[0] + (b[0] - a[0]) * t; e.z[i] = a[1] + (b[1] - a[1]) * t; e.y[i] = a[2] + (b[2] - a[2]) * t; road[i] = e.sg[k - 1]; e.hw[i] = road[i].hw; e.rank = Math.max(e.rank, road[i].rank); }
    const ox = e.x.slice(), oz = e.z.slice(); for (let i = 1; i < n - 1; i++) { e.x[i] = (ox[i - 1] + 2 * ox[i] + ox[i + 1]) / 4; e.z[i] = (oz[i - 1] + 2 * oz[i] + oz[i + 1]) / 4; }
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = e.x[b] - e.x[a], dz = e.z[b] - e.z[a], l = Math.hypot(dx, dz) || 1; e.tx[i] = dx / l; e.tz[i] = dz / l; }
    const base = SPEED[Math.min(7, e.rank)] || 5; e.v = base;
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), turn = Math.abs(Math.atan2(e.tx[a] * e.tz[b] - e.tz[a] * e.tx[b], e.tx[a] * e.tx[b] + e.tz[a] * e.tz[b])) / (ds * (b - a)); e.vm[i] = Math.min(base, Math.max(2.5, Math.sqrt(2.4 / Math.max(turn, .001)))); }
    // clear runs across the road, joined along it so that the narrowest place is as wide as possible
    let prev = null; const all = [];
    for (let i = 0; i < n; i++) {
      const r = road[i], q0 = one ? -r.hw + (r.bridge ? .55 : .3) : .12, q1 = r.hw - (r.bridge ? .55 : .25), m = Math.max(1, Math.round((q1 - q0) / .4)), st = (q1 - q0) / m, runs = []; let a = null;
      if (!r.bridge) { const o = (q0 + q1) / 2, h = W.surface(e.x[i] + e.tz[i] * o, e.z[i] - e.tx[i] * o, 0).y; e.y[i] = h; }
      for (let j = 0; j <= m; j++) { const o = q0 + st * j, bad = blocked(e.x[i] + e.tz[i] * o, e.z[i] - e.tx[i] * o, e.y[i], .2); if (!bad && a === null) a = o; if ((bad || j === m) && a !== null) { const b = bad ? o - st : o; if (b - a > .7) runs.push({ a, b, m: 0, sum: 0, p: null }); a = null; } }
      for (const u of runs) { if (!prev) { u.m = u.b - u.a; u.sum = u.m; } else for (const p of prev) { const ov = Math.min(u.b, p.b) - Math.max(u.a, p.a), mm = Math.min(p.m, ov), sum = p.sum + u.b - u.a; if (mm > .7 && (Math.min(mm, 3.2) > Math.min(u.m, 3.2) + .01 || Math.min(mm, 3.2) > Math.min(u.m, 3.2) - .01 && sum > u.sum)) { u.m = mm; u.sum = sum; u.p = p; } } }
      prev = runs.filter(u => u.m > .7); if (!prev.length) { e.open = 0; return; } all.push(prev);
    }
    let u = prev.reduce((a, b) => Math.min(b.m, 3.2) > Math.min(a.m, 3.2) + .01 || Math.min(b.m, 3.2) > Math.min(a.m, 3.2) - .01 && b.sum > a.sum ? b : a); const lo = [], hi = [];
    for (let i = n - 1; i >= 0; i--) { lo[i] = u.a; hi[i] = u.b; u = u.p; }
    e.open = 99; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); e.lo[i] = Math.max(lo[a], lo[i], lo[b]); e.hi[i] = Math.min(hi[a], hi[i], hi[b]); e.open = Math.min(e.open, e.hi[i] - e.lo[i]); }
  }

  const P = { x: 0, y: 0, z: 0, tx: 0, tz: 0 }, Q = { x: 0, y: 0, z: 0, tx: 0, tz: 0 };
  function onEdge(e, s, o, p) { const f = clamp(s / e.ds, 0, e.n - 1), i = Math.min(e.n - 2, f | 0), t = f - i, g = 1 - t; const tx = e.tx[i] * g + e.tx[i + 1] * t, tz = e.tz[i] * g + e.tz[i + 1] * t, l = Math.hypot(tx, tz) || 1, over = s > e.len ? s - e.len : 0; p.tx = tx / l; p.tz = tz / l; p.x = e.x[i] * g + e.x[i + 1] * t + p.tz * o + p.tx * over; p.z = e.z[i] * g + e.z[i + 1] * t - p.tx * o + p.tz * over; p.y = e.y[i] * g + e.y[i + 1] * t; return p; }
  function onPath(c, s, p) { const n = c.x.length, f = clamp(s / c.ds, 0, n - 1), i = Math.min(n - 2, f | 0), t = f - i, dx = c.x[i + 1] - c.x[i], dz = c.z[i + 1] - c.z[i], l = Math.hypot(dx, dz) || 1; p.x = c.x[i] + dx * t; p.z = c.z[i] + dz * t; p.y = c.y[i] + (c.y[i + 1] - c.y[i]) * t; p.tx = dx / l; p.tz = dz / l; return p; }
  // Clear range for the middle of a vehicle of half width r, over the stretch s to s + ahead
  const R = [0, 0]; function room(e, s, ahead, r) { const i = clamp(Math.round(s / e.ds), 0, e.n - 1), j = Math.min(e.n - 1, i + Math.ceil(ahead / e.ds)); let a = -99, b = 99; for (let k = i; k <= j; k++) { const l = Math.max(a, e.lo[k]), h = Math.min(b, e.hi[k]); if (h - l < r * 2) break; a = l; b = h; } if (b - a < r * 2) { a = b = (e.lo[i] + e.hi[i]) / 2; R[0] = R[1] = a; } else { R[0] = a + r; R[1] = b - r; } return R; }

  // Smooth way through a junction, from lateral oa on edge e to ob on the next one
  function way(e, m, oa, ob) {
    const at = []; onEdge(e, e.len, oa, P); at.push([P.x, P.z, P.tx, P.tz, P.y]);
    for (const v of m.via) if (v.raw > 9) { const h = v.raw / 2; let k = 1; while (k < v.p.length - 1 && v.cum[k] < h) k++; const a = v.p[k - 1], b = v.p[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = (h - v.cum[k - 1]) / l, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, w = v.first.hw, o = v.first.one ? clamp((oa + ob) / 2, -w + 1.2, w - 1.2) : w * .45; at.push([a[0] + (b[0] - a[0]) * t + tz * o, a[1] + (b[1] - a[1]) * t - tx * o, tx, tz, a[2] + (b[2] - a[2]) * t]); }
    onEdge(m.out, 0, ob, P); at.push([P.x, P.z, P.tx, P.tz, P.y]); const px = [], py = [], pz = [];
    for (let i = 1; i < at.length; i++) { const a = at[i - 1], b = at[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = d * .39, n = Math.max(3, Math.ceil(d / 1.2)); for (let j = i > 1 ? 1 : 0; j <= n; j++) { const t = j / n, g = 1 - t, A = g * g * g, B = 3 * g * g * t, C = 3 * g * t * t, D = t * t * t; px.push(A * a[0] + B * (a[0] + a[2] * k) + C * (b[0] - b[2] * k) + D * b[0]); pz.push(A * a[1] + B * (a[1] + a[3] * k) + C * (b[1] - b[3] * k) + D * b[1]); py.push(a[4] + (b[4] - a[4]) * t); } }
    const cum = [0]; for (let i = 1; i < px.length; i++) cum.push(cum[i - 1] + Math.hypot(px[i] - px[i - 1], pz[i] - pz[i - 1])); const L = Math.max(.6, cum[cum.length - 1]), n = Math.max(2, Math.ceil(L / 1.4) + 1), c = { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), len: L, ds: L / (n - 1) };
    for (let i = 0, k = 1; i < n; i++) { const s = c.ds * i; while (k < px.length - 1 && cum[k] < s) k++; const t = clamp((s - cum[k - 1]) / (cum[k] - cum[k - 1] || 1), 0, 1); c.x[i] = px[k - 1] + (px[k] - px[k - 1]) * t; c.y[i] = py[k - 1] + (py[k] - py[k - 1]) * t; c.z[i] = pz[k - 1] + (pz[k] - pz[k - 1]) * t; } return c;
  }
  const OFF = [[0, -.4, .4], [-.75, .75], [-.95, .95], [-1.35, 1.35]];
  function fits(c, from, to) { let k = from; for (; k <= to; k++) for (let i = 0; i < c.x.length; i++) { const a = Math.max(0, i - 1), b = Math.min(c.x.length - 1, i + 1), dx = c.x[b] - c.x[a], dz = c.z[b] - c.z[a], l = Math.hypot(dx, dz) || 1; for (const o of OFF[k]) if (blocked(c.x[i] + dz / l * o, c.z[i] - dx / l * o, c.y[i], .12)) return k - 1; } return to; }
  function movements(e) {
    const best = new Map(), n = e.n - 1, hx = e.tx[n], hz = e.tz[n];
    const walk = (node, via, len, from) => {
      for (const x of node.out) {
        if (x.b === (from ? from.a : e.a) && x.lh && Math.abs(x.raw - (from || e).raw) < .3 && x.first === (from || e).last) continue; // straight back
        if (x.inner) { if (via.length < 9 && len + x.raw < 140 && !via.includes(x) && x.b !== node && !(from && x.b === from.a) && !(best.get(x.b) < len + x.raw && via.length > 3)) walk(x.b, [...via, x], len + x.raw, x); continue; }
        if (x.open < CLASS[0].need) continue; const o = best.get(x); if (!o || o.l > len) best.set(x, { out: x, via, l: len });
      }
    }; walk(e.b, [], 0, null);
    for (const m of best.values()) {
      const x = m.out, dot = hx * x.tx[0] + hz * x.tz[0]; m.turn = Math.atan2(hx * x.tz[0] - hz * x.tx[0], dot); if (dot < -.8 && Math.hypot(x.x[0] - e.x[n], x.z[0] - e.z[n]) < 7) continue; // no turning on the spot
      const c = way(e, m, (e.lo[n] + e.hi[n]) / 2, (x.lo[0] + x.hi[0]) / 2); if (c.len > 135) continue; m.cls = fits(c, 0, Math.min(3, e.open >= 2.9 && x.open >= 2.9 && x.rank >= 4 ? 3 : 2)); if (m.cls < 0) continue;
      m.w = (x.rank + .5) ** 2 * (Math.abs(m.turn) < .6 ? 2.6 : dot < -.8 ? .12 : 1) * (x.rank < 3 && e.rank >= 4 ? .5 : 1); e.moves.push(m);
    }
  }

  // ------------------------------------------------------------------ vehicles
  const list = X.vehicles; let car = null, eye = { x: 0, z: 0, fx: 0, fz: 1 }, near = [], nearT = 0, ids = 0, want = 0;
  const me = { id: 0, player: true, k: { at: [1.25, 0, -1.25], r: .9, hl: 2.1, w: 1.8 }, x: 0, y: 0, z: 0, hx: 0, hz: 1, v: 0, cx: [0, 0, 0], cz: [0, 0, 0] };
  function circles(v) { const a = v.k.at; for (let i = 0; i < a.length; i++) { v.cx[i] = v.x + v.hx * a[i]; v.cz[i] = v.z + v.hz * a[i]; } }
  function syncMe() { if (!car) return; me.x = car.x; me.y = car.y; me.z = car.z; me.hx = -Math.sin(car.yaw); me.hz = -Math.cos(car.yaw); me.v = car.speed; circles(me); }
  function pose(v) { // from lane position to world position; leaves the heading turned towards any sideways drift
    if (v.path && v.on) onPath(v.path, v.s, P); else onEdge(v.e, v.s, v.o, P);
    let hx = P.tx, hz = P.tz; if (v.drift) { hx += P.tz * v.drift; hz -= P.tx * v.drift; } if (v.kr) { const c = Math.cos(v.kr), s = Math.sin(v.kr), q = hx * c - hz * s; hz = hx * s + hz * c; hx = q; }
    const l = Math.hypot(hx, hz) || 1; v.hx = hx / l; v.hz = hz / l; v.x = P.x + v.kx; v.z = P.z + v.kz; v.y = P.y; circles(v);
  }
  function overlap(a, b) { let m = 0; const R = a.k.r + b.k.r; for (let i = 0; i < a.cx.length; i++) for (let j = 0; j < b.cx.length; j++) { const dx = a.cx[i] - b.cx[j], dz = a.cz[i] - b.cz[j], d = dx * dx + dz * dz; if (d < R * R) m = Math.max(m, R - Math.sqrt(d)); } return m; }
  function lane(v, e, s, ahead) { const r = room(e, s, ahead, v.k.r); let p = v.pref; if (v.mv && e === v.e && e.len - s < 55) { if (v.mv.turn < -.6) p = Math.min(p, .12); else if (v.mv.turn > .6) p = Math.max(p, .88); } return r[1] - (r[1] - r[0]) * p; }
  function route(v, avoid) {
    const c = v.k.c; let t = 0; v.mv = null; v.path = null; if (v.e.sink && !v.e.moves.length) return; const l = v.e.moves.filter(m => m.cls >= c && m.out.alive[c] && (m !== avoid || v.e.moves.length === 1)); for (const m of l) t += m.w; let q = rnd() * t; for (const m of l) if ((q -= m.w) <= 0) { v.mv = m; break; } if (!v.mv && l.length) v.mv = l[0]; if (v.mv) plan(v);
  }
  function plan(v) { const c = v.k.c; for (let g = 0; g < 4; g++) { lay(v, g); if (fits(v.path, c, c) === c) return; } }
  function lay(v, g) { const e = v.e, m = v.mv, r = room(e, e.len, 0, v.k.r), oa = v.e.len - v.s < v.k.hl + 4 ? clamp(v.o, r[0], r[1]) : lane(v, e, e.len, 0); v.oa = oa; const q = room(m.out, 0, 9, v.k.r), p = m.turn < -.6 ? Math.min(v.pref, .3) : m.turn > .6 ? Math.max(v.pref, .7) : v.pref; v.ob = q[1] - (q[1] - q[0]) * p; let c = way(e, m, oa, v.ob);
    if (g) { const x = room(m.out, 0, 3, v.k.r), y = room(e, e.len, 0, v.k.r); v.ob = [0, (x[0] + x[1]) / 2, x[1], x[0]][g]; const z = room(e, e.len, 0, v.k.r); if (e.len - v.s >= v.k.hl + 4) v.oa = [0, (y[0] + y[1]) / 2, z[1], z[0]][g]; c = way(e, m, v.oa, v.ob); } // the first choice touches a wall or pier
    v.path = c; let k = 0; for (let i = 2; i < c.x.length - 2; i += 2) { const ax = c.x[i] - c.x[i - 2], az = c.z[i] - c.z[i - 2], bx = c.x[i + 2] - c.x[i], bz = c.z[i + 2] - c.z[i]; k = Math.max(k, Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)) / (c.ds * 2)); } v.pv = clamp(Math.sqrt(2.6 / Math.max(k, .001)), 2.6, 11); }

  function make(kind, e, s) {
    const k = KIND[kind], v = { id: ++ids, k, e, s, o: 0, on: false, v: 0, pref: 0, mv: null, path: null, x: 0, y: 0, z: 0, hx: 0, hz: 1, cx: k.at.map(() => 0), cz: k.at.map(() => 0), kx: 0, kz: 0, kvx: 0, kvz: 0, kr: 0, kvr: 0, kt: 0, lean: 0, drift: 0, stuck: 0, wait: 0, think: rnd() * .5, shift: null, brake: false, grant: false, tint: null, calm: .88 + rnd() * .26, was: null };
    const r = room(e, s, 6, k.r), lanes = Math.max(1, Math.round((r[1] - r[0] + k.w) / 3.1)); v.pref = k.c === 3 ? .04 : k.c === 2 ? (lanes < 2 ? .4 : (Math.floor(rnd() * lanes)) / (lanes - 1)) : k.c === 1 ? rnd() * .75 : rnd(); if (k.c === 2 && lanes > 1) v.pref = clamp(v.pref + (rnd() - .5) * .08, .02, .97);
    v.o = lane(v, e, s, 6); route(v); pose(v); v.tint = pick(PAINT[kind]); v.yaw = Math.atan2(v.hx, v.hz); v.was = [v.x, v.y, v.z, v.yaw]; return v;
  }
  function drop(i) { const v = list[i]; release(v); list[i] = list[list.length - 1]; list.pop(); X.stats.removed++; }
  function release(v) { const c = v.held; if (c) { const i = c.hold.indexOf(v); if (i >= 0) c.hold.splice(i, 1); v.held = null; } v.grant = false; const w = v.e.b.c.wait, i = w.indexOf(v); if (i >= 0) w.splice(i, 1); }

  const seen = (x, z) => { const dx = x - eye.x, dz = z - eye.z, d = Math.hypot(dx, dz); return d < 14 || (dx * eye.fx + dz * eye.fz) / d > .42; };
  function lookAround() { // lane pieces near the player, weighted by how busy the road is
    near = []; want = 0; const R = 235, a = Math.floor((me.x - R) / SLOT), b = Math.floor((me.x + R) / SLOT), c = Math.floor((me.z - R) / SLOT), d = Math.floor((me.z + R) / SLOT);
    for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) for (const s of slots.get(i + ',' + j) || []) { const e = s.e, D = Math.hypot(e.x[s.i] - me.x, e.z[s.i] - me.z); if (D > R) continue; const r = e.rank, w = (r >= 5 ? .27 : r === 4 ? .2 : r === 3 ? .13 : .028) * (r > 2 ? Math.min(4.5, (e.hi[s.i] - e.lo[s.i]) / 2.8) : 1) * Math.min(1, e.len / 24) * DENSE[X.level]; s.w = w; s.d = D; want += w; near.push(s); }
    X.want = want = Math.min(CAP[X.level], Math.round(want));
  }
  function spawn(first) {
    let t = 0; for (const s of near) t += s.w; if (!t) return false; let q = rnd() * t, s = near[0]; for (const n of near) if ((q -= n.w) <= 0) { s = n; break; }
    const e = s.e, S = clamp((s.i + rnd() * 4) * e.ds, 0, e.len), x = e.x[s.i], z = e.z[s.i]; if (first ? s.d < 13 : s.d < 45 || s.d < 185 && seen(x, z)) return false;
    let tot = 0; const ok = MIX.filter(([k]) => e.alive[KIND[k].c] && !(e.rank < 3 && k === 'van' && rnd() < .5) && !(KIND[k].rare && (e.rank < 4 || list.filter(v => v.k.k === k).length >= KIND[k].rare))); for (const m of ok) tot += m[1]; q = rnd() * tot; let kind = ok[0][0]; for (const m of ok) if ((q -= m[1]) <= 0) { kind = m[0]; break; }
    if (KIND[kind].hl * 2 + 2 > e.len) return false; const v = make(kind, e, clamp(S, KIND[kind].hl, e.len - KIND[kind].hl)); if (!v.mv && !e.sink) return false;
    for (const o of list) if (Math.abs(o.x - v.x) < 16 && Math.abs(o.z - v.z) < 16 && Math.abs(o.y - v.y) < 3) { const al = Math.abs(o.hx * v.hx + o.hz * v.hz), ac = Math.abs(o.hx * v.hz - o.hz * v.hx), along = Math.abs((o.x - v.x) * v.hx + (o.z - v.z) * v.hz) - o.k.hl * al - o.k.r * ac - v.k.hl, side = Math.abs((o.x - v.x) * v.hz - (o.z - v.z) * v.hx) - o.k.r * al - o.k.hl * ac - v.k.r; if (along < 2.5 && side < .4) return false; }
    if (Math.abs(me.y - v.y) < 3 && Math.hypot(me.x - v.x, me.z - v.z) < v.k.hl + 6) return false;
    v.v = Math.min(e.vm[s.i], e.v) * .7 * (first ? .6 : 1); list.push(v); X.stats.spawned++; return true;
  }

  // The point d metres ahead along the way this vehicle will take, if it moves over to lateral ot
  function ahead(v, d, ot, p) {
    let s = v.s + d; if (v.on) { if (s <= v.path.len) return onPath(v.path, s, p); s -= v.path.len; return onEdge(v.mv.out, s, v.ob, p); }
    if (s <= v.e.len || !v.path) { const t = Math.min(1, d / (3 + v.v)); return onEdge(v.e, s, v.o + (ot - v.o) * t, p); } s -= v.e.len; if (s <= v.path.len) return onPath(v.path, s, p); return onEdge(v.mv.out, s - v.path.len, v.ob, p);
  }
  const PX = new Float32Array(400), PZ = new Float32Array(400), PH = new Float32Array(400); let tickN = 0; const C = [], all = []; const HIT = { gap: 0, v: 0, j: null };
  function scan(v, ot, L, pad) { // first thing in the way
    HIT.gap = 1e3; HIT.j = null; if (!C.length) return HIT; const hl = v.k.hl;
    for (let d = .3; d < L; d += 1.3) { ahead(v, hl + d, ot, Q); for (const j of C) { const R = v.k.r + j.k.r + pad, ex = j.x - Q.x, ez = j.z - Q.z, F = R + j.k.hl; if (ex * ex + ez * ez > F * F) continue; for (let i = 0; i < j.cx.length; i++) { const dx = j.cx[i] - Q.x, dz = j.cz[i] - Q.z; if (dx * dx + dz * dz < R * R) { const al = dx * Q.tx + dz * Q.tz, si = dx * Q.tz - dz * Q.tx; if (al < -.3 && d < 1) continue; HIT.gap = Math.max(0, d + al - Math.min(j.k.r, Math.sqrt(Math.max(0, j.k.r * j.k.r - si * si * .5)))); HIT.v = Math.max(0, j.v * (j.hx * Q.tx + j.hz * Q.tz)); HIT.j = j; return HIT; } } } } return HIT;
  }
  function box(c) { if (!c.b) { let a = 1e9, b = 1e9, d = -1e9, e = -1e9; for (let i = 0; i < c.x.length; i++) { a = Math.min(a, c.x[i]); d = Math.max(d, c.x[i]); b = Math.min(b, c.z[i]); e = Math.max(e, c.z[i]); } c.b = [a, b, d, e]; } return c.b; }
  function cross(a, b, sb, gap) { const p = box(a), q = box(b); if (p[0] > q[2] + gap || q[0] > p[2] + gap || p[1] > q[3] + gap || q[1] > p[3] + gap) return false; // do two ways through a junction touch, counting only what b still has to clear
    const n = Math.max(0, Math.floor(sb / b.ds)); for (let i = 0; i < a.x.length; i += 2) for (let j = n; j < b.x.length; j++) { const dx = a.x[i] - b.x[j], dz = a.z[i] - b.z[j]; if (dx * dx + dz * dz < gap * gap && Math.abs(a.y[i] - b.y[j]) < 3) return true; } return false;
  }
  let pids = 0; function meet(a, b, gap) { const id = b.id || (b.id = ++pids), m = a.seen || (a.seen = new Map()); let r = m.get(id); if (r === undefined) { if (m.size > 80) m.clear(); r = cross(a, b, 0, gap); m.set(id, r); } return r; } // the same, whole length, remembered
  function ask(v) { // leave to enter the junction
    if (light(v.e) !== 2) return false; const c = v.e.b.c, gap = o => v.k.r + o.k.r + .75;
    for (const h of c.hold) if (h !== v && h.path && h.mv && !h.gone && h.e === v.e) { if (h.mv.out !== v.mv.out && (v.oa - h.oa) * (h.mv.turn - v.mv.turn) < 0 && meet(v.path, h.path, v.k.r + h.k.r) && cross(v.path, h.path, h.on ? h.s - h.k.hl : 0, v.k.r + h.k.r)) return false; } // same approach, but one would cut across the other
    else if (h !== v && h.path && (h.gone || meet(v.path, h.path, gap(h)) && (!h.on || cross(v.path, h.path, h.s - h.k.hl - 1.5, gap(h))))) { if (!h.gone) return false; if (h.mv0 && h.mv0.out === v.mv.out && Math.abs(h.o - v.ob) < gap(h)) return false; }
    for (const j of list) if (j !== v && j.v < .8 && j.on && Math.abs(j.y - v.y) < 3) { const b = box(v.path); if (j.x < b[0] - 3 || j.x > b[2] + 3 || j.z < b[1] - 3 || j.z > b[3] + 3) continue; const R = v.k.r + j.k.r + .1; for (let i = 0; i < v.path.x.length; i++) for (let q = 0; q < j.cx.length; q++) if ((j.cx[q] - v.path.x[i]) ** 2 + (j.cz[q] - v.path.z[i]) ** 2 < R * R) return false; } // somebody is standing in the way
    if (c.green && c.green !== v.e) for (const w of c.wait) if (w.e === c.green && w.path && meet(v.path, w.path, gap(w))) return false; // others may go if they do not cross the side whose turn it is
    return true;
  }
  function turns(dt) { // each approach to a junction gets its turn, the one with the most waiting first
    const done = new Set(); for (const v of list) { const c = v.e.b.c; if (v.on || !c.wait.length || c.sig || done.has(c)) continue; done.add(c); c.t = (c.t || 0) + dt; const sum = new Map(); for (const w of c.wait) sum.set(w.e, (sum.get(w.e) || 0) + w.wait + .5 + w.e.rank * .3);
      if (c.green && sum.has(c.green)) c.gap = 0; else c.gap = (c.gap || 0) + dt; if (!c.green || c.gap > 1.2 || c.t > 15 && sum.size > 1) { let best = null, m = 0; for (const [e, q] of sum) if (q > m && (e !== c.green || sum.size === 1)) { m = q; best = e; } c.green = best; c.t = 0; c.gap = 0; } }
  }
  function exitClear(v) { // do not stop inside a junction
    const x = v.mv.out; let need = v.k.L + 1.2, slow = false; for (const h of v.e.b.c.hold) if (h !== v && !h.gone && h.mv && h.mv.out === x && Math.abs(h.ob - v.ob) < h.k.r + v.k.r + .2) need += h.k.L + 1;
    for (const o of list) if (!o.on && o.e === x && o.s - o.k.hl < need && o.v < 1.6 && Math.abs(o.o - v.ob) < o.k.r + v.k.r + .25) slow = true; if (me.v < 1.6 && Math.abs(me.y - v.y) < 3) { onEdge(x, need * .5, v.ob, Q); if (Math.hypot(me.x - Q.x, me.z - Q.z) < need * .5 + 2) slow = true; } return !slow;
  }

  function tick() {
    const dt = TICK; tickN++; syncMe(); if ((nearT -= dt) <= 0) { nearT = 1; lookAround(); }
    for (let i = list.length - 1; i >= 0; i--) { const v = list[i], d = Math.hypot(v.x - me.x, v.z - me.z); if (d > FAR || d > 250 && !seen(v.x, v.z) || v.done) drop(i); else if ((v.stuck > 18 || v.on && v.stuck > 10) && d > 25 && !seen(v.x, v.z) || v.stuck > 45 && d > 70) { X.stats.stuck++; drop(i); } }
    let still = 0; for (const v of list) if (v.v < .3 && !v.red) still++; if (list.length < want) { if (still < list.length * .3 + 4) for (let k = 0; k < 4; k++) spawn(false); } else if (list.length > want * 1.15 + 6) { const i = list.findIndex(v => !seen(v.x, v.z) && Math.hypot(v.x - me.x, v.z - me.z) > 60); if (i >= 0) drop(i); }
    for (const v of list) { v.was[0] = v.x; v.was[1] = v.y; v.was[2] = v.z; v.was[3] = v.yaw; }
    for (let i = 0; i < list.length; i++) { const v = list[i]; PX[i] = v.x; PZ[i] = v.z; PH[i] = v.k.hl; } // packed, because every vehicle searches it
    if (tickN % 6 === 0) turns(dt * 6); for (const v of list) drive(v, dt);
  }

  function drive(v, dt) {
    const k = v.k, e = v.e, hard = v.kt > 0; let vmax = e.v * k.v * v.calm * (window.Air.wet ? .82 : 1);
    // who is close enough to matter
    C.length = 0; const reach = 8 + v.v * 1.6 + v.v * v.v / 6, ax = v.hx, az = v.hz;
    const vx = v.x, vz = v.z, D0 = reach + k.hl + .6;
    for (let i = -1; i < list.length; i++) {
      if (i >= 0) { const D = D0 + PH[i], dx = PX[i] - vx, dz = PZ[i] - vz; if (dx > D || dx < -D || dz > D || dz < -D) continue; }
      const j = i < 0 ? me : list[i]; if (j === v || !car && i < 0) continue; const dx = j.x - vx, dz = j.z - vz, D = reach + k.hl + j.k.hl; if (dx > D || dx < -D || dz > D || dz < -D || Math.abs(j.y - v.y) > 2.6) continue;
      const f = dx * ax + dz * az, same = j.hx * ax + j.hz * az; if (f < -(j.k.hl + k.hl) - (v.on ? 5 : 1)) continue; j.f = f; j.same = same; C.push(j);
    }
    if (md0(v) < 260) for (const j of X.crossers) { if (!j.on) continue; const dx = j.x - vx, dz = j.z - vz; if (Math.abs(dx) > D0 || Math.abs(dz) > D0 || Math.abs(v.y) > 1.5) continue; const f = dx * ax + dz * az; if (f < 0) continue; j.f = f; j.same = 0; C.push(j); } // people on a crossing
    all.length = 0; for (const j of C) all.push(j); // side by side, the one in front goes first
    if (v.on && v.stuck > 4) for (let i = C.length - 1; i >= 0; i--) if (C[i].on ? C[i].stuck > 4 && C[i].id > v.id : C[i].stuck > 3) C.splice(i, 1); // two waiting for each other: the older one goes
    for (let i = C.length - 1; i >= 0; i--) { const j = C[i]; if (j.same > .5) { const d = j.f + j.k.hl - k.hl; if (d < -.05 || d < .05 && j.id > v.id) C.splice(i, 1); } }
    if (hard) { v.kt -= dt; v.v = Math.max(0, v.v - 7 * dt); }
    // speed for bends and for the turn to come
    let lim = vmax; if (!v.on) { for (const q of [0, 5, 12, 20]) { const s = v.s + q; if (s > e.len) break; lim = Math.min(lim, Math.sqrt(e.vm[Math.min(e.n - 1, Math.round(s / e.ds))] ** 2 * k.v * k.v + 4 * q)); } if (v.path) lim = Math.min(lim, Math.sqrt(v.pv * v.pv + 4 * Math.max(0, e.len - v.s - k.hl))); } else lim = Math.min(vmax, v.pv);
    if (v.kx || v.kz || Math.abs(v.kr) > .25) lim = Math.min(lim, 2); if (v.down > 0) v.down -= dt; if (v.tip) { const to = v.down > 0 ? 1.36 : 0; v.over = (v.over || 0) + clamp(to - (v.over || 0), -1.2 * dt, 4.5 * dt); if (!to && v.over < .01) v.tip = v.over = 0; }
    const pad = v.stuck > 6 ? .06 : .16 + Math.min(.2, v.v * .025), md = Math.abs(v.x - me.x) + Math.abs(v.z - me.z);
    if (!v.on && e.vm[Math.min(e.n - 1, Math.round((v.s + reach * .5) / e.ds))] > e.v * .8 && e.len - v.s > reach + k.hl) { const w = Math.abs((v.shift === null ? v.o : v.shift) - v.o) + k.r + 3; for (let i = C.length - 1; i >= 0; i--) { const j = C[i], si = Math.abs((j.x - v.x) * az - (j.z - v.z) * ax); if (si > w + j.k.r + j.f * .12) { C[i] = C[C.length - 1]; C.pop(); } } }
    if (md < 35 || v.hj === undefined || (tickN + v.id) % (md > 130 ? 4 : 2) === 0) { const h = scan(v, v.shift === null ? v.o : v.shift, reach, pad); v.hg = h.gap; v.hv = h.v; v.hj = h.j; } else v.hg = Math.max(0, v.hg - (v.v - v.hv) * dt); // far ones look less often
    let gap = v.hg, lv = v.hv; const lead = v.hj;
    // junction
    if (!v.on && v.mv) {
      const left = e.len - v.s - k.hl, back = e.back && left > e.back - .6 ? e.back : 0; if (left < back + Math.max(5, v.v * v.v / 5 + v.v * .4 + 2)) {
        const c = e.b.c, every = md > 90 ? 12 : 6, look = (v.id + tickN) % every === 0; if (look) v.clear = exitClear(v); if (!v.grant) { if (look && v.v < 1 && left < 3 && Math.abs(v.o - v.oa) > .3 && tickN - (v.planned || -99) > 45) { v.planned = tickN; plan(v); } if (!c.wait.includes(v)) c.wait.push(v); if (v.v < 2) v.wait += dt; if (look && v.clear && (!lead || v.hg > left - .4 || lead.v > .5 && (lead.on || lead.grant && lead.e === e)) && !((v.rest = (v.rest || 0) - every * dt) > 0) && ask(v)) { v.grant = true; v.gone = false; v.held = c; c.hold.push(v); const i = c.wait.indexOf(v); if (i >= 0) c.wait.splice(i, 1); } }
        else if (light(e) !== 2 && (left > .2 && left > v.v * v.v / (light(e) ? 6 : 9) || left > -.8 && v.v < 1.2)) release(v); else if (v.v < .3 && left > -.3 && (v.idle = (v.idle || 0) + dt) > 2) { release(v); v.idle = 0; v.rest = 2.5; }
        if (!v.grant && left - back < gap) { gap = Math.max(0, left - back); lv = 0; if (v.wait > 28) { v.wait = 5; const old = v.mv; release(v); route(v, old); } }
      }
    }
    v.red = !v.on && (!!v.mv && !v.grant && e.len - v.s - k.hl < 12 + (e.back || 0) && light(e) !== 2 || !!lead && !!lead.red && v.hg < 14); if (v.red) v.wait = 0;
    // follow, brake, pull away
    const s0 = k.c === 0 ? .55 : k.c === 3 ? 1.5 : .9, dv = v.v - lv, need = s0 + Math.max(0, v.v * (k.c ? .85 : .6) + v.v * dv / (2 * Math.sqrt(k.a * 3))); let a = k.a * (1 - (v.v / Math.max(.5, lim)) ** 2 * (v.v / Math.max(.5, lim)) ** 2 - (gap < 900 ? (need / Math.max(.15, gap)) ** 2 : 0)); a = clamp(a, -8.5, k.a); if (gap < .25 && lv < .3) a = Math.min(a, -6);
    if (!hard) v.v = Math.max(0, v.v + a * dt); v.brake = a < -.8 || v.v < .15;
    // look for a way past something slower
    if ((v.think -= dt) <= 0 && !v.on && !hard) {
      v.think = .35 + rnd() * .3; const r = room(e, v.s, 10 + v.v, k.r), lo = r[0], hi = r[1], base = lane(v, e, v.s, 10 + v.v); let to = base;
      if (lead && k.c < 3 && gap < 7 + v.v * 1.7 && lv < vmax * (k.c ? .6 : .8) && (e.len - v.s > (k.c ? 14 : 3))) {
        const si = (lead.x - v.x) * az - (lead.z - v.z) * ax + v.o, w = lead.k.r + k.r + .4; let best = gap + (k.c ? 7 : 3), found = null; const opts = [si + w, si - w, si + w + 1.1, si - w - 1.1];
        for (const o of opts) { if (o < lo || o > hi || !beside(v, all, o)) continue; const g = scan(v, o, reach + 6, .14), q = Math.min(g.gap, 60) + g.v * 2 - Math.abs(o - v.o) * .8; if (q > best) { best = q; found = o; } }
        to = found === null ? clamp(v.shift === null ? v.o : v.shift, lo, hi) : found; v.hold = 1.6;
      } else if ((v.hold = (v.hold || 0) - .5) > 0) to = clamp(v.shift === null ? v.o : v.shift, lo, hi);
      if (Math.abs(to - v.o) > .15 && !beside(v, all, to)) to = clamp(v.o, lo, hi); v.shift = to;
    }
    advance(v, dt, all); if (v.v < .25 && !hard) v.stuck = v.red ? Math.min(v.stuck + dt, 2.5) : v.stuck + dt; else if (v.v > .8) { v.stuck = 0; v.idle = 0; v.wedge = 0; }
  }
  const md0 = v => Math.abs(v.x - me.x) + Math.abs(v.z - me.z);
  function beside(v, all, o) { // is the space next to me free, and nobody faster about to use it
    const s = o - v.o, a = Math.min(0, s), b = Math.max(0, s); for (const j of all) { const dx = j.x - v.x, dz = j.z - v.z, f = dx * v.hx + dz * v.hz, si = dx * v.hz - dz * v.hx, w = v.k.r + j.k.r + .12; if (Math.abs(si) < w && Math.abs(s) < .3) continue; if (si > a - w && si < b + w && !(Math.abs(si) < w && f > 0) && f < v.k.hl + j.k.hl + .3 && f > -(v.k.hl + j.k.hl + .4 + Math.max(0, j.v - v.v) * 1.4)) return false; } return true;
  }

  function worse(v, old, all) { // the vehicle this move would push into, if any
    const k = v.k; for (const j of all) { if (j === v) continue;
      const D = k.hl + j.k.hl + 1; if (Math.abs(j.x - v.x) > D || Math.abs(j.z - v.z) > D || Math.abs(j.y - v.y) > 2.6) continue; const now = overlap(v, j); if (now <= .01) continue; const x = v.x, z = v.z, hx = v.hx, hz = v.hz;
      v.x = old[0]; v.z = old[2]; v.hx = old[3]; v.hz = old[4]; circles(v); const was = overlap(v, j); v.x = x; v.z = z; v.hx = hx; v.hz = hz; circles(v); if (now > was + 1e-4 && now > .05) return j;
    } return null;
  }
  function edgeAway(v, by, dt, all) { // wedged against someone: shuffle sideways, as riders do
    let d = 1e9, nx = 0, nz = 0; for (let i = 0; i < v.cx.length; i++) for (let j = 0; j < by.cx.length; j++) { const dx = v.cx[i] - by.cx[j], dz = v.cz[i] - by.cz[j], q = dx * dx + dz * dz; if (q < d) { d = q; nx = dx; nz = dz; } }
    const f = nx * v.hx + nz * v.hz; nx -= v.hx * f * .8; nz -= v.hz * f * .8; const l = Math.hypot(nx, nz); if (l < .05 || Math.hypot(v.kx, v.kz) > 1.7) return; const old = [v.x, v.y, v.z, v.hx, v.hz], a = v.kx, b = v.kz; v.kx += nx / l * .4 * dt; v.kz += nz / l * .4 * dt; pose(v);
    if (worse(v, old, all) || v.cx.some((x, i) => blocked(x, v.cz[i], v.y, v.k.r))) { v.kx = a; v.kz = b; pose(v); }
  }
  function advance(v, dt, all) {
    const e = v.e, s = v.s, o = v.o, on = v.on, dr = v.drift, k = v.k, old = [v.x, v.y, v.z, v.hx, v.hz], kx = v.kx, kz = v.kz, kr = v.kr, { mv, path, ob, oa, held, gone, grant, pv, mv0 } = v; let step = v.v * dt;
    if (v.kvx || v.kvz || v.kvr) { v.kx += v.kvx * dt; v.kz += v.kvz * dt; v.kr += v.kvr * dt; const q = Math.hypot(v.kvx, v.kvz), f = Math.max(0, q - 7.5 * dt) / (q || 1); v.kvx *= f; v.kvz *= f; v.kvr *= Math.exp(-2 * dt); if (q < .05) v.kvx = v.kvz = v.kvr = 0; } // sliding after a bump
    else if (v.kt <= 0 && (v.kx || v.kz || v.kr)) { const q = Math.hypot(v.kx, v.kz), f = Math.max(0, q - 1.1 * dt) / (q || 1); v.kx *= f; v.kz *= f; v.kr -= clamp(v.kr, -1.1 * dt, 1.1 * dt); if (q < .01) v.kx = v.kz = 0; } // and back into line
    if (!v.on && (v.kx || v.kz)) { // a knocked vehicle carries on from where it ended up
      onEdge(e, v.s, v.o, P); const al = clamp(v.kx * P.tx + v.kz * P.tz, -v.s, Math.max(0, e.len - k.hl - v.s)), q = room(e, v.s + al, 0, k.r), si = clamp(v.o + v.kx * P.tz - v.kz * P.tx, Math.min(q[0], v.o), Math.max(q[1], v.o)) - v.o; v.s += al; v.o += si; v.kx -= P.tx * al + P.tz * si; v.kz -= P.tz * al - P.tx * si; if (Math.hypot(v.kx, v.kz) < .02) v.kx = v.kz = 0; if (v.kt > 0 || Math.abs(si) > .02) v.shift = v.o;
    }
    v.lean *= Math.exp(-3 * dt);
    v.s += step;
    if (!v.on) {
      const r = room(e, v.s, 3 + v.v, k.r), to = v.path && e.len - v.s < 9 + v.v ? v.oa : clamp(v.shift === null ? v.o : v.shift, r[0], r[1]), m = Math.min(k.c === 3 ? .9 : 1.5, .32 * v.v) * dt, d = clamp(to - v.o, -m, m); v.o += d; v.drift += (clamp(step > 1e-4 ? d / step : 0, -.35, .35) - v.drift) * Math.min(1, 6 * dt);
      const i = clamp(Math.round(v.s / e.ds), 0, e.n - 1); if (v.o < e.lo[i] + k.r - .12 || v.o > e.hi[i] - k.r + .12) { const c = clamp(v.o, e.lo[i] + k.r, e.hi[i] - k.r), q = clamp(c - v.o, -.9 * dt, .9 * dt); v.o += q; if (Math.abs(c - v.o) > .15) { v.s = s + step * .15; v.v = Math.min(v.v, 1.5); } }
      if (v.s >= e.len) { if (!v.mv) { v.done = true; v.s = e.len; } else if (!v.grant) { v.s = e.len; v.v = 0; } else if (Math.abs(v.o - v.oa) > .04) { if (!v.again) { v.again = true; plan(v); } else v.o += clamp(v.oa - v.o, -1.1 * dt, 1.1 * dt); v.s = e.len; v.v = Math.min(v.v, 2); } else { const over = v.s - e.len; v.s = over; v.on = true; v.drift = 0; v.shift = null; v.wait = 0; } }
    } else if (v.s >= v.path.len) { const c = v.held; v.s -= v.path.len; v.mv0 = v.mv; v.e = v.mv.out; v.o = v.ob; v.on = false; v.drift = 0; v.gone = true; v.again = false; v.from = c; const g = v.held; route(v); v.held = g; v.grant = false; }
    if (v.held && v.gone && !v.on && v.s > k.hl + .6) { const i = v.held.hold.indexOf(v); if (i >= 0) v.held.hold.splice(i, 1); v.held = null; v.gone = false; }
    pose(v);
    // never into another vehicle: undo any move that would make an overlap worse
    let by = worse(v, old, all); if (by && v.on && (kx || kz) && !(v.kvx || v.kvz)) { v.kx = kx; v.kz = kz; pose(v); by = worse(v, old, all); } // no room to slide back into line yet
    v.by = by; if (by && !by.player && (v.kvx || v.kvz)) { const f = .5 * k.m / (k.m + by.k.m); by.kvx += v.kvx * f; by.kvz += v.kvz * f; by.kt = Math.max(by.kt, 1.5); }
    let bad = !!by; if (!bad && (v.kvx || v.kvz || v.kx || v.kz)) for (let i = 0; i < v.cx.length && !bad; i++) bad = blocked(v.cx[i], v.cz[i], v.y, k.r * .9) && Math.hypot(v.kx, v.kz) > Math.hypot(kx, kz) - .001;
    if (!bad && (v.x !== old[0] || v.z !== old[2])) for (let i = 0; i < v.cx.length && !bad; i++) { const a = k.at[i]; bad = blocked(v.cx[i], v.cz[i], v.y, .02, true) && !blocked(old[0] + old[3] * a, old[2] + old[4] * a, old[1], .02, true); } // whatever the reason, never into a wall, pier or building
    if (bad) {
      v.kx = kx; v.kz = kz; v.kr = kr; v.kvx = v.kvz = v.kvr = 0; // back to exactly where it was
      if (v.e === e && v.on === on) { v.s = s; v.o = o; v.drift = dr; v.v = Math.min(v.v, .2) * .5; pose(v); }
      else { Object.assign(v, { e, on, mv, path, ob, oa, held, gone, grant, pv, mv0, s, o, drift: dr }); v.v = Math.min(v.v, .2) * .5; pose(v); }
      if (by && !by.player && v.kt <= 0) { v.wedge = (v.wedge || 0) + dt; if (v.wedge > .7) { edgeAway(v, by, dt, all); if (by.v < .3 && by.kt <= 0 && !by.on) edgeAway(by, v, dt, list); } }
    }
    const y = Math.atan2(v.hx, v.hz); let d = y - v.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); v.yaw += d * Math.min(1, 12 * dt); if (v.was && Math.abs(v.yaw - v.was[3]) > 3.2) v.was[3] += Math.PI * 2 * Math.sign(v.yaw - v.was[3]); v.a = d;
  }

  // ------------------------------------------------------------------ the player's car against traffic
  X.collide = function (c) {
    car = c; if (!list.length) return; const M = c.spec.mass, fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
    for (const v of list) {
      const k = v.k, D = k.hl + 3.2; if (Math.abs(v.x - c.x) > D || Math.abs(v.z - c.z) > D || Math.abs(v.y - c.y) > 2) continue; let p = 0, nx = 0, nz = 0, vi = 0;
      for (const o of [1.25, 0, -1.25]) for (let i = 0; i < v.cx.length; i++) { const dx = c.x + fx * o - v.cx[i], dz = c.z + fz * o - v.cz[i], d = Math.hypot(dx, dz) || .001, q = .88 + k.r - d; if (q > p) { p = q; nx = dx / d; nz = dz / d; vi = i; } }
      if (p <= 0) continue; const m = k.m, vx = v.v * v.hx + v.kvx, vz = v.v * v.hz + v.kvz, vn = (c.vx - vx) * nx + (c.vz - vz) * nz;
      let share = m / (m + M), stuck = false; const ox = v.kx, oz = v.kz, was = list.map(j => j !== v && Math.abs(j.x - v.x) < 14 && Math.abs(j.z - v.z) < 14 ? overlap(v, j) : 0); v.kx -= nx * p * (1 - share); v.kz -= nz * p * (1 - share); pose(v);
      if (v.cx.some((x, i) => blocked(x, v.cz[i], v.y, k.r)) || list.some((j, i) => j !== v && Math.abs(j.x - v.x) < 14 && Math.abs(j.z - v.z) < 14 && overlap(v, j) > Math.max(was[i], .03) + 1e-4)) { v.kx = ox; v.kz = oz; pose(v); share = 1; stuck = true; } // nowhere to go, so it acts like a wall
      c.x += nx * p * share; c.z += nz * p * share;
      if (vn < -.05) {
        const X0 = v.cx[vi] + nx * k.r, Z0 = v.cz[vi] + nz * k.r, B = { m: stuck ? 1e9 : m, I: stuck ? 1e12 : m * (k.L * k.L + k.w * k.w) / 12, vx, vz, w: v.kvr, rx: X0 - v.x, rz: Z0 - v.z }, dv = c.strike(nx, nz, X0 - c.x, Z0 - c.z, B, .35); if (!dv) continue;
        const gx = B.vx - vx, gz = B.vz - vz, got = Math.hypot(gx, gz), lim = Math.min(1, 15 / (got || 1)), hard = Math.min(1, got / 8); v.kvx += gx * lim; v.kvz += gz * lim; v.kvr = clamp(B.w, -3.6, 3.6); v.v *= 1 - .65 * Math.min(1, dv + got); v.kt = Math.max(v.kt, 1.2 + hard * 6); const side = nx * v.hz - nz * v.hx; v.lean = clamp(v.lean + side * got * (k.c ? .012 : .05), -.42, .42);
        if (k.c === 0 && got > 2.6) { v.tip = v.tip || (side || 1) > 0 ? 1 : -1; v.down = 9 + got * .5; v.kt = Math.max(v.kt, v.down); } // a motorbike goes over; its rider picks it up later
        if (k.c < 3 && k.c && dv * M / m > 2.5) { const f = (B.rx * v.hx + B.rz * v.hz) / k.hl, l = (B.rx * v.hz - B.rz * v.hx) / k.r; v.dent = (v.dent || 0) | (Math.abs(f) > Math.abs(l) * .92 ? f > 0 ? 32 : 64 : l > 0 ? 128 : 256); }
        if (-vn > 1) X.stats.hits++;
      }
    }
  };
  X.clear = (x, z, r) => { for (let i = list.length - 1; i >= 0; i--) if (Math.hypot(list[i].x - x, list[i].z - z) < r + list[i].k.hl) drop(i); };
  X.moved = function (c) { car = c; if (!ready) return; syncMe(); if (Math.hypot(c.x - X.px, c.z - X.pz) > 120 || X.px === undefined) { while (list.length) drop(list.length - 1); X.people.length = 0; X.crossers.length = 0; fill(); } else X.clear(c.x, c.z, 7); X.px = c.x; X.pz = c.z; };
  function fill() { eye.x = me.x; eye.z = me.z; nearT = 1; lookAround(); for (let i = 0; i < 1500 && list.length < want; i++) spawn(true); lookPeople(); for (let i = 0; i < 400 && X.people.length < wantP; i++) person(true); }
  X.setLevel = n => { X.level = n; if (!car) return; syncMe(); while (list.length && (!n || list.length > CAP[n])) drop(list.length - 1); if (n) fill(); };
  X.names = ['off', 'light', 'heavy'];

  // ------------------------------------------------------------------ people on the pavements of the busy streets
  const PW = 85; let wantP = 0, paths = [];
  function walkway(e) { if (e.pw) return; e.pw = new Uint8Array(e.n); for (let i = 0; i < e.n; i++) { const o = e.hw[i] + 1.05, x = e.x[i] + e.tz[i] * o, z = e.z[i] - e.tx[i] * o; e.pw[i] = e.y[i] < .2 && !blocked(x, z, 0, .4) && !U.nearRoad(x, z, .3, true) ? 1 : 0; } }
  function lookPeople() { paths = []; if (!car) return; const R = 125; for (let i = Math.floor((me.x - R) / SLOT); i <= Math.floor((me.x + R) / SLOT); i++) for (let j = Math.floor((me.z - R) / SLOT); j <= Math.floor((me.z + R) / SLOT); j++) for (const s of slots.get(i + ',' + j) || []) if (Math.hypot(s.e.x[s.i] - me.x, s.e.z[s.i] - me.z) < R) { walkway(s.e); if (s.e.pw[s.i]) for (let k = s.e.rank >= 3 ? 5 : 1; k > 0; k--) paths.push(s); } wantP = Math.min(PW, Math.round(paths.length * .22)); }
  function person(first) { if (!paths.length) return; const s = pick(paths), e = s.e, x = e.x[s.i], z = e.z[s.i], d = Math.hypot(x - me.x, z - me.z); if (!first && d < 85 && (d < 25 || seen(x, z))) return; const p = { e, s: s.i * e.ds, dir: rnd() < .5 ? 1 : -1, v: 1 + rnd() * .55, o: (rnd() - .5) * .7, ph: rnd() * 6, h: .92 + rnd() * .14, g: rnd() < .42 ? 1 : 0, top: pick(CLOTH), leg: pick(LEGS), x: 0, z: 0, yaw: 0, dx: 0, dz: 0, stop: 0 }; X.people.push(p); if (rnd() < .3) X.people.push(Object.assign({}, p, { o: p.o + .6, g: rnd() < .5 ? 1 : 0, top: pick(CLOTH), leg: pick(LEGS), h: .92 + rnd() * .14, ph: rnd() * 6 })); }
  let pt = 0;
  function walk(dt) {
    if ((pt -= dt) <= 0) { pt = 1.5; lookPeople(); } const l = X.people; if (l.length < wantP) person(false);
    for (let i = l.length - 1; i >= 0; i--) {
      const p = l[i], e = p.e; if (p.stop > 0) p.stop -= dt; else { const s = p.s + p.dir * p.v * dt, k = Math.round(clamp(s + p.dir * 1.2, -9, e.len + 9) / e.ds); if (k < 0 || k >= e.n || !e.pw[k]) { p.dir = -p.dir; p.stop = rnd() * 2; } else { p.s = s; p.ph += p.v * dt * 4.4; } if (rnd() < .0006) p.stop = 2 + rnd() * 6; }
      onEdge(e, p.s, e.hw[clamp(Math.round(p.s / e.ds), 0, e.n - 1)] + 1.05 + p.o * .8, P); let x = P.x + p.dx, z = P.z + p.dz; const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz);
      if (d < 6 && Math.abs(me.y) < 1.5) { const f = dx * me.hx + dz * me.hz, si = dx * me.hz - dz * me.hx, w = 1.75; if (Math.abs(si) < w && f > -2.6 && f < 2.8 + Math.max(0, me.v) * .5) { const q = (w - Math.abs(si)) * (si < 0 ? -1 : 1) * Math.min(1, 14 * dt), X1 = x + me.hz * q, Z1 = z - me.hx * q; if (!blocked(X1, Z1, 0, .25)) { p.dx += X1 - x; p.dz += Z1 - z; x = X1; z = Z1; } p.stop = Math.max(p.stop, .6); } } // jump clear of the car
      else { const f = Math.exp(-1.2 * dt); p.dx *= f; p.dz *= f; }
      p.x = x; p.z = z; const y = Math.atan2(P.tx * p.dir, P.tz * p.dir); let t = y - p.yaw; t = Math.atan2(Math.sin(t), Math.cos(t)); p.yaw += t * Math.min(1, 7 * dt); if (d > 150 || d > 95 && !seen(x, z)) { l[i] = l[l.length - 1]; l.pop(); }
    }
  }

  // people crossing the road at the mapped crossings: they wait for a gap or a red light, then vehicles stop for them
  X.crossers = []; const PK = { hl: .3, r: .5, at: [0], w: .64, c: 0, m: 80 }; let zt = 0;
  function crossing(dt) {
    const l = X.crossers; if ((zt -= dt) <= 0) { zt = 1.2; for (const q of window.Metro.zebra || []) { const d = Math.hypot(q.x - me.x, q.z - me.z); if (d > 115 || l.length > 14 || l.filter(p => p.q === q).length > 1 || rnd() < .6) continue; const side = rnd() < .5 ? 1 : -1, o = side * (q.hw + 1.1), a = (rnd() - .5) * 2.2, x = q.x + q.ux * a - q.uz * o, z = q.z + q.uz * a + q.ux * o; if (blocked(x, z, 0, .3) || d < 60 && seen(x, z) && X.time > 5 && rnd() < .7) continue; l.push({ q, o, a, side, x, z, y: 0, on: false, t: 1 + rnd() * 3, v: 0, sp: 1.2 + rnd() * .4, k: PK, cx: [x], cz: [z], hx: q.uz * side, hz: -q.ux * side, id: 0, kt: 1, kvx: 0, kvz: 0, stop: 1, ph: 0, yaw: Math.atan2(q.uz * side, -q.ux * side), h: .92 + rnd() * .14, g: rnd() < .42 ? 1 : 0, top: pick(CLOTH), leg: pick(LEGS) }); } }
    for (let i = l.length - 1; i >= 0; i--) { const p = l[i], q = p.q; if (Math.hypot(p.x - me.x, p.z - me.z) > 150 || p.old > 60) { l[i] = l[l.length - 1]; l.pop(); continue; } p.old = (p.old || 0) + dt; if ((p.t -= dt) > 0) { p.stop = 1; continue; }
      if (!p.on) { let ok = true; if (q.e === undefined) { q.e = null; let b = 30; for (const e of X.lit) { const k = e.n - 1, D = Math.hypot(e.x[k] - q.x, e.z[k] - q.z); if (D < b && Math.abs(e.tx[k] * q.ux + e.tz[k] * q.uz) > .8) { b = D; q.e = e; } } } if (q.e && light(q.e)) ok = false; for (let n = -1; n < list.length && ok; n++) { const v = n < 0 ? me : list[n], dx = q.x - v.x, dz = q.z - v.z, f = dx * v.hx + dz * v.hz, s = Math.abs(v.v); if (Math.abs(v.y) < 1.5 && s > .8 && f > -3 && f < 7 + s * 2.6 && Math.abs(dx * v.hz - dz * v.hx) < q.hw + 2) ok = false; } if (!ok) { p.t = .5; p.stop = 1; continue; } p.on = true; }
      const o = p.o - p.side * p.sp * dt, x = q.x + q.ux * p.a - q.uz * o, z = q.z + q.uz * p.a + q.ux * o; let held = false; for (let n = -1; n < list.length && !held; n++) { const v = n < 0 ? me : list[n]; if (Math.abs(v.x - x) > 7 || Math.abs(v.z - z) > 7) continue; for (let c = 0; c < v.cx.length; c++) if (Math.hypot(v.cx[c] - x, v.cz[c] - z) < v.k.r + .5 && Math.hypot(v.cx[c] - x, v.cz[c] - z) < Math.hypot(v.cx[c] - p.x, v.cz[c] - p.z)) held = true; } if (held) { p.stop = 1; if (Math.abs(me.v) > 1 && Math.hypot(me.x - p.x, me.z - p.z) < 2.4) { p.o += p.side * 4 * dt; } else continue; } else { p.o = o; p.stop = 0; p.ph += p.sp * dt * 4.4; }
      p.x = p.cx[0] = q.x + q.ux * p.a - q.uz * p.o; p.z = p.cz[0] = q.z + q.uz * p.a + q.ux * p.o; p.on = Math.abs(p.o) < q.hw + .6; if (p.o * p.side < -(q.hw + 1.1)) { l[i] = l[l.length - 1]; l.pop(); } else if (!p.on && p.o * p.side < 0) p.on = true;
    }
  }

  let acc = 0; X.on = true;
  X.step = function (dt) { if (!ready || !car || !X.on) return; acc += dt; let n = 0; while (acc >= TICK) { acc -= TICK; X.time += TICK; if (X.level) tick(); syncMe(); walk(TICK); crossing(TICK); if (++n > 40000) break; } };

  // ------------------------------------------------------------------ models. Generic shapes, no makes or badges. White parts take the paint colour.
  const PAINT = { bikeA: ['#a51d1a', '#191b1e', '#20242b', '#234f98', '#7f858a'], bikeB: ['#d8d9d6', '#8d2130', '#2a5f86', '#c9a227', '#3c4146'], bikeC: ['#17181b', '#6e1518', '#1d3f7d', '#565c61'], auto: ['#e3ab14', '#e8b522', '#dba012'], hatch: ['#c9ccce', '#f0f0ee', '#a3191c', '#2a5b93', '#6d7478', '#c46a22'], sedan: ['#eceded', '#b9bdc0', '#25282c', '#4a4f54', '#5c1720'], suv: ['#f1f1ef', '#1c1e21', '#6b6f73', '#3b2f2a', '#28394f'], van: ['#eeeeea', '#d9d4c4', '#c9b23a'], bus: ['#b5342b', '#e6e4dc', '#2d7a55', '#2f6aa0', '#d7842a'], wedge: ['#e8b800', '#5fae1e', '#e4570f', '#d9dcdd'], tourer: ['#9c0f12', '#14233f', '#8b9093'], track: ['#1550c0', '#e8e9e8', '#d4430f'] };
  const CLOTH = ['#d9d4c8', '#8fb0cc', '#b8453f', '#3f6d9e', '#e2b04a', '#6f9a6a', '#8a5a94', '#f0ede6', '#38495c', '#d07b56', '#c24d7c'], LEGS = ['#23262d', '#39424f', '#5b5245', '#2b3b59', '#7a7264'];
  const mesh = {}, dummy = new T.Object3D(), tint = new T.Color(); let body = [], leg, farLeg;
  function models() {
    const C = U.col, WH = [1, 1, 1], K = C('#17181a'), G = C('#2c373d'), SKIN = C('#8a5a3c'), mat = window.Shapes.body(), still = mat.clone(); still.onBeforeCompile = mat.onBeforeCompile; mat.defines = Object.assign({}, mat.defines, { HILL_ONE: '' });
    const inst = (g, n) => { const m = new T.InstancedMesh(g.mesh(mat).geometry, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = window.Hills.stiff.one; m.setColorAt(0, tint); m.geometry.setAttribute('lit', m.lit = new T.InstancedBufferAttribute(new Float32Array(n), 1)); m.lit.setUsage(T.DynamicDrawUsage); m.near = m.close = 0; m.onBeforeShadow = (r, o, c, sc) => { m.all = m.count; m.count = sc.right < 40 ? m.close : m.near; }; m.onAfterShadow = () => { m.count = m.all; }; X.group.add(m); return m; }; // near: how many are close enough for a shadow in the wide map, close: in the sharp one
    const S = window.Shapes, g = {}, COL = X.COL = { paint: WH, cloth: WH, glass: G, black: K, tyre: C('#161617'), rim: C('#9a9ea2'), chrome: C('#c3c7ca'), grey: C('#5d6164'), engine: C('#3a3c3f'), seat: C('#1e1d1d'), head: C('#eef2f2'), tail: C('#8c1512'), turn: C('#a85a14'), plate: C('#efeee6'), skin: SKIN, hair: C('#15110f'), shoe: C('#2b211b'), khaki: C('#b89a6a'), dress: C('#7d4f86'), canvas: C('#1c1d1f'), door: C('#39444a'), bed: C('#4a6b8c'), crate: C('#8e6b43'), sack: C('#a98352') };
    for (const k in KIND) g[k] = new U.Geo(); X.tris = {}; const put = (k, q, c) => { X.tris[k] = (X.tris[k] || 0) + q.into(g[k], c ? Object.assign({}, COL, c) : COL); }, made = f => { const q = new S.Parts(); f(q); return q; }, ride = (k, z, shirt, trouser, helmet, arms) => put(k, made(q => S.rider(q, z, 'shirt', 'trouser', !!helmet, arms)), { shirt: C(shirt), trouser: C(trouser), helmet: C(helmet || '#111111') });
    put('bikeA', made(q => S.bike(q, false))); ride('bikeA', -.24, '#6f8fae', '#2a2e38', '#22252a', true); put('bikeB', made(q => S.bike(q, true))); ride('bikeB', -.2, '#b04468', '#e6dfd0', '#8b8f93', true); put('bikeC', made(q => S.bike(q, false))); ride('bikeC', -.1, '#d6cfbd', '#3b4252', '#7a1d1a', true); ride('bikeC', -.52, '#4f7d62', '#292c33', null, false);
    put('auto', made(q => S.auto(q, true))); put('van', made(q => S.van(q))); put('bus', made(q => S.bus(q)));
    for (const k of ['hatch', 'sedan', 'suv', ...SUPER]) { const s = S.CARS[k], q = S.car(s, false); for (const m of [-1, 1]) for (const z of s.wheels) S.wheel(q, m * (s.w / 2 - .12), s.r, z, s.r, .2, m, false); put(k, q); }    for (const k in KIND) mesh[k] = inst(g[k], KIND[k].rare ? 8 : KIND[k].c === 0 ? 60 : 50); parkSupers(S, COL, still);
    const F = {}, far = (k, f, c) => { const q = new S.Parts(); f(q); F[k] = F[k] || new U.Geo(); X.tris['far ' + k] = (X.tris['far ' + k] || 0) + q.into(F[k], c ? Object.assign({}, COL, c) : COL); }, farRide = (k, z, a, b, h) => far(k, q => S.farRider(q, z, 'shirt', 'trouser', !!h), { shirt: C(a), trouser: C(b), helmet: C(h || '#111111') });
    far('bikeA', q => S.farBike(q, false)); farRide('bikeA', -.24, '#6f8fae', '#2a2e38', '#22252a'); far('bikeB', q => S.farBike(q, true)); farRide('bikeB', -.2, '#b04468', '#e6dfd0', '#8b8f93'); far('bikeC', q => S.farBike(q, false)); farRide('bikeC', -.1, '#d6cfbd', '#3b4252', '#7a1d1a'); farRide('bikeC', -.52, '#4f7d62', '#292c33', null); far('auto', q => S.farAuto(q, true)); far('van', S.farVan); far('bus', S.farBus);
    for (const k of ['hatch', 'sedan', 'suv', ...SUPER]) { const q = S.farCar(S.CARS[k]); { const c = S.CARS[k].cab; q.box('tail', 0, c.h - .05, c.tr - .07, .36, .05, .05); } F[k] = new U.Geo(); X.tris['far ' + k] = q.into(F[k], COL); } for (const k in KIND) mesh['far ' + k] = inst(F[k], KIND[k].rare ? 8 : KIND[k].c === 0 ? 110 : 90);
    const folk = (q, n, key) => { const o = new U.Geo(); X.tris[key] = q.into(o, COL); return inst(o, n); }; for (const w of [0, 1]) body.push(folk(S.person(!!w), 200, 'person' + w)); leg = folk(S.leg(), 400, 'leg'); for (const w of [0, 1]) body.push(folk(S.farPerson(!!w), 200, 'far person' + w)); farLeg = folk(S.farLeg(), 400, 'far leg');
  }
  // Supercars standing at the kerb near the hotel, the showroom, the lake and the pubs
  function parkSupers(S, COL, mat) {
    for (const [n, c] of (W.carPark || []).entries()) { const k = ['hatch', 'sedan', 'suv'][n % 3], s = S.CARS[k], q = S.car(s, false), o = new U.Geo(); for (const m of [-1, 1]) for (const w of s.wheels) S.wheel(q, m * (s.w / 2 - .12), s.r, w, s.r, .2, m, false); q.into(o, Object.assign({}, COL, { paint: U.col(PAINT[k][n % PAINT[k].length]) })); U.scatter(o.mesh(mat).geometry, mat, [{ x: c.x, z: c.z, s: 1, r: c.r }], false, { tile: 200, to: 220 }); const ux = Math.sin(c.r) * 1.9, uz = Math.cos(c.r) * 1.9; U.solid(c.x - ux, c.z - uz, c.x + ux, c.z + uz, 0, 1.4, 'parked').r = .8; } // cars in car parks
    X.parkedSupers = []; const at = [[1283, 722], [106, 1366], ...(W.pubs || []).filter((p, i) => i % 2 === 0).map(p => [p.x, p.z])], parks = ['Durgam Cheruvu Lakefront', 'Durgam Cheruvu Lake Park'].map(n => window.Landmarks.find(l => l.name === n)).filter(Boolean); for (const l of parks) for (const k of [5.5, 9, 12.5]) at.push([l.spot.x, l.spot.z, k, l.spot.face]);
    at.forEach(([x, z, row, f], n) => { let b = null; if (row) { const l = Math.hypot(f[0] - x, f[1] - z), ux = (f[0] - x) / l, uz = (f[1] - z) / l, X0 = x + uz * row + ux * 2, Z0 = z - ux * row + uz * 2; if ([-2.2, 0, 2.2].every(k => !W.solidAt(X0 + ux * k, Z0 + uz * k).some(w => w.top > .4 && w.base < 1 && W.nearest(w, X0 + ux * k, Z0 + uz * k).d < 1.1 + (w.r || 0)))) b = { s: 0, x: X0, z: Z0, r: Math.atan2(ux, uz), ux, uz }; } else for (const r of U.roads) if (r.drive && !r.bridge && !r.tunnel && r.rank >= 1) for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], q = r.pts[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1 || Math.abs(p[0] - x) > 160 || Math.abs(p[1] - z) > 160) continue; const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, o = r.hw + 1.35; for (let d = 0; d <= L; d += 3) { const X0 = p[0] + ux * d + uz * o, Z0 = p[1] + uz * d - ux * o, s = Math.hypot(X0 - x, Z0 - z); if (s > 70 || b && s >= b.s) continue; if ([-2.2, 0, 2.2].every(k => U.free(X0 + ux * k, Z0 + uz * k, 1.05, 1.2) && !W.solidAt(X0 + ux * k, Z0 + uz * k).some(w => w.top > .4 && w.base < 1 && W.nearest(w, X0 + ux * k, Z0 + uz * k).d < 1.4 + (w.r || 0)))) b = { s, x: X0, z: Z0, r: Math.atan2(ux, uz), ux, uz }; } }
      if (!b) return; const k = SUPER[n % 3], c = PAINT[k][(n / 3 | 0) % PAINT[k].length], s = S.CARS[k], q = S.car(s, false), o = new U.Geo(); for (const m of [-1, 1]) for (const w of s.wheels) S.wheel(q, m * (s.w / 2 - .12), s.r, w, s.r, .2, m, false); q.into(o, Object.assign({}, COL, { paint: U.col(c) })); U.scatter(o.mesh(mat).geometry, mat, [{ x: b.x, z: b.z, s: 1, r: b.r }], false, { tile: 200, to: 260 }); for (const m of [-.8, .8]) U.solid(b.x - b.ux * 1.9 + b.uz * m, b.z - b.uz * 1.9 - b.ux * m, b.x + b.ux * 1.9 + b.uz * m, b.z + b.uz * 1.9 - b.ux * m, 0, 1.1, 'parked').r = .2; X.parkedSupers.push({ k, x: b.x, z: b.z, r: b.r }); });
  }  // signal posts: one on the left of each approach, with an arm over the road
  function stopLines() { // at a signal, wait before the crossing, not on it
    for (const e of X.lit) { e.back = 0; for (const q of window.Metro.zebra) for (let i = Math.max(0, e.n - 9); i < e.n; i++) { const dx = q.x - e.x[i], dz = q.z - e.z[i], f = dx * e.tx[i] + dz * e.tz[i], s = Math.abs(dx * e.tz[i] - dz * e.tx[i]); if (Math.abs(f) <= e.ds / 2 + .1 && s < e.hw[i] && Math.abs(e.tx[i] * q.ux + e.tz[i] * q.uz) > .75) { const b = e.len - i * e.ds - f + 2.3; if (b < e.len - 14) e.back = Math.max(e.back, b); } } }
  }
  let bulbs = null, bt = -1; function posts() { stopLines();
    const g = new U.Geo(), { beam } = W.landmarkKit, st = U.col('#d9b21f'), bk = U.col('#1b1d1f'), at = []; for (const e of X.lit) { const w = e.hw[e.n - 1]; onEdge(e, e.len, w + 1, P); let o = w + 1; for (let k = 0; k < 6 && U.nearRoad(P.x, P.z, .3, true); k++) { o += .7; onEdge(e, e.len, o, P); } if (P.y > .3) continue; const x = P.x, z = P.z, tx = P.tx, tz = P.tz; beam(g, [x, 0, z], [x, 6, z], .18, .18, st); onEdge(e, e.len, Math.max(1.2, w - 2.6), P); const ax = P.x, az = P.z; beam(g, [x, 5.8, z], [ax, 5.8, az], .12, .12, st); for (const [hx, hz, y] of [[x, z, 2.6], [ax, az, 4.75]]) { beam(g, [hx, y, hz], [hx, y + 1.05, hz], .36, .3, bk); for (let k = 0; k < 3; k++) at.push({ e, k, x: hx - tx * .2, y: y + .2 + k * .32, z: hz - tz * .2 }); } }
    if (!at.length) return; const m = g.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 })); m.castShadow = false; X.group.add(m); bulbs = new T.InstancedMesh(new T.IcosahedronGeometry(.13, 1), new T.MeshBasicMaterial({ color: '#ffffff' }), at.length); bulbs.frustumCulled = false; bulbs.at = at; at.forEach((b, i) => { dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); bulbs.setMatrixAt(i, dummy.matrix); bulbs.setColorAt(i, tint.set('#222222')); }); X.group.add(bulbs);
  }
  const GLOW = ['#19e06a', '#ffb01f', '#ff2b1d'], DARK = ['#0c2a18', '#33270c', '#330f0c']; // from the bottom: green, amber, red
  const quat = new T.Quaternion(), eul = new T.Euler(0, 0, 0, 'YXZ');
  // contact shade: a soft dark patch under everything that stands on the road, so nothing floats where the sun does not reach
  let under = null, nd = 0; function shade(x, y, z, yaw, slope, hw, hl) { if (nd >= 420) return; eul.set(slope, yaw, 0, 'YXZ'); dummy.quaternion.setFromEuler(eul); dummy.position.set(x, y + .035, z); dummy.scale.set(hw * 2.5, 1, hl * 2.35); dummy.updateMatrix(); under.setMatrixAt(nd++, dummy.matrix); }
  function shadeMesh() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), im = g.createImageData(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const e = v => { const t = clamp((1 - Math.abs(v - 31.5) / 31.5) / .42, 0, 1); return t * t * (3 - 2 * t); }; im.data[(y * 64 + x) * 4 + 3] = 255 * e(x) * e(y); } g.putImageData(im, 0, 0); const q = new T.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); under = new T.InstancedMesh(q, new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: '#000000', transparent: true, opacity: .62, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 420); under.count = 0; under.frustumCulled = false; under.renderOrder = 150; X.group.add(under); }
  X.draw = function (camera) {
    if (!ready) return; if (bulbs && Math.floor(X.time * 4) !== bt) { bt = Math.floor(X.time * 4); bulbs.at.forEach((b, i) => { b.on = light(b.e) === 2 - b.k; tint.set((b.on ? GLOW : DARK)[b.k]); if (b.on) tint.multiplyScalar(3); bulbs.setColorAt(i, tint); }); bulbs.instanceColor.needsUpdate = true; } const e = camera.matrixWorld.elements; eye.x = camera.position.x; eye.z = camera.position.z; const l = Math.hypot(e[8], e[10]); if (l > .2) { eye.fx = -e[8] / l; eye.fz = -e[10] / l; }
    const A = window.Air, dark = A.night > 0; if (dark) { A.eye.x = eye.x; A.eye.z = eye.z; A.begin(); if (bulbs) for (const b of bulbs.at) if (b.on && Math.abs(b.x - eye.x) < 160 && Math.abs(b.z - eye.z) < 160 && (eye.x - b.x) * b.e.tx[b.e.n - 1] + (eye.z - b.z) * b.e.tz[b.e.n - 1] < 0) { tint.set(GLOW[b.k]); A.glow(b.x, b.y, b.z, tint.r * .5, tint.g * .5, tint.b * .5, 1); } } const n = {}; for (const k in mesh) n[k] = 0; const t = clamp(acc / TICK, 0, 1), m = dummy.matrix;
    for (const v of list) { // indicators before a turn or a lane change, all four after a knock
      const way = v.mv && (v.on || v.e.len - v.s < 38) ? v.mv.turn : 0, turn = way < -2.8 ? -way : way /* turning back is always to the right */, side = v.on || v.shift === null ? 0 : v.shift - v.o, flash = (X.time * 1.4 + v.id * .37) % 1 < .5, left = flash && (v.kt > 0 || turn < -.45 || !turn && side > .8), right = flash && (v.kt > 0 || turn > .45 || !turn && side < -.8); v.left = left; v.right = right; }
    if (dark) { const s = window.Shapes.CARS[car.kind], sn = Math.sin(car.yaw), cs = Math.cos(car.yaw), q = car.braking ? 1.2 : .4, back = s.L / 2 - .05, y = car.y + s.top[0][1] - .14; for (const m of [-.64, .64]) A.glow(car.x + sn * back + cs * m, y, car.z + cs * back - sn * m, q, .06 * q, .03 * q, car.braking ? 1.1 : .6); if (car.braking) A.glow(car.x + sn * -s.cab.tr, car.y + s.cab.h - .04, car.z + cs * -s.cab.tr, .8, .05, .02, .6); }
    nd = 0; shade(car.x, car.y, car.z, car.yaw, car.slope || 0, 1, 2.2); for (const band of [0, 1, 2]) { if (band) for (const k in mesh) if (band > 1) mesh[k].near = n[k]; else mesh[k].close = n[k]; for (const v of list) {
      const w = v.was; const away = Math.hypot(v.x - eye.x, v.z - eye.z); if (away < 40) v.full = true; else if (away > 46) v.full = false; if ((v.full ? 0 : away > 80 ? 2 : 1) !== band) continue; const kind = v.full ? v.k.k : 'far ' + v.k.k; const x = w[0] + (v.x - w[0]) * t, y = w[1] + (v.y - w[1]) * t, z = w[2] + (v.z - w[2]) * t, yaw = w[3] + (v.yaw - w[3]) * t; { const a = v.seen || (v.seen = [x, y, z, yaw, x, y, z]); a[4] = a[0]; a[5] = a[1]; a[6] = a[2]; a[0] = x; a[1] = y; a[2] = z; a[3] = yaw; } /* where it is drawn now and was drawn before, for motion blur */ if ((x - eye.x) * eye.fx + (z - eye.z) * eye.fz < -45) continue; const q = mesh[kind], i = n[kind]; if (i >= q.instanceMatrix.count) continue; n[kind]++;
      let slope = 0; if (y > .05 || v.y > .05) { const s = v.on ? onPath(v.path, v.s + 1.5, Q).y - onPath(v.path, v.s - 1.5, P).y : onEdge(v.e, v.s + 1.5, 0, Q).y - onEdge(v.e, v.s - 1.5, 0, P).y; slope = -Math.atan(clamp(s / 3, -.2, .2)); }
      const H = window.Hills, sn = Math.sin(yaw), cs = Math.cos(yaw), flat = slope; slope -= H.tilt(x, z, y, sn, cs, v.k.hl * .6); eul.set(slope, yaw, H.tilt(x, z, y, cs, -sn, .7) + v.lean + (v.tip ? v.tip * v.over : 0) + (v.k.c ? 0 : clamp(-(v.a || 0) * v.v * .9, -.3, .3))); quat.setFromEuler(eul); dummy.position.set(x, y + (v.tip ? v.over * .12 : 0), z); dummy.quaternion.copy(quat); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); q.setMatrixAt(i, m); q.setColorAt(i, tint.set(v.tint)); q.lit.array[i] = (dark ? 1 : 0) + (v.brake ? 2 : 0) + (v.left ? 4 : 0) + (v.right ? 8 : 0) + (v.k.c ? 0 : 16) + (v.dent || 0); if (band < 2) shade(x, y, z, yaw, flat, v.k.c ? v.k.w * .56 : .3, v.k.hl * 1.06);
      if (dark) A.vehicle(x, y, z, yaw, slope, v.k.hl, LAMPS[v.k.k], v.brake, Math.hypot(x - eye.x, z - eye.z), v.left, v.right);
    } }
    if (dark) A.end(); for (const k in mesh) { const q = mesh[k]; q.count = n[k]; q.visible = n[k] > 0; q.instanceMatrix.needsUpdate = true; q.instanceColor.needsUpdate = true; q.lit.needsUpdate = true; }
    const c = [0, 0, 0, 0]; let k = 0, kf = 0; for (const p of X.people.concat(X.crossers, window.Metro.people)) { if ((p.x - eye.x) * eye.fx + (p.z - eye.z) * eye.fz < -30 || k > 397 || kf > 397) continue; const away = Math.hypot(p.x - eye.x, p.z - eye.z); if (away < 32) p.full = true; else if (away > 38) p.full = false; const b = p.g + (p.full ? 0 : 2); if (c[b] >= 200) continue; eul.set(0, p.yaw, 0); dummy.quaternion.setFromEuler(eul); dummy.position.set(p.x, p.y || 0, p.z); shade(p.x, p.y || 0, p.z, p.yaw, 0, .34, .3); dummy.position.set(p.x, p.y || 0, p.z); eul.set(0, p.yaw, 0); dummy.quaternion.setFromEuler(eul); dummy.scale.set(p.h, p.h, p.h); dummy.updateMatrix(); body[b].setMatrixAt(c[b], m); body[b].setColorAt(c[b]++, tint.set(p.top)); const L = p.full ? leg : farLeg; const sw = p.stop > 0 ? 0 : Math.sin(p.ph) * .5; for (const s of [-1, 1]) { eul.set(sw * s, p.yaw, 0); dummy.quaternion.setFromEuler(eul); dummy.position.set(p.x + Math.cos(p.yaw) * .085 * s, (p.y || 0) + .85 * p.h, p.z - Math.sin(p.yaw) * .085 * s); dummy.updateMatrix(); const q = p.full ? k++ : kf++; L.setMatrixAt(q, m); L.setColorAt(q, tint.set(p.leg)); } }
    leg.near = leg.close = k; under.count = nd; under.instanceMatrix.needsUpdate = true; for (const w of [0, 1, 2, 3]) { body[w].count = body[w].near = body[w].close = c[w]; body[w].visible = c[w] > 0; body[w].instanceMatrix.needsUpdate = true; body[w].instanceColor.needsUpdate = true; } leg.count = k; leg.visible = k > 0; leg.instanceMatrix.needsUpdate = true; leg.instanceColor.needsUpdate = true; farLeg.count = farLeg.near = kf; farLeg.close = 0; farLeg.visible = kf > 0; farLeg.instanceMatrix.needsUpdate = true; farLeg.instanceColor.needsUpdate = true;
  };

  X.init = function (kit) { const t0 = performance.now(); U = kit; X.group = new T.Group(); network(); X.t1 = Math.round(performance.now() - t0); models(); shadeMesh(); posts(); X.edges = edges; ready = true; X.stats.ms = Math.round(performance.now() - t0); X.stats.edges = edges.length; X.stats.open = [0, 1, 2, 3].map(c => edges.filter(e => e.alive[c]).length); };
  X.overlap = overlap;
  X.limit = function (only) { while (list.length) drop(list.length - 1); X.people.length = 0; ONLY = only; const t0 = performance.now(); network(); X.stats.edges = edges.length; X.stats.open = [0, 1, 2, 3].map(c => edges.filter(e => e.alive[c]).length); X.px = undefined; if (car) X.moved(car); return Math.round(performance.now() - t0); }; // for tests
})();
