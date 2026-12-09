/* Sweet Stuff v3: hero crossfade, candy picker, quiet entrances */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hero: the planet's photos crossfade ---------- */
  const photos = $$('.planet .ph');
  if (!reduce && photos.length > 1) {
    addEventListener('load', () => {
      photos.forEach(im => { if (im.dataset.src) { im.srcset = im.dataset.srcset; im.src = im.dataset.src; } });
      let i = 0, timer;
      const tick = () => {
        const next = photos[(i + 1) % photos.length];
        if (!next.complete) return;
        photos[i].classList.toggle('on', false);
        i = (i + 1) % photos.length;
        photos[i].classList.toggle('on', true);
      };
      const start = () => { clearInterval(timer); timer = setInterval(tick, 5600); };
      document.addEventListener('visibilitychange', () => document.hidden ? clearInterval(timer) : start());
      start();
    });
  }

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

  /* ---------- newsletter (sample: nothing is sent) ---------- */
  $('#news').addEventListener('submit', e => {
    e.preventDefault();
    $('.news-row').hidden = true;
    $('#newsOk').hidden = false;
  });
  $('#yr').textContent = new Date().getFullYear();
})();
