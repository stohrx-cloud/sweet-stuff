# Sweet Stuff Daily Games Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A daily puzzle on the Sweet Stuff site (four games rotating in one shell) whose solvers are entered in a closing draw for free-scoop vouchers, with a staff page to redeem codes and an admin page for the shop owner.

**Architecture:** A Cloudflare Worker (`worker/`) with a D1 database holds each day's answer, marks every guess, runs the draw from a 5-minute cron and serves staff and admin routes. The static site gains `play.html` (a shell that loads one browser module per game), `staff.html`, `admin.html` and `rules.html`. A game is one server module plus one browser module behind fixed interfaces.

**Tech Stack:** Cloudflare Workers + D1 (plain JavaScript ES modules, Wrangler), Vitest with `@cloudflare/vitest-pool-workers`, Node's built-in test runner for pure browser modules, Playwright (already in this machine's npx cache) for page checks. No framework and no build step on the site.

**Spec:** `docs/superpowers/specs/2026-12-11-daily-games-design.md`. Read it first; this plan argues from it.

## Global Constraints

- Plan order is build order. Stage 1 (Tasks 1-19) is the launch: shell, Candy Code, Mystery Scoop. Stage 2 is Explorer Hop (20-21). Stage 3 is Guess the Jar (22-24). Each stage ends shippable.
- Commit on `main`. No feature branches. No `Co-Authored-By` or any AI credit line in commit messages. **Do not push until the owner says so.**
- The repo is public. Never commit `worker/.dev.vars`, a real secret, a jar count, the admin key or a PIN.
- No Cloudflare write access from this session: never run `wrangler deploy`, `wrangler d1 create` or any `--remote` command. Local `wrangler dev` and tests only. Task 19 writes the owner's deploy steps.
- The C: drive has about 16 GB free. `worker/node_modules` will take about 400 MB. Install once, in `worker/` only.
- Site code: plain HTML, CSS, native ES modules. Safari 15.4 floor: no CSS nesting, no `color-mix()`, no container-query units, no `Object.groupBy`.
- Colours and type come from `styles.css` tokens (`--ink #98000a`, `--bg #ffe6ec`, `--surface`, `--pale`, `--font`, `--ease`, `--m`). Game mark colours: `--hit:#1f9d6b`, `--near:#ffd23f`, `--miss:#e9c3cc`. A mark always has a shape as well as a colour.
- Every tap target is at least 40px in both directions (44px where there is room). No sideways scroll at 360px. Pictures are never cut by the page edge.
- Motion: transform and opacity only, one curve (`var(--ease)`), nothing moves under `prefers-reduced-motion: reduce`.
- The game day is the `America/Toronto` calendar date, decided on the server only.
- The answer (`secret_json`) is never in any response until the play is finished (Guess the Jar: until the draw has run).
- Exact values from the spec: 6 tries (Candy Code, Explorer Hop), 5 (Mystery Scoop), 1 (Guess the Jar); draw time `19:00`; voucher life 14 days; `net_entry_cap` 40; `net_win_cap` 2; plays pruned after 30 days; vouchers 90 days after expiry; rate limits 40/min (play) and 5/min (logins); voucher alphabet `23456789ABCDEFGHJKLMNPQRSTUVWXYZ`, six characters.
- Bump `?v=` on `styles.css` / `app.js` in `index.html` whenever those two files change.
- Before Task 1, check Cloudflare's current docs for three things whose syntax may have moved since this was written: the Vitest pool config and its D1 migrations recipe, the rate-limit binding in `wrangler.jsonc`, and Cron Trigger config. Use the current form.

## Review Focus

Things a real player or owner will do that the spec doesn't spell out. Each has a test in the task named.

1. A game left open across midnight, then a guess is tapped: the guess is refused as `day_over` and the page offers the new game; no stuck board. (Task 6, Task 11)
2. A double tap or two tabs send the same guess together: one try is used, not two. (Task 6)
3. The cron and a player request both trigger the draw in the same second: exactly N vouchers exist, not 2N. (Task 7)
4. Local storage is blocked or throws (Safari private mode, strict settings): the game plays for this visit and says the stamp can't be saved; nothing crashes. (Task 11)
5. D1 fails (free-plan daily limit reached, outage): every route answers `503 {"error":"napping"}` as JSON, and the page shows the napping message with a working retry. (Task 5, Task 11)

---

## File Structure

```
worker/
  package.json  wrangler.jsonc  vitest.config.js  .dev.vars.example  DEPLOY.md
  migrations/0001_init.sql        schema
  migrations/0002_seed.sql        games, schedule, settings
  migrations/0003_flavours.sql    Mystery Scoop content (Task 16)
  migrations/0004_facts.sql       fun facts (Task 18)
  src/index.js      fetch + scheduled entry; wires real clock and random
  src/app.js        handle(request, env, deps), tick(env, deps): routing
  src/http.js       json, fail, cors, limit, readJson
  src/time.js       Toronto day maths
  src/rand.js       hmac, sha256, seeded random, shuffle, voucher codes
  src/days.js       ensureDay, getSettings
  src/play.js       today view, guess
  src/draw.js       settle, settleDue, prune
  src/vouchers.js   mine, lookup, redeem, setStatus
  src/auth.js       staff/admin sessions
  src/admin.js      /api/admin/* routes
  src/games/index.js  candy-code.js  mystery-scoop.js  explorer-hop.js  guess-the-jar.js
  test/helpers.js   test/*.test.js
play.html  play.css
play/config.js  api.js  shell.js  end.js  share.js  passport.js  ticket.js
play/games/candy-code.js  mystery-scoop.js  explorer-hop.js  guess-the-jar.js
play/share.test.mjs  play/passport.test.mjs
staff.html  staff.js  admin.html  admin.js  rules.html
tools/check-play.mjs
assets/d/sourBelt.webp  jellyBean.webp  gumball.webp      assets/g/*.webp (clue pictures)
```

Shared shapes used across tasks:

```js
// deps, passed to everything on the server so tests control time and luck
{ now: () => number /* epoch ms */, rnd: () => number /* [0,1) */ }

// a server game module (default export of worker/src/games/<id>.js)
{ id, name, maxTries, revealAtDraw /* optional boolean */,
  async make({ day, rnd, db, pick }) /* → { pub, secret } | null */,
  check(guess, pub, secret, tries) /* → { error: 'bad_guess' } | { mark, solved } */,
  unlocked(pub, secret, tries) /* optional → object merged into the public puzzle */,
  answer(pub, secret) /* → object shown at the end */,
  rank(entries, secret, rnd) /* optional; entries: [{ token_hash, net_hash, guess }] → ordered copy */ }

// one stored try
{ g: <the guess>, m: <the mark> }

// GET /api/today → 200
{ day, game: { id, name, no, maxTries }, puzzle /* pub + unlocked */,
  play: { tries, status /* 'new'|'open'|'solved'|'failed' */, entered, reason /* null|'after_draw'|'no_prizes'|'busy_network' */ },
  prizes, entries, drawAt, drawn, nextAt, paused, prizeText,
  end /* null | { answer, fact } */,
  wins /* [{ code:'K7M-2QX', day, expires, prize }] */,
  last /* null | { day, entered, won, prizes, entries } */ }

// POST /api/guess { day, guess } → 200 { play, puzzle, entries, end }
// errors, always JSON { error }: 400 bad_token | bad_request | bad_guess, 409 day_over | finished | locked,
// 401 unauthorized, 403 forbidden, 404 not_found, 413 too_large, 429 slow_down, 503 paused | napping
```

---

## Stage 1: the shell, Candy Code, Mystery Scoop

### Task 1: Worker scaffold, schema, test harness

**Files:**
- Create: `worker/package.json`, `worker/wrangler.jsonc`, `worker/vitest.config.js`, `worker/.dev.vars.example`, `worker/migrations/0001_init.sql`, `worker/migrations/0002_seed.sql`, `worker/src/index.js`, `worker/src/app.js`, `worker/src/http.js`, `worker/test/helpers.js`, `worker/test/ping.test.js`
- Modify: `.gitignore` (add `worker/node_modules/`, `worker/.wrangler/`, `worker/.dev.vars`)

**Interfaces:**
- Produces: `handle(request, env, deps): Promise<Response>` and `tick(env, deps): Promise<void>` in `src/app.js`; `json(data, status = 200)`, `fail(status, code)`, `readJson(request, maxBytes = 2048)` (throws `{status, code}`) in `src/http.js`; in `test/helpers.js`: `call(path, { method, json, token, bearer, ip, origin, now, rnd }) → Promise<{ status, body, headers }>` (builds a Request, sets `X-Explorer`, `Authorization`, `CF-Connecting-IP` (default `203.0.113.5`), calls `handle` with `env` from `cloudflare:test`), and `tok(n) → n.toString(16).padStart(32, '0')`.
- Bindings: `DB` (D1), vars `ALLOWED_ORIGINS`, secrets `PUZZLE_SECRET`, `SESSION_SECRET`, `ADMIN_KEY`, `DASH_KEY`, rate limiters `RL_PLAY` (40 per 60s), `RL_AUTH` (5 per 60s). Tests get fixed values from `vitest.config.js`: `ADMIN_KEY = 'test-admin-key'`, `DASH_KEY = 'test-dash-key'`, any fixed strings for the two secrets, and `ALLOWED_ORIGINS = 'https://stohrx-cloud.github.io,http://localhost:8791'`. `wrangler.jsonc`: name `sweet-stuff-games`, cron `*/5 * * * *`, D1 `database_id` left as the placeholder `SET-AT-DEPLOY`.

- [ ] **Step 1: Write `0001_init.sql`** with exactly these tables (types as in the spec, section 6):

```sql
CREATE TABLE games (id TEXT PRIMARY KEY, name TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1);
CREATE TABLE schedule (weekday INTEGER PRIMARY KEY, game_id TEXT NOT NULL);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE days (
  day TEXT PRIMARY KEY,
  prizes INTEGER, draw_time TEXT, game_pick TEXT, pick_json TEXT,
  game_id TEXT, no INTEGER, pub_json TEXT, secret_json TEXT, fact TEXT, draw_at INTEGER, net_salt TEXT,
  players INTEGER NOT NULL DEFAULT 0, solved INTEGER NOT NULL DEFAULT 0, entries INTEGER NOT NULL DEFAULT 0,
  winners INTEGER NOT NULL DEFAULT 0, settled_at INTEGER
);
CREATE TABLE plays (
  day TEXT NOT NULL, token_hash TEXT NOT NULL, net_hash TEXT,
  tries_json TEXT NOT NULL DEFAULT '[]', n INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open', entered INTEGER NOT NULL DEFAULT 0, reason TEXT,
  started_at INTEGER NOT NULL, finished_at INTEGER,
  PRIMARY KEY (day, token_hash)
) WITHOUT ROWID;
CREATE INDEX plays_net ON plays(day, net_hash);
CREATE TABLE vouchers (
  code TEXT PRIMARY KEY, day TEXT NOT NULL, token_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'won', expires_at INTEGER NOT NULL, seen_at INTEGER, used_at INTEGER
) WITHOUT ROWID;
CREATE INDEX vouchers_token ON vouchers(token_hash);
CREATE INDEX vouchers_day ON vouchers(day);
CREATE TABLE flavours (id TEXT PRIMARY KEY, name TEXT NOT NULL, pic TEXT NOT NULL, colours TEXT NOT NULL,
  colour_text TEXT NOT NULL, mix_text TEXT NOT NULL, close_url TEXT NOT NULL, photo_url TEXT NOT NULL,
  in_case INTEGER NOT NULL DEFAULT 1, active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0);
CREATE TABLE facts (id INTEGER PRIMARY KEY, game_id TEXT, key TEXT, text TEXT NOT NULL, source TEXT NOT NULL,
  approved INTEGER NOT NULL DEFAULT 0);
CREATE TABLE jars (day TEXT PRIMARY KEY, pic_id TEXT NOT NULL, count INTEGER NOT NULL);
CREATE TABLE pics (id TEXT PRIMARY KEY, type TEXT NOT NULL, bytes BLOB NOT NULL, created_at INTEGER NOT NULL);
```

- [ ] **Step 2: Write `0002_seed.sql`**: `games` row `('candy-code','Candy Code',1)`; `schedule` rows 0-6 all `candy-code`; `settings` rows `default_prizes=0`, `draw_time=19:00`, `voucher_days=14`, `net_entry_cap=40`, `net_win_cap=2`, `paused=0`, `prize_text=One free single scoop`, `prize_value=5`, `staff_pin_mac=` (empty).

- [ ] **Step 3: Write the failing test** `test/ping.test.js`:

```js
it('answers ping', async () => {
  const r = await call('/api/ping');
  expect(r.status).toBe(200); expect(r.body).toEqual({ ok: true });
});
it('unknown route is JSON 404', async () => {
  const r = await call('/api/nope');
  expect(r.status).toBe(404); expect(r.body).toEqual({ error: 'not_found' });
});
it('migrations applied', async () => {
  const { results } = await env.DB.prepare('SELECT key FROM settings').all();
  expect(results.length).toBe(9);
});
```

- [ ] **Step 4: Run** `cd worker && npm install && npx vitest run`. Expected: FAIL (no `handle`).
- [ ] **Step 5: Implement** `handle` (route table on `METHOD path`, everything wrapped so a thrown `{status, code}` becomes `fail(status, code)` and any other error becomes `fail(503, 'napping')`), `tick` (empty for now), `src/index.js` (`fetch` → `handle(req, env, { now: Date.now, rnd: cryptoRnd })`; `scheduled` → `tick`). Until Task 2 exists, inline a `Math.random` stand-in for `rnd` and replace it there.
- [ ] **Step 6: Run** `npx vitest run`. Expected: PASS, 3 tests.
- [ ] **Step 7: Commit** `git add .gitignore worker && git commit -m "Games server: Worker scaffold, D1 schema, test harness"`

### Task 2: Time and random helpers

**Files:**
- Create: `worker/src/time.js`, `worker/src/rand.js`, `worker/test/time.test.js`, `worker/test/rand.test.js`
- Modify: `worker/src/index.js` (use `cryptoRnd`), `worker/test/helpers.js` (add `T`)

**Interfaces:**
- Produces, `time.js`: `torontoDay(ms) → 'YYYY-MM-DD'`; `dayStartMs(day) → ms`; `atTorontoTime(day, 'HH:MM') → ms`; `weekday(day) → 0..6` (0 = Sunday); `addDays(day, n) → day`.
- Produces, `rand.js`: `hmacHex(secret, msg) → Promise<string>` (64 hex, HMAC-SHA256); `sha256Hex(s) → Promise<string>`; `seeded(seedHex) → () => number`; `cryptoRnd() → number`; `shuffle(arr, rnd) → new array`; `voucherCode(rnd) → 'K7M2QX'` (six characters, no dash); `showCode('K7M2QX') → 'K7M-2QX'`; `normCode(input) → 'K7M2QX'` (uppercase, strip everything outside the alphabet).
- Produces, `helpers.js`: `T('2026-12-15 10:00') → ms` (Toronto wall time).

- [ ] **Step 1: Write the failing tests**

```js
// time.test.js
expect(torontoDay(Date.UTC(2026, 11, 15, 4, 59))).toBe('2026-12-14');   // EST
expect(torontoDay(Date.UTC(2026, 11, 15, 5, 0))).toBe('2026-12-15');
expect(torontoDay(Date.UTC(2026, 6, 1, 3, 59))).toBe('2026-06-30');     // EDT
expect(torontoDay(Date.UTC(2026, 6, 1, 4, 0))).toBe('2026-07-01');
expect(atTorontoTime('2026-12-15', '19:00')).toBe(Date.UTC(2026, 11, 16, 0, 0));
expect(atTorontoTime('2026-07-01', '19:00')).toBe(Date.UTC(2026, 6, 1, 23, 0));
expect(dayStartMs('2026-03-09') - dayStartMs('2026-03-08')).toBe(23 * 3600e3);  // clocks forward
expect(dayStartMs('2026-11-02') - dayStartMs('2026-11-01')).toBe(25 * 3600e3);  // clocks back
expect(weekday('2026-12-14')).toBe(1);                                   // a Monday
expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
// rand.test.js
expect(await hmacHex('k', 'a')).toMatch(/^[0-9a-f]{64}$/);
expect(await hmacHex('k', 'a')).toBe(await hmacHex('k', 'a'));
const a = seeded('00ff00ff'), b = seeded('00ff00ff');
expect([a(), a(), a()]).toEqual([b(), b(), b()]);
expect(shuffle([1, 2, 3, 4], seeded('01')).sort()).toEqual([1, 2, 3, 4]);
expect(voucherCode(cryptoRnd)).toMatch(/^[2-9A-HJ-NP-Z]{6}$/);
expect(showCode('K7M2QX')).toBe('K7M-2QX');
expect(normCode(' k7m-2qx ')).toBe('K7M2QX');
```

- [ ] **Step 2: Run** `npx vitest run test/time.test.js test/rand.test.js`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement.** `time.js` uses `Intl.DateTimeFormat` with `timeZone: 'America/Toronto'`; `atTorontoTime` finds the UTC instant by correcting a first guess with the formatted offset (no hard-coded -5/-4). `seeded` is mulberry32 from the first 8 hex digits.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `git add worker && git commit -m "Games server: Toronto day maths, seeded and secure random, voucher codes"`

### Task 3: Game registry and Candy Code on the server

**Files:**
- Create: `worker/src/games/index.js`, `worker/src/games/candy-code.js`, `worker/test/candy-code.test.js`

**Interfaces:**
- Produces: `GAMES` (object keyed by id) and `getGame(id) → module | undefined` in `games/index.js`; the Candy Code module with `id 'candy-code'`, `name 'Candy Code'`, `maxTries 6`, exported const `CANDIES = ['gummy','sour','jelly','lolly','gumball','cotton']`.
- `pub = { candies: CANDIES, slots: 4 }`, `secret = { code: [4 distinct keys] }`, a guess is an array of 4 distinct keys, a mark is an array of 4 of `'hit' | 'near' | 'miss'`, `answer → { code }`.

- [ ] **Step 1: Write the failing test**

```js
const g = getGame('candy-code');
const secret = { code: ['gummy', 'sour', 'jelly', 'lolly'] }, pub = { candies: CANDIES, slots: 4 };
expect(g.check(['gummy', 'jelly', 'cotton', 'gumball'], pub, secret, []))
  .toEqual({ mark: ['hit', 'near', 'miss', 'miss'], solved: false });
expect(g.check(['gummy', 'sour', 'jelly', 'lolly'], pub, secret, []))
  .toEqual({ mark: ['hit', 'hit', 'hit', 'hit'], solved: true });
for (const bad of [['gummy', 'gummy', 'sour', 'jelly'], ['gummy', 'sour', 'jelly'], ['gummy', 'sour', 'jelly', 'pez'], 'gummy', null, [1, 2, 3, 4]])
  expect(g.check(bad, pub, secret, [])).toEqual({ error: 'bad_guess' });
const m1 = await g.make({ day: '2026-12-14', rnd: seeded('0a0b0c0d'), db: env.DB, pick: null });
const m2 = await g.make({ day: '2026-12-14', rnd: seeded('0a0b0c0d'), db: env.DB, pick: null });
expect(m1).toEqual(m2);
expect(new Set(m1.secret.code).size).toBe(4);
expect(m1.secret.code.every(k => CANDIES.includes(k))).toBe(true);
expect(g.answer(m1.pub, m1.secret)).toEqual({ code: m1.secret.code });
expect(getGame('nope')).toBeUndefined();
```

- [ ] **Step 2: Run** `npx vitest run test/candy-code.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** the module and the registry (`make` takes the first four of `shuffle(CANDIES, rnd)`).
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `git add worker && git commit -m "Games server: game registry and Candy Code marking"`

### Task 4: Making the day

**Files:**
- Create: `worker/src/days.js`, `worker/test/days.test.js`

**Interfaces:**
- Consumes: `getGame`, `hmacHex`, `seeded`, `atTorontoTime`, `weekday`.
- Produces: `getSettings(db) → Promise<Record<string, string>>`; `ensureDay(env, deps, day) → Promise<row>` (the full `days` row, with `pub` and `secret` parsed alongside the raw columns). The seed for `rnd` is `hmacHex(env.PUZZLE_SECRET, day + ':' + gameId)`. `net_salt` is 32 random hex characters. `no` is 1 + the number of earlier days with the same `game_id`. `fact` is one approved fact chosen with `rnd` among facts whose `game_id` is null or this game and whose `key` is null, or `null` when none is approved.

- [ ] **Step 1: Write the failing tests**

```js
it('makes Monday from the schedule', async () => {
  const d = await ensureDay(env, deps, '2026-12-14');
  expect(d.game_id).toBe('candy-code'); expect(d.no).toBe(1);
  expect(d.draw_at).toBe(T('2026-12-14 19:00')); expect(d.prizes).toBe(0);
  expect(d.net_salt).toMatch(/^[0-9a-f]{32}$/); expect(d.secret.code.length).toBe(4);
});
it('numbers each game', async () => {
  await ensureDay(env, deps, '2026-12-14');
  expect((await ensureDay(env, deps, '2026-12-17')).no).toBe(2);        // Thursday: Candy Code in every schedule
});
it('keeps what the owner set ahead', async () => {
  await env.DB.prepare("INSERT INTO days (day, prizes, draw_time) VALUES ('2026-12-14', 10, '18:30')").run();
  const d = await ensureDay(env, deps, '2026-12-14');
  expect(d.prizes).toBe(10); expect(d.draw_at).toBe(T('2026-12-14 18:30'));
});
it('uses the default when nothing is set', async () => {
  await env.DB.prepare("UPDATE settings SET value='5' WHERE key='default_prizes'").run();
  expect((await ensureDay(env, deps, '2026-12-14')).prizes).toBe(5);
});
it('falls back to Candy Code', async () => {
  await env.DB.prepare("INSERT INTO days (day, game_pick) VALUES ('2026-12-14', 'nope')").run();
  expect((await ensureDay(env, deps, '2026-12-14')).game_id).toBe('candy-code');
  await env.DB.prepare("UPDATE schedule SET game_id='gone' WHERE weekday=2").run();
  expect((await ensureDay(env, deps, '2026-12-15')).game_id).toBe('candy-code');
});
it('is the same however often it is made', async () => {
  const [a, b] = await Promise.all([ensureDay(env, deps, '2026-12-14'), ensureDay(env, deps, '2026-12-14')]);
  expect(a.secret_json).toBe(b.secret_json); expect(a.net_salt).toBe(b.net_salt);
  const { results } = await env.DB.prepare('SELECT day FROM days').all();
  expect(results.length).toBe(1);
});
```

- [ ] **Step 2: Run** `npx vitest run test/days.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** Read the row; if `game_id` is set, return it. Otherwise resolve the game (pick → schedule → `candy-code`; a disabled game, an unknown id or a `make` that returns `null` falls back to `candy-code`), then write with one statement that only fills an unmade day (`INSERT ... ON CONFLICT(day) DO UPDATE SET ... WHERE days.game_id IS NULL`), and read the row back so both racers return the stored values.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `git add worker && git commit -m "Games server: make each day's puzzle once, with fallback to Candy Code"`

### Task 5: GET /api/today, CORS, rate limit, napping

**Files:**
- Create: `worker/src/play.js`, `worker/test/today.test.js`
- Modify: `worker/src/app.js`, `worker/src/http.js`

**Interfaces:**
- Consumes: `ensureDay`, `getSettings`, `torontoDay`, `dayStartMs`, `addDays`, `sha256Hex`.
- Produces: `today(env, deps, tokenHash) → Promise<object>` (the `/api/today` shape above; `wins` is `[]` and `last` is `null` until Task 8); in `http.js`: `cors(request, env, response) → Response` (echoes `Origin` only when it is in the comma-separated `ALLOWED_ORIGINS`; allows headers `Content-Type, X-Explorer, Authorization`; `OPTIONS` → 204) and `limit(binding, key) → Promise<boolean>` (true when allowed, and always true when the binding is absent); in `app.js`: `explorer(request) → Promise<tokenHash>` (throws `400 bad_token` unless `X-Explorer` matches `/^[0-9a-f]{32}$/`).

- [ ] **Step 1: Write the failing tests**

```js
const NOW = T('2026-12-14 10:00');
it('needs a device token', async () => {
  expect((await call('/api/today', { now: NOW })).body).toEqual({ error: 'bad_token' });
  expect((await call('/api/today', { now: NOW, token: 'xyz' })).status).toBe(400);
});
it('describes today without the answer', async () => {
  const r = await call('/api/today', { now: NOW, token: tok(1) });
  expect(r.status).toBe(200);
  expect(r.body).toMatchObject({
    day: '2026-12-14', game: { id: 'candy-code', name: 'Candy Code', no: 1, maxTries: 6 },
    puzzle: { slots: 4 }, play: { tries: [], status: 'new', entered: false, reason: null },
    prizes: 0, entries: 0, drawAt: T('2026-12-14 19:00'), drawn: false,
    nextAt: T('2026-12-15 00:00'), paused: false, prizeText: 'One free single scoop',
    end: null, wins: [], last: null });
  expect(r.body.puzzle.candies.length).toBe(6);
  expect(JSON.stringify(r.body)).not.toContain('"code"');
  expect(JSON.stringify(r.body)).not.toContain('secret');
});
it('opening the page writes no play', async () => {
  await call('/api/today', { now: NOW, token: tok(1) });
  expect((await env.DB.prepare('SELECT COUNT(*) c FROM plays').first()).c).toBe(0);
});
it('answers CORS for the site only', async () => {
  const ok = await call('/api/today', { now: NOW, token: tok(1), origin: 'https://stohrx-cloud.github.io' });
  expect(ok.headers.get('Access-Control-Allow-Origin')).toBe('https://stohrx-cloud.github.io');
  const no = await call('/api/today', { now: NOW, token: tok(1), origin: 'https://evil.example' });
  expect(no.headers.get('Access-Control-Allow-Origin')).toBeNull();
  expect((await call('/api/today', { method: 'OPTIONS', origin: 'https://stohrx-cloud.github.io' })).status).toBe(204);
});
it('naps when the database fails', async () => {            // Review Focus 5
  const r = await call('/api/today', { now: NOW, token: tok(1), env: { ...env, DB: brokenDb() } });
  expect(r.status).toBe(503); expect(r.body).toEqual({ error: 'napping' });
});
it('says slow down past the limit', async () => {
  const r = await call('/api/today', { now: NOW, token: tok(1), env: { ...env, RL_PLAY: { limit: async () => ({ success: false }) } } });
  expect(r.status).toBe(429); expect(r.body).toEqual({ error: 'slow_down' });
});
```

Add to `helpers.js`: an `env` option on `call` (defaults to the test `env`), and `brokenDb()` returning an object whose `prepare` throws.

- [ ] **Step 2: Run** `npx vitest run test/today.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.** The rate-limit key is the caller's address.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `git add worker && git commit -m "Games server: today's game for a device, CORS, rate limit, napping answer"`

### Task 6: POST /api/guess

**Files:**
- Modify: `worker/src/play.js`, `worker/src/app.js`
- Create: `worker/test/guess.test.js`

**Interfaces:**
- Consumes: Task 5's `today`, `ensureDay`, game `check` / `unlocked` / `answer`, `hmacHex`.
- Produces: `guess(env, deps, { tokenHash, ip, day, guess }) → Promise<{ play, puzzle, entries, end }>` (throws `{status, code}`); `netKey(ip) → string` (an IPv4 address whole; an IPv6 address cut to its first four groups); `net_hash = hmacHex(day.net_salt, netKey(ip))`, stored only while `net_salt` exists.
- Test helper to add: `setCode(day, code)` writes `secret_json` for a made day; `solve(n, opts)` plays the right guess as `tok(n)`.

Rules to implement, each pinned by a test below: the play row is created by the first valid guess (`players + 1`); a try is saved with a guarded update `... WHERE day=? AND token_hash=? AND n=?` using the `n` that was read, and when it changes no row the stored play is returned as it now stands; on solve or last try `status`, `finished_at`, `entered`, `reason` and the day's `solved` / `entries` counters are written in one `db.batch`; `end` is `{ answer, fact }` once finished unless the game has `revealAtDraw` and the day isn't settled.

- [ ] **Step 1: Write the failing tests**

```js
const DAY = '2026-12-14', AM = T('2026-12-14 10:00'), CODE = ['gummy', 'sour', 'jelly', 'lolly'];
const WRONG = ['cotton', 'gumball', 'lolly', 'jelly'];
beforeEach(async () => { await env.DB.prepare("UPDATE settings SET value='10' WHERE key='default_prizes'").run();
  await call('/api/today', { now: AM, token: tok(9) }); await setCode(DAY, CODE); });
const g = (n, guess, o = {}) => call('/api/guess', { method: 'POST', token: tok(n), now: AM, json: { day: DAY, guess }, ...o });

it('marks a wrong guess and counts the player', async () => {
  const r = await g(1, ['gummy', 'jelly', 'cotton', 'gumball']);
  expect(r.body.play).toMatchObject({ status: 'open', entered: false });
  expect(r.body.play.tries).toEqual([{ g: ['gummy', 'jelly', 'cotton', 'gumball'], m: ['hit', 'near', 'miss', 'miss'] }]);
  expect(r.body.end).toBeNull();
  expect((await dayRow(DAY)).players).toBe(1);
});
it('refuses nonsense without using a try', async () => {
  expect((await g(1, ['gummy', 'gummy', 'sour', 'jelly'])).body).toEqual({ error: 'bad_guess' });
  expect((await call('/api/guess', { method: 'POST', token: tok(1), now: AM, raw: '{not json' })).body).toEqual({ error: 'bad_request' });
  expect((await call('/api/guess', { method: 'POST', token: tok(1), now: AM, raw: 'x'.repeat(5000) })).status).toBe(413);
  expect((await dayRow(DAY)).players).toBe(0);
});
it('enters a solver and shows the answer and odds numbers', async () => {
  const r = await g(1, CODE);
  expect(r.body.play).toMatchObject({ status: 'solved', entered: true, reason: null });
  expect(r.body.end.answer).toEqual({ code: CODE }); expect(r.body.entries).toBe(1);
  expect(await dayRow(DAY)).toMatchObject({ players: 1, solved: 1, entries: 1 });
});
it('ends after six misses with no entry', async () => {
  let r; for (let i = 0; i < 6; i++) r = await g(1, WRONG);
  expect(r.body.play).toMatchObject({ status: 'failed', entered: false });
  expect(r.body.end.answer).toEqual({ code: CODE });
  expect((await g(1, CODE)).body).toEqual({ error: 'finished' });
});
it('brings the same board back on reload', async () => {
  await g(1, WRONG);
  expect((await call('/api/today', { now: AM, token: tok(1) })).body.play.tries.length).toBe(1);
});
it('refuses a guess for a day that is over', async () => {             // Review Focus 1
  const r = await g(1, CODE, { now: T('2026-12-15 00:01') });
  expect(r.status).toBe(409); expect(r.body).toEqual({ error: 'day_over' });
});
it('counts a double tap once', async () => {                            // Review Focus 2
  await Promise.all([g(1, WRONG), g(1, WRONG)]);
  expect((await call('/api/today', { now: AM, token: tok(1) })).body.play.tries.length).toBe(1);
});
it('does not enter after the draw time', async () => {
  expect((await g(1, CODE, { now: T('2026-12-14 19:30') })).body.play).toMatchObject({ status: 'solved', entered: false, reason: 'after_draw' });
});
it('does not enter on a day with no prizes', async () => {
  await env.DB.prepare("UPDATE days SET prizes=0 WHERE day=?").bind(DAY).run();
  expect((await g(1, CODE)).body.play).toMatchObject({ entered: false, reason: 'no_prizes' });
});
it('stops counting a crowded network', async () => {
  await env.DB.prepare("UPDATE settings SET value='2' WHERE key='net_entry_cap'").run();
  await g(1, CODE); await g(2, CODE);
  expect((await g(3, CODE)).body.play).toMatchObject({ entered: false, reason: 'busy_network' });
  expect((await g(4, CODE, { ip: '198.51.100.7' })).body.play.entered).toBe(true);
});
it('stops while paused', async () => {
  await env.DB.prepare("UPDATE settings SET value='1' WHERE key='paused'").run();
  const r = await g(1, CODE); expect(r.status).toBe(503); expect(r.body).toEqual({ error: 'paused' });
});
it('never stores the address', async () => {
  await g(1, WRONG);
  const p = await env.DB.prepare('SELECT * FROM plays').first();
  expect(JSON.stringify(p)).not.toContain('203.0.113.5'); expect(p.net_hash).toMatch(/^[0-9a-f]{64}$/);
});
```

Add `raw` (send this body as-is) to `call`, and `dayRow(day)` to helpers.

- [ ] **Step 2: Run** `npx vitest run test/guess.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** `guess` and route `POST /api/guess` (rate-limited with `RL_PLAY`).
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit** `git add worker && git commit -m "Games server: guesses marked on the server, one play per device, entry rules"`

### Task 7: The draw, the cron, pruning

**Files:**
- Create: `worker/src/draw.js`, `worker/test/draw.test.js`
- Modify: `worker/src/app.js` (`tick`), `worker/src/play.js` (`today` settles a due day first)

**Interfaces:**
- Consumes: `shuffle`, `voucherCode`, `dayStartMs`, `addDays`, `getGame`, `getSettings`.
- Produces: `settle(env, deps, day) → Promise<{ ran: boolean, winners: number }>`; `settleDue(env, deps) → Promise<void>` (every made day with `settled_at IS NULL AND draw_at <= now`); `prune(env, deps) → Promise<void>`; `tick` calls `settleDue` then `prune`. A voucher's `expires_at` is `dayStartMs(addDays(day, voucher_days + 1))`.

Algorithm (the signature does not determine it):

```
claim:  UPDATE days SET settled_at = :now WHERE day = :day AND settled_at IS NULL AND draw_at <= :now AND game_id IS NOT NULL
        → if no row changed, return { ran: false, winners: 0 }
entries = plays of the day with entered = 1 (token_hash, net_hash, last guess)
order   = game.rank ? game.rank(entries, secret, deps.rnd) : shuffle(entries, deps.rnd)
walk order: skip when this net_hash already has net_win_cap winners; else insert a voucher
            (new code; on a primary-key clash make another); stop at prizes
then:   UPDATE days SET winners = :n, net_salt = NULL WHERE day = :day
```

- [ ] **Step 1: Write the failing tests**

```js
const DAY = '2026-12-14', PM = T('2026-12-14 19:01');
// enter(k, ip): makes the day with prizes set by setPrizes(n), then solves as tok(k) from ip at 10:00
it('draws exactly the prizes, once', async () => {
  await setPrizes(DAY, 2); for (let k = 1; k <= 5; k++) await enter(k, `198.51.100.${k}`);
  expect(await settle(env, at(PM), DAY)).toEqual({ ran: true, winners: 2 });
  expect(await count('vouchers')).toBe(2);
  expect(await dayRow(DAY)).toMatchObject({ winners: 2, settled_at: PM, net_salt: null });
  expect(await settle(env, at(PM), DAY)).toEqual({ ran: false, winners: 0 });
  expect(await count('vouchers')).toBe(2);
});
it('cannot run twice at once', async () => {                            // Review Focus 3
  await setPrizes(DAY, 2); for (let k = 1; k <= 5; k++) await enter(k, `198.51.100.${k}`);
  await Promise.all([settle(env, at(PM), DAY), settle(env, at(PM), DAY)]);
  expect(await count('vouchers')).toBe(2);
});
it('gives everyone a prize when there are more prizes than entries', async () => {
  await setPrizes(DAY, 3); await enter(1, '198.51.100.1');
  expect((await settle(env, at(PM), DAY)).winners).toBe(1);
});
it('finishes cleanly with nobody entered', async () => {
  await setPrizes(DAY, 3); await call('/api/today', { now: T('2026-12-14 10:00'), token: tok(1) });
  expect(await settle(env, at(PM), DAY)).toEqual({ ran: true, winners: 0 });
});
it('waits for the draw time', async () => {
  await setPrizes(DAY, 3); await enter(1, '198.51.100.1');
  expect((await settle(env, at(T('2026-12-14 18:59')), DAY)).ran).toBe(false);
});
it('caps winners per network', async () => {
  await setPrizes(DAY, 3); for (let k = 1; k <= 4; k++) await enter(k, '198.51.100.1'); await enter(5, '198.51.100.2');
  expect((await settle(env, at(PM), DAY)).winners).toBe(3);
  const w = (await env.DB.prepare('SELECT token_hash FROM vouchers').all()).results.map(v => v.token_hash);
  expect(w).toContain(await sha256Hex(tok(5)));
});
it('dates the voucher', async () => {
  await setPrizes(DAY, 1); await enter(1, '198.51.100.1'); await settle(env, at(PM), DAY);
  const v = await env.DB.prepare('SELECT * FROM vouchers').first();
  expect(v.expires_at).toBe(dayStartMs('2026-12-29')); expect(v.status).toBe('won');
  expect(v.code).toMatch(/^[2-9A-HJ-NP-Z]{6}$/);
});
it('the cron settles and prunes', async () => {
  await setPrizes(DAY, 1); await enter(1, '198.51.100.1');
  await tick(env, at(PM)); expect((await dayRow(DAY)).winners).toBe(1);
  await tick(env, at(T('2027-01-12 00:10')));                           // 29 days later: kept
  expect(await count('plays')).toBe(1);
  await tick(env, at(T('2027-01-14 00:10')));                           // 31 days later: gone
  expect(await count('plays')).toBe(0); expect(await count('days')).toBeGreaterThan(0);
  await tick(env, at(T('2027-03-30 00:10')));                           // 91 days past expiry
  expect(await count('vouchers')).toBe(0);
});
it('a player request settles a late draw', async () => {
  await setPrizes(DAY, 1); await enter(1, '198.51.100.1');
  const r = await call('/api/today', { now: PM, token: tok(2) });
  expect(r.body.drawn).toBe(true); expect(await count('vouchers')).toBe(1);
});
```

Helpers to add: `at(ms) → deps`, `count(table)`, `setPrizes(day, n)`, `enter(k, ip)`.

- [ ] **Step 2: Run** `npx vitest run test/draw.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** as above. `prune` deletes plays with `day < addDays(today, -30)` and vouchers with `expires_at < now - 90 days`.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit** `git add worker && git commit -m "Games server: closing draw that runs once, network win cap, cron, pruning"`

### Task 8: The player's result and vouchers

**Files:**
- Create: `worker/src/vouchers.js`, `worker/test/wins.test.js`
- Modify: `worker/src/play.js` (`today` fills `wins` and `last`)

**Interfaces:**
- Produces: `mine(db, tokenHash, now) → Promise<[{ code: 'K7M-2QX', day, expires, prize }]>` (status `won`, not expired; sets `seen_at` on the ones not yet seen); `today.last` = the most recent settled day in the past 7 days on which this token finished a play: `{ day, entered, won, prizes, entries }`.

- [ ] **Step 1: Write the failing tests**

```js
it('shows the winner a ticket until it is used or expires', async () => {
  await setPrizes('2026-12-14', 1); await enter(1, '198.51.100.1'); await tick(env, at(T('2026-12-14 19:01')));
  const r = await call('/api/today', { now: T('2026-12-15 08:00'), token: tok(1) });
  expect(r.body.wins.length).toBe(1);
  expect(r.body.wins[0]).toMatchObject({ day: '2026-12-14', expires: dayStartMs('2026-12-29'), prize: 'One free single scoop' });
  expect(r.body.wins[0].code).toMatch(/^[2-9A-HJ-NP-Z]{3}-[2-9A-HJ-NP-Z]{3}$/);
  expect(r.body.last).toEqual({ day: '2026-12-14', entered: true, won: true, prizes: 1, entries: 1 });
  expect((await env.DB.prepare('SELECT seen_at FROM vouchers').first()).seen_at).toBe(T('2026-12-15 08:00'));
  expect((await call('/api/today', { now: T('2026-12-20 08:00'), token: tok(1) })).body.wins.length).toBe(1);
  expect((await call('/api/today', { now: T('2026-12-29 00:01'), token: tok(1) })).body.wins.length).toBe(0);
});
it('tells a non-winner plainly', async () => {
  await setPrizes('2026-12-14', 1); await enter(1, '198.51.100.1'); await enter(2, '198.51.100.2');
  await tick(env, at(T('2026-12-14 19:01')));
  const loser = (await env.DB.prepare('SELECT token_hash FROM vouchers').first()).token_hash === await sha256Hex(tok(1)) ? 2 : 1;
  const r = await call('/api/today', { now: T('2026-12-15 08:00'), token: tok(loser) });
  expect(r.body.wins).toEqual([]);
  expect(r.body.last).toEqual({ day: '2026-12-14', entered: true, won: false, prizes: 1, entries: 2 });
});
it('has nothing for a new device', async () => {
  expect((await call('/api/today', { now: T('2026-12-15 08:00'), token: tok(7) })).body).toMatchObject({ wins: [], last: null });
});
```

- [ ] **Step 2: Run** `npx vitest run test/wins.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit** `git add worker && git commit -m "Games server: winners see their code, everyone sees yesterday's result"`

### Task 9: Staff: sign in, check a code, mark it used

**Files:**
- Create: `worker/src/auth.js`, `worker/test/staff.test.js`
- Modify: `worker/src/vouchers.js`, `worker/src/app.js`

**Interfaces:**
- Produces, `auth.js`: `pinMac(env, pin) → hmacHex(env.SESSION_SECRET, 'pin:' + pin)`; `issue(env, role, now) → Promise<{ token, until }>` where `token = role + '.' + until + '.' + hmacHex(SESSION_SECRET, role + '.' + until)`, staff 12 hours, admin 7 days; `verify(env, request, now) → Promise<'staff' | 'admin' | null>` (a bearer equal to `env.DASH_KEY` is `'admin'`; compare MACs in constant time).
- Produces, `vouchers.js`: `lookup(db, input, now) → Promise<{ code, state, day, prize, expires, usedAt }>` with `state` one of `'good' | 'used' | 'expired' | 'void' | 'unknown'`; `redeem(db, input, now)` → the same shape after `UPDATE vouchers SET status='used', used_at=? WHERE code=? AND status='won' AND expires_at > ?`, throwing `409 locked` with the current shape in the body when no row changed.
- Routes: `POST /api/staff/login { pin }` (limited by `RL_AUTH`), `GET /api/staff/voucher/:code`, `POST /api/staff/redeem { code }`.

- [ ] **Step 1: Write the failing tests**

```js
// setPin('4821') writes pinMac into settings; win() runs a day and returns the winner's bare code
it('refuses a wrong or unset PIN', async () => {
  expect((await call('/api/staff/login', { method: 'POST', json: { pin: '0000' } })).status).toBe(401);
  await setPin('4821');
  expect((await call('/api/staff/login', { method: 'POST', json: { pin: '0000' } })).status).toBe(401);
});
it('signs in for twelve hours', async () => {
  await setPin('4821'); const now = T('2026-12-15 12:00');
  const r = await call('/api/staff/login', { method: 'POST', json: { pin: '4821' }, now });
  expect(r.body.until).toBe(now + 12 * 3600e3);
  expect((await call('/api/staff/voucher/ZZZZZZ', { bearer: r.body.token, now: now + 13 * 3600e3 })).status).toBe(401);
});
it('needs a session', async () => { expect((await call('/api/staff/voucher/ZZZZZZ')).status).toBe(401); });
it('reads every state', async () => {
  const code = await win(), s = await staff(), now = T('2026-12-15 12:00');
  expect((await call('/api/staff/voucher/' + code.toLowerCase(), { bearer: s, now })).body)
    .toMatchObject({ state: 'good', day: '2026-12-14', prize: 'One free single scoop', expires: dayStartMs('2026-12-29') });
  expect((await call('/api/staff/voucher/222222', { bearer: s, now })).body.state).toBe('unknown');
  expect((await call('/api/staff/voucher/' + code, { bearer: s, now: T('2026-12-29 09:00') })).body.state).toBe('expired');
});
it('uses a code once, even from two phones', async () => {
  const code = await win(), s = await staff(), now = T('2026-12-15 12:00');
  const rs = await Promise.all([1, 2].map(() => call('/api/staff/redeem', { method: 'POST', bearer: s, now, json: { code } })));
  expect(rs.map(r => r.status).sort()).toEqual([200, 409]);
  expect((await call('/api/staff/voucher/' + code, { bearer: s, now })).body).toMatchObject({ state: 'used', usedAt: now });
});
it('limits PIN guessing', async () => {
  const r = await call('/api/staff/login', { method: 'POST', json: { pin: '1' }, env: { ...env, RL_AUTH: { limit: async () => ({ success: false }) } } });
  expect(r.status).toBe(429);
});
```

- [ ] **Step 2: Run** `npx vitest run test/staff.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit** `git add worker && git commit -m "Games server: staff PIN sessions, voucher lookup, single-use redeem"`

### Task 10: Admin API

**Files:**
- Create: `worker/src/admin.js`, `worker/test/admin.test.js`
- Modify: `worker/src/app.js`

**Interfaces:**
- Consumes: `verify`, `issue`, `pinMac`, `ensureDay`, `getSettings`, `lookup`.
- Produces: `adminRoute(request, env, deps, url) → Promise<Response>`, mounted on `/api/admin/*`. Every route but login needs role `admin` (a staff session gets `403 forbidden`).
  - `POST /api/admin/login { key }` → `{ token, until }` when `key === env.ADMIN_KEY` (limited by `RL_AUTH`).
  - `GET /api/admin/overview` → `{ today: { day, game, prizes, players, solved, entries, winners, drawAt, drawn, busiestNetwork }, days: [14 × { day, weekday, game, prizes, drawTime, locked }], settings: { default_prizes, draw_time, voucher_days, net_entry_cap, net_win_cap, paused, prize_text, prize_value, staffPinSet }, schedule: { 0..6: gameId }, games: [{ id, name, enabled }], warnings: [string] }`. `days` starts tomorrow. `busiestNetwork` is the largest count of today's plays sharing a `net_hash`.
  - `PUT /api/admin/day/:day { prizes?, drawTime?, gamePick? }`. Rules: a past day or a settled day → `409 locked`; today → `prizes` may only rise, `drawTime` and `gamePick` → `409 locked`; `prizes` must be a whole number 0-500, `drawTime` `HH:MM` between `00:05` and `23:55`, `gamePick` an enabled game or `null` → else `400 bad_request`.
  - `PUT /api/admin/settings { ...partial }`: `default_prizes` 0-500, `draw_time` as above, `voucher_days` 1-60, `net_entry_cap` 1-1000, `net_win_cap` 1-50, `paused` 0|1, `prize_text` 1-60 characters, `prize_value` 0-100, `staffPin` 4-8 digits (stored as `staff_pin_mac`).
  - `PUT /api/admin/schedule { weekday: gameId }` (enabled games only).
  - `GET /api/admin/vouchers?day=YYYY-MM-DD` → `[{ code, state, seen, usedAt, expires }]`.
  - `POST /api/admin/voucher/:code { status: 'void' | 'won' }` (un-use or cancel).

- [ ] **Step 1: Write the failing tests**

```js
const NOW = T('2026-12-14 10:00');
// admin() → bearer from login with the test ADMIN_KEY; put(path, json, o) → call with it
it('signs in with the key, or the dashboard key', async () => {
  expect((await call('/api/admin/login', { method: 'POST', json: { key: 'wrong' } })).status).toBe(401);
  expect((await call('/api/admin/overview', { bearer: await admin(), now: NOW })).status).toBe(200);
  expect((await call('/api/admin/overview', { bearer: 'test-dash-key', now: NOW })).status).toBe(200);
  expect((await call('/api/admin/overview', { now: NOW })).status).toBe(401);
  expect((await call('/api/admin/overview', { bearer: await staff(), now: NOW })).status).toBe(403);
});
it('shows today and fourteen days', async () => {
  const o = (await call('/api/admin/overview', { bearer: await admin(), now: NOW })).body;
  expect(o.today.day).toBe('2026-12-14'); expect(o.days.length).toBe(14); expect(o.days[0].day).toBe('2026-12-15');
  expect(o.settings.staffPinSet).toBe(false); expect(JSON.stringify(o)).not.toContain('staff_pin_mac');
  expect(JSON.stringify(o)).not.toContain('secret');
});
it('sets a future day', async () => {
  expect((await put('/api/admin/day/2026-12-16', { prizes: 12, drawTime: '18:30' }, { now: NOW })).status).toBe(200);
  const d = await ensureDay(env, at(T('2026-12-16 09:00')), '2026-12-16');
  expect(d.prizes).toBe(12); expect(d.draw_at).toBe(T('2026-12-16 18:30'));
});
it('only raises today', async () => {
  await setPrizes('2026-12-14', 10); await call('/api/today', { now: NOW, token: tok(1) });
  expect((await put('/api/admin/day/2026-12-14', { prizes: 8 }, { now: NOW })).body).toEqual({ error: 'locked' });
  expect((await put('/api/admin/day/2026-12-14', { prizes: 15 }, { now: NOW })).status).toBe(200);
  expect((await put('/api/admin/day/2026-12-14', { drawTime: '20:00' }, { now: NOW })).status).toBe(409);
  expect((await put('/api/admin/day/2026-12-14', { gamePick: 'candy-code' }, { now: NOW })).status).toBe(409);
});
it('locks the past and drawn days', async () => {
  expect((await put('/api/admin/day/2026-12-13', { prizes: 5 }, { now: NOW })).status).toBe(409);
  await setPrizes('2026-12-14', 1); await enter(1, '198.51.100.1'); await tick(env, at(T('2026-12-14 19:01')));
  expect((await put('/api/admin/day/2026-12-14', { prizes: 9 }, { now: T('2026-12-14 19:05') })).status).toBe(409);
});
it('checks what it is given', async () => {
  for (const bad of [{ prizes: -1 }, { prizes: 501 }, { prizes: 2.5 }, { drawTime: '7pm' }, { drawTime: '23:59' }, { gamePick: 'nope' }])
    expect((await put('/api/admin/day/2026-12-16', bad, { now: NOW })).status).toBe(400);
  for (const bad of [{ voucher_days: 0 }, { draw_time: '25:00' }, { staffPin: '12' }, { prize_text: '' }])
    expect((await put('/api/admin/settings', bad, { now: NOW })).status).toBe(400);
});
it('sets the staff PIN', async () => {
  await put('/api/admin/settings', { staffPin: '4821' }, { now: NOW });
  expect((await call('/api/staff/login', { method: 'POST', json: { pin: '4821' }, now: NOW })).status).toBe(200);
});
it('cancels and restores a voucher', async () => {
  const code = await win();
  await call('/api/admin/voucher/' + code, { method: 'POST', bearer: await admin(), json: { status: 'void' } });
  expect((await call('/api/staff/voucher/' + code, { bearer: await staff(), now: T('2026-12-15 12:00') })).body.state).toBe('void');
  const list = (await call('/api/admin/vouchers?day=2026-12-14', { bearer: await admin() })).body;
  expect(list.length).toBe(1); expect(list[0].state).toBe('void');
});
```

- [ ] **Step 2: Run** `npx vitest run test/admin.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit** `git add worker && git commit -m "Games server: admin routes with the day-locking rules"`

### Task 11: The play page shell

**Files:**
- Create: `play.html`, `play.css`, `play/config.js`, `play/api.js`, `play/shell.js`, `play/games/_demo.js`, `tools/check-play.mjs`, `worker/.dev.vars` (local only, ignored), `worker/test/hooks.test.js`
- Modify: `worker/src/app.js` (test hooks)

**Interfaces:**
- Consumes: `/api/today`, `/api/guess`.
- Produces:
  - `play/config.js`: `export const API` (`http://localhost:8787` on `localhost` / `127.0.0.1`, else the deployed URL, a placeholder until Task 19) and `export const SITE = 'stohrx-cloud.github.io/sweet-stuff/play'`.
  - `play/api.js`: `token() → string` (32 hex from `crypto.getRandomValues`, kept under local storage key `ss.explorer`; if storage throws, a token held in memory and `storageOk() → false`); `today() → Promise<Today>`; `guess(day, value) → Promise<GuessResult>`; both throw `ApiError { status, code }`, with `code 'offline'` when the network fails.
  - A browser game module: `export default { id, mount(el, ctx) → { update(state), destroy() } }` and `export function shareRows(tries) → string[]`. `ctx = { puzzle, tries, maxTries, done, reduced, guess(value) → Promise<{ puzzle, tries, done }>, say(text) }`. `ctx.guess` rejects with the `ApiError` after the shell has shown its message, so a game only needs to re-enable its input.
  - `play/shell.js`: `GAMES = { 'candy-code': () => import('./games/candy-code.js'), ... }`; this task registers only `_demo` under the id `candy-code` so the shell can be proven before the real game exists.
  - Page regions, each with a reserved height in CSS before data arrives: `.g-strip` (two lines: game name and number; prizes and explorers), `.g-board`, `.g-tray`, `.g-end` (Task 13), `.g-note` (messages, `aria-live="polite"`).
  - `worker/.dev.vars` for local runs: `TEST_HOOKS=1`, `ALLOWED_ORIGINS=http://localhost:8791`, and throwaway values for the four secrets. `.dev.vars.example` lists the same names with empty values.
  - Worker test hooks, active only when `env.TEST_HOOKS === '1'` (set in `.dev.vars`, absent from `wrangler.jsonc`): header `X-Test-Now: <ms>` replaces the clock; `GET /api/test/answer?day=` returns the day's `secret`.

Messages (exact copy): offline or `napping` → "The game is napping. Try again in a minute." with a **Try again** button; `slow_down` → "Slow down, explorer. Try again in a moment."; `paused` → "The game is taking a break. Come back soon."; `day_over` → "A new game has started." with a **Play today's game** button that reloads; unknown game id → "This game needs a newer page. Reload to play."; storage blocked → "Your stamps can't be saved on this phone today."

- [ ] **Step 1: Write the failing hook test** `worker/test/hooks.test.js`

```js
it('has no test routes in production', async () => {
  expect((await call('/api/test/answer?day=2026-12-14')).status).toBe(404);
});
it('exposes the answer and a fake clock only with the switch', async () => {
  const e = { ...env, TEST_HOOKS: '1' };
  await call('/api/today', { token: tok(1), env: e, headers: { 'X-Test-Now': String(T('2026-12-14 10:00')) } });
  const r = await call('/api/test/answer?day=2026-12-14', { env: e });
  expect(r.body.code.length).toBe(4);
});
```

- [ ] **Step 2: Run** `npx vitest run test/hooks.test.js`; expected FAIL. Add a `headers` option to `call` in the helpers, **implement** the hooks; expected PASS.
- [ ] **Step 3: Write `tools/check-play.mjs`** (launch Playwright the way `tools/measure.mjs` does; for WebKit pass the `executablePath` of the installed `ms-playwright/webkit-*` build). It starts nothing itself: it expects `npx wrangler dev --local --port 8787` running in `worker/` and `python -m http.server 8791` in the repo root, and exits with a clear message when either is missing. It takes `--only <name>` and runs every check at 360×740, 390×844 and 844×390, in Chrome and WebKit, each with `X-Test-Now` set through a route handler. Checks for this task, named `shell`:
  1. No sideways scroll: `document.documentElement.scrollWidth <= innerWidth`.
  2. Every visible `button, a` inside `main` is at least 40×40.
  3. No jump: the tops of `.g-board` and `.g-tray` are the same before `/api/today` answers (hold the response 800 ms), after it, and after one guess.
  4. The strip shows "Candy Code #1" and the prize line.
  5. Napping: abort `/api/today` → the napping message; **Try again** with the route restored → the board.
  6. Day over (Review Focus 1): answer `/api/guess` with `409 day_over` → "A new game has started." and the reload button.
  7. Storage blocked (Review Focus 4): an init script makes `localStorage.setItem` and `getItem` throw → the board still appears, a guess still works, the stamp message shows, no `pageerror`.
  8. Reduced motion: with `reducedMotion: 'reduce'`, `document.getAnimations().length === 0` after a guess.
  9. Nothing is cut: no `img` inside `main` has a rect crossing the viewport's left or right edge.
- [ ] **Step 4: Run** `node tools/check-play.mjs --only shell`. Expected: FAIL (no page).
- [ ] **Step 5: Build** `play.html` (the site's `<head>` pattern: same font link, `styles.css` then `play.css`, `<script type="module" src="play/shell.js">`; header is the logo linking to `index.html`; `<main class="g">`), `play.css`, `api.js`, `shell.js`, and `_demo.js` (four buttons that send fixed guesses). Sideways rule: `@media (orientation: landscape) and (max-height: 500px)` puts `.g-board` left and `.g-strip`, `.g-tray`, `.g-end` right.
- [ ] **Step 6: Run** `node tools/check-play.mjs --only shell`. Expected: all nine pass at all three sizes in both browsers.
- [ ] **Step 7: Commit** `git add play.html play.css play tools/check-play.mjs worker/src worker/test && git commit -m "Play page shell: loads the day's game, keeps its layout still, handles napping, rollover and blocked storage"`

### Task 12: Candy Code in the browser

**Files:**
- Modify: `tools/doodles.html` (add `D.sourBelt`, `D.jellyBean`, `D.gumball` in the existing rough-filter style), `play/shell.js` (register the real module), `play.css`, `tools/check-play.mjs`
- Create: `assets/d/sourBelt.webp`, `assets/d/jellyBean.webp`, `assets/d/gumball.webp`, `play/games/candy-code.js`
- Delete: `play/games/_demo.js`

**Interfaces:**
- Consumes: the browser game module contract from Task 11; `puzzle = { candies, slots }`; a try is `{ g: [4 keys], m: [4 marks] }`.
- Produces: `PIECE = { gummy: 'bearRed', sour: 'sourBelt', jelly: 'jellyBean', lolly: 'lollipop', gumball: 'gumball', cotton: 'cotton' }` (file names in `assets/d`), with spoken names `{ gummy: 'Gummy bear', sour: 'Sour belt', jelly: 'Jelly bean', lolly: 'Lollipop', gumball: 'Gumball', cotton: 'Cotton candy' }`; `shareRows(tries)` maps `hit → 🟩`, `near → 🟨`, `miss → ⬜`.

Behaviour: six rows of four round slots (48px; 40px in the sideways layout), a tray of the six candies (48px buttons, 6px gaps) and a **Check** button that is disabled until four are placed. Tapping a tray candy fills the next empty slot and dims it in the tray; tapping a filled slot in the current row returns it. A marked slot carries `data-m`, a ring in the mark colour and a badge (tick for hit, two-way arrow for near, none for miss), and its `aria-label` reads like "Gummy bear, right spot". Candies marked miss stay dim in the tray. Marks reveal left to right, 90 ms apart, scale and opacity only.

- [ ] **Step 1: Draw and rasterise.** Run `node tools/raster.mjs`, then trim each new PNG to its drawing and save as WebP (quality 88) at the same scale as the existing `assets/d` files, using `python -P` with Pillow. View `tools/_sheet.png` and confirm the three read clearly at 48px beside `bearRed`, `lollipop` and `cotton`.
- [ ] **Step 2: Add the `candy` checks** to `tools/check-play.mjs` (the answer comes from `/api/test/answer`):
  1. A deliberately wrong first guess shows four `[data-m]` slots whose values equal the marks worked out from the answer.
  2. **Check** is disabled with three candies placed and enabled with four.
  3. Tapping a filled slot empties it and un-dims its tray candy.
  4. Reload → row 1 is back with its marks and the try counter reads 1.
  5. Entering the answer → every slot `data-m="hit"`, the tray is replaced by the end slot, and `.g-board`'s top has not moved.
  6. Six wrong guesses → the answer row is shown with "The code was".
  7. Tray buttons and slots are at least 40×40 at every size.
  8. Each slot's `aria-label` names the candy and the mark.
- [ ] **Step 3: Run** `node tools/check-play.mjs --only candy`. Expected: FAIL.
- [ ] **Step 4: Implement** `play/games/candy-code.js` and its CSS; remove `_demo.js`.
- [ ] **Step 5: Run** `node tools/check-play.mjs`. Expected: `shell` and `candy` pass everywhere.
- [ ] **Step 6: Commit** `git add tools/doodles.html assets/d play play.css tools/check-play.mjs && git commit -m "Candy Code: board, tray and marks; three new candy doodles"`

### Task 13: The end panel: result, odds, fact, share, passport, countdown

**Files:**
- Create: `play/end.js`, `play/share.js`, `play/passport.js`, `play/share.test.mjs`, `play/passport.test.mjs`
- Modify: `play/shell.js`, `play.css`, `tools/check-play.mjs`

**Interfaces:**
- Produces:
  - `share.js`: `shareText({ name, no, used, maxTries, solved, rows, url }) → string`; `share(text) → Promise<'shared' | 'copied' | 'failed'>` (`navigator.share` when present, else clipboard).
  - `passport.js`: `stamp(store, day, gameId)`; `week(store, day) → [7 × { day, gameId | null }]` Monday to Sunday of the week holding `day`; `full(store, day) → boolean`. `store` is any object with `getItem` / `setItem`; the key is `ss.passport`; only the last 60 days are kept. Nothing from it is ever sent to the server.
  - `end.js`: `renderEnd(el, today) → void`, drawing into `.g-end` from the `/api/today` (or guess) data.
  - `oddsLine({ entered, reason, prizes, entries, drawAt, drawn }) → string` in `end.js`, exported for the test.

Exact copy for `oddsLine` (`{time}` is `drawAt` shown as Toronto time like `7:00 pm`; "1 in N" uses `Math.round(entries / prizes)`):

| Case | Line |
|---|---|
| entered, not drawn, `entries > prizes` | `You're in! {prizes} cones, {entries} explorers so far. Right now that's about 1 in {N}. More explorers can join until {time}.` |
| entered, not drawn, `entries <= prizes` | `You're in! Right now there are more cones than explorers. Winners are picked at {time}.` |
| `reason: 'after_draw'` | `Tonight's cones are already picked. This one is for your stamp.` |
| `reason: 'no_prizes'` | `No cones today. This one is for your stamp.` |
| `reason: 'busy_network'` | `Lots of explorers on this Wi-Fi today, so this one is just for fun.` |
| failed | `So close! Come back tomorrow for a new game.` |
| entered, drawn | `{prizes} cones went to {winners} of {entries} explorers.` (the ticket or "Not this time" comes from Task 14) |

With `prizes === 1` say "1 cone".

- [ ] **Step 1: Write the failing tests** (run with Node's own runner)

```js
// share.test.mjs
assert.equal(shareText({ name: 'Candy Code', no: 12, used: 4, maxTries: 6, solved: true,
  rows: ['🟩⬜🟨⬜', '🟩🟩⬜🟨', '🟩🟩🟩🟨', '🟩🟩🟩🟩'], url: 'stohrx-cloud.github.io/sweet-stuff/play' }),
  'Sweet Stuff Candy Code #12  4/6\n🟩⬜🟨⬜\n🟩🟩⬜🟨\n🟩🟩🟩🟨\n🟩🟩🟩🟩\nstohrx-cloud.github.io/sweet-stuff/play');
assert.match(shareText({ name: 'Candy Code', no: 12, used: 6, maxTries: 6, solved: false, rows: [], url: 'u' }), /#12  X\/6/);
// passport.test.mjs  (mem() is a Map-backed getItem/setItem)
const s = mem(); stamp(s, '2026-12-14', 'candy-code'); stamp(s, '2026-12-16', 'mystery-scoop');
const w = week(s, '2026-12-16');
assert.equal(w.length, 7); assert.equal(w[0].day, '2026-12-14'); assert.equal(w[6].day, '2026-12-20');
assert.deepEqual(w.map(d => d.gameId), ['candy-code', null, 'mystery-scoop', null, null, null, null]);
assert.equal(full(s, '2026-12-16'), false);
for (const d of ['15', '17', '18', '19', '20']) stamp(s, '2026-12-' + d, 'candy-code');
assert.equal(full(s, '2026-12-16'), true);
stamp(s, '2026-12-14', 'candy-code'); assert.equal(week(s, '2026-12-14').filter(d => d.gameId).length, 7);  // no doubles
const broken = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
assert.doesNotThrow(() => stamp(broken, '2026-12-14', 'candy-code'));
assert.equal(week(broken, '2026-12-14').length, 7);
// end.test in passport.test.mjs or its own file: oddsLine cases
assert.equal(oddsLine({ entered: true, reason: null, prizes: 10, entries: 143, drawAt: 1797379200000, drawn: false }),
  "You're in! 10 cones, 143 explorers so far. Right now that's about 1 in 14. More explorers can join until 7:00 pm.");
```

(`1797379200000` is 2026-12-16 00:00 UTC, which is 7:00 pm on Dec 15 in Toronto. 143 ÷ 10 rounds to 14.)

- [ ] **Step 2: Run** `node --test play/`. Expected: FAIL.
- [ ] **Step 3: Implement** the three modules; `oddsLine` formats the time with `Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit' })` lower-cased to `7:00 pm`.
- [ ] **Step 4: Run** `node --test play/`. Expected: PASS.
- [ ] **Step 5: Add the `end` checks** to `check-play.mjs`: after solving, `.g-end` shows the odds line, the fact (when the day has one), a **Share** button, seven passport circles with today's stamped, and a countdown that matches `nextAt`; pressing **Share** in Chrome (clipboard granted) puts the expected text on the clipboard; the passport survives a reload; all of it fits at 360px with 40px taps.
- [ ] **Step 6: Build** the panel in `shell.js` / `end.js` / `play.css`: the passport is seven circles in one row (40px at 360px), each stamped with its game's doodle (`candy-code → bearRed`, `mystery-scoop → cone`, `explorer-hop → rocket`, `guess-the-jar → candy`), and a full week adds the `star` doodle. A game is stamped when its play finishes, solved or not.
- [ ] **Step 7: Run** `node tools/check-play.mjs` and `node --test play/`. Expected: all pass.
- [ ] **Step 8: Commit** `git add play play.css tools/check-play.mjs && git commit -m "Play page: honest odds line, fun fact, share text, Explorer passport, countdown"`

### Task 14: The winning ticket and yesterday's line

**Files:**
- Create: `play/ticket.js`
- Modify: `play/shell.js`, `play.css`, `tools/check-play.mjs`

**Interfaces:**
- Consumes: `today.wins`, `today.last`, `today.drawn`, `today.prizeText`.
- Produces: `renderTickets(el, wins) → void` and `lastLine(last) → string | null`.

Behaviour: tickets sit above `.g-strip` in a slot the shell sizes before first paint from the number of wins (zero wins, zero height; this is known when `/api/today` answers and the board is drawn in the same frame, so nothing shifts afterwards). A ticket uses the site's notched-coupon shape: "You won a free scoop!", the code in large type with a letter-spaced, selectable `<output>`, the prize text, "Show this at the counter", and "Good until {date}" where the date is the day before `expires`, shown as `Dec 28`. `lastLine`: won → `null` (the ticket says it); entered and not won → `Yesterday: {prizes} cones, {entries} explorers. Not this time!`; not entered → `null`. For a `last.day` older than yesterday, start with the weekday name in place of "Yesterday".

- [ ] **Step 1: Add the `ticket` checks**: with a faked `/api/today` carrying one win → the ticket shows the code `K7M-2QX`, "Good until Dec 28" for `expires = dayStartMs('2026-12-29')`, sits wholly inside the viewport at 360px, and `.g-board`'s top is the same on the first and the 60th frame; with two wins → two tickets; with `last` a loss → the yesterday line; code text is at least 28px.
- [ ] **Step 2: Run** `node tools/check-play.mjs --only ticket`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `node tools/check-play.mjs`. Expected: all pass.
- [ ] **Step 5: Commit** `git add play play.css tools/check-play.mjs && git commit -m "Play page: winning ticket with its code, and yesterday's result"`

### Task 15: The staff page

**Files:**
- Create: `staff.html`, `staff.js`
- Modify: `tools/check-play.mjs`

**Interfaces:**
- Consumes: `/api/staff/login`, `/api/staff/voucher/:code`, `/api/staff/redeem`. The session token is kept in `sessionStorage` under `ss.staff`.

Behaviour: `<meta name="robots" content="noindex">`. Screen 1, an on-page number pad for the PIN (no phone keyboard). Screen 2, a single code field (`autocapitalize="characters"`, `autocomplete="off"`, `inputmode="text"`, shows the dash by itself) and a **Check** button. Result card, exact copy: good → "Good. {prize}. Won {Tue Dec 15}, good until {Dec 29}." with **Mark as used**; used → "Already used, {Dec 16} at {3:12 pm}."; expired → "Expired on {Dec 29}."; void → "This code was cancelled."; unknown → "Not a code we know." After marking: "Done. Enjoy!" and the field clears for the next code. A `401` returns to the PIN screen. A `409` on redeem shows the card for the state it now has.

- [ ] **Step 1: Add the `staff` checks** against the local Worker (set the PIN and make a winner through the admin routes and test hooks): wrong PIN → "That PIN isn't right."; right PIN → code screen; lower-case code without the dash → the good card; **Mark as used** → done; the same code again → the used card; a made-up code → unknown; pad keys at least 56px; no sideways scroll at 360px.
- [ ] **Step 2: Run** `node tools/check-play.mjs --only staff`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: pass.
- [ ] **Step 5: Commit** `git add staff.html staff.js tools/check-play.mjs && git commit -m "Staff page: PIN, check a voucher code, mark it used"`

### Task 16: Mystery Scoop on the server, with its content

**Files:**
- Create: `worker/migrations/0003_flavours.sql`, `worker/src/games/mystery-scoop.js`, `worker/test/mystery-scoop.test.js`, `assets/g/*.webp` (16 pictures)
- Modify: `worker/src/games/index.js`, `worker/src/admin.js` (flavour routes, `pick`), `worker/test/admin.test.js`, `tools/crop_bullets.py` (a second table for clue crops)

**Interfaces:**
- Produces: module `id 'mystery-scoop'`, `name 'Mystery Scoop'`, `maxTries 5`. `pub = { options: [{ id, name, pic }] }` (every active flavour, in `sort` order). `secret = { id, clues: [{ kind: 'colour', colours: ['#hex', ...], text }, { kind: 'mix', text }, { kind: 'close', url }, { kind: 'photo', url }] }` (copied from the flavour row when the day is made). A guess is a flavour id; a mark is `'hit' | 'miss'`. `unlocked → { clues: secret.clues.slice(0, min(misses, 3) + 1) }`. `answer → { id, name }`.
- `make`: candidates are active flavours with `in_case = 1`, or all active flavours when fewer than 3 are in the case; drop the answers of the last two Mystery Scoop days when more than 2 candidates remain; use `pick.id` when it names an active flavour, else choose with `rnd`. No active flavour → `null`.
- Admin: `overview` gains `flavours: [{ id, name, inCase, active }]`; `PUT /api/admin/flavour/:id { inCase?, active? }`; `PUT /api/admin/day/:day` accepts `pick: { id } | null` (stored in `pick_json`, future days only).
- Migration `0003`: `games` row `('mystery-scoop','Mystery Scoop',1)`; the launch schedule `1 candy-code, 2 mystery-scoop, 3 mystery-scoop, 4 candy-code, 5 mystery-scoop, 6 candy-code, 0 candy-code`; eight `flavours` rows with ids `moose, cpbw, cnc, mint, straw, pist, dbc, van`, names as in `index.html`, `pic` = the existing `assets/c/f-<id>-180.webp`, two colours and a two-word `colour_text` each, `mix_text` taken from the menu line in `index.html` (for example Moose Tracks: "Fudge and little peanut butter cups"), and `close_url` / `photo_url` = `assets/g/<8 random lower-case letters and digits>.webp`.
- Pictures: for each flavour, from the same Pexels original `tools/crop_bullets.py` already names, a 560px round-crop photo and a 320px close-up cut at 3.5× zoom from the middle of the scoop. Open each close-up at full size and confirm it is sharp and doesn't show the whole scoop.

- [ ] **Step 1: Write the failing tests**

```js
const g = getGame('mystery-scoop'), mk = (seed, pick = null) => g.make({ day: '2026-12-15', rnd: seeded(seed), db: env.DB, pick });
it('offers the whole menu and hides the answer', async () => {
  const m = await mk('0a');
  expect(m.pub.options.map(o => o.id)).toEqual(['moose', 'cpbw', 'cnc', 'mint', 'straw', 'pist', 'dbc', 'van']);
  expect(JSON.stringify(m.pub)).not.toContain('clues'); expect(m.secret.clues.map(c => c.kind)).toEqual(['colour', 'mix', 'close', 'photo']);
});
it('picks only from the case', async () => {
  await env.DB.prepare("UPDATE flavours SET in_case = 0 WHERE id NOT IN ('mint','straw','pist')").run();
  for (const s of ['01', '02', '03', '04', '05', '06']) expect(['mint', 'straw', 'pist']).toContain((await mk(s)).secret.id);
});
it('uses the whole menu when the case is nearly empty', async () => {
  await env.DB.prepare("UPDATE flavours SET in_case = 0 WHERE id NOT IN ('mint','straw')").run();
  const seen = new Set(); for (let i = 0; i < 40; i++) seen.add((await mk(i.toString(16).padStart(2, '0'))).secret.id);
  expect(seen.size).toBeGreaterThan(2);
});
it('skips the last two answers', async () => {
  await pastScoop('2026-12-08', 'moose'); await pastScoop('2026-12-11', 'cpbw');   // helper: insert settled mystery-scoop days
  for (let i = 0; i < 40; i++) expect(['moose', 'cpbw']).not.toContain((await mk(i.toString(16).padStart(2, '0'))).secret.id);
});
it('takes the pick the owner made', async () => { expect((await mk('0a', { id: 'mint' })).secret.id).toBe('mint'); });
it('has nothing to make with no flavours', async () => {
  await env.DB.prepare('UPDATE flavours SET active = 0').run();
  expect(await mk('0a')).toBeNull();
  expect((await ensureDay(env, deps, '2026-12-15')).game_id).toBe('candy-code');
});
it('marks and opens clues', async () => {
  const pub = (await mk('0a')).pub, secret = { id: 'pist', clues: [{ kind: 'colour' }, { kind: 'mix' }, { kind: 'close' }, { kind: 'photo' }] };
  expect(g.check('mint', pub, secret, [])).toEqual({ mark: 'miss', solved: false });
  expect(g.check('pist', pub, secret, [])).toEqual({ mark: 'hit', solved: true });
  expect(g.check('mint', pub, secret, [{ g: 'mint', m: 'miss' }])).toEqual({ error: 'bad_guess' });
  expect(g.check('pez', pub, secret, [])).toEqual({ error: 'bad_guess' });
  const miss = n => Array.from({ length: n }, (_, i) => ({ g: 'x' + i, m: 'miss' }));
  expect([0, 1, 2, 3, 4].map(n => g.unlocked(pub, secret, miss(n)).clues.length)).toEqual([1, 2, 3, 4, 4]);
});
it('sends one clue at the start, over the wire', async () => {
  const r = await call('/api/today', { now: T('2026-12-15 10:00'), token: tok(1) });
  expect(r.body.game).toMatchObject({ id: 'mystery-scoop', maxTries: 5 }); expect(r.body.puzzle.clues.length).toBe(1);
});
// admin.test.js additions
it('switches a flavour and picks the flavour for a date', async () => {
  await put('/api/admin/flavour/mint', { inCase: false }, { now: NOW });
  expect((await call('/api/admin/overview', { bearer: await admin(), now: NOW })).body.flavours.find(f => f.id === 'mint').inCase).toBe(false);
  expect((await put('/api/admin/day/2026-12-15', { pick: { id: 'straw' } }, { now: NOW })).status).toBe(200);
  expect((await put('/api/admin/day/2026-12-15', { pick: { id: 'nope' } }, { now: NOW })).status).toBe(400);
});
```

Earlier tests that assumed Candy Code every day keep working: they use Monday 2026-12-14, which stays Candy Code. Re-run the whole suite to confirm.

- [ ] **Step 2: Run** `npx vitest run`. Expected: the new tests FAIL.
- [ ] **Step 3: Cut the pictures, write the migration, implement the module and the admin additions.**
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit** `git add worker assets/g tools/crop_bullets.py && git commit -m "Mystery Scoop: flavour pool, four clues, picks from the case; launch schedule"`

### Task 17: Mystery Scoop in the browser

**Files:**
- Create: `play/games/mystery-scoop.js`
- Modify: `play/shell.js` (register), `play.css`, `tools/check-play.mjs`

**Interfaces:**
- Consumes: `puzzle = { options, clues }`; tries `{ g: id, m: 'hit' | 'miss' }`.
- Produces: `shareRows(tries)` → one row: `❌` per miss, then `✅` when solved.

Behaviour: `.g-board` holds a round clue window (the circle motif; 220px at 360px wide) showing the newest clue, with a row of four small dots under it for the clues (opened ones filled; tapping an opened dot shows that clue again). Colour clue: the window filled with the colours as a soft split, the words under it. Mix clue: the words, large. Close and photo clues: the picture, round. `.g-tray` holds the flavour buttons: a two-column grid, each a 56px round photo with the name beside it, at least 56px tall, the whole row a button. A wrong flavour dims and can't be tapped again. The tray scrolls with the page; the clue window does not stick. When the next clue opens, it crossfades (opacity only).

- [ ] **Step 1: Add the `scoop` checks** (on Tuesday 2026-12-15; the answer from the test hook): one clue dot filled at the start; a wrong flavour dims and a second dot fills; after three wrong guesses the close-up and then the photo have loaded (`naturalWidth > 0`) and are sharp at their drawn size (`naturalWidth >= clientWidth * devicePixelRatio`); the right flavour ends the game with every option disabled; five wrong guesses show "It was {name}."; a clue picture's URL does not contain the flavour's id; option buttons at least 56px tall; no sideways scroll at 360px; sideways layout puts the clue left and the list right.
- [ ] **Step 2: Run** `node tools/check-play.mjs --only scoop`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `node tools/check-play.mjs`. Expected: all pass.
- [ ] **Step 5: Commit** `git add play play.css tools/check-play.mjs && git commit -m "Mystery Scoop: clue window and flavour picker"`

### Task 18: The admin page, the rules page, the fun facts

**Files:**
- Create: `admin.html`, `admin.js`, `rules.html`, `worker/migrations/0004_facts.sql`
- Modify: `worker/src/admin.js` (facts routes), `worker/test/admin.test.js`, `worker/test/days.test.js`, `play.html` (a "How it works" link to `rules.html` in the footer line), `tools/check-play.mjs`

**Interfaces:**
- Consumes: every `/api/admin/*` route. The admin session is kept in `sessionStorage` under `ss.admin`.
- Produces: `GET /api/admin/facts` → `[{ id, text, source, approved }]`; `PUT /api/admin/fact/:id { approved }`; `POST /api/admin/fact { text, source }` (text 10-140 characters, source a URL) → the new fact, unapproved.
- `0004_facts.sql`: about 40 facts about ice cream, candy and space, each one sentence of 140 characters or fewer that a seven-year-old can follow, each with the URL of a source the builder has opened and read, all `approved = 0`. Nothing about Sweet Stuff itself that the shop owner hasn't confirmed.

`admin.html` (`noindex`), one column, phone first, in this order: **Today** (game, prizes with a **+** stepper that can only raise, explorers, entries, draw time, busiest network; after the draw the list of codes with state); **Next 14 days** (a row per day: weekday and date, game, a prizes stepper; tapping the row opens game, draw time and, for Mystery Scoop, the flavour); **Flavours in the case** (a switch each); **Settings**; **Vouchers** (look up, cancel, restore); **Fun facts** (approve, hide, add). Warnings show at the top. Saving is per control, with "Saved" or the reason it couldn't ("Today's number can go up, not down.").

`rules.html`: headings and plain words for: how to play; when the draw is; how many prizes and what one is worth (filled from `/api/today`'s `prizes` and `prizeText`, with a reserved line so nothing shifts); odds depend on how many explorers enter; no purchase needed; how to use a code and when it runs out; one play per person per day; what the game keeps on the phone and on the server, described in words with no key names; who to contact. Every sentence a lawyer still has to settle is wrapped in `<span data-legal>` so they can be found and replaced in one pass. The page carries no "draft" notice.

- [ ] **Step 1: Write the failing tests** (server)

```js
it('shows only approved facts to players', async () => {
  expect((await ensureDay(env, deps, '2026-12-14')).fact).toBeNull();          // all start unapproved
  const id = (await env.DB.prepare('SELECT id FROM facts LIMIT 1').first()).id;
  await put('/api/admin/fact/' + id, { approved: true }, { now: NOW });
  expect((await ensureDay(env, deps, '2026-12-16')).fact).toBeTruthy();
});
it('adds a fact unapproved and checks it', async () => {
  const r = await call('/api/admin/fact', { method: 'POST', bearer: await admin(), json: { text: 'Ice cream melts faster in the sun.', source: 'https://example.org/a' } });
  expect(r.body.approved).toBe(false);
  expect((await call('/api/admin/fact', { method: 'POST', bearer: await admin(), json: { text: 'short', source: 'x' } })).status).toBe(400);
});
```

- [ ] **Step 2: Run** `npx vitest run`; expected FAIL. **Write the facts and the routes**; expected PASS.
- [ ] **Step 3: Add the `admin` and `rules` checks**: wrong key → "That key isn't right."; right key → the six sections; raising today's prizes shows "Saved" and a reload shows the new number; lowering is impossible from the stepper, and a forced `PUT` shows the locked message; setting tomorrow's prizes to 12 persists; switching a flavour off persists; approving a fact persists; every control at least 44px; no sideways scroll at 360px. `rules.html`: prizes and prize text filled in, the reserved line does not change height when they arrive, and the page contains none of `ss.explorer`, `ss.passport`, `localStorage`.
- [ ] **Step 4: Run** `node tools/check-play.mjs --only admin` and `--only rules`. Expected: FAIL. **Implement the pages.** Expected: pass.
- [ ] **Step 5: Commit** `git add admin.html admin.js rules.html play.html worker tools/check-play.mjs && git commit -m "Admin page for the shop owner, rules page, fun facts awaiting approval"`

### Task 19: Going live with stage 1

**Files:**
- Create: `worker/DEPLOY.md`
- Modify: `play/config.js`, `index.html`, `styles.css`, `worker/wrangler.jsonc`

**Interfaces:**
- Consumes: everything above.

- [ ] **Step 1: Write `worker/DEPLOY.md`** for the STOHRX owner, as numbered steps with the exact commands, run in `worker/`: `npx wrangler login`; `npx wrangler d1 create sweet-stuff-games` and paste the id into `wrangler.jsonc`; `npx wrangler d1 migrations apply sweet-stuff-games --remote`; `npx wrangler secret put` for `PUZZLE_SECRET`, `SESSION_SECRET`, `ADMIN_KEY`, `DASH_KEY` (how to make a long random value, and to store them in the password manager, never in the repo); set `ALLOWED_ORIGINS` to `https://stohrx-cloud.github.io`; `npx wrangler deploy`; open `<worker-url>/api/ping`; put the Worker URL in `play/config.js`; open `admin.html`, sign in, set the staff PIN and a default number of prizes, approve the facts. Then the later move: site and API on one Cloudflare project and a private repo (spec, section 12), and when to switch to Workers Paid (before a steady 5,000 players a day).
- [ ] **Step 2: Full run.** `npx vitest run` in `worker/`, `node --test play/`, `node tools/check-play.mjs` (all checks, three sizes, Chrome and WebKit). Expected: everything passes. Then play one whole day by hand on the local stack with the clock hooks: solve at 10:00, see "You're in", move the clock to 19:01, reload, see the ticket, redeem it on `staff.html`.
- [ ] **Step 3: Stop here for the owner.** Show them `play.html`, `staff.html`, `admin.html` and `rules.html` running locally. The home page is not touched until they have deployed the Worker and said to link it.
- [ ] **Step 4: After their go-ahead**, add to `index.html` a "Play" link first in the header nav and in the footer links, and one `.btn.btn-pale` "Play today's game" in the Explorers panel under "The Explorer card"; bump `styles.css?v=` and `app.js?v=` if either changed; run the repo's phone audit sizes (360, 375, 390, 430, 844×390) for sideways scroll, 40px taps and doodles over words.
- [ ] **Step 5: Commit** `git add worker/DEPLOY.md play/config.js index.html styles.css worker/wrangler.jsonc && git commit -m "Daily games: deploy steps, live API address, Play links on the home page"`. Do not push until told.

---

## Stage 2: Explorer Hop

### Task 20: Explorer Hop on the server

**Files:**
- Create: `worker/src/games/explorer-hop.js`, `worker/test/explorer-hop.test.js`, `worker/migrations/0005_hop.sql`
- Modify: `worker/src/games/index.js`

**Interfaces:**
- Produces: module `id 'explorer-hop'`, `name 'Explorer Hop'`, `maxTries 6`; exported `PLANETS = ['donutPink','donutChoc','cookie','gumdropGreen','gumdropOrange','gumdropPurple','planet','star','heart','candy']`. `pub = { size: 5, cells: [25 names from PLANETS] }`; `secret = { at: 0..24 }`; a guess is a whole number 0-24 not tried before; a mark is `{ d }`, the larger of the row and column differences; solved when `d === 0`; `answer → { at }`.
- Migration `0005`: `games` row `('explorer-hop','Explorer Hop',1)`; schedule `3 → explorer-hop`, `6 → explorer-hop`.

- [ ] **Step 1: Write the failing test**

```js
const g = getGame('explorer-hop'), pub = { size: 5, cells: Array(25).fill('planet') };
expect(g.check(0, pub, { at: 12 }, [])).toEqual({ mark: { d: 2 }, solved: false });
expect(g.check(7, pub, { at: 12 }, [])).toEqual({ mark: { d: 1 }, solved: false });
expect(g.check(24, pub, { at: 0 }, [])).toEqual({ mark: { d: 4 }, solved: false });
expect(g.check(12, pub, { at: 12 }, [])).toEqual({ mark: { d: 0 }, solved: true });
for (const bad of [-1, 25, 2.5, '3', null]) expect(g.check(bad, pub, { at: 12 }, [])).toEqual({ error: 'bad_guess' });
expect(g.check(7, pub, { at: 12 }, [{ g: 7, m: { d: 1 } }])).toEqual({ error: 'bad_guess' });
const m = await g.make({ day: '2026-12-16', rnd: seeded('0a'), db: env.DB, pick: null });
expect(m.pub.cells.length).toBe(25); expect(m.pub.cells.every(c => PLANETS.includes(c))).toBe(true);
expect(Number.isInteger(m.secret.at) && m.secret.at >= 0 && m.secret.at < 25).toBe(true);
expect(JSON.stringify(m.pub)).not.toContain('"at"');
expect((await ensureDay(env, deps, '2026-12-16')).game_id).toBe('explorer-hop');   // a Wednesday
```

- [ ] **Step 2: Run** `npx vitest run`. Expected: new tests FAIL.
- [ ] **Step 3: Implement** (no two side-by-side cells share a doodle where the list allows).
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit** `git add worker && git commit -m "Explorer Hop: hidden planet, hop distance marks, Wednesday and Saturday"`

### Task 21: Explorer Hop in the browser

**Files:**
- Create: `play/games/explorer-hop.js`
- Modify: `play/shell.js`, `play.css`, `tools/check-play.mjs`

**Interfaces:**
- Consumes: `puzzle = { size, cells }`; tries `{ g: index, m: { d } }`.
- Produces: `shareRows(tries)` → one row: the keycap digit emoji of each hop's distance, ending in `🪐` when solved.

Behaviour: a 5 × 5 grid of round planet buttons (56px cells, 8px gaps at 360px; 44px cells sideways). Tapping a planet sends the hop at once (no separate confirm; `.g-tray` shows hops left and a one-line hint). The rocket doodle moves to the landed planet (transform only; it jumps under reduced motion). A landed planet shows its number in a cream badge and can't be tapped again. After each hop, the planets exactly that many hops from the latest landing get a ring (`data-ring`), and only the latest hop's ring shows. `aria-label` per cell: "Row 2, column 3" plus ", 2 hops away" once landed. Found: the planet swaps to `planet` with the logo red ring and the hint reads "You found Sweet Stuff in {n} hops!". Not found in six: the hidden planet is shown.

- [ ] **Step 1: Add the `hop` checks** (Wednesday 2026-12-16): 25 buttons each at least 44px (56px upright at 360px); landing on a known cell shows the distance worked out from the answer; exactly the cells at that distance carry `data-ring`; a second hop moves the ring; landing on the answer ends the game with the found line; a landed cell is disabled; the grid is square and wholly inside the viewport at all three sizes; the rocket's `getAnimations()` is empty under reduced motion.
- [ ] **Step 2: Run** `node tools/check-play.mjs --only hop`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `node tools/check-play.mjs`. Expected: all pass.
- [ ] **Step 5: Commit** `git add play play.css tools/check-play.mjs && git commit -m "Explorer Hop: planet grid, rocket, distance rings"`

---

## Stage 3: Guess the Jar

### Task 22: Pictures and the jar in the admin API

**Files:**
- Modify: `worker/src/admin.js`, `worker/src/app.js`, `worker/test/admin.test.js`
- Create: `worker/test/jar-admin.test.js`

**Interfaces:**
- Produces: `PUT /api/admin/jar/:day` (multipart: `photo` a JPEG or WebP of 400 KB or less, `count` a whole number 1-9999; the day must be in the future and a Sunday is not required) → `{ day, pic: '/api/pic/<id>' }`, replacing any earlier jar for that day; `GET /api/pic/:id` (public) → the bytes with their type and `Cache-Control: public, max-age=31536000, immutable`; `overview.warnings` includes `Sunday's jar has no photo yet` from Thursday 00:00 when the coming Sunday is scheduled as `guess-the-jar` and has no jar; `overview.days[n].jar` is `true | false`. The picture id is 16 random hex characters. The count is never in any response, including `overview`.

- [ ] **Step 1: Write the failing tests**

```js
it('stores a jar and serves its photo', async () => {
  const r = await putJar('2026-12-20', jpeg(1000), 412);             // helpers: multipart PUT; a fake JPEG of n bytes
  expect(r.status).toBe(200); expect(r.body.pic).toMatch(/^\/api\/pic\/[0-9a-f]{16}$/);
  const p = await call(r.body.pic);
  expect(p.status).toBe(200); expect(p.headers.get('Content-Type')).toBe('image/jpeg');
  expect(p.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
});
it('keeps the count to itself', async () => {
  await putJar('2026-12-20', jpeg(1000), 412);
  expect(JSON.stringify((await call('/api/admin/overview', { bearer: await admin(), now: NOW })).body)).not.toContain('412');
});
it('refuses what it should', async () => {
  expect((await putJar('2026-12-20', jpeg(500_000), 412)).status).toBe(413);
  expect((await putJar('2026-12-20', jpeg(1000), 0)).status).toBe(400);
  expect((await putJar('2026-12-20', jpeg(1000), 10000)).status).toBe(400);
  expect((await putJar('2026-12-13', jpeg(1000), 412)).status).toBe(409);            // past
  expect((await putJar('2026-12-20', text('hello'), 412)).status).toBe(400);
  expect((await call('/api/pic/0000000000000000')).status).toBe(404);
});
```

- [ ] **Step 2: Run** `npx vitest run test/jar-admin.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** (check the type from the file's first bytes, not its name).
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit** `git add worker && git commit -m "Jar photos: upload, serve, keep the count secret, warn when Sunday has none"`

### Task 23: Guess the Jar on the server

**Files:**
- Create: `worker/src/games/guess-the-jar.js`, `worker/test/guess-the-jar.test.js`, `worker/migrations/0006_jar.sql`
- Modify: `worker/src/games/index.js`

**Interfaces:**
- Consumes: `jars`, the `rank` and `revealAtDraw` hooks already honoured by `guess`, `today` and `settle` (Tasks 6 and 7).
- Produces: module `id 'guess-the-jar'`, `name 'Guess the Jar'`, `maxTries 1`, `revealAtDraw: true`. `make` → `null` without a jar row for the day, else `pub = { pic, min: 1, max: 9999 }`, `secret = { count }`. A guess is a whole number 1-9999; `check → { mark: { locked: true }, solved: true }`. `answer → { count }`. `rank(entries, secret, rnd)` → shuffle, then a stable sort by `|guess − count|`.
- After the draw, `today.end.answer` is `{ count }`; the browser works out "you were N away" from its own try.
- Migration `0006`: `games` row `('guess-the-jar','Guess the Jar',1)`; schedule `0 → guess-the-jar`.

- [ ] **Step 1: Write the failing tests**

```js
const SUN = '2026-12-20', g = getGame('guess-the-jar');
it('needs a jar, else the day is Candy Code', async () => {
  expect((await ensureDay(env, deps, SUN)).game_id).toBe('candy-code');
});
it('takes one whole number', async () => {
  const pub = { pic: '/api/pic/x', min: 1, max: 9999 }, s = { count: 412 };
  expect(g.check(250, pub, s, [])).toEqual({ mark: { locked: true }, solved: true });
  for (const bad of [0, 10000, 2.5, '250', null]) expect(g.check(bad, pub, s, [])).toEqual({ error: 'bad_guess' });
});
it('enters every guess and hides the count until the draw', async () => {
  await jar(SUN, 412); await setPrizes(SUN, 2);                       // helpers
  const r = await jarGuess(1, 400, '198.51.100.1');
  expect(r.body.play).toMatchObject({ status: 'solved', entered: true }); expect(r.body.end).toBeNull();
  expect(JSON.stringify(r.body)).not.toContain('412');
  expect((await jarGuess(1, 401, '198.51.100.1')).body).toEqual({ error: 'finished' });
});
it('the closest win', async () => {
  await jar(SUN, 412); await setPrizes(SUN, 2);
  await jarGuess(1, 400, '198.51.100.1'); await jarGuess(2, 430, '198.51.100.2');
  await jarGuess(3, 412, '198.51.100.3'); await jarGuess(4, 300, '198.51.100.4');
  await tick(env, at(T('2026-12-20 19:01')));
  const w = (await env.DB.prepare('SELECT token_hash FROM vouchers').all()).results.map(v => v.token_hash).sort();
  expect(w).toEqual([await sha256Hex(tok(1)), await sha256Hex(tok(3))].sort());
  const after = await call('/api/today', { now: T('2026-12-20 19:05'), token: tok(4) });
  expect(after.body.end.answer).toEqual({ count: 412 });
});
it('breaks a tie at the cut by luck, giving one prize', async () => {
  await jar(SUN, 412); await setPrizes(SUN, 1);
  await jarGuess(1, 410, '198.51.100.1'); await jarGuess(2, 414, '198.51.100.2');
  await tick(env, at(T('2026-12-20 19:01'))); expect(await count('vouchers')).toBe(1);
});
```

- [ ] **Step 2: Run** `npx vitest run test/guess-the-jar.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit** `git add worker && git commit -m "Guess the Jar: one locked guess, closest win at the draw, count revealed after"`

### Task 24: Guess the Jar in the browser, and the jar form

**Files:**
- Create: `play/games/guess-the-jar.js`
- Modify: `play/shell.js`, `play/end.js` (jar lines), `play.css`, `admin.html`, `admin.js`, `tools/check-play.mjs`

**Interfaces:**
- Consumes: `puzzle = { pic, min, max }`; the single try `{ g: number, m: { locked: true } }`; `end.answer.count` after the draw.
- Produces: `shareRows()` → `['🍬 I locked in my guess. Winners at 7.']` (no number); in `end.js`, for this game the entered line is `Your guess is locked in: {g}. The {prizes} closest win at {time}.` and, once drawn, `There were {count}. You were {n} away.` (or `You got it exactly!`).

Behaviour: `.g-board` is the jar photo, round, with reserved square space; `.g-tray` is a large readout and an on-page number pad (digits, back; keys at least 56px; no phone keyboard) with a **Lock in** button, disabled while empty. Pressing it asks in place: "Lock in {n}? You can't change it." with **Yes, lock it in** and **Change**. Up to four digits; a leading zero is ignored. Admin: the **Sunday's jar** section has a photo input (`accept="image/*"`, `capture="environment"`), a preview, a count field and **Save**; the page shrinks the photo with a canvas to at most 1200px on the long side and re-encodes as JPEG, lowering quality until it is 400 KB or less, before upload.

- [ ] **Step 1: Add the `jar` checks** (Sunday 2026-12-20, a jar set through the admin route): the photo has loaded and its box kept its size from first paint; pad keys at least 56px; **Lock in** disabled while empty; typing 2, 5, 0 then **Lock in** asks to confirm; **Change** returns to the pad; **Yes** shows the locked line with 250; a reload still shows it; with the clock past the draw the count and "You were N away" appear; `document.activeElement` is never an `<input>` on the play page (no keyboard); the admin form uploads a 3 MB test photo and the stored picture is 400 KB or less.
- [ ] **Step 2: Run** `node tools/check-play.mjs --only jar`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run everything**: `npx vitest run`, `node --test play/`, `node tools/check-play.mjs`. Expected: all pass. Then confirm the schedule is the spec's full lineup with `SELECT * FROM schedule` on the local database: `1 candy-code, 2 mystery-scoop, 3 explorer-hop, 4 candy-code, 5 mystery-scoop, 6 explorer-hop, 0 guess-the-jar` (migrations `0003`, `0005` and `0006` together produce it).
- [ ] **Step 5: Add to `worker/DEPLOY.md`** the two owner steps for stages 2 and 3: apply the new migrations with `--remote`, then `npx wrangler deploy`.
- [ ] **Step 6: Commit** `git add play play.css admin.html admin.js worker tools/check-play.mjs && git commit -m "Guess the Jar: number pad, lock-in, jar form for the shop owner; full weekly lineup"`. Do not push until told.
