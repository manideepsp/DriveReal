// Automatic drive in real time (10 minutes unless SOAK_SECONDS says otherwise) with heavy traffic: follows the roads, keeps its distance, moves to another place every 75 s.
// Every 30 s it notes fps, memory after a clean-up, queues and the longest anyone has stood still.
(async () => {
  const X = Traffic, c = Game.car, inp = Game.inp, SEC = window.SOAK_SECONDS || 600, out = []; X.setLevel(2); window.LOCK_RESOLUTION = true; document.getElementById('help').style.display = 'none';
  const spots = [SC.hitec, SC.lm7, SC.lm10, SC.lm3, SC.mindspace, SC.lm4, SC.ayyappa, SC.lm15]; let line = [], at = 0, still = 0, resets = 0, dist = 0, frames = 0;
  function begin() { // the lane the car is on, or the nearest one
    let b = null, bd = 1e9; for (const e of X.edges) if (e.alive[2] && e.len > 25) for (let i = 0; i < e.n - 4; i += 2) { const d = Math.hypot(e.x[i] - c.x, e.z[i] - c.z) + Math.abs(e.y[i] - c.y) * 3 + (e.tx[i] * -Math.sin(c.yaw) + e.tz[i] * -Math.cos(c.yaw) < .5 ? 40 : 0); if (d < bd) { bd = d; b = [e, i]; } }
    line = []; at = 0; add(b[0], b[1]);
  }
  function add(e, from) { for (let i = from; i < e.n; i++) { const o = (e.lo[i] + e.hi[i]) / 2; line.push([e.x[i] + e.tz[i] * o, e.z[i] - e.tx[i] * o, e]); } line.last = e; }
  function steer() {
    if (!line.length) begin(); while (at < line.length - 1 && Math.hypot(line[at][0] - c.x, line[at][1] - c.z) < 7 + Math.abs(c.speed) * .35) at++;
    if (at > line.length - 5) { const m = line.last.moves.filter(m => m.cls >= 2 && m.out.alive[2]).sort((a, b) => b.w * Math.random() - a.w * Math.random())[0]; if (m) { for (const v of m.via) { const p = v.p[v.p.length >> 1]; line.push([p[0], p[1], line.last]); } add(m.out, 0); } else { X.setLevel(2); c.toRoad(c.x, c.z, 4); Game.snap(); begin(); } }
    if (at > 400) { const l = line.last; line = line.slice(at); line.last = l; at = 0; }
    const p = line[at], w = Math.atan2(-(p[0] - c.x), -(p[1] - c.z)); let d = w - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); let v0 = Math.abs(d) > .35 ? 4.5 : 11; const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
    for (const v of X.vehicles) { const dx = v.x - c.x, dz = v.z - c.z, f = dx * fx + dz * fz - v.k.hl - 2, s = Math.abs(dx * fz - dz * fx); if (Math.abs(v.y - c.y) < 2 && f > -1 && f < 16 && s < 1.4 + v.k.r) v0 = Math.min(v0, f < 1.5 ? 0 : v.v + (f - 3) * .5); }
    inp.left = d > .04; inp.right = d < -.04; inp.up = c.speed < v0 - .3; inp.down = c.speed > v0 + 1.2 && c.speed > .5; still = Math.abs(c.speed) < .4 ? still + .05 : 0; if (still > 25) { still = 0; resets++; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR' })); begin(); }
  }
  let sx = c.x, sz = c.z, place = -1, worst = 0, over = 0, inb = 0, longest = new Map(); const T0 = performance.now(), it = setInterval(() => { steer(); const q = Math.hypot(c.x - sx, c.z - sz); if (q < 20) dist += q; sx = c.x; sz = c.z; }, 50); let run = true; (function f() { frames++; if (run) requestAnimationFrame(f); })();
  const st0 = X.stats.stuck; let f0 = 0, t0 = T0;
  for (let s = 0; s < SEC; s++) { document.title = 'soak ' + s + ' s, place ' + place + ', stage ' + (window.STAGE || '');
    if (Math.floor(s / 75) !== place) { place = Math.floor(s / 75); spots[place % spots.length](); begin(); }
    await new Promise(r => setTimeout(r, Math.max(0, T0 + (s + 1) * 1000 - performance.now())));
    for (const v of X.vehicles) { if (v.stuck > 45) longest.set(v.id, v.stuck); worst = Math.max(worst, v.stuck); for (let k = 0; k < v.cx.length; k++) if (s % 3 === 0 && X.blocked(v.cx[k], v.cz[k], v.y, 0)) inb++; for (const w of X.vehicles) if (w.id < v.id && Math.abs(w.x - v.x) < 14 && Math.abs(w.z - v.z) < 14 && Math.abs(w.y - v.y) < 2 && X.overlap(v, w) > .08) over++; }
    if ((s + 1) % 30 === 0) { if (window.gc) gc(); const t = performance.now(), n = X.vehicles.length, wait = X.vehicles.filter(v => v.v < .3).length; out.push(((s + 1) / 60).toFixed(1) + ' min | ' + ((frames - f0) / (t - t0) * 1000).toFixed(0) + ' fps | heap ' + (performance.memory.usedJSHeapSize / 1e6).toFixed(1) + ' MB | geometries ' + Game.renderer.info.memory.geometries + ' textures ' + Game.renderer.info.memory.textures + ' | vehicles ' + n + ' waiting ' + wait + ' mean ' + (X.vehicles.reduce((a, v) => a + v.v, 0) / (n || 1) * 3.6).toFixed(0) + ' km/h | longest wait ' + worst.toFixed(0) + ' s'); worst = 0; f0 = frames; t0 = t; }
  }
  clearInterval(it); run = false; Object.assign(inp, { up: false, down: false, left: false, right: false });
  return out.join('\n') + '\n' + JSON.stringify({ drivenKm: +(dist / 1000).toFixed(2), playerResets: resets, stoodOver45s: longest.size, longestWait: Math.round(Math.max(0, ...longest.values())), stuckRemoved: X.stats.stuck - st0, overlaps: over, inWalls: inb, spawned: X.stats.spawned, hits: X.stats.hits });
})()
