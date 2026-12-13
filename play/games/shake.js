/* Mystery Shake: match the colour of the mystery shake by choosing pumps of three syrups. */
(function () {
  const SS = window.SS, U = SS.ui;
  const recipe = (p, syrups) => syrups.map((s, i) => (p[i] === 0 ? 'no ' : p[i] + (p[i] === 1 ? ' pump of ' : ' pumps of ')) + s.name.toLowerCase()).join(', ');

  SS.games.shake = {
    how: s => 'Match the mystery shake. Choose how many pumps of each syrup go in, then mix it. Every mix tells you how close you are. All three syrups together turn chocolate brown. You get ' + s.tries + ' tries.',
    winLine: s => { const n = s.state.moves.length; return n === 1 ? 'A perfect match on the first mix!' : 'A perfect match in ' + n + ' mixes.'; },
    failLine: 'Out of tries.',
    answerLabel: 'The mystery shake was',
    share: s => 'Mystery Shake ' + (s.state.solved ? s.state.moves.length : 'X') + '/' + s.tries + '\n' + s.state.moves.map(m => m.pct + '%').join(' → '),
    answer(host, s) { host.appendChild(U.el('p', '', recipe(s.answer, s.open.syrups) + '.')); },

    mount(ctx) {
      const o = ctx.open, S = o.syrups, p = S.map(() => 0), nums = [], minus = [], plus = [], dots = [];
      let busy = false, over = ctx.state.done, tries = ctx.state.moves.length;

      const cups = U.el('div', 'cups');
      const cup = (cls, text) => { const f = U.el('div', 'cupf'), c = U.el('div', 'cup ' + cls); f.appendChild(c); f.appendChild(U.el('p', 'cup-t', text)); cups.appendChild(f); return c; };
      const target = cup('theirs', 'Mystery shake'), mine = cup('mine', 'Your shake');
      target.style.setProperty('--c', o.target);
      const match = U.el('p', 'hint match');
      const past = U.el('ol', 'mixes');
      for (let i = 0; i < ctx.tries; i++) { const li = U.el('li'); li.appendChild(U.el('i', 'mix-dot')); li.appendChild(U.el('span', 'mix-p', '')); past.appendChild(li); dots.push(li); }

      const rows = U.el('div', 'syrups');
      S.forEach((s, i) => {
        const row = U.el('div', 'syrup');
        row.dataset.s = i;
        const dot = U.el('i', 'sy-dot'); dot.style.background = 'rgb(' + s.rgb.join(',') + ')';
        const less = U.btn('step minus', '−'), more = U.btn('step plus', '+'), num = U.el('span', 'sy-n', '0');
        less.setAttribute('aria-label', 'Less ' + s.name.toLowerCase()); more.setAttribute('aria-label', 'More ' + s.name.toLowerCase());
        less.addEventListener('click', () => { if (busy || over || p[i] < 1) return; p[i]--; paint(); });
        more.addEventListener('click', () => { if (busy || over || p[i] >= o.max) return; p[i]++; paint(); });
        row.appendChild(dot); row.appendChild(U.el('span', 'sy-name', s.name)); row.appendChild(less); row.appendChild(num); row.appendChild(more);
        nums.push(num); minus.push(less); plus.push(more); rows.appendChild(row);
      });
      const meter = U.meter('Tries left', ctx.tries);
      const go = U.btn('btn wide', 'Mix it');
      go.addEventListener('click', mix);
      ctx.board.appendChild(cups); ctx.board.appendChild(match); ctx.board.appendChild(past);
      ctx.pad.appendChild(rows); ctx.pad.appendChild(meter.el); ctx.pad.appendChild(go);

      function paint() {
        mine.style.setProperty('--c', SS.mixShake(p).hex);
        S.forEach((s, i) => {
          nums[i].textContent = p[i];
          nums[i].setAttribute('aria-label', p[i] + ' pumps of ' + s.name.toLowerCase());
          minus[i].disabled = over || p[i] < 1; plus[i].disabled = over || p[i] >= o.max;
        });
        meter.set(ctx.tries - tries);
        go.disabled = over || busy;
      }
      function record(m, k) {
        const li = dots[k];
        li.firstChild.style.background = m.hex; li.classList.add('on');
        li.lastChild.textContent = m.pct + '%';
        li.setAttribute('aria-label', 'Mix ' + (k + 1) + ': ' + recipe(m.p, S) + ', ' + m.pct + '% match');
        match.textContent = m.pct === 100 ? 'A perfect match!' : 'That mix was a ' + m.pct + '% match.';
      }

      function mix() {
        if (busy || over) return;
        busy = true; paint();
        ctx.send({ p: p.slice() }).then(async res => {
          busy = false;
          if (res.error) { paint(); return; }
          record(res.move, tries); tries++; over = res.done;
          ctx.say(match.textContent + ' ' + (ctx.tries - tries) + ' tries left.');
          paint();
          if (res.done) { await U.wait(700); ctx.finish(); }
        });
      }

      ctx.state.moves.forEach((m, k) => { record(m, k); m.p.forEach((v, i) => { p[i] = v; }); });
      if (!ctx.state.moves.length) match.textContent = 'Add some syrup and mix your first shake.';
      paint();
      return () => {};
    }
  };
})();
