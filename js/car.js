// The car: model, driving physics and collision response. Forward is -z at yaw 0.
(function () {
  'use strict';
  const T = THREE, W = window.World;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Cars to choose from. go: strongest pull, power: what limits it at speed, air: drag, grip: how fast a bend may be taken, stop: braking, radius and reach: size when touching things, eye: bonnet camera
  // power and air follow real cars: watts per kilogram, and half the air density times the drag area over the mass. mass: kg, for crashes
  const city = { mass: 1180, base: 2.6, go: 5.6, power: 78, air: .0009, grip: 9, stop: 9, radius: .88, reach: 1.25, eye: [.35, 1.32], lean: 1, paint: '#b01217' }, fast = o => Object.assign({}, city, { mass: 1450, go: 9.4, power: 262, air: .00031, grip: 12.5, stop: 13, radius: .98, reach: 1.38, eye: [.75, 1.12], lean: .45 }, o);
  const KINDS = { player: city, wedge: fast({ base: 2.66, paint: '#e8a800' }), tourer: fast({ mass: 1650, base: 2.8, go: 8.2, power: 205, grip: 11.5, stop: 11.8, paint: '#a9b0b6', eye: [.3, 1.2], lean: .65 }), track: fast({ mass: 1350, base: 2.72, go: 10.4, power: 236, grip: 14, stop: 15, air: .00042, paint: '#1540b8', lean: .35 }) };

  // What a car can do on a flat dry road, worked out from the same numbers the driving uses
  const sheet = {}; function stats(kind) { if (sheet[kind]) return sheet[kind]; const K = KINDS[kind], acc = v => Math.min(K.go, K.power / Math.max(v, 1)) - .12 - K.air * v * v; let v = 0, t = 0; while (v < 27.78) { v += acc(v) * .01; t += .01; } while (acc(v) > .01) v += acc(v) * .05; return sheet[kind] = { top: Math.round(v * 3.6), to100: t, stop: 27.78 * 27.78 / 2 / K.stop }; }

  function buildModel() { // shapes come from shapes.js, which faces +z, so the body is turned round
    const g = new T.Group(), body = new T.Group(), shell = new T.Group(); shell.rotation.y = Math.PI; body.add(shell); g.add(body); const S = window.Shapes, std = o => new T.MeshStandardMaterial(o);
    const M = {
      paint: new T.MeshPhysicalMaterial({ color: '#b01217', roughness: .42, metalness: .45, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.15 }), // metallic base under a glossy clear coat
      glass: std({ color: '#1c2529', roughness: .03, metalness: .3, envMapIntensity: 1.3, transparent: true, opacity: .62 }), black: std({ color: '#121314', roughness: .7 }), tyre: std({ color: '#161617', roughness: .92 }), rim: std({ color: '#c9ccd0', roughness: .28, metalness: .9 }), disc: std({ color: '#8b8e92', roughness: .35, metalness: .9 }), chrome: std({ color: '#dfe3e6', roughness: .12, metalness: 1 }),
      head: std({ color: '#ffffff', emissive: '#fff0d8', emissiveIntensity: 1, roughness: .06 }), tail: std({ color: '#5a0505', envMapIntensity: .5, emissive: '#ff0500', emissiveIntensity: .1, roughness: .4 }), turn: std({ color: '#b86a1c', roughness: .15 }), dash: std({ color: '#0b0d10', emissive: '#8fc4ff', emissiveIntensity: 0, roughness: .3 }), plate: std({ color: '#eeeeea', roughness: .5 }), seat: std({ color: '#2b2a2a', roughness: .9 }), shirt: std({ color: '#5f7fa6', roughness: .9 }), skin: std({ color: '#8a5a3c', roughness: .7 }), hair: std({ color: '#15110f', roughness: .8 })
    };
    M.paint.onBeforeCompile = s => { // metallic flakes under the clear coat, road dust low down
      s.vertexShader = 'varying vec3 vOP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position;');
      s.fragmentShader = 'varying vec3 vOP;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 c = floor(vOP * 420.); vec3 f = vec3(ah(c.xy + c.z), ah(c.yz + c.x + 3.), ah(c.zx + c.y + 7.)) - .5; normal = normalize(normal + f * .055 * (1. - smoothstep(1.5, 6., length(vViewPosition)))); }').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n float dust = (1. - smoothstep(.1, .85, vOP.y)) * (.2 + .16 * an(vOP.zy * 23.) + .1 * an(vOP.zy * 5.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .27, .2), dust); roughnessFactor = mix(roughnessFactor, .95, dust);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat *= 1. - dust * 1.6;');
    };
    // lamp units: two projectors and a strip in front, light bars behind with the reversing lamp inside, indicators at the corners
    const lamps = { uTurn: { value: new T.Vector2() }, uRev: { value: 0 }, uLamp: { value: new T.Vector4() }, uBrk: { value: 0 } }, unit = (m, code) => { m.customProgramCacheKey = () => code; /* without its own key every lamp gets the shader of the first one */ m.onBeforeCompile = s => { Object.assign(s.uniforms, lamps); s.vertexShader = 'varying vec3 vOP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position;'); s.fragmentShader = 'varying vec3 vOP; uniform vec2 uTurn; uniform float uRev, uBrk; uniform vec4 uLamp;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + code); }; };
    unit(M.head, '{ vec2 q = vec2(abs(vOP.x), vOP.y); q.x *= .774 / uLamp.y; q.y -= uLamp.x + .05 * (q.x / .774 - .5); float d = min(length(q - vec2(.485, .008)), length(q - vec2(.6, .008))), bulb = 1. - smoothstep(.026, .032, d), ring = smoothstep(.03, .034, d) * (1. - smoothstep(.038, .043, d)), strip = smoothstep(-.047, -.044, q.y) * (1. - smoothstep(-.037, -.034, q.y)); float dark = min(1., nNight * 2.5); diffuseColor.rgb = mix(vec3(.05), vec3(.75), ring + strip * .6) + bulb * vec3(.18, .2, .23); totalEmissiveRadiance *= strip * mix(1.5, 3., dark) + bulb * dark * 9. + dark * .12; }');
    unit(M.tail, '{ float a = abs(vOP.x), bar = .45 + .55 * smoothstep(.35, .6, abs(sin(vOP.y * 105.))), back = 1. - smoothstep(.505, .51, a * .801 / uLamp.z); if (vOP.y < uLamp.w || vOP.y > uLamp.w + .36) back = 0.; if (vOP.y > uLamp.w + .36) { totalEmissiveRadiance *= uBrk * 1.3; bar = 1.; } diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6), back); totalEmissiveRadiance = totalEmissiveRadiance * bar * (1. - back) + vec3(1., .96, .88) * back * uRev * 3.; }');
    unit(M.turn, 'totalEmissiveRadiance += vec3(1., .36, .02) * (vOP.x > 0. ? uTurn.x : uTurn.y) * 4.;');
    M.grey = std({ color: '#6d7073', roughness: .5, metalness: .5 });
    const DISC = new T.CircleGeometry(.215, 32); M.spin = new T.MeshStandardMaterial({ color: '#7d8084', roughness: .5, metalness: .6, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); M.spin.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vOP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position;'); s.fragmentShader = 'varying vec3 vOP;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n float ring = length(vOP.xy) / .215; diffuseColor.rgb *= .25 + .75 * smoothstep(.75, .95, ring) + .35 * (1. - smoothstep(.15, .3, ring)) + .05 * sin(ring * 40.); diffuseColor.a *= 1. - smoothstep(.96, 1., ring);'); }; window.Air.flag(M.spin, 'AIR_DARK');
    const wheels = [], dress = kind => { const s = S.CARS[kind], lastF = s.w / 2 * s.wide[s.wide.length - 1][1], lastB = s.w / 2 * s.wide[0][1]; for (const o of [...shell.children, ...wheels.map(w => w.pivot)]) { o.traverse(m => { if (m.geometry && m.geometry !== DISC) m.geometry.dispose(); }); o.removeFromParent(); } wheels.length = 0;
    lamps.uLamp.value.set(s.top[s.top.length - 1][1] - .099, lastF, lastB, s.top[0][1] - .3); M.paint.color.set(KINDS[kind].paint); const q = S.car(s, true); for (const k in q.g) { const m = q.mesh(k, M[k]); if (k === 'glass') m.castShadow = false; shell.add(m); }
    const sides = {}, wx = s.w / 2 - .12, [zf, zr] = s.wheels; for (const m of [-1, 1]) { const w = new S.Parts(); S.wheel(w, 0, 0, 0, s.r, s.kit ? .27 : .22, m, true); sides[m] = w; }
    for (const [x, z] of [[-wx, -zf], [wx, -zf], [-wx, -zr], [wx, -zr]]) {
      const pivot = new T.Group(), spin = new T.Group(); pivot.position.set(x, s.r, z); pivot.add(spin); g.add(pivot);
      const w = sides[Math.sign(x)]; for (const k in w.g) spin.add(w.mesh(k, M[k])); const haze = new T.Mesh(DISC, M.spin); haze.position.x = Math.sign(x) * (s.kit ? .15 : .125); haze.rotation.y = Math.sign(x) * Math.PI / 2; haze.renderOrder = 2; pivot.add(haze); wheels.push({ pivot, spin, front: z < 0, r: s.r });
    } g.traverse(m => { if (m.isMesh && m.castShadow) m.customDepthMaterial = window.Hills.stiff.car; }); }; for (const k in M) M[k].defines = Object.assign({}, M[k].defines, { HILL_CAR: '' }); dress('player');
    for (const k of ['glass', 'paint', 'rim', 'chrome', 'disc']) window.Air.flag(M[k], 'AIR_DARK'); return { g, body, wheels, blurred: M.spin, tail: M.tail, dash: M.dash, lamps, dress, shell, skins: M };
  }
  class Car {
    constructor() {
      Object.assign(this, buildModel());
      this.x = this.y = this.z = this.yaw = this.vx = this.vz = this.vy = this.steer = this.speed = this.pitch = this.roll = this.slope = this.bank = 0;
      this.road = null; this.deck = false; this.hit = 0; this.kind = 'player'; this.spec = city; this.om = this.loose = this.damage = 0; this.kick = null; this.dented = false; // om: turning from a crash, loose: how far the tyres have let go
    }
    choose(kind) { if (!KINDS[kind] || kind === this.kind) return; this.kind = kind; this.spec = KINDS[kind]; this.dress(kind); this.dented = false; this.repair(); this.sync(0); }
    place(x, z, dx, dz) { this.x = x; this.z = z; this.y = this.vx = this.vz = this.vy = this.steer = this.slope = 0; this.yaw = Math.atan2(-dx, -dz); this.deck = false; this.repair(); this.sync(0); window.Traffic.moved(this); }
    // Puts the car in the left-hand lane of the nearest road, pointing the legal way.
    toRoad(x, z, minRank) {
      const n = W.nearestRoad(x, z, minRank), o = n.r.one ? 0 : n.r.hw * .45; let dx = n.dx, dz = n.dz;
      if (!n.r.one && (-Math.sin(this.yaw) * dx - Math.cos(this.yaw) * dz) < 0) { dx = -dx; dz = -dz; }
      this.place(n.x + dz * o, n.z - dx * o, dx, dz);
    }
    step(dt, inp) {
      const wet = window.Air.wet, K = this.spec; // longer braking and wider slides in the rain
      let fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), v = this.vx * fx + this.vz * fz;
      const av = Math.abs(v), rough = !this.road, brakeKey = inp.down && v > .4, revBrake = inp.up && v < -.4;
      const lim = Math.min(.6, Math.atan((wet ? .78 : 1) * K.grip * K.base / Math.max(1, v * v))), want = ((inp.left ? 1 : 0) - (inp.right ? 1 : 0)) * lim;
      this.steer += (want - this.steer) * (1 - Math.exp(-(want ? 5.5 : 9) * dt));

      let a = 0;
      if (revBrake) a = wet ? 7 : 10; else if (brakeKey) a = wet ? -K.stop / 1.5 : -K.stop;
      else if (inp.up) a = Math.min(K.go * (wet ? .84 : 1), K.power / Math.max(av, 1)) * (rough ? .6 : 1) * (1 - .35 * this.damage) * (1 - .7 * this.loose);
      else if (inp.down) a = v > -9 ? -3.8 : 0;
      if (!inp.up && !inp.down) a -= Math.sign(v) * Math.min(av / dt, .9);
      a -= Math.sign(v) * Math.min(av / dt, .12 + K.air * v * v + (rough ? 3.2 * av / (av + 6) : 0));
      if (inp.hand) a -= Math.sign(v) * Math.min(av / dt, 6.5);
      this.hill = window.Hills.slope(this.x, this.z, this.y, fx, fz); a -= (Math.sin(this.slope) + clamp(this.hill, -.14, .14)) * 9.8 * (av > .3 || inp.up || inp.down ? 1 : 0);
      this.vx += fx * a * dt; this.vz += fz * a * dt;

      const yawRate = v * Math.tan(this.steer) / K.base * (inp.hand && av > 5 ? 1.45 : 1) * (1 - this.loose);
      this.yaw += (yawRate + this.om) * dt; if (this.om) { const q = Math.abs(this.om); this.om *= Math.max(0, q - (1.1 + q * 1.3) * dt) / q; } // tyres scrub the spin away
      if (this.loose) { this.loose = Math.max(0, this.loose - dt * (Math.abs(this.om) > .6 ? .25 : 1.1)); const q = Math.hypot(this.vx, this.vz); if (q > .1) { const s = Math.max(0, q - 5.5 * this.loose * (wet ? .6 : 1) * dt) / q; this.vx *= s; this.vz *= s; } } fx = -Math.sin(this.yaw); fz = -Math.cos(this.yaw);
      const rx = -fz, rz = fx, f = this.vx * fx + this.vz * fz, l = (this.vx * rx + this.vz * rz) * Math.exp(-(inp.hand ? 2.2 : rough ? 6 : 10) * (wet ? .55 : 1) * (1 - .85 * this.loose) * dt);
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
      this.pitch += (clamp(a, -10, 7) * .0045 - this.pitch) * k; this.roll += (clamp(yawRate * v, -10, 10) * -.0065 * K.lean - this.roll) * k;
      this.braking = brakeKey || revBrake || !!inp.hand; this.hit = Math.max(0, this.hit - dt * 3);
      this.sync(dt);
    }
    // Two bodies meet at a point: momentum and spin are shared by mass, part of the speed is lost in the metal, and the sides rub. n points at this car, r from its middle to the point. o is the other body; none means a wall.
    strike(nx, nz, rx, rz, o, mu = .3) {
      const M = this.spec.mass, S = window.Shapes.CARS[this.kind], I = M * (S.L * S.L + S.w * S.w) / 12, c1 = nx * rz - nz * rx; let ux = this.vx + this.om * rz, uz = this.vz - this.om * rx, c2 = 0; if (o) { ux -= o.vx - o.w * o.rz; uz -= o.vz + o.w * o.rx; c2 = nz * o.rx - nx * o.rz; }
      const un = ux * nx + uz * nz; if (un >= 0) return 0; const e = un > -1.5 ? .05 : .08 + .2 * Math.exp(un * .12), j = -(1 + e) * un / (1 / M + c1 * c1 / I + (o ? 1 / o.m + c2 * c2 / o.I : 0));
      const tx = -nz, tz = nx, t1 = tx * rz - tz * rx, t2 = o ? tz * o.rx - tx * o.rz : 0, k = clamp(-(ux * tx + uz * tz) / (1 / M + t1 * t1 / I + (o ? 1 / o.m + t2 * t2 / o.I : 0)), -mu * j, mu * j), X = j * nx + k * tx, Z = j * nz + k * tz;
      this.vx += X / M; this.vz += Z / M; this.om = clamp(this.om + (j * c1 + k * t1) / I, -4.5, 4.5); if (o) { o.vx -= X / o.m; o.vz -= Z / o.m; o.w -= (j * c2 + k * t2) / o.I; }
      const dv = Math.hypot(X, Z) / M; if (dv > 1.2) this.crash(nx, nz, rx, rz, dv); return dv;
    }
    crash(nx, nz, rx, rz, dv) { // what a knock of dv metres a second does to the car
      this.struck = [-nx, -nz]; const h = Math.min(1, dv / 11); if (h > .15 && h > this.hit + .1 && window.UI.playing) window.Platform.vibrate(Math.round(20 + 90 * h)); this.hit = Math.max(this.hit, h);
      if (dv > 2.5) { this.loose = Math.max(this.loose, Math.min(1, (dv - 1.5) / 7)); const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); this.kick = { t: 0, p: (nx * fx + nz * fz) * -Math.min(.11, dv * .009), r: (nz * fx - nx * fz) * -Math.min(.14, dv * .012) }; this.damage = Math.min(1, this.damage + (dv - 2.5) * .035); this.dent(nx, nz, rx, rz, dv); }
    }
    dent(nx, nz, rx, rz, dv) { // pushes the sheet metal in round the point of impact; the shape is kept for the repair
      const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), cx = rx * fz - rz * fx, cz = rx * fx + rz * fz, dx = nx * fz - nz * fx, dz = nx * fx + nz * fz, deep = Math.min(.34, dv * .024), R = .34, seed = this.damage * 40; this.dented = true;
      for (const m of this.shell.children) { const g = m.geometry, k = this.skins, p = g.attributes.position, n = g.attributes.normal; if ([k.seat, k.shirt, k.skin, k.hair, k.dash].includes(m.material)) continue; const P = p.array, N = n.array, B = g.whole || (g.whole = [P.slice(), N.slice()]), b = B[0]; let any = false;
        for (let i = 0; i < P.length; i += 3) { const X = P[i] - cx, Y = (P[i + 1] - .55) * .75, Z = P[i + 2] - cz, d = X * X + Y * Y + Z * Z; if (d > 2.2) continue; const ruck = Math.sin(P[i] * 7 + seed) * Math.sin(P[i + 1] * 8 + seed * 2) * Math.sin(P[i + 2] * 6.5 + seed), w = Math.exp(-d / (2 * R)) * (.85 + .35 * ruck), q = deep * w; if (q < .003) continue; any = true; P[i] += dx * q; P[i + 1] += ruck * q * .25; P[i + 2] += dz * q;
          const ox = P[i] - b[i], oy = P[i + 1] - b[i + 1], oz = P[i + 2] - b[i + 2], l = Math.hypot(ox, oy, oz); if (l > .4) { const s = .4 / l; P[i] = b[i] + ox * s; P[i + 1] = b[i + 1] + oy * s; P[i + 2] = b[i + 2] + oz * s; }
          const s = (dx * N[i] + dz * N[i + 2]) * q / R; let a = N[i] + s * X + ruck * w * .3, c = N[i + 1] + s * Y - ruck * w * .25, e = N[i + 2] + s * Z + ruck * w * .2; const f = Math.hypot(a, c, e) || 1; N[i] = a / f; N[i + 1] = c / f; N[i + 2] = e / f; }
        if (any) { p.needsUpdate = n.needsUpdate = true; g.boundingSphere = null; } }
    }
    repair() { this.om = this.loose = this.damage = 0; this.kick = null; if (this.dented) for (const m of this.shell.children) { const g = m.geometry; if (!g.whole) continue; g.attributes.position.array.set(g.whole[0]); g.attributes.normal.array.set(g.whole[1]); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; } this.dented = false; }
    push(px, pz, off) { // separate, then remove the velocity going into the obstacle
      const d = Math.hypot(px, pz); if (d < 1e-6) return; const nx = px / d, nz = pz / d;
      this.x += px; this.z += pz; const vn = this.vx * nx + this.vz * nz;
      if (vn < -1.8) { const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), R = this.spec.radius; this.strike(nx, nz, fx * off - nx * R, fz * off - nz * R, null); return; }
      if (vn < 0) { this.struck = [-nx, -nz];
        this.vx -= nx * vn * 1.18; this.vz -= nz * vn * 1.18; const kf = Math.exp(-.012 * -vn); this.vx *= kf; this.vz *= kf; { const h = Math.min(1, -vn / 12); if (h > .15 && h > this.hit + .1 && window.UI.playing) window.Platform.vibrate(Math.round(20 + 90 * h)); this.hit = Math.max(this.hit, h); } // a knock can be felt on a phone
        const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); this.yaw += clamp((nx * fz - nz * fx) * off * Math.min(-vn, 6) * .006, -.03, .03);
      }
    }
    collide(fx, fz) {
      const onRoad = W.surface(this.x, this.z, this.y).road, high = this.deck && this.y > .5;
      const RAD = this.spec.radius, R = this.spec.reach; for (const o of [R, 0, -R]) {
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
      this.g.position.set(this.x, this.y, this.z); { const H = window.Hills, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), k = dt ? 1 - Math.exp(-14 * dt) : 1, r = this.spec.base / 2; this.lie = (this.lie || 0) + (H.tilt(this.x, this.z, this.y, -sn, -cs, r) - (this.lie || 0)) * k; this.cant = (this.cant || 0) + (H.tilt(this.x, this.z, this.y, cs, -sn, .8) - (this.cant || 0)) * k; H.seat(this.x, this.z, this.y); this.g.rotation.set(this.slope + this.lie, this.yaw, this.cant, 'YXZ'); }
      { let p = 0, r = 0; const k = this.kick; if (k) { k.t += dt; const e = Math.exp(-3.4 * k.t) * Math.cos(k.t * 12); p = k.p * e; r = k.r * e; if (k.t > 1.5) this.kick = null; } this.body.rotation.set(this.pitch + p, 0, this.roll + r); }
      for (const w of this.wheels) { w.spin.rotation.x -= this.speed * dt / w.r; if (w.front) w.pivot.rotation.y = this.steer; }
      const fast = clamp((Math.abs(this.speed) - 5) / 9, 0, 1); this.blurred.opacity = window.Effects.level > 1 ? fast * .82 : 0; this.blurred.visible = this.blurred.opacity > 0;
      const dark = window.Air.night > 0, L = this.lamps, s = this.steer; this.tail.emissiveIntensity = this.braking ? dark ? 4 : 2.6 : dark ? 2.2 : .1; L.uBrk.value = this.braking ? 1 : 0; this.dash.emissiveIntensity = dark ? 1.2 : .3; L.uRev.value = this.speed < -.3 ? 1 : 0;
      // the indicator comes on when the wheel is held over at town speed, and goes off again once it is straight
      if (Math.abs(this.speed) > .5 && Math.abs(this.speed) < 13 && Math.abs(s) > .16) { this.held = (this.held || 0) + dt; if (this.held > .25) this.sign = Math.sign(s); } else { this.held = 0; if (Math.abs(s) < .05) this.sign = 0; }
      this.blink = this.sign ? (this.blink || 0) + dt : 0; const f = this.sign && this.blink * 1.4 % 1 < .5 ? 1 : 0; L.uTurn.value.set(this.sign > 0 ? f : 0, this.sign < 0 ? f : 0);
    }
  }
  Car.stats = stats; window.Car = Car;
})();
