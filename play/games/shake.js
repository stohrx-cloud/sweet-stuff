/* Mystery Shake: match the colour of the mystery shake by choosing pumps of four syrups.
   You only see what a recipe looks like after you mix it, and every mix costs a try. */
(function () {
  const SS = window.SS, U = SS.ui;
  const recipe = (p, syrups) => syrups.map((s, i) => (p[i] === 0 ? 'no ' : p[i] + (p[i] === 1 ? ' pump of ' : ' pumps of ')) + s.name.toLowerCase()).join(', ');
  const same = (a, b) => a.every((v, i) => v === b[i]);

  SS.games.shake = {
    goal: 'Make a shake the same colour as the mystery shake.',
    steps: s => [
      'Press + and \u2212 to choose the pumps of each syrup, from 0 to ' + s.open.max + '.',
      'Press Mix it to see the colour you made and how close it is. 100% is a perfect match.',
      'Change the pumps and mix again. Your earlier mixes stay on the list so you can compare. You get ' + s.tries + ' mixes.'
    ],
    winLine: s => { const n = s.state.moves.length; return n === 1 ? 'A perfect match on the first mix!' : 'A perfect match in ' + n + ' mixes.'; },
    failLine: 'Out of mixes.',
    answerLabel: 'The mystery shake was',
    share: s => 'Mystery Shake ' + (s.state.solved ? s.state.moves.length : 'X') + '/' + s.tries + '\n' + s.state.moves.map(m => m.pct + '%').join(' → '),
    answer(host, s) { host.appendChild(U.el('p', '', recipe(s.answer, s.open.syrups) + '.')); },

    mount(ctx) {
      const o = ctx.open, S = o.syrups, p = S.map(() => 0), nums = [], minus = [], plus = [], made = [];
      let busy = false, over = ctx.state.done, last = null;

      const cups = U.el('div', 'cups');
      const cup = (cls, text) => { const f = U.el('div', 'cupf'), c = U.el('div', 'cup ' + cls), t = U.el('p', 'cup-t', text); f.appendChild(c); f.appendChild(t); cups.appendChild(f); return { c, t }; };
      const target = cup('theirs', 'Mystery shake'), mine = cup('mine', 'Your shake');
      target.c.style.setProperty('--c', o.target);
      const match = U.el('p', 'hint match');

      // the list of mixes: a heading row of syrup colours, then one row for each mix
      const log = U.el('div', 'mixlog'), head = U.el('div', 'mix-head'), past = U.el('ol', 'mixes');
      log.style.setProperty('--s', S.length);
      head.appendChild(U.el('span'));
      S.forEach(s => { const k = U.el('i', 'mix-key'); k.style.background = 'rgb(' + s.rgb.join(',') + ')'; head.appendChild(k); });
      head.appendChild(U.el('span', 'mix-p', 'Match'));
      head.setAttribute('aria-hidden', 'true');
      log.appendChild(head); log.appendChild(past);
      log.hidden = true;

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
      const meter = U.meter('Mixes left', ctx.tries);
      const go = U.btn('btn wide', 'Mix it');
      go.addEventListener('click', mix);
      ctx.board.appendChild(cups); ctx.board.appendChild(match); ctx.board.appendChild(log);
      ctx.pad.appendChild(rows); ctx.pad.appendChild(meter.el); ctx.pad.appendChild(go);

      function paint() {
        const empty = !p.some(v => v > 0), tried = made.some(q => same(q, p));
        S.forEach((s, i) => {
          nums[i].textContent = p[i];
          nums[i].setAttribute('aria-label', p[i] + ' pumps of ' + s.name.toLowerCase());
          minus[i].disabled = over || p[i] < 1; plus[i].disabled = over || p[i] >= o.max;
        });
        // your cup shows the last shake you mixed, never the one you are still planning
        mine.c.style.setProperty('--c', last ? last.hex : o.base);
        mine.t.textContent = last ? 'Your last mix' : 'Your shake';
        match.textContent = !last ? 'Add some syrup and mix your first shake.'
          : last.pct === 100 ? 'A perfect match!'
          : tried && !over && !same(last.p, p) ? 'You already tried that mix.'
          : 'That mix was a ' + last.pct + '% match.';
        meter.set(ctx.tries - made.length);
        go.disabled = over || busy || empty || tried;
      }
      function record(m) {
        const li = U.el('li'), dot = U.el('i', 'mix-dot');
        dot.style.background = m.hex;
        li.appendChild(dot);
        m.p.forEach(v => li.appendChild(U.el('span', 'mix-n' + (v ? '' : ' zero'), v)));
        li.appendChild(U.el('span', 'mix-p', m.pct + '%'));
        li.setAttribute('aria-label', 'Mix ' + (made.length + 1) + ': ' + recipe(m.p, S) + ', ' + m.pct + '% match');
        past.appendChild(li);
        made.push(m.p.slice()); last = m; log.hidden = false;
      }

      function mix() {
        if (busy || over) return;
        busy = true; paint();
        ctx.send({ p: p.slice() }).then(async res => {
          busy = false;
          if (res.error) { paint(); return; }
          record(res.move); over = res.done;
          paint();
          ctx.say(match.textContent + ' ' + (ctx.tries - made.length) + ' mixes left.');
          if (res.done) { await U.wait(700); ctx.finish(); }
        });
      }

      ctx.state.moves.forEach(m => { record(m); m.p.forEach((v, i) => { p[i] = v; }); });
      paint();
      return () => {};
    }
  };
})();
