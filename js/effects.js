// Camera effects: bloom, motion blur, colour grading, and the quality levels that switch them.
// The scene is drawn in true brightness into a picture off screen; bloom comes from its bright parts, and one last pass puts everything on screen.
(function () {
  'use strict';
  const T = THREE, A = window.Air, LEVELS = 5, X = window.Effects = { names: ['low', 'medium', 'high'], level: window.MOBILE ? 0 : 2, chosen: -1 };
  // from: how bright something must be to glow. cool / warm: tint of the dark and bright parts.
  const LOOK = {
    day: { from: 1.7, glow: .05, cool: [.985, 1, 1.02], warm: [1.02, 1.005, .975], sat: 1.1, con: 1.05, edge: .16 },
    evening: { from: 1.3, glow: .1, cool: [.97, .985, 1.05], warm: [1.03, 1, .96], sat: 1.08, con: 1.05, edge: .22 },
    night: { from: 1.35, glow: .15, cool: [.95, 1, 1.07], warm: [1.02, 1, .97], sat: 1.06, con: 1.03, edge: .26 }
  };
  let renderer, scene, rt, mips = [], quad, stage, flat, first, down, up, last, seen = null, can = true;
  const V = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', size = new T.Vector2(), pass = (uniforms, f, o) => new T.ShaderMaterial(Object.assign({ uniforms, vertexShader: V, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false }, o));

  X.init = function (r, s) {
    renderer = r; scene = s; can = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'); if (!can) X.level = 0;
    stage = new T.Scene(); flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; stage.add(quad);
    const tex = () => ({ t: { value: null }, px: { value: new T.Vector2() } });
    // the four corners are weighed by darkness, so one glittering pixel does not flash
    first = pass(Object.assign(tex(), { from: { value: 1 } }), 'uniform sampler2D t; uniform vec2 px; uniform float from; varying vec2 u; vec4 g(vec2 o){ vec3 c = min(texture2D(t, u + o * px).rgb, vec3(24.)); if (!(c.r + c.g + c.b >= 0.)) c = vec3(0.); float m = max(c.r, max(c.g, c.b)); c *= smoothstep(from * .7, from * 1.6, m); return vec4(c, 1.) / (1. + m); } void main(){ vec4 s = g(vec2(-1.)) + g(vec2(1.)) + g(vec2(-1., 1.)) + g(vec2(1., -1.)); gl_FragColor = vec4(s.rgb / s.a, 1.); }');
    down = pass(tex(), 'uniform sampler2D t; uniform vec2 px; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(t, u).rgb * .5 + (texture2D(t, u + px).rgb + texture2D(t, u - px).rgb + texture2D(t, u + vec2(px.x, -px.y)).rgb + texture2D(t, u + vec2(-px.x, px.y)).rgb) * .125, 1.); }');
    up = pass(tex(), 'uniform sampler2D t; uniform vec2 px; varying vec2 u; void main(){ vec2 a = px, b = vec2(px.x, -px.y); vec3 c = texture2D(t, u).rgb * 4. + (texture2D(t, u + vec2(a.x, 0.)).rgb + texture2D(t, u - vec2(a.x, 0.)).rgb + texture2D(t, u + vec2(0., a.y)).rgb + texture2D(t, u - vec2(0., a.y)).rgb) * 2. + texture2D(t, u + a).rgb + texture2D(t, u - a).rgb + texture2D(t, u + b).rgb + texture2D(t, u - b).rgb; gl_FragColor = vec4(c / 16., 1.); }', { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true });
    last = pass({ t: { value: null }, tB: { value: null }, tD: { value: null }, glow: { value: 0 }, cool: { value: new T.Vector3() }, warm: { value: new T.Vector3() }, sat: { value: 1 }, con: { value: 1 }, edge: { value: 0 }, seed: { value: 0 }, inv: { value: new T.Matrix4() }, was: { value: new T.Matrix4() }, move: { value: new T.Vector3() }, eyeY: { value: 1 }, amount: { value: 0 }, car: { value: new T.Vector4() } }, `
      uniform sampler2D t, tB, tD; uniform float glow, sat, con, edge, seed, eyeY, amount; uniform vec3 cool, warm, move; uniform mat4 inv, was; uniform vec4 car; varying vec2 u;
      float h(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    #ifdef BLUR
      vec3 at(vec2 q){ vec4 p = inv * vec4(vec3(q, texture2D(tD, q).r) * 2. - 1., 1.); vec3 r = p.xyz / p.w; if (r.y < 0. && eyeY > 0.) r *= min(1., eyeY / -r.y); return r; } // from the camera; the ground is not in the depth picture, so it is worked out
      float mine(vec3 r){ vec3 d = r - car.xyz; float s = sin(car.w), c = cos(car.w); vec2 q = abs(vec2(d.x * c - d.z * s, d.x * s + d.z * c)); return q.x < 1.15 && q.y < 2.45 && d.y > .04 && d.y < 1.9 ? 1. : 0.; } // the player's own car stays sharp
    #endif
      void main(){ vec3 c = texture2D(t, u).rgb;
    #ifdef BLUR
        vec3 r = at(u); if (amount > 0. && mine(r) < .5) { vec4 q = was * vec4(r + move, 1.); if (q.w > .05) { vec2 v = (u - (q.xy / q.w * .5 + .5)) * amount; float l = length(v); v *= min(1., .03 / max(l, 1e-5)); if (l > .0006) { float n = 1., j = h(gl_FragCoord.xy) - .5; for (int i = 0; i < 8; i++) { vec2 p = clamp(u + v * ((float(i) + .5 + j) / 8. - .5), 0., 1.); float w = 1. - mine(at(p)); c += texture2D(t, p).rgb * w; n += w; } c /= n; } } }
    #endif
        c += texture2D(tB, u).rgb * glow; vec2 e = u - .5; c *= 1. - edge * smoothstep(.12, .62, dot(e, e) * 1.25);
        gl_FragColor = vec4(max(c, 0.), 1.);
        #include <tonemapping_fragment>
        c = gl_FragColor.rgb; float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, sat), 0.) * mix(cool, warm, smoothstep(.02, .55, l)); c = pow(c / .18, vec3(con)) * .18; gl_FragColor = vec4(min(c, 1.), 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (h(gl_FragCoord.xy + seed) - .5) / 255.; // hides steps in the night sky
      }`, { toneMapped: true });
    X.set(X.level);
  };
  function fit() {
    renderer.getDrawingBufferSize(size); const w = size.x, h = size.y; if (rt && rt.width === w && rt.height === h) return; free();
    rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: window.MOBILE ? 2 : 4 }); rt.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
    for (let i = 0; i < LEVELS; i++) mips.push(new T.WebGLRenderTarget(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1), { type: T.HalfFloatType, depthBuffer: false }));
  }
  function free() { if (!rt) return; rt.depthTexture.dispose(); rt.dispose(); for (const m of mips) m.dispose(); rt = null; mips = []; seen = null; }
  X.set = function (l) { X.level = can ? l : 0; window.Rain.mirror = X.level > 0; window.Rain.size = X.level > 1 ? .5 : .32; const b = X.level === 2; if (!!last.defines.BLUR !== b) { if (b) last.defines.BLUR = 1; else delete last.defines.BLUR; last.needsUpdate = true; } if (!X.level) free(); };
  X.lower = function () { if (X.chosen >= 0 || X.level === 0) return false; X.set(X.level - 1); return true; }; // only when the player has not picked a level
  X.choose = function (q) { X.chosen = q; X.set(q < 0 ? window.MOBILE ? 0 : 2 : q); }; // -1: automatic
  function run(m, from, to) { quad.material = m; if (from) { m.uniforms.t.value = from.texture; m.uniforms.px.value.set(1 / from.width, 1 / from.height); } renderer.setRenderTarget(to); renderer.render(stage, flat); }

  // Before driving starts: prepare every shader the city can need, hidden things included, and send the pictures to the graphics card. Otherwise each costs a pause the first time it comes into view.
  X.warm = function (camera) {
    const t0 = performance.now(), before = renderer.info.programs.length; if (X.level) { fit(); renderer.setRenderTarget(rt); } renderer.compile(scene, camera); renderer.setRenderTarget(null); const t1 = performance.now(), done = new Set();
    if (!window.MOBILE) scene.traverse(o => { for (const m of [o.material].flat()) if (m) for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'alphaMap']) { const t = m[k]; if (t && t.image && !t.isRenderTargetTexture && !done.has(t)) { done.add(t); renderer.initTexture(t); } } }); // phones load pictures as they come, to save memory
    X.warmed = { programs: renderer.info.programs.length - before, ms: Math.round(t1 - t0), textures: done.size, textureMs: Math.round(performance.now() - t1) };
  };

  const now = new T.Matrix4(), turn = new T.Matrix4();
  X.draw = function (camera, car, dt) {
    if (!X.level) { renderer.render(scene, camera); X.calls = renderer.info.render.calls; return; }
    fit(); renderer.setRenderTarget(rt); renderer.render(scene, camera); X.calls = renderer.info.render.calls;
    const k = LOOK[A.time], n = last.uniforms, clear = renderer.autoClear; renderer.autoClear = false; first.uniforms.from.value = A.wet && A.time === 'day' ? 1.3 : k.from;
    run(first, rt, mips[0]); for (let i = 1; i < LEVELS; i++) run(down, mips[i - 1], mips[i]); for (let i = LEVELS - 1; i > 0; i--) run(up, mips[i], mips[i - 1]);
    n.t.value = rt.texture; n.tB.value = mips[0].texture; n.glow.value = k.glow; n.cool.value.set(...k.cool); n.warm.value.set(...k.warm); n.sat.value = k.sat * (A.wet ? .94 : 1); n.con.value = k.con; n.edge.value = k.edge; n.seed.value = (n.seed.value + 5.588) % 64;
    if (X.level === 2) { // where each point was on screen a moment ago, for a shutter open 1/80 s
      const p = camera.position; turn.copy(camera.matrixWorldInverse).setPosition(0, 0, 0); now.multiplyMatrices(camera.projectionMatrix, turn); n.tD.value = rt.depthTexture; n.inv.value.copy(now).invert(); n.eyeY.value = p.y; n.car.value.set(car.x - p.x, car.y - p.y, car.z - p.z, car.yaw);
      const far = !seen || seen.p.distanceTo(p) > 6; n.amount.value = far || dt <= 0 ? 0 : Math.min(1.5, .0125 / dt); if (!far) { n.was.value.copy(seen.m); n.move.value.subVectors(p, seen.p); } seen = seen || { m: new T.Matrix4(), p: new T.Vector3() }; seen.m.copy(now); seen.p.copy(p); X.blur = n.amount.value;
    }
    run(last, null, null); renderer.autoClear = clear;
  };
})();