/* Candy Code: find the secret row of 5 sweets out of 8. */
(function () {
  const SS = window.SS, U = SS.ui;
  const WORDS = { hit: 'right spot', near: 'wrong spot', miss: 'not in the code' };
  const EMOJI = { hit: '🟩', near: '🟨', miss: '⬜' };

  SS.games.code = {
    goal: s => 'Find the secret row of ' + s.open.slots + ' sweets. You get ' + s.tries + ' tries.',
    steps: s => [
      'Tap ' + s.open.slots + ' sweets to fill the row, then press Check.',
      'Every sweet in your row gets a colour:\n{hit} right sweet, right spot\n{near} right sweet, wrong spot\n{miss} not in the secret row',
      'Use the colours to make a better guess. The same sweet can be in the secret row more than once.'
    ],
    winLine: s => 'Cracked it in ' + s.state.moves.length + ' of ' + s.tries + '.',
    failLine: 'Out of tries.',
    answerLabel: 'The code was',
    share: s => 'Candy Code ' + (s.state.solved ? s.state.moves.length : 'X') + '/' + s.tries + '\n' + s.state.moves.map(m => m.marks.map(k => EMOJI[k]).join('')).join('\n'),

    answer(host, s) {
      const by = {}; s.open.sweets.forEach(x => { by[x.id] = x; });
      const row = U.el('div', 'row');
      s.answer.forEach(id => { const d = U.el('span', 'slot hit'); d.appendChild(U.doodle(by[id].img, by[id].w, by[id].h)); d.setAttribute('aria-label', by[id].name); d.setAttribute('role', 'img'); row.appendChild(d); });
      host.appendChild(row);
    },

    mount(ctx) {
      const o = ctx.open, N = o.slots, by = {};
      o.sweets.forEach(s => { by[s.id] = s; });
      const face = id => U.doodle(by[id].img, by[id].w, by[id].h);
      const g = U.grid(ctx.tries, N), cur = [], pal = {};
      let r = ctx.state.moves.length, busy = false, over = ctx.state.done;

      ctx.board.appendChild(g.el);
      ctx.board.appendChild(U.legend('code'));

      const tray = U.el('div', 'palette');
      o.sweets.forEach(s => {
        const b = U.btn('sweet'); b.appendChild(face(s.id)); b.setAttribute('aria-label', 'Add ' + s.name);
        b.addEventListener('click', () => { if (busy || over || cur.length >= N) return; cur.push(s.id); paintCur(); });
        pal[s.id] = b; tray.appendChild(b);
      });
      const back = () => { if (busy || over || !cur.length) return; cur.pop(); paintCur(); };
      const acts = U.actions(back, check);
      const down = e => U.keys2(e, { onEnter: check, onBack: back });
      document.addEventListener('keydown', down);
      ctx.pad.appendChild(tray); ctx.pad.appendChild(acts.el);

      g.rows.forEach((row, t) => row.slots.forEach((b, i) => b.addEventListener('click', () => {
        if (busy || over || t !== r || i >= cur.length) return;
        cur.splice(i, 1); paintCur();
      })));

      function paintCur() {
        g.rows.forEach((row, t) => row.el.classList.toggle('cur', !over && t === r));
        if (!over && g.rows[r]) g.rows[r].slots.forEach((b, i) => {
          b.textContent = '';
          const id = cur[i];
          if (id) b.appendChild(face(id));
          b.classList.toggle('full', !!id);
          b.disabled = !id;
          b.setAttribute('aria-label', id ? 'Spot ' + (i + 1) + ': ' + by[id].name + '. Tap to take it out.' : 'Spot ' + (i + 1) + ': empty');
        });
        o.sweets.forEach(s => { pal[s.id].disabled = over || cur.length >= N; });
        acts.del.disabled = over || !cur.length;
        acts.go.disabled = over || cur.length !== N;
      }

      async function reveal(t, m, animate) {
        const slots = g.rows[t].slots;
        g.rows[t].el.classList.remove('cur');
        slots.forEach((b, i) => { b.textContent = ''; b.appendChild(face(m.pick[i])); b.disabled = true; b.classList.remove('full'); });
        for (let i = 0; i < N; i++) {
          if (animate) await U.wait(130);
          slots[i].classList.add(m.marks[i]);
          if (animate) slots[i].classList.add('pop');
          slots[i].setAttribute('aria-label', 'Try ' + (t + 1) + ', spot ' + (i + 1) + ': ' + by[m.pick[i]].name + ', ' + WORDS[m.marks[i]]);
        }
        m.pick.forEach(id => { if (m.pick.every((k, i) => k !== id || m.marks[i] === 'miss')) pal[id].classList.add('out'); }); // every one of it missed: it is not in the code
      }

      function check() {
        if (busy || over || cur.length !== N) return;
        busy = true;
        ctx.send({ pick: cur.slice() }).then(async res => {
          if (res.error) { busy = false; return; }
          await reveal(r, res.move, true);
          const hits = res.move.marks.filter(k => k === 'hit').length, nears = res.move.marks.filter(k => k === 'near').length;
          ctx.say('Try ' + (r + 1) + ': ' + hits + ' in the right spot, ' + nears + ' in the wrong spot.');
          r++; cur.length = 0; over = res.done; busy = false;
          paintCur();
          if (res.done) { if (res.solved) g.rows[r - 1].el.classList.add('won'); await U.wait(500); ctx.finish(); }
        });
      }

      ctx.state.moves.forEach((m, t) => { reveal(t, m, false); });
      paintCur();
      return () => document.removeEventListener('keydown', down);
    }
  };
})();
