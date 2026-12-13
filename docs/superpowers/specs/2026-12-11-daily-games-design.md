# Sweet Stuff daily games: design

Date: 2026-12-11. Status: written for the owner's review. Nothing is built yet.

"The shop owner" below is the owner of Sweet Stuff. "STOHRX" is the agency that builds and hosts the site.

## Update, 2026-12-12: answers received, and a front-end preview built

These answers replace anything below that disagrees with them. The sections below, and the
implementation plan, have not been rewritten yet; rewrite both before any server work starts.

- **Front end first.** A look-and-feel preview is built with no server: `play.html`, `play.css` and
  `play/`. `play/data.js` is the preset "database" and `play/server.js` stands in for the server
  (it checks moves in the browser, so the answers are in the page: not for real prizes). The page
  only calls `SS.server.today()` and `SS.server.move()`, which is the seam the real server takes.
- **Seven games, one for each day of the week**, and the line-up changed. Mystery Scoop and
  Guess the Jar are out. Candy Code (a row of 5 from 10 sweets, repeats allowed), Sweet Word
  (5-letter word), Explorer Hop (6 by 6 map, 5 hops), Meltdown (spell the treat, with a clue,
  8 misses), Twin Treats (8 pairs of the shop's candy drawings, 10 misses), Asteroid Alley (fly
  a 6 by 6 map; numbers count the hidden asteroids touching a spot; 3 shields), Mystery Shake
  (match a colour with 0 to 3 pumps of four syrups, 6 mixes; a recipe's colour shows only after
  it is mixed).
  Week: MON Candy Code, TUE Asteroid Alley, WED Sweet Word, THU Mystery Shake, FRI Twin Treats,
  SAT Explorer Hop, SUN Meltdown (the order of `rotation` in `play/data.js`).
- **Tried and dropped after the owner played them (2026-12-12):** The Heavy Gumdrop (scale
  puzzle: too hard for too little payoff), Who Took the Cherry? (yes/no questions: not fun), Odd
  Scoop Out (spot the different one: thin), and the drawn scoop characters with faces and props
  (the owner did not like the style). Their code is in commit 6e9ee86 if ever wanted.
- **How to play (2026-12-13):** every game opens with one bold goal line and three numbered
  steps (what to tap, what the game tells you back, how it ends), with the coloured marks drawn
  in the step that explains them. The steps fold away, and the page remembers that per game in
  the browser. On a wide screen the words sit beside the game, so both are on the first screen.
- **Preview bar (2026-12-13, preview only):** a bar floating at the top switches between the
  seven games and has "New puzzle", which deals a different puzzle for the game on the page so it
  can be played again and again. The real game has neither: one game and one puzzle a day.
- **Mystery Shake is weaker against cheating, by nature.** It has to show the target colour, so
  the recipe can be worked out from what the page is sent even when a server checks the moves.
  Fine for a scoop of ice cream; drop it from the rotation if prizes ever grow.
- **Prize:** one scoop of ice cream. **Default per day: 1**, until the owner sets it (from the
  dashboard later; not being built yet).
- **Draw: 3:00 pm every day.** Solving after 3:00 pm earns the stamp only.
- **Voucher: good only on the day it was won.**
- **Anyone can win.** No rollover of unclaimed scoops.
- **No staff.** The owner checks vouchers himself, so the separate staff page and PIN can go.
- **Show how many played today.** Flavours: whatever is on the site.
- **Legal research is STOHRX's job** (no lawyer step planned). Findings so far, from the Ad
  Standards code and guide (January 2026 edition): the code is mandatory, covers an advertiser's
  own website and games, and bars food advertising "primarily directed" to under-13s unless the
  food meets nutrition limits ice cream cannot meet. Relevant outs written into the guide: an
  age screen, "promotional offers not redeemable by children under 13", on-premises material, and
  brand advertising that does not picture a food product. Undecided: which of these the game uses.

## 1. Intent

Sweet Stuff's site gets a daily game: one puzzle a day, the same for everyone, done in one to three
minutes, easy enough for a child who can't read yet, and shareable. Solving it puts the player in
that day's draw for a free ice cream voucher. The shop owner decides each day how many vouchers
to give away.

Why: a reason to open the site every day, and a reason to walk into the shop. The voucher only
has value at the counter. The game is also the pitch: no other ice cream shop on Lake Shore has
one, and it is built from his own candy, his own flavours and his own space theme.

## 2. Goals, non-goals, anti-goals

Goals

- One puzzle per calendar day (Toronto time), identical for every player.
- Four games share one shell and rotate by weekday. A fifth game can be added as one server file,
  one browser file and one table row, with no change to the shell.
- The shop owner sets the number of vouchers per day. He never gives away more than that number.
- Every entered player has the same chance, whatever time of day they play.
- A voucher is a short code on the winner's screen. Counter staff check it and mark it used in a
  few seconds, on their own phone.
- No personal information is collected from players.
- Works on a 360px-wide phone, upright and sideways, in Safari 15.4 and later.
- Costs $0 a month at the traffic a neighbourhood shop will see.

Non-goals

- Accounts, logins, emails, names, leaderboards, streak rankings, push notifications.
- Skill or arcade games. The browser would report its own score, and a score can be faked.
- Sound.
- A picture share card. Sharing is text and emoji, like Wordle. A picture card can come later.
- A QR code on the voucher. The code is six characters; typing it is fast enough for launch.
- Designing the inside of the STOHRX client dashboard. Section 9 names the connection point only.

Anti-goals (these would make it a failure even if it works)

- The answer reaching the browser before the player has finished.
- The passport, the number of tries or the time of day changing anyone's odds.
- A day with no playable game.
- A player being told "you're in the draw" when they are not, or shown odds that are not true.
- A layout that jumps while the player is tapping.

## 3. Constraints

- The site is plain `index.html` + `styles.css` + `app.js`, no framework, no build step. The game
  pages stay that way: plain HTML, CSS and browser-native JavaScript modules.
- The repo is public (free GitHub Pages needs that). Nothing that predicts an answer may be
  committed: the puzzle secret, jar counts, the admin key, the staff PIN. Menu content (flavours,
  clue words, fun facts) is committed. That is safe because solving faster wins nothing: every
  solver gets one equal entry.
- Look: brand red `#98000a` on strawberry-milk pink `#ffe6ec`, Bricolage Grotesque, round shapes,
  the hand-drawn doodles in `assets/d`. Pictures are never cut off by the page edge.
- Phones first: every tap target 40px or more (44px where there is room), no sideways scroll at
  360px, a sideways layout for short screens, notch-safe margins (the site's `--m`), reduced
  motion respected, motion on transform and opacity only.
- Safari 15.4 floor: no CSS nesting, no `color-mix()`, no container-query units, no
  `Object.groupBy`. Native modules, dynamic `import()`, `svh`/`dvh`, `aspect-ratio`,
  `navigator.share` and the clipboard API are all available.
- Claude has no write access to Cloudflare. Deploying is a short list of steps the STOHRX owner
  runs by hand.
- The Worker must stay inside the free plan's 10ms of CPU per request, so no slow password
  hashing. PINs and keys are compared with HMAC and protected by rate limits.

## 4. Approaches considered

### 4.1 How "he picks N winners a day" works

Nobody knows in the morning how many people will play. Three ways to hand out N vouchers:

| | (a) Instant win, live rate | (b) Draw at closing | (c) First N solvers |
|---|---|---|---|
| How | Each solver wins on the spot with chance = vouchers left ÷ players still expected | Every solver is entered; N are drawn at a set time | The first N to solve win |
| Exactly N given | No. A wrong forecast runs out early or leaves some over | Yes (or everyone, if fewer than N entered) | Yes |
| Same chance for all | No. It depends on when you play | Yes | No. It is a race at midnight |
| What the player sees | A result at once; odds that can't be stated honestly | "10 cones, 143 explorers so far, about 1 in 14"; result at draw time | Almost always "all gone" |
| Cheating | Clear the browser, replay with the known answer, get a fresh instant ticket each time, drain the pool | Extra entries are possible, but the draw can cap winners per network and the owner sees odd days first | Bots and adults win |
| Downside | Unfair by time of day; easy to farm; first weeks have no forecast | Winners must come back to see the result | Kids never win |

**Pick: (b), the closing draw.** It is the only one that gives exactly N, gives every player the
same chance, lets the page state true odds, and puts a checkpoint between a cheater and a
voucher. Its cost is that winners must come back. For a daily game that is also the point:
tomorrow's visit opens with "Did you win yesterday?".

(c) is dropped: it rewards whoever is awake at midnight. (a) is dropped mainly because an
account-less instant win can be farmed: after one play the answer is known, and each replay from a
cleared browser is a new ticket with an instant result.

What the player sees, and when:

- Before and during play: "10 cones today" and "143 explorers in the draw so far".
- On solving: "You're in! 10 cones, 143 explorers so far. Right now that's about 1 in 14. More
  explorers can join until 7:00 pm."
- If there are more cones than explorers: "Right now there are more cones than explorers."
- After the draw: "10 cones went to 10 of 212 explorers." and, for this player, a winning ticket
  or "Not this time. New game tomorrow."
- A player who solves after the draw: "Tonight's cones are already picked. This one is for your
  stamp." The puzzle stays playable until midnight.
- A day with 0 vouchers: "No cones today. Play for your stamp."

The draw time is a setting (default 7:00 pm Toronto) and can be changed per day.

### 4.2 Where the backend lives

| | Cloudflare Worker + D1 | Existing STOHRX Supabase project |
|---|---|---|
| Cost | $0 to about 8,000 players a day, then $5/mo | $0 extra at any size |
| Shared risk | None. Its own small database | A public, kid-facing endpoint writes into the database that holds paying clients' orders |
| Local tests | `wrangler dev` and Vitest run D1 locally, about 400 MB of tooling | Needs Docker for a local Supabase; the C: drive has 16 GB free |
| Rate limits | Built-in per-IP limiter, no database writes | None built in for database calls; must be hand-made |
| Fits hosting | Yes. Section 12 recommends moving the site to Cloudflare, where the API becomes same-origin | A second origin from the page forever |
| Dashboard later | The dashboard calls the game's admin API with a key | The dashboard reads the tables directly |
| Scheduled draw | Cron Triggers, free | pg_cron, already used |

**Pick: Cloudflare Worker + D1, in STOHRX's Cloudflare account, code in `worker/` of this repo.**
The deciding points: a prospect's public game should not share a database with paying clients'
data, it can be built and tested on this machine without Docker, and it sits beside the hosting
the site should move to. The trade-off is a second small database for STOHRX to look after, and
the dashboard reaching it through an API, not a direct query. The schema is plain SQL, so a later
move into Supabase is a copy, not a rewrite.

### 4.3 Where the shop owner controls it

**Pick: a small `admin.html` page in this repo now; the STOHRX dashboard later.** The admin page is
only a face on the `/api/admin/*` routes. When Sweet Stuff becomes a dashboard client, a dashboard
module calls those same routes with a service key (section 9). Nothing is thrown away.

### 4.4 Launch size

**Pick: launch with Candy Code and Mystery Scoop.** They need no new upkeep from the shop owner:
Candy Code makes itself forever, and Mystery Scoop runs from his flavour list. Explorer Hop follows
(also self-making). Guess the Jar comes last because it needs a photo upload and a weekly job from
him. The plan builds all four, in that order, and each stage ships on its own.

Launch schedule: MON Candy Code · TUE Mystery Scoop · WED Mystery Scoop · THU Candy Code ·
FRI Mystery Scoop · SAT Candy Code · SUN Candy Code.
Full schedule (when all four are live): MON Candy Code · TUE Mystery Scoop · WED Explorer Hop ·
THU Candy Code · FRI Mystery Scoop · SAT Explorer Hop · SUN Guess the Jar.

## 5. How it fits together

```
play.html ── play/shell.js ── play/games/<id>.js      (browser: draws the board, sends guesses)
                 │
                 │  GET /api/today      POST /api/guess
                 ▼
worker/src/app.js ── src/games/<id>.js                (server: holds the answer, marks each guess)
                 │
                 ▼
                D1                                    (days, plays, vouchers, settings, content)

cron, every 5 minutes ── draw any day whose draw time has passed; prune old plays
staff.html ── /api/staff/*      admin.html ── /api/admin/*
```

The shell (browser and server together) owns everything that is the same every day: which game
is on, the player's device token, one play per device, the try counter, the entry and its odds
line, the draw, the voucher, the fun fact, the share text, the passport, the countdown and every
error message. A game owns two things only: what its board looks like, and how a guess is marked.

**A game on the server** is one module with this shape:

- `id`, `name`, `maxTries`, and optionally `revealAtDraw` (Guess the Jar keeps its answer until
  the draw).
- `make(ctx)` returns `{ pub, secret }` for a day, or `null` if it has no content for that day.
  `pub` is everything the browser may see from the first second. `secret` never leaves the server.
  `ctx.rnd` is a random source seeded from the puzzle secret and the date, so a day's puzzle is
  the same however many times it is made.
- `check(guess, pub, secret, tries)` returns `{ error }` for a guess that makes no sense, or
  `{ mark, solved }`. `mark` is what the browser may see about that try.
- `unlocked(pub, secret, tries)` returns extra public data earned so far (Mystery Scoop's clues).
- `answer(pub, secret)` is what the player is shown when they have finished.
- `rank(entries, secret, rnd)` orders the entries for the draw. The default is a shuffle. Guess
  the Jar orders by closeness.

**A game in the browser** is one module: `mount(el, ctx)` draws the board into `el`, calls
`ctx.guess(value)` when the player commits a try, and redraws from what comes back. It also
exports `shareRows(tries)` for the share text. It never decides whether a guess was right.

## 6. Data model (D1 / SQLite)

| Table | What it holds | Written by |
|---|---|---|
| `games` | `id`, `name`, `enabled` | seed, admin |
| `schedule` | `weekday` (0 = Sunday) → `game_id`, seven rows | seed, admin |
| `settings` | key → value (list below) | seed, admin |
| `days` | one row per date: the shop owner's choices, the puzzle, the totals | admin, server |
| `plays` | one row per device per day | server |
| `vouchers` | one row per prize | draw, staff, admin |
| `flavours` | Mystery Scoop's pool and clue content | seed, admin |
| `facts` | fun facts, each with a source and an approved flag | seed, admin |
| `jars` | per Sunday: the photo's id and the true count | admin |
| `pics` | uploaded pictures (jar photos, later flavour photos) as small blobs | admin |

`days` is the "daily puzzle" and the "daily settings" in one row, because both are keyed by the
date and are always read together:

- Shop owner's choices (may be set days ahead): `prizes`, `draw_time`, `game_pick` (override the
  schedule), `pick_json` (a game-specific choice, such as Thursday's flavour).
- Puzzle, written once when the day is first needed: `game_id`, `no` (this game's running number,
  shown as "Candy Code #12"), `pub_json`, `secret_json`, `fact`, `draw_at`, `net_salt`.
- Totals, kept forever: `players`, `solved`, `entries`, `winners`, `settled_at`.

`plays`: `day`, `token_hash`, `net_hash`, `tries_json` (each guess and its mark), `n`, `status`
(`open`, `solved`, `failed`), `entered` (0 or 1), `reason` (why a solved play was not entered), `started_at`,
`finished_at`. The key is
(`day`, `token_hash`), which is what makes it one play per device per day. One extra index on
(`day`, `net_hash`).

`vouchers`: `code`, `day`, `token_hash`, `status` (`won`, `used`, `void`), `expires_at`, `seen_at`,
`used_at`.

Settings and their starting values:

| Key | Start | Meaning |
|---|---|---|
| `default_prizes` | `0` | Vouchers on a day the shop owner hasn't set. 0 until he chooses |
| `draw_time` | `19:00` | Toronto time of the daily draw |
| `voucher_days` | `14` | Days a voucher stays good after its draw |
| `net_entry_cap` | `40` | Entries counted per network per day (section 8.3) |
| `net_win_cap` | `2` | Winners per network per day |
| `paused` | `0` | 1 stops all play and shows a "taking a break" message |
| `prize_text` | `One free single scoop` | Shown on the voucher and to staff |
| `prize_value` | `5` | Approximate dollar value, for the rules page |
| `staff_pin_mac` | empty | Set by the shop owner on first use of the admin page |

Kept and thrown away: `plays` rows are deleted 30 days after their day. `days` rows and their
totals are kept. Vouchers are deleted 90 days after they expire. A day's `net_salt` is erased when
its draw has run, after which the network hashes for that day can't be tied back to an address.

## 7. Server rules

Time

- The game day is the calendar date in `America/Toronto`. Only the server decides the date. The
  browser's clock is used for nothing but drawing a countdown to a time the server sent.
- A guess names the day it is for. A guess for a day that has ended is refused (`day_over`), and
  the page offers the new game.

Making the day

- The first request of a day makes that day's row: game = `game_pick`, else the schedule, else
  Candy Code. If the chosen game is disabled or its `make` returns `null` (no jar photo, no
  flavours), the day falls back to Candy Code, which needs no content. This is the "never runs
  dry" rule.
- `prizes` = the day's own value, else `default_prizes`. `draw_at` = the day's `draw_time`, else
  the setting. Two requests racing to make the same day end with one row.

Playing

- The browser makes a random 32-character device token once and keeps it in local storage. The
  server stores only a SHA-256 hash of it.
- One play per token per day. A play is created by the first guess, not by opening the page.
- Each guess is checked by the game module. The play's tries are saved on the server, so reloading
  mid-game brings back the same board with the same tries used.
- Two copies of the same guess arriving together (a double tap, two tabs) count as one try.
- A play ends when it is solved or the tries run out. The answer and the fun fact are sent only
  then (for Guess the Jar, only after the draw).
- Limits: 40 requests a minute per address on the play routes; 5 a minute on logins.

Entering the draw. A solved play is entered when all of these hold: it was solved before
`draw_at`; the day has at least 1 prize; the game is not paused; fewer than `net_entry_cap` entries
have come from the same network today. The page always tells the player truthfully whether they
are in, and why not if not.

The draw

- Runs once per day, at or just after `draw_at`: from the 5-minute cron, and also from the first
  player request after `draw_at` in case the cron is late. Both paths claim the day with one
  guarded update, so it can't run twice.
- Order the entries with the game's `rank` (a shuffle from the platform's cryptographic random
  source, unless the game ranks them). Walk the list handing out vouchers; skip an entry when its
  network already has `net_win_cap` winners; stop at N or at the end of the list.
- Fewer entries than prizes: every eligible entry wins and the rest are not given. Nothing carries
  over to the next day.
- Then write `winners` and `settled_at`, and erase `net_salt`.

The shop owner's changes

- A future day: anything can change.
- Today, before the draw: `prizes` may go up, never down, because players have been shown the
  number. The game and the draw time are locked once the day has started.
- After the draw, and past days: nothing.

## 8. Vouchers, and one play per person

### 8.1 What the winner gets

On the next visit from the same device, after the draw, the play page opens with a ticket above
the game, styled like the site's notched coupon: "You won a free scoop!", the code in large type
(for example `K7M-2QX`), "Show this at the counter", and the last day it is good. The ticket shows
every time the page opens until it is used or expires.

- Code: six characters from `23456789ABCDEFGHJKLMNPQRSTUVWXYZ` (no 0, 1, I or O), shown as
  `ABC-DEF`, made from the cryptographic random source.
- Good for `voucher_days` (14) days from the draw, through closing on the last day.
- The code is all that matters. A screenshot works, and whoever shows it first uses it.

### 8.2 At the counter

`staff.html`, on any phone: enter the staff PIN once (good for 12 hours), then type a code. The
page answers with one of:

- "Good. One free single scoop. Won Tue Dec 15, good until Dec 29." and a **Mark as used** button.
- "Already used, Dec 16 at 3:12 pm."
- "Expired on Dec 29."
- "Not a code we know."

Marking as used is one guarded update, so two phones can't both redeem the same code. Staff can't
undo; the shop owner can, from the admin page, where he can also cancel a voucher. If the staff
phone is down, the admin page's list of the day's codes can be read or printed and ticked by hand.

### 8.3 One play per person, without accounts: what is real

What is enforced:

- One play per device token per day.
- Network caps. The player's address is never stored. It is turned into a hash with a random
  salt that exists only for that day. At most `net_entry_cap` (40) entries are counted per network
  per day, and at most `net_win_cap` (2) winners. The caps are loose on purpose: everyone on the
  shop's own Wi-Fi shares one address, and so do many phones on one mobile carrier.
- Per-address request limits.

What is not, said plainly:

- Clearing site data, a private window or a second browser makes a new device and another entry.
- Hopping networks (Wi-Fi, mobile data, a VPN) gets round the network caps.
- Clearing site data also loses a voucher that hasn't been seen yet, and the passport.
- A shared screenshot can be used by someone else first.

Why this is acceptable: the cost to the shop is capped at N scoops a day whatever anyone does.
Cheating can only shift who wins, and each network can win twice a day at most. The admin page
shows the day's busiest network count, so an odd day is visible. If abuse appears, the next steps
are Cloudflare Turnstile on the first guess (a privacy change to disclose) and a "one free scoop
per person per day" line in the rules that staff can apply at the counter.

## 9. The shop owner's controls

`admin.html`, unlocked with an admin key, built for a phone:

- **Today**: the game, prizes, explorers so far, entries, the draw time; after the draw, the
  winners' codes with their state (not seen, seen, used, expired). Prizes can be raised.
- **Next 14 days**: each day's game and a stepper for its prizes. Tap a day to switch its game,
  choose a Mystery Scoop flavour, or change its draw time. Warnings sit on the days that need
  him: "Sunday's jar has no photo yet".
- **Flavours in the case**: a switch per flavour. Mystery Scoop only picks from the ones switched
  on.
- **Sunday's jar** (stage 4): take a photo, type the count.
- **Settings**: default prizes, draw time, voucher days, prize wording, staff PIN, pause.
- **Vouchers**: look up a code, cancel it, or un-use it.
- **Fun facts**: approve, hide, add.

The dashboard connection point: every admin route also accepts `Authorization: Bearer <DASH_KEY>`,
a Worker secret. A STOHRX dashboard module would call `GET /api/admin/overview` and the `PUT`
routes with it. No dashboard code is designed here.

## 10. The four games

All four: pictures first, words second, so a child who can't read can play. Marks never rely on
colour alone; each has its own shape. Finishing takes one to three minutes.

### 10.1 Candy Code (launch)

- Board: six rows of four round slots. Tray: his six candies, using the keys the site already has:
  `gummy`, `sour`, `jelly`, `lolly`, `gumball`, `cotton`.
- The hidden code is four different candies in order. A guess is four different candies; a candy
  placed in the row goes dim in the tray, and tapping a filled slot takes it back.
- Each slot is marked: **hit** (right candy, right spot: green ring, a tick), **near** (in the
  code, wrong spot: yellow ring, a two-way arrow), **miss** (not in the code: dimmed, no badge).
  Candies marked miss stay dim in the tray.
- Six tries. With no repeats and a mark per slot there are 360 codes, and most children land it
  in three or four.
- Art: six small doodle pieces. `bearRed`, `lollipop` and `cotton` exist. Three are new drawings
  in `tools/doodles.html`: a sour belt, a jelly bean, a gumball.
- Daily content: none needed. The code comes from the puzzle secret and the date.

### 10.2 Mystery Scoop (launch)

- A round window shows the clues; below it, a round photo button for each flavour on the menu.
- Clue 1, a colour swatch and two words. Each wrong guess opens the next: clue 2, the mix-ins;
  clue 3, an extreme close-up; clue 4, the photo. Wrong flavours go dim. Five tries.
- The answer is picked from the flavours the shop owner has switched on as "in the case", never
  one of the last two Mystery Scoop answers. He can also choose a date's flavour himself.
- Clue pictures are served under names that say nothing about the flavour.
- Daily content: the flavour table. Launch needs his real list (only Chocolate Peanut Butter
  Waffle and Pistachio Almond are confirmed) and, ideally, his own photos. Until then it runs on
  the eight sample flavours and stock photos, which is fine for a pitch and not for a live shop.

### 10.3 Explorer Hop (stage 3)

- A 5 × 5 grid of candy planets, drawn with existing doodles (donuts, gumdrops, cookie, planet,
  star, heart). The mix and order change daily. One of them is secretly the Sweet Stuff planet.
- Tap a planet to land the rocket there (the `rocket` doodle; no astronaut drawing exists, so
  the rocket is the player's piece). The planet shows how many hops away the Sweet Stuff planet
  is, where a hop is one step in any direction, diagonals included. The planets at exactly that
  distance glow as a ring, so the clue is a picture, not arithmetic.
- Land on it within six hops. Share shows the number of hops.
- Daily content: none needed.

### 10.4 Guess the Jar (stage 4, Sundays)

- A photo of a real jar on the counter. A large number pad (no phone keyboard), 1 to 9999. One
  guess, with a "Lock in 250?" step because it can't be changed.
- Every locked-in guess is an entry. At the draw the N closest win; ties at the cut are broken at
  random. The count is revealed after the draw: "There were 412. You were 12 away."
- Daily content: a new photo and count each week from the shop owner. The admin page warns from
  Thursday if Sunday's jar is missing. If it is still missing on Sunday, the day runs Candy Code.

### 10.5 Around every game

- **Fun fact**: one line shown at the end, from the `facts` table. Each fact carries a source and
  is shown only once approved. The builder drafts about 40 true, checkable facts (ice cream,
  candy, space); the shop owner approves them and can add his own.
- **Share**: a button that opens the phone's share sheet (or copies) a spoiler-free text:

  ```
  Sweet Stuff Candy Code #12  4/6
  🟩⬜🟨⬜
  🟩🟩⬜🟨
  🟩🟩🟩🟨
  🟩🟩🟩🟩
  stohrx-cloud.github.io/sweet-stuff/play
  ```

- **Explorer passport**: seven circles, Monday to Sunday, stamped with the day's game doodle when
  a game is played to the end, solved or not. Seven stamps earn a gold rocket sticker for that
  week. It lives only on the device and is never sent to the server, so it cannot change odds.
- **Countdown** to the next game, from a time the server sends.

## 11. Pages and layout

- `play.html` is its own page with the site's header logo, colours and type, and `play.css` on top
  of `styles.css`. `staff.html`, `admin.html` and `rules.html` are plain siblings.
- One column on an upright phone: a two-line strip (game name and number; cones and explorers),
  the board, the input tray, then the end panel. Every block has its height reserved before data
  arrives, and the end panel takes the tray's place, so nothing moves under a thumb.
- Sideways on a short screen: the board on the left, the tray and status on the right.
- At 360px the content width is 328px. Candy Code's row is four 48px slots; the tray is six 48px
  candies with 6px gaps (318px). Explorer Hop's grid is five 56px cells with 8px gaps (312px).
- Loading shows the reserved shapes, not a spinner. If the server can't be reached: "The game is
  napping. Try again in a minute." with a retry button. If local storage is blocked, the game
  still plays for this visit and says the stamp can't be saved.
- The home page gets a "Play" link in the nav and one "Play today's game" button in the Explorers
  panel, added only once the server is live.

## 12. Cost

Per player, this design makes at most 7 server calls (1 to open, up to 6 guesses; the result
rides on the last guess) and writes about 10 to 12 database rows, including the later clean-up.
The cron adds 288 calls a day.

| Players a day | Server calls | Rows written | Cloudflare Worker + D1 | Existing Supabase project | New Supabase project |
|---|---|---|---|---|---|
| 10 | ~360 | ~120 | $0 | $0 | ~$10/mo |
| 100 | ~1,000 | ~1,200 | $0 | $0 | ~$10/mo |
| 1,000 | ~7,300 | ~12,000 | $0 | $0 | ~$10/mo |
| 10,000 | ~70,000 | ~120,000 | $5/mo | $0 to $2/mo | ~$10 to $12/mo |

Checked 2026-12-11 against the providers' pricing pages:

- Workers Free: 100,000 requests a day, 10ms CPU per request. Workers Paid: $5/mo with 10 million
  requests a month included.
- D1 on the free plan: 5 million rows read and 100,000 rows written a day, 5 GB. When a daily
  limit is passed, queries fail until 00:00 UTC, which is 7 or 8 pm in Toronto. On the paid plan:
  25 billion rows read and 50 million written a month included.
- So the free plan holds to roughly 8,000 players a day, and rows written are what run out first.
  Move to Workers Paid before a steady 5,000. If STOHRX's Cloudflare account is already on
  Workers Paid, the game adds $0 at every level.
- Supabase Pro includes $10 of compute credit, which covers one Micro project; each further
  project adds about $10/mo. Edge Functions include 2 million calls a month, then $2 per million.
- Requests to static files are free and unlimited on Cloudflare (Pages or a Worker with static
  assets).

Hosting: GitHub Pages is fine for the pitch. It has a soft cap of 100 GB a month and isn't meant
for running a business. A first visit is about 1 MB, so the cap is about 3,300 first visits a
day. If Sweet Stuff signs, move the site to Cloudflare in the same account as the Worker. The API
then shares the site's address, and the repo can go private.

## 13. Privacy and legal flags

None of this is settled. Each item needs a lawyer's answer before real vouchers are given out.

1. **Advertising food to children.** Ad Standards' food and beverage code restricts advertising
   that is primarily directed at children under 13 for products that fail its nutrition
   criteria, and it covers games. It was updated in early 2026 to stress that it is mandatory.
   Ice cream and candy will not meet the criteria. A game made to appeal to kids, on a candy
   shop's site, giving away ice cream, sits inside what that code is about. Health Canada's own
   restriction was proposed in 2023 and was still pending at last check. This is the largest
   open question, and it could change who the game is pitched at (families, with a grown-up)
   or whether it carries a prize.
2. **Contest law.** A prize won partly by chance can be an illegal lottery under the Criminal
   Code unless there is a skill element and no purchase is needed. The puzzle may be the skill
   element; a lawyer must say whether it is enough, or whether a skill-testing question is needed
   when the voucher is redeemed. Guess the Jar is closest-guess, which may be treated differently
   from a random draw. The Competition Act (section 74.06) requires fair disclosure of the number
   and rough value of prizes, where they are available, and anything that affects the chance of
   winning. The design supports this: prizes are shown before play, odds are stated as depending
   on the number of entries, and a `rules.html` page holds the full rules.
3. **Minors as entrants.** Contests open to children usually need a parent's consent to enter
   or to claim. The rules may need "ask a grown-up" wording, or a grown-up at the counter.
4. **Quebec.** The site can be opened from anywhere. Quebec bans commercial advertising to
   under-13s and has had its own contest rules. The rules page will most likely limit the game to
   people who can come to the Etobicoke shop; a lawyer should word it.
5. **Privacy.** The game asks for no name, email, age or phone number. It keeps a random device
   token (hashed on the server), the guesses, and for one day a salted hash of the network
   address. Whether those count as personal information, and what the privacy text must say, is
   for the lawyer. Every item kept on the device or the server is described in words on the rules
   page, and the code and that text change together.
6. **Who can't enter.** Staff and their households are normally excluded. The rules need his
   answer.

Sources: Competition Bureau, "Promotional contests"
(https://competition-bureau.canada.ca/en/node/120); Competition Act s. 74.06
(https://laws-lois.justice.gc.ca/eng/acts/C-34/section-74.06.html); Ad Standards, food and
beverage advertising to children code
(https://adstandards.ca/resources/library/code-responsible-advertising-food-beverage-products-to-children/);
Health Canada policy update
(https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating-strategy/policy-update-restricting-food-advertising-primarily-directed-children.html).

## 14. Calls made here that the owner has not confirmed

- The draw is at a set time (7:00 pm), not at midnight. A set time makes "winners at 7" a daily
  moment; the price is a stretch each evening when play is for the stamp only.
- The live number of explorers is always shown, even when it is small.
- A failed puzzle earns the stamp but not an entry. The puzzles are tuned so nearly everyone
  solves.
- Leftover and unclaimed vouchers are not carried over.
- The rocket, not an astronaut, is the Explorer Hop piece.
- The Worker is plain JavaScript modules, not TypeScript, to match the site.
- Pictures uploaded by the shop owner are stored in D1 as small blobs (under 400 KB each), not in
  a separate storage service.

## 15. Left to the builder

- The exact look of the board, marks, ticket and passport, within section 3's rules. The shop
  owner sees previews before anything is linked from the home page.
- The wording of each fun fact and its source.
- The exact Wrangler and Vitest configuration, checked against Cloudflare's current docs.
