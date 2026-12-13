/* Sweet Stuff daily game: a stand-in for the game server (preview only).
   It picks today's puzzle from play/data.js, checks every move, and keeps your play in this browser.
   The page only ever talks to SS.server.today() and SS.server.move(), and never reads a puzzle itself,
   so the real server can take this file's place later without the games changing.
   In the real game the answers stay on the server; here they sit in the page, so this is a look-and-feel
   preview and not something to give prizes from. */
(function () {
  const SS = window.SS, D = SS.data;

  /* ---------- storage (this browser only) ---------- */
  const mem = {};
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : (k in mem ? mem[k] : d); } catch (e) { return k in mem ? mem[k] : d; } };
  const set = (k, v) => { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: memory only */ } };
  const K_PLAY = 'ss.play.v1', K_STAMPS = 'ss.passport', K_PREVIEW = 'ss.preview';

  /* ---------- the shop's day (Toronto) ---------- */
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: D.settings.tz, year: 'numeric', month: '2-digit', day: '2-digit' });
  const todayStr = () => { const p = {}; fmt.formatToParts(new Date()).forEach(x => { p[x.type] = x.value; }); return p.year + '-' + p.month + '-' + p.day; };
  const utc = s => { const a = s.split('-'); return Date.UTC(+a[0], a[1] - 1, +a[2]); };
  const addDays = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
  const dow = s => new Date(utc(s)).getUTCDay();
  const dayNo = s => Math.round((utc(s) - Date.UTC(2026, 0, 1)) / 864e5);
  const label = s => new Date(utc(s)).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'short', day: 'numeric' });

  /* ---------- a repeatable shuffle: the same day always makes the same puzzle ---------- */
  function rng(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    let a = h >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const pickOf = (list, day, salt) => shuffle(list, rng('order:' + salt))[((dayNo(day) % list.length) + list.length) % list.length];

  // right spot / wrong spot / not in it, counting repeats the way word games do
  function markAll(guess, answer) {
    const marks = guess.map(() => 'miss'), left = {};
    guess.forEach((k, i) => { if (k === answer[i]) marks[i] = 'hit'; else left[answer[i]] = (left[answer[i]] || 0) + 1; });
    guess.forEach((k, i) => { if (marks[i] !== 'hit' && left[k] > 0) { marks[i] = 'near'; left[k]--; } });
    return marks;
  }

  /* ---------- the five games: make a puzzle, say what the player may see, check a move ---------- */
  const G = {
    code: {
      tries: D.code.tries,
      make: day => { const ids = D.code.sweets.map(s => s.id), r = rng(day + ':code'), code = []; while (code.length < D.code.slots) code.push(ids[Math.floor(r() * ids.length)]); return { code }; }, // a sweet can repeat
      open: () => ({ slots: D.code.slots, sweets: D.code.sweets }),
      play(p, st, m) {
        const pick = m && m.pick, ids = D.code.sweets.map(s => s.id);
        if (!Array.isArray(pick) || pick.length !== D.code.slots || pick.some(k => ids.indexOf(k) < 0)) return { error: 'bad' };
        const marks = markAll(pick, p.code);
        const move = { pick: pick.slice(), marks };
        st.moves.push(move);
        st.solved = marks.every(x => x === 'hit');
        st.done = st.solved || st.moves.length >= this.tries;
        return { move };
      },
      answer: p => p.code
    },

    word: {
      tries: D.word.tries,
      make: day => ({ word: pickOf(D.word.words, day, 'word') }),
      open: () => ({ letters: 5 }),
      play(p, st, m) {
        const w = m && m.word;
        if (typeof w !== 'string' || !/^[A-Z]{5}$/.test(w)) return { error: 'bad' };
        const marks = markAll(w.split(''), p.word.split(''));
        const move = { word: w, marks };
        st.moves.push(move);
        st.solved = w === p.word;
        st.done = st.solved || st.moves.length >= this.tries;
        return { move };
      },
      answer: p => p.word
    },

    hop: {
      tries: D.hop.tries,
      make: day => { const r = rng(day + ':hop'); return { x: Math.floor(r() * D.hop.size), y: Math.floor(r() * D.hop.size) }; },
      open: () => ({ size: D.hop.size }),
      play(p, st, m) {
        const x = m && m.x, y = m && m.y, n = D.hop.size;
        if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= n || y >= n) return { error: 'bad' };
        if (st.moves.some(o => o.x === x && o.y === y)) return { error: 'used' };
        const move = { x, y, d: Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) };
        st.moves.push(move);
        st.solved = move.d === 0;
        st.done = st.solved || st.moves.length >= this.tries;
        return { move };
      },
      answer: p => ({ x: p.x, y: p.y })
    },

    melt: {
      tries: D.melt.misses,
      make: day => { const x = pickOf(D.melt.phrases, day, 'melt'); return { phrase: x.t, hint: x.h }; },
      open: p => ({ pattern: p.phrase.replace(/[A-Z]/g, '_'), hint: p.hint }),
      play(p, st, m) {
        const L = m && m.letter;
        if (typeof L !== 'string' || !/^[A-Z]$/.test(L)) return { error: 'bad' };
        if (st.moves.some(o => o.letter === L)) return { error: 'used' };
        const at = [];
        for (let i = 0; i < p.phrase.length; i++) if (p.phrase[i] === L) at.push(i);
        if (!at.length) st.misses = (st.misses || 0) + 1;
        const move = { letter: L, at };
        st.moves.push(move);
        const got = st.moves.map(o => o.letter);
        st.solved = p.phrase.split('').every(c => !/[A-Z]/.test(c) || got.indexOf(c) >= 0);
        st.done = st.solved || (st.misses || 0) >= this.tries;
        return { move };
      },
      answer: p => p.phrase
    },

    twin: {
      tries: D.twin.misses,
      make: day => { const ids = D.twin.flavours.map(f => f.id); return { cards: shuffle(ids.concat(ids), rng(day + ':twin')) }; },
      open: p => ({ cards: p.cards.length, flavours: D.twin.flavours }),
      play(p, st, m) {
        const i = m && m.i;
        if (!Number.isInteger(i) || i < 0 || i >= p.cards.length) return { error: 'bad' };
        st.found = st.found || [];
        if (st.found.indexOf(i) >= 0 || st.first === i) return { error: 'used' };
        const face = p.cards[i];
        let move;
        if (st.first == null) { st.first = i; move = { i, face, pair: null }; }
        else {
          const j = st.first; st.first = null;
          if (p.cards[j] === face) { st.found.push(j, i); move = { i, face, pair: 'match', j }; }
          else { st.misses = (st.misses || 0) + 1; move = { i, face, pair: 'miss', j }; }
        }
        st.moves.push(move);
        st.solved = st.found.length === p.cards.length;
        st.done = st.solved || (st.misses || 0) >= this.tries;
        return { move };
      },
      answer: p => p.cards
    }
  };

  /* ---------- today's play ---------- */
  const preview = () => Object.assign({ game: null, phase: 'open', week: false }, get(K_PREVIEW, {}));
  const gameFor = day => D.schedule[dow(day)];
  const blank = () => ({ moves: [], done: false, solved: false, misses: 0, entered: false });
  function load(day, gid) { const all = get(K_PLAY, {}); return all[day + ':' + gid] || blank(); }
  function save(day, gid, st) {
    const all = get(K_PLAY, {});
    Object.keys(all).forEach(k => { if (k.slice(0, 10) < addDays(day, -8)) delete all[k]; }); // old days are not kept
    all[day + ':' + gid] = st;
    set(K_PLAY, all);
  }
  function ticketCode(day) {
    const A = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', r = rng(day + ':ticket');
    let s = '';
    for (let i = 0; i < 6; i++) s += A[Math.floor(r() * A.length)];
    return s.slice(0, 3) + '-' + s.slice(3);
  }

  function snapshot() {
    const day = todayStr(), pv = preview(), gid = pv.game || gameFor(day), g = G[gid];
    const puzzle = g.make(day), st = load(day, gid), stamps = get(K_STAMPS, []);
    const mon = addDays(day, -((dow(day) + 6) % 7));
    const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((short, i) => {
      const d = addDays(mon, i), id = d === day ? gid : gameFor(d);
      return { day: d, short, game: id, name: D.games[id].name, icon: D.games[id].icon, today: d === day, stamped: pv.week || stamps.indexOf(d) >= 0 };
    });
    const tomorrow = gameFor(addDays(day, 1));
    return {
      day, label: label(day),
      game: { id: gid, name: D.games[gid].name },
      tries: g.tries,
      open: g.open(puzzle),
      state: { moves: st.moves, done: st.done, solved: st.solved, misses: st.misses || 0 },
      answer: st.done ? g.answer(puzzle) : null,
      prizes: D.settings.prizes, prize: D.settings.prize, drawLabel: D.settings.drawLabel,
      played: D.sample.played + (st.moves.length ? 1 : 0),
      solvers: D.sample.solved + (st.entered ? 1 : 0),
      phase: pv.phase,            // open: before the draw · won / lost: after it · late: playing after the draw
      entered: !!st.entered,
      ticket: pv.phase === 'won' ? { code: ticketCode(day), until: label(day) } : null,
      week, stamps: week.filter(w => w.stamped).length,
      next: D.games[tomorrow].name
    };
  }

  function move(m) {
    const day = todayStr(), pv = preview(), gid = pv.game || gameFor(day), g = G[gid];
    const puzzle = g.make(day), st = load(day, gid);
    if (st.done) return { error: 'done' };
    const r = g.play(puzzle, st, m);
    if (r.error) return r;
    if (st.done) {
      if (st.solved && pv.phase === 'open') st.entered = true;      // solved before the draw: in the draw
      const stamps = get(K_STAMPS, []);
      if (stamps.indexOf(day) < 0) { stamps.push(day); set(K_STAMPS, stamps.slice(-21)); } // a stamp for playing, solved or not
    }
    save(day, gid, st);
    return { move: r.move, done: st.done, solved: st.solved, answer: st.done ? g.answer(puzzle) : null, snapshot: snapshot() };
  }

  const later = v => new Promise(res => setTimeout(() => res(v), 80)); // a real server takes a moment too

  SS.server = {
    today: () => later(snapshot()),
    move: m => later(move(m)),
    /* preview controls only: none of these exist on the real server */
    setPreview(patch) { set(K_PREVIEW, Object.assign(preview(), patch)); return later(snapshot()); },
    startOver() {
      const day = todayStr(), all = get(K_PLAY, {});
      Object.keys(all).forEach(k => { if (k.slice(0, 10) === day) delete all[k]; });
      set(K_PLAY, all);
      set(K_STAMPS, get(K_STAMPS, []).filter(d => d !== day));
      return later(snapshot());
    },
    _peek() { const day = todayStr(), gid = preview().game || gameFor(day); return G[gid].answer(G[gid].make(day)); } // for the test script
  };
})();
