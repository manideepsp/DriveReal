// Camera effects: bloom, motion blur, colour grading, and the quality levels that switch them.
// The scene is drawn in true brightness into a picture off screen; bloom comes from its bright parts, and one last pass puts everything on screen.
(function () {
  'use strict';
  const T = THREE, A = window.Air, LEVELS = 5, BEAMS = 7, LAMPS = 20, BOXES = 12, X = window.Effects = { names: ['low', 'medium', 'high'], level: window.MOBILE ? 0 : 2, chosen: -1 };
  // One look for each time of day, dry and wet. from: how bright something must be to glow. white: white balance. expo: exposure. con, sat: contrast and colour strength.
  // dark, light: tint of shadows and highlights. leaf: how far pure greens go towards olive. key: the brightness the eye settles on, give: how far it may go down and up. edge: darker corners. low: exposure on low quality, which has no grade.
  const LOOK = {
    day: { from: 1.7, glow: .05, white: [1.035, 1, .955], expo: 1.2, con: 1.2, sat: 1.06, dark: [-.004, .001, .008], light: [.014, .006, -.014], leaf: .55, key: 0.13, give: [.8, 1.25], edge: .15, low: 1.12, grain: .012 },
    'day wet': { from: 1.3, glow: .07, white: [.965, 1, 1.035], expo: 1.2, con: 1.16, sat: .84, dark: [-.006, .002, .012], light: [-.004, .002, .006], leaf: .5, key: 0.0917, give: [.8, 1.25], edge: .2, low: 1.12, grain: .014 },
    evening: { from: 1.3, glow: .1, white: [1.04, 1, .93], expo: 1.08, con: 1.22, sat: 1.02, dark: [-.014, .004, .016], light: [.022, .006, -.026], leaf: .85, key: 0.0642, give: [.8, 1.25], edge: .22, low: 1.02, grain: .016 },
    'evening wet': { from: 1.25, glow: .11, white: [.95, 1, 1.05], expo: 1.244, con: 1.18, sat: .88, dark: [-.012, .002, .018], light: [.012, .004, -.008], leaf: .55, key: 0.0527, give: [.8, 1.25], edge: .24, low: 1.02, grain: .018 },
    night: { from: 1.35, glow: .14, white: [1.02, 1, .97], expo: 0.924, con: 1.24, sat: .98, dark: [-.008, .001, .018], light: [.018, .005, -.02], leaf: .95, key: 0.0301, give: [.7, 1.25], edge: .3, low: .66, grain: .022 },
    'night wet': { from: 1.3, glow: .16, white: [.985, 1, 1.02], expo: 0.99, con: 1.24, sat: .92, dark: [-.01, .002, .02], light: [.014, .004, -.014], leaf: .95, key: 0.0264, give: [.7, 1.25], edge: .3, low: .66, grain: .022 }
  };  let renderer, scene, rt, mips = [], quad, stage, flat, first, down, up, last, air, soft, fog = [], speed, tile, around, vel = [], eye, seenLight = [], lookNow = '', seen = null, can = true;
  const V = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', size = new T.Vector2(), pass = (uniforms, f, o) => new T.ShaderMaterial(Object.assign({ uniforms, vertexShader: V, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false }, o));

  X.init = function (r, s) {
    renderer = r; scene = s; X.weak = Device.weak; if (X.weak) X.level = 0; can = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'); if (!can) X.level = 0;
    stage = new T.Scene(); flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; stage.add(quad);
    const tex = () => ({ t: { value: null }, px: { value: new T.Vector2() } });
    // the four corners are weighed by darkness, so one glittering pixel does not flash
    first = pass(Object.assign(tex(), { from: { value: 1 } }), 'uniform sampler2D t; uniform vec2 px; uniform float from; varying vec2 u; vec4 g(vec2 o){ vec3 c = min(texture2D(t, u + o * px).rgb, vec3(24.)); if (!(c.r + c.g + c.b >= 0.)) c = vec3(0.); float m = max(c.r, max(c.g, c.b)); c *= smoothstep(from * .7, from * 1.6, m); return vec4(c, 1.) / (1. + m); } void main(){ vec4 s = g(vec2(-1.)) + g(vec2(1.)) + g(vec2(-1., 1.)) + g(vec2(1., -1.)); gl_FragColor = vec4(s.rgb / s.a, 1.); }');
    down = pass(tex(), 'uniform sampler2D t; uniform vec2 px; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(t, u).rgb * .5 + (texture2D(t, u + px).rgb + texture2D(t, u - px).rgb + texture2D(t, u + vec2(px.x, -px.y)).rgb + texture2D(t, u + vec2(-px.x, px.y)).rgb) * .125, 1.); }');
    up = pass(tex(), 'uniform sampler2D t; uniform vec2 px; varying vec2 u; void main(){ vec2 a = px, b = vec2(px.x, -px.y); vec3 c = texture2D(t, u).rgb * 4. + (texture2D(t, u + vec2(a.x, 0.)).rgb + texture2D(t, u - vec2(a.x, 0.)).rgb + texture2D(t, u + vec2(0., a.y)).rgb + texture2D(t, u - vec2(0., a.y)).rgb) * 2. + texture2D(t, u + a).rgb + texture2D(t, u - a).rgb + texture2D(t, u + b).rgb + texture2D(t, u - b).rgb; gl_FragColor = vec4(c / 16., 1.); }', { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true });
    // Light in the air: walks along the line of sight and adds up what the sun, the street lamps and the headlights send into the dust or rain there. a: distance of what is seen, for smoothing without crossing edges.
    const arr = (n = BEAMS) => { const a = []; for (let i = 0; i < n; i++) a.push(new T.Vector4()); return a; }, AT = 'vec3 at(vec2 q){ vec4 p = inv * vec4(vec3(q, texture2D(tD, q).r) * 2. - 1., 1.); return p.xyz / p.w; } // from the camera\n';
    air = pass({ tD: { value: null }, inv: { value: new T.Matrix4() }, eye: { value: new T.Vector3() }, eyeY: { value: 1 }, base: { value: 0 }, sm: { value: null }, smM: { value: new T.Matrix4() }, sun: { value: new T.Vector3() }, sunC: { value: new T.Vector3() }, lampC: { value: 0 }, beamC: { value: 0 }, nMap: A.u.nMap, nBox: A.u.nBox, hp: { value: arr() }, hd: { value: arr() }, lp: { value: arr(LAMPS) }, lc: { value: arr(LAMPS) }, coneC: { value: 0 } }, `
      #include <packing>
      uniform sampler2D tD, sm, nMap; uniform mat4 inv, smM; uniform vec3 eye, sun, sunC; uniform float eyeY, base, lampC, beamC; uniform float coneC; uniform vec4 lp[${LAMPS}], lc[${LAMPS}]; uniform vec4 nBox, hp[${BEAMS}], hd[${BEAMS}]; varying vec2 u;
      ${AT}
      void main(){ vec3 r = at(u); float L = length(r), far = min(L, 110.), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), t0 = 0., s = 0.; vec3 d = r / max(L, .01), sum = vec3(0.);
        for (int i = 0; i < STEPS; i++) { float t1 = far * pow(float(i + 1) / float(STEPS), 1.5), dt = t1 - t0, t = t0 + dt * j; t0 = t1; vec3 w = eye + d * t; float h = w.y - base, thick = exp(-max(h, 0.) * .05) * dt;
          if (sunC.r > 0.) { vec3 q = (smM * vec4(w, 1.)).xyz; vec2 e = abs(q.xy - .5); s += thick * (max(e.x, e.y) > .495 || q.z > 1. ? 1. : step(q.z - .0008, unpackRGBAToDepth(textureLod(sm, q.xy, 0.)))); }
          if (lampC > 0. && h > -1.) { vec3 l = texture2D(nMap, (w.xz - nBox.xy) * nBox.zw).rgb; sum += l * l * lampC * dt * exp(-max(h, 0.) * .28); } // faint haze over lit streets
          if (beamC > 0.) for (int b = 0; b < ${BEAMS}; b++) { if (hp[b].w <= 0.) continue; vec3 p = w - hp[b].xyz; float f = dot(p.xz, hd[b].xy); if (f < 0. || f > 45.) continue; float a = (p.x * hd[b].y - p.z * hd[b].x) / (f + 1.5), v = (p.y + f * .012) / (f + 1.5), to = max(0., -dot(d.xz, hd[b].xy)); sum += vec3(1., .93, .8) * hp[b].w * beamC * dt * exp(-a * a * 12. - v * v * 110.) * smoothstep(0., .8, f) * (1. - f / 45.) / (1. + f * f * .012) * (.5 + 2. * to * to * to * to); } }
        // cones under the nearest lamps, summed exactly along the line of sight, so they need no steps and have no grain
        if (coneC > 0.) for (int i = 0; i < ${LAMPS}; i++) { if (lc[i].w <= 0.) continue; vec3 v = lp[i].xyz - eye; float b = dot(v, d), q = clamp(b, 0., L); vec3 c = d * q - v; float g = length(c); if (g > lp[i].w) continue; float a = sqrt(max(dot(v, v) - b * b, .06)), down = -c.y / max(g, .05), fall = 1. - g / lp[i].w; sum += lc[i].rgb * lc[i].w * coneC * (atan((L - b) / a) + atan(b / a)) / a * smoothstep(.28, .8, down + .5 * exp(-g * g * 6.)) * fall * fall; }
        if (sunC.r > 0.) { float c = dot(d, sun), ph = .036 / pow(1.3 - 1.095 * c, 1.5); s += min(max(L - far, 0.), 700.) * (L > 3000. ? .1 : .3) * exp(-max(eye.y - base + d.y * 200., 0.) * .012); sum += sunC * ph * s; }
        gl_FragColor = vec4(min(max(sum, 0.), 8.), min(L, 4000.)); }`, { defines: { STEPS: 18 } });
    soft = pass(tex(), 'uniform sampler2D t; uniform vec2 px; varying vec2 u; void main(){ vec4 c = texture2D(t, u); vec3 s = vec3(0.); float n = 0.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec4 q = texture2D(t, u + vec2(x, y) * px); float w = exp(-abs(q.a - c.a) / (.3 + c.a * .06)) * (1.15 - .13 * float(x * x + y * y)); s += q.rgb * w; n += w; } gl_FragColor = vec4(s / n, c.a); }');
    // Speed on the screen of every point, at half size. Vehicles are boxes with a movement of their own: bx place from the camera and heading, bs half width, half length, height, bm movement in this frame.
    speed = pass({ tD: { value: null }, inv: { value: new T.Matrix4() }, was: { value: new T.Matrix4() }, move: { value: new T.Vector3() }, eyeY: { value: 1 }, amount: { value: 0 }, nb: { value: 0 }, bx: { value: arr(BOXES) }, bs: { value: arr(BOXES) }, bm: { value: arr(BOXES) } }, `
      uniform sampler2D tD; uniform mat4 inv, was; uniform vec3 move; uniform float eyeY, amount; uniform int nb; uniform vec4 bx[${BOXES}], bs[${BOXES}], bm[${BOXES}]; varying vec2 u;
      ${AT}
      void main(){ vec3 r = at(u), m = move; float L = length(r); if (L < 90.) for (int i = 0; i < nb; i++) { vec3 d = r - bx[i].xyz; if (d.y < .04 || d.y > bs[i].z) continue; float s = sin(bx[i].w), c = cos(bx[i].w); if (abs(d.x * c - d.z * s) < bs[i].x && abs(d.x * s + d.z * c) < bs[i].y) { m -= bm[i].xyz; break; } }
        vec4 q = was * vec4(r + m, 1.); vec2 v = q.w > .05 ? (u - (q.xy / q.w * .5 + .5)) * amount : vec2(0.); gl_FragColor = vec4(v * min(1., .035 / max(length(v), 1e-6)), 0., min(L, 4000.)); }`);
    tile = pass(tex(), 'uniform sampler2D t; uniform vec2 px; varying vec2 u; void main(){ vec2 b = vec2(0.); float l = 0.; for (int y = 0; y < 6; y++) for (int x = 0; x < 6; x++) { vec2 v = texture2D(t, u + (vec2(x, y) - 2.5) * 2. * px).xy; float k = dot(v, v); if (k > l) { l = k; b = v; } } gl_FragColor = vec4(b, 0., 1.); }');
    around = pass(tex(), 'uniform sampler2D t; uniform vec2 px; varying vec2 u; void main(){ vec2 b = vec2(0.); float l = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 v = texture2D(t, u + vec2(x, y) * px).xy; float k = dot(v, v); if (k > l) { l = k; b = v; } } gl_FragColor = vec4(b, 0., 1.); }');
    // The eye: average brightness of the picture (r, as a logarithm) and the exposure that follows from it (g), in one pixel that moves slowly to its new value
    eye = pass({ t: { value: null }, tO: { value: null }, k: { value: 1 }, key: { value: .2 }, give: { value: new T.Vector2(1, 1) }, sh: { value: 0 } }, 'uniform sampler2D t, tO; uniform float k, key, sh; uniform vec2 give; varying vec2 u; void main(){ float s = 0., n = 0.; for (int y = 0; y < 12; y++) for (int x = 0; x < 16; x++) { vec2 p = (vec2(x, y) + .5 + .4 * vec2(sin(sh + float(y)), cos(sh + float(x)))) / vec2(16., 12.); float w = 1.2 - length(p - vec2(.5, .45)); s += log(clamp(dot(texture2D(t, p).rgb, vec3(.2126, .7152, .0722)), .004, 4.)) * w; n += w; } s /= n; float o = texture2D(tO, vec2(.5)).r; if (k < 1.) s = mix(o, s, k); gl_FragColor = vec4(s, clamp(pow(key / exp(s), .4), give.x, give.y), 0., 1.); }');
    { const o = { type: T.FloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }; if (!r.extensions.has('EXT_color_buffer_float')) o.type = T.HalfFloatType; seenLight = [new T.WebGLRenderTarget(1, 1, o), new T.WebGLRenderTarget(1, 1, o)]; }
    last = pass({ drops: { value: 0 }, time: A.u.nTime, tV: { value: null }, vpx: { value: new T.Vector2(1, 1) }, vol: { value: 0 }, t: { value: null }, tB: { value: null }, tD: { value: null }, glow: { value: 0 }, tE: { value: null }, white: { value: new T.Vector3() }, dark: { value: new T.Vector3() }, light: { value: new T.Vector3() }, expo: { value: 1 }, leaf: { value: 0 }, grain: { value: 0 }, sat: { value: 1 }, con: { value: 1 }, edge: { value: 0 }, seed: { value: 0 }, inv: { value: new T.Matrix4() }, eyeY: { value: 1 }, amount: { value: 0 }, tM: { value: null }, tN: { value: null }, res: { value: new T.Vector2() }, tpx: { value: new T.Vector2() } }, `
      uniform sampler2D t, tB, tD; uniform float glow, sat, con, edge, seed, eyeY, amount; uniform vec3 white, dark, light; uniform float expo, leaf, grain; uniform sampler2D tE; uniform mat4 inv; uniform vec2 res, tpx; uniform sampler2D tM, tN; varying vec2 u; uniform sampler2D tV; uniform vec2 vpx; uniform float vol, drops, time;
      ${AT}
      // raindrops on the camera: each shows the view behind it upside down, as a small ball of water does. xy: how far to look aside, z: shine at the rim
      vec4 hs(vec3 p){ vec4 q = fract(vec4(p.xyx, p.z) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
      vec3 lens(float n, float seed, float share){ vec2 g = vec2(u.x * res.x / res.y, u.y) * n, i = floor(g); float a = hs(vec3(i, seed)).x, tt = time * (.1 + .12 * a) + a * 9., l = fract(tt); vec4 r = hs(vec3(i, seed + 3. + floor(tt))); if (r.x > share * drops) return vec3(0.);
        vec2 d = g - i - .5 - (r.yz - .5) * .46; d.y += l * l * .2 * r.w; d.x += sin(d.y * 9. + a * 6.) * .012; d.y *= .84; float R = (.09 + .15 * r.w) * smoothstep(0., .03, l) * (1. - l * l * l); vec2 q = d / max(R, 1e-3); float e = length(q), m = 1. - smoothstep(.78, 1., e); return vec3(-q * (.35 + .65 * e * e) * m * vec2(res.y / res.x, 1.) * R / n * 3.4, m * (q.y * .22 * e - .3 * smoothstep(.6, 1., e))); }
      float h(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
      void main(){ vec3 ln = drops > 0. ? lens(6., 1., .34) + lens(13., 5., .3) + lens(27., 9., .22) : vec3(0.); vec2 seenAt = clamp(u + ln.xy, 0., 1.);
      #define u seenAt
        vec3 c = texture2D(t, u).rgb;
    #ifdef BLUR
        // sm: speeds and distance at this point; tN: the largest speed near here. Lengths are in pixels, half of the smear lies on each side
        if (amount > 0.) { float j = h(gl_FragCoord.xy) - .5; vec2 vn = texture2D(tN, u + (h(gl_FragCoord.yx + 7.) - .5) * tpx * .6).xy; if (length(vn * res) > 1.2) { vec4 X = texture2D(tM, u); float lx = max(length(X.xy * res) * .5, .4), n = 1. / lx; c *= n;
          for (int i = 0; i < 12; i++) { float k = (float(i) + .5 + j) / 12. - .5; vec2 p = clamp(u + vn * k, 0., 1.); vec4 Y = texture2D(tM, p); float d = length(vn * k * res), ly = max(length(Y.xy * res) * .5, .4), ext = .4 + .04 * min(X.a, Y.a), front = clamp(1. - (Y.a - X.a) / ext, 0., 1.), back = clamp(1. - (X.a - Y.a) / ext, 0., 1.);
            float w = front * clamp(1. - d / ly, 0., 1.) + back * clamp(1. - d / lx, 0., 1.) + (1. - smoothstep(.95 * lx, 1.05 * lx, d)) * (1. - smoothstep(.95 * ly, 1.05 * ly, d)) * 2.; c += texture2D(t, p).rgb * w; n += w; } c /= n; } }
    #endif
        if (vol > 0.) { float L = length(at(u)), n = 1e-7; vec3 a = vec3(0.); vec2 g = u * vpx - .5, i0 = floor(g), fr = g - i0; for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1); vec4 q = textureLod(tV, (i0 + o + .5) / vpx, 0.); float w = mix(1. - fr.x, fr.x, o.x) * mix(1. - fr.y, fr.y, o.y) * exp(-abs(q.a - min(L, 4000.)) / (.3 + L * .06)) + 1e-4; a += q.rgb * w; n += w; } c += a / n; } // light in the air, brought up to full size without crossing edges
        c += texture2D(tB, u).rgb * glow; vec2 e = u - .5; c *= (1. - edge * smoothstep(.12, .62, dot(e, e) * 1.25)) * (1. + ln.z);
        vec3 v = c * white; float leafy = clamp((v.g - max(v.r, v.b)) / max(v.g, .001), 0., 1.) * leaf; v = vec3(v.r + v.g * leafy * .34, v.g * (1. - leafy * .2), v.b + v.g * leafy * .1);
        gl_FragColor = vec4(max(v, 0.) * expo * texture2D(tE, vec2(.5)).g, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        c = gl_FragColor.rgb; vec3 k = clamp(c, 0., 1.); c = mix(k, mix(k * k * (3. - 2. * k), k, .35), (con - 1.) * 3.); // contrast: an S curve, which never cuts off the ends
        float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat); c += dark * (1. - smoothstep(0., .5, l)) + light * smoothstep(.45, .95, l);
        c += (h(gl_FragCoord.xy + seed) + h(gl_FragCoord.yx * 1.37 + seed * 1.7 + 31.) - 1.) * grain * (1. - .75 * l) * smoothstep(0., .06, l + .02) + (h(gl_FragCoord.xy + seed) - .5) / 255.;
        gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
      }`, { toneMapped: true });    X.set(X.level);
  };
  function fit() {
    renderer.getDrawingBufferSize(size); const w = size.x, h = size.y; if (rt && rt.width === w && rt.height === h) return; free();
    rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: window.MOBILE ? 2 : 4 }); rt.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
    if (X.level === 2) { const o = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }, a = w + 1 >> 1, b = h + 1 >> 1; vel = [new T.WebGLRenderTarget(a, b, o), new T.WebGLRenderTarget(Math.ceil(a / 12), Math.ceil(b / 12), o), new T.WebGLRenderTarget(Math.ceil(a / 12), Math.ceil(b / 12), o)]; }
    for (let i = 0; i < LEVELS; i++) mips.push(new T.WebGLRenderTarget(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1), { type: T.HalfFloatType, depthBuffer: false })); const q = X.level > 1 ? 3 : 4; for (let i = 0; i < 2; i++) fog.push(new T.WebGLRenderTarget(Math.ceil(w / q), Math.ceil(h / q), { type: T.HalfFloatType, depthBuffer: false }));
  }
  function free() { if (!rt) return; rt.depthTexture.dispose(); rt.dispose(); for (const m of mips.concat(fog, vel)) m.dispose(); rt = null; mips = []; fog = []; vel = []; seen = null; }
  X.set = function (l) { X.level = can ? l : 0; window.Rain.mirror = X.level > 0; window.Rain.size = X.level > 1 ? .5 : .32; const b = X.level === 2; if (!!last.defines.BLUR !== b) { if (b) last.defines.BLUR = 1; else delete last.defines.BLUR; last.needsUpdate = true; } const st = X.level === 2 ? 18 : 10; if (air.defines.STEPS !== st) { air.defines.STEPS = st; air.needsUpdate = true; free(); } if (!X.level) free(); };
  X.lower = function () { if (X.chosen >= 0 || X.level === 0) return false; X.set(X.level - 1); return true; }; // only when the player has not picked a level
  const top = () => window.MOBILE || X.weak ? 0 : 2; X.raise = function () { if (X.chosen >= 0 || !can || X.level >= top()) return false; X.set(X.level + 1); return true; };
  X.choose = function (q) { X.chosen = q; X.set(q < 0 ? top() : q); }; // -1: automatic
  function run(m, from, to) { quad.material = m; if (from) { m.uniforms.t.value = from.texture; if (m.uniforms.px) m.uniforms.px.value.set(1 / from.width, 1 / from.height); } renderer.setRenderTarget(to); renderer.render(stage, flat); }

  // Before driving starts: prepare every shader the city can need, hidden things included, and send the pictures to the graphics card. Otherwise each costs a pause the first time it comes into view.
  // The driver finishes a shader only when something is drawn with it, with a pause of up to half a second. So one thing of each kind is drawn here, in a picture of a few points that nobody sees.
  async function firstDraws(camera, rest) {
    const kinds = new Map(), all = []; window.World.everything(); scene.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine) || !o.geometry) return; all.push([o, o.layers.mask]); for (const m of [o.material].flat()) { const p = renderer.properties.get(m).currentProgram; if (!p) continue; const k = p.id + (o.isInstancedMesh ? 'i' : o.isMesh ? 'm' : 'l') + Object.keys(o.geometry.attributes).join(), n = o.isInstancedMesh ? o.instanceMatrix.count : o.geometry.attributes.position.count / 50, b = kinds.get(k); if (!b || n < b[1]) kinds.set(k, [o, n]); } }); // the smallest of each kind
    const o = { type: T.HalfFloatType }, a = new T.WebGLRenderTarget(32, 18, Object.assign({ samples: X.level ? (window.MOBILE ? 2 : 4) : 0 }, o)), b = new T.WebGLRenderTarget(32, 18, o), auto = renderer.shadowMap.autoUpdate, M = window.Rain.mirror, pick = [...new Set([...kinds.values()].map(v => v[0]))]; renderer.shadowMap.autoUpdate = false; for (const q of all) q[0].layers.mask = 0;
    for (let i = 0; i < pick.length; i += 6) { const l = pick.slice(i, i + 6), was = l.map(q => [q.frustumCulled, q.visible, q.count]); for (const q of l) { q.layers.mask = 1; q.frustumCulled = false; q.visible = true; if (q.isInstancedMesh) q.count = Math.max(1, Math.min(q.count, 1)); if (q.pieces) q.sample = true; } for (const t of X.level ? [a, b] : [null]) { renderer.setRenderTarget(t); renderer.render(scene, camera); } l.forEach((q, k) => { q.layers.mask = 0; [q.frustumCulled, q.visible] = was[k]; if (q.isInstancedMesh) q.count = was[k][2]; if (q.pieces) q.sample = false; }); await rest(1); }
    for (const q of all) q[0].layers.mask = q[1]; renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = auto; a.dispose(); b.dispose(); window.World.lod(camera.position.x, camera.position.z); return pick.length;
  }
  // Building the city leaves hundreds of megabytes of used-up lists. The browser clears them some seconds later, with a pause of up to 0.7 s, in the middle of the first drive. A few long lists, made and dropped, make it do so now. Not on phones, where memory is short.
  async function tidy(rest) {
    if (!window.WeakRef || window.MOBILE) return -1; const mark = new WeakRef({}), used = () => performance.memory ? performance.memory.usedJSHeapSize : 0, full = used(); await rest(5); for (let i = 1; i <= 24; i++) { new Array(2e6).fill(i + .5); await rest(15); if (!mark.deref() || used() < full * .8) return i; } return 0;
  }
  X.warm = async function (camera) { // in small helpings with pauses, so that the loading screen keeps moving
    const t0 = performance.now(), before = renderer.info.programs.length, rest = ms => new Promise(r => setTimeout(r, ms));
    if (X.level) { fit(); renderer.setRenderTarget(rt); } window.World.everything(); renderer.compile(scene, camera); renderer.setRenderTarget(null); window.World.lod(camera.position.x, camera.position.z); const t1 = performance.now(), list = renderer.info.programs.slice();
    while (performance.now() - t1 < 30000 && !list.every(p => p.isReady())) await rest(150); // the graphics driver prepares them beside the page
    const t2 = performance.now(), pics = new Set(); let t = t2;
    if (!window.MOBILE) scene.traverse(o => { for (const m of [o.material].flat()) if (m) for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'alphaMap']) { const p = m[k]; if (p && p.image && !p.isRenderTargetTexture) pics.add(p); } }); // phones load pictures as they come, to save memory
    for (const p of pics) { renderer.initTexture(p); if (performance.now() - t > 30) { await rest(20); t = performance.now(); } }
    const t3 = performance.now(), firsts = await firstDraws(camera, rest), t4 = performance.now(), tidied = await tidy(rest);
    X.warmed = { firsts, firstMs: Math.round(t4 - t3), tidied, tidyMs: Math.round(performance.now() - t4), programs: list.length - before, ms: Math.round(t1 - t0), readyMs: Math.round(t2 - t1), textures: pics.size, textureMs: Math.round(performance.now() - t2) };
  };
  // How much light the air holds. sun: per metre in sunlight; lamp and beam: per metre in the light of a lamp
  const AIR = { day: { sun: .0016, lamp: 0, beam: 0 }, evening: { sun: .008, lamp: .0008, beam: .02, cone: .03 }, night: { sun: 0, lamp: .0012, beam: .024, cone: .048 } }; X.air = AIR; X.volume = true;
  let pick = [], pt = 0; // the nearest lamps, looked up every few frames; those at the edge of the choice fade, so none pops in
  function nearLamps(p) {
    const a = A.lampAt, P = a.position.array, C = a.color.array, v = air.uniforms, D = i => Math.hypot(P[i * 3] - p.x, P[i * 3 + 1] - p.y, P[i * 3 + 2] - p.z);
    if (--pt <= 0) { pt = 8; const l = []; for (let i = 0; i < A.lampCount; i++) if (Math.abs(P[i * 3] - p.x) < 100 && Math.abs(P[i * 3 + 2] - p.z) < 100) l.push([D(i), i]); l.sort((x, y) => x[0] - y[0]); pick = l.slice(0, LAMPS).map(x => x[1]); pick.edge = l.length > LAMPS ? Math.min(100, l[LAMPS][0]) : 100; }
    for (let k = 0; k < LAMPS; k++) { const i = pick[k], q = v.lc.value[k]; if (i === undefined) { q.w = 0; continue; } const big = a.size.array[i] > 2; v.lp.value[k].set(P[i * 3], P[i * 3 + 1] + window.Hills.up(P[i * 3], P[i * 3 + 2], P[i * 3 + 1]), P[i * 3 + 2], big ? 10 : 5); q.set(C[i * 3], C[i * 3 + 1], C[i * 3 + 2], (big ? 1 : .4) * Math.min(1, Math.max(0, (pick.edge - D(i)) / (pick.edge * .3)))); }
  }
  function volume(p, car, n) {
    const k = AIR[A.time], v = air.uniforms, wet = !!A.wet, sm = A.sun.shadow.map, sun = !wet && k.sun > 0 && sm ? k.sun : 0, dark = A.night > 0; n.vol.value = X.volume && (sun || dark) ? 1 : 0; if (!n.vol.value) return;
    v.tD.value = rt.depthTexture; v.inv.value.copy(n.inv.value); v.eye.value.copy(p); v.eyeY.value = p.y; v.base.value = car.y + window.Hills.up(car.x, car.z, car.y); v.sm.value = sm && sm.texture; v.smM.value.copy(A.sun.shadow.matrix); v.sun.value.copy(A.sun.position).sub(A.sun.target.position).normalize(); const c = A.sun.color, s = sun * A.sun.intensity; v.sunC.value.set(c.r * s, c.g * s, c.b * s);
    const m = wet ? 1.6 : 1; v.lampC.value = dark ? (k.lamp || .0004) * m : 0; v.beamC.value = dark ? (k.beam || .008) * m : 0; v.coneC.value = dark ? (k.cone || .006) * m : 0; if (dark) nearLamps(p); const c0 = A.u.nCar.value, d0 = A.u.nDir.value; const up = (x, y, z) => y + window.Hills.up(x, z, y); v.hp.value[0].set(c0.x, up(c0.x, c0.y, c0.z), c0.z, c0.w); v.hd.value[0].set(d0.x, d0.y, 0, 0); const near = A.beams.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < BEAMS; i++) { const b = dark && window.Traffic.level ? near[i - 1] : null; if (b) { v.hp.value[i].set(b[1], up(b[1], b[2], b[3]), b[3], b[6] * Math.min(1, (80 - b[0]) / 20)); v.hd.value[i].set(b[4], b[5], 0, 0); } else v.hp.value[i].w = 0; }
    run(air, null, fog[0]); run(soft, fog[0], fog[1]); n.tV.value = fog[1].texture; n.vpx.value.set(fog[1].width, fog[1].height);
  }

  const TALL = { bikeA: 1.95, bikeB: 1.95, bikeC: 1.95, auto: 2, van: 2.3, bus: 3.3 };
  function speeds(p, car, dt, n) { // how far everything moved on the screen since the last picture
    const v = speed.uniforms; v.tD.value = rt.depthTexture; v.inv.value.copy(n.inv.value); v.eyeY.value = p.y; v.amount.value = n.amount.value; v.was.value.copy(seen.m); v.move.value.subVectors(p, seen.p); v.move.value.y += window.Hills.base - seen.base; let k = 0;
    const box = (x, y, z, yaw, w, l, h, mx, my, mz) => { v.bx.value[k].set(x - p.x, y + window.Hills.up(x, z, y) - p.y, z - p.z, yaw); v.bs.value[k].set(w, l, h, 0); v.bm.value[k++].set(mx, my, mz, 0); }; box(car.x, car.y, car.z, car.yaw, 1.15, 2.45, 1.9, car.x - seen.c.x, car.y - seen.c.y, car.z - seen.c.z);
    if (window.Traffic.level) { const l = []; for (const o of window.Traffic.vehicles) { if (!o.seen) continue; const d = Math.hypot(o.seen[0] - p.x, o.seen[2] - p.z); if (d < 70) l.push([d, o]); } l.sort((a, b) => a[0] - b[0]); for (const [, o] of l) { if (k >= BOXES) break; const a = o.seen, m = Math.hypot(a[0] - a[4], a[2] - a[6]) < 3 ? 1 : 0; box(a[0], a[1], a[2], a[3], Math.max(.55, o.k.w / 2 + .15), o.k.hl + .15, TALL[o.k.k] || 1.9, (a[0] - a[4]) * m, (a[1] - a[5]) * m, (a[2] - a[6]) * m); } }
    v.nb.value = k; run(speed, null, vel[0]); run(tile, vel[0], vel[1]); run(around, vel[1], vel[2]); n.tM.value = vel[0].texture; n.tN.value = vel[2].texture; n.res.value.set(rt.width, rt.height); n.tpx.value.set(1 / vel[2].width, 1 / vel[2].height);
  }

  const now = new T.Matrix4(), turn = new T.Matrix4();
  X.draw = function (camera, car, dt) {
    renderer.toneMappingExposure = A.expo * (X.level ? 1 : LOOK[A.time + (A.wet ? ' wet' : '')].low); if (!X.level) { renderer.render(scene, camera); X.calls = renderer.info.render.calls; return; }
    fit(); renderer.setRenderTarget(rt); renderer.render(scene, camera); X.calls = renderer.info.render.calls;
    const name = A.time + (A.wet ? ' wet' : ''), k = LOOK[name], n = last.uniforms, clear = renderer.autoClear; renderer.autoClear = false; first.uniforms.from.value = k.from;
    run(first, rt, mips[0]); for (let i = 1; i < LEVELS; i++) run(down, mips[i - 1], mips[i]); for (let i = LEVELS - 1; i > 0; i--) run(up, mips[i], mips[i - 1]);
    n.t.value = rt.texture; n.tB.value = mips[0].texture; n.glow.value = k.glow; for (const q of ['white', 'dark', 'light']) n[q].value.set(...k[q]); for (const q of ['expo', 'leaf', 'grain', 'sat', 'con', 'edge']) n[q].value = k[q];
    { const e = eye.uniforms, cut = lookNow !== name || !seen || seen.p.distanceTo(camera.position) > 6; lookNow = name; e.tO.value = seenLight[0].texture; e.k.value = cut ? 1 : dt > 0 ? 1 - Math.exp(-dt * 1.3) : 1e-6; e.key.value = k.key; e.give.value.set(...k.give); e.sh.value = (e.sh.value + .7) % 62.8; run(eye, rt, seenLight[1]); seenLight.reverse(); n.tE.value = seenLight[0].texture; X.eye = seenLight[0]; } n.seed.value = (n.seed.value + 5.588) % 64;
    { const p = camera.position; turn.copy(camera.matrixWorldInverse).setPosition(0, 0, 0); now.multiplyMatrices(camera.projectionMatrix, turn); n.tD.value = rt.depthTexture; n.inv.value.copy(now).invert(); n.eyeY.value = p.y; volume(p, car, n); }
    if (X.level < 2) { seen = seen || { m: new T.Matrix4(), p: new T.Vector3(), c: new T.Vector3() }; seen.p.copy(camera.position); seen.base = window.Hills.base; }
    if (X.level === 2) { // where each point was on screen a moment ago, for a shutter open 1/80 s
      const p = camera.position;
      const far = !seen || seen.p.distanceTo(p) > 6; n.amount.value = far || dt <= 0 ? 0 : Math.min(1.5, .0125 / dt); if (n.amount.value > 0) speeds(p, car, dt, n); seen = seen || { m: new T.Matrix4(), p: new T.Vector3(), c: new T.Vector3() }; seen.m.copy(now); seen.p.copy(p); seen.base = window.Hills.base; seen.c.copy(car); X.blur = n.amount.value;
    }
    n.drops.value = A.wet ? window.Rain.lens * (1 - window.Rain.cover) : 0; n.res.value.set(rt.width, rt.height); run(last, null, null); renderer.autoClear = clear;
  };
})();