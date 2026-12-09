/* Sweet Stuff sample: cone builder + floating doodle field */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = 'assets/d/';

  const FLAVOURS = [
    { id: 'strawberry', name: 'Strawberry', ds: 'Made with real berries' },
    { id: 'mint', name: 'Mint chip', ds: 'Mint with dark chocolate chips' },
    { id: 'chocolate', name: 'Chocolate', ds: 'Rich and dark' },
    { id: 'vanilla', name: 'Vanilla bean', ds: 'The classic' },
    { id: 'cotton', name: 'Cotton candy', ds: 'Pink and blue' },
    { id: 'mango', name: 'Mango', ds: 'Bright and fruity' },
    { id: 'cookiedough', name: 'Cookie dough', ds: 'Big chunks of dough' },
    { id: 'bubblegum', name: 'Bubblegum', ds: 'Blue, with sprinkles in it' },
  ];
  const byId = Object.fromEntries(FLAVOURS.map(f => [f.id, f]));

  /* ---------- cone builder ---------- */
  const stage = $('#stage'), stack = $('#stack'), say = $('#say'), burst = $('#burst');
  const cherryImg = $('#cherryImg'), sprBtn = $('#sprBtn'), cherryBtn = $('#cherryBtn'), resetBtn = $('#resetBtn');
  const menu = $('#menu');
  menu.innerHTML = FLAVOURS.map(f => `<li><button type="button" class="row" data-id="${f.id}"><img src="${D}b-${f.id}.webp" alt="" width="400" height="300"><span><span class="nm">${f.name}</span><span class="ds">${f.ds}</span></span><span class="ct" aria-hidden="true"></span></button></li>`).join('');

  const MAX = 3, MOUTH = 222, DRIP = 110, STEP = 50;
  const scoopTop = i => MOUTH + 16 - DRIP - i * STEP;
  let picks = [];
  const has = c => stage.classList.contains(c);

  const list = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  function caption() {
    const n = picks.map(id => byId[id].name);
    const extras = [has('sprinkled') && 'sprinkles', has('cherried') && 'a cherry'].filter(Boolean);
    if (!n.length) return extras.length ? 'Now add a scoop.' : 'An empty cone.';
    const w = extras.length ? ', with ' + list(extras) : '';
    const s = list(n) + w + '.';
    return n.length === MAX ? s + " Come in and we'll make it for real." : s;
  }
  function refresh() {
    say.textContent = caption();
    menu.querySelectorAll('.row').forEach(b => {
      const k = picks.filter(id => id === b.dataset.id).length, ct = b.querySelector('.ct');
      ct.textContent = k ? (k > 1 ? '×' + k : '✓') : '';
      ct.classList.toggle('on', k > 0);
    });
    cherryImg.style.top = (picks.length ? scoopTop(picks.length - 1) + 26 : MOUTH - 22) + 'px';
    resetBtn.hidden = !(picks.length || has('sprinkled') || has('cherried'));
  }
  function pop(x, y) {
    if (reduce) return;
    const cols = ['#ff6fa5', '#ffd23f', '#4fc3f7', '#7ed957', '#b388ff', '#ff9f43'];
    for (let i = 0; i < 12; i++) {
      const b = document.createElement('i');
      b.className = 'bit';
      b.style.cssText = `left:${x}px;top:${y}px;background:${cols[i % cols.length]}`;
      burst.appendChild(b);
      const a = Math.PI + (i / 11) * Math.PI + (Math.random() - .5) * .3;
      const d = 55 + Math.random() * 45, r0 = Math.random() * 180;
      b.animate([
        { transform: `translate(0,0) rotate(${r0}deg)`, opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 30}px) rotate(${r0 + 260}deg)`, opacity: 0 },
      ], { duration: 700, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => b.remove();
    }
  }
  function addScoop(id) {
    if (picks.length >= MAX) {
      say.textContent = 'Three scoops is the limit. Start over for a new cone.';
      if (!reduce) stage.animate([{ rotate: '0deg' }, { rotate: '-3deg' }, { rotate: '3deg' }, { rotate: '0deg' }], { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)' });
      return;
    }
    const i = picks.length;
    picks.push(id);
    const el = document.createElement('div');
    el.className = 'scoop';
    el.style.top = scoopTop(i) + 'px';
    el.innerHTML = `<img src="${D}b-${id}.webp" alt="" width="400" height="300"><img class="spr" src="${D}b-sprinklesTop.webp" alt="" width="400" height="240">`;
    stack.appendChild(el);
    refresh();
    if (reduce) return;
    el.animate([
      { transform: 'translateY(-170px)', opacity: 0, easing: 'cubic-bezier(.55,0,.9,.55)' },
      { transform: 'translateY(0)', opacity: 1, offset: .5, easing: 'cubic-bezier(.3,0,.4,1)' },
      { transform: 'scale(1.12,.86)', offset: .68, easing: 'cubic-bezier(.4,0,.2,1)' },
      { transform: 'scale(.97,1.04)', offset: .85, easing: 'cubic-bezier(.4,0,.2,1)' },
      { transform: 'none' },
    ], { duration: 620 });
    setTimeout(() => pop(130, scoopTop(i) + 100), 300);
  }
  function reset() {
    const old = [...stack.children];
    picks = [];
    stage.classList.remove('sprinkled', 'cherried');
    sprBtn.setAttribute('aria-pressed', 'false');
    cherryBtn.setAttribute('aria-pressed', 'false');
    refresh();
    if (reduce) { old.forEach(e => e.remove()); return; }
    old.forEach((e, k) => e.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(-40px) rotate(${k % 2 ? 8 : -8}deg)`, opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => e.remove());
  }
  menu.addEventListener('click', e => { const b = e.target.closest('.row'); if (b) addScoop(b.dataset.id); });
  sprBtn.addEventListener('click', () => {
    const on = stage.classList.toggle('sprinkled');
    sprBtn.setAttribute('aria-pressed', on); refresh();
  });
  cherryBtn.addEventListener('click', () => {
    const on = stage.classList.toggle('cherried');
    cherryBtn.setAttribute('aria-pressed', on); refresh();
    if (on && picks.length) setTimeout(() => pop(130, scoopTop(picks.length - 1) + 50), 200);
  });
  resetBtn.addEventListener('click', reset);
  refresh();

  /* ---------- doodle field ---------- */
  const fieldIn = $('#field');
  const STK = ['donutPink', 'gumdropOrange', 'bearYellow', 'lollipop', 'popsicle', 'star', 'candy', 'donutChoc', 'rocket', 'planet',
    'cotton', 'bearGreen', 'cookie', 'gumdropPurple', 'softserve', 'cherry', 'sundae', 'shake'];
  const parallax = !reduce && matchMedia('(hover: hover) and (pointer: fine)').matches;
  const RATE = 0.2; // stickers ride at 0.8x of the page
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  let io;

  function layout() {
    seed = 7;
    fieldIn.innerHTML = '';
    if (io) io.disconnect();
    const W = document.documentElement.clientWidth;
    const docH = document.documentElement.scrollHeight;
    const foot = $('.foot').offsetTop;
    const shift = parallax ? RATE * Math.max(0, docH - innerHeight) : 0;
    const wrapW = $('.hero.wrap').offsetWidth;
    const gutter = (W - wrapW) / 2;
    fieldIn.style.height = docH + 'px';
    const wide = gutter > 120;
    const span = foot - shift - 60;
    const gap = wide ? 360 : 420;
    const n = Math.max(6, Math.floor(span / gap));
    const els = [];
    for (let i = 0; i < n; i++) {
      const name = STK[i % STK.length];
      const left = i % 2 === 0;
      const size = wide ? Math.min(gutter * .7, 84 + rnd() * 36) : (W < 640 ? 58 + rnd() * 18 : 72 + rnd() * 22);
      let x;
      if (wide) x = left ? (gutter - size) / 2 + (rnd() - .5) * gutter * .25 : W - gutter + (gutter - size) / 2 + (rnd() - .5) * gutter * .25;
      else x = left ? -size * .38 : W - size * .62;
      const y0 = $('.top').offsetHeight + 60;
      const y = y0 + i * (span - y0) / n + (rnd() - .5) * gap * .3;
      const img = document.createElement('img');
      img.className = 'stk';
      img.src = D + name + '.webp';
      img.alt = '';
      img.decoding = 'async';
      img.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--w:${size.toFixed(0)}px;--r0:${((rnd() - .5) * 28).toFixed(1)}deg;--dx:${(6 + rnd() * 9).toFixed(1)}px;--dy:${(-8 - rnd() * 10).toFixed(1)}px;--rz:${(4 + rnd() * 6).toFixed(1)}deg;--t:${(7 + rnd() * 5).toFixed(1)}s;--dl:${(-rnd() * 10).toFixed(1)}s`;
      fieldIn.appendChild(img);
      els.push(img);
    }
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)), { rootMargin: '200px 0px' });
      els.forEach(e => io.observe(e));
    }
    move();
  }

  let ticking = false;
  function move() {
    ticking = false;
    if (parallax) fieldIn.style.transform = `translate3d(0,${(scrollY * RATE).toFixed(1)}px,0)`;
  }
  if (parallax) addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });

  let lastW = 0, rt;
  const relayout = () => { const w = document.documentElement.clientWidth; if (w !== lastW) { lastW = w; layout(); } };
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(relayout, 150); });
  relayout();
  const settle = () => { lastW = 0; relayout(); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);
  addEventListener('load', () => { settle(); document.documentElement.classList.add('smooth'); });

  /* ---------- newsletter (sample: no sending) ---------- */
  $('#news').addEventListener('submit', e => {
    e.preventDefault();
    $('.news-row').hidden = true;
    $('#newsOk').hidden = false;
  });
  $('#yr').textContent = new Date().getFullYear();
})();
