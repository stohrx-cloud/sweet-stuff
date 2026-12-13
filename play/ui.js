/* Sweet Stuff daily game: small shared pieces the five games build with. */
window.SS = window.SS || {};
SS.games = {};
SS.ui = (function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(cls, text) { const b = el('button', cls, text); b.type = 'button'; return b; }
  function pic(src, w, h, alt) { const i = new Image(); i.width = w; i.height = h; i.alt = alt || ''; i.decoding = 'async'; i.draggable = false; i.src = src; return i; }
  const doodle = (name, w, h) => pic('assets/d/' + name + '.webp', w || 300, h || 300);
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));   // skipped when motion is reduced
  const pause = ms => new Promise(r => setTimeout(r, ms));               // always waits (time to look at something)

  /* a scoop character stacked from its parts: base colour, sprinkles, face, eyewear, moustache, headwear */
  function scoop(a) {
    const box = el('span', 'sc'), add = n => box.appendChild(pic('assets/d/l-' + n + '.webp', 256, 256));
    add('base-' + a.colour);
    if (a.sprinkles) add('sprinkles');
    add('face');
    if (a.eyes !== 'none') add(a.eyes);
    if (a.stache) add('stache');
    if (a.head !== 'none') add(a.head === 'bow' ? 'hat-bow' : 'hat-' + a.head);
    return box;
  }
  function scoopName(a) {
    const N = SS.data.colourNames, bits = [];
    if (a.head !== 'none') bits.push({ top: 'a top hat', party: 'a party hat', bow: 'a bow' }[a.head]);
    if (a.eyes !== 'none') bits.push(a.eyes === 'glasses' ? 'round glasses' : 'sunglasses');
    if (a.stache) bits.push('a moustache');
    if (a.sprinkles) bits.push('sprinkles');
    return N[a.colour] + ' scoop' + (bits.length ? ' with ' + bits.join(', ') : '');
  }

  /* rows of round slots: Candy Code and Sweet Word */
  function grid(tries, n) {
    const box = el('div', 'rows'), rows = [];
    for (let t = 0; t < tries; t++) {
      const row = el('div', 'row'), slots = [];
      for (let i = 0; i < n; i++) { const b = btn('slot'); b.disabled = true; row.appendChild(b); slots.push(b); }
      box.appendChild(row); rows.push({ el: row, slots });
    }
    return { el: box, rows };
  }

  /* what the three marks mean, drawn with the marks themselves */
  function legend(thing) {
    const p = el('p', 'legend');
    [['hit', 'right spot'], ['near', 'wrong spot'], ['miss', 'not in it']].forEach(([c, t]) => {
      const s = el('span', 'lg'); s.appendChild(el('i', 'lg-dot ' + c)); s.appendChild(document.createTextNode(t)); p.appendChild(s);
    });
    return p;
  }

  /* Delete + Check, the same pair in both guessing games */
  function actions(onDelete, onCheck) {
    const box = el('div', 'acts'), del = btn('btn btn-pale', 'Delete'), go = btn('btn', 'Check');
    del.addEventListener('click', onDelete); go.addEventListener('click', onCheck);
    box.appendChild(del); box.appendChild(go);
    return { el: box, del, go };
  }

  /* Enter checks and Backspace deletes, even right after tapping a letter (which leaves that key focused).
     Left alone: Enter on Delete or Check themselves, and on any button outside the game. */
  function keys2(e, o) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target && e.target.closest ? e.target : null;
    if (e.key === 'Enter' && o.onEnter) {
      if (t && (t.closest('.acts') || (t.closest('button, a, summary, input') && !t.closest('.stage')))) return;
      e.preventDefault(); o.onEnter();
    } else if (e.key === 'Backspace' && o.onBack) { e.preventDefault(); o.onBack(); }
  }

  /* a letter keyboard; a real keyboard works too */
  function keyboard(onKey, opts) {
    const keys = {}, box = el('div', 'kb'), rank = { miss: 1, near: 2, hit: 3 };
    ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((row, n) => {
      const r = el('div', 'kb-row r' + (n + 1));
      row.split('').forEach(c => { const b = btn('key', c); b.addEventListener('click', () => onKey(c)); keys[c] = b; r.appendChild(b); });
      box.appendChild(r);
    });
    const down = e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[a-zA-Z]$/.test(e.key)) onKey(e.key.toUpperCase());
      else keys2(e, opts || {});
    };
    document.addEventListener('keydown', down);
    return {
      el: box, keys,
      mark(c, cls) { const b = keys[c]; if (!b) return; const now = b.dataset.m; if (!now || rank[cls] > rank[now]) { if (now) b.classList.remove(now); b.classList.add(cls); b.dataset.m = cls; } },
      off() { document.removeEventListener('keydown', down); }
    };
  }

  /* "Hops left" with a dot per try */
  function meter(text, total) {
    const box = el('p', 'meter'), lab = el('span', 'meter-t'), pips = el('span', 'pips'), dots = [];
    pips.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < total; i++) { const d = el('i', 'pip'); pips.appendChild(d); dots.push(d); }
    box.appendChild(lab); box.appendChild(pips);
    const api = { el: box, set(left) { lab.textContent = text + ': ' + left; dots.forEach((d, i) => d.classList.toggle('gone', i >= left)); } };
    api.set(total);
    return api;
  }

  return { reduce, el, btn, pic, doodle, wait, pause, grid, legend, actions, keyboard, keys2, meter, scoop, scoopName };
})();
