/* Odd Scoop Out: the scoops come in matching groups, and one scoop does not match its group. */
(function () {
  const SS = window.SS, U = SS.ui;

  SS.games.odd = {
    how: s => 'Each flavour has its own look, but one scoop is a little different from the rest of its flavour. Find it. You get ' + s.tries + ' taps.',
    winLine: s => { const n = s.state.moves.length; return n === 1 ? 'Spotted it on the first tap!' : 'Spotted it in ' + n + ' taps.'; },
    failLine: 'Out of taps.',
    answerLabel: null, // the odd scoop lights up
    share: s => 'Odd Scoop Out ' + (s.state.solved ? s.state.moves.length : 'X') + '/' + s.tries + '\n' + s.state.moves.map(m => m.right ? '🍦' : '❌').join(''),
    answer() {},

    mount(ctx) {
      const P = ctx.open.people, who = [];
      let busy = false, over = ctx.state.done, taps = ctx.state.moves.length;

      const crowd = U.el('div', 'people five');
      crowd.style.setProperty('--n', ctx.open.size);
      P.forEach((a, i) => {
        const b = U.btn('who');
        b.appendChild(U.scoop(a));
        b.setAttribute('aria-label', U.scoopName(a));
        b.addEventListener('click', () => tap(i));
        who.push(b); crowd.appendChild(b);
      });
      const meter = U.meter('Taps left', ctx.tries);
      ctx.board.appendChild(crowd);
      ctx.pad.appendChild(meter.el);

      function mark(m) { who[m.i].classList.add(m.right ? 'hit' : 'miss'); who[m.i].disabled = true; }
      function lock() { if (over) who.forEach(b => { b.disabled = true; }); }

      function tap(i) {
        if (busy || over || who[i].disabled) return;
        busy = true;
        ctx.send({ i }).then(async res => {
          busy = false;
          if (res.error) return;
          mark(res.move); taps++; over = res.done;
          meter.set(ctx.tries - taps);
          ctx.say(res.move.right ? 'That is the odd one!' : 'That one matches its group. ' + (ctx.tries - taps) + ' taps left.');
          lock();
          if (res.done) { if (!res.solved && res.answer != null) who[res.answer].classList.add('hit'); await U.wait(700); ctx.finish(); }
        });
      }

      ctx.state.moves.forEach(mark);
      meter.set(ctx.tries - taps);
      if (over && !ctx.state.solved && ctx.answer != null) who[ctx.answer].classList.add('hit');
      lock();
      return () => {};
    }
  };
})();
