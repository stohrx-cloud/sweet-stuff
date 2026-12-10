/* Sweet Stuff v3: candy picker, quiet entrances */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- candy: pick a name, the disc swaps ---------- */
  const disc = $('#disc'), fact = $('#fact');
  const names = $$('#names button');
  const pic = k => `assets/c/${k}-1000.webp`;
  addEventListener('load', () => names.forEach(b => { const i = new Image(); i.src = pic(b.dataset.k); }));
  function pick(b) {
    if (b.getAttribute('aria-pressed') === 'true') return;
    names.forEach(n => n.setAttribute('aria-pressed', n === b ? 'true' : 'false'));
    disc.style.setProperty('--disc', b.dataset.c);
    fact.textContent = b.dataset.f;
    const old = $('.cpic.on', disc);
    const im = document.createElement('img');
    im.className = 'cpic';
    im.alt = b.dataset.alt;
    im.width = 1000; im.height = 1000;
    im.srcset = `assets/c/${b.dataset.k}-560.webp 560w, ${pic(b.dataset.k)} 1000w`;
    im.sizes = '(max-width: 700px) 78vw, 52vh';
    im.src = pic(b.dataset.k);
    disc.appendChild(im);
    const show = () => requestAnimationFrame(() => {
      im.classList.add('on');
      if (old) { old.classList.toggle('on', false); setTimeout(() => old.parentNode && old.parentNode.removeChild(old), reduce ? 0 : 320); }
    });
    im.decode ? im.decode().then(show, show) : (im.onload = show);
  }
  names.forEach(b => b.addEventListener('click', () => pick(b)));

  /* ---------- entrances: below-the-fold parts rise once, quickly ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    const parts = $$('.cat-head, .sizes, .items li, .picker h2, .names li, .spicy, .disc-wrap, .panel h2, .ab-text > *, .astro, .coupon, .foot-mark');
    const seen = new Map();
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const sec = e.target.closest('section, footer') || document.body;
      const k = seen.get(sec) || 0;
      seen.set(sec, k + 1);
      e.target.style.transitionDelay = Math.min(k, 6) * 70 + 'ms';
      e.target.classList.toggle('pre', false);
      setTimeout(() => seen.set(sec, 0), 700);
    }), { rootMargin: '0px 0px -8% 0px' });
    parts.forEach(el => {
      if (el.getBoundingClientRect().top < innerHeight) return; // never hide what is already on screen
      el.classList.add('pre', 'rise');
      io.observe(el);
    });
  }

  /* ---------- floating doodles: hand-drawn bears and cones ride at 0.8x of the page (desktop) ---------- */
  const fieldIn = $('#field');
  // [file, width, height] of the drawings in assets/d
  // one of each before any repeats; bears kept at least four apart
  const FM = [['gumdropGreen', 224, 253], ['donutPink', 311, 308], ['softserve', 199, 361], ['bearYellow', 272, 351], ['popsicle', 184, 334], ['candy', 357, 160], ['cone', 205, 365], ['star', 314, 295], ['bearGreen', 272, 351], ['cherry', 249, 325], ['gumdropPurple', 224, 253], ['sundae', 213, 374], ['cookie', 319, 316], ['bearRed', 272, 351], ['lollipop', 245, 357], ['cotton', 260, 345], ['shake', 191, 380], ['donutChoc', 311, 308], ['planet', 327, 215], ['gumdropOrange', 224, 253], ['heart', 289, 261]];
  const parallax = !reduce && matchMedia('(hover: hover) and (pointer: fine)').matches;
  const RATE = 0.2;
  let seed = 11, fio;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  function layout() {
    seed = 11;
    fieldIn.textContent = '';
    if (fio) fio.disconnect();
    const W = document.documentElement.clientWidth, phone = W < 700;
    const main = $('main'), H = main.offsetHeight;
    const shift = parallax ? RATE * Math.max(0, document.documentElement.scrollHeight - innerHeight) : 0;
    fieldIn.style.height = H + 'px';
    const y0 = $('.hero').offsetHeight + 40, span = H - shift - 80;
    const gap = phone ? 420 : 300, n = Math.max(6, Math.floor((span - y0) / gap));
    // keep clear of words and pictures: where a doodle sits while it is mid-screen, with room for its drift
    const mt = main.getBoundingClientRect().top + scrollY;
    const rg = document.createRange();
    // where a thing rests: take off any fade-in nudge still on it or its parents
    const nudge = el => { let x = 0, y = 0; for (let a = el; a && a !== main; a = a.parentElement) { const t = getComputedStyle(a).transform; if (t && t !== 'none') { const m = new DOMMatrixReadOnly(t); x += m.m41; y += m.m42; } } return [x, y]; };
    const busy = $$('main h2, main h3, main p, .items img, .names button, .btn, .disc, .coupon, .astro, form').map(el => {
      let r = el.getBoundingClientRect();
      if (/^(H2|H3|P)$/.test(el.tagName)) { rg.selectNodeContents(el); r = rg.getBoundingClientRect(); } // the words, not the block
      const [nx, ny] = nudge(el);
      return { l: r.left - nx - 16, r: r.right - nx + 16, t: r.top - ny + scrollY - mt, b: r.bottom - ny + scrollY - mt };
    });
    const reds = ['.menu', '.panel'].map(q => { const r = $(q).getBoundingClientRect(); return [r.top + scrollY - mt, r.bottom + scrollY - mt]; }); // the red blocks
    const k = parallax ? RATE / (1 - RATE) : 0, reach = parallax ? innerHeight * k * .6 : 20;
    const free = (x, y, w, h) => {
      const yy = y + k * (y - innerHeight / 2);
      return !busy.some(o => x < o.r && x + w > o.l && yy - reach < o.b && yy + h + reach > o.t);
    };
    const els = [], placed = [];
    const lanes = phone ? 2 : 4, LANE = phone ? [0, 1] : [0, 2, 1, 3, 2, 0, 3, 1], minD = phone ? 230 : 320;
    const apart = (cx, cy) => placed.every(([px, py]) => Math.hypot(px - cx, py - cy) > minD);
    let fi = 0; // next drawing; only moves on when one is placed, so the mix holds where a slot is too crowded
    for (let i = 0; i < n; i++) {
      const [file, fw, fh] = FM[fi % FM.length];
      const w = (phone ? 40 + rnd() * 14 : 62 + rnd() * 30) * (fw > fh ? 1.2 : 1), h = w * fh / fw;
      const band = (span - y0) / n, lw = (W - w - 48) / lanes, lane = LANE[i % LANE.length];
      let x = 0, y = 0, ok = false;
      for (let t = 0; t < 80 && !ok; t++) {
        x = 16 + (t < 40 ? lane * lw + rnd() * lw : rnd() * (W - w - 48)); // room for the tilt and the drift // its own lane first, then anywhere
        y = y0 + i * band + rnd() * band;
        ok = y + h < span && free(x, y, w, h) && apart(x + w / 2, y + h / 2);
      }
      if (!ok) continue;
      placed.push([x + w / 2, y + h / 2]); fi++;
      const yy = y + k * (y - innerHeight / 2), onRed = reds.some(([t, b]) => yy + h > t && yy < b); // a cream sticker edge so it reads on red
      const im = document.createElement('img');
      im.className = onRed ? 'fm stick' : 'fm';
      im.src = 'assets/d/' + file + '.webp';
      im.alt = ''; im.decoding = 'async'; im.loading = 'lazy'; im.width = fw; im.height = fh;
      im.style.cssText = `left:${x | 0}px;top:${y | 0}px;--w:${w | 0}px;--r:${((rnd() - .5) * 36).toFixed(0)}deg;--t:${(9 + rnd() * 5).toFixed(1)}s;--dl:${(-rnd() * 9).toFixed(1)}s`;
      fieldIn.appendChild(im); els.push(im);
    }
    if ('IntersectionObserver' in window) {
      fio = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)), { rootMargin: '200px 0px' });
      els.forEach(e => fio.observe(e));
    }
    move();
  }
  let ticking = false;
  function move() { ticking = false; if (parallax) fieldIn.style.transform = `translate3d(0,${(scrollY * RATE).toFixed(1)}px,0)`; }
  if (parallax) addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
  let lastW = 0, rt;
  const relayout = () => { const w = document.documentElement.clientWidth; if (w !== lastW) { lastW = w; layout(); } };
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(relayout, 150); });
  relayout();
  const settle = () => { lastW = 0; relayout(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);
  addEventListener('load', settle);
  // a late font or picture can re-wrap the words: place the doodles again once things settle
  let st;
  const soon = () => { clearTimeout(st); st = setTimeout(settle, 150); };
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', soon);
  if ('ResizeObserver' in window) {
    let lastH = 0;
    new ResizeObserver(() => { const h = $('main').offsetHeight; if (Math.abs(h - lastH) > 2) { lastH = h; soon(); } }).observe($('main'));
  }

  /* ---------- newsletter (sample: nothing is sent) ---------- */
  $('#news').addEventListener('submit', e => {
    e.preventDefault();
    $('.news-row').hidden = true;
    $('#newsOk').hidden = false;
  });
  $('#yr').textContent = new Date().getFullYear();
})();
