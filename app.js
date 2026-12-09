/* Sweet Stuff sample: cone builder + floating doodle field */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = 'assets/d/';

  const FLAVOURS = [
    { id: 'strawberry', name: 'Strawberry', tint: '#ffd3e1', line: 'Pink, sweet and full of berries.' },
    { id: 'mint', name: 'Mint chip', tint: '#c9f2e2', line: 'Cool mint with dark chocolate chips.' },
    { id: 'chocolate', name: 'Chocolate', tint: '#ecd3c4', line: 'Rich, dark and extra creamy.' },
    { id: 'vanilla', name: 'Vanilla bean', tint: '#fff0c9', line: 'The classic, with real bean flecks.' },
    { id: 'cotton', name: 'Cotton candy', tint: '#e2dcff', line: 'Tastes like the fair. Pink and blue.' },
    { id: 'mango', name: 'Mango', tint: '#ffe2b3', line: 'Sunny, juicy and bright.' },
    { id: 'cookiedough', name: 'Cookie dough', tint: '#f3e6cf', line: 'Big chunks of dough in every bite.' },
    { id: 'bubblegum', name: 'Bubblegum', tint: '#d4ecff', line: 'Blue, bouncy and full of sprinkles.' },
  ];
  const byId = Object.fromEntries(FLAVOURS.map(f => [f.id, f]));

  /* ---------- scoop grid ---------- */
  const grid = $('#scoopGrid');
  grid.innerHTML = FLAVOURS.map(f => `
    <article class="card sc" style="--tint:${f.tint}">
      <div class="blob"><img src="${D}b-${f.id}.webp" alt="" width="400" height="300" loading="lazy"></div>
      <h3>${f.name}</h3><p>${f.line}</p>
    </article>`).join('');

  /* ---------- cone builder ---------- */
  const stage = $('#stage'), stack = $('#stack'), say = $('#say'), burst = $('#burst');
  const cherryImg = $('#cherryImg'), sprBtn = $('#sprBtn'), cherryBtn = $('#cherryBtn');
  const flBox = $('#flavours');
  flBox.innerHTML = FLAVOURS.map(f => `<button type="button" class="fl" data-id="${f.id}"><img src="${D}b-${f.id}.webp" alt="" width="400" height="300">${f.name}</button>`).join('');

  const MAX = 3, MOUTH = 222, DRIP = 110, STEP = 50;
  const scoopTop = i => MOUTH + 16 - DRIP - i * STEP;
  let picks = [];

  const list = names => names.length < 2 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  function caption() {
    const n = picks.map(id => byId[id].name);
    const extras = [stage.classList.contains('sprinkled') && 'sprinkles', stage.classList.contains('cherried') && 'a cherry'].filter(Boolean);
    const w = extras.length ? ', with ' + list(extras) : '';
    if (!n.length) return extras.length ? `Sprinkles are ready. Now pick a scoop!` : 'Build a cone. Tap up to three scoops.';
    if (n.length === 1) return `One scoop of ${n[0]}${w}. Add another?`;
    if (n.length === 2) return `${list(n)}${w}. One more?`;
    return `${list(n)}${w}. Come in and we'll scoop it for real!`;
  }
  function placeCherry() {
    const top = picks.length ? scoopTop(picks.length - 1) + 26 : MOUTH - 22;
    cherryImg.style.top = top + 'px';
  }
  function refresh() {
    say.textContent = caption();
    const full = picks.length >= MAX;
    flBox.querySelectorAll('.fl').forEach(b => b.setAttribute('aria-disabled', full ? 'true' : 'false'));
    placeCherry();
  }
  function pop(x, y) {
    if (reduce) return;
    const cols = ['#ff6fa5', '#ffd23f', '#4fc3f7', '#7ed957', '#b388ff', '#ff9f43'];
    for (let i = 0; i < 14; i++) {
      const b = document.createElement('i');
      b.className = 'bit';
      b.style.cssText = `left:${x}px;top:${y}px;background:${cols[i % cols.length]}`;
      burst.appendChild(b);
      const a = Math.PI + (i / 13) * Math.PI + (Math.random() - .5) * .3;
      const d = 60 + Math.random() * 50, r0 = Math.random() * 180;
      b.animate([
        { transform: `translate(0,0) rotate(${r0}deg)`, opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 30}px) rotate(${r0 + 260}deg)`, opacity: 0 },
      ], { duration: 720, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => b.remove();
    }
  }
  function addScoop(id) {
    if (picks.length >= MAX) {
      say.textContent = "That's three scoops! Tap Start over for a new cone.";
      if (!reduce) stage.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(0)' }], { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)' });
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
      { transform: 'scale(1.13,.84)', offset: .68, easing: 'cubic-bezier(.4,0,.2,1)' },
      { transform: 'scale(.97,1.05)', offset: .85, easing: 'cubic-bezier(.4,0,.2,1)' },
      { transform: 'none' },
    ], { duration: 640 });
    setTimeout(() => pop(130, scoopTop(i) + 100), 300);
  }
  function reset(instant) {
    const old = [...stack.children];
    picks = [];
    stage.classList.remove('sprinkled', 'cherried');
    sprBtn.setAttribute('aria-pressed', 'false');
    cherryBtn.setAttribute('aria-pressed', 'false');
    refresh();
    if (instant || reduce) { old.forEach(e => e.remove()); return; }
    old.forEach((e, k) => e.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(-40px) rotate(${k % 2 ? 8 : -8}deg)`, opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => e.remove());
  }
  flBox.addEventListener('click', e => { const b = e.target.closest('.fl'); if (b) addScoop(b.dataset.id); });
  sprBtn.addEventListener('click', () => {
    const on = stage.classList.toggle('sprinkled');
    sprBtn.setAttribute('aria-pressed', on); refresh();
  });
  cherryBtn.addEventListener('click', () => {
    const on = stage.classList.toggle('cherried');
    cherryBtn.setAttribute('aria-pressed', on); refresh();
    if (on && picks.length) setTimeout(() => pop(130, scoopTop(picks.length - 1) + 50), 200);
  });
  $('#resetBtn').addEventListener('click', () => reset());
  $('#surpriseBtn').addEventListener('click', () => {
    reset(true);
    const pool = FLAVOURS.map(f => f.id).sort(() => Math.random() - .5).slice(0, 3);
    pool.forEach((id, k) => setTimeout(() => addScoop(id), k * (reduce ? 0 : 300)));
    setTimeout(() => {
      stage.classList.add('sprinkled', 'cherried');
      sprBtn.setAttribute('aria-pressed', 'true'); cherryBtn.setAttribute('aria-pressed', 'true');
      refresh();
    }, reduce ? 0 : 1050);
  });
  refresh();

  /* ---------- doodle field ---------- */
  const fieldIn = $('#field');
  const STK = ['cone', 'gumdropGreen', 'bearRed', 'donutPink', 'lollipop', 'popsicle', 'star', 'candy', 'bearYellow', 'cherry',
    'donutChoc', 'rocket', 'gumdropOrange', 'cotton', 'sundae', 'heart', 'bearGreen', 'planet', 'softserve', 'gumdropPurple',
    'cookie', 'sprinkle', 'shake'];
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
    const gap = wide ? 230 : 300;
    const n = Math.max(6, Math.floor(span / gap));
    const els = [];
    for (let i = 0; i < n; i++) {
      const name = STK[i % STK.length];
      const left = i % 2 === 0;
      const size = wide ? Math.min(gutter * .78, 92 + rnd() * 46) : (W < 640 ? 58 + rnd() * 18 : 72 + rnd() * 22);
      let x;
      if (wide) x = left ? (gutter - size) / 2 + (rnd() - .5) * gutter * .25 : W - gutter + (gutter - size) / 2 + (rnd() - .5) * gutter * .25;
      else x = left ? -size * .38 : W - size * .62;
      const y = 120 + i * (span - 120) / n + (rnd() - .5) * gap * .35;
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
