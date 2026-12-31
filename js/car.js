// The car: model, driving physics and collision response. Forward is -z at yaw 0.
(function () {
  'use strict';
  const T = THREE, W = window.World;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const BASE = 2.6, RAD = .88, CIRCLES = [1.25, 0, -1.25];

  function buildModel() {
    const g = new T.Group(), body = new T.Group(); g.add(body);
    const paint = new T.MeshPhysicalMaterial({ color: '#b01217', roughness: .42, metalness: .45, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.15 }); // metallic base under a glossy clear coat
    const glass = window.Air.flag(new T.MeshStandardMaterial({ color: '#3a464d', roughness: .03, metalness: .75, envMapIntensity: 1.2 }), 'AIR_DARK');
    const black = new T.MeshStandardMaterial({ color: '#17181a', roughness: .8 }), rim = new T.MeshStandardMaterial({ color: '#c9ccd0', roughness: .3, metalness: .85 });
    const mesh = (geo, mat, p = body) => { const m = new T.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
    // side profile (x = forward, y = up) extruded across the width
    const extrude = (shape, width, bevel) => { const e = new T.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20 }); e.translate(0, 0, -(width - bevel * 2) / 2); e.rotateY(Math.PI / 2); return e; };
    const s = new T.Shape();
    s.moveTo(-1.98, .32); s.lineTo(-1.7, .27); s.absarc(-1.3, .33, .41, Math.PI, 0, true); s.lineTo(.89, .27); s.absarc(1.3, .33, .41, Math.PI, 0, true); s.lineTo(1.95, .3);
    s.quadraticCurveTo(2.06, .5, 1.98, .68); s.quadraticCurveTo(1.75, .84, .95, .9); s.lineTo(-1.72, .95); s.quadraticCurveTo(-2.02, .92, -2.04, .72); s.closePath();
    mesh(extrude(s, 1.74, .06), paint);
    const cab = [[1.02, .9], [.28, 1.4], [-1.0, 1.44], [-1.72, .93]];
    const shape = p => { const q = new T.Shape(); p.forEach((v, i) => i ? q.lineTo(v[0], v[1]) : q.moveTo(v[0], v[1])); q.closePath(); return q; };
    mesh(extrude(shape(cab), 1.42, .03), glass);
    const frame = shape([[1.08, .9], [.32, 1.45], [-1.04, 1.49], [-1.8, .93]]); // painted window surrounds
    frame.holes.push(shape([[.86, .95], [.26, 1.37], [-.3, 1.39], [-.3, .95]]), shape([[-.38, .95], [-.38, 1.39], [-.95, 1.4], [-1.42, .97]]));
    for (const x of [-1, 1]) { const m = mesh(extrude(frame, .05, 0), paint); m.position.x = .725 * x; }
    const roof = mesh(new T.BoxGeometry(1.44, .05, 1.36), paint); roof.position.set(0, 1.455, .36); roof.rotation.x = -.03;
    const box = (w, h, d, x, y, z, mat) => { const m = mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };
    box(1.5, .16, .06, 0, .42, -2.05, black); box(1.5, .14, .06, 0, .42, 2.07, black); box(1.5, .1, 3.2, 0, .24, 0, black);
    box(.5, .11, .03, 0, .43, -2.09, new T.MeshStandardMaterial({ color: '#eee' })); box(.5, .11, .03, 0, .6, 2.11, new T.MeshStandardMaterial({ color: '#eee' }));
    const head = new T.MeshStandardMaterial({ color: '#fff', emissive: '#fff4d8', emissiveIntensity: .7, roughness: .1 }), tail = new T.MeshStandardMaterial({ color: '#7d0a0a', emissive: '#ff1a10', emissiveIntensity: .25, roughness: .25 });
    for (const x of [-1, 1]) { box(.36, .12, .1, .62 * x, .68, -1.99, head); box(.3, .15, .08, .66 * x, .8, 2.05, tail); box(.2, .13, .1, .93 * x, 1.0, -.66, paint); }
    const wheels = [], tyre = new T.CylinderGeometry(.33, .33, .22, 24); tyre.rotateZ(Math.PI / 2);
    const disc = new T.CylinderGeometry(.21, .21, .225, 20); disc.rotateZ(Math.PI / 2);
    for (const [x, z] of [[-.77, -1.3], [.77, -1.3], [-.77, 1.3], [.77, 1.3]]) {
      const pivot = new T.Group(), spin = new T.Group(); pivot.position.set(x, .33, z); pivot.add(spin); g.add(pivot);
      mesh(tyre, black, spin); mesh(disc, black, spin);
      for (let i = 0; i < 5; i++) { const m = mesh(new T.BoxGeometry(.235, .4, .05), rim, spin); m.rotation.x = i * Math.PI / 5; }
      wheels.push({ pivot, spin, front: z < 0 });
    }
    for (const m of [paint, rim]) window.Air.flag(m, 'AIR_DARK'); return { g, body, wheels, tail, head };
  }

  class Car {
    constructor() {
      Object.assign(this, buildModel());
      this.x = this.y = this.z = this.yaw = this.vx = this.vz = this.vy = this.steer = this.speed = this.pitch = this.roll = this.slope = this.bank = 0;
      this.road = null; this.deck = false; this.hit = 0;
    }
    place(x, z, dx, dz) { this.x = x; this.z = z; this.y = this.vx = this.vz = this.vy = this.steer = this.slope = 0; this.yaw = Math.atan2(-dx, -dz); this.deck = false; this.sync(0); window.Traffic.moved(this); }
    // Puts the car in the left-hand lane of the nearest road, pointing the legal way.
    toRoad(x, z, minRank) {
      const n = W.nearestRoad(x, z, minRank), o = n.r.one ? 0 : n.r.hw * .45; let dx = n.dx, dz = n.dz;
      if (!n.r.one && (-Math.sin(this.yaw) * dx - Math.cos(this.yaw) * dz) < 0) { dx = -dx; dz = -dz; }
      this.place(n.x + dz * o, n.z - dx * o, dx, dz);
    }
    step(dt, inp) {
      const wet = window.Air.wet; // longer braking and wider slides in the rain
      let fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), v = this.vx * fx + this.vz * fz;
      const av = Math.abs(v), rough = !this.road, brakeKey = inp.down && v > .4, revBrake = inp.up && v < -.4;
      const lim = Math.min(.6, Math.atan((wet ? 7.4 : 9.5) * BASE / Math.max(1, v * v))), want = ((inp.left ? 1 : 0) - (inp.right ? 1 : 0)) * lim;
      this.steer += (want - this.steer) * (1 - Math.exp(-(want ? 5.5 : 9) * dt));

      let a = 0;
      if (revBrake) a = wet ? 7 : 10; else if (brakeKey) a = wet ? -7 : -10.5;
      else if (inp.up) a = Math.min(wet ? 5.2 : 6.2, 95 / Math.max(av, 1)) * (rough ? .6 : 1);
      else if (inp.down) a = v > -9 ? -3.8 : 0;
      if (!inp.up && !inp.down) a -= Math.sign(v) * Math.min(av / dt, .9);
      a -= Math.sign(v) * Math.min(av / dt, .12 + .0016 * v * v + (rough ? 3.2 * av / (av + 6) : 0));
      if (inp.hand) a -= Math.sign(v) * Math.min(av / dt, 6.5);
      a -= Math.sin(this.slope) * 9.8 * (av > .3 || inp.up || inp.down ? 1 : 0);
      this.vx += fx * a * dt; this.vz += fz * a * dt;

      const yawRate = v * Math.tan(this.steer) / BASE * (inp.hand && av > 5 ? 1.45 : 1);
      this.yaw += yawRate * dt; fx = -Math.sin(this.yaw); fz = -Math.cos(this.yaw);
      const rx = -fz, rz = fx, f = this.vx * fx + this.vz * fz, l = (this.vx * rx + this.vz * rz) * Math.exp(-(inp.hand ? 2.2 : rough ? 6 : 10) * (wet ? .55 : 1) * dt);
      this.vx = fx * f + rx * l; this.vz = fz * f + rz * l;
      this.x += this.vx * dt; this.z += this.vz * dt;
      this.collide(fx, fz); window.Traffic.collide(this);

      const b = W.bounds, ex = clamp(this.x, b.x0 - 60, b.x1 + 60), ez = clamp(this.z, b.z0 - 60, b.z1 + 60);
      this.edge = ex !== this.x || ez !== this.z; if (this.edge) { this.x = ex; this.z = ez; this.vx = this.vz = 0; }

      const s = W.surface(this.x, this.z, this.y), gy = s.y; this.road = s.road; this.deck = s.deck;
      if (this.y > gy + .25) { this.vy -= 9.8 * dt; this.y = Math.max(gy, this.y + this.vy * dt); } else { this.vy = 0; this.y += (gy - this.y) * (1 - Math.exp(-25 * dt)); }
      let sl = 0;
      if (this.deck) { const hf = W.surface(this.x + fx * 1.3, this.z + fz * 1.3, this.y).y, hb = W.surface(this.x - fx * 1.3, this.z - fz * 1.3, this.y).y; if (Math.abs(hf - hb) < 1) sl = Math.atan2(hf - hb, 2.6); }
      this.slope += (sl - this.slope) * (1 - Math.exp(-10 * dt));

      this.speed = this.vx * fx + this.vz * fz;
      const k = 1 - Math.exp(-7 * dt); // body lean
      this.pitch += (clamp(a, -10, 7) * .0045 - this.pitch) * k; this.roll += (clamp(yawRate * v, -10, 10) * -.0065 - this.roll) * k;
      this.braking = brakeKey || revBrake || !!inp.hand; this.hit = Math.max(0, this.hit - dt * 3);
      this.sync(dt);
    }
    push(px, pz, off) { // separate, then remove the velocity going into the obstacle
      const d = Math.hypot(px, pz); if (d < 1e-6) return; const nx = px / d, nz = pz / d;
      this.x += px; this.z += pz; const vn = this.vx * nx + this.vz * nz;
      if (vn < 0) {
        this.vx -= nx * vn * 1.18; this.vz -= nz * vn * 1.18; const kf = Math.exp(-.012 * -vn); this.vx *= kf; this.vz *= kf; this.hit = Math.max(this.hit, Math.min(1, -vn / 12));
        const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); this.yaw += clamp((nx * fz - nz * fx) * off * Math.min(-vn, 6) * .006, -.03, .03);
      }
    }
    collide(fx, fz) {
      const onRoad = W.surface(this.x, this.z, this.y).road, high = this.deck && this.y > .5;
      for (const o of CIRCLES) {
        const cx = this.x + fx * o, cz = this.z + fz * o;
        for (const s of W.solidAt(cx, cz)) {
          if (this.y > s.top || this.y + 1.4 < s.base || (s.kind === 'water' && (onRoad || high))) continue;
          const x = this.x + fx * o, z = this.z + fz * o, n = W.nearest(s, x, z), r = RAD + (s.r || 0);
          if (n.d < r && n.d > 1e-4) this.push((x - n.x) / n.d * (r - n.d), (z - n.z) / n.d * (r - n.d), o);
        }
        if (o) { const p = W.deckPush(this.x + fx * o, this.z + fz * o, this.y, high, RAD); if (p) this.push(p.x, p.z, o); }
      }
    }
    sync(dt) {
      this.g.position.set(this.x, this.y, this.z); this.g.rotation.set(this.slope, this.yaw, 0, 'YXZ');
      this.body.rotation.set(this.pitch, 0, this.roll);
      for (const w of this.wheels) { w.spin.rotation.x -= this.speed * dt / .33; if (w.front) w.pivot.rotation.y = this.steer; }
      this.tail.emissiveIntensity = this.braking ? 3 : window.Air.night ? 1.1 : .25; this.head.emissiveIntensity = window.Air.night ? 4 : .7;
    }
  }
  window.Car = Car;
})();
