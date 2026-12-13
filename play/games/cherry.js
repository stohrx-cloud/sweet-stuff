/* Who Took the Cherry?: sixteen scoops, five yes-or-no questions, one accusation. */
(function () {
  const SS = window.SS, U = SS.ui;
  const asked = s => s.state.moves.filter(m => m.ask).length;

  SS.games.cherry = {
    how: s => 'One of these scoops took the cherry. Ask up to ' + s.tries + ' questions to rule scoops out, then tap the one you think did it. You get one accusation.',
    winLine: s => { const q = asked(s); return q ? 'Caught the cherry thief with ' + q + (q === 1 ? ' question.' : ' questions.') : 'Caught the cherry thief without a single question!'; },
    failLine: 'Wrong scoop. The thief got away.',
    answerLabel: null, // the thief is shown holding the cherry
    share: s => 'Who Took the Cherry? ' + (s.state.solved ? '🍒✅' : '🍒❌') + '\n' + asked(s) + ' of ' + s.tries + ' questions asked',
    answer() {},

    mount(ctx) {
      const P = ctx.open.people, asks = ctx.open.asks, byId = {}, who = [], chips = {}, answers = [];
      asks.forEach(a => { byId[a.id] = a; });
      let busy = false, over = ctx.state.done, chosen = null;

      const crowd = U.el('div', 'people');
      crowd.style.setProperty('--n', 4);
      P.forEach((a, i) => {
        const b = U.btn('who');
        b.appendChild(U.scoop(a));
        b.addEventListener('click', () => { if (busy || over || b.classList.contains('out')) return; chosen = chosen === i ? null : i; paint(); });
        who.push(b); crowd.appendChild(b);
      });
      const meter = U.meter('Questions left', ctx.tries);
      const lead = U.el('p', 'hint', 'Is the cherry thief…');
      const list = U.el('div', 'asks');
      asks.forEach(a => {
        const c = U.btn('ask', a.text);
        c.setAttribute('aria-label', 'Ask: is the cherry thief ' + a.text);
        c.addEventListener('click', () => ask(a));
        chips[a.id] = c; list.appendChild(c);
      });
      const accuse = U.btn('btn wide', 'Accuse this scoop');
      accuse.addEventListener('click', blame);
      ctx.board.appendChild(crowd);
      ctx.pad.appendChild(meter.el); ctx.pad.appendChild(lead); ctx.pad.appendChild(list); ctx.pad.appendChild(accuse);

      function paint() {
        const left = ctx.tries - answers.length;
        meter.set(left);
        P.forEach((a, i) => {
          const out = answers.some(m => SS.fits(a, byId[m.ask]) !== m.yes); // an answer rules this scoop out
          if (out && chosen === i) chosen = null;
          who[i].classList.toggle('out', out && !over);
          who[i].classList.toggle('sel', chosen === i && !over);
          who[i].disabled = over || out;
          who[i].setAttribute('aria-label', U.scoopName(a) + (out ? ', ruled out' : chosen === i ? ', picked' : ''));
        });
        asks.forEach(a => { const c = chips[a.id], done = c.dataset.a; c.disabled = over || busy || !!done || left < 1; c.classList.toggle('spent', !done && (left < 1 || over)); });
        accuse.disabled = over || busy || chosen === null;
        lead.textContent = left < 1 && !over ? 'No questions left. Tap a scoop and accuse it.' : 'Is the cherry thief…';
      }
      function mark(m) {
        const c = chips[m.ask];
        answers.push(m);
        c.dataset.a = m.yes ? 'yes' : 'no';
        c.classList.add(m.yes ? 'yes' : 'no');
        c.textContent = byId[m.ask].text + ' ' + (m.yes ? 'Yes' : 'No');
      }
      function reveal(m, thief) {
        if (!m.right) who[m.accuse].classList.add('wrong');
        const t = who[thief];
        t.classList.add('hit');
        const ch = U.doodle('cherry', 249, 325); ch.className = 'took';
        t.appendChild(ch);
      }

      function ask(a) {
        if (busy || over || chips[a.id].dataset.a || answers.length >= ctx.tries) return;
        busy = true;
        ctx.send({ ask: a.id }).then(res => {
          busy = false;
          if (res.error) { paint(); return; }
          mark(res.move); paint();
          const still = who.filter(b => !b.classList.contains('out')).length;
          ctx.say((res.move.yes ? 'Yes. ' : 'No. ') + still + (still === 1 ? ' scoop left.' : ' scoops left.'));
        });
      }
      function blame() {
        if (busy || over || chosen === null) return;
        busy = true;
        ctx.send({ accuse: chosen }).then(async res => {
          busy = false;
          if (res.error) { paint(); return; }
          over = true;
          reveal(res.move, res.answer);
          ctx.say(res.move.right ? 'You caught the cherry thief!' : 'Wrong scoop. The thief got away.');
          paint(); await U.wait(800); ctx.finish();
        });
      }

      ctx.state.moves.forEach(m => { if (m.ask) mark(m); });
      if (over) { const last = ctx.state.moves[ctx.state.moves.length - 1]; if (last && last.accuse !== undefined) reveal(last, ctx.answer); }
      paint();
      return () => {};
    }
  };
})();
