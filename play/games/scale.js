/* The Heavy Gumdrop: nine gumdrops, one heavier. Three goes on the scale, then one pick. */
(function () {
  const SS = window.SS, U = SS.ui;
  const list = a => a.map(i => i + 1).join(', ');
  const weighsIn = s => s.state.moves.filter(m => m.tip).length;

  SS.games.scale = {
    how: s => 'Nine gumdrops look the same, but one is heavier. Use the scale up to ' + s.tries + ' times to work out which one, then pick it. Tap a gumdrop to put it on the left side. Tap it again for the right side.',
    winLine: s => { const w = weighsIn(s); return w ? 'Found the heavy one with ' + w + (w === 1 ? ' weigh.' : ' weighs.') : 'Found the heavy one without the scale!'; },
    failLine: 'That was not the heavy one.',
    answerLabel: null, // the heavy gumdrop lights up in the tray
    share: s => 'The Heavy Gumdrop ' + (s.state.solved ? '⚖️✅' : '⚖️❌') + '\n' + weighsIn(s) + ' of ' + s.tries + ' weighs used',
    answer() {},

    mount(ctx) {
      const n = ctx.open.count, per = ctx.open.perPan, where = [], gds = [];
      let weighs = ctx.state.moves.filter(m => m.tip).length, busy = false, over = ctx.state.done;
      let picking = !over && weighs >= ctx.tries, chosen = null, note = '';

      const scale = U.el('div', 'scale'), beam = U.el('div', 'beam'), panL = U.el('div', 'pan pan-l'), panR = U.el('div', 'pan pan-r');
      beam.appendChild(panL); beam.appendChild(panR);
      scale.appendChild(U.el('i', 'post')); scale.appendChild(U.el('i', 'stand')); scale.appendChild(beam);
      const tray = U.el('div', 'tray'), prompt = U.el('p', 'hint'), log = U.el('ol', 'wlog');
      const meter = U.meter('Weighs left', ctx.tries);
      const acts = U.el('div', 'acts'), side = U.btn('btn btn-pale', ''), main = U.btn('btn', '');
      acts.appendChild(side); acts.appendChild(main);

      for (let i = 0; i < n; i++) {
        const b = U.btn('gd');
        b.dataset.i = i;
        b.appendChild(U.doodle('gumdropOrange', 224, 253));
        b.appendChild(U.el('span', 'gd-n', i + 1));
        b.addEventListener('click', () => tap(i));
        gds.push(b); where.push(0);
      }
      ctx.board.appendChild(scale); ctx.board.appendChild(tray); ctx.board.appendChild(prompt);
      ctx.pad.appendChild(meter.el); ctx.pad.appendChild(acts); ctx.pad.appendChild(log);

      const count = w => where.filter(v => v === w).length;
      const level = () => scale.style.setProperty('--tip', '0deg');
      function place() {
        gds.forEach((b, i) => { (picking || over ? tray : [tray, panL, panR][where[i]]).appendChild(b); });
      }
      function paint() {
        const L = count(1), R = count(2), left = ctx.tries - weighs;
        meter.set(left);
        gds.forEach((b, i) => {
          b.classList.toggle('sel', picking && chosen === i);
          b.disabled = over;
          b.setAttribute('aria-label', 'Gumdrop ' + (i + 1) + (picking || over ? '' : [', in the tray', ', on the left side', ', on the right side'][where[i]]));
        });
        if (picking) {
          side.textContent = 'Back to the scale'; side.disabled = over || left < 1;
          main.textContent = 'This is the heavy one'; main.disabled = over || busy || chosen === null;
          prompt.textContent = note || 'Tap the gumdrop you think is heavy.';
        } else {
          side.textContent = 'Pick the heavy one'; side.disabled = over;
          main.textContent = 'Weigh'; main.disabled = over || busy || left < 1 || !L || L !== R;
          prompt.textContent = note || (L !== R ? 'Put the same number on each side.' : L ? 'Ready to weigh.' : 'Tap gumdrops to put them on the scale.');
        }
        if (over) prompt.textContent = '';
      }
      function addLog(m) {
        const words = m.tip === 'even' ? 'they balance' : 'the ' + m.tip + ' side is heavier';
        log.appendChild(U.el('li', '', list(m.l) + ' against ' + list(m.r) + ': ' + words + '.'));
      }
      function finish(m, heavy) {
        gds.forEach(b => b.classList.remove('sel'));
        if (m.right) gds[m.pick].classList.add('heavy');
        else { gds[m.pick].classList.add('wrong'); if (heavy != null) gds[heavy].classList.add('heavy'); }
      }

      function tap(i) {
        if (busy || over) return;
        note = '';
        if (picking) { chosen = i; paint(); return; }
        level();
        const w = where[i];
        if (w === 0) where[i] = count(1) < per ? 1 : count(2) < per ? 2 : 0;
        else if (w === 1) where[i] = count(2) < per ? 2 : 0;
        else where[i] = 0;
        place(); paint();
      }
      side.addEventListener('click', () => {
        if (busy || over) return;
        note = ''; chosen = null; picking = !picking; level();
        place(); paint();
      });
      main.addEventListener('click', () => {
        if (busy || over) return;
        busy = true; paint();
        if (picking) {
          ctx.send({ pick: chosen }).then(async res => {
            busy = false;
            if (res.error) { paint(); return; }
            over = true; finish(res.move, res.answer);
            ctx.say(res.move.right ? 'Yes! Gumdrop ' + (chosen + 1) + ' is the heavy one.' : 'No. It was gumdrop ' + (res.answer + 1) + '.');
            paint(); await U.wait(700); ctx.finish();
          });
        } else {
          const l = [], r = [];
          where.forEach((w, i) => { if (w === 1) l.push(i); else if (w === 2) r.push(i); });
          ctx.send({ l, r }).then(async res => {
            if (res.error) { busy = false; paint(); return; }
            const m = res.move;
            weighs++;
            scale.style.setProperty('--tip', m.tip === 'left' ? '-8deg' : m.tip === 'right' ? '8deg' : '0deg');
            addLog(m);
            note = m.tip === 'even' ? 'They balance.' : 'The ' + m.tip + ' side is heavier.';
            ctx.say(note);
            busy = false; paint();
            if (weighs >= ctx.tries) { await U.pause(1300); if (!over) { picking = true; note = 'No weighs left. Tap the gumdrop you think is heavy.'; level(); place(); paint(); } }
          });
        }
      });

      ctx.state.moves.forEach(m => { if (m.tip) addLog(m); });
      place();
      if (over) { const last = ctx.state.moves[ctx.state.moves.length - 1]; if (last && last.pick !== undefined) finish(last, ctx.answer); }
      paint();
      return () => {};
    }
  };
})();
