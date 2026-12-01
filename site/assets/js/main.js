/* Infusions Lab — interactions & motion */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDark = () => root.dataset.theme === 'dark';

  /* ------------------------------------------------------------------
     Brand mark geometry (from the logo file, units = logo px)
  ------------------------------------------------------------------ */
  const MARK = [
    [[31.56,28.29],[49.49,28.29],[49.82,28.47],[49.85,28.84],[35.27,62.07],[34.43,62.62],[16.5,62.62],[16.17,62.44],[16.14,62.07],[30.72,28.84]],
    [[15.42,9.12],[33.35,9.12],[33.68,9.3],[33.71,9.67],[19.13,42.9],[18.29,43.45],[0.36,43.45],[0.03,43.27],[0,42.9],[14.58,9.67]],
    [[43.94,0],[61.32,0],[61.65,0.18],[61.68,0.55],[51.82,23.04],[50.98,23.59],[33.6,23.59],[33.27,23.41],[33.24,23.04],[43.1,0.55]]
  ];
  const MW = 61.7, MH = 62.62;
  const inMark = (x, y) => MARK.some(p => {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xi, yi] = p[i], [xj, yj] = p[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  });

  /* ------------------------------------------------------------------
     Theme
  ------------------------------------------------------------------ */
  const themeBtn = $('#themeToggle');
  const metaTheme = $('meta[name="theme-color"]');
  function applyTheme(t) {
    root.dataset.theme = t;
    try { localStorage.setItem('il-theme', t); } catch (e) {}
    metaTheme && metaTheme.setAttribute('content', t === 'dark' ? '#151515' : '#FFFFFF');
    document.dispatchEvent(new CustomEvent('themechange', { detail: t }));
  }
  themeBtn.addEventListener('click', (e) => {
    const next = isDark() ? 'light' : 'dark';
    const r = themeBtn.getBoundingClientRect();
    root.style.setProperty('--vt-x', (r.left + r.width / 2) + 'px');
    root.style.setProperty('--vt-y', (r.top + r.height / 2) + 'px');
    if (document.startViewTransition && !reduced) document.startViewTransition(() => applyTheme(next));
    else applyTheme(next);
  });
  metaTheme && metaTheme.setAttribute('content', isDark() ? '#151515' : '#FFFFFF');

  /* ------------------------------------------------------------------
     Header state, scroll progress, mobile menu
  ------------------------------------------------------------------ */
  const header = $('#header');
  const progress = $('.progress span');
  let lastY = 0;
  function onScrollHeader() {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 40);
    const goingDown = y > lastY && y > 700;
    header.classList.toggle('is-hidden', goingDown && !document.body.classList.contains('menu-open'));
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
  }
  const menuBtn = $('#menuToggle');
  menuBtn.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  $$('.nav a').forEach(a => a.addEventListener('click', () => {
    document.body.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
  }));

  /* ------------------------------------------------------------------
     Reveal on scroll (+ stagger) and counters
  ------------------------------------------------------------------ */
  $$('[data-stagger]').forEach(group => {
    [...group.children].forEach((el, i) => el.style.setProperty('--d', (i * 90) + 'ms'));
  });
  $$('.steps .step').forEach((el, i) => { el.style.setProperty('--i', i); el.style.setProperty('--d', (i * 110) + 'ms'); });

  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = 1;
    const end = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0), comma = el.dataset.format === 'comma';
    const fmt = v => { const s = v.toFixed(dec); return comma ? Number(s).toLocaleString('en-US') : s; };
    if (reduced) { el.textContent = fmt(end); return; }
    const t0 = performance.now(), dur = 1600;
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(end * e);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* Motion (motion.dev — the vanilla build of Framer Motion) drives entrances when available */
  const M = window.Motion;
  const useMotion = !!(M && M.animate && !reduced);
  if (useMotion) root.classList.add('has-motion');
  const SPRING = { type: 'spring', stiffness: 70, damping: 18, mass: 1 };
  function revealEl(el) {
    if (el.dataset.shown) return;
    el.dataset.shown = 1;
    el.classList.add('in');
    $$('[data-count]', el).forEach(countUp);
    if (el.matches('[data-count]')) countUp(el);
    if (!useMotion || el.classList.contains('reveal-mask')) return;
    const delay = parseFloat(el.style.getPropertyValue('--d')) / 1000 || 0;
    const base = el.classList.contains('step') ? (+getComputedStyle(el).getPropertyValue('--i') || 0) * -24 : 0;
    M.animate(el, { opacity: [0, 1], y: [base + 48, base], scale: [0.985, 1] }, { ...SPRING, delay, opacity: { duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] } });
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { revealEl(en.target); io.unobserve(en.target); } });
  }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
  $$('[data-reveal]').forEach(el => {
    // fully clipped elements never "intersect", so watch their parent instead
    if (el.classList.contains('reveal-mask')) {
      const mo = new IntersectionObserver(es => { if (es[0].isIntersecting) { revealEl(el); mo.disconnect(); } }, { threshold: 0.15 });
      mo.observe(el.parentElement);
    } else io.observe(el);
  });
  $$('[data-count]').forEach(el => { if (!el.closest('[data-reveal]')) io.observe(el); });

  /* Hero entrance */
  function heroIn() {
    const items = $$('[data-hero]');
    if (!useMotion) { root.classList.remove('pre-anim'); return; }
    items.forEach(el => { el.style.opacity = 0; });
    root.classList.remove('pre-anim');
    items.forEach(el => {
      const i = +el.dataset.hero;
      if (el.classList.contains('hl')) {
        M.animate(el, { opacity: [0, 1], y: ['105%', '0%'], rotate: [3, 0] }, { duration: 1.1, delay: 0.15 + i * 0.12, ease: [0.16, 1, 0.3, 1] });
      } else {
        M.animate(el, { opacity: [0, 1], y: [24, 0], filter: ['blur(6px)', 'blur(0px)'] }, { duration: 0.9, delay: 0.25 + i * 0.1, ease: [0.16, 1, 0.3, 1] });
      }
    });
  }
  heroIn();

  /* ------------------------------------------------------------------
     Isometric program illustrations
  ------------------------------------------------------------------ */
  const P = (x, y, z) => [(x - y) * 0.866, (x + y) * 0.5 - z];
  const cub = (x, y, z, w, d, h) => ({
    k: x + y + z * 0.01,
    top: [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]],
    right: [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]],
    front: [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]]
  });
  const SCENES = [
    [cub(0,0,0,64,64,10), cub(16,16,10,32,32,8)],
    [cub(0,0,0,60,60,8), cub(0,0,20,60,60,8), cub(0,0,40,60,60,8)],
    [cub(0,0,0,22,44,16), cub(22,0,0,22,44,34), cub(44,0,0,22,44,52)],
    [cub(0,20,0,16,16,18), cub(24,20,0,16,16,36), cub(48,20,0,16,16,56)],
    [cub(0,0,0,30,30,30), cub(44,44,0,30,30,30), cub(22,22,30,30,30,5)],
    [cub(0,0,0,54,54,40), cub(20,20,40,14,14,16)],
    [cub(0,10,0,18,44,18), cub(28,10,0,18,44,34), cub(56,10,0,18,44,18)],
    [cub(0,0,0,44,44,22), cub(14,14,44,16,16,16)]
  ];
  function isoSVG(scene) {
    const items = [...scene].sort((a, b) => a.k - b.k);
    let mnX = 1e9, mnY = 1e9, mxX = -1e9, mxY = -1e9;
    items.forEach(c => ['top', 'right', 'front'].forEach(f => c[f].forEach(p => {
      const [x, y] = P(...p); mnX = Math.min(mnX, x); mxX = Math.max(mxX, x); mnY = Math.min(mnY, y); mxY = Math.max(mxY, y);
    })));
    const pad = 2, W = mxX - mnX + pad * 2, H = mxY - mnY + pad * 2;
    const path = pts => 'M' + pts.map(p => { const [x, y] = P(...p); return (x - mnX + pad).toFixed(1) + ' ' + (y - mnY + pad).toFixed(1); }).join(' L') + ' Z';
    const groups = items.map(c => `<g class="layer"><path class="f-side" d="${path(c.front)}"/><path class="f-side" d="${path(c.right)}"/><path class="f-top" d="${path(c.top)}"/></g>`).join('');
    return `<svg viewBox="0 0 ${W.toFixed(1)} ${H.toFixed(1)}" aria-hidden="true">${groups}</svg>`;
  }
  $$('.iso').forEach(el => { el.innerHTML = isoSVG(SCENES[+el.dataset.scene] || SCENES[0]); });

  /* ------------------------------------------------------------------
     ASCII mark engine
  ------------------------------------------------------------------ */
  const CH = '{}[]()/\\|<>-_=+*;:!?~^XYZQ0OCUJLtfjrxnuvczmwqpdbkhao';
  const rnd = () => CH[(Math.random() * CH.length) | 0];
  function makeMask(cols, rows, markRows, c0, r0, cw = 6.6, lh = 13) {
    const sc = markRows * lh / MH;
    const grid = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        const x = ((c - c0) + 0.5) * cw / sc, y = ((r - r0) + 0.5) * lh / sc;
        row.push(x >= 0 && x <= MW && y >= 0 && y <= MH && inMark(x, y));
      }
      grid.push(row);
    }
    return grid;
  }
  function render(grid, prob) {
    return grid.map((row, r) => row.map((on, c) => prob(on, c, r) ? rnd() : ' ').join('')).join('\n');
  }
  function near(grid, c, r) {
    for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0]]) { if (grid[r + dr] && grid[r + dr][c + dc]) return true; }
    return false;
  }
  const asciiSets = [];
  function buildAscii() {
    // Hero
    const hc = $('[data-ascii="hero-core"]'), ht = $('[data-ascii="hero-trail"]');
    if (hc) {
      const cols = 84, rows = 46, mr = 38, mWc = Math.round(mr * 13 / MH * MW / 6.6);
      const g = makeMask(cols, rows, mr, Math.floor((cols - mWc) / 2), Math.floor((rows - mr) / 2));
      hc.textContent = render(g, on => on);
      ht.textContent = render(g, (on, c, r) => !on && (near(g, c, r) ? Math.random() < .35 : Math.random() < (0.45 * Math.exp(-Math.pow((r - (rows * .7 + 4 * Math.sin(c / 8))) / 2.5, 2)) * Math.max(0, Math.min(1, (c - cols * .45) / (cols * .3))) + .02)));
      asciiSets.push({ el: hc, grid: g, box: $('.hero-ascii'), base: [cols * 6.6, rows * 13] });
    }
    // Footer
    const fc = $('[data-ascii="foot-core"]'), ft = $('[data-ascii="foot-trail"]');
    if (fc) {
      const cols = 196, rows = 38, mr = 38, mWc = Math.round(mr * 13 / MH * MW / 6.6), c0 = cols - mWc - 8;
      const g = makeMask(cols, rows, mr, c0, 0);
      const streams = [{ y: .3, a: 3.5, w: 4.5, f: .035 }, { y: .55, a: 4, w: 6, f: .028 }, { y: .78, a: 3, w: 4, f: .042 }];
      fc.textContent = render(g, on => on && Math.random() < .97);
      ft.textContent = render(g, (on, c, r) => {
        if (on) return false;
        const px = c * 6.6, py = r * 13;
        if (Math.abs(px + 70 - 650) < 180 && Math.abs(py - 270) < 62) return false;
        if (near(g, c, r)) return Math.random() < .6;
        const left = Math.max(0, c0 - c);
        let sv = 0; streams.forEach(s => { const ce = rows * s.y + s.a * Math.sin(c * s.f * Math.PI * 2 / (1 + left / 400)); sv = Math.max(sv, Math.exp(-Math.pow((r - ce) / s.w, 2))); });
        const band = Math.exp(-Math.pow((r - rows * .52) / (rows * .38), 2)), fade = Math.exp(-left / 260);
        return Math.random() < (c < c0 ? Math.min(.85, .75 * sv * fade + .22 * band * fade + .04) : .05);
      });
      asciiSets.push({ el: fc, grid: g });
    }
    // Industry crops (dark)
    const crops = { tall: [44, -40, 300], wide: [30, 250, 40], 'small-a': [26, 110, 220], 'small-b': [30, 96, 216] };
    $$('.ind-visual').forEach(v => {
      const [mr, ax, ay] = crops[v.dataset.visual] || crops['small-a'];
      const cols = Math.ceil(mr * 1.35), rows = mr + 4;
      const g = makeMask(cols, rows, mr, 0, 0, 5.4, 10);
      const pre = document.createElement('pre');
      pre.className = 'ascii';
      pre.style.cssText = `position:absolute;left:${ax}px;top:${ay}px;`;
      pre.textContent = render(g, on => on ? Math.random() < .96 : Math.random() < .03);
      v.appendChild(pre);
    });
  }
  buildAscii();
  function fitHeroAscii() {
    asciiSets.forEach(s => {
      if (!s.box) return;
      const w = s.box.clientWidth; if (!w) return;
      const k = w / s.base[0];
      $$('.ascii', s.box).forEach(p => { p.style.transform = `scale(${k})`; p.style.transformOrigin = '0 0'; });
    });
  }
  // flicker: swap a few characters per frame inside the mark
  let flickerOn = !reduced;
  const visible = new Set();
  const vio = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
  asciiSets.forEach(s => vio.observe(s.el));
  let lastF = 0;
  function flicker(now) {
    if (flickerOn && now - lastF > 80) {
      lastF = now;
      asciiSets.forEach(s => {
        if (!visible.has(s.el)) return;
        if (s.box && !isDark()) return;
        const lines = s.el.textContent.split('\n');
        for (let n = 0; n < 26; n++) {
          const r = (Math.random() * s.grid.length) | 0, row = s.grid[r];
          const c = (Math.random() * row.length) | 0;
          if (!row[c]) continue;
          const L = lines[r];
          lines[r] = L.slice(0, c) + (Math.random() < .08 ? ' ' : rnd()) + L.slice(c + 1);
        }
        s.el.textContent = lines.join('\n');
      });
    }
    requestAnimationFrame(flicker);
  }
  requestAnimationFrame(flicker);

  /* ------------------------------------------------------------------
     Glass panes (light industry visuals)
  ------------------------------------------------------------------ */
  let gid = 0;
  function glass(w, h, panes) {
    let defs = '', body = '';
    panes.forEach(([x, y, pw, ph, k], i) => {
      const id = 'gl' + (gid++);
      defs += `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C7323B" stop-opacity="${0.92 - i * 0.12}"/><stop offset="1" stop-color="#F7D3D3" stop-opacity="${0.35 - i * 0.04}"/></linearGradient>`;
      body += `<path d="M${x + k} ${y} L${x + k + pw} ${y} L${x + pw} ${y + ph} L${x} ${y + ph} Z" fill="url(#${id})" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>`;
    });
    return `<svg class="glass" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;
  }
  const GL = {
    tall: glass(300, 380, [[30, 40, 120, 330, 90], [90, 80, 110, 300, 90], [150, 130, 100, 250, 80]]),
    wide: glass(240, 230, [[20, 30, 150, 60, 40], [45, 85, 150, 60, 40], [70, 140, 150, 60, 40]]),
    'small-a': glass(122, 86, [[7, 29, 43, 50, 18], [43, 14, 43, 65, 18], [79, 0, 36, 79, 18]]),
    'small-b': glass(122, 86, [[14, 7, 29, 79, 22], [43, 18, 29, 68, 22], [72, 29, 29, 57, 22]])
  };

  /* ------------------------------------------------------------------
     Featured case: photo clipped by the brand mark
  ------------------------------------------------------------------ */
  const clip = $('#markClipPath');
  if (clip) {
    clip.setAttribute('d', MARK.map(p => 'M' + p.map(([x, y]) => (x / MW).toFixed(4) + ' ' + (y / MH).toFixed(4)).join(' L') + ' Z').join(' '));
    const svg = clip.closest('svg');
    svg.querySelector('defs').insertAdjacentHTML('beforeend', '<linearGradient id="mpGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="mpa"/><stop offset="1" class="mpb"/></linearGradient>');
  }

  /* ------------------------------------------------------------------
     Marquee (clients): duplicate for a seamless loop
  ------------------------------------------------------------------ */
  $$('.marquee-track').forEach(t => {
    [...t.children].forEach(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.querySelectorAll('a').forEach(a => a.tabIndex = -1); t.appendChild(k); });
    t.style.setProperty('--marquee-s', Math.max(30, t.scrollWidth / 60) + 's');
  });

  /* ------------------------------------------------------------------
     Carousels (process steps + testimonials)
  ------------------------------------------------------------------ */
  function carousel(name) {
    const track = $(`[data-track="${name}"]`);
    if (!track) return;
    const items = [...track.children];
    const prev = $(`[data-prev="${name}"]`), next = $(`[data-next="${name}"]`);
    const pills = $$(`[data-pills="${name}"] .pill`), counter = $(`[data-counter="${name}"]`);
    const line = name === 'process' ? $('.timeline-line') : null;
    let idx = 0;
    const padL = () => parseFloat(getComputedStyle(track).paddingLeft) || 0;
    const go = i => {
      i = Math.max(0, Math.min(items.length - 1, i));
      track.scrollTo({ left: items[i].offsetLeft - padL(), behavior: reduced ? 'auto' : 'smooth' });
    };
    const update = () => {
      const x = track.scrollLeft + padL();
      let best = 0, bd = 1e9;
      items.forEach((it, i) => { const d = Math.abs(it.offsetLeft - x); if (d < bd) { bd = d; best = i; } });
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      idx = atEnd ? items.length - 1 : best;
      items.forEach((it, i) => it.classList.toggle('is-active', i === idx));
      pills.forEach((p, i) => p.classList.toggle('is-active', i === idx));
      if (counter) counter.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0');
      if (line) line.style.setProperty('--tp', ((idx + 1) / items.length).toFixed(3));
      if (prev) prev.disabled = idx === 0;
      if (next) next.disabled = idx === items.length - 1;
    };
    prev && prev.addEventListener('click', () => go(idx - 1));
    next && next.addEventListener('click', () => go(idx + 1));
    pills.forEach(p => p.addEventListener('click', () => go(+p.dataset.go)));
    let raf;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    // mouse drag
    let down = false, sx = 0, sl = 0, moved = false;
    track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; });
    window.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; track.classList.add('is-dragging'); } track.scrollLeft = sl - dx; });
    window.addEventListener('pointerup', () => { if (!down) return; down = false; track.classList.remove('is-dragging'); if (moved) go(Math.round((track.scrollLeft) / (items[0].offsetWidth + 18))); });
    track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    update();
  }
  carousel('process');
  carousel('quotes');

  /* ------------------------------------------------------------------
     Hero tabs autoplay
  ------------------------------------------------------------------ */
  const tabs = $$('.hero-tab');
  let tabI = 0, tabTimer;
  const TAB_MS = 5000;
  root.style.setProperty('--tab-ms', TAB_MS + 'ms');
  function setTab(i) {
    tabI = (i + tabs.length) % tabs.length;
    tabs.forEach((t, k) => { t.classList.toggle('is-active', k === tabI); t.setAttribute('aria-selected', k === tabI); const b = t.querySelector('.bar'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; });
  }
  function autoplay() { clearInterval(tabTimer); if (!reduced) tabTimer = setInterval(() => setTab(tabI + 1), TAB_MS); }
  tabs.forEach((t, i) => t.addEventListener('click', () => { setTab(i); autoplay(); }));
  autoplay();

  /* ------------------------------------------------------------------
     Terminal typing + option select
  ------------------------------------------------------------------ */
  const term = $('#terminal');
  if (term) {
    const lines = $$('[data-type]', term);
    const bar = $('#termBar');
    const setBar = pct => { const n = Math.round(24 * pct / 100); bar.textContent = '[' + '#'.repeat(n) + '.'.repeat(24 - n) + '] ' + pct + '%'; };
    if (reduced) lines.forEach(l => l.textContent = l.dataset.type);
    else {
      lines.forEach(l => l.textContent = '');
      setBar(0);
      const tio = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return; tio.disconnect();
        let li = 0;
        const typeLine = () => {
          if (li >= lines.length) { let p = 0; const t = setInterval(() => { p += 1; setBar(p); if (p >= 25) clearInterval(t); }, 28); return; }
          const L = lines[li], txt = L.dataset.type; let k = 0;
          const t = setInterval(() => { L.textContent = txt.slice(0, ++k); if (k >= txt.length) { clearInterval(t); li++; setTimeout(typeLine, 260); } }, 34);
        };
        setTimeout(typeLine, 300);
      }, { threshold: .4 });
      tio.observe(term);
    }
    const opts = $$('.opt', term);
    opts.forEach((o, i) => o.addEventListener('click', () => {
      opts.forEach(x => { x.classList.toggle('is-on', x === o); x.setAttribute('aria-checked', x === o); });
      setBar(25 + i * 2);
      term.style.setProperty('--qp', (25 + i * 2) + '%');
    }));
  }

  /* ------------------------------------------------------------------
     Program finder (dialog)
  ------------------------------------------------------------------ */
  const PROGRAMS = {
    ai: { t: 'AI Adoption', pct: 94, why: ['Turns licences into weekly habits', 'Policies and prompts built around your real work', 'Usage measured at week 8, reported to leadership'], len: '6 weeks', also: 'Leadership Foundations' },
    lead: { t: 'Leadership Foundations', pct: 91, why: ['Gives new managers a clear playbook for week one', 'Practises delegation and coaching on real cases', 'Manager confidence measured before and after'], len: '8 weeks', also: 'Feedback & Conflict Resolution' },
    sales: { t: 'Sales & Negotiation Mastery', pct: 92, why: ['Structured discovery that uncovers real value', 'Negotiation drills that protect margin', 'Win rate and deal size tracked by cohort'], len: '6 weeks', also: 'Feedback & Conflict Resolution' },
    conflict: { t: 'Feedback & Conflict Resolution', pct: 90, why: ['A shared language for hard conversations', 'Role-plays drawn from your own escalations', 'Fewer escalations measured at week 8'], len: '4 weeks', also: 'Start-Stop-Continue Framework' },
    culture: { t: 'Organizational Culture Design', pct: 89, why: ['Maps the behaviours your strategy needs', 'Redesigns rituals, roles and rewards', 'Pulse survey before and after'], len: '10 weeks', also: 'Leadership Foundations' },
    cyber: { t: 'Cybersecurity Readiness', pct: 93, why: ['Practical habits every employee can follow', 'Phishing simulations built for your sector', 'Incident and report rates tracked monthly'], len: '4 weeks', also: 'AI Adoption' },
    ssc: { t: 'Start-Stop-Continue Framework', pct: 88, why: ['A 30-minute review rhythm teams actually keep', 'Turns feedback into decisions, not complaints', 'Adoption tracked across teams'], len: '3 weeks', also: 'Feedback & Conflict Resolution' },
    unsure: { t: 'AI Readiness Check', pct: 100, why: ['12 questions, about 5 minutes', 'Instant score across tools, skills and policy', 'A PDF report with your first three moves'], len: 'Free', also: 'AI Adoption' }
  };
  const CHALLENGES = [
    ['AI tools bought but not used', 'ai'], ['New managers struggling to lead', 'lead'], ['Sales missing targets', 'sales'], ['Conflict slowing teams down', 'conflict'],
    ['Culture shift after growth or a merger', 'culture'], ['Staff are a security risk', 'cyber'], ['No habit of honest feedback', 'ssc'], ['Not sure yet', 'unsure']
  ];
  const tilesEl = $('#tiles');
  if (tilesEl) {
    let sel = 0;
    tilesEl.innerHTML = CHALLENGES.map(([c, k], i) => `<button type="button" role="radio" aria-checked="${i === 0}" class="tile-opt${i === 0 ? ' is-on' : ''}${k === 'unsure' ? ' unsure' : ''}" data-k="${k}"><span class="num">${String(i + 1).padStart(2, '0')}</span><span class="txt"><b>${c}</b><small>→ ${PROGRAMS[k].t}</small></span><span class="radio"></span></button>`).join('');
    const segVal = name => { const b = $(`[data-seg="${name}"] .is-on`); return b ? b.textContent : ''; };
    const updateMatch = () => {
      const p = PROGRAMS[CHALLENGES[sel][1]];
      const title = $('#matchTitle');
      title.style.opacity = 0;
      setTimeout(() => { title.textContent = p.t; title.style.opacity = 1; }, 150);
      $('#matchPct').textContent = p.pct + '%';
      $('#matchBar').style.width = p.pct + '%';
      $('#matchWhy').innerHTML = p.why.map(w => `<li>${w}</li>`).join('');
      $('#matchMeta').textContent = [p.len, 'Cohort', segVal('size') + ' people', segVal('delivery')].join('  ·  ');
      $('#matchAlso').textContent = 'Also consider: ' + p.also + ' →';
    };
    const toStep2 = () => { $('#stepNum').textContent = '2'; $('#step2bar').classList.add('on'); };
    $$('.tile-opt', tilesEl).forEach((b, i) => b.addEventListener('click', () => {
      sel = i;
      $$('.tile-opt', tilesEl).forEach((x, k) => { x.classList.toggle('is-on', k === i); x.setAttribute('aria-checked', k === i); });
      updateMatch(); toStep2();
      if (window.Motion && !reduced) window.Motion.animate('.match', { scale: [0.98, 1] }, { type: 'spring', stiffness: 300, damping: 18 });
    }));
    $$('.seg').forEach(s => $$('button', s).forEach(b => b.addEventListener('click', () => { $$('button', s).forEach(x => x.classList.toggle('is-on', x === b)); updateMatch(); toStep2(); })));
    updateMatch();
  }

  /* ------------------------------------------------------------------
     Magnetic buttons
  ------------------------------------------------------------------ */
  if (!reduced && matchMedia('(pointer:fine)').matches) {
    $$('.magnetic').forEach(b => {
      b.addEventListener('mousemove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`; });
      b.addEventListener('mouseleave', () => { b.style.transform = ''; });
    });
  }

  /* ------------------------------------------------------------------
     Forms
  ------------------------------------------------------------------ */
  const form = $('.form');
  form && form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    $('.form-ok', form).hidden = false; form.querySelector('[type=submit]').disabled = true;
  });
  const news = $('.news');
  news && news.addEventListener('submit', e => { e.preventDefault(); $('.news-ok', news).hidden = false; });
  $('#year').textContent = new Date().getFullYear();

  /* ------------------------------------------------------------------
     Scroll-linked effects (parallax, rail, giant wordmark)
  ------------------------------------------------------------------ */
  const heroPhoto = $('.hero-photo'), ind = $('#industries'), word = $('.giant-word'), footer = $('#footer');
  let ticking = false;
  function onScroll() {
    onScrollHeader();
    if (reduced) return;
    const y = scrollY;
    if (heroPhoto && y < innerHeight * 1.2) heroPhoto.style.setProperty('--py', (y * 0.22).toFixed(1) + 'px');
    if (ind) {
      const r = ind.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
      ind.style.setProperty('--rail', (10 + p * 80).toFixed(1) + '%');
    }
    if (word && footer) {
      const r = footer.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight - r.top) / innerHeight));
      word.style.setProperty('--gy', ((1 - p) * 120).toFixed(1) + 'px');
    }
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { onScroll(); ticking = false; }); } }, { passive: true });
  // Scale the results collage to fit narrow screens (zoom keeps layout height in sync)
  const collage = $('.collage');
  function fitCollage() {
    if (!collage) return;
    collage.style.zoom = 1;
    const avail = collage.parentElement.clientWidth;
    const k = Math.min(1, (avail - 64) / 640);
    collage.style.zoom = k < 1 ? k.toFixed(3) : '';
    collage.style.marginLeft = k < 1 ? '60px' : '';
  }
  fitCollage();
  window.addEventListener('resize', () => { fitHeroAscii(); fitCollage(); });
  document.addEventListener('themechange', () => requestAnimationFrame(fitHeroAscii));
  /* ------------------------------------------------------------------
     Motion scroll-linked effects
  ------------------------------------------------------------------ */
  if (useMotion && M.scroll) {
    const card = $('.hero-card');
    if (card) M.scroll(M.animate(card, { scale: [1, 0.94], opacity: [1, 0.55] }, { ease: 'linear' }), { target: $('.hero'), offset: ['start start', 'end start'] });
    $$('.section-head, .clients-head').forEach(h => {
      M.scroll(M.animate(h, { y: [40, -40] }, { ease: 'linear' }), { target: h, offset: ['start end', 'end start'] });
    });
    const quotes = $('.quotes');
    if (quotes) M.scroll(M.animate(quotes, { x: [80, -40] }, { ease: 'linear' }), { target: $('#testimonials'), offset: ['start end', 'end start'] });
  }

  /* ------------------------------------------------------------------
     Smooth scroll (Lenis) + velocity
  ------------------------------------------------------------------ */
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new window.Lenis({
      duration: 1.2,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true, wheelMultiplier: 0.9, touchMultiplier: 1.3
    });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    // Smooth anchor jumps that clear the floating header
    window.__lenis = lenis;
    // Delegated so links added later (e.g. chat replies) scroll smoothly too
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: id === '#top' ? 0 : -88, duration: 1.6 });
      history.replaceState(null, '', id);
    });
    // Horizontal carousels keep their own native scrolling
    $$('.track').forEach(t => t.setAttribute('data-lenis-prevent-horizontal', ''));
  }

  /* Scroll velocity -> marquee speed + skew */
  const tracks = $$('.marquee-track');
  const rows = $$('.marquee-row');
  let vel = 0, lastVY = scrollY, lastVT = performance.now();
  if (!reduced) {
    if (lenis) lenis.on('scroll', e => { vel = e.velocity; });
    else window.addEventListener('scroll', () => { const n = performance.now(); vel = (scrollY - lastVY) / Math.max(1, n - lastVT) * 16; lastVY = scrollY; lastVT = n; }, { passive: true });
    let sm = 0;
    const velLoop = () => {
      sm += (vel - sm) * 0.12; vel *= 0.9;
      const s = Math.max(-5, Math.min(5, sm * 0.25));
      rows.forEach((r, i) => r.style.setProperty('--skew', (i % 2 ? s : -s).toFixed(2) + 'deg'));
      const rate = 1 + Math.min(3, Math.abs(sm) * 0.14);
      tracks.forEach(t => t.getAnimations().forEach(a => { a.playbackRate = rate; }));
      requestAnimationFrame(velLoop);
    };
    velLoop();
  }

  /* Photo parallax (Motion scroll timelines) */
  if (useMotion && M.scroll) {
    $$('.photo, .portrait, .tile-photo-a, .tile-photo-b').forEach(fig => {
      const img = fig.querySelector('img');
      if (!img) return;
      fig.classList.add('par');
      M.scroll(M.animate(img, { y: ['-7%', '7%'] }, { ease: 'linear' }), { target: fig, offset: ['start end', 'end start'] });
    });
    const fm = $('.case-featured .mask-photo');
    if (fm) M.scroll(M.animate(fm, { y: ['-6%', '6%'] }, { ease: 'linear' }), { target: fm.parentElement, offset: ['start end', 'end start'] });
    const gw = $('.giant-word');
    if (gw) M.scroll(M.animate(gw, { opacity: [0.2, 1] }, { ease: 'linear' }), { target: $('#footer'), offset: ['start end', 'end end'] });
  }

  /* Founder quote fills in word by word as it scrolls through the viewport (keeps the Figma two-tone) */
  const fq = $('.founder-quote');
  if (fq && !reduced) {
    const wrap = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) wrap(n);
      });
    };
    wrap(fq);
    fq.classList.add('fill-words');
    const words = $$('.w', fq);
    const fill = () => {
      const r = fq.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (innerHeight * 0.55)));
      const lit = p * words.length;
      words.forEach((w, i) => w.style.setProperty('--wo', Math.max(0.16, Math.min(1, lit - i + 1)).toFixed(2)));
    };
    window.addEventListener('scroll', fill, { passive: true });
    fill();
  }

  /* ------------------------------------------------------------------
     Custom cursor (fine pointers only)
  ------------------------------------------------------------------ */
  const cursor = $('.cursor');
  if (cursor && matchMedia('(pointer: fine)').matches && !reduced) {
    root.classList.add('has-cursor');
    const dot = $('.cursor-dot', cursor), ring = $('.cursor-ring', cursor), label = $('.cursor-label', cursor);
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, shown = false;
    window.addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      if (!shown) { shown = true; rx = mx; ry = my; cursor.classList.remove('is-hidden'); }
    }, { passive: true });
    const loop = () => {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));
    document.addEventListener('pointerenter', () => cursor.classList.remove('is-hidden'));
    window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
    window.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
    document.addEventListener('pointerover', e => {
      const t = e.target;
      const lab = t.closest('[data-cursor]');
      const link = t.closest('a, button, [role="radio"], [role="tab"], .client');
      const text = t.closest('input, textarea, select');
      cursor.classList.toggle('is-text', !!text);
      if (lab && !text && !(link && link !== lab && lab.contains(link) && link.matches('a, button'))) {
        label.textContent = lab.dataset.cursor; cursor.classList.add('is-label'); cursor.classList.remove('is-link');
      } else {
        cursor.classList.remove('is-label');
        cursor.classList.toggle('is-link', !!link && !text);
      }
    });
  }

  onScroll();
  fitHeroAscii();
})();
