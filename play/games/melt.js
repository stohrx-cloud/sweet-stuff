/* Meltdown: guess the treat one letter at a time. Every miss melts the scoop a little. */
(function () {
  const SS = window.SS, U = SS.ui;

  SS.games.melt = {
    goal: 'Spell the hidden treat before the scoop melts away.',
    steps: s => [
      'Read the clue, then tap a letter you think is in the treat.',
      'A right letter fills in everywhere it belongs.',
      'A wrong letter melts the scoop a little. ' + s.tries + ' wrong letters and it is gone.'
    ],
    winLine: s => s.state.misses === 0 ? 'Saved the scoop without a single miss!' : 'Saved the scoop with ' + s.state.misses + (s.state.misses === 1 ? ' miss.' : ' misses.'),
    failLine: 'The scoop melted.',
    answerLabel: null, // the letters fill in on the board
    share: s => 'Meltdown ' + (s.state.solved ? '🍦' : '💧') + '\n' + (s.state.misses ? s.state.misses + (s.state.misses === 1 ? ' miss ' : ' misses ') + '💧'.repeat(s.state.misses) : 'No misses'),
    answer() {},

    mount(ctx) {
      const pattern = ctx.open.pattern, max = ctx.tries, lts = [];
      let misses = ctx.state.misses || 0, busy = false, over = ctx.state.done;

      const art = U.el('div', 'melt-art');
      art.setAttribute('aria-hidden', 'true');
      const puddle = U.el('i', 'puddle'), scoop = U.doodle('b-strawberry', 400, 300), cone = U.doodle('b-coneEmpty', 400, 400);
      scoop.className = 'm-scoop'; cone.className = 'm-cone';
      art.appendChild(puddle); art.appendChild(cone); art.appendChild(scoop);

      const phrase = U.el('div', 'phrase');
      let wordEl = U.el('span', 'wordg');
      pattern.split('').forEach((c, i) => {
        if (c === ' ') { phrase.appendChild(wordEl); wordEl = U.el('span', 'wordg'); lts.push(null); return; }
        const s = U.el('span', 'lt'); lts[i] = s; wordEl.appendChild(s);
      });
      phrase.appendChild(wordEl);

      const meter = U.meter('Misses left', max);
      const kb = U.keyboard(guess);
      ctx.board.appendChild(art);
      if (ctx.open.hint) ctx.board.appendChild(U.el('p', 'hint', 'Clue: ' + ctx.open.hint));
      ctx.board.appendChild(phrase);
      ctx.pad.appendChild(meter.el); ctx.pad.appendChild(kb.el);

      function paint() {
        art.style.setProperty('--melt', misses / max);
        art.classList.toggle('gone', misses >= max);
        meter.set(max - misses);
        const open = lts.filter(s => s && s.textContent).length, total = lts.filter(Boolean).length;
        phrase.setAttribute('aria-label', 'The treat: ' + open + ' of ' + total + ' letters found');
        if (over) Object.keys(kb.keys).forEach(k => { kb.keys[k].disabled = true; });
      }
      function apply(m) {
        const b = kb.keys[m.letter];
        b.disabled = true;
        kb.mark(m.letter, m.at.length ? 'hit' : 'miss');
        m.at.forEach(i => { lts[i].textContent = m.letter; lts[i].classList.add('got'); });
      }
      function fill(answer) { answer.split('').forEach((c, i) => { if (lts[i] && !lts[i].textContent) { lts[i].textContent = c; lts[i].classList.add('late'); } }); }

      function guess(L) {
        if (busy || over || kb.keys[L].disabled) return;
        busy = true;
        ctx.send({ letter: L }).then(async res => {
          if (res.error) { busy = false; return; }
          apply(res.move);
          if (!res.move.at.length) misses++;
          over = res.done; busy = false;
          paint();
          ctx.say(res.move.at.length ? L + ' is in it, ' + res.move.at.length + (res.move.at.length === 1 ? ' time.' : ' times.') : 'No ' + L + '. ' + (max - misses) + ' misses left.');
          if (res.done) { if (!res.solved && res.answer) fill(res.answer); await U.wait(700); ctx.finish(); }
        });
      }

      ctx.state.moves.forEach(apply);
      if (over && !ctx.state.solved && ctx.answer) fill(ctx.answer);
      paint();
      return () => kb.off();
    }
  };
})();
