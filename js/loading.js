// The loading screen: a skyline that lights up from left to right while the city is built, with a car driving at the edge of the light.
// Building blocks the page for a second or more at a time. The movement is therefore left to the browser's compositor (CSS transitions of `transform`), which keeps running: before each part starts, the bar is sent towards the point where that part ends, for about as long as it should take.
(function () {
  'use strict';
  const box = document.getElementById('load'), text = document.getElementById('loadt'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FILES = .12, MS = 24400; // share of the bar for fetching the files; milliseconds for a whole bar on the laptop this was tuned on (GTX 1650, first visit)
  const L = window.Loading = { log: [] };
  function go(p, ms) { box.style.setProperty('--ms', Math.round(ms) + 'ms'); box.style.setProperty('--p', p.toFixed(4)); }
  const tell = p => box.setAttribute('aria-valuenow', Math.round(p * 100));

  const BIG = { three: 1295, map: 1119, heights: 127, sky: 1404 }, ALL = 4660; let got = 0; // sizes in KB; the other files are about 20 each
  const came = e => { if (e.target.tagName !== 'SCRIPT') return; const n = /(\w+)\.js/.exec(e.target.src); got += n && BIG[n[1]] || 20; const p = FILES * Math.min(1, got / ALL); go(p, 400); tell(p); };
  document.addEventListener('load', came, true);
  L.fail = s => { text.textContent = s; box.classList.add('failed'); };
  document.addEventListener('error', e => { if (e.target.tagName === 'SCRIPT') L.fail('Part of the game could not be downloaded. Check your connection and reload.'); }, true);

  // Wait until the browser has drawn the page. A hidden tab draws nothing, so there the clock decides.
  const painted = () => new Promise(done => { const late = setTimeout(done, 200); requestAnimationFrame(() => { clearTimeout(late); setTimeout(done, 0); }); });

  // parts: a generator. Before each part it yields [what is being done, how full the bar is once that is finished, and perhaps a promise to wait for first].
  L.run = async function (parts) {
    document.removeEventListener('load', came, true); let from = FILES, real = 0, plan = 0, pace = 1;
    for (let wait; ;) {
      const t = performance.now(); if (wait) await wait; const r = parts.next(), took = performance.now() - t, last = L.log[L.log.length - 1];
      if (last) { last.push(Math.round(took)); real += took; plan += (last[1] - from) * MS; from = last[1]; if (plan > 300) pace = Math.min(20, Math.max(.2, real / plan)); tell(from); } // slower or faster than planned: the rest is stretched to match
      if (r.done) return; const [what, to] = r.value; wait = r.value[2]; L.log.push([what, to]); if (text.textContent !== what) text.textContent = what;
      go(still ? from : to, still ? 0 : (to - from) * MS * pace); await painted();
    }
  };
  L.end = () => { box.classList.add('gone'); setTimeout(() => box.remove(), 600); };
})();