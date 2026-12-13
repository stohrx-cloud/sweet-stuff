/* Twin Treats: find the two of each treat hiding under the lids. */
(function () {
  const SS = window.SS, U = SS.ui;

  SS.games.twin = {
    goal: s => 'Find all ' + s.open.cards / 2 + ' pairs of treats hiding under the lids.',
    steps: s => [
      'Tap a lid to see the treat under it, then tap a second lid.',
      'Two of the same treat stay showing.',
      'Two different treats get covered again, and that is a miss. Remember where they were. ' + s.tries + ' misses and the game is over.'
    ],
    winLine: s => s.state.misses === 0 ? 'All 8 pairs without a miss!' : 'All 8 pairs with ' + s.state.misses + (s.state.misses === 1 ? ' miss.' : ' misses.'),
    failLine: 'Out of misses.',
    answerLabel: null, // the lids all lift
    share: s => { const found = s.state.moves.filter(m => m.pair === 'match').length; return 'Twin Treats ' + found + '/8 pairs\n' + '🍬'.repeat(found) + (s.state.misses ? ' ' + s.state.misses + (s.state.misses === 1 ? ' miss' : ' misses') : ''); },
    answer() {},

    mount(ctx) {
      const total = ctx.open.cards, names = {}, cards = [], max = ctx.tries;
      ctx.open.treats.forEach(f => { names[f.id] = f.name; });
      let misses = ctx.state.misses || 0, busy = false, over = ctx.state.done;

      const box = U.el('div', 'cards');
      for (let i = 0; i < total; i++) {
        const b = U.btn('card');
        b.setAttribute('aria-label', 'Lid ' + (i + 1));
        b.addEventListener('click', () => lift(i));
        cards.push(b); box.appendChild(b);
      }
      const meter = U.meter('Misses left', max);
      ctx.board.appendChild(box);
      ctx.pad.appendChild(meter.el);

      function show(i, face, cls) {
        const b = cards[i];
        if (!b.firstChild) b.appendChild(U.doodle(face));
        b.offsetWidth; // so the picture fades in from the lid
        b.classList.add('up'); if (cls) b.classList.add(cls);
        b.setAttribute('aria-label', 'Lid ' + (i + 1) + ': ' + names[face]);
      }
      function hide(i) { const b = cards[i]; b.classList.remove('up'); b.setAttribute('aria-label', 'Lid ' + (i + 1)); setTimeout(() => { if (!b.classList.contains('up')) b.textContent = ''; }, 260); }
      function lock() { cards.forEach(b => { b.disabled = over || b.classList.contains('found'); }); }

      function lift(i) {
        if (busy || over || cards[i].classList.contains('up')) return;
        busy = true;
        ctx.send({ i }).then(async res => {
          if (res.error) { busy = false; return; }
          const m = res.move;
          show(i, m.face);
          if (m.pair === 'match') { cards[i].classList.add('found'); cards[m.j].classList.add('found'); ctx.say('Two of a kind: ' + names[m.face] + '!'); }
          else if (m.pair === 'miss') { misses++; meter.set(max - misses); ctx.say(names[m.face] + '. Not a pair. ' + (max - misses) + ' misses left.'); await U.pause(950); if (!res.done) { hide(i); hide(m.j); } }
          else ctx.say(names[m.face] + '.');
          over = res.done; busy = false; lock();
          if (res.done) { if (!res.solved && res.answer) res.answer.forEach((f, k) => { if (!cards[k].classList.contains('up')) show(k, f, 'late'); }); await U.wait(600); ctx.finish(); }
        });
      }

      // put back what was already found, and a lid that was left up
      const mv = ctx.state.moves;
      mv.forEach(m => { if (m.pair === 'match') { show(m.i, m.face, 'found'); show(m.j, m.face, 'found'); } });
      if (mv.length && mv[mv.length - 1].pair === null) show(mv[mv.length - 1].i, mv[mv.length - 1].face);
      if (over && !ctx.state.solved && ctx.answer) ctx.answer.forEach((f, k) => { if (!cards[k].classList.contains('up')) show(k, f, 'late'); });
      meter.set(max - misses); lock();
      return () => {};
    }
  };
})();
