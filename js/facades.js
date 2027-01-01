// Generated facades for ordinary buildings: 40 styles in 5 kinds, drawn from one shared texture sheet, with instanced 3D details.
// Everything here is invented decoration on real footprints. It never writes a name: blank signboards stay blank.
(function () {
  'use strict';
  const T = THREE, W = window.World, F = window.Facades = {};
  // Every ordinary building uses these facades (approved by the user). Set window.FACADE_RADIUS to limit them to an area around the start point.
  F.centre = [-355, -480]; F.radius = window.FACADE_RADIUS || Infinity;
  F.covers = b => b.style !== 'frame' && Math.hypot(b.cx - F.centre[0], b.cz - F.centre[1]) < F.radius;
  const hash = (x, z, k) => { const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return s - Math.floor(s); };
  let seed = 90210; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, pick = a => a[Math.floor(rnd() * a.length)];

  // ------------------------------------------------------------------ painting one 4 bay x 4 floor sheet
  const N = 512, S = 128, ctx = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d', { willReadFrequently: true }); };
  // colour | roughness+metal | relief | mask (red: takes the wall paint, green: takes the accent paint, blue: glass, black: own colour)
  let g, o, k, m, col, row, log, panes, rough;
  const rect = (q, c, x, y, w, h) => { q.fillStyle = c; q.fillRect(col * S + x, row * S + y, w, h); };
  function put(x, y, w, h, c, mask, l, r = rough, mt = 0) { rect(g, c, x, y, w, h); rect(m, mask, x, y, w, h); rect(o, `rgb(0,${r},${mt})`, x, y, w, h); if (l !== undefined) rect(k, `rgb(${l},${l},${l})`, x, y, w, h); }
  const wall = (x, y, w, h, l, c = '#f2f1ee') => put(x, y, w, h, c, '#f00', l), accent = (x, y, w, h, l, c = '#f2f1ee') => put(x, y, w, h, c, '#0f0', l), trim = (x, y, w, h, c, l, r = 190, mt = 0) => put(x, y, w, h, c, '#000', l, r, mt);
  const glass = (x, y, w, h, c, r = 16, mt = 150, l = 70) => { put(x, y, w, h, c, '#00f', l, r, mt); if (r < 60) panes.push([col * S + x, row * S + y, w, h, (rnd() - .5) * .024, (rnd() - .5) * .024]); };
  const dark = (x, y, w, h, a) => rect(g, `rgba(15,13,10,${a})`, x, y, w, h);
  const note = (type, d) => { if (row === 0) (log[type] = log[type] || []).push(Object.assign({ i: col }, d)); };
  // a window: panes, frame, and optionally a surround, a sunshade, security bars and a sill
  function win(x, y, w, h, { n = 2, frame = '#e9e7e1', tone = 0, bars = 0, shade = 1, surround = 0, sill = 1, sky = 0 } = {}) {
    if (surround) accent(x - 7, y - 7, w + 14, h + 14, 175);
    if (shade) { wall(x - 8, y - 12, w + 16, 8, 225, '#e6e4df'); dark(x - 8, y - 4, w + 16, 10, .34); note('shade', { x: x - 8, w: w + 16, y: y - 12 }); }
    const pw = w / n; for (let j = 0; j < n; j++) { const q = rnd(), c = q < .22 ? pick(['#8d8069', '#7d6a62', '#8a8f8d', '#6f7f8a']) : `hsl(${200 + rnd() * 12},${sky ? 34 : 16}%,${20 + tone + rnd() * 12}%)`; glass(x + j * pw, y, pw, h, c, q < .22 ? 70 : 16, q < .22 ? 40 : 140); dark(x + j * pw, y, pw, 7, .35); }
    for (let j = 0; j <= n; j++) trim(x + j * pw - 1.5, y, 3, h, frame, 130); for (const q of [y, y + h - 3]) trim(x, q, w, 3, frame, 130);
    if (bars) for (let q = x + 5; q < x + w; q += bars) trim(q, y, 1.6, h, '#d9d6cd', 165); if (bars) for (const q of [.33, .66]) trim(x, y + h * q, w, 1.6, '#d9d6cd', 165);
    if (sill) { wall(x - 4, y + h, w + 8, 4, 195, '#dedcd6'); dark(x - 2, y + h + 4, w + 4, 3, .16); }
    const st = x + rnd() * w; for (let j = 0; j < 4; j++) dark(st, y + h + 5 + j * 6, 5 - j, 6, .07 - j * .015);
  }
  function door(x, y, w, h, c = '#6b4d36') { trim(x, y, w, h, c, 95); trim(x + 4, y + 5, w - 8, h * .42, '#7d5b40', 85); trim(x + 4, y + h * .55, w - 8, h * .36, '#7d5b40', 85); }
  // the opening behind a balcony; the slab and railing are real geometry
  function bal(x, w, rail = 'steel', wood = '#6b4d36') { glass(x, 20, w, S - 26, '#3a3a39', 160, 0, 40); dark(x, 20, w, 26, .45); glass(x + w * .08, 34, w * .42, S - 42, `hsl(205,14%,${24 + rnd() * 10}%)`, 24, 120, 60); trim(x + w * .28, 34, 3, S - 42, '#cfccc4', 80); door(x + w * .58, 32, w * .3, S - 38, wood); note('bal', { x, w, rail }); }
  const ac = (x, y) => { trim(x, y, 30, 20, '#e9e9e5', 225); trim(x + 3, y + 3, 15, 14, '#77797a', 180); note('ac', { x, y }); };
  const band = (y, h, a) => (a ? accent : wall)(0, y, S, h, 225), pipe = x => { trim(x, 0, 4, S, '#c9c7c0', 215); };
  const tiles = (x, y, w, h, tw, th, fn) => { for (let r = 0, q = y; q < y + h - 1; q += th, r++) for (let c = 0, t = x; t < x + w - 1; t += tw, c++) fn(t, q, Math.min(tw, x + w - t) - 1, Math.min(th, y + h - q) - 1, r, c); };
  const stone = (x, y, w, h, hues) => tiles(x, y, w, h, 22, 9, (t, q, a, b) => trim(t, q, a, b, pick(hues), 140 + rnd() * 60));
  const slab = c => { wall(0, 0, S, S, 128, c); };

  // ------------------------------------------------------------------ the styles; i is the bay, 0 to 3
  // opt: band (floor slabs show as a ledge), fins (upright blades), para (roof edge), r (wall roughness)
  const STY = {
    office: [
      [{ r: 60 }, i => { for (const x of [2, 66]) glass(x, 24, 60, 102, `hsl(${205 + rnd() * 6},34%,${34 + rnd() * 9}%)`, 9, 195); glass(2, 2, 124, 20, '#4d6474', 40, 170); trim(0, 0, 2, S, '#cfd5d8', 215, 90, 120); trim(63, 24, 3, 104, '#cfd5d8', 195, 90, 120); trim(0, 22, S, 2, '#cfd5d8', 205, 90, 120); }],
      [{ r: 70, hfin: 1 }, () => { glass(0, 16, 63, 106, `hsl(${165 + rnd() * 16},24%,${30 + rnd() * 7}%)`, 10, 185); glass(65, 16, 63, 106, `hsl(${165 + rnd() * 16},24%,${30 + rnd() * 7}%)`, 10, 185); trim(0, 0, S, 16, '#c9d1ce', 200, 110, 60); trim(63, 16, 2, 106, '#93a09c', 170); }],
      [{ r: 80 }, () => { accent(0, 0, S, 38, 170); dark(0, 36, S, 5, .35); for (const x of [0, 43, 86]) glass(x + 1, 40, 41, 86, `hsl(212,30%,${27 + rnd() * 8}%)`, 10, 185); }],
      [{ r: 60 }, i => { for (const x of [3, 66]) for (const y of [3, 66]) glass(x, y, 60, 60, `hsl(${215 + rnd() * 10},18%,${17 + rnd() * 8}%)`, 8, 205); trim(0, 0, 3, S, '#2c3035', 220, 110, 80); trim(63, 0, 3, S, '#2c3035', 220, 110, 80); trim(0, 0, S, 3, '#2c3035', 220, 110, 80); trim(0, 63, S, 3, '#2c3035', 220, 110, 80); if (i === 2) { accent(3, 3, 60, 122, 190); dark(3, 63, 60, 2, .4); } }],
      [{ r: 95 }, i => { wall(0, 0, S, S, 128); dark(0, 0, 2, S, .4); dark(0, 24, S, 2, .4); dark(0, 100, S, 2, .4); if (i === 1) { accent(2, 0, S - 2, S, 150); dark(64, 0, 2, S, .4); dark(2, 62, S, 2, .3); } else win(12, 30, 104, 66, { n: 3, frame: '#50565b', shade: 0, tone: 8, sky: 1 }); }],
      [{ r: 80, fins: 1.15 }, () => { glass(8, 0, 112, 104, `hsl(207,26%,${31 + rnd() * 7}%)`, 11, 185); trim(8, 50, 112, 2, '#aeb6ba', 160); wall(0, 104, S, 24, 180); trim(0, 0, 8, S, '#dfe2e3', 235, 90, 90); trim(120, 0, 8, S, '#dfe2e3', 235, 90, 90); }],
      [{ r: 150 }, i => { slab(); const q = (i * 2 + row) % 3; for (let j = 0; j < 4; j++) if ((j + q) % 3) glass(j * 32 + 3, 8, 26, 112, `hsl(205,28%,${28 + rnd() * 10}%)`, 12, 180); else accent(j * 32 + 3, 8, 26, 112, 175); dark(0, 124, S, 4, .3); }],
      [{ r: 215, band: .5 }, () => { slab(); for (const x of [0, 64]) glass(x + 2, 40, 60, 56, `hsl(206,26%,${30 + rnd() * 9}%)`, 13, 170); dark(0, 34, S, 8, .3); trim(62, 40, 4, 56, '#b9bdc0', 140); note('strip', {}); }],
      [{ r: 60 }, () => { for (const x of [2, 66]) glass(x, 3, 60, 122, `hsl(${28 + rnd() * 8},24%,${27 + rnd() * 6}%)`, 10, 200); trim(0, 0, 2, S, '#8d7a62', 210, 100, 120); trim(63, 0, 3, S, '#8d7a62', 200, 100, 120); trim(0, 0, S, 3, '#8d7a62', 220, 100, 120); trim(0, 36, S, 2, '#8d7a62', 180, 100, 120); }]],
    flat: [
      [{ band: .12 }, i => { slab(); band(120, 8); if (i === 0) bal(12, 104); else if (i === 2) { accent(0, 0, S, 120, 165); win(38, 38, 52, 50, { shade: 1 }); } else { win(22, 36, 84, 54, { n: 3 }); if (rnd() < .5) ac(84, 98); } }],
      [{ band: .3 }, i => { slab(); band(112, 16, 1); if (i % 2) bal(6, 116, 'solid'); else { win(20, 32, 88, 58, { n: 3, surround: 1, shade: 0 }); } }],
      [{ band: .1 }, i => { slab(); if (i === 3) stone(8, 0, 112, S, ['#a9583f', '#9c4e38', '#b5654a', '#a0523d']); if (i === 1) bal(8, 112, 'glass'); else { win(i === 3 ? 44 : 26, 36, i === 3 ? 40 : 76, 56, { n: i === 3 ? 1 : 2 }); if (i !== 3 && rnd() < .6) ac(12, 100); } dark(0, 125, S, 3, .25); }],
      [{ band: .14 }, i => { slab(); band(118, 10); if (i < 2) bal(0, S, 'glass', '#4f4238'); else if (i === 2) { trim(0, 0, 18, 118, '#5a5f64', 220); win(36, 24, 80, 78, { n: 2, shade: 0, frame: '#3d4246', sky: 1 }); } else { win(14, 24, 60, 78, { n: 2, shade: 0, frame: '#3d4246', sky: 1 }); trim(92, 0, 18, 118, '#5a5f64', 220); } }],
      [{ band: .08 }, i => { slab(); if (i === 3) { accent(10, 0, 108, S, 205); for (let y = 12; y < 116; y += 20) for (let x = 24; x < 104; x += 18) put(x, y, 11, 13, '#2d2723', '#000', 60); } else if (i === 1) { win(46, 44, 36, 40, { n: 1, bars: 8 }); pipe(12); pipe(20); pipe(112); } else { win(24, 38, 80, 54, { n: 2, bars: 9 }); if (rnd() < .5) ac(78, 100); } dark(0, 124, S, 4, .22); }],
      [{ band: .16 }, i => { slab(); band(120, 8, 1); if (i % 2 === 0) { bal(16, 96, 'solid', '#5b3a28'); accent(8, 12, 8, 108, 220); accent(112, 12, 8, 108, 220); for (let j = 0; j < 8; j++) { accent(16, 12 + j * 2, 14 - j * 1.8, 2, 200); accent(98 + j * 1.8, 12 + j * 2, 14 - j * 1.8, 2, 200); } } else win(32, 36, 64, 56, { n: 2, surround: 1 }); }],
      [{ band: .0 }, i => { slab(); for (let y = 10; y < S; y += 16) { dark(0, y, S, 2, .14); rect(k, 'rgb(80,80,80)', 0, y, S, 2); } if (i === 0 || i === 3) { win(24, 34, 80, 60, { n: 2, surround: 1, shade: 0 }); note('box', { x: 17, w: 94, y: 27, h: 74 }); } else if (i === 1) bal(10, 108); else win(40, 42, 48, 44, { n: 1 }); }],
      [{ band: .12 }, i => { slab('#e9e8e4'); if (i === 0) { trim(0, 0, S, S, '#4a4d50', 150); win(20, 30, 88, 72, { n: 2, shade: 0, frame: '#f1f0ec', sky: 1 }); } else if (i === 2) bal(0, S, 'steel', '#7a5a3e'); else { win(26, 34, 76, 58, { n: 2 }); accent(0, 0, 12, S, 210); } band(121, 7); }]],
    hostel: [
      [{ band: .1 }, () => { slab(); for (const x of [12, 74]) { win(x, 38, 42, 48, { n: 2, bars: 8 }); if (rnd() < .75) ac(x + 5, 98); } dark(0, 125, S, 3, .25); }],
      [{ band: .2 }, i => { slab(); glass(4, 10, 120, 108, '#33322f', 190, 0, 30); dark(4, 10, 120, 30, .4); door(18, 38, 30, 80, '#7b8b8f'); door(82, 38, 30, 80, '#7b8b8f'); glass(54, 46, 22, 34, '#53616a', 30, 90); wall(0, 0, 6, S, 230); note('bal', { x: 0, w: 128, rail: 'steel', shallow: 1 }); band(118, 10, 1); }],
      [{ r: 150 }, i => { slab(); if (i === 1 || i === 2) { for (const x of [2, 65]) glass(x, 4, 60, 120, `hsl(203,32%,${32 + rnd() * 8}%)`, 11, 185); trim(0, 0, S, 3, '#c7ccd0', 200); } else { accent(0, 0, S, S, 145); dark(0, 63, S, 2, .3); dark(63, 0, 2, S, .3); win(30, 34, 68, 56, { n: 2, shade: 0 }); } }],
      [{ band: 0 }, () => { slab(); for (const x of [6, 68]) { accent(x, 16, 54, 92, 225); win(x + 7, 24, 40, 70, { n: 1, shade: 0, sill: 0 }); note('box', { x, w: 54, y: 16, h: 92 }); } }],
      [{ band: .1 }, i => { slab(); if (i % 2) { bal(8, 112, 'cage'); } else { win(20, 38, 40, 50, { n: 1, bars: 8 }); win(76, 38, 32, 34, { n: 1, bars: 8 }); if (rnd() < .6) ac(24, 100); } }],
      [{ band: .0, r: 120 }, i => { slab(); tiles(0, 0, S, S, 32, 32, (x, y, w, h, r, c) => { wall(x, y, w, h, 135 + rnd() * 12, pick(['#f2f1ee', '#e9e7e2', '#f7f6f3'])); }); for (const x of [16, 52, 88]) win(x, 34, 24, 62, { n: 1, shade: 0, frame: '#5b6064' }); if (i === 0) accent(0, 0, 10, S, 200); }],
      [{ band: .15 }, i => { slab(); accent(0, 92, S, 36, 150); if (i === 3) bal(14, 100); else { win(18, 34, 92, 50, { n: 3, bars: 10 }); if (rnd() < .6) ac(76, 100); } }],
      [{ band: .1 }, i => { slab(); if (i === 1) { glass(6, 0, 116, S, `hsl(213,48%,${32 + rnd() * 7}%)`, 12, 180); for (const x of [6, 44, 82, 120]) trim(x, 0, 2, S, '#dfe3e6', 200); trim(6, 0, 116, 3, '#dfe3e6', 200); } else { for (const x of [16, 72]) win(x, 40, 40, 46, { n: 1 }); if (rnd() < .6) ac(20, 99); } }]],
    shop: [
      [{ r: 100 }, i => { accent(0, 0, S, 44, 180); dark(0, 42, S, 4, .4); dark(63, 0, 2, 44, .3); for (const x of [2, 65]) glass(x, 46, 61, 80, `hsl(205,28%,${26 + rnd() * 9}%)`, 12, 170); }],
      [{ band: .1 }, i => { slab(); if (i % 2) bal(6, 116, 'steel', '#4f6f63'); else { for (const x of [20, 74]) { trim(x, 34, 34, 62, '#4f6f63', 105); for (let y = 38; y < 92; y += 6) dark(x + 3, y, 28, 2, .3); trim(x + 16, 34, 2, 62, '#3e574d', 130); } wall(12, 24, 104, 8, 225); } }],
      [{ r: 180 }, i => { slab(); const c = pick(['#e9e6dd', '#d9dde0', '#e8dcc0', '#cfdad2']); if (i !== 2) { trim(4, 8, 120, 52, c, 215, 120); trim(4, 8, 120, 2, '#8d8f90', 220); trim(4, 58, 120, 2, '#8d8f90', 220); win(20, 74, 88, 40, { n: 3, shade: 0 }); } else win(24, 34, 80, 62, { n: 2 }); }],
      [{ band: .12 }, () => { slab(); win(8, 26, 112, 72, { n: 4, shade: 0, frame: '#c5c9cb', sky: 1 }); dark(0, 124, S, 4, .25); if (rnd() < .4) ac(12, 102); }],
      [{ r: 60 }, () => { for (const x of [2, 44, 86]) glass(x, 2, 40, 124, `hsl(${216 + rnd() * 6},52%,${30 + rnd() * 7}%)`, 12, 180); trim(0, 62, S, 3, '#e3e6e8', 200); trim(0, 0, S, 3, '#e3e6e8', 200); }],
      [{ r: 110, band: .1 }, i => { slab(); tiles(0, 0, S, S, 16, 16, (x, y, w, h, r, c) => ((r + c) % 7 ? wall : accent)(x, y, w, h, 135 + rnd() * 8, pick(['#f2f1ee', '#eae8e3']))); win(24, 34, 80, 58, { n: 2, shade: 1, frame: '#777b7d' }); }],
      [{ r: 240, band: .1 }, i => { trim(0, 0, S, S, '#a8a49b', 128, 235); for (let j = 0; j < 5; j++) dark(rnd() * 110, 0, 4 + rnd() * 16, S, .07); trim(0, 112, S, 16, '#99958c', 170, 235); if (i === 3) { glass(24, 34, 80, 66, '#24211e', 220, 0, 40); } else win(26, 36, 76, 54, { n: 2, bars: 9 }); }],
      [{ r: 120 }, i => { slab(); if (i === 0 || i === 3) { trim(4, 0, 120, S, '#3b3f42', 90, 140, 60); for (let y = 2; y < S; y += 9) trim(4, y, 120, 5, '#a98661', 220, 150); } else win(10, 28, 108, 74, { n: 3, shade: 0, frame: '#3b3f42', sky: 1 }); }]],
    house: [
      [{ band: .1 }, i => { slab(); if (i === 2) bal(14, 100); else win(28, 38, 72, 52, { n: 2, bars: 9 }); dark(0, 124, S, 4, .2); }],
      [{ band: .18 }, i => { slab(); band(116, 12, 1); if (i % 2) bal(8, 112, 'baluster'); else win(30, 36, 68, 54, { n: 2, surround: 1 }); }],
      [{ band: .1 }, i => { slab(); if (i === 1) { stone(0, 0, S, S, ['#8f8778', '#a1988a', '#7d7568', '#b0a798']); win(44, 26, 40, 76, { n: 1, shade: 0, frame: '#3a3d40' }); } else if (i === 3) bal(4, 120, 'glass'); else win(20, 36, 88, 56, { n: 3, frame: '#3a3d40' }); }],
      [{ r: 245, band: .06 }, i => { tiles(0, 0, S, S, 16, 7, (x, y, w, h, r) => trim(x + (r % 2 ? 0 : -8) + (x === 0 && r % 2 === 0 ? 8 : 0), y, w, h, pick(['#a4573f', '#93492f', '#b0664b', '#9b5038']), 140 + rnd() * 40, 240)); trim(0, 112, S, 16, '#a39f96', 190, 240); if (i % 2 === 0) win(32, 40, 64, 50, { n: 2, bars: 8 }); }],
      [{ band: .1 }, i => { slab(); accent(0, 74, S, 54, 140); for (const y of [74, 92, 110]) dark(0, y, S, 2, .22); if (i === 0) bal(12, 104, 'solid'); else win(30, 24, 68, 44, { n: 2 }); }],
      [{ r: 245, band: .08 }, i => { slab('#e6e2d8'); for (let j = 0; j < 7; j++) dark(rnd() * 118, rnd() * 40, 3 + rnd() * 14, S, .06); if (i === 1) { door(46, 34, 38, 86, '#38617a'); wall(38, 24, 54, 8, 225); } else { trim(34, 40, 60, 50, '#38617a', 100); trim(63, 40, 2, 50, '#27465a', 140); for (let y = 44; y < 88; y += 5) dark(38, y, 52, 1.5, .3); wall(26, 28, 76, 8, 225); note('shade', { x: 26, w: 76, y: 28 }); } }],
      [{ band: 0 }, i => { slab(); if (i < 2) { if (i === 0) { accent(6, 8, 116, 110, 225); note('box', { x: 6, w: 116, y: 8, h: 110 }); glass(18, 20, 92, 86, `hsl(205,20%,${24 + rnd() * 8}%)`, 12, 150); trim(62, 20, 3, 86, '#2f3235', 130); } else for (let x = 8; x < 120; x += 10) trim(x, 0, 6, S, '#8a5f3c', 215, 170); } else if (i === 2) bal(6, 116, 'glass'); else win(36, 30, 56, 68, { n: 1, shade: 0, frame: '#2f3235' }); }],
      [{ band: .14 }, i => { slab(); band(119, 9, 1); if (i === 2) bal(16, 96, 'baluster'); else { accent(30, 22, 68, 78, 185); win(38, 42, 52, 50, { n: 2, shade: 0 }); for (let j = 0; j < 7; j++) { const w = 52 * Math.sqrt(1 - Math.pow((7 - j) / 7.6, 2)); glass(64 - w / 2, 28 + j * 2, w, 2, '#34404a', 24, 120); } } }]],
    // walls that do not face a street: mostly plain plaster with bathroom vents, pipes and streaks
    side: [
      [{}, i => { slab(); if (i === 1) { win(48, 34, 28, 26, { n: 1, bars: 7, shade: 1 }); pipe(92); pipe(100); } else if (i === 3) win(36, 40, 52, 46, { n: 2, bars: 9 }); dark(0, 125, S, 3, .18); }],
      [{}, i => { slab(); if (i % 2 === 0) win(34, 38, 60, 50, { n: 2 }); else { win(52, 36, 22, 24, { n: 1, shade: 0 }); pipe(20); } }],
      [{ r: 245 }, i => { trim(0, 0, S, S, '#b3aea4', 128, 240); for (let j = 0; j < 4; j++) dark(rnd() * 110, 0, 5 + rnd() * 14, S, .07); trim(0, 114, S, 14, '#a29d93', 165, 240); if (i === 2) win(46, 40, 34, 34, { n: 1, bars: 8 }); }]],
    blank: [[{}, () => { slab(); dark(0, 126, S, 2, .1); }]],
    // street level, one floor high: each row is a different set of four
    ground: [
      [{ r: 180 }, i => { trim(0, 0, S, S, '#3b3835', 60); const sh = pick(['#8b959c', '#6d8793', '#9a8b74', '#7c9184', '#a4a6a5']); if (rnd() < .55) { trim(8, 34, 112, 94, sh, 80, 130, 50); for (let y = 36; y < 126; y += 6) { dark(8, y, 112, 2, .22); rect(k, 'rgb(120,120,120)', 8, y, 112, 3); } dark(58, 114, 14, 5, .5); } else { glass(8, 34, 112, 94, '#4b4a44', 60, 40, 50); for (let j = 0; j < 9; j++) trim(12 + j * 12, 62 + rnd() * 6, 9, 18, pick(['#c94f3a', '#d9a441', '#3f77a8', '#e6e0cf', '#4f8a5b', '#a5588a']), 60); for (let j = 0; j < 9; j++) trim(12 + j * 12, 92, 9, 14, pick(['#c94f3a', '#d9a441', '#3f77a8', '#e6e0cf', '#4f8a5b']), 60); trim(10, 108, 108, 20, '#8a7a66', 110); trim(63, 34, 2, 94, '#bfc3c4', 120); dark(8, 34, 112, 18, .4); } wall(0, 0, 8, S, 200); wall(120, 0, 8, S, 200); trim(8, 0, 112, 32, '#8d8a84', 90); }],
      [{ r: 200 }, i => { trim(0, 0, S, S, '#2c2a28', 50, 230); dark(0, 0, S, 60, .3); if (rnd() < .6) { const c = pick(['#4a1f1d', '#77797a', '#26364a', '#3f4143', '#8a8883']); trim(22, 78, 86, 36, c, 60, 90, 60); trim(34, 62, 60, 20, '#20262b', 60, 60, 60); trim(28, 106, 16, 16, '#151515', 60); trim(86, 106, 16, 16, '#151515', 60); } trim(0, 116, S, 12, '#6f6b64', 100, 230); wall(0, 0, 13, S, 225); wall(115, 0, 13, S, 225); wall(0, 0, S, 14, 215); }],
      [{ r: 90 }, i => { for (const x of [3, 66]) glass(x, 22, 60, 104, `hsl(206,22%,${22 + rnd() * 9}%)`, 9, 170); trim(0, 0, S, 22, '#4a4f53', 200, 110, 60); trim(0, 22, 3, S, '#b9bfc3', 190, 90, 90); trim(63, 22, 3, S, '#b9bfc3', 190, 90, 90); if (i === 2) { trim(18, 44, 3, 60, '#e6e8e9', 200); trim(106, 44, 3, 60, '#e6e8e9', 200); } }]]
  };
  F.kinds = ['office', 'flat', 'hostel', 'shop', 'house']; F.counts = () => Object.fromEntries(F.kinds.map(n => [n, STY[n].length]));

  function sheets(U) { const [D, NN, HALF, a, r, p] = paintSheets(U); return sheetMaterial(D, NN, HALF, a, r, p); } // in two halves: what the painting needed is forgotten once it is done
  function paintSheets(U) {
    const all = Object.entries(STY).flatMap(([n, l]) => l.map((s, i) => [n, i, s])), D = all.length, B = N * N * 4, HALF = !!window.MOBILE, NN = HALF ? N / 2 : N, BB = NN * NN * 4, OUT = HALF ? [1, 1, 2].map(k => new Uint8Array(BB * D / k)) : null, A = new Uint8Array(HALF ? B : B * D), R = new Uint8Array(A.length), P = new Uint8Array(A.length / 2), grain = new Int8Array(N * N);
    for (let i = 0; i < grain.length; i++) grain[i] = (rnd() - .5) * 13;
    const LUT = new Uint8Array(1024 * 1024 * 2), K = 3.4 / 510; for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) { const nx = (x - 512) * K, ny = (y - 512) * K, l = 127.5 / Math.sqrt(nx * nx + ny * ny + 1), q = y * 1024 + x; LUT[q * 2] = 127.5 + nx * l; LUT[q * 2 + 1] = 127.5 + ny * l; } // slope to normal, worked out once
    g = ctx(); o = ctx(); k = ctx(); m = ctx();
    all.forEach(([n, i, s], d) => {
      const [opt, paint] = s; rough = opt.r || 225; log = {}; panes = []; s.layer = d; col = row = 0; for (const [q, c] of [[g, '#f2f1ee'], [o, `rgb(0,${rough},0)`], [k, '#808080'], [m, '#f00']]) { q.fillStyle = c; q.fillRect(0, 0, N, N); }
      for (row = 0; row < 4; row++) for (col = 0; col < 4; col++) { for (const q of [g, o, k, m]) { q.save(); q.beginPath(); q.rect(col * S, row * S, S, S); q.clip(); } paint(col); for (const q of [g, o, k, m]) q.restore(); }
      col = row = 0; if (rough > 150) for (let j = 0; j < 9; j++) { const x = rnd() * N, y = rnd() * N, r = 40 + rnd() * 90, q = g.createRadialGradient(x, y, 0, x, y, r), a = .03 + rnd() * .05; q.addColorStop(0, `rgba(60,50,35,${a})`); q.addColorStop(1, 'rgba(60,50,35,0)'); g.fillStyle = q; g.fillRect(0, 0, N, N); }
      s.log = log; const a = g.getImageData(0, 0, N, N).data, b = o.getImageData(0, 0, N, N).data, h = k.getImageData(0, 0, N, N).data, e = m.getImageData(0, 0, N, N).data, off = HALF ? 0 : d * B, cut = v => v < 0 ? 0 : v > 255 ? 255 : v;
      for (let y = 0; y < N; y++) { const up = ((y + N - 1) % N) * N, dn = ((y + 1) % N) * N, r0 = y * N, w0 = off + (N - 1 - y) * N * 4;
        for (let x = 0; x < N; x++) { const p = (r0 + x) * 4, q = w0 + x * 4, gl = e[p + 2] > 127, v = gl ? 0 : grain[r0 + x]; A[q] = cut(a[p] + v); A[q + 1] = cut(a[p + 1] + v); A[q + 2] = cut(a[p + 2] + v); A[q + 3] = e[p + 1];
          R[q] = e[p]; R[q + 1] = b[p + 1]; R[q + 2] = b[p + 2]; R[q + 3] = e[p + 2];
          const n = (h[(dn + x) * 4] - h[(up + x) * 4] + v + 512) * 1024 + h[(r0 + (x + N - 1 & N - 1)) * 4] - h[(r0 + (x + 1 & N - 1)) * 4] + v + 512; P[q / 2] = LUT[n * 2]; P[q / 2 + 1] = LUT[n * 2 + 1]; } } // two numbers are enough for a direction: the shader works out the third
      for (const [x, y, w, hh, tx, ty] of panes) for (let v = Math.ceil(y) + 2; v < Math.min(N, y + hh) - 2; v++) for (let u = Math.ceil(x) + 2; u < Math.min(N, x + w) - 2; u++) { if (e[(v * N + u) * 4 + 2] < 128) continue; const q = off / 2 + ((N - 1 - v) * N + u) * 2; P[q] = 127.5 + tx * 127; P[q + 1] = 127.5 + ty * 127; }
      if (HALF) [A, R, P].forEach((a, i) => { const t = OUT[i], s = i < 2 ? 4 : 2; for (let y = 0; y < NN; y++) for (let x = 0; x < NN; x++) for (let c = 0; c < s; c++) { const p = (y * 2 * N + x * 2) * s + c; t[(d * NN * NN + y * NN + x) * s + c] = (a[p] + a[p + s] + a[p + N * s] + a[p + N * s + s]) / 4; } }); // phones get a quarter of the texture memory
    });
    g = o = k = m = null; return [D, NN, HALF, ...(OUT || [A, R, P])];
  }
  function sheetMaterial(D, NN, HALF, a1, r1, p1) {
    const tex = (data, srgb, an, two) => { const t = new T.DataArrayTexture(data, NN, NN, D); data = null; t.format = two ? T.RGFormat : T.RGBAFormat; t.onUpdate = () => { t.image.data = null; }; /* the card has it now */ t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = an; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
    const tA = tex(a1, true, HALF ? 2 : 8), tR = tex(r1, false, HALF ? 1 : 4), tP = tex(p1, false, HALF ? 1 : 4, true); a1 = r1 = p1 = null;
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 1.1 }); mat.customProgramCacheKey = () => 'facade-sheet'; window.Air.flag(mat, 'AIR_FACADE');
    mat.onBeforeCompile = s => {
      s.uniforms.fA = { value: tA }; s.uniforms.fR = { value: tR }; s.uniforms.fP = { value: tP };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float layer; attribute vec3 accent; varying vec3 vF; varying vec3 vAcc; varying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = vec3(uv, layer); vAcc = accent; vG = vec2(position.x + position.z * 1.37, position.y);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2DArray fA, fR, fP; varying vec3 vF; varying vec3 vAcc; varying vec2 vG;\nfloat gh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\nfloat gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gh(i), gh(i + vec2(1., 0.)), f.x), mix(gh(i + vec2(0., 1.)), gh(i + 1.), f.x), f.y); }')
        .replace('#include <color_fragment>', 'vec3 fc = vec3(vF.xy, floor(vF.z + .5)); vec4 fa = texture(fA, fc), fr = texture(fR, fc); diffuseColor.rgb *= fa.rgb * mix(vec3(1.), vColor, fr.r) * mix(vec3(1.), vAcc, fa.a); float plain = max(fr.r, fa.a) * smoothstep(.5, .8, fr.g); float gr = smoothstep(.52, .9, gn(vec2(vG.x * 1.9, vG.y * .16)) * .6 + gn(vec2(vG.x * .23, vG.y * .35)) * .5) * .3 + (1. - smoothstep(0., 1.3 + gn(vec2(vG.x * 1.2, 3.)) * .8, vG.y)) * .38; diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .46, .39), gr * plain);') // the last part is rain streaks and dirt splashed up near the ground
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(fr.g, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fr.b;')
        .replace('#include <normal_fragment_maps>', `vec3 fn = vec3(texture(fP, fc).xy * 2. - 1., 0.); fn.z = sqrt(max(0., 1. - dot(fn.xy, fn.xy))); vec3 fq0 = dFdx(-vViewPosition), fq1 = dFdy(-vViewPosition); vec2 f0 = dFdx(vF.xy), f1 = dFdy(vF.xy);
          vec3 fu = cross(fq1, normal), fv = cross(normal, fq0), ft = fu * f0.x + fv * f1.x, fb = fu * f0.y + fv * f1.y; float fd = max(dot(ft, ft), dot(fb, fb)); if (fd > 0.) normal = normalize((ft * fn.x + fb * fn.y) * inversesqrt(fd) + normal * fn.z);`);
    };
    return mat;
  }

  // ------------------------------------------------------------------ choosing a style and building it
  // [wall paint, accent paint]
  const PAINT = [['#f0dfba', '#a4503a'], ['#efc29a', '#8d3f2c'], ['#aecfe0', '#f6f5f0'], ['#bfdcb8', '#3f7a5a'], ['#eab0aa', '#a63d4e'], ['#f3da80', '#c8742c'], ['#cdbede', '#6c4b8a'], ['#f3f1ea', '#686e74'], ['#f4f2ec', '#b5651d'], ['#c6cacb', '#3c4349'], ['#d08258', '#f3e6cf'], ['#88bcbe', '#f4f2ea'], ['#d6c29e', '#6b4a34'], ['#f2f1ec', '#2b6c9b'], ['#eca25e', '#fbf3e0'], ['#7ea8d0', '#f1f3f4'], ['#a5cc84', '#f6f0d8'], ['#ede6d6', '#7c2f33']];
  const CALM = [['#efe6cf', '#a08a6c'], ['#f1efe8', '#a6a49c'], ['#e9dcc0', '#8a4a3c'], ['#dcd8cc', '#7f8a8c'], ['#ece6d8', '#8a5a40'], ['#dfe2e3', '#4b5258'], ['#f3f1ea', '#7a6a58'], ['#d9cdb8', '#5b4a3c'], ['#f4f3ef', '#35586f'], ['#e4d2bd', '#8d4a36'], ['#cfd6d6', '#f3f3f0'], ['#f0e4cc', '#64705a']];
  const ACP = [['#eceff0', '#b3332c'], ['#dfe3e6', '#2a5a94'], ['#f3f3f1', '#d2741f'], ['#cfd4d8', '#3a4046'], ['#e9e4da', '#1f6f63'], ['#f1f1ee', '#7d2f45'], ['#e0e4e6', '#c9a227'], ['#c9ced1', '#23364d']];
  let U, mat, walls, details; const NEAR = window.LITE ? 70 : 170, THIN = window.LITE ? 110 : 260, MID = window.LITE ? 380 : 700, TILE = 160; // THIN: ledges, fins and copings, less than a pixel wide beyond it
  F.init = function (kit) {
    U = kit; walls = new Map(); details = new Map(); F.tiles = []; F.shops = []; F.stats = {}; const t0 = performance.now(); mat = sheets(U); F.ms = { sheets: performance.now() - t0, buildings: 0, finish: 0 };
    F.Wall = class extends U.Geo { constructor() { super(); this.L = this.A = []; } room() { super.room(); const l = new Float32Array(this.size), a = new Float32Array(this.size * 3); l.set(this.L); a.set(this.A); this.L = l; this.A = a; } v(x, y, z, nx, ny, nz, u, v, c) { super.v(x, y, z, nx, ny, nz, u, v, c); const i = this.count - 1; this.L[i] = this.layer; this.A[i * 3] = this.acc[0]; this.A[i * 3 + 1] = this.acc[1]; this.A[i * 3 + 2] = this.acc[2]; } mesh(mt) { const n = this.count, l = this.L.slice(0, n), a = this.A.slice(0, n * 3), q = super.mesh(mt); this.L = this.A = null; q.geometry.setAttribute('layer', new T.BufferAttribute(l, 1)); q.geometry.setAttribute('accent', new T.BufferAttribute(a, 3)); return q; } };
  };
  const tileOf = (map, x, z, size, make) => { const id = Math.floor(x / size) + ',' + Math.floor(z / size); let q = map.get(id); if (!q) map.set(id, q = make(Math.floor(x / size), Math.floor(z / size))); return q; };

  F.building = function (b, roof) { const t0 = performance.now(); one(b, roof); F.ms.buildings += performance.now() - t0; };
  function one(b, roof) {
    const H = q => hash(b.cx, b.cz, q), C = U.col, f = b.f, h = b.h, edges = [];
    for (const ring of [b.o, ...b.hs]) ring.forEach((p, i) => {
      const e = ring[(i + 1) % ring.length], dx = e[0] - p[0], dz = e[1] - p[1], L = Math.hypot(dx, dz); if (L < .05) return; if (b.solid) U.solid(p[0], p[1], e[0], e[1], 0, h, 'wall');
      const w = { p, e, L, ux: dx / L, uz: dz / L, nx: dz / L, nz: -dx / L, rank: 0, party: 0, room: L > 2.4 };
      const at = (t, d) => [p[0] + dx * t + w.nx * d, p[1] + dz * t + w.nz * d], other = (x, z) => U.bldGrid.at(x, z).some(q => q !== b && !q.skip && U.inPoly(q.o, x, z));
      for (const t of [.2, .5, .8]) { if (other(...at(t, .7))) w.party++; if (w.room) { const [x, z] = at(t, 1.5); if (other(x, z) || U.nearRoad(x, z, .2, true) || U.inPoly(b.o, x, z)) w.room = false; } }
      if (L > 2.5 && w.party < 2) for (const t of [.3, .7]) for (const d of [5, 10, 17]) { const [x, z] = at(t, d); for (const s of U.roadGrid.at(x, z)) if (s.r.drive && !s.r.bridge && s.r.rank > w.rank && U.nearest(s, x, z).d < s.hw + 5) w.rank = s.r.rank; }
      edges.push(w);
    });
    if (!edges.length) return; const free = edges.filter(e => e.party < 2); if (!edges.some(e => e.rank) && free.length) free.reduce((a, q) => q.L > a.L ? q : a).rank = 1;
    const rank = Math.max(...edges.map(e => e.rank)), pickK = H(3);
    const kind = b.style !== 'home' ? 'office' : /apartments/.test(b.type) || (b.A > 420 && f >= 5) || f > 8 ? 'flat' : f <= 3 && b.A < 260 && rank < 3 ? 'house' : rank >= 3 && f <= 5 && b.A < 600 ? 'shop' : f >= 4 && b.A >= 100 && pickK < .4 ? 'hostel' : f >= 4 || b.A > 300 ? 'flat' : 'house';
    const list = STY[kind], si = Math.floor(H(1) * list.length), [opt, , ] = list[si], log = list[si].log, pal = kind === 'office' ? ACP : (kind === 'flat' && f > 7) || H(17) < .62 ? CALM : PAINT, pair = pal[Math.floor(H(2) * pal.length)], dim = .84 + H(4) * .14, fade = (c, q) => { const y = (c[0] * .3 + c[1] * .59 + c[2] * .11) * .8 + .1; return c.map((v, i) => (v + (y * [1.03, 1, .95][i] - v) * q) * dim); }, sun = kind === 'office' ? 0 : .12 + H(18) * .3, paint = fade(C(pair[0]), sun), acc = fade(C(pair[1]), sun * .8), pale = U.mul(paint, .92);
    F.stats[kind + si] = (F.stats[kind + si] || 0) + 1; F.stats[kind] = (F.stats[kind] || 0) + 1; b.look = kind + ' ' + (si + 1);
    const G = tileOf(walls, b.cx, b.cz, 320, () => new F.Wall()), D = tileOf(details, b.cx, b.cz, TILE, (i, j) => ({ x: (i + .5) * TILE, z: (j + .5) * TILE, mid: { box: [], sign: [], gbox: [], tank: [], rail: [] }, near: { box: [], rail: [] } }));
    const bay = kind === 'office' ? 4 : 3.4, gh = f === 1 ? h : Math.min(kind === 'office' ? 4.4 : 3.4, h / f * 1.2), fh = f > 1 ? (h - gh) / (f - 1) : 0, stilt = (kind === 'flat' || kind === 'hostel') && f >= 4 && H(5) < .6, all = kind === 'office' || (kind === 'flat' && b.A > 300) || edges.length > 8, side = STY.side[Math.floor(H(6) * 3)], ov = Math.floor(H(7) * 4); let run = Math.floor(H(8) * 4);
    G.acc = acc;
    for (const w of edges) {
      const { p, e, L, ux, uz, nx, nz } = w, yaw = Math.atan2(-uz, ux), bays = Math.max(1, Math.round(L / bay)), bw = L / bays, thin = L < 1.7, party = w.party >= 2 || thin, main = !party && (w.rank > 0 || all), u0 = run / 4, u1 = party ? u0 + .02 : (run + bays) / 4;
      const box = (list, t, y, d, sl, sy, sd, c) => list.push(p[0] + ux * t + nx * d, y, p[1] + uz * t + nz * d, sl, sy, sd, yaw, c[0], c[1], c[2]);
      const shops = !party && w.rank >= 3 && (kind === 'shop' || ((kind === 'flat' || kind === 'hostel') && f < 10 && H(9) < .75)), upper = party ? STY.blank[0] : main ? list[si] : side;
      const lobby = kind === 'office' && !party && f > 1, low = shops ? 0 : lobby ? 2 : stilt && !party ? 1 : -1, face = (y0, y1, s, a, z) => { G.layer = s.layer; G.wall(p[0], p[1], e[0], e[1], y0, y1, y0, y1, nx, nz, u0, u1, a, z, paint); };
      if (f > 1) face(gh, h, upper, (ov + 1) / 4, (ov + f) / 4); const gr = Math.floor(H(10) * 4); if (low >= 0) face(0, gh, STY.ground[low], gr / 4, (gr + 1) / 4); else face(0, gh, upper, ov / 4, (ov + 1) / 4);
      // roof edge: parapet with a coping, or a railing on some houses
      const ph = kind === 'office' ? .7 : .95; if (h > 2.4) { box(D.mid.box, L / 2, h + ph / 2, -.08, L + .02, ph, .16, kind === 'office' ? U.mul(C(pair[0]), .85) : paint); box(D.near.box, L / 2, h + ph + .03, -.08, L + .14, .07, .26, pale); }
      if (!party) {
        if (opt.band && main) for (let q = 1; q < f; q++) box(D.mid.box, L / 2, gh + (q - 1) * fh, opt.band / 2, L + (L > 4 ? opt.band : 0), kind === 'office' ? .5 : .16, opt.band, kind === 'office' ? pale : q % 1 ? acc : pale);
        if (opt.hfin && main) for (let q = 1; q < f; q++) for (const y of [.35, .68]) box(D.mid.box, L / 2, gh + (q - 1) * fh + fh * y, .22, L, .06, .44, C('#d9dedd'));
        if (opt.fins && main && f > 1) for (let q = 0; q <= bays; q++) box(D.mid.box, q * bw, (gh + h) / 2, .2, .1, h - gh, .4, C('#e6e8e8'));
        if (low === 0) for (let q = 1; q < bays; q += 2) F.shops.push([p[0] + ux * q * bw + nx * 2.4, p[1] + uz * q * bw + nz * 2.4]); // where shop light falls on the pavement
        if (low === 0) for (let q = 0; q < bays; q++) { const sg = C(['#b3332c', '#1f5fa8', '#e0a21b', '#1c7a4a', '#efece3', '#5a2d82', '#d95b1e', '#efece3', '#24282e'][Math.floor(hash(b.cx + q * 3.1, b.cz + w.L, 11) * 9)]); box(D.mid.sign, (q + .5) * bw, gh - .42, .14, bw * .92, .72, .24, sg); box(D.near.box, (q + .5) * bw, .07, .3, bw, .14, .6, C('#a5a199')); }
        if (low === 1) for (let q = 0; q <= bays; q++) box(D.mid.box, Math.min(L - .15, Math.max(.15, q * bw)), gh / 2, .04, .34, gh, .2, paint);
        if (low === 2 && w === edges.reduce((a, q) => q.rank * 100 + q.L > a.rank * 100 + a.L ? q : a) && w.room && L > 8) { box(D.mid.box, L / 2, gh - .5, 1.1, Math.min(7, L * .5), .22, 2.2, C('#d9dcdd')); for (const s of [-1, 1]) box(D.mid.box, L / 2 + s * Math.min(3.2, L * .22), gh / 2 - .3, 2, .22, gh - .6, .22, C('#b9bec1')); }
        const lg = main ? log : side.log; for (let q = 0; q < bays; q++) { const c = (run + q) % 4, X = x => (q + x / S) * bw, Wd = x => x / S * bw;
          for (let n = low >= 0 ? 1 : 0; n < f; n++) { const y0 = n ? gh + (n - 1) * fh : 0, H1 = n ? fh : gh, Y = y => y0 + (1 - y / S) * H1, r = hash(b.cx + q * 7.3, b.cz + n * 3.7, w.L);
            for (const s of lg.shade || []) if (s.i === c) box(D.near.box, X(s.x + s.w / 2), Y(s.y + 4), .22, Wd(s.w), .07, .44, pale);
            for (const s of lg.box || []) if (s.i === c && w.room) { const cx = X(s.x + s.w / 2), t = .14; for (const y of [s.y, s.y + s.h]) box(D.near.box, cx, Y(y), .16, Wd(s.w), t, .32, acc); for (const x of [s.x, s.x + s.w]) box(D.near.box, X(x), Y(s.y + s.h / 2), .16, t, s.h / S * H1, .32, acc); }
            for (const s of lg.ac || []) if (s.i === c && r < .7) { box(D.near.box, X(s.x + 15), Y(s.y + 10), .24, .82, .56, .32, C('#e8e8e4')); box(D.near.box, X(s.x + 11), Y(s.y + 10), .405, .4, .4, .01, C('#4c4f51')); }
            if (n && main && w.room) for (const s of lg.bal || []) if (s.i === c) {
              const d = s.shallow ? .9 : 1.15, cx = X(s.x + s.w / 2), bwid = Math.min(Wd(s.w) + .1, bw), pushRail = (t, dd, len, turn, hh = 1.02) => D.mid.rail.push(p[0] + ux * t + nx * dd, y0 + .06, p[1] + uz * t + nz * dd, len, hh, 1, yaw + turn, .8, .8, .78);
              box(D.mid.box, cx, y0, d / 2, bwid, .15, d, pale); const ends = [cx - bwid / 2 + .04, cx + bwid / 2 - .04];
              if (s.rail === 'solid') { box(D.mid.box, cx, y0 + .5, d - .06, bwid, .9, .11, acc); for (const t of ends) box(D.mid.box, t, y0 + .5, d / 2, .1, .9, d, acc); box(D.near.box, cx, y0 + 1, d - .06, bwid + .06, .07, .18, pale); }
              else if (s.rail === 'glass') { box(D.mid.gbox, cx, y0 + .55, d - .05, bwid, .86, .03, C('#a9c3c6')); for (const t of ends) box(D.mid.gbox, t, y0 + .55, d / 2, .03, .86, d, C('#a9c3c6')); box(D.near.box, cx, y0 + 1.02, d - .05, bwid, .05, .06, C('#c4c8ca')); }
              else { const hh = s.rail === 'cage' ? fh - .15 : 1.02; pushRail(cx, d - .04, bwid, 0, hh); for (const t of ends) pushRail(t, d / 2, d, Math.PI / 2, hh); if (s.rail === 'baluster') { box(D.mid.box, cx, y0 + 1, d - .04, bwid, .12, .2, pale); const nb = Math.round(bwid / .26); for (let j = 0; j <= nb; j++) box(D.near.box, cx - bwid / 2 + bwid * j / nb, y0 + .5, d - .04, .11, .9, .11, pale); } }
              if (kind !== 'office' && r < .22) for (let j = 0; j < 3; j++) box(D.near.box, cx - bwid * .3 + j * bwid * .2, y0 + 1.02, d - .02, bwid * .13, .5 + (j * r * 7 % 1) * .3, .05, C(['#b9443c', '#3f6fa0', '#d8a93a', '#e8e4da', '#4f8a5b', '#7a4a86'][Math.floor(r * 97 + j * 5) % 6]));
            }
          } }
      }
      run = (run + bays) % 4;
    }
    // rooftop: stair head, water tanks, plant
    U.fill(roof, b.o, b.hs, h, .1, C(['#b4afa5', '#a39d92', '#c4beb2', '#9d8f83'][Math.floor(H(12) * 4)]));
    const spot = (r, a) => { const x = b.cx + Math.cos(a) * r, z = b.cz + Math.sin(a) * r; return U.inPoly(b.o, x, z) && [0, 1.6, 3.1, 4.7].every(q => U.inPoly(b.o, x + Math.cos(q) * 1.5, z + Math.sin(q) * 1.5)) && !b.hs.some(q => U.inPoly(q, x, z)) ? [x, z] : null; }, k0 = Math.sqrt(b.A), long = edges.reduce((a, q) => q.L > a.L ? q : a), yaw = Math.atan2(-long.uz, long.ux);
    const rbox = (list, x, y, z, a, c, d, cl, dy = 0) => list.push(x, y, z, a, c, d, yaw + dy, cl[0], cl[1], cl[2]), c0 = b.A > 60 && f > 1 && spot(0, 0);
    if (c0) { const [x, z] = c0, a = kind === 'office' ? Math.min(11, k0 * .35) : Math.min(3.4, k0 * .32), d = kind === 'office' ? Math.min(8, k0 * .28) : Math.min(4.6, k0 * .4), top = h + 2.5; rbox(D.mid.box, x, h + 1.25, z, a, 2.5, d, paint); rbox(D.mid.box, x, top + .06, z, a + .4, .14, d + .4, pale); if (kind !== 'office') { const nt = 1 + Math.floor(H(13) * 2.4); for (let q = 0; q < nt; q++) tank(x + long.ux * (q - (nt - 1) / 2) * 1.35, top + .13, z + long.uz * (q - (nt - 1) / 2) * 1.35, H(14 + q)); } }
    function tank(x, y, z, r) { const c = r < .62 ? [.018, .019, .021] : r < .82 ? C('#e6e6e0') : C('#2f64a0'), s = .95 + r * .25; D.mid.tank.push(x, y, z, s, s, s, r * 6, c[0], c[1], c[2]); }
    for (let q = 0; q < (kind === 'office' ? Math.min(9, b.A / 160) : Math.min(3, b.A / 110)); q++) { const a = spot(k0 * (.24 + hash(b.cx, b.cz, 20 + q) * .2), hash(b.cx, b.cz, 40 + q) * 6.28); if (!a) continue; const r = hash(b.cx, b.cz, 60 + q);
      if (kind === 'office') rbox(D.mid.box, a[0], h + .75, a[1], 1.6 + r * 1.6, 1.5, 1.4 + r, C('#c9cccc')); else if (r < .5) { rbox(D.mid.box, a[0], h + .5, a[1], 1.5, 1, 1.5, pale); tank(a[0], h + 1, a[1], r * 1.6); } else if (r < .7) { rbox(D.near.box, a[0], h + .75, a[1], 1.9, .06, 1, C('#1d2f4a')); rbox(D.near.box, a[0], h + .4, a[1], .1, .8, .1, C('#9b9b98')); } }
    if (kind === 'house' || kind === 'flat' && f < 6) if (H(16) < .35) for (const p of b.o.slice(0, 8)) for (const j of [0, 1, 2]) D.near.box.push(p[0] + (b.cx - p[0]) * .03 + (j - 1) * .09, h + 1.4, p[1] + (b.cz - p[1]) * .03 + (j % 2) * .09, .03, 1.1, .03, 0, .22, .12, .08); // starter bars left for the next floor
  }

  F.finish = function () { const t0 = performance.now();
    for (const q of walls.values()) W.group.add(q.mesh(mat));
    const box = new T.BoxGeometry(1, 1, 1), tank = new T.CylinderGeometry(.5, .54, 1.25, window.LITE ? 7 : 12); tank.translate(0, .625, 0); { const lid = new T.CylinderGeometry(.2, .42, .22, window.LITE ? 5 : 10); lid.translate(0, 1.33, 0); const a = tank.toNonIndexed(), b = lid.toNonIndexed(), j = new T.BufferGeometry(); for (const [n, s] of [['position', 3], ['normal', 3], ['uv', 2]]) j.setAttribute(n, new T.Float32BufferAttribute([...a.attributes[n].array, ...b.attributes[n].array], s)); tank.copy(j); }
    const rail = new T.PlaneGeometry(1, 1); rail.translate(0, .5, 0); const c = document.createElement('canvas'); c.width = 256; c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 256, 9); q.fillRect(0, 62, 256, 4); q.fillRect(0, 118, 256, 6); for (let x = 2; x < 256; x += 14) q.fillRect(x, 0, 5, 128);
    const rt = new T.CanvasTexture(c); rt.colorSpace = T.SRGBColorSpace; rt.anisotropy = 4;
    const mb = new T.MeshStandardMaterial({ roughness: .85 }), ms = window.Air.flag(new T.MeshStandardMaterial({ roughness: .5 }), 'AIR_SIGN', '.6'), /* signboards are light boxes */ mg = new T.MeshStandardMaterial({ roughness: .12, metalness: .35 }), mt = new T.MeshStandardMaterial({ roughness: .55 }), mr = new T.MeshStandardMaterial({ map: rt, alphaTest: .3, side: T.DoubleSide, roughness: .5, metalness: .3 });
    const inst = (geo, mt, l, grp, shadow) => { const n = l.length / 10; if (!n) return; const M = new T.InstancedMesh(geo, mt, n), o = new T.Object3D(), cl = new T.Color(); for (let i = 0; i < n; i++) { const j = i * 10; o.position.set(l[j], l[j + 1], l[j + 2]); o.scale.set(l[j + 3], l[j + 4], l[j + 5]); o.rotation.y = l[j + 6]; o.updateMatrix(); M.setMatrixAt(i, o.matrix); M.setColorAt(i, cl.setRGB(l[j + 7], l[j + 8], l[j + 9])); } M.castShadow = shadow; M.receiveShadow = true; M.computeBoundingSphere(); grp.add(M); F.stats.instances = (F.stats.instances || 0) + n; };
    for (const d of details.values()) { const mid = new T.Group(), near = new T.Group(), slim = new T.Group(), big = [], thin = []; for (let i = 0; i < d.mid.box.length; i += 10) { const q = d.mid.box.slice(i, i + 10), z = q.slice(3, 6).sort((a, b) => a - b); (z[1] < .55 ? thin : big).push(...q); } inst(box, mb, big, mid, true); inst(box, mb, thin, slim, true); inst(box, mg, d.mid.gbox, mid, true); inst(box, ms, d.mid.sign, mid, true); inst(tank, mt, d.mid.tank, mid, true); inst(rail, mr, d.mid.rail, mid, false); inst(box, mb, d.near.box, near, true); W.group.add(mid, near, slim); F.tiles.push({ x: d.x, z: d.z, mid, near, slim }); }
    F.stats.styles = F.kinds.map(n => n + ' ' + STY[n].filter((s, i) => F.stats[n + i]).length + '/' + STY[n].length).join(', '); W.stats.facades = F.stats; walls = details = null; F.ms.finish = performance.now() - t0;
  };
  // near detail (sunshades, AC units, washing) and mid detail (balconies, parapets, tanks) switch on by distance to the tile; small things only cast shadows close by
  F.hidden = false;
  F.lod = function (x, z) { for (const t of F.tiles) { const d = Math.hypot(Math.max(0, Math.abs(t.x - x) - TILE / 2), Math.max(0, Math.abs(t.z - z) - TILE / 2)); t.near.visible = !F.hidden && d < NEAR; t.mid.visible = !F.hidden && d < MID; t.slim.visible = !F.hidden && d < THIN; for (const m of t.slim.children) m.castShadow = d < 60; for (const m of t.near.children) m.castShadow = d < 60; } };
})();
