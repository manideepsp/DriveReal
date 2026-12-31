// Grass on open ground: instanced tufts in a ring of cells round the camera. Where they may stand is worked out once per cell and kept; the vertex shader does the rest.
(function () {
  'use strict';
  const T = THREE, W = window.World, CELL = 8, PER = window.LITE ? 34 : 90, R = window.LITE ? 26 : 46, REACH = Math.ceil(R / CELL), SLOTS = Math.ceil(Math.PI * (R / CELL + 1.2) ** 2), X = window.Grass = { on: true };
  let U, mesh, custom = []; const cells = new Map(), used = new Map(), spare = [], m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p = new T.Vector3(), s = new T.Vector3(), c = new T.Color();
  const hash = (a, b, k) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(k, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function picture() { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const g = cv.getContext('2d'); for (let i = 0; i < 40; i++) { const x = 44 + hash(i, 1, 1) * 40, o = Math.abs(x - 64) / 20, l = (1 - o * .45) * (58 + hash(i, 2, 1) * 66), b = (x - 64) * 1.9 + (hash(i, 3, 1) - .5) * 40, v = 120 + hash(i, 4, 1) * 135 | 0; g.fillStyle = `rgb(${v},${v},${v * .8 | 0})`; g.beginPath(); g.moveTo(x - 2.6, 128); g.quadraticCurveTo(x + b * .2 - 1, 128 - l * .6, x + b, 128 - l); g.quadraticCurveTo(x + b * .2 + 2.4, 128 - l * .55, x + 2.6, 128); g.fill(); } const d = g.getImageData(0, 0, 128, 128), a = d.data; for (let i = 3; i < a.length; i += 4) if (a[i] < 110) a[i - 3] = a[i - 2] = a[i - 1] = a[i] = 0; else a[i] = 255; g.putImageData(d, 0, 0); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; }
  X.init = function (kit) {
    U = kit; custom = U.buildings.filter(b => b.custom || b.type === 'train_station').map(b => { let r = 0; for (const o of b.o) r = Math.max(r, Math.hypot(o[0] - b.cx, o[1] - b.cz)); return [b.cx, b.cz, r + 26]; });
    const P = [], N = [], V = [], C = []; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, x = Math.cos(a) * .3, z = Math.sin(a) * .3, l = -Math.sin(a) * .1, n = Math.cos(a) * .1; for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { P.push(x * i + l * j, j * .44, z * i + n * j); N.push(0, 1, 0); V.push(i > 0 ? 1 : 0, j); const v = j ? 1 : .42; C.push(v, v, v); } }
    const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', V, 2], ['color', C, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n));
    const mat = new T.MeshStandardMaterial({ map: picture(), vertexColors: true, roughness: .95, side: T.DoubleSide, alphaTest: .45, alphaToCoverage: true });
    window.Air.flag(mat, 'AIR_LEAF'); mat.onBeforeCompile = o => {
      o.uniforms.nTime = window.Air.u.nTime; const noise = 'uniform float nTime; varying float vG;\nfloat ah(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\nfloat an(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ah(i), ah(i + vec2(1., 0.)), f.x), mix(ah(i + vec2(0., 1.)), ah(i + 1.), f.x), f.y); }\n';
      o.vertexShader = noise + o.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec2 w = instanceMatrix[3].xz; float g = smoothstep(.4, .62, an(w * .043 + 3.) * .5 + an(w * .29 + 11.) * .3 + an(w * 1.1) * .22) * (1. - smoothstep(.6, .78, an(w * .11 + 21.) * .7 + an(w * .9) * .3)); vG = g; // the same patches as the ground (air.js)
          float away = distance(w, cameraPosition.xz); transformed *= smoothstep(.12, .7, g + ah(w) * .22) * (1. - smoothstep(${(R * .55).toFixed(1)}, ${(R - 4).toFixed(1)}, away)); transformed.x += position.y * position.y * (.22 * sin(nTime * 1.7 + w.x * .35 + w.y * .2) + .1 * sin(nTime * 4.3 + w.y)); }`);
      o.fragmentShader = 'varying float vG;\n' + o.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb /= max(diffuseColor.a, .1); diffuseColor.a = min(1., diffuseColor.a * 1.35); diffuseColor.rgb *= mix(vec3(1.5, 1.2, .8), vec3(1.), vG);');
    };
    mesh = X.mesh = new T.InstancedMesh(g, mat, SLOTS * PER); mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.setColorAt(0, c); mesh.instanceColor.setUsage(T.DynamicDrawUsage); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false; for (let i = SLOTS - 1; i >= 0; i--) { spare.push(i); } mesh.instanceMatrix.array.fill(0); return mesh;
  };
  function look(i, j) { // where tufts may stand in one cell: [x, z, ...]
    const l = [], ox = i * CELL, oz = j * CELL; if (custom.some(([x, z, r]) => Math.hypot(ox + CELL / 2 - x, oz + CELL / 2 - z) < r)) return l;
    for (let k = 0; k < PER; k++) { const x = ox + hash(i, j, k * 2 + 5) * CELL, z = oz + hash(i, j, k * 2 + 6) * CELL; if (U.free(x, z, 2.3, .35) && !window.Lake.onWalk(x, z)) l.push(x, z); } return l;
  }
  function fill(slot, i, j) {
    const key = i + ',' + j; let l = cells.get(key); if (!l) { if (cells.size > 6000) cells.clear(); cells.set(key, l = look(i, j)); } const n = l.length / 2, at = slot * PER;
    for (let k = 0; k < PER; k++) { if (k < n) { const r = hash(i, j, k + 900), v = .7 + r * .75; p.set(l[k * 2], 0, l[k * 2 + 1]); q.setFromAxisAngle(up, r * 40); s.set(v, v * (.5 + hash(i, j, k + 300) * .75), v); m.compose(p, q, s); const w = hash(i, j, k + 600); c.setHSL(.15 + w * .1, .4, .2 + w * .12); } else { m.makeScale(0, 0, 0); } mesh.setMatrixAt(at + k, m); mesh.setColorAt(at + k, c); }
    for (const a of [mesh.instanceMatrix, mesh.instanceColor]) { a.addUpdateRange(at * a.itemSize, PER * a.itemSize); a.needsUpdate = true; }
  }
  X.draw = function (camera) { // once a frame: give up cells that are too far away, then fill the nearest missing ones
    const cx = camera.position.x, cz = camera.position.z; mesh.visible = X.on && camera.position.y < 16; if (!mesh.visible) return; mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceColor.clearUpdateRanges(); const I = Math.floor(cx / CELL), J = Math.floor(cz / CELL), off = (i, j) => Math.hypot((i + .5) * CELL - cx, (j + .5) * CELL - cz);
    for (const [k, u] of used) if (off(u[1], u[2]) > R + CELL * .9) { used.delete(k); spare.push(u[0]); }
    const miss = []; for (let i = I - REACH; i <= I + REACH; i++) for (let j = J - REACH; j <= J + REACH; j++) { const d = off(i, j); if (d < R && !used.has(i + ',' + j)) miss.push([d, i, j]); } X.missing = miss.length; if (!miss.length) return; miss.sort((a, b) => a[0] - b[0]);
    const n = miss.length > 60 ? miss.length : Math.min(miss.length, miss.length > 14 ? 3 : 1); for (let k = 0; k < n && spare.length; k++) { const slot = spare.pop(); used.set(miss[k][1] + ',' + miss[k][2], [slot, miss[k][1], miss[k][2]]); fill(slot, miss[k][1], miss[k][2]); }
  };
  X.tufts = () => { const o = [], a = mesh.instanceMatrix.array; for (const [slot] of used.values()) for (let k = 0; k < PER; k++) { const i = (slot * PER + k) * 16; if (a[i + 5] > 0) o.push([a[i + 12], a[i + 14]]); } return o; }; // for tests
})();