/* Sweet Word: guess the 5-letter sweet-shop word. */
(function () {
  const SS = window.SS, U = SS.ui;
  const WORDS = { hit: 'right spot', near: 'wrong spot', miss: 'not in the word' };
  const EMOJI = { hit: '🟩', near: '🟨', miss: '⬜' };

  SS.games.word = {
    goal: s => 'Guess the secret ' + s.open.letters + '-letter word. You get ' + s.tries + ' tries.',
    steps: s => [
      'Type ' + s.open.letters + ' letters, then press Check or Enter.',
      'Every letter gets a colour:\n{hit} right letter, right spot\n{near} in the word, but in a different spot\n{miss} not in the word',
      'The word is always a treat, a flavour or something else from the shop.'
    ],
    winLine: s => 'Got it in ' + s.state.moves.length + ' of ' + s.tries + '.',
    failLine: 'Out of tries.',
    answerLabel: 'The word was',
    share: s => 'Sweet Word ' + (s.state.solved ? s.state.moves.length : 'X') + '/' + s.tries + '\n' + s.state.moves.map(m => m.marks.map(k => EMOJI[k]).join('')).join('\n'),

    answer(host, s) {
      const row = U.el('div', 'row');
      s.answer.split('').forEach(c => row.appendChild(U.el('span', 'slot hit', c)));
      row.setAttribute('aria-label', s.answer); row.setAttribute('role', 'img');
      host.appendChild(row);
    },

    mount(ctx) {
      const N = ctx.open.letters, g = U.grid(ctx.tries, N);
      let cur = '', r = ctx.state.moves.length, busy = false, over = ctx.state.done;

      ctx.board.appendChild(g.el);
      ctx.board.appendChild(U.legend('word'));

      const kb = U.keyboard(c => { if (busy || over || cur.length >= N) return; cur += c; paintCur(); }, { onEnter: check, onBack: back });
      const acts = U.actions(back, check);
      ctx.pad.appendChild(kb.el); ctx.pad.appendChild(acts.el);

      function back() { if (busy || over || !cur) return; cur = cur.slice(0, -1); paintCur(); }

      function paintCur() {
        g.rows.forEach((row, t) => row.el.classList.toggle('cur', !over && t === r));
        if (!over && g.rows[r]) g.rows[r].slots.forEach((b, i) => {
          b.textContent = cur[i] || '';
          b.classList.toggle('full', !!cur[i]);
          b.setAttribute('aria-label', 'Letter ' + (i + 1) + ': ' + (cur[i] || 'empty'));
        });
        acts.del.disabled = over || !cur;
        acts.go.disabled = over || cur.length !== N;
        Object.keys(kb.keys).forEach(k => { kb.keys[k].disabled = over; });
      }

      async function reveal(t, m, animate) {
        const slots = g.rows[t].slots;
        g.rows[t].el.classList.remove('cur');
        slots.forEach((b, i) => { b.textContent = m.word[i]; b.classList.remove('full'); });
        for (let i = 0; i < N; i++) {
          if (animate) await U.wait(130);
          slots[i].classList.add(m.marks[i]);
          if (animate) slots[i].classList.add('pop');
          slots[i].setAttribute('aria-label', 'Try ' + (t + 1) + ', letter ' + (i + 1) + ': ' + m.word[i] + ', ' + WORDS[m.marks[i]]);
        }
        m.word.split('').forEach((c, i) => kb.mark(c, m.marks[i]));
      }

      function check() {
        if (busy || over || cur.length !== N) return;
        busy = true;
        ctx.send({ word: cur }).then(async res => {
          if (res.error) { busy = false; return; }
          await reveal(r, res.move, true);
          const hits = res.move.marks.filter(k => k === 'hit').length, nears = res.move.marks.filter(k => k === 'near').length;
          ctx.say('Try ' + (r + 1) + ': ' + hits + ' in the right spot, ' + nears + ' in the wrong spot.');
          r++; cur = ''; over = res.done; busy = false;
          paintCur();
          if (res.done) { if (res.solved) g.rows[r - 1].el.classList.add('won'); await U.wait(500); ctx.finish(); }
        });
      }

      ctx.state.moves.forEach((m, t) => { reveal(t, m, false); });
      paintCur();
      return () => kb.off();
    }
  };
})();
