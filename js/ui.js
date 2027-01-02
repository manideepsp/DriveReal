// Screens and menus. The open screens are a stack: empty means driving, 'title' at the bottom means the game has not started.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement, KEY = 'hitec-drive';
  const X = window.UI = { stack: ['title'], ready: false, saving: true }; const P = window.Platform, saved = P.load(KEY) || {};
  const turned = matchMedia('(orientation: portrait)');
  Object.defineProperties(X, { playing: { get: () => X.ready && !X.stack.length && !X.blocked }, title: { get: () => X.stack[0] === 'title' }, blocked: { get: () => window.MOBILE && turned.matches } });

  function show(focus = true) {
    const top = X.stack[X.stack.length - 1]; for (const s of $$('.screen')) s.hidden = !X.ready || s.id !== top;
    document.body.classList.toggle('play', X.ready && !X.stack.length); if (X.saving) P.awake(X.ready && !X.stack.length); if (X.stack.length) { window.TouchPad.drop(); for (const k in Game.inp) Game.inp[k] = false; }
    if (top === 'settings') marks(); if (top === 'map') Game.drawMap();
    if (focus && top) { const b = $(top).querySelector('.first, .body button, button'); if (b) b.focus({ preventScroll: true }); } else if (document.activeElement) document.activeElement.blur();
  }
  X.open = n => { if (X.stack[X.stack.length - 1] !== n) X.stack.push(n); show(); };
  X.back = () => { if (X.stack.length > 1 || !X.title) { X.stack.pop(); show(); if (X.playing) full(true); } };
  X.play = () => { const t = X.title; X.stack = []; if (t) Game.snap(); show(); full(true); };
  X.pause = () => { if (X.ready && !X.stack.length) X.open('pause'); };
  X.exit = () => { X.stack = ['title']; show(); if (window.MOBILE) full(false); };
  X.skip = () => { X.saving = false; X.stack = []; show(); Game.snap(); }; // for the tests: straight to driving, and nothing is remembered

  // ---------------------------------------------------------------- full screen; a browser allows it only from a tap or key press
  const isFull = P.isFull, canFull = P.canFull; let leaving = false, line = Promise.resolve();
  const full = (on, any) => (line = line.then(() => change(on, any))); // one after another, so a quick Drive and Exit ends as asked
  async function change(on, any) {
    if (!any && !window.MOBILE) return;
    try { if (!on && isFull()) leaving = true; await P.full(on); } catch (_) { /* refused: play in the window */ }
    if (on && window.MOBILE) await P.landscape();
  }
  X.full = full;
  P.onFull(() => { if (!isFull() && window.MOBILE && !leaving) X.pause(); leaving = false; if (!$('settings').hidden) marks(); });
  turned.addEventListener('change', () => { if (X.blocked) X.pause(); }); P.onHide(hidden => { if (hidden && X.saving) X.pause(); });

  // ---------------------------------------------------------------- settings
  const FULL = canFull && !window.MOBILE;
  const SET = [
    { id: 'car', name: 'Car', of: [['player', 'City car'], ['wedge', 'Supercar'], ['tourer', 'Grand tourer'], ['track', 'Track car']], get: () => Game.car.kind, set: v => Game.car.choose(v) },
    { id: 'time', name: 'Time of day', of: [['dawn', 'Morning'], ['noon', 'Noon'], ['day', 'Afternoon'], ['evening', 'Evening'], ['night', 'Night']], get: () => { const l = ['dawn', 'noon', 'day', 'evening', 'night'], far = n => { const d = Math.abs(Sun.preset[n]() - Sun.hour); return Math.min(d, 24 - d); }; return l.sort((a, b) => far(a) - far(b))[0]; }, set: v => Air.setTime(v) },
    { id: 'pace', name: 'The sun moves', of: [[0, 'Stands still'], [1, 'Real time'], [30, 'Day in 48 min'], [120, 'Day in 12 min']], get: () => Sun.pace, set: v => { Sun.pace = v; } },
    { id: 'flare', name: 'Lens flare', of: [[0, 'Off'], [1, 'On']], get: () => Effects.flare, set: v => { Effects.flare = v; } },
    { id: 'rain', name: 'Weather', of: [[0, 'Clear'], [1, 'Rain']], get: () => Air.wet, set: v => Air.setWet(v) },
    { id: 'lens', name: 'Raindrops on the camera', of: [[0, 'Off'], [1, 'On']], get: () => Rain.lens, set: v => { Rain.lens = v; } },
    { id: 'traffic', name: 'Traffic', of: [[0, 'Off'], [1, 'Light'], [2, 'Heavy']], get: () => Traffic.level, set: v => Traffic.setLevel(v) },
    { id: 'quality', name: 'Picture quality', of: [[-1, 'Auto'], [0, 'Low'], [1, 'Medium'], [2, 'High']], get: () => Effects.chosen, set: v => Game.setQuality(v) },
    { id: 'limit', name: 'Frame rate limit', of: [[60, '60'], [0, 'None']], get: () => Game.limit, set: v => { Game.limit = v; } },
    { id: 'view', name: 'Camera', of: [[0, 'Behind'], [1, 'Bonnet'], [2, 'Above']], get: () => Game.view, set: v => Game.setView(v) },
    { id: 'size', name: 'Button size', touch: true, of: [[.85, 'Small'], [1, 'Normal'], [1.18, 'Large']], get: () => +(root.style.getPropertyValue('--size') || 1), set: v => root.style.setProperty('--size', v) },
    { id: 'fps', name: 'Show frame rate', of: [[0, 'Off'], [1, 'On']], get: () => +document.body.classList.contains('fps'), set: v => document.body.classList.toggle('fps', !!v) },
    { id: 'full', name: 'Full screen', skip: !FULL, of: [[0, 'Off'], [1, 'On']], get: () => +isFull(), set: v => full(!!v, true), forget: true }
  ];
  X.save = () => { if (!X.saving) return; for (const s of SET) if (!s.forget) saved[s.id] = s.get(); P.save(KEY, saved); };
  const specs = () => { const d = $('specs'), c = window.Game && Game.car; if (!d || !c) return; const q = window.Car.stats(c.kind), bar = (n, t, k) => `<div><span>${n}</span><i><b style="width:${Math.round(Math.min(1, k) * 100)}%"></b></i><span>${t}</span></div>`; d.innerHTML = bar('Top speed', q.top + ' km/h', q.top / 340) + bar('0 to 100 km/h', q.to100.toFixed(1) + ' s', 2.6 / q.to100) + bar('Stops from 100 km/h in', Math.round(q.stop) + ' m', 25 / q.stop); };
  function marks() { for (const s of SET) for (const b of $$('#set-' + s.id + ' button')) b.setAttribute('aria-pressed', String(s.get()) === b.dataset.v); specs(); }
  X.init = function () { // the city is built: fill the menus and put the saved settings back
    const box = $('setrows'); for (const s of SET) { if (s.skip || s.touch && !window.MOBILE) continue; const r = document.createElement('div'), g = document.createElement('div'); r.className = 'row'; r.append(s.name, g); g.className = 'seg'; g.id = 'set-' + s.id; g.setAttribute('role', 'group'); g.setAttribute('aria-label', s.name); for (const [v, t] of s.of) { const b = document.createElement('button'); b.textContent = t; b.dataset.v = v; b.onclick = () => { s.set(v); X.save(); marks(); }; g.append(b); } box.append(r); if (s.id === 'car') { const d = document.createElement('div'); d.id = 'specs'; box.append(d); } }
    for (const s of SET) if (!s.forget && s.of.some(o => o[0] === saved[s.id]) && saved[s.id] !== s.get()) s.set(saved[s.id]);
    const add = (id, name, go) => { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { go(); X.play(); }; $(id).append(b); };
    for (const [k, n] of [['park', 'Durgam Cheruvu parks (next one each time)'], ['super', 'Parked supercars (next one each time)'], ['pub', 'Pubs and cafes (next one each time)'], ['view', 'Cable bridge']]) add('best', n, () => Game.visit(k));
    for (const [name, l] of window.Landmarks.filter(l => !l.hidden).map(l => [window.Shown(l.name), l]).sort((a, b) => a[0].localeCompare(b[0]))) add(l.metro ? 'stations' : 'sights', name, () => Game.goTo(l));
    $('install').hidden = !(Device.ios && Device.phone && !Device.installed);
    if (window.MOBILE && !Device.phone) $('rotate').querySelector('h2').textContent = 'Turn your tablet sideways';
  };
  X.start = () => { X.ready = true; window.Loading.end(); show(!window.MOBILE); };

  // ---------------------------------------------------------------- buttons and keys
  const DO = { play: X.play, pause: X.pause, back: X.back, exit: X.exit, camera: () => Game.press('KeyC'), road: () => { Game.press('KeyR'); X.play(); }, turn: () => full(true) };
  document.addEventListener('click', e => { const b = e.target.closest('[data-do], [data-open]'); if (!b) return; if (b.dataset.open) X.open(b.dataset.open); else DO[b.dataset.do](); });
  if (window.MOBILE && P.canTurn && canFull) $('turn').hidden = false;
  addEventListener('keydown', e => {
    if (!X.ready || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!X.stack.length) { if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') X.open('pause'); else if (e.code === 'KeyH') X.open('controls'); else if (e.code === 'KeyM') X.open('map'); else if (e.code === 'KeyF') full(!isFull(), true); return; }
    if (e.repeat && e.code === 'Escape') return; const top = X.stack[X.stack.length - 1];
    if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'KeyM' && top === 'map' || e.code === 'KeyH' && top === 'controls') { X.back(); return; }
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.code]; if (d) { const l = [...$(top).querySelectorAll('button, a')].filter(b => b.offsetParent), i = l.indexOf(document.activeElement); l[(i + d + l.length) % l.length].focus(); e.preventDefault(); }
  });
})();