// The car: model, driving physics and collision response. Forward is -z at yaw 0.
(function () {
  'use strict';
  const T = THREE, W = window.World;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const BASE = 2.6, RAD = .88, CIRCLES = [1.25, 0, -1.25];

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
    const lamps = { uTurn: { value: new T.Vector2() }, uRev: { value: 0 } }, unit = (m, code) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, lamps); s.vertexShader = 'varying vec3 vOP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position;'); s.fragmentShader = 'varying vec3 vOP; uniform vec2 uTurn; uniform float uRev;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + code); }; };
    unit(M.head, '{ vec2 q = vec2(abs(vOP.x), vOP.y - .601 - .05 * (abs(vOP.x) / .774 - .5)); float d = min(length(q - vec2(.485, .008)), length(q - vec2(.6, .008))), bulb = 1. - smoothstep(.026, .032, d), ring = smoothstep(.03, .034, d) * (1. - smoothstep(.038, .043, d)), strip = smoothstep(-.047, -.044, q.y) * (1. - smoothstep(-.037, -.034, q.y)); float dark = min(1., nNight * 2.5); diffuseColor.rgb = mix(vec3(.05), vec3(.75), ring + strip * .6) + bulb * vec3(.18, .2, .23); totalEmissiveRadiance *= strip * mix(1.5, 3., dark) + bulb * dark * 9. + dark * .12; }');
    unit(M.tail, '{ float a = abs(vOP.x), bar = .45 + .55 * smoothstep(.35, .6, abs(sin(vOP.y * 105.))), back = 1. - smoothstep(.505, .51, a); if (vOP.y < .6) back = 0.; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6), back); totalEmissiveRadiance = totalEmissiveRadiance * bar * (1. - back) + vec3(1., .96, .88) * back * uRev * 3.; }');
    unit(M.turn, 'totalEmissiveRadiance += vec3(1., .36, .02) * (vOP.x > 0. ? uTurn.x : uTurn.y) * 4.;');
    const q = S.car(S.CARS.player, true); for (const k in q.g) { const m = q.mesh(k, M[k]); if (k === 'glass') m.castShadow = false; shell.add(m); }
    const DISC = new T.CircleGeometry(.215, 32); M.spin = new T.MeshStandardMaterial({ color: '#7d8084', roughness: .5, metalness: .6, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); M.spin.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vOP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position;'); s.fragmentShader = 'varying vec3 vOP;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n float ring = length(vOP.xy) / .215; diffuseColor.rgb *= .25 + .75 * smoothstep(.75, .95, ring) + .35 * (1. - smoothstep(.15, .3, ring)) + .05 * sin(ring * 40.); diffuseColor.a *= 1. - smoothstep(.96, 1., ring);'); }; window.Air.flag(M.spin, 'AIR_DARK');
    const wheels = [], sides = {}; for (const m of [-1, 1]) { const w = new S.Parts(); S.wheel(w, 0, 0, 0, .33, .22, m, true); sides[m] = w; }
    for (const [x, z] of [[-.77, -1.3], [.77, -1.3], [-.77, 1.3], [.77, 1.3]]) {
      const pivot = new T.Group(), spin = new T.Group(); pivot.position.set(x, .33, z); pivot.add(spin); g.add(pivot);
      const w = sides[Math.sign(x)]; for (const k in w.g) spin.add(w.mesh(k, M[k])); const haze = new T.Mesh(DISC, M.spin); haze.position.x = Math.sign(x) * .125; haze.rotation.y = Math.sign(x) * Math.PI / 2; haze.renderOrder = 2; pivot.add(haze); wheels.push({ pivot, spin, front: z < 0 });
    }
    for (const k of ['glass', 'paint', 'rim', 'chrome', 'disc']) window.Air.flag(M[k], 'AIR_DARK'); return { g, body, wheels, blurred: M.spin, tail: M.tail, dash: M.dash, lamps };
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
      this.hill = window.Hills.slope(this.x, this.z, this.y, fx, fz); a -= (Math.sin(this.slope) + clamp(this.hill, -.14, .14)) * 9.8 * (av > .3 || inp.up || inp.down ? 1 : 0);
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
      if (vn < 0) { this.struck = [-nx, -nz];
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
      const fast = clamp((Math.abs(this.speed) - 5) / 9, 0, 1); this.blurred.opacity = window.Effects.level > 1 ? fast * .82 : 0; this.blurred.visible = this.blurred.opacity > 0;
      const dark = window.Air.night > 0, L = this.lamps, s = this.steer; this.tail.emissiveIntensity = this.braking ? dark ? 8 : 3 : dark ? 2.2 : .1; this.dash.emissiveIntensity = dark ? 1.2 : .3; L.uRev.value = this.speed < -.3 ? 1 : 0;
      // the indicator comes on when the wheel is held over at town speed, and goes off again once it is straight
      if (Math.abs(this.speed) > .5 && Math.abs(this.speed) < 13 && Math.abs(s) > .16) { this.held = (this.held || 0) + dt; if (this.held > .25) this.sign = Math.sign(s); } else { this.held = 0; if (Math.abs(s) < .05) this.sign = 0; }
      this.blink = this.sign ? (this.blink || 0) + dt : 0; const f = this.sign && this.blink * 1.4 % 1 < .5 ? 1 : 0; L.uTurn.value.set(this.sign > 0 ? f : 0, this.sign < 0 ? f : 0);
    }
  }
  window.Car = Car;
})();
