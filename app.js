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
  const FM = [['bearRed', 244, 326], ['cone', 205, 365], ['gumdropGreen', 224, 253], ['bearYellow', 244, 326], ['softserve', 199, 361],
    ['lollipop', 245, 357], ['bearGreen', 244, 326], ['sundae', 213, 374], ['gumdropPurple', 224, 253], ['popsicle', 184, 334],
    ['star', 314, 295], ['cone', 205, 365], ['gumdropOrange', 224, 253], ['rocket', 239, 368]];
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
    const busy = $$('main h2, main h3, main p, .items img, .names button, .btn, .disc, .coupon, .astro, .band img, form').map(el => {
      let r = el.getBoundingClientRect();
      if (/^(H2|H3|P)$/.test(el.tagName)) { rg.selectNodeContents(el); r = rg.getBoundingClientRect(); } // the words, not the block
      return { l: r.left - 16, r: r.right + 16, t: r.top + scrollY - mt, b: r.bottom + scrollY - mt };
    });
    const k = parallax ? RATE / (1 - RATE) : 0, reach = parallax ? innerHeight * RATE * .5 : 20;
    const free = (x, y, w, h) => {
      const yy = y + k * (y - innerHeight / 2);
      return !busy.some(o => x < o.r && x + w > o.l && yy - reach < o.b && yy + h + reach > o.t);
    };
    const els = [];
    for (let i = 0; i < n; i++) {
      const [file, fw, fh] = FM[i % FM.length];
      const w = (phone ? 40 + rnd() * 14 : 62 + rnd() * 30) * (fw > fh ? 1.2 : 1), h = w * fh / fw;
      const band = (span - y0) / n, side = i % 2; // alternate halves so they spread across the page
      let x = 0, y = 0, ok = false;
      for (let t = 0; t < 60 && !ok; t++) {
        const half = (W - w - 16) / 2;
        x = 8 + (t < 30 ? side * half + rnd() * half : rnd() * (W - w - 16));
        y = y0 + i * band + rnd() * band;
        ok = y + h < span && free(x, y, w, h);
      }
      if (!ok) continue;
      const im = document.createElement('img');
      im.className = 'fm';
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

  /* ---------- newsletter (sample: nothing is sent) ---------- */
  $('#news').addEventListener('submit', e => {
    e.preventDefault();
    $('.news-row').hidden = true;
    $('#newsOk').hidden = false;
  });
  $('#yr').textContent = new Date().getFullYear();
})();
