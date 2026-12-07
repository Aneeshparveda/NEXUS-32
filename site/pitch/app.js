/* NEXUS-32 pitch: chapters, presenter controls and the 2D visuals. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const NX = window.NX || {}, S = NX.stage || { ok: false }, CYC = NX.cyc;
  const fmt = (x) => x.toLocaleString('en-US');
  const IMG = window.NX_IMG || {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COL = { seq: '#ff4d4d', par: '#b75bdc', pipe: '#f2e34a', mem: '#2a9df4', cpu: '#2fe39a' };
  const svgNS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(svgNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

  $$('img[data-src]').forEach((i) => { const v = IMG[i.dataset.src]; if (v) i.src = v; });

  /* ---------- fit the 1280x720 deck to the window ---------- */
  const deck = $('#deck');
  let scale = 1, offX = 0, offY = 0;
  function fit() {
    scale = Math.min(innerWidth / 1280, innerHeight / 720);
    offX = (innerWidth - 1280 * scale) / 2; offY = (innerHeight - 720 * scale) / 2;
    deck.style.transform = `translate(${-640 * scale}px, ${-360 * scale}px) scale(${scale})`;
    deck.style.left = '50%'; deck.style.top = '50%';
  }
  addEventListener('resize', fit); fit();
  const toDeck = (p) => ({ x: (p.x - offX) / scale, y: (p.y - offY) / scale });

  /* ---------- chapters ---------- */
  const chapters = {};
  const WC = ['#c8925a', '#e6edf0', '#b75bdc', '#2fe39a', '#ff4d4d', '#f2e34a', '#2fe39a', '#c8925a'];
  let cur = 1, step = 0;
  const N = 8;
  const prog = $('#prog');
  for (let i = 1; i <= N; i++) {
    const b = document.createElement('button'); b.setAttribute('aria-label', 'Chapter ' + i); b.onclick = () => go(i, 0); prog.appendChild(b);
  }
  function go(n, st) {
    n = Math.max(1, Math.min(N, n));
    const prev = cur; cur = n; step = st || 0;
    $$('.ch').forEach((c) => c.classList.toggle('on', +c.dataset.ch === n));
    $$('#prog button').forEach((b, i) => { b.setAttribute('aria-current', i + 1 === n); b.classList.toggle('done', i + 1 < n); });
    $('#where').textContent = `§${n} / ${N}`;
    if (prev !== n && !reduce) { const w = $('#wipe'); w.classList.remove('go'); w.style.setProperty('--wc', WC[n - 1]); void w.offsetWidth; w.classList.add('go'); }
    if (prev !== n && chapters[prev] && chapters[prev].leave) chapters[prev].leave();
    if (chapters[n] && chapters[n].enter) chapters[n].enter(step, prev);
    try { history.replaceState(null, '', '?ch=' + n); } catch (e) { /* file:// in older Chrome */ }
  }
  function next() { const c = chapters[cur]; if (c && c.steps && step < c.steps - 1) { step++; c.enter(step, cur); } else if (cur < N) go(cur + 1, 0); }
  function prev() { const c = chapters[cur]; if (c && c.steps && step > 0) { step--; c.enter(step, cur); } else if (cur > 1) go(cur - 1, ((chapters[cur - 1] && chapters[cur - 1].steps) || 1) - 1); }
  $$('[data-go="next"]').forEach((b) => (b.onclick = next));
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') { if (!['PageUp', 'PageDown', ' '].includes(e.key)) return; e.target.blur(); }
    const k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); prev(); }
    else if (/^[1-8]$/.test(k)) go(+k, 0);
    else if (k === 't' || k === 'T') $('#tech').classList.toggle('on');
    else if (k === 'f' || k === 'F') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }
    else if (k === 'Escape') $('#tech').classList.remove('on');
  });
  $('#techx').onclick = () => $('#tech').classList.remove('on');

  const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  // a belt of n plates one station apart: each tick they glide one station on; the last fades out, a new one fades in
  function belt(i, t, n) { const k = Math.floor(t), f = t - k, pos = (i + k + (f < 0.45 ? eio(f / 0.45) : 1)) % n; return { st: pos - 1, a: pos < 1 ? Math.max(0, pos * 2 - 1) : pos > n - 1 ? Math.max(0, (n - pos) * 2 - 1) : 1 }; } // fade only near a station

  /* a per-chapter animation loop that only runs while its chapter is on */
  function loop(fn) {
    let id = 0, last = 0;
    const tick = (t) => { const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t; if (fn(dt, t) !== false) id = requestAnimationFrame(tick); else id = 0; };
    return { start() { if (!id) { last = 0; id = requestAnimationFrame(tick); } }, stop() { cancelAnimationFrame(id); id = 0; } };
  }

  /* ---------- 3D shots ---------- */
  const SHOT = {
    hero: { cam: [0, 10.5, 19], look: [0, -1.3, 0], spin: true, amb: true, rot: -0.55, shift: 0.2 },
    dive: { cam: [0, 7.9, 0.001], look: [0, 0, 0], lift: 1, amb: true, rot: 0, shift: 0.215 },
    towerA: { cam: [3.0, 0.9, 4.2], look: [1.4, 0.02, 0], towers: true, chip: false, shift: 0.2 },
    towerB: { cam: [30, 34, 140], look: [0, 31, 0], towers: true, chip: false, log: true, shift: 0.2 },
  };
  const shot = (s, ms) => S.ok && S.shot(s, ms);

  /* §1 */
  chapters[1] = { enter() { shot(SHOT.hero, 1100); } };

  /* §2: live oscilloscope + the last-8 window */
  (function () {
    const cv = $('#scope'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const FS = 400, BEAT = 333, NBUF = 1200, TAPS = 8;
    const raw = new Float32Array(NBUF), out = new Float32Array(NBUF);
    let n = 0, filterOn = true, noiseAmt = 0.6, seed = 7;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const ecg = (k) => { const p = (k % BEAT) / BEAT, G = (c, s, a) => a * Math.exp(-(((p - c) / s) ** 2)); return G(.2, .03, .12) + G(.37, .01, -.12) + G(.4, .014, 1) + G(.43, .012, -.22) + G(.65, .05, .3); };
    const hist = [];
    function sample() {
      const v = ecg(n) + noiseAmt * (0.32 * Math.sin(2 * Math.PI * 50 * n / FS) + 0.12 * gauss()); // 50 Hz buzz: 8 samples per cycle
      hist.push(v); if (hist.length > TAPS) hist.shift();
      const avg = hist.reduce((a, b) => a + b, 0) / hist.length; // equal weights: 1/8 each
      raw.copyWithin(0, 1); raw[NBUF - 1] = v; out.copyWithin(0, 1); out[NBUF - 1] = avg; n++;
    }
    for (let i = 0; i < NBUF; i++) sample();
    const ym = (v) => H * 0.62 - v * H * 0.42;
    function draw() {
      g.clearRect(0, 0, W, H);
      g.strokeStyle = 'rgba(159,176,184,.10)'; g.lineWidth = 1;
      for (let x = 0; x <= 10; x++) { g.beginPath(); g.moveTo(x * W / 10, 0); g.lineTo(x * W / 10, H); g.stroke(); }
      for (let y = 0; y <= 6; y++) { g.beginPath(); g.moveTo(0, y * H / 6); g.lineTo(W, y * H / 6); g.stroke(); }
      const path = (a, col, lw, shift) => { g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < NBUF; i++) { const x = (i / (NBUF - 1)) * W, y = ym(a[Math.min(NBUF - 1, i + shift)]); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); };
      path(raw, 'rgba(159,176,184,.85)', 2, 0);
      if (filterOn) { path(out, 'rgba(120,200,255,.16)', 16, 4); path(out, '#ffffff', 4.5, 4); }
      const hy = ym(filterOn ? out[NBUF - 1] : raw[NBUF - 1]); g.fillStyle = 'rgba(200,146,90,.3)'; g.beginPath(); g.arc(W - 14, hy, 16, 0, 6.283); g.fill(); g.fillStyle = '#c8925a'; g.beginPath(); g.arc(W - 14, hy, 6, 0, 6.283); g.fill(); // shift by the filter's 3.5-sample delay for alignment
    }
    // the window strip: last 8 readings as bars, times 1/8, into one average
    const sv = $('#win'), bars = [], vals = [];
    el('text', { x: 0, y: 14, fill: '#9fb0b8', 'font-family': 'IBM Plex Mono', 'font-size': 13 }, sv).textContent = 'THE LAST 8 READINGS × WEIGHT 1/8 EACH → ONE CLEAN VALUE';
    for (let i = 0; i < 8; i++) {
      el('rect', { x: i * 52, y: 30, width: 40, height: 76, fill: '#16242a' }, sv);
      bars.push(el('rect', { x: i * 52, y: 68, width: 40, height: 1, fill: i === 7 ? '#c8925a' : '#9fb0b8' }, sv));
      el('text', { x: i * 52 + 20, y: 119, 'text-anchor': 'middle', fill: '#6d7f87', 'font-family': 'IBM Plex Mono', 'font-size': 12 }, sv).textContent = '×1/8';
    }
    el('text', { x: 432, y: 74, fill: '#9fb0b8', 'font-family': 'IBM Plex Mono', 'font-size': 22 }, sv).textContent = '→';
    el('rect', { x: 470, y: 30, width: 56, height: 76, fill: '#16242a' }, sv);
    const avgBar = el('rect', { x: 470, y: 68, width: 56, height: 1, fill: '#ffffff', filter: 'url(#glow)' }, sv);
    const avgTxt = el('text', { x: 540, y: 74, fill: '#ffffff', 'font-family': 'IBM Plex Mono', 'font-size': 18 }, sv);
    function strip() {
      const s = (v) => Math.max(-38, Math.min(38, v * 34));
      for (let i = 0; i < 8; i++) { const v = s(hist[i] || 0); bars[i].setAttribute('y', 68 - Math.max(v, 0)); bars[i].setAttribute('height', Math.max(1, Math.abs(v))); }
      const a = hist.reduce((x, y) => x + y, 0) / hist.length, v = s(a);
      avgBar.setAttribute('y', 68 - Math.max(v, 0)); avgBar.setAttribute('height', Math.max(1, Math.abs(v)));
      avgTxt.textContent = a.toFixed(2);
    }
    let acc = 0;
    const L = loop((dt) => { acc += dt * FS * (reduce ? 0 : 1); while (acc >= 1) { sample(); acc--; } draw(); strip(); });
    $('#noise').oninput = (e) => { noiseAmt = e.target.value / 100; if (reduce) { draw(); strip(); } };
    $('#filt').onclick = (e) => { filterOn = !filterOn; e.target.setAttribute('aria-pressed', filterOn); e.target.textContent = filterOn ? 'filter on' : 'filter off'; draw(); };
    draw(); strip();
    chapters[2] = { enter() { shot(SHOT.hero, 900); fade(0.18); L.start(); }, leave() { L.stop(); fade(1); } };
  })();
  function fade(o) { const c = $('#gl'); if (c) c.style.opacity = o; if (S.ok) S.hold(o === 0); }

  /* §3: the scale pull-back, labels follow the tower tops */
  (function () {
    const lab = $('#lab3');
    const a = document.createElement('div'), b = document.createElement('div');
    a.className = b.className = 'tlabel'; lab.append(a, b);
    a.innerHTML = `helper <b>${fmt(CYC.par)}</b> ticks <span class="stamp">true scale</span>`; b.innerHTML = `processor alone <b>${fmt(CYC.cpu)}</b> ticks`;
    a.style.color = COL.par;
    function place() {
      if (cur !== 3 || !S.ok) { a.style.display = b.style.display = 'none'; return; }
      const pa = S.project(S.helpTop), pb = S.project(S.cpuTop), da = toDeck(pa), db = toDeck(pb);
      a.style.display = pa.ok ? '' : 'none'; b.style.display = pb.ok && db.y > 60 ? '' : 'none';
      a.style.left = da.x + 'px'; a.style.top = da.y + 'px'; b.style.left = db.x + 'px'; b.style.top = db.y + 'px';
    }
    let pull = 0;
    const run = () => { if (!S.ok) return; clearTimeout(pull); S.shot(SHOT.towerA, 0); pull = setTimeout(() => cur === 3 && S.shot(SHOT.towerB, 4800), 900); };
    $('#replay3').onclick = run;
    chapters[3] = { enter() { fade(1); run(); }, leave() { clearTimeout(pull); a.style.display = b.style.display = 'none'; } };
    const old = S.onFrame; S.onFrame = () => { old && old(); place(); };
  })();

  /* §4: the real die, labelled */
  (function () {
    const BL = [
      { k: 'cpu', name: 'Manager', sub: 'RISC-V processor', u: .26, v: .54, txt: 'Runs our program: loads the readings, picks a helper, starts it and checks every answer.' },
      { k: 'mem', name: 'Weight memory', sub: 'block RAM', u: .62, v: .72, txt: 'Holds the 8 weights and hands them to whichever helper is running.' },
      { k: 'seq', name: 'One chef', sub: 'sequential', u: .72, v: .78, txt: 'One multiplier doing the 8 multiplications one after another. The smallest helper.' },
      { k: 'par', name: 'Eight chefs', sub: 'parallel', u: .45, v: .64, txt: 'Eight multipliers working at the same time, then adding up together. The fastest helper in our race.' },
      { k: 'pipe', name: 'Assembly line', sub: 'pipelined', u: .6, v: .88, txt: 'The work cut into small stations; each passes its result along, like a production line.' },
    ];
    const lg = $('#legend4'), card = $('#card4'), svg = $('#lead4');
    const marks = S.ok ? BL.map((b) => S.dieMark(b.u, b.v)) : [], edge = S.ok ? S.dieMark(0, 0.5) : null;
    let hi = -1, landed = false, landT = 0;
    BL.forEach((b, i) => {
      const btn = document.createElement('button');
      btn.innerHTML = `<i style="background:${COL[b.k]}"></i><span>${b.name}</span><small>${b.sub}</small>`;
      btn.onmouseenter = btn.onfocus = () => { hi = i; card.textContent = b.txt; $$('button', lg).forEach((x, j) => x.classList.toggle('hl', j === i)); draw(); };
      btn.onclick = btn.onmouseenter;
      lg.appendChild(btn);
    });
    function pts() {
      if (S.ok) return marks.map((m) => toDeck(S.project(m)));
      const r = { x: 820, y: 96, h: 540, w: 540 * (IMG.dieW || 374) / (IMG.dieH || 599) };
      return BL.map((b) => ({ x: r.x + b.u * r.w, y: r.y + b.v * r.h }));
    }
    const leftX = () => (edge ? toDeck(S.project(edge)).x : 820);
    const G = BL.map((b) => {
      const g = el('g', {}, svg);
      return { g, path: el('path', { fill: 'none', 'stroke-width': 1 }, g), halo: el('circle', { r: 9, fill: 'none', stroke: 'rgba(5,10,12,.8)', 'stroke-width': 7 }, g), ring: el('circle', { fill: 'none', stroke: COL[b.k], 'stroke-width': 3 }, g) };
    });
    let rows = null; // legend row ends in deck units, read once (layout reads only here)
    const readRows = () => (rows = $$('button', lg).map((btn) => { const q = btn.getBoundingClientRect(); return toDeck({ x: q.right, y: q.top + q.height / 2 }); }));
    addEventListener('resize', () => (rows = null));
    function draw() {
      const show = cur === 4 && landed;
      svg.style.display = show ? '' : 'none';
      if (!show) return;
      if (!rows) readRows();
      const P = pts(), LX = leftX();
      BL.forEach((b, i) => {
        const on = i === hi, s = G[i], x0 = rows[i].x + 8, y0 = rows[i].y;
        s.g.style.display = hi >= 0 && !on ? 'none' : '';
        const gx = Math.max(LX - 8 - i * 4, x0 + 6);
        s.path.setAttribute('d', `M${x0},${y0} L${gx},${y0} L${gx},${P[i].y} L${P[i].x},${P[i].y}`);
        s.path.setAttribute('stroke', on ? '#e6edf0' : 'rgba(230,237,240,.5)');
        s.halo.setAttribute('cx', P[i].x); s.halo.setAttribute('cy', P[i].y);
        s.ring.setAttribute('cx', P[i].x); s.ring.setAttribute('cy', P[i].y); s.ring.setAttribute('r', on ? 11 : 9);
      });
    }
    chapters[4] = {
      enter() { fade(1); hi = -1; clearTimeout(landT); landed = reduce || !S.ok; card.style.opacity = landed ? 1 : 0; rows = null; landT = landed ? setTimeout(() => { rows = null; draw(); }, 600) /* re-read rows after the text rise settles */ : setTimeout(() => { landed = true; card.style.opacity = 1; draw(); }, 2150); card.textContent = 'Point at a block to see what it does.'; $$('button', lg).forEach((x) => x.classList.remove('hl')); if (S.ok) { S.shot(SHOT.dive, 2200); } draw(); },
      leave() { clearTimeout(landT); svg.style.display = 'none'; },
    };
    const old = S.onFrame; if (S.ok) S.onFrame = () => { old && old(); if (cur === 4) draw(); };
  })();

  /* §5: three machines + their share of the 90 multiplier blocks */
  (function () {
    const M = [
      { k: 'seq', name: 'One chef', what: 'One multiplier does the 8 multiplications one after another.', dsp: 4, cost: 'smallest · slowest' },
      { k: 'par', name: 'Eight chefs', what: 'Eight multipliers work at the same time, then add up together.', dsp: 32, cost: 'fastest answer · biggest' },
      { k: 'pipe', name: 'Assembly line', what: 'The work is cut into small stations that pass it along.', dsp: 32, cost: 'very short steps · must stay fed' },
    ];
    const box = $('#mach'), anim = [];
    M.forEach((m, mi) => {
      const d = document.createElement('div'); d.className = 'mach'; d.style.setProperty('--c', COL[m.k]); d.tabIndex = 0; d.setAttribute('role', 'button');
      d.innerHTML = `<h3>${m.name}</h3><div class="what">${m.what}</div>`;
      const s = el('svg', { viewBox: '0 0 360 120' }); d.appendChild(s); const GL = { filter: 'url(#glow)' };
      const g = document.createElement('div'); g.className = 'dsp';
      for (let i = 0; i < 90; i++) { const t = document.createElement('i'); if (i < m.dsp) { t.className = 'on'; t.style.setProperty('--d', i); } g.appendChild(t); }
      d.appendChild(g);
      const c = document.createElement('div'); c.className = 'cost mono'; c.innerHTML = `<b>${m.dsp}</b> of 90 multiplier blocks · ${m.cost} <span class="stamp st-r">vivado report</span>`; d.appendChild(c);
      d.onclick = d.onkeydown = (e) => { if (e.type === 'keydown' && e.key !== 'Enter') return; const sel = d.classList.toggle('sel'); $$('.mach', box).forEach((x) => x !== d && x.classList.remove('sel')); box.classList.toggle('focus', sel); };
      box.appendChild(d);
      // inputs: 8 reading squares
      const ins = []; for (let i = 0; i < 8; i++) ins.push(el('rect', { x: 6 + i * 18, y: 50, width: 12, height: 12, fill: '#56676f' }, s));
      const colr = COL[m.k];
      if (m.k === 'seq') {
        const mul = el('circle', Object.assign({ cx: 230, cy: 56, r: 20, fill: 'none', stroke: colr, 'stroke-width': 3 }, GL), s); const pk = el('circle', Object.assign({ r: 5, fill: '#fff' }, GL), s);
        el('text', { x: 230, y: 63, 'text-anchor': 'middle', fill: colr, 'font-size': 22, 'font-family': 'IBM Plex Mono' }, s).textContent = '×';
        const outR = el('rect', { x: 300, y: 46, width: 22, height: 22, fill: 'none', stroke: '#e6edf0' }, s);
        anim.push((t) => { const k = Math.floor(t / 0.32) % 10, f = eio((t / 0.32) % 1); pk.setAttribute('cx', k < 8 ? 12 + k * 18 + f * (208 - 12 - k * 18) : 252 + f * 46); pk.setAttribute('cy', 56); pk.style.opacity = k < 8 ? 1 : k === 8 ? 1 : 0; ins.forEach((r, i) => r.setAttribute('fill', i === k ? colr : i < k ? '#2b393f' : '#56676f')); mul.setAttribute('fill', k < 8 ? colr + '55' : 'none'); outR.setAttribute('fill', k >= 8 ? '#e6edf0' : 'none'); });
      } else if (m.k === 'par') {
        const muls = [], pks = []; for (let i = 0; i < 8; i++) { muls.push(el('circle', Object.assign({ cx: 175 + (i % 4) * 30, cy: 34 + Math.floor(i / 4) * 44, r: 11, fill: 'none', stroke: colr, 'stroke-width': 2.5 }, GL), s)); } for (let i = 0; i < 8; i++) pks.push(el('circle', { r: 4, fill: '#fff' }, s));
        const sum = el('circle', { cx: 316, cy: 56, r: 14, fill: 'none', stroke: '#e6edf0', 'stroke-width': 2 }, s);
        el('text', { x: 316, y: 62, 'text-anchor': 'middle', fill: '#e6edf0', 'font-size': 16, 'font-family': 'IBM Plex Mono' }, s).textContent = 'Σ';
        anim.push((t) => { const p = (t % 1.6) / 1.6; pks.forEach((c, i) => { const mx = 175 + (i % 4) * 30, my = 34 + Math.floor(i / 4) * 44, a = eio(Math.max(0, Math.min(1, (p - 0.1) / 0.3))), b = eio(Math.max(0, Math.min(1, (p - 0.45) / 0.3))); c.setAttribute('cx', a < 1 ? 150 + (mx - 150) * a : mx + (316 - mx) * b); c.setAttribute('cy', a < 1 ? 56 + (my - 56) * a : my + (56 - my) * b); c.style.opacity = p > 0.1 && p < 0.78 ? 1 : 0; }); ins.forEach((r) => r.setAttribute('fill', p < 0.35 ? colr : '#2b393f')); muls.forEach((c) => c.setAttribute('fill', p > 0.2 && p < 0.6 ? colr + '66' : 'none')); sum.setAttribute('fill', p > 0.55 ? '#e6edf066' : 'none'); });
      } else {
        const st = []; for (let i = 0; i < 4; i++) st.push(el('rect', Object.assign({ x: 166 + i * 46, y: 40, width: 36, height: 32, fill: 'none', stroke: colr, 'stroke-width': 2.5 }, GL), s));
        const plates = []; for (let i = 0; i < 5; i++) plates.push(el('circle', { cx: 0, cy: 56, r: 7, fill: colr }, s));
        anim.push((t) => { const tick = t / 0.5; plates.forEach((p, i) => { const b = belt(i, tick, 5); p.setAttribute('cx', 184 + b.st * 46); p.style.opacity = b.a; }); ins.forEach((r, i) => r.setAttribute('fill', i === Math.floor(tick) % 8 ? colr : '#56676f')); });
      }
    });
    const L = loop((dt, t) => { anim.forEach((f) => f(t / 1000)); });
    chapters[5] = { enter() { fade(0); if (reduce) anim.forEach((f) => f(0.9)); else L.start(); }, leave() { L.stop(); fade(1); } };
  })();

  /* §6: the race (real cycles, slowed x10,000) + why the line came second */
  (function () {
    const R = [{ k: 'seq', name: 'One chef' }, { k: 'par', name: 'Eight chefs' }, { k: 'pipe', name: 'Assembly line' }];
    R.forEach((r) => (r.us = CYC[r.k] / 50)); // cycles at 50 MHz -> microseconds
    const lanes = $('#lanes');
    R.forEach((r) => {
      const d = document.createElement('div'); d.className = 'lane'; d.style.setProperty('--c', COL[r.k]);
      d.innerHTML = `<div class="nm">${r.name}</div><div class="trk"><div class="fill"></div><div class="tok"></div></div><div class="tm">0.0 µs</div><div class="rk"></div>${r.k === 'par' ? '<div class="flag">FASTEST</div>' : ''}`;
      r.row = d; r.idx = R.indexOf(r); r.rk = $('.rk', d); r.rank = R.filter((o) => o.us < r.us).length; r.rk.textContent = ['1st', '2nd', '3rd'][r.rank]; d.classList.toggle('gold', r.rank === 0); if (r.k === 'par') { r.flag = $('.flag', d); $('.trk', d).appendChild(r.flag); } r.tok = $('.tok', d); r.fill = $('.fill', d); r.tm = $('.tm', d); r.trk = $('.trk', d); lanes.appendChild(d);
    });
    let t0 = 0, racing = false, done = false; // done: all three lanes reached the finish
    const L = loop((dt, now) => {
      const el2 = (now - t0) / 1000; let all = true;
      R.forEach((r) => {
        const T = r.us / 100; // seconds at x10,000 slow-down: 287 us -> 2.87 s
        const p = Math.min(1, el2 / T); if (p < 1) all = false;
        r.tok.style.transform = `translateX(${p * r.trk.clientWidth - 9}px)`; if (p >= 1) r.row.classList.add('fin'); r.fill.style.transform = `scaleX(${p})`;
        r.tm.textContent = (p * r.us).toFixed(1) + ' µs';
        r.tm.style.color = p >= 1 ? COL[r.k] : '';
      });
      if (all) { R.forEach((r) => (r.row.style.transform = `translateY(${(r.rank - r.idx) * 62}px)`)); racing = false; done = true; $('#take').style.opacity = 1; $('#race').textContent = 'Race again'; return false; }
    });
    function start() { R.forEach((r) => { r.row.style.transform = ''; r.row.classList.remove('fin'); r.tok.style.transform = 'translateX(-9px)'; r.fill.style.transform = 'scaleX(0)'; r.tm.textContent = '0.0 µs'; r.tm.style.color = ''; }); t0 = performance.now(); racing = true; done = false; $('#take').style.opacity = 0; $('#race').textContent = 'Racing…'; if (reduce) { t0 -= 4000; } L.start(); }
    $('#race').onclick = start;
    // the belt: 4 stations, one job at a time vs kept full
    const svg = $('#belt'); let full = false;
    const st = []; for (let i = 0; i < 4; i++) st.push(el('rect', { x: 10 + i * 94, y: 26, width: 80, height: 56, fill: 'none', stroke: COL.pipe, 'stroke-width': 2, filter: 'url(#glow)' }, svg));
    const plates = []; for (let i = 0; i < 5; i++) plates.push(el('circle', { cx: 50 + i * 94, cy: 54, r: 12, fill: COL.pipe }, svg));
    const lab = el('text', { x: 10, y: 112, fill: '#9fb0b8', 'font-family': 'IBM Plex Mono', 'font-size': 14 }, svg);
    let bt = 0;
    const B = loop((dt) => {
      bt += dt * (reduce ? 0 : 1.6);
      plates.forEach((p, i) => { if (!full && i) { p.style.opacity = 0; return; } const b = belt(i, bt, 5); p.setAttribute('cx', 50 + b.st * 94); p.style.opacity = b.a; });
      lab.textContent = full ? 'a result leaves every tick' : 'one plate at a time: waits for the manager';
    });
    function setFeed(f) {
      full = f; $('#feed1').setAttribute('aria-pressed', !f); $('#feedF').setAttribute('aria-pressed', f);
      $('#feedtxt').innerHTML = f ? 'Kept full, the same helper gives <b>1 result every tick</b>. <span class="stamp st-s">simulation</span>' : 'On the board it was fed one block at a time: about <b>9 ticks per result</b>. <span class="stamp st-m">measured</span>';
    }
    $('#feed1').onclick = () => setFeed(false); $('#feedF').onclick = () => setFeed(true); setFeed(false);
    chapters[6] = {
      steps: 2,
      enter(s) { fade(0); $('#why').style.opacity = s ? 1 : 0.0; $('#why').style.visibility = s ? 'visible' : 'hidden'; $('.foot', $('[data-ch="6"]')).style.opacity = s ? 1 : 0; if (!racing && (!s || !done)) start(); if (s) B.start(); else B.stop(); },
      leave() { L.stop(); B.stop(); racing = false; fade(1); },
    };
  })();

  /* §7: both columns roll and land on the same digits in the same frame */
  (function () {
    const cells = $$('#cmp td.n'), lis = $$('#ladder li');
    cells.forEach((c, i) => (c.dataset.t = CYC[['seq', 'par', 'pipe'][i >> 1]])); // two cells per row: sim, board
    let t0 = 0;
    const L = loop((dt, now) => {
      const p = Math.min(1, (now - t0) / 2200), e = 1 - Math.pow(1 - p, 3);
      cells.forEach((c) => (c.textContent = fmt(Math.round(+c.dataset.t * e))));
      lis.forEach((li, i) => li.classList.toggle('lit', p > 0.2 + i * 0.16));
      if (p >= 1) { $('#cmp').classList.add('done'); lis.forEach((li) => li.classList.add('lit')); return false; }
    });
    chapters[7] = { enter() { fade(0); $('#cmp').classList.remove('done'); lis.forEach((li) => li.classList.remove('lit')); t0 = performance.now() - (reduce ? 3000 : 0); L.start(); }, leave() { L.stop(); fade(1); } };
  })();

  /* §8 */
  chapters[8] = { enter() { fade(1); shot(SHOT.hero, 1400); } };

  /* start: ?ch=N[&st=S] */
  const m = /[?&]ch=(\d)/.exec(location.search), st = /[?&]st=(\d)/.exec(location.search);
  if (S.ok) S.shot(SHOT.hero, 0);
  go(m ? +m[1] : 1, st ? +st[1] : 0);
})();
