/* Asteroid Alley: fly to Planet Scoop one spot at a time. Numbers count the cookie asteroids touching a spot. */
(function () {
  const SS = window.SS, U = SS.ui;

  SS.games.alley = {
    goal: 'Fly your rocket to Planet Scoop without bumping into the hidden cookie asteroids.',
    steps: s => [
      'Tap a spot beside your rocket to fly there. You go one spot at a time, in any direction.',
      'The number on your spot counts the asteroids hiding in the spots that touch it. A 0 means every spot around you is safe.',
      'Fly into an asteroid and you lose a shield. You have ' + s.tries + ' shields.'
    ],
    winLine: s => { const left = s.tries - s.state.misses; return left === s.tries ? 'Landed on Planet Scoop without a bump!' : 'Landed on Planet Scoop with ' + left + (left === 1 ? ' shield left.' : ' shields left.'); },
    failLine: 'Out of shields.',
    answerLabel: null, // the asteroids all show on the map
    share: s => 'Asteroid Alley ' + (s.state.solved ? '🚀🪐' : '🚀💥') + '\n' + '🛡️'.repeat(Math.max(0, s.tries - s.state.misses)) + '🍪'.repeat(s.state.misses),
    answer() {},

    mount(ctx) {
      const o = ctx.open, w = o.w, h = o.h, cells = [];
      let pos = o.start, hits = ctx.state.misses || 0, busy = false, over = ctx.state.done;

      const sky = U.el('div', 'sky alley');
      sky.style.setProperty('--n', w);
      for (let y = 0; y < h; y++) {
        cells.push([]);
        for (let x = 0; x < w; x++) {
          const b = U.btn('cell');
          b.addEventListener('click', () => fly(x, y));
          cells[y].push(b); sky.appendChild(b);
        }
      }
      const rocket = U.doodle('rocket', 239, 368);
      rocket.className = 'rocket';
      sky.appendChild(rocket);
      const meter = U.meter('Shields left', ctx.tries);
      const key = U.el('p', 'legend');
      [['n0', '0 touching'], ['n1', '1'], ['n2', '2'], ['n3', '3 or more']].forEach(([c, t]) => { const s = U.el('span', 'lg'); s.appendChild(U.el('i', 'lg-dot ' + c)); s.appendChild(document.createTextNode(t)); key.appendChild(s); });
      ctx.board.appendChild(sky);
      ctx.pad.appendChild(meter.el); ctx.pad.appendChild(key);

      const at = (x, y) => cells[y][x];
      const label = (x, y) => 'Row ' + (y + 1) + ', column ' + (x + 1);
      function seen(x, y, n) {
        const c = at(x, y);
        if (c.classList.contains('goal')) return;
        c.textContent = n; c.classList.add('seen', 'n' + Math.min(n, 3));
        c.dataset.n = n;
      }
      function rock(x, y, late) {
        const c = at(x, y);
        if (c.classList.contains('rock')) return;
        c.textContent = ''; c.className = 'cell rock' + (late ? ' late' : '');
        c.appendChild(U.doodle('cookie', 319, 316));
      }
      function park() {
        const c = at(pos.x, pos.y);
        rocket.style.transform = 'translate(' + (c.offsetLeft + c.offsetWidth - 20) + 'px,' + (c.offsetTop - 12) + 'px) rotate(18deg)';
      }
      function reach() { // which spots the rocket can fly to next
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const c = at(x, y), near = Math.max(Math.abs(x - pos.x), Math.abs(y - pos.y)) === 1, isRock = c.classList.contains('rock');
          const can = !over && near && !isRock;
          c.disabled = !can;
          c.classList.toggle('ring', can && !c.classList.contains('seen'));
          c.setAttribute('aria-label', label(x, y) + (isRock ? ': cookie asteroid' : c.classList.contains('goal') ? ': Planet Scoop' : c.dataset.n !== undefined ? ': ' + c.dataset.n + ' asteroids touching' : '') + (x === pos.x && y === pos.y ? ', your rocket is here' : ''));
        }
      }

      function fly(x, y) {
        if (busy || over) return;
        busy = true;
        ctx.send({ x, y }).then(async res => {
          if (res.error) { busy = false; return; }
          const m = res.move;
          over = res.done;
          if (m.hit) {
            hits++; rock(x, y); meter.set(ctx.tries - hits);
            sky.classList.remove('bump'); sky.offsetWidth; sky.classList.add('bump');
            ctx.say('Bump! A cookie asteroid. ' + (ctx.tries - hits) + ' shields left.');
          } else {
            pos = { x, y }; park();
            await U.wait(280);
            seen(x, y, m.n);
            ctx.say(res.solved ? 'You landed on Planet Scoop!' : m.n + ' asteroids touching this spot.');
          }
          busy = false; reach();
          if (res.done) {
            if (res.solved) { at(x, y).classList.add('home'); rocket.hidden = true; }
            else if (res.answer) res.answer.forEach(r => rock(r.x, r.y, true));
            await U.wait(650); ctx.finish();
          }
        });
      }

      at(o.goal.x, o.goal.y).classList.add('goal');
      at(o.goal.x, o.goal.y).appendChild(U.doodle('planet', 327, 215));
      seen(o.start.x, o.start.y, 0); // the launch pad is always clear all round
      ctx.state.moves.forEach(m => { if (m.hit) rock(m.x, m.y); else { pos = { x: m.x, y: m.y }; seen(m.x, m.y, m.n); } });
      meter.set(ctx.tries - hits);
      if (over) {
        if (ctx.state.solved) { at(pos.x, pos.y).classList.add('home'); rocket.hidden = true; }
        else if (ctx.answer) ctx.answer.forEach(r => rock(r.x, r.y, true));
      }
      reach();
      requestAnimationFrame(park);
      addEventListener('resize', park);
      return () => removeEventListener('resize', park);
    }
  };
})();
