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

  /* ---------- floating moons: candy and scoops ride at 0.8x of the page (desktop) ---------- */
  const fieldIn = $('#field');
  const FM = ['gummy', 'f-straw', 'jelly', 'lolly', 'f-mint', 'gumball', 't-fries', 'sour', 'f-cnc', 'cotton', 'sundae', 'cone'];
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
    const gap = phone ? 520 : 380, n = Math.max(5, Math.floor((span - y0) / gap));
    // keep clear of words and pictures: where a moon sits while it is mid-screen, with room for its drift
    const mt = main.getBoundingClientRect().top + scrollY;
    const rg = document.createRange();
    const busy = $$('main h2, main h3, main p, .items img, .names button, .btn, .disc, .coupon, .astro').map(el => {
      let r = el.getBoundingClientRect();
      if (/^(H2|H3|P)$/.test(el.tagName)) { rg.selectNodeContents(el); r = rg.getBoundingClientRect(); } // the words, not the block
      return { l: r.left - 14, r: r.right + 14, t: r.top + scrollY - mt, b: r.bottom + scrollY - mt };
    });
    const k = parallax ? RATE / (1 - RATE) : 0, reach = parallax ? innerHeight * RATE * .5 : 20;
    const free = (x, y, s) => {
      const yy = y + k * (y - innerHeight / 2);
      return !busy.some(o => x < o.r && x + s > o.l && yy - reach < o.b && yy + s + reach > o.t);
    };
    const els = [];
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 1;
      const size = phone ? 44 + rnd() * 16 : 72 + rnd() * 44;
      const x = left ? -size * (phone ? .5 : .4) + rnd() * 8 : W - size * (phone ? .5 : .6) - rnd() * 8;
      let y = y0 + (i + .5) * (span - y0) / n + (rnd() - .5) * gap * .35, tries = 0;
      while (!free(x, y, size) && tries < 24) { y += (tries % 2 ? -1 : 1) * 30 * (tries + 1); tries++; }
      if (!free(x, y, size) || y < y0 || y > span) continue;
      const im = document.createElement('img');
      im.className = 'fm';
      im.src = 'assets/c/' + FM[i % FM.length] + '-180.webp';
      im.alt = ''; im.decoding = 'async'; im.loading = 'lazy'; im.width = im.height = 180;
      im.style.cssText = `left:${x | 0}px;top:${y | 0}px;--w:${size | 0}px;--t:${(9 + rnd() * 5).toFixed(1)}s;--dl:${(-rnd() * 9).toFixed(1)}s`;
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
