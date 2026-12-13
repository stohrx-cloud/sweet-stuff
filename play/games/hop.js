/* Explorer Hop: Planet Scoop hides on the map. Each landing says how many hops away it is. */
(function () {
  const SS = window.SS, U = SS.ui;

  SS.games.hop = {
    goal: s => 'Find Planet Scoop. It is hiding under one of the spots, and you get ' + s.tries + ' hops.',
    steps: [
      'Tap any spot to land your rocket on it.',
      'A number shows up: that is how many spots away the planet is. Count sideways, up and down, or corner to corner. A 1 means the planet is right beside you.',
      'Spots with a light ring are where the planet could be, going by your last hop. Land on the planet to win.'
    ],
    winLine: s => s.state.moves.length === 1 ? 'Found it on the first hop!' : 'Found it in ' + s.state.moves.length + ' hops.',
    failLine: 'Out of hops.',
    answerLabel: null, // the map shows it
    share: s => 'Explorer Hop ' + (s.state.solved ? s.state.moves.length : 'X') + '/' + s.tries + '\n🚀 ' + s.state.moves.map(m => m.d === 0 ? '🪐' : m.d).join(' '),
    answer() {},

    mount(ctx) {
      const n = ctx.open.size, cells = [];
      const sky = U.el('div', 'sky');
      sky.style.setProperty('--n', n);
      let busy = false, over = ctx.state.done, left = ctx.tries - ctx.state.moves.length;

      for (let y = 0; y < n; y++) {
        cells.push([]);
        for (let x = 0; x < n; x++) {
          const b = U.btn('cell');
          b.setAttribute('aria-label', 'Row ' + (y + 1) + ', column ' + (x + 1));
          b.addEventListener('click', () => land(x, y));
          cells[y].push(b); sky.appendChild(b);
        }
      }
      const rocket = U.doodle('rocket', 239, 368);
      rocket.className = 'rocket'; rocket.hidden = true;
      sky.appendChild(rocket);

      const meter = U.meter('Hops left', ctx.tries);
      const key = U.el('p', 'legend');
      [['d1', '1 hop away'], ['d2', '2'], ['d3', '3'], ['d4', '4 or more']].forEach(([c, t]) => { const s = U.el('span', 'lg'); s.appendChild(U.el('i', 'lg-dot ' + c)); s.appendChild(document.createTextNode(t)); key.appendChild(s); });
      ctx.board.appendChild(sky);
      ctx.pad.appendChild(meter.el); ctx.pad.appendChild(key);

      let last = null;
      function park() { // put the rocket on the corner of the latest landing spot
        if (!last) return;
        const c = cells[last.y][last.x];
        rocket.hidden = false;
        rocket.style.transform = 'translate(' + (c.offsetLeft + c.offsetWidth - 20) + 'px,' + (c.offsetTop - 12) + 'px) rotate(18deg)';
      }
      function home(x, y, missed) {
        const c = cells[y][x];
        c.textContent = ''; c.className = 'cell home' + (missed ? ' missed' : '');
        c.appendChild(U.doodle('planet', 327, 215));
        c.setAttribute('aria-label', 'Row ' + (y + 1) + ', column ' + (x + 1) + ': Planet Scoop');
      }
      function mark(m) {
        const c = cells[m.y][m.x];
        c.disabled = true;
        if (m.d === 0) home(m.x, m.y, false);
        else { c.textContent = m.d; c.classList.add('d' + Math.min(m.d, 4)); c.setAttribute('aria-label', 'Row ' + (m.y + 1) + ', column ' + (m.x + 1) + ': ' + m.d + (m.d === 1 ? ' hop away' : ' hops away')); }
      }
      function ring(m) { // the spots the planet could be on, going by the latest landing
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const on = !!m && m.d > 0 && !over && Math.max(Math.abs(x - m.x), Math.abs(y - m.y)) === m.d && !cells[y][x].disabled;
          cells[y][x].classList.toggle('ring', on);
        }
      }
      function lock() { if (over) cells.forEach(row => row.forEach(c => { c.disabled = true; })); }

      function land(x, y) {
        if (busy || over) return;
        busy = true;
        ctx.send({ x, y }).then(async res => {
          if (res.error) { busy = false; return; }
          const m = res.move;
          last = m; left--; over = res.done;
          park();
          await U.wait(320);
          mark(m); ring(m); meter.set(left);
          if (m.d === 0) { rocket.hidden = true; ctx.say('You found Planet Scoop!'); }
          else ctx.say(m.d + (m.d === 1 ? ' hop away. ' : ' hops away. ') + left + (left === 1 ? ' hop left.' : ' hops left.'));
          busy = false;
          if (res.done) {
            lock(); ring(null);
            if (!res.solved && res.answer) home(res.answer.x, res.answer.y, true);
            await U.wait(600); ctx.finish();
          }
        });
      }

      ctx.state.moves.forEach(m => { mark(m); last = m; });
      meter.set(left);
      if (over) { lock(); if (!ctx.state.solved && ctx.answer) home(ctx.answer.x, ctx.answer.y, true); }
      else ring(last);
      const place = () => { if (last && last.d !== 0) park(); };
      requestAnimationFrame(place);
      addEventListener('resize', place);
      return () => removeEventListener('resize', place);
    }
  };
})();
