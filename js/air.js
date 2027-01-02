// Time of day: sky, sun or moon, haze, street lamps, lit windows and signs, and the lights of the vehicles.
// All street lamps are painted once into one map seen from above; every lit material reads it, so thousands of lamps cost one texture lookup.
(function () {
  'use strict';
  const T = THREE, X = window.Air = { tick: 0, time: 'day', night: 0, wet: 0, mix: { day: 1, evening: 0, night: 0 }, names: { dawn: 'morning', noon: 'noon', day: 'afternoon', evening: 'evening', night: 'night' } }, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const white = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); white.needsUpdate = true;
  const U = X.u = { nCity: { value: white }, nCityA: { value: new T.Vector3() }, nCityS: { value: new T.Vector3() }, nCityD: { value: new T.Vector3(0, 1, 0) }, nNight: { value: 0 }, nMap: { value: white }, nBox: { value: new T.Vector4(0, 0, 1, 1) }, nCar: { value: new T.Vector4(0, -99, 0, 0) }, nDir: { value: new T.Vector4(0, 1, 0, 0) }, nWet: { value: 0 }, nTime: { value: 0 }, nMir: { value: white }, nMirM: { value: new T.Matrix4() }, nMirOn: { value: 0 }, nBrk: { value: 0 }, nSkyT: { value: new T.Color() }, nSkyB: { value: new T.Color() }, nMirY: { value: 0 }, nMirLake: { value: 0 }, nCab: { value: new T.Vector4(0, 0, 1, 0) }, nCabA: { value: new T.Vector3() }, nCabB: { value: new T.Vector3() }, nCabC: { value: new T.Vector3() }, nCabT: { value: 0 }, nCabOn: { value: 0 }, nShore: { value: white }, nShoreBox: { value: new T.Vector4(0, 0, 1, 16) } }; Object.assign(U, window.Hills.u);

  // ------------------------------------------------------------------ what every lit material learns
  const C = T.ShaderChunk; if (window.LITE) C.common = '#define L_NOISE\n#define L_SHADOW\n#define L_ENV\n' + C.common;
  C.shadowmap_pars_vertex += '\n#ifdef STANDARD\nvarying vec3 vNW; varying float vLift;\n#endif\n';
  C.shadowmap_vertex += '\n#ifdef STANDARD\n{ vec4 nw = vec4(transformed, 1.);\n#ifdef USE_BATCHING\nnw = batchingMatrix * nw;\n#endif\n#ifdef USE_INSTANCING\nnw = instanceMatrix * nw;\n#endif\nvNW = (modelMatrix * nw).xyz; vLift = lift; }\n#endif\n';
  C.shadowmap_pars_fragment += `
#ifdef STANDARD
  varying vec3 vNW; uniform float nNight, nWet, nTime; uniform sampler2D nMap; uniform vec4 nBox, nCar, nDir; uniform sampler2D nMir; uniform mat4 nMirM; uniform float nMirOn, nBrk, nMirY, nMirLake; varying float vLift; uniform vec4 nCab; uniform vec3 nCabA, nCabB, nCabC; uniform float nCabT, nCabOn;
  vec3 cabLight(float s) { s = fract(s) * 3.; return s < 1. ? mix(nCabA, nCabB, smoothstep(.65, 1., s)) : s < 2. ? mix(nCabB, nCabC, smoothstep(.65, 1., s - 1.)) : mix(nCabC, nCabA, smoothstep(.65, 1., s - 2.)); } // the programmed lights of the cable bridge

  uniform sampler2D nNoise;
#ifdef AIR_WATER
  uniform sampler2D nShore; uniform vec4 nShoreBox;
#endif
  float ah(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float ae(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ah(i), ah(i + vec2(1., 0.)), f.x), mix(ah(i + vec2(0., 1.)), ah(i + 1.), f.x), f.y); } // exact: puddles must match particles.js
#ifdef L_NOISE
  float an(vec2 p){ return texture2D(nNoise, p / 256.).r; }
#else
  float an(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ah(i), ah(i + vec2(1., 0.)), f.x), mix(ah(i + vec2(0., 1.)), ah(i + 1.), f.x), f.y); }
#endif
  vec2 rings(vec2 p){ vec2 i = floor(p), f = fract(p) - .5; float r = ah(i), t = fract(nTime * 1.3 + r); vec2 o = vec2(ah(i + 3.7), ah(i + 8.3)) * .5 - .25; f -= o; float d = length(f), w = sin((d - t * .42) * 44.) * smoothstep(.07, .0, abs(d - t * .42)) * (1. - t); return d > .001 ? f / d * w : vec2(0.); } // raindrop rings spreading on water
#ifdef AIR_WATER
  float bed(vec2 p){ float d = texture2D(nShore, (p - nShoreBox.xy) * nShoreBox.z).r * nShoreBox.w; return .06 + 2.8 * (1. - exp(-d * .13)) + (an(p * .5) - .5) * .5 * smoothstep(.5, 5., d); } // depth of the lake
  float web(vec2 p){ vec2 q = p + vec2(an(p * .7 + nTime * .23), an(p * .7 + 9. - nTime * .19)) * 1.5; float a = 1. - abs(an(q * 1.3 + nTime * .17) * 2. - 1.), b = 1. - abs(an(q * 1.9 + 17. - nTime * .21) * 2. - 1.); a *= b; return a * a * a; } // light gathered by the waves, in moving lines
#endif
#ifndef L_ENV
  // The real city in anything shiny: the reflected ray walks over a map with the height and tone of every building. Returns colour and how much of the sky it hides
  uniform sampler2D nCity; uniform vec3 nCityA, nCityS, nCityD;
  vec4 cityRay(vec3 p, vec3 r, float rough){
    float left = 1., t = 1.6 + .5 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), flat_ = max(length(r.xz), 1e-3), tg = r.y < -1e-3 ? p.y / -r.y : 1e5; vec3 sum = vec3(0.);
    for (int i = 0; i < 24; i++) { if (left < .02 || t > tg) break; float s = t * .2; vec3 q = p + r * t; vec3 m = textureLod(nCity, (q.xz - nBox.xy) * nBox.zw, clamp(log2(s * flat_ / 3.) - .6 + rough * 3., 0., 6.)).rgb; float H = m.r * m.r * 180., soft = .2 + s * abs(r.y) * .5 + rough * t * .7, a = smoothstep(-soft, soft, H - q.y) * smoothstep(.04, .12, m.r);
      if (a > 0.) { float near = (1. - smoothstep(30., 110., t)) * (1. - smoothstep(.1, .4, rough)), fl = fract(q.y / 3.6), pane = step(.42, fl) * step(.25, fract((q.x + q.z) * .31)); vec3 c = m.g * mix(vec3(.82, .95, 1.1), vec3(1.1, 1., .84), m.b) * (nCityA + nCityS * max(0., -dot(r.xz / flat_, nCityD.xz))) * mix(.8, mix(1., .5, pane), near);
        if (nNight > 0.) c += vec3(1., .76, .46) * nNight * mix(.14, pane * step(.6, ah(floor(vec2((q.x + q.z) * .31, q.y / 3.6)))) * .7, near); sum += c * a * left; left *= 1. - a; }
      t *= 1.21; }
    float land = smoothstep(rough * .25 + .012, -rough * .25 - .012, r.y); sum += (nCityA * .8 + nCityS * .3 * nCityD.y) * vec3(.13, .125, .115) * land * left; left *= 1. - land; return vec4(sum, 1. - left); }
#endif
  // a room seen through a lit pane: p is the place on the pane, d the view direction in room lengths with z going in, r a number of its own
  vec3 room(vec2 p, vec3 d, float r, float office, vec3 lc){
    d = mix(d, vec3(.001), vec3(lessThan(abs(d), vec3(.001)))); vec3 t = (step(0., d) - vec3(p, 0.)) / d; float m = min(t.x, min(t.y, t.z)); vec3 h = vec3(p, 0.) + d * m, wall = mix(vec3(.92, .84, .7), mix(vec3(.6, .74, .7), vec3(.78, .66, .62), step(.5, fract(r * 17.))), step(.45, fract(r * 7.3))) * (1. - .25 * office), c; float lamp = 0.;
    if (m == t.y) { c = d.y > 0. ? vec3(.95) : vec3(.34, .27, .21); if (d.y > 0.) lamp = office > .5 ? step(abs(h.x - .5), .3) * step(abs(fract(h.z * 2.) - .5), .07) : 1. - smoothstep(.05, .09, length(h.xz - .5)); }
    else if (m == t.z) { c = wall; float f = fract(r * 31.), top = office > .5 ? .34 : .3 + .3 * step(.6, f); if (h.y < top && abs(h.x - .2 - f * .6) < .22 + .2 * office) c = mix(vec3(.3, .2, .13), vec3(.2, .22, .26), office); else if (abs(h.x - .85 + f * .6) < .1 && abs(h.y - .62) < .1) c = mix(vec3(.25, .4, .5), vec3(.7, .3, .2), f); }
    else c = wall * .82;
    vec3 q = h - vec3(.5, .97, .5); return c * lc * (.2 + .5 / (.4 + dot(q, q) * 2.4)) + lc * lamp * 3.;
  }
  vec3 curtain(vec3 base, vec2 p, float r, vec3 lc){ float w = .1 + .55 * fract(r * 29.), a = step(p.x, w * .5) + step(1. - w * .5, p.x); return mix(base, lc * mix(vec3(.75, .5, .36), vec3(.6, .62, .45), step(.5, fract(r * 11.))) * (.34 + .12 * sin(p.x * 75.)), min(a, 1.) * step(fract(r * 13.7), .6)); }
  vec3 roomLight(float r){ return r < .5 ? vec3(1., .56, .25) : r < .78 ? vec3(1., .74, .46) : r < .93 ? vec3(.7, .85, 1.) : vec3(.35, .5, 1.); }
#endif
`;
  // The sun uses two shadow maps: light 0 carries the wide one, light 1 (which gives no light) the sharp one round the car.
  C.shadowmap_pars_fragment += `
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHTS == 2 && NUM_DIR_LIGHT_SHADOWS == 2
  #define SUN_PAIR
  float sharpSun(vec3 q, vec2 slope){ // soft where the caster is far from the surface, crisp where it touches
    const float PX = ${window.MOBILE ? '1. / 1024.' : '1. / 2048.'}; float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, z = q.z + directionalLightShadows[1].shadowBias, r = 1.5, lit = 0.;
  #if ${window.MOBILE ? 0 : 1}
    float sum = 0., n = 0.; for (int i = 0; i < 8; i++) { float f = sqrt((float(i) + .5) / 8.) * 30., t = float(i) * 2.39996 + a; vec2 o = vec2(cos(t), sin(t)) * f * PX; float d = unpackRGBAToDepth(textureLod(directionalShadowMap[1], q.xy + o, 0.)); if (d < z + dot(o, slope) - f * 1e-6) { sum += d; n++; } }
    if (n < .5) return 1.; r = clamp((z - sum / n) * /*NEAR*/ * .02, 1.3, 38.);
    const int TAPS = 16;
  #else
    const int TAPS = 5;
  #endif
    for (int i = 0; i < TAPS; i++) { float f = sqrt((float(i) + .5) / float(TAPS)) * r, t = float(i) * 2.39996 + a; vec2 o = vec2(cos(t), sin(t)) * f * PX; lit += step(z + dot(o, slope) - f * 2e-6, unpackRGBAToDepth(textureLod(directionalShadowMap[1], q.xy + o, 0.))); }
    return lit / float(TAPS);
  }
  float wideSun(){ // the wide map: the same rule on a coarser map, fading out at the rim
    vec3 q = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w; vec2 rim = abs(q.xy - .5) * 2.; float m = max(rim.x, rim.y); if (m > .99 || q.z > 1.) return 1.;
    float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, z = q.z + directionalLightShadows[0].shadowBias, lit = 0., r = 1.6; vec2 px = 1. / directionalLightShadows[0].shadowMapSize;
  #if ${window.MOBILE ? 0 : 1}
    float sum = 0., n = 0.; for (int i = 0; i < 6; i++) { float t = float(i) * 2.39996 + a, f = sqrt((float(i) + .5) / 6.) * 6., d = unpackRGBAToDepth(textureLod(directionalShadowMap[0], q.xy + vec2(cos(t), sin(t)) * f * px, 0.)); if (d < z - f * 4e-5) { sum += d; n++; } }
    if (n < .5) return 1.; r = clamp((z - sum / n) * /*FAR*/ * .02, 1.4, 8.);
  #endif
    for (int i = 0; i < 12; i++) { float t = float(i) * 2.39996 + a, f = sqrt((float(i) + .5) / 12.) * r; lit += step(z - max(f - 1.6, 0.) * 4e-5, unpackRGBAToDepth(textureLod(directionalShadowMap[0], q.xy + vec2(cos(t), sin(t)) * f * px, 0.))); }
    return mix(1., lit / 12., 1. - smoothstep(.82, .99, m));
  }
#ifdef L_SHADOW
  float sunShadow(float facing){ if (facing <= 0.) return 1.; vec3 q = vDirectionalShadowCoord[1].xyz; vec2 rim = abs(q.xy - .5) * 2.; float lit = 0.; if (max(rim.x, rim.y) < .96 && q.z < 1.) { float z = q.z + directionalLightShadows[1].shadowBias; for (int i = 0; i < 4; i++) { vec2 o = (vec2(i & 1, i >> 1) - .5) * 1.4 / 1024.; lit += step(z, unpackRGBAToDepth(textureLod(directionalShadowMap[1], q.xy + o, 0.))); } return lit * .25; }
    q = vDirectionalShadowCoord[0].xyz; rim = abs(q.xy - .5) * 2.; float m = max(rim.x, rim.y); if (m > .99 || q.z > 1.) return 1.; float z = q.z + directionalLightShadows[0].shadowBias; for (int i = 0; i < 2; i++) lit += step(z, unpackRGBAToDepth(textureLod(directionalShadowMap[0], q.xy + (float(i) - .5) * 1.4 / 1024., 0.))); return mix(1., lit * .5, 1. - smoothstep(.82, .99, m)); }
#else
  float sunShadow(float facing){
    vec3 q = vDirectionalShadowCoord[1].xyz / vDirectionalShadowCoord[1].w, dx = dFdx(q), dy = dFdy(q); float det = dx.x * dy.y - dx.y * dy.x; vec2 slope = abs(det) < 1e-14 ? vec2(0.) : clamp(vec2(dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z) / det, -.3, .3); if (facing <= 0.) return 1.; // turned away from the sun, so it gets no direct light anyway
    vec2 rim = abs(q.xy - .5) * 2.; float k = q.z < 1. ? 1. - smoothstep(.8, .97, max(rim.x, rim.y)) : 0., far = 1.;
    if (k < 1.) far = wideSun();
    return k > 0. ? mix(far, sharpSun(q, slope), k) : far;
  }
#endif
#endif
`;
  { const s = C.lights_fragment_begin, a = s.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = s.indexOf('#if ( NUM_RECT_AREA_LIGHTS', a); C.lights_fragment_begin = s.slice(0, a) + '#ifdef SUN_PAIR\n getDirectionalLightInfo(directionalLights[0], directLight); if (receiveShadow) { directLight.color *= sunShadow(dot(geometryNormal, directLight.direction)); } RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);\n#else\n' + s.slice(a, b) + '#endif\n' + s.slice(b); }
  C.envmap_physical_pars_fragment = '#ifdef L_ENV\n#ifdef USE_ENVMAP\nuniform vec3 nSkyT, nSkyB; vec3 lSky(vec3 n){ vec3 w = inverseTransformDirection(n, viewMatrix); return mix(nSkyB, nSkyT, w.y * .5 + .5) * envMapIntensity; }\nvec3 getIBLIrradiance(const in vec3 normal){ return PI * lSky(normal); }\nvec3 getIBLRadiance(const in vec3 viewDir, const in vec3 normal, const in float roughness){ vec3 q = reflect(-viewDir, normal); if (roughness > .4) return lSky(q); return textureCubeUV(envMap, envMapRotation * inverseTransformDirection(q, viewMatrix), roughness).rgb * envMapIntensity; }\n#endif\n#else\n' + C.envmap_physical_pars_fragment + '\n#endif\n';
  { const n = 256, a = new Uint8Array(n * n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 255; const q = U.nNoise = { value: new T.DataTexture(a, n, n) }; q.value.wrapS = q.value.wrapT = T.RepeatWrapping; q.value.magFilter = T.LinearFilter; q.value.minFilter = T.LinearMipmapLinearFilter; q.value.generateMipmaps = true; q.value.needsUpdate = true; }
  C.map_fragment = `
#ifdef AIR_INK // a sheet of lettering that holds only how much ink there is
  diffuseColor.a *= texture2D(map, vMapUv).r;
#else
` + C.map_fragment + `
#endif
`;
  C.emissivemap_fragment += `
#ifdef STANDARD
  vec3 nN = inverseTransformDirection(normal, viewMatrix); float pud = 0.; vec2 rip = vec2(0.), bent = vec2(0.); vec3 murk = vec3(1.);
  #ifdef AIR_GROUND
  if (nWet > 0.) { // puddles: the ground is seen through the water, bent by its surface and by every ring on it. Drawn deeper than real puddles, or nobody would notice
    float pf = ae(vNW.xz * .085) * .62 + ae(vNW.xz * .37 + 5.) * .38, far = 1. / (1. + length(vViewPosition) * .07); pud = smoothstep(.53, .6, pf) * AIR_GROUND; rip = (rings(vNW.xz * 1.7) + rings(vNW.xz * 2.6 + 4.3)) * .16 * far;
    float dp = smoothstep(.53, .72, pf) * .2 * AIR_GROUND; vec3 rf = refract(normalize(vNW - cameraPosition), normalize(vec3(rip.x * 3., 1., rip.y * 3.)), .75); bent = rf.xz / max(-rf.y, .3) * dp; murk = exp(-vec3(4.2, 4.6, 5.6) * dp) * (1. + 2.4 * (rip.x + rip.y) * pud);
    #ifdef USE_MAP
    { vec2 ax = dFdx(vNW.xz), ay = dFdy(vNW.xz), ux = dFdx(vMapUv), uy = dFdy(vMapUv); float dt = ax.x * ay.y - ax.y * ay.x; if (abs(dt) > 1e-12 && pud > 0.) { vec2 k = vec2(bent.x * ay.y - bent.y * ay.x, bent.y * ax.x - bent.x * ax.y) / dt; diffuseColor.rgb *= clamp(textureGrad(map, vMapUv + ux * k.x + uy * k.y, ux, uy).rgb / max(sampledDiffuseColor.rgb, vec3(.02)), .3, 3.); } }
    #endif
  }
  #endif
  #ifdef AIR_SURF
  { vec2 w = vNW.xz + bent; float big = an(w * .043 + 3.), mid = an(w * .29 + 11.);
  #if AIR_SURF == 1 // asphalt: slow change of tone, tarred repairs with a seam, stains
    float fine = an(w * 2.1), wear = an(vec2(w.x * .9 + w.y * .4, w.y * .9 - w.x * .4) * .8); vec2 pq = mat2(.94, .34, -.34, .94) * w * vec2(.13, .21), pi = floor(pq), pf = fract(pq); float ph = ah(pi + 2.3);
    vec2 pe = min(pf - ah(pi + 4.) * .3, .92 - ah(pi + 7.) * .3 - pf); float edge = min(pe.x / .13, pe.y / .21), patch_ = step(.88, ph) * smoothstep(0., .03, edge), seam = step(.88, ph) * smoothstep(-.06, 0., edge) * (1. - smoothstep(.0, .09, edge));
    float stain = smoothstep(.66, .86, fine * .45 + mid * .4 + wear * .2);
    diffuseColor.rgb *= (.78 + .3 * big + .2 * (mid - .5) + .1 * (wear - .5)) * mix(1., .72, patch_) * (1. - .45 * seam) * (1. - .32 * stain); roughnessFactor = clamp(roughnessFactor * (.84 + .24 * mid) - .2 * stain - .1 * patch_ - .25 * seam, .3, 1.);
  #elif AIR_SURF == 2 // open ground: dust and dry grass
    float g = smoothstep(.4, .62, big * .5 + mid * .3 + an(w * 1.1) * .22), bare = smoothstep(.6, .78, an(w * .11 + 21.) * .7 + an(w * .9) * .3); diffuseColor.rgb *= mix(vec3(1.04, .97, .86), vec3(.62, .74, .4), g * .8 * (1. - bare)) * (.84 + .3 * an(w * .6 + 5.)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, .96, .82), bare);
  #elif AIR_SURF == 3 // cast concrete and plaster
    float side = 1. - abs(nN.y), al = dot(w, normalize(vec2(-nN.z, nN.x) + 1e-4)); float run = smoothstep(.5, .85, an(vec2(al * 1.7, vNW.y * .13)) * .6 + an(vec2(al * .2, vNW.y * .3)) * .5), foot = 1. - smoothstep(0., 1. + an(vec2(al * 1.1, 2.)), vNW.y); float gr = (run * .34 + foot * .42) * side + (1. - side) * .12 * mid;
    diffuseColor.rgb *= (.88 + .24 * an(vec2(al * .16, vNW.y * .2) + big)) * mix(vec3(1.), vec3(.5, .46, .39), gr); roughnessFactor = min(1., roughnessFactor + gr * .2);
  #elif AIR_SURF == 5 // lake: small waves in two sets, calmer patches between them
    vec2 wv = vec2(0.); float amp = (.35 + .9 * big) * .09 / (1. + length(vViewPosition) * .006); for (int i = 0; i < 4; i++) { float fi = float(i), an0 = .6 + fi * 1.9; vec2 dr = vec2(cos(an0), sin(an0)); float fq = .55 + fi * .83; wv += dr * cos(dot(w, dr) * fq + nTime * (.9 + fi * .35) + 5. * an(w * .12 + fi * 4.)) * amp; } wv += (vec2(an(w * 2.3 + nTime * .5), an(w * 2.3 + 9. - nTime * .4)) - .5) * amp * 1.6;
    if (nWet > 0.) wv += (rings(w * 1.7) + rings(w * 2.6 + 4.3)) * .2 / (1. + length(vViewPosition) * .07);
    // the line of sight bends at the surface and runs on to the bed; the longer its way through the water, the more of the bed is lost in green
    vec3 wn = normalize(vec3(wv.x, 1., wv.y)), vd = normalize(vNW - cameraPosition), up_ = reflect(vd, wn); if (up_.y < .04) { up_.y = .04; wn = normalize(normalize(up_) - vd); } // no wave mirrors what lies below the horizon
    normal = normalize((viewMatrix * vec4(wn, 0.)).xyz); diffuseColor.rgb *= .75 + .4 * mid; vec3 rf = refract(vd, wn, .75); rf.y = min(rf.y, -.25); vec2 bp = w; float dp = bed(w); for (int i = 0; i < 2; i++) { bp = w - rf.xz / rf.y * dp; dp = bed(bp); }
    vec3 clear = exp(-vec3(.6, .46, .72) * dp * (1. - 1. / rf.y)); if (clear.g > .02) {
      float st = an(bp * 2.7), weed = smoothstep(.55, .7, an(bp * .33 + 4.) * .7 + an(bp * 1.9) * .3) * smoothstep(.25, .9, dp); vec3 sand = mix(vec3(.3, .235, .145), vec3(.42, .35, .23), an(bp * .8 + 2.)) * (.75 + .5 * an(bp * 7.)); sand = mix(sand, vec3(.2, .19, .165) * (.6 + st), smoothstep(.66, .74, st)); sand = mix(sand, vec3(.055, .1, .03) * (.6 + .8 * an(bp * 5.)), weed);
      sand *= 1. + web(bp) * 2.4 * smoothstep(.1, .7, dp) * (1. - nNight) * (1. - nWet) / (1. + length(vViewPosition) * .02); diffuseColor.rgb = mix(diffuseColor.rgb, sand, clear); }
    diffuseColor.rgb *= 1. - .9 * pow(1. - clamp(-dot(vd, wn), 0., 1.), 5.);
  #else
    diffuseColor.rgb *= .84 + .2 * big + .16 * mid - .12 * smoothstep(.62, .85, an(w * 1.7) * .6 + mid * .4);
  #endif
  }
  #endif
  if (nWet > 0.) { float up = smoothstep(.5, .95, nN.y);
  #ifdef AIR_GROUND
    vec3 level = normalize((viewMatrix * vec4(rip.x, 1., rip.y, 0.)).xyz); normal = normalize(mix(normal, level, max(pud, .5)));
    roughnessFactor = mix(clamp(roughnessFactor * .42, .2, .5), .03, pud); diffuseColor.rgb *= mix(vec3(.6), .62 * murk, pud);
  #else
    diffuseColor.rgb *= 1. - .22 * nWet;
  #ifndef AIR_LEAF
    roughnessFactor = mix(roughnessFactor, roughnessFactor * .55, .3 + .7 * up);
  #endif
  #endif
    nN = inverseTransformDirection(normal, viewMatrix); }
  { vec3 e0 = dFdx(normal), e1 = dFdy(normal); roughnessFactor = sqrt(min(1., roughnessFactor * roughnessFactor + min(.16, .35 * (dot(e0, e0) + dot(e1, e1))))); } // relief finer than a pixel spreads the highlight, so it does not sparkle
  if (nNight > 0.) {
  #ifdef AIR_FACADE
    { float kind = floor(vF.z + .5); vec2 g = vF.xy * 4., cell = floor(g), id = floor(vColor.rg * 255. + .5) * .37 + floor(vAcc.bg * 255. + .5) * .61 + kind; float r1 = ah(cell * .731 + id), r2 = ah(cell * 1.37 + id + 9.1), fl = ah(vec2(cell.y * .77, id.x + id.y));
      float want = kind < 8.5 ? (fl < .4 ? .8 : .1) : kind < 24.5 ? .42 : kind < 32.5 ? .3 : kind < 40.5 ? .4 : kind < 43.5 ? .24 : kind < 44.5 ? 0. : kind < 45.5 ? .86 : kind < 46.5 ? .5 : .96;
      want *= mix(.55, 1., nNight); vec2 fw = fwidth(g); float on = mix(step(r1, want), want, smoothstep(.35, 1.1, max(fw.x, fw.y)));
      vec3 lc = kind < 8.5 || kind > 46.5 ? mix(vec3(.66, .82, 1.), vec3(1., .74, .46), step(.5, ah(vec2(id.y, floor(cell.y * .34))))) : kind > 44.5 ? vec3(1., .7, .38) : roomLight(r2);
      vec3 flat_ = lc * (.1 + dot(fa.rgb, vec3(.62))) * mix(.35, 1.15, fract(g.y)) * (kind > 44.5 ? 1.5 : .55 + r1 / max(want, .05) * .75);
      float deep = kind < 44.5 ? on * (1. - smoothstep(.05, .13, max(fw.x, fw.y))) : 0.; if (deep > 0.) { vec3 vd = normalize(-vViewPosition), rd = vec3(dot(vd, ft) * inversesqrt(max(dot(ft, ft), 1e-12)) / 3.6, dot(vd, fb) * inversesqrt(max(dot(fb, fb), 1e-12)) / 3.1, max(.02, -dot(vd, nonPerturbedNormal)) / 4.2); float r3 = ah(cell * .917 + id + 4.7), of = step(kind, 8.5); vec3 rm = room(fract(g), rd, r3, of, lc); if (of < .5) rm = curtain(rm, fract(g), r3, lc); flat_ = mix(flat_, rm * (.5 + .4 * r2), deep); }
      totalEmissiveRadiance += flat_ * on * fr.a * nNight; diffuseColor.rgb *= 1. - .6 * deep * fr.a * nNight; }
  #elif !defined(AIR_DARK)
    if (metalnessFactor > .28 && roughnessFactor < .3 && abs(nN.y) < .35 && vNW.y > .4) { // glass of the hand-made buildings: floors and rooms marked out in world space
      vec2 g = vec2(dot(vNW.xz, normalize(vec2(-nN.z, nN.x) + 1e-4)) / 2.6, vNW.y / 3.7), cell = floor(g + .001); float fl = ah(vec2(cell.y * .77, 4.2)), r1 = ah(cell * .531), r2 = ah(cell * 1.7 + 3.); vec2 fw = fwidth(g); float want = fl < .45 ? .78 : .12, on = mix(step(r1, want), want, smoothstep(.35, 1.1, max(fw.x, fw.y)));
      vec3 lc = mix(vec3(.66, .82, 1.), vec3(1., .74, .46), step(.5, ah(vec2(floor(cell.y * .34), 7.)))), flat_ = lc * (.14 + .26 * r2) * mix(.4, 1.1, fract(g.y)); float deep = on * (1. - smoothstep(.05, .13, max(fw.x, fw.y)));
      if (deep > 0.) { vec3 vd = normalize(vNW - cameraPosition); flat_ = mix(flat_, room(fract(g), vec3(dot(vd.xz, normalize(vec2(-nN.z, nN.x) + 1e-4)) / 2.6, vd.y / 3.7, max(.02, -dot(vd, nN)) / 5.), r2, 1., lc) * (.35 + .3 * r2), deep); }
      totalEmissiveRadiance += flat_ * on * smoothstep(.02, .06, fract(g.x)) * nNight; }
  #endif
  #ifdef AIR_SIGN
    totalEmissiveRadiance += diffuseColor.rgb * nNight * AIR_SIGN;
  #endif
  #ifdef AIR_LETTERS
    totalEmissiveRadiance += mix(vec3(1., .93, .8), normalize(diffuseColor.rgb + .02), .5) * nNight * 1.3; diffuseColor.rgb *= 1. - .8 * nNight;
  #endif
  #ifdef AIR_TRAIN
    totalEmissiveRadiance += vec3(1., .93, .8) * step(vColor.b, .028) * nNight * .95;
  #endif
  }
#endif
`;
  C.lights_fragment_maps += `
#if defined(STANDARD) && defined(USE_ENVMAP) && defined(RE_IndirectSpecular) && !defined(L_ENV) && !defined(AIR_GROUND) && !defined(AIR_WATER)
  if (roughnessFactor < .5) { vec4 cy = cityRay(vNW + nN * 3.5, inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix), material.roughness); cy *= 1. - smoothstep(.35, .5, roughnessFactor); radiance = radiance * (1. - cy.a) + cy.rgb;
  #ifdef USE_CLEARCOAT
    clearcoatRadiance = clearcoatRadiance * (1. - cy.a) + cy.rgb;
  #endif
  }
#endif
`;
  C.aomap_fragment += `
#ifdef STANDARD
  #if !defined(AIR_GROUND) && !defined(AIR_WATER) && defined(L_ENV)
  if (roughnessFactor < .5) { // the city round about, in anything shiny: a rough skyline standing in front of the sky, and the ground below it
    vec3 rw = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); float az = atan(rw.z, rw.x) * 9. + (vNW.x + vNW.z) * .012, b0 = floor(az), bh = mix(ah(vec2(b0, 3.)), ah(vec2(b0 + 1., 3.)), smoothstep(.9, 1., fract(az))), blur = .012 + roughnessFactor * .3, sky = smoothstep(-blur, blur, rw.y - .05 - .24 * bh * bh), land = smoothstep(-.03 - blur, .03 + blur, rw.y);
    vec3 city = mix(vec3(.3, .29, .27), mix(vec3(.4, .4, .42), vec3(.72, .66, .58), ah(vec2(b0, 8.))) * (.8 + .35 * step(.5, fract(rw.y * 42.))), land); city = mix(city, vec3(1.), max(sky, smoothstep(.3, .5, roughnessFactor))); reflectedLight.indirectSpecular *= city;
    #ifdef USE_CLEARCOAT
      clearcoatSpecularIndirect *= city;
    #endif
  }
  #endif
  #ifdef AIR_GROUND
  float mw = nMirOn * (1. - nMirLake) * (1. - smoothstep(.25, .8, abs(vNW.y - nMirY))); if (nWet > 0. && mw > 0.) { // the city upside down in the puddles, and smeared on the wet asphalt between them
    vec4 mq = nMirM * vec4(vNW.x, nMirY, vNW.z, 1.); vec2 mu = mq.xy / mq.w + rip * .06; float fr = .05 + .95 * pow(1. - clamp(dot(normal, geometryViewDir), 0., 1.), 5.);
    vec3 sharp = texture2D(nMir, mu).rgb, soft = vec3(0.); float ro = an(vNW.xz * 7.) + an(vNW.xz * 23.) - 1., jt = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5; for (int i = -4; i <= 4; i++) { float k = (float(i) + jt) * .25; soft += min(textureLod(nMir, mu + vec2(ro * .012, k * .15 + ro * .02), 2.2 + abs(k)).rgb, vec3(12.)) * exp(-k * k * 2.6); } soft /= 4.35; // drawn out up and down, as rough wet asphalt does
    #if defined(AIR_SURF) && AIR_SURF == 2
      float soak = .22; // soil drinks the water
    #elif defined(AIR_SURF) && AIR_SURF == 4
      float soak = .6;
    #else
      float soak = 1.;
    #endif
    reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular * mix(soak, 1., pud), mix(soft * (fr * .62 + .03) * soak, sharp * min(1., fr * 1.2 + .05), pud), mw); }
  #endif
  #ifdef AIR_WATER
  if (nMirOn > 0. && nMirLake > 0. && abs(vNW.y + vLift - nMirY) < 1.5) { // the banks, upside down in the lake
    vec4 mq = nMirM * vec4(vNW.x, nMirY, vNW.z, 1.); float calm = 1. / (1. + length(vNW - cameraPosition) * .03); vec2 mu = mq.xy / mq.w + nN.xz * vec2(.2, .34) * calm; vec2 rim = smoothstep(vec2(0.), vec2(.04), mu) * smoothstep(vec2(0.), vec2(.04), 1. - mu); float fr = .03 + .97 * pow(1. - clamp(dot(normal, geometryViewDir), 0., 1.), 5.);
    vec3 im = (textureLod(nMir, mu, 1.).rgb + textureLod(nMir, mu + vec2(0., .014), 1.6).rgb + textureLod(nMir, mu - vec2(0., .014), 1.6).rgb) / 3.; reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, im * fr, rim.x * rim.y * nMirOn); }
  #endif
  if (nNight > 0.) {
    vec3 base = diffuseColor.rgb * (1. - metalnessFactor * .7), sum = vec3(0.);
    vec2 q = (vNW.xz + nN.xz * 2.5 - nBox.xy) * nBox.zw;
  #ifdef AIR_DECK
    float reach = 1.;
  #else
    float reach = 1. - smoothstep(4.5, 13., vNW.y);
  #endif
    if (reach > 0.) { vec3 l = texture2D(nMap, q).rgb; sum += l * l * reach * (nN.y < -.3 ? .3 : mix(.5, 1., max(nN.y, 0.))) * 2.15; }
    vec3 d = vNW - nCar.xyz; float f = dot(d.xz, nDir.xy), s = d.x * nDir.y - d.z * nDir.x;
    if (nCar.w > 0. && f > .2 && f < 95.) { float a = s / (f + 1.2), h = d.y / (f + 1.), len = length(d); float c = exp(-a * a * 9.) * (1. - smoothstep(.02, .2, h)) * smoothstep(.2, 3., f) * (1. - smoothstep(55., 95., f)); vec3 to = -d / max(len, .01); sum += vec3(1., .93, .8) * c * 62. / (9. + f * f * .055) * mix(.3, 1., max(dot(nN, to), 0.)) * nCar.w
  #ifdef AIR_MARK
      * 2.6 // glass beads in the paint throw the light back
  #endif
      ; }
    if (nBrk > 0. && f < -4.) { float b = -f - 4., a = s / (b + 1.); sum += vec3(1., .05, .02) * nBrk * exp(-a * a * 2.2) * (1. - smoothstep(-.2, 1.2, d.y)) * 2.4 / (1. + b * b * .5); }
    if (nCabOn > 0.) { vec2 cq = vNW.xz - nCab.xy; float along = dot(cq, nCab.zw), side = abs(cq.y * nCab.z - cq.x * nCab.w);
  #ifdef AIR_CABLE
      #if AIR_CABLE == 1
        totalEmissiveRadiance += cabLight(abs(abs(along) - 117.) / 80. - nCabT) * 1.5 * nCabOn;
      #elif AIR_CABLE == 2
        totalEmissiveRadiance += diffuseColor.rgb * (cabLight(vNW.y / 60. - nCabT * .6) * (.12 + .5 * exp(-max(vNW.y - 8., 0.) / 9.) + .55 * smoothstep(20., 32., vNW.y)) * (.55 + .45 * abs(nN.x * nCab.z + nN.z * nCab.w))) * nCabOn;
      #else
        totalEmissiveRadiance += cabLight(along / 90. - nCabT) * 2.6 * nCabOn;
      #endif
  #else
      if (side < 26. && abs(along) < 230.) sum += cabLight(abs(abs(along) - 117.) / 80. - nCabT) * .34 * nCabOn * (1. - smoothstep(13., 26., side)) * (1. - smoothstep(190., 230., abs(along))) * smoothstep(4., 6.5, vNW.y);
  #endif
    }
    reflectedLight.directDiffuse += base * sum * nNight;
    float gl = max(0., 1. - roughnessFactor);
    #ifdef AIR_GROUND
      gl *= 1. - .85 * nWet; // the mirror shows the lamps themselves
    #endif
    reflectedLight.directSpecular += sum * gl * gl * .06 * nNight;
  }
#endif
`;
  const P = T.MeshStandardMaterial.prototype, hook = function (s) { Object.assign(s.uniforms, U); if (this.nPush) s.uniforms.nPush = this.nPush; };
  Object.defineProperty(P, 'onBeforeCompile', { configurable: true, get() { const f = this._obc; if (!f) return hook; return this._obw || (this._obw = (s, r) => { hook.call(this, s); f.call(this, s, r); }); }, set(f) { this._obc = f; this._obw = null; } });
  P.customProgramCacheKey = function () { return this._obc ? this._obc.toString() : 'air'; };
  X.flag = (m, name, v = '') => { m.defines[name] = v; return m; }; // AIR_SIGN n: glows with its own colours, AIR_LETTERS, AIR_TRAIN, AIR_DECK, AIR_DARK: glass that is not a building

  // Light of the street lamps and the player's headlights in the open air, for rain and particles. tone: light from the sky
  X.LIGHT = 'uniform float nNight; uniform sampler2D nMap; uniform vec4 nBox, nCar, nDir; vec3 lampLight(vec3 w){ if (nNight <= 0.) return vec3(0.); vec3 l = texture2D(nMap, (w.xz - nBox.xy) * nBox.zw).rgb; l = l * l * 2. * (1. - smoothstep(8., 13., w.y - nCar.y)); vec3 d = w - nCar.xyz; float f = dot(d.xz, nDir.xy), a = (d.x * nDir.y - d.z * nDir.x) / (f + 1.2); if (nCar.w > 0. && f > 0. && f < 70.) l += vec3(1., .93, .8) * exp(-a * a * 9.) * exp(-max(d.y, 0.) * 14. / (f + 4.)) * smoothstep(0., 2., f) * 40. / (9. + f * f * .055); return l * nNight; }\n'; X.tone = new T.Vector3();

  // ------------------------------------------------------------------ glows: soft round points, for lamp heads and vehicle lights
  const gu = { ...window.Hills.u, scale: { value: 500 }, power: { value: 1 }, haze: { value: .0012 } };
  const gm = new T.ShaderMaterial({ uniforms: gu, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: window.Hills.GLSL + 'attribute vec3 color; attribute float size; varying vec3 vC; varying float vS; uniform float scale, haze; void main(){ vec4 p = modelViewMatrix * vec4(position + vec3(0., hill(position), 0.), 1.); float d = -p.z; p.xyz *= 1. - .35 / max(d, 1.); vC = color * exp(-d * haze); gl_Position = projectionMatrix * p; float s = size * scale / max(d, .1); vC *= min(1., s / 2.); gl_PointSize = vS = clamp(s, 2., 260.); }',
    fragmentShader: 'uniform float power, haze; varying vec3 vC; varying float vS; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; float v = exp(-r * r * clamp(vS * .8, 3.5, 60.)) + (haze > .002 ? .2 : .085) * pow(1. - r, 3.); gl_FragColor = vec4(vC * v * power, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  function points(n) { const g = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['color', 3], ['size', 1]]) { const a = new T.BufferAttribute(new Float32Array(n * s), s); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); } const p = new T.Points(g, gm); p.frustumCulled = false; p.renderOrder = 400; p.n = 0; p.max = n; return p; }
  const put = (p, x, y, z, r, g, b, s) => { if (p.n >= p.max) return; const i = p.n++, a = p.geometry.attributes; a.position.array[i * 3] = x; a.position.array[i * 3 + 1] = y; a.position.array[i * 3 + 2] = z; a.color.array[i * 3] = r; a.color.array[i * 3 + 1] = g; a.color.array[i * 3 + 2] = b; a.size.array[i] = s; };
  const done = p => { p.geometry.setDrawRange(0, p.n); for (const k in p.geometry.attributes) { const a = p.geometry.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, p.n * a.itemSize); a.needsUpdate = true; } p.visible = p.n > 0; };

  // ------------------------------------------------------------------ street lamps
  let fixed, moving, pools, renderer, scene, sun;
  function cityMap() { // from above: red is the height (square root, 180 m is full), green how light the walls are, blue how warm
    const W = window.World, b = W.bounds, N = 2048, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), sx = N / (b.x1 - b.x0), sz = N / (b.z1 - b.z0); g.fillStyle = 'rgb(0,120,120)'; g.fillRect(0, 0, N, N);
    for (const q of W.buildings.filter(q => !q.skip && q.h > 1).sort((p, q) => p.h - q.h)) { const n = Math.abs(Math.sin(q.cx * 12.9898 + q.cz * 78.233) * 43758.5453) % 1, glass = q.style === 'office' || q.h > 24, v = glass ? 95 + 70 * n : 130 + 75 * n; g.fillStyle = 'rgb(' + Math.round(Math.sqrt(Math.min(1, q.h / 180)) * 255) + ',' + Math.round(v) + ',' + Math.round(glass ? 40 + 70 * n : 150 + 90 * n) + ')'; g.beginPath(); for (const o of [q.o].concat(q.hs || [])) { o.forEach((p, i) => g[i ? 'lineTo' : 'moveTo']((p[0] - b.x0) * sx, (p[1] - b.z0) * sz)); g.closePath(); } g.fill('evenodd'); }
    const t = new T.CanvasTexture(c); t.flipY = false; t.minFilter = T.LinearMipmapLinearFilter; U.nCity.value = t;
  }
  function lamps() { if (!window.LITE) cityMap();
    const W = window.World, S = window.Street.items, L = [], b = W.bounds, w = b.x1 - b.x0, h = b.z1 - b.z0, N = window.MOBILE ? 1024 : 2048;
    for (const l of W.lamps) { const x = l.x - Math.cos(l.r) * 2.2, z = l.z + Math.sin(l.r) * 2.2; L.push([x, l.y ? l.y + 8.75 : 8.75, z, 17, 1, .74, .44, 1]); }
    for (const p of W.medians) L.push([p[0], 9.5, p[1], 19, 1, .8, .55, .85]); // tubes under the metro line
    S.poles.forEach((p, i) => { if (i % 2 === 0) L.push([p.x, 5.6, p.z, 10, .8, .9, 1, .6]); });
    for (const p of W.parkLamps || []) L.push([p[0], p[1], p[2], 12, 1, .84, .6, .9]);
    for (const p of S.stalls) L.push([p.x + Math.sin(p.r) * .9, 2.2, p.z + Math.cos(p.r) * .9, 6.5, 1, .8, .5, .95]);
    for (const p of W.shopLamps || []) L.push([p[0], p[1], p[2], 6.5, 1, .82, .56, .9]); for (const p of window.Facades.shops) L.push([p[0], 0, p[1], 6.5, 1, .78, .5, .5]);
    for (const p of window.Metro.lights()) L.push(p); for (const b2 of W.buildings) if (b2.custom && !b2.skip) b2.o.forEach((p, i) => { const e = b2.o[(i + 1) % b2.o.length], n = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1; for (let d = 7; d < n; d += 14) L.push([p[0] + (e[0] - p[0]) * d / n + (e[1] - p[1]) / n * 3, 0, p[1] + (e[1] - p[1]) * d / n - (e[0] - p[0]) / n * 3, 11, 1, .82, .58, .7]); }); // soft light round the landmarks
    const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter';
    const dots = {}; for (const [x, , z, r, R, G, B, k] of L) { const key = [r, R, G, B, k].join(); let d = dots[key]; if (!d) { d = dots[key] = document.createElement('canvas'); d.width = d.height = 64; const q = d.getContext('2d'), a = q.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 8; i++) { const t = i / 8, v = Math.pow(1 - t * t, 1.3) * .66 * Math.sqrt(k); a.addColorStop(t, `rgb(${255 * Math.sqrt(R) * v},${255 * Math.sqrt(G) * v},${255 * Math.sqrt(B) * v})`); } q.fillStyle = a; q.beginPath(); q.arc(32, 32, 32, 0, 7); q.fill(); } g.drawImage(d, (x - r - b.x0) / w * N, (z - r - b.z0) / h * N, r * 2 / w * N, r * 2 / h * N); }
    const t = new T.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = T.LinearFilter; U.nMap.value = t; U.nBox.value.set(b.x0, b.z0, 1 / w, 1 / h);
    const lit = L.filter(l => l[1] > 0); fixed = points(lit.length); for (const l of lit) put(fixed, l[0], l[1], l[2], l[4] * l[7], l[5] * l[7], l[6] * l[7], l[1] > 7 ? 3.2 : 1.6); done(fixed); X.lampCount = lit.length; X.lampAt = fixed.geometry.attributes;
  }

  // ------------------------------------------------------------------ skies
  // sun: where the light comes from. lamps: how far the street lights are on.
  const TIMES = {
    day: { sun: [-.5, .62, .42], haze: '#d3d5d0', top: '#4d86c2', envTop: '#8ea3b5', envLow: '#8a7f68', light: '#fff0d6', power: 3.3, env: .95, exp: 1.2, disc: 7, cloud: [1, .985, .96], glow: [1, .85, .6], lamps: 0, stars: 0 },
    evening: { sun: [-.8, .2, .42], haze: '#e3a67c', top: '#3f5f98', envTop: '#6f7da6', envLow: '#5b4a44', light: '#ff9f5c', power: 2.7, env: .6, exp: 1.15, disc: 9, cloud: [1, .66, .5], glow: [1, .55, .25], lamps: .5, stars: 0 },
    night: { sun: [.42, .7, -.36], haze: '#2c2c3a', top: '#070c1e', envTop: '#26325a', envLow: '#2a211a', light: '#93aae0', power: .55, env: .8, exp: 1.25, disc: 2.2, cloud: [.09, .1, .14], glow: [.35, .42, .6], lamps: 1, stars: 1 }
  };
  // Everything above for the sun's present height: a blend of the three, and of their rainy versions
  const wetted = (t, k) => { const n = k === 'night'; return Object.assign({}, t, { haze: n ? '#191b22' : k === 'evening' ? '#77706f' : '#a3aaae', top: n ? '#0a0c13' : k === 'evening' ? '#4b4f5c' : '#7d878e', envTop: n ? '#141a28' : '#8d979d', power: t.power * .2, disc: 0, cover: 1, cloud: n ? [.07, .075, .095] : k === 'evening' ? [.5, .46, .46] : [.66, .69, .71], glow: [0, 0, 0], lamps: Math.max(t.lamps, .32), env: t.env * (n ? 1 : .9) }); };
  const TONE = { day: [.8, .76, .68], evening: [.55, .38, .28], night: [.035, .04, .055], 'day wet': [.56, .61, .65], 'evening wet': [.3, .27, .27], 'night wet': [.035, .04, .055] };
  X.blend = f => { const m = X.mix, out = {}; let first = true; for (const k in m) { if (m[k] <= 0) continue; const t = f(k); for (const q in t) { const v = t[q], w = m[k]; if (typeof v === 'number') out[q] = (first ? 0 : out[q]) + v * w; else if (Array.isArray(v)) out[q] = v.map((c, i) => (first ? 0 : out[q][i]) + c * w); else { const c = new T.Color(v).multiplyScalar(w); out[q] = first ? c : out[q].add(c); } } first = false; } return out; }; // f: the values for 'day', 'evening' or 'night'
  X.state = () => X.blend(k => Object.assign({ cover: 0 }, X.wet ? wetted(TIMES[k], k) : TIMES[k], { tone: TONE[k + (X.wet ? ' wet' : '')] }));
  // Brightness of the photographs, so that the city is lit as it was under the painted skies
  const SHINE = { day: .58, low: .34, night: .03, rain: { day: .75, evening: .4, night: .02 } }, RED = new T.Color('#ff5a1e'), lit = new T.Vector3(), moon = new T.Vector3();
  let held = null; // the sun's height the lamps were last set for

  X.apply = function () {
    const S = window.Sun, step = S.step, su = S.u; X.mix = S.mix(); X.time = X.mix.night > .5 ? 'night' : X.mix.day > .5 ? 'day' : 'evening'; const t = X.state(), e = S.up, m = X.mix, wet = X.wet ? 1 : 0; held = e;
    moon.copy(S.dir).negate(); const bySun = e > -3, high = bySun ? step(-1.5, 7, e) : step(5, 13, -e), red = bySun ? 1 - step(0, 11, e) : 0; lit.copy(bySun ? S.dir : moon); if (lit.y < .07) { lit.y = .07; lit.normalize(); } // the full moon stands opposite the sun. Below 4 degrees shadows would be endless
    sun.color.copy(t.light); if (m.night > 0 && m.night < 1) sun.color.set(bySun ? TIMES.evening.light : TIMES.night.light); sun.color.lerp(RED, red * .7); sun.intensity = (m.night > 0 && m.night < 1 ? (bySun ? TIMES.evening.power : TIMES.night.power) * (wet ? .2 : 1) : t.power) * high;
    su.sun.value.copy(S.dir); su.moon.value.copy(moon); su.haze.value.copy(t.haze); su.top.value.copy(t.top); su.low.value.copy(t.haze); su.cover.value = wet; su.glow.value.set(...t.glow).multiplyScalar(step(-9, 2, e)); su.part.value.set(m.day * (1 - wet), m.evening * (1 - wet), m.night * (1 - wet), wet); su.bright.value.set(SHINE.day, SHINE.low * (.1 + .9 * step(-11, 6, e)), SHINE.night, SHINE.rain.day * m.day + SHINE.rain.evening * m.evening + SHINE.rain.night * m.night); su.tint.value.set(1 + .1 * m.evening + .15 * m.night, 1, 1 - .08 * m.evening);
    { const k = (1 - wet) * step(-2, 1, e), r = 1 - step(1, 24, e); su.disc.value.set(k, k * (.93 - .4 * r), k * (.8 - .66 * r)); su.seenMoon.value = (1 - wet) * step(-2, -9, e) * .9; }
    scene.environment = S.light(renderer, X.time + wet + su.photo.value, t.envLow, t.envTop); scene.environmentIntensity = t.env; { const h = t.haze, c = new T.Color(...t.cloud); U.nSkyT.value.copy(t.envTop).lerp(h, .55).lerp(c, wet ? .5 : .12); U.nSkyB.value.copy(t.envLow).lerp(h, .12); } /* light from the sky in two colours, for the light way of drawing */
    { const a = U.nSkyT.value, c = sun.color, k = sun.intensity / Math.PI; U.nCityA.value.set(a.r, a.g, a.b).multiplyScalar(t.env * .85); U.nCityS.value.set(c.r * k, c.g * k, c.b * k); U.nCityD.value.copy(lit); }
    scene.fog.color.copy(t.haze); scene.fog.density = wet ? .0019 : .00085; renderer.toneMappingExposure = X.expo = t.exp; X.night = t.lamps < .004 ? 0 : t.lamps; U.nNight.value = X.night; U.nWet.value = wet; X.tone.set(...t.tone); gu.power.value = X.night; gu.haze.value = wet ? .003 : .0012; if (X.aim) X.aim(lit); fixed.visible = X.night > 0; if (!X.night) { moving.visible = pools.visible = false; }
  };
  X.cuts = 0; // jumps in time or weather: the eye does not adapt slowly to those
  X.setHour = h => { window.Sun.set(h); X.cuts++; X.apply(); }; X.setTime = t => X.setHour(window.Sun.preset[t]()); X.setWet = v => { X.wet = v ? 1 : 0; X.cuts++; X.apply(); };
  let rest = 0; X.step = dt => { const S = window.Sun; if (!S.pace) return; rest += dt; if (rest < .4) return; S.set(S.hour + rest * S.pace / 3600); rest = 0; if (S.pace > 2 || Math.abs(S.up - held) > .03) X.apply(); }; // the sun moves on
  // ------------------------------------------------------------------ vehicle lights, refreshed every frame
  const m = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), v3 = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  X.begin = () => { moving.n = 0; pools.count = 0; X.beams.length = 0; }; X.beams = []; // headlights near enough to show in the air (effects.js)
  X.glow = (x, y, z, r, g, b, s) => put(moving, x, y, z, r, g, b, s);
  // x, y, z: middle of the vehicle on the road; hl: half length; L: where its lamps are; left, right: indicator lit
  X.vehicle = function (x, y, z, yaw, slope, hl, L, brake, d, left, right) {
    const sx = Math.sin(yaw), cz = Math.cos(yaw), e = X.eye, dx = e.x - x, dz = e.z - z, l = Math.hypot(dx, dz) || 1, face = (dx * sx + dz * cz) / l, k = 1 - clamp((d - 170) / 90, 0, 1), up = -Math.sin(slope); if (k <= 0) return;
    const at = (side, h, f, r, g, b, s) => put(moving, x + sx * f + cz * side, y + h + up * f, z + cz * f - sx * side, r, g, b, s), [H, T2] = L, two = H[0] > 0;
    if (left || right) for (const s of [-1, 1]) if (s > 0 ? left : right) for (const q of [H, T2]) if (Math.sign(q[2]) * face > -.3) at(s * (q[0] ? q[0] + .15 : .17), q[1], q[2] - Math.sign(q[2]) * .08, .75 * k, .3 * k, .02 * k, .7);
    if (face > -.1) { const q = (.08 + .92 * Math.max(0, face) ** 3) * k; for (const s of two ? [-1, 1] : [0]) at(H[0] * s, H[1], H[2], 1.1 * q, 1.02 * q, .85 * q, two ? 1.5 : 1.25); }
    if (face < .15) { const q = (brake ? 1.2 : .45) * k; for (const s of two ? [-1, 1] : [0]) at(T2[0] * s, T2[1], T2[2], q, .06 * q, .03 * q, brake ? 1.1 : .7); }
    if (d < 150 && pools.count < pools.instanceMatrix.count) { eu.set(slope, yaw, 0); qt.setFromEuler(eu); const a = hl + 5.6; v3.set(x + sx * a, y + .07 - Math.sin(slope) * a, z + cz * a); one.set(two ? 1 : .75, 1, 1); m.compose(v3, qt, one); pools.setMatrixAt(pools.count++, m); }
    if (d < 80) X.beams.push([d, x + sx * H[2], y + H[1], z + cz * H[2], sx, cz, two ? 1 : .6]);
  };
  X.end = () => { done(moving); pools.visible = pools.count > 0; pools.instanceMatrix.needsUpdate = true; };
  // tick counts pictures, so that heavy jobs (wide shadow map, mirror) never fall on the same one
  X.draw = function (camera, car, dt) {
    X.tick++;    U.nTime.value = (U.nTime.value + dt) % 1000; gu.power.value = X.night * (window.Effects.level ? 2.3 : 1); gu.scale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw); U.nCar.value.set(car.x + fx * 1.9, car.y + .7, car.z + fz * 1.9, X.night > .3 ? 1 : 0); U.nBrk.value = X.night > 0 ? car.braking ? 1 : .16 : 0; U.nDir.value.set(fx, fz, 0, 0);
  };
  X.eye = { x: 0, z: 0 };

  X.init = function (r, s, light) {
    renderer = r; scene = s; sun = X.sun = light; lamps(); moving = points(900); X.group = new T.Group(); const g = new T.PlaneGeometry(4.6, 11, 1, 1); g.rotateX(-Math.PI / 2);
    const c = document.createElement('canvas'); c.width = 64; c.height = 128; const q = c.getContext('2d'), im = q.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const f = y / 127, u = (x - 31.5) / 32, w = .5 + f * .6, v = Math.exp(-(u * u) / (w * w * .42)) * Math.pow(1 - f, 1.5) * Math.min(1, f * 9) * (1 - Math.pow(Math.abs(u), 4)), i = (y * 64 + x) * 4; im.data[i] = 255 * v; im.data[i + 1] = 238 * v; im.data[i + 2] = 205 * v; im.data[i + 3] = 255; } q.putImageData(im, 0, 0);
    const tx = new T.CanvasTexture(c); tx.flipY = false; tx.colorSpace = T.SRGBColorSpace; const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setY(i, (g.attributes.position.getZ(i) + 5.5) / 11);
    pools = new T.InstancedMesh(g, new T.MeshBasicMaterial({ map: tx, color: '#8a8478', transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 180); pools.count = 0; pools.frustumCulled = false; pools.renderOrder = 160; X.group.add(fixed, moving, pools); scene.add(X.group, window.Sun.dome); X.apply();
  };
})();