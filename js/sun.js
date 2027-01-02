// Where the sun stands over HITEC City at any minute, and the sky that goes with it.
// The sky blends four photographs (data/sky.js), turned so that the sun in the photo is where the real one is. The disc of the sun and the moon are drawn by the shader, so shadows, sky and lens flare always agree.
(function () {
  'use strict';
  const T = THREE, LAT = 17.446 * Math.PI / 180, LON = 78.384, RAD = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const X = window.Sun = { hour: 14, pace: window.MANUAL_LOOP ? 0 : 30, dir: new T.Vector3(), up: 0, day: window.MANUAL_LOOP ? Date.UTC(2027, 0, 2) : 0, step };
  if (!X.day) { const n = new Date(Date.now() + 5.5 * 36e5); X.day = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()); } // today's date in India

  // Direction to the sun for an hour of Indian Standard Time; x east, y up, z south. Good to about a hundredth of a degree.
  X.at = function (hour, out) {
    const n = (X.day + (hour - 5.5) * 36e5) / 864e5 - 10957.5, g = (357.529 + .98560028 * n) * RAD, L = (280.459 + .98564736 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, tilt = (23.439 - 3.6e-7 * n) * RAD;
    const ra = Math.atan2(Math.cos(tilt) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(tilt) * Math.sin(L)), H = ((18.697374558 + 24.06570982441908 * n) % 24 * 15 + LON) * RAD - ra;
    return out.set(-Math.cos(dec) * Math.sin(H), Math.sin(dec) * Math.sin(LAT) + Math.cos(dec) * Math.cos(H) * Math.cos(LAT), -(Math.sin(dec) * Math.cos(LAT) - Math.cos(dec) * Math.cos(H) * Math.sin(LAT))).normalize();
  };
  const v = new T.Vector3(), up = h => Math.asin(X.at(h, v).y) / RAD;
  X.when = function (deg, from, to) { for (let h = from; h < to; h += 1 / 60) if ((up(h) - deg) * (up(h + 1 / 60) - deg) <= 0) return h; return (from + to) / 2; }; // the hour at which the sun stands that high
  // Hours behind the names in the settings
  X.preset = { dawn: () => X.when(9, 5, 9), noon: () => X.when(0, 5, 9) / 2 + X.when(0, 15, 20) / 2, day: () => 14, evening: () => X.when(12.5, 14, 20), night: () => 21 };
  X.set = h => { X.hour = (h % 24 + 24) % 24; X.at(X.hour, X.dir); X.up = Math.asin(X.dir.y) / RAD; };
  X.text = () => { const m = Math.floor(X.hour * 60); return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  // How much of each look: day, low sun (morning and evening), night
  X.mix = function () { const e = X.up, night = 1 - step(-13, -2, e), day = step(14, 32, e); return { day, evening: 1 - night - day, night }; };

  // ------------------------------------------------------------------ the sky
  const u = X.u = { sun: { value: new T.Vector3(0, 1, 0) }, moon: { value: new T.Vector3(0, 1, 0) }, haze: { value: new T.Color() }, top: { value: new T.Color() }, low: { value: new T.Color() }, glow: { value: new T.Vector3() }, tD: { value: null }, tL: { value: null }, tN: { value: null }, tR: { value: null }, part: { value: new T.Vector4() }, bright: { value: new T.Vector4() }, tint: { value: new T.Vector3(1, 1, 1) }, photo: { value: 0 }, cover: { value: 0 }, disc: { value: new T.Vector3() }, seenMoon: { value: 0 }, bare: { value: 0 } };
  const mat = new T.ShaderMaterial({ side: T.DoubleSide, depthWrite: false, uniforms: u, toneMapped: true,
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 sun, moon, haze, top, low, glow, tint, disc; uniform vec4 part, bright; uniform sampler2D tD, tL, tN, tR; uniform float photo, cover, seenMoon, bare; varying vec3 d;
      float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
      vec3 pic(sampler2D t, vec2 q){ vec3 c = textureLod(t, q, 0.).rgb; return pow(c, vec3(2.2)) * 4.; }
      void main(){ float open = 1. - cover; vec3 v = normalize(d); float e = max(v.y, 0.), s = max(dot(v, sun), 0.); vec3 c = mix(haze, top, 1. - exp(-e * 3.4));
        if (photo > 0.) { vec2 q = vec2((atan(v.z, v.x) - atan(sun.z, sun.x)) / 6.2831853, clamp(1. - asin(e) / 1.5707963, .0005, .9995)); vec3 p = vec3(0.);
          if (part.x > 0.) p += pic(tD, q) * part.x * bright.x; if (part.y > 0.) p += pic(tL, q) * part.y * bright.y; if (part.z > 0.) p += pic(tN, q) * part.z * bright.z; if (part.w > 0.) p += pic(tR, q) * part.w * bright.w * tint;
          p = p / (1. + max(p.r, max(p.g, p.b)) * .32) * (1. - .5 * pow(s, 9.) * open); /* the photo is burnt out round its sun: darker there, so that the disc stands out */ c = mix(p, haze, exp(-e * 15.) * .88); } // far houses melt into the haze, and so does the foot of the sky
        c += glow * pow(s, 14.) * .05 * open;
        if (bare < .5) { float a = acos(min(dot(v, sun), 1.)); c += disc * (smoothstep(.0135, .0105, a) * 60. + exp(-a * 60.) * 1.1 + exp(-a * 13.) * .1) * smoothstep(-.012, .004, v.y);
          float m = acos(clamp(dot(v, moon), -1., 1.)); if (seenMoon > 0. && m < .4) { vec3 x = normalize(cross(vec3(0., 1., 0.), moon)), y = cross(moon, x); vec2 f = vec2(dot(v, x), dot(v, y)) / .0125; float seas = smoothstep(.42, .66, noise(f * 1.7 + 4.) * .65 + noise(f * 4.3) * .35); c += vec3(.95, .97, 1.) * seenMoon * (smoothstep(1.03, .93, length(f)) * (1.5 - .75 * seas) + exp(-m * 26.) * .1); } }
        gl_FragColor = vec4(mix(c, low, smoothstep(0., .06, -v.y)), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const ball = new T.SphereGeometry(50, 32, 20), dome = X.dome = new T.Mesh(ball, mat); dome.frustumCulled = false; dome.renderOrder = 9999; // after everything solid, so only the open sky is worked out
  const load = async k => { const im = new Image(); im.src = window.SKY[k]; await im.decode(); let pic = im; if (window.MOBILE) { pic = document.createElement('canvas'); pic.width = 2048; pic.height = 512; pic.getContext('2d').drawImage(im, 0, 0, 2048, 512); } const t = new T.Texture(pic); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; return t; };
  X.ready = (async () => { try { const l = await Promise.all(['day', 'low', 'night', 'rain'].map(load)); u.tD.value = l[0]; u.tL.value = l[1]; u.tN.value = l[2]; u.tR.value = l[3]; u.photo.value = 1; X.pictures = l; delete window.SKY; } catch (e) { /* the plain sky stays */ } })();

  // ------------------------------------------------------------------ light from the sky: a small blurred copy, made anew when the sun has moved on
  let cube, cam, box, pm, env = null, was = null;
  X.light = function (renderer, key, low, top) {
    if (was && Math.abs(was.up - X.up) < 1.2 && was.key === key && Math.abs(was.x - X.dir.x) + Math.abs(was.z - X.dir.z) < .06) return env.texture; was = { up: X.up, key, x: X.dir.x, z: X.dir.z };
    if (!cube) { cube = new T.WebGLCubeRenderTarget(window.MOBILE ? 128 : 256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); cam = new T.CubeCamera(.1, 100, cube); box = new T.Scene(); const m = new T.Mesh(ball, mat); m.frustumCulled = false; box.add(m); pm = new T.PMREMGenerator(renderer); }
    const l = u.low.value.clone(), t = u.top.value.clone(); u.low.value.copy(low); u.top.value.copy(top); u.bare.value = 1; window.Hills.lift(0); cam.update(renderer, box); env = pm.fromCubemap(cube.texture, env); window.Hills.lift(1); u.bare.value = 0; u.low.value.copy(l); u.top.value.copy(t); X.baked = (X.baked || 0) + 1; return env.texture;
  };
  X.set(14);
})();
