// Packs: pieces of the city that never move and share a material are kept in one buffer and sent to the graphics card in one call.
// The card was never the limit: the processor was, with several hundred separate calls for each picture. What is drawn stays the same. Each piece is still tested against the view and against its distance, and the near ones come first.
// Needs the multi-draw feature of the browser; without it everything stays as single pieces.
(function () {
  'use strict';
  const T = THREE, X = window.Packs = { on: false, list: [], stats: { packs: 0, pieces: 0, single: 0, cells: 0 } };
  let gl = null, ext = null;
  X.init = function (renderer) { gl = renderer.getContext(); ext = renderer.extensions.has('WEBGL_multi_draw') ? renderer.extensions.get('WEBGL_multi_draw') : null; X.on = !!ext && !/[?&]pack=0/.test(location.search); /* ?pack=0: as on a browser without it, for tests */ };

  const ONE = new T.Matrix4(), none = T.Object3D.prototype, never = T.Material.prototype;
  // What may share a buffer: same material, same kinds of data, same part in shadows and order
  function keyOf(m) {
    const g = m.geometry, k = m.material; if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.children.length || !g || Array.isArray(k) || k.transparent || k.wireframe || g.groups.length || g.morphAttributes.position || g.drawRange.start || g.drawRange.count !== Infinity) return null;
    if (m.customDepthMaterial || m.onBeforeRender !== none.onBeforeRender || m.onAfterRender !== none.onAfterRender || m.onBeforeShadow !== none.onBeforeShadow || k.onBeforeRender !== never.onBeforeRender || !m.visible || !m.frustumCulled || k.defines && 'AIR_WATER' in k.defines) return null; // rain.js looks for the shore in the water
    m.updateMatrix(); if (!m.matrix.equals(ONE)) return null; const a = []; for (const n in g.attributes) { const q = g.attributes[n]; if (q.isInterleavedBufferAttribute || q.isInstancedBufferAttribute || q.usage !== T.StaticDrawUsage) return null; a.push(n + q.itemSize + q.array.constructor.name + q.normalized); }
    return [k.uuid, m.castShadow, m.receiveShadow, m.renderOrder, m.layers.mask, a.sort().join()].join('|');
  }

  // ------------------------------------------------------------------ cutting
  // A source mesh is cut into cells of CELL metres. Inside a cell the separate parts (a window bar, a railing post, a wall) are put in order of how wide they look, widest first, so that the thinnest can be left out far away by drawing fewer of the triangles.
  // A part is everything that hangs together by its corners, so a surface made of small triangles counts as one part and never gets holes.
  const CELL = 160, WIDE = [.8, .4, .2, .1], LV = WIDE.length + 1; let table = new Int32Array(0), same = new Int32Array(0), up = new Int32Array(0), box = new Float32Array(0), area = new Float32Array(0), many = new Int32Array(0);
  const top = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  function cut(m, src, base, index, from, out) {
    const g = m.geometry, P = g.attributes.position.array, W = new Uint32Array(P.buffer, P.byteOffset, P.length), nv = P.length / 3, Q = g.index ? g.index.array : null, n = (Q ? Q.length : nv) / 3; let size = 16; while (size < nv * 2) size *= 2;
    if (table.length < size) table = new Int32Array(size); if (same.length < nv) { same = new Int32Array(nv); up = new Int32Array(nv); box = new Float32Array(nv * 6); area = new Float32Array(nv); many = new Int32Array(nv); } const mask = size - 1; table.fill(-1, 0, size);
    for (let i = 0; i < nv; i++) { const a = W[i * 3], b = W[i * 3 + 1], c = W[i * 3 + 2]; let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)); h = (h ^ h >>> 15) & mask; for (;;) { const j = table[h]; if (j < 0) { table[h] = i; same[i] = i; break; } if (W[j * 3] === a && W[j * 3 + 1] === b && W[j * 3 + 2] === c) { same[i] = j; break; } h = h + 1 & mask; } up[i] = i; }
    const at = k => same[Q ? Q[k] : k]; for (let k = 0; k < n * 3; k += 3) { const a = top(at(k)); let b = top(at(k + 1)); if (b !== a) up[b] = a; b = top(at(k + 2)); const r = top(a); if (b !== r) up[b] = r; }
    for (let i = 0; i < nv; i++) { const j = i * 6; box[j] = box[j + 1] = box[j + 2] = 1e9; box[j + 3] = box[j + 4] = box[j + 5] = -1e9; area[i] = many[i] = 0; } for (let i = 0; i < nv; i++) { const j = top(same[i]) * 6; for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]; if (v < box[j + k]) box[j + k] = v; if (v > box[j + 3 + k]) box[j + 3 + k] = v; } }
    for (let k = 0; k < n * 3; k += 3) { const a = at(k) * 3, b = at(k + 1) * 3, c = at(k + 2) * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], r = top(a / 3); area[r] += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; many[r]++; }
    // width as seen: the area over the length; half of it for closed shapes, whose far side is hidden
    const wide = r => { const j = r * 6, l = Math.hypot(box[j + 3] - box[j], box[j + 4] - box[j + 1], box[j + 5] - box[j + 2]); return l > 0 ? area[r] * (many[r] >= 8 ? .5 : 1) / l : 0; };
    const cells = new Map(), put = new Int32Array(n), home = new Int32Array(n), split = g.boundingSphere.radius > CELL;
    for (let t = 0; t < n; t++) { const r = top(at(t * 3)), j = r * 6, whole = box[j + 3] - box[j] < CELL * 1.5 && box[j + 5] - box[j + 2] < CELL * 1.5, w = whole ? wide(r) : 1e9; let x, z; if (whole) { x = (box[j] + box[j + 3]) / 2; z = (box[j + 2] + box[j + 5]) / 2; } else { const a = at(t * 3) * 3, b = at(t * 3 + 1) * 3, c = at(t * 3 + 2) * 3; x = (P[a] + P[b] + P[c]) / 3; z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3; }
      const id = split ? (Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512 : 0; let c = cells.get(id); if (!c) cells.set(id, c = { n: new Int32Array(LV), w: new Float32Array(LV), b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], src, at: null }); let k = 0; while (k < LV - 1 && w < WIDE[k]) k++; c.n[k]++; if (w > c.w[k]) c.w[k] = w; put[t] = k; for (let q = 0; q < 3; q++) { const v = at(t * 3 + q) * 3; for (let e = 0; e < 3; e++) { const s = P[v + e]; if (s < c.b[e]) c.b[e] = s; if (s > c.b[e + 3]) c.b[e + 3] = s; } } home[t] = id; }
    let o = from; for (const c of cells.values()) { c.start = o; c.at = []; for (let k = 0; k < LV; k++) { c.at.push(o); o += c.n[k] * 3; } out.push(c); } for (let t = 0; t < n; t++) { const c = cells.get(home[t]), s = c.at[put[t]]; c.at[put[t]] = s + 3; for (let q = 0; q < 3; q++) index[s + q] = (Q ? Q[t * 3 + q] : t * 3 + q) + base; }
  }

  // ------------------------------------------------------------------ packing
  const THIN = window.LITE ? .6 : .35, pv = new T.Matrix4(), view = new T.Frustum(), size = new T.Vector2(); X.thin = THIN; // a part that looks narrower than this many pixels is left out
  function pack(list) {
    const first = list[0], A = first.geometry.attributes, geo = new T.BufferGeometry(), base = [], cells = []; let corners = 0, places = 0; list.forEach(m => { const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); base.push(corners); corners += g.attributes.position.count; places += g.index ? g.index.count : g.attributes.position.count; });
    const index = new Uint32Array(places); let o = 0; list.forEach((m, i) => { const g = m.geometry, c = g.index ? g.index.count : g.attributes.position.count; cut(m, i, base[i], index, o, cells); o += c; g.index = null; }); geo.setIndex(new T.BufferAttribute(index, 1));
    for (const name of Object.keys(A)) { const a = A[name], q = new a.array.constructor(corners * a.itemSize), s = a.itemSize, norm = a.normalized; list.forEach((m, i) => { const g = m.geometry; q.set(g.attributes[name].array, base[i] * s); g.deleteAttribute(name); }); geo.setAttribute(name, new T.BufferAttribute(q, s, norm)); } // one kind of data at a time, each given up once copied: less memory while loading
    geo.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); const n = cells.length, ball = new Float32Array(n * 5), start = new Int32Array(n), upto = new Int32Array(n * LV), width = new Float32Array(n * LV), src = new Int32Array(n);
    cells.forEach((c, i) => { const b = c.b, x = (b[0] + b[3]) / 2, y = (b[1] + b[4]) / 2, z = (b[2] + b[5]) / 2, r = Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2; ball.set([x, y, z, r + 1 + Math.min(r, 300) * .16, window.Hills.h(x, z, y)], i * 5); /* lifted with the land, as in hills.js */ start[i] = c.start; src[i] = c.src; let s = 0; for (let k = 0; k < LV; k++) { s += c.n[k] * 3; upto[i * LV + k] = s; width[i * LV + k] = c.w[k]; } });
    const row = first.name === 'far trees'; // neighbours in one go instead of nearest first: the fewest commands
    const pieces = list.map(m => ({ visible: true, castShadow: m.castShadow, name: m.name, parent: null, piece: true })), mesh = new T.Mesh(geo, first.material); mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow; mesh.renderOrder = first.renderOrder; mesh.layers.mask = first.layers.mask; mesh.frustumCulled = false; mesh.name = first.name; mesh.pieces = pieces; X.stats.cells += n;
    // before each pass: which cells are in this view, nearest first. The first is drawn by three.js itself, the rest by one more call while its buffers are still bound
    const pick = new Int32Array(n), take = new Int32Array(n), far = new Float32Array(n), counts = new Int32Array(n), starts = new Int32Array(n); let seen = 0;
    const choose = (camera, shadow, sharp) => {
      pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); view.setFromProjectionMatrix(pv, camera.coordinateSystem); const P = view.planes, e = camera.matrixWorld.elements, cx = e[12], cy = e[13], cz = e[14], H = window.Hills, lift = H.u.nHillAt.value.y ? 1 : 0, px = shadow ? 0 : camera.projectionMatrix.elements[5] * tall / 2 / X.thin * (lift ? 1 : .5); seen = 0; // the mirror of the puddles lies on the flat map and is blurred: half as sharp is enough
      for (let i = 0; i < n; i++) { const p = pieces[src[i]]; if (!p.visible || shadow && !p.castShadow) continue; const j = i * 5, x = ball[j], y = ball[j + 1] + (ball[j + 4] - H.base) * lift, z = ball[j + 2], r = ball[j + 3]; let ok = true; for (let k = 0; k < 6; k++) { const q = P[k], c = q.normal; if (c.x * x + c.y * y + c.z * z + q.constant < -r) { ok = false; break; } } if (!ok) continue;
        const d = Math.hypot(x - cx, y - cy, z - cz) - r; let l = LV - 1; if (row) { const c = upto[i * LV + l], e = seen - 1; if (e >= 0 && start[pick[e]] + take[e] === start[i]) { take[e] += c; continue; } pick[seen] = i; take[seen++] = c; continue; } if (px) while (l >= 0 && width[i * LV + l] * px < d) l--; else if (!sharp) l = LV - 2; if (l < 0) continue; const c = upto[i * LV + l]; if (!c) continue; let k = seen++; while (k > 0 && far[k - 1] > d) { far[k] = far[k - 1]; pick[k] = pick[k - 1]; take[k] = take[k - 1]; k--; } far[k] = d; pick[k] = i; take[k] = c; }
      if (!seen) { geo.setDrawRange(0, 0); return; } geo.setDrawRange(start[pick[0]], take[0]); for (let k = 1; k < seen; k++) { counts[k - 1] = take[k]; starts[k - 1] = start[pick[k]] * 4; }
    };
    const rest = () => { if (seen > 1) ext.multiDrawElementsWEBGL(gl.TRIANGLES, counts, 0, gl.UNSIGNED_INT, starts, 0, seen - 1); }; let tall = 1; mesh.drawn = () => { let s = 0; for (let k = 0; k < seen; k++) s += take[k]; return [seen, s / 3]; };
    mesh.onBeforeRender = (r, s, camera) => { const t = r.getRenderTarget(); tall = t ? t.height : r.getDrawingBufferSize(size).y; if (mesh.sample) { seen = 0; geo.setDrawRange(start[0], 3); return; } choose(camera, false); }; mesh.onAfterRender = rest; mesh.onBeforeShadow = (r, o, c, light) => choose(light, true, light.right < 40); mesh.onAfterShadow = rest; X.list.push(mesh); return mesh;
  }
  X.gather = function (root, lods) {
    if (!X.on) return; const t0 = performance.now(), by = new Map(), keep = []; for (const m of root.children) { const k = keyOf(m); if (!k) { keep.push(m); if (m.isMesh && !m.isInstancedMesh) X.stats.single++; continue; } const l = by.get(k); if (l) l.push(m); else by.set(k, [m]); }
    const now = new Map(); for (const l of by.values()) { if (l.length < 2 && (l[0].geometry.index || l[0].geometry.attributes.position).count < 9000) { keep.push(l[0]); X.stats.single++; continue; } const q = pack(l); l.forEach((m, i) => { now.set(m, q.pieces[i]); m.parent = null; m.geometry = null; }); q.parent = root; keep.push(q); X.stats.packs++; X.stats.pieces += l.length; }
    table = same = up = many = new Int32Array(0); box = area = new Float32Array(0); root.children = keep; for (const l of lods) { const p = now.get(l.m); if (p) l.m = p; } X.stats.ms = Math.round(performance.now() - t0); // the check of distances in world.js goes on with the piece in place of the mesh
  };
})();
