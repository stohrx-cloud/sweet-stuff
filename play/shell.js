/* Sweet Stuff daily game: the page around the games (how to play, prize line, end panel, ticket, passport, preview controls). */
(function () {
  const SS = window.SS, U = SS.ui, $ = id => document.getElementById(id);
  let snap = null, off = null;

  const scoops = s => s.prizes + ' free ' + s.prize + (s.prizes === 1 ? '' : 's');
  const line = (host, cls, text) => { const p = U.el('p', cls, text); host.appendChild(p); return p; };
  const val = (v, s) => (typeof v === 'function' ? v(s) : v);

  /* ---------- how to play: one goal line, then numbered steps ----------
     In a step, a new line starts a row of its own and {hit} draws that mark's coloured dot. */
  const K_HOW = 'ss.how.v1'; // which games' steps the player folded away (this browser only)
  const folded = () => { try { return JSON.parse(localStorage.getItem(K_HOW)) || {}; } catch (e) { return {}; } };
  function howTo(s) {
    const G = SS.games[s.game.id], list = $('steps');
    $('goal').textContent = val(G.goal, s);
    list.textContent = '';
    val(G.steps, s).forEach(step => {
      const li = U.el('li');
      step.split('\n').forEach((row, i) => {
        const span = U.el('span', i ? 'st-row' : '');
        row.split(/(\{\w+\})/).forEach(part => {
          if (/^\{\w+\}$/.test(part)) span.appendChild(U.el('i', 'lg-dot ' + part.slice(1, -1)));
          else if (part) span.appendChild(document.createTextNode(part));
        });
        li.appendChild(span);
      });
      list.appendChild(li);
    });
    $('howto').dataset.how = s.game.id;
    $('howto').open = !folded()[s.game.id];
  }
  $('howto').addEventListener('toggle', e => {
    const d = e.currentTarget, f = folded();
    if (!d.dataset.how || !!f[d.dataset.how] === !d.open) return;
    if (d.open) delete f[d.dataset.how]; else f[d.dataset.how] = 1;
    try { localStorage.setItem(K_HOW, JSON.stringify(f)); } catch (err) { /* private mode: not remembered */ }
  });

  /* ---------- the words above the board ---------- */
  function head(s) {
    $('gname').textContent = s.game.name;
    document.title = s.game.name + ' | Sweet Stuff daily game';

    const prize = $('prize'), result = $('result');
    prize.textContent = ''; result.textContent = '';
    const drawn = s.phase === 'won' || s.phase === 'lost';
    result.hidden = !drawn; prize.hidden = drawn;

    if (s.phase === 'won') {
      const t = U.el('div', 'ticket'), top = U.el('div', 't-top'), stub = U.el('div', 't-stub');
      top.appendChild(U.el('h2', '', 'You won a free ' + s.prize + '!'));
      line(top, '', 'Show this at the counter today.');
      line(stub, 't-code', s.ticket.code);
      line(stub, 't-until', 'Good today only: ' + s.ticket.until);
      t.appendChild(top); t.appendChild(stub); result.appendChild(t);
    } else if (s.phase === 'lost') {
      const n = U.el('div', 'nope');
      n.appendChild(U.el('h2', '', 'Not this time.'));
      line(n, '', (s.prizes === 1 ? 'Today\'s ' + s.prize + ' went to another explorer.' : 'Today\'s ' + s.prizes + ' ' + s.prize + 's went to other explorers.') + ' Tomorrow\'s game is ' + s.next + '.');
      result.appendChild(n);
    } else if (s.phase === 'late') {
      prize.appendChild(U.el('b', '', 'Today\'s draw was at ' + s.drawLabel + '. '));
      prize.appendChild(document.createTextNode('You can still play for your stamp. The next draw is tomorrow.'));
    } else {
      prize.appendChild(U.el('b', '', 'Today\'s prize: ' + scoops(s) + '. '));
      prize.appendChild(document.createTextNode((s.entered ? 'You\'re in the ' + s.drawLabel + ' draw. ' : 'Solve it before ' + s.drawLabel + ' to go in the draw. ') + s.played + ' explorers have played today.'));
    }
  }

  /* ---------- the passport: a stamp for every day played ---------- */
  function passport(s) {
    const week = $('week');
    week.textContent = '';
    s.week.forEach(w => {
      const li = U.el('li', (w.today ? 'today ' : '') + (w.stamped ? 'stamped' : ''));
      li.appendChild(U.el('span', 'wk-d', w.short));
      const disc = U.el('span', 'wk-disc');
      disc.appendChild(U.doodle(w.stamped ? 'star' : w.icon));
      li.appendChild(disc);
      li.setAttribute('aria-label', w.short + ': ' + w.name + (w.stamped ? ', stamped' : '') + (w.today ? ', today' : ''));
      week.appendChild(li);
    });
    $('pass-p').textContent = s.stamps === 7 ? 'All 7 stamps. You are the Explorer of the week!' : s.stamps + ' of 7 stamps this week. Play every day to fill the row. Stamps are for fun and don\'t change the draw.';
  }

  /* ---------- after the last move ---------- */
  function showEnd(s, fresh) {
    const G = SS.games[s.game.id], end = $('end'), st = s.state;
    end.textContent = '';
    end.appendChild(U.el('h2', '', st.solved ? G.winLine(s) : G.failLine));
    if (!st.solved && G.answerLabel) { line(end, 'end-label', G.answerLabel); G.answer(end, s); }

    if (st.solved && s.entered && s.phase === 'open') {
      const odds = s.prizes >= s.solvers ? 'Right now that is a ' + s.prize + ' for everyone who solved it.' : 'That is about 1 in ' + Math.round(s.solvers / s.prizes) + ' right now.';
      line(end, '', 'You\'re in today\'s draw. ' + scoops(s) + ', and ' + s.solvers + ' explorers have solved it so far. ' + odds);
      line(end, '', 'Come back at ' + s.drawLabel + ' to see if you won.');
    } else if (st.solved && !s.entered) {
      line(end, '', 'You solved it after the ' + s.drawLabel + ' draw, so this one is for your stamp.');
    } else if (!st.solved) {
      line(end, '', 'No draw entry today, but you still get your stamp.');
    }
    line(end, '', 'Tomorrow\'s game is ' + s.next + '. It starts at midnight.');

    const share = U.btn('btn', 'Share my result');
    share.addEventListener('click', () => {
      const text = 'Sweet Stuff daily game, ' + s.label + '\n' + G.share(s) + (/^http/.test(location.protocol) ? '\n' + location.href.split('?')[0] : '');
      const done = () => { share.textContent = 'Copied'; setTimeout(() => { share.textContent = 'Share my result'; }, 1800); };
      if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ text }).catch(() => {});
      else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => {});
    });
    end.appendChild(share);

    $('pad').hidden = true;
    end.hidden = false;
    end.classList.toggle('fresh', !!fresh);
  }

  /* ---------- put a game on the page ---------- */
  function mount(s) {
    snap = s;
    if (off) off();
    const board = $('board'), pad = $('pad'), end = $('end');
    board.textContent = ''; pad.textContent = ''; end.textContent = '';
    pad.hidden = false; end.hidden = true;
    $('stage').className = 'stage g-' + s.game.id;
    head(s); howTo(s); passport(s); controls(s);
    off = SS.games[s.game.id].mount({
      board, pad,
      open: s.open, tries: s.tries, state: s.state, answer: s.answer,
      say: t => { $('say').textContent = t; },
      send: m => SS.server.move(m).then(res => { if (res.snapshot) { snap = res.snapshot; head(snap); passport(snap); } return res; }),
      finish: () => showEnd(snap, true)
    });
    if (s.state.done) showEnd(s, false);
    $('top').classList.add('ready');
  }

  /* ---------- preview controls (not part of the real game) ---------- */
  function controls(s) {
    document.querySelectorAll('[data-game]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.game === s.game.id)));
    $('pvPick').value = s.game.id;
    document.querySelectorAll('[data-phase]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.phase === s.phase)));
    $('pvWeek').setAttribute('aria-pressed', String(s.week.every(w => w.stamped) && s.stamps === 7 && $('pvWeek').dataset.on === '1'));
  }
  // the bar that floats at the top: every game (buttons on a wide screen, a list on a narrow one) and "New puzzle"
  const toTop = s => { mount(s); scrollTo({ top: 0, behavior: 'auto' }); };
  const letGo = e => { if (e.detail > 0 || e.type === 'change') e.currentTarget.blur(); }; // so typing a guess next does not land on the bar
  Object.keys(SS.data.games).forEach(id => {
    const b = U.btn('', SS.data.games[id].name); b.dataset.game = id; $('pvGames').appendChild(b);
    const o = U.el('option', '', SS.data.games[id].name); o.value = id; $('pvPick').appendChild(o);
  });
  document.querySelectorAll('[data-game]').forEach(b => b.addEventListener('click', e => { letGo(e); SS.server.setPreview({ game: b.dataset.game }).then(toTop); }));
  $('pvPick').addEventListener('change', e => { letGo(e); SS.server.setPreview({ game: e.currentTarget.value }).then(toTop); });
  $('pvNew').addEventListener('click', e => {
    letGo(e);
    const b = e.currentTarget;
    b.classList.remove('spin'); b.offsetWidth; b.classList.add('spin');
    SS.server.again().then(toTop);
  });
  document.querySelectorAll('[data-phase]').forEach(b => b.addEventListener('click', () => SS.server.setPreview({ phase: b.dataset.phase }).then(s => { mount(s); if (s.phase === 'won' || s.phase === 'lost') scrollTo({ top: 0, behavior: U.reduce ? 'auto' : 'smooth' }); })));
  $('pvWeek').addEventListener('click', e => { const on = e.currentTarget.dataset.on !== '1'; e.currentTarget.dataset.on = on ? '1' : '0'; SS.server.setPreview({ week: on }).then(mount); });
  $('pvReset').addEventListener('click', () => SS.server.startOver().then(mount));

  SS.server.setPreview({ week: false }).then(mount);
})();
