// Plays every daily game to a win and to a loss in a real browser, at phone sizes, and reports problems.
// node tools/check-play.mjs [outDir] [chrome|webkit]
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const require = createRequire('C:/Users/zacbe/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/');
const { chromium, webkit } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] || path.resolve(here, '..', 'screenshots', 'play');
const engine = process.argv[3] || 'chrome';
fs.mkdirSync(out, { recursive: true });
const url = 'file:///' + path.resolve(here, '..', 'play.html').split(path.sep).join('/');
const SIZES = [[360, 740], [390, 844], [430, 932], [844, 390], [1280, 800]];
const GAMES = ['code', 'word', 'hop', 'melt', 'twin', 'alley', 'shake'];
const wkPath = 'C:/Users/zacbe/AppData/Local/ms-playwright/webkit-2391/Playwright.exe';
const b = engine === 'webkit' ? await webkit.launch(fs.existsSync(wkPath) ? { executablePath: wkPath } : {}) : await chromium.launch({ channel: 'chrome' });
const problems = [];
const note = (where, what) => { problems.push(where + ': ' + what); };

async function audit(p, where) {
  const r = await p.evaluate(() => {
    const vw = document.documentElement.clientWidth, bad = [];
    if (document.documentElement.scrollWidth > vw + 1) bad.push('sideways scroll ' + document.documentElement.scrollWidth + ' > ' + vw);
    document.querySelectorAll('button, a, summary').forEach(e => {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const isKey = e.classList.contains('key');
      if (r.height < 39.5 || (!isKey && r.width < 39.5)) bad.push('small tap ' + (e.className || e.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
      if (r.left < -1 || r.right > vw + 1) bad.push('off the edge ' + (e.className || e.tagName));
    });
    document.querySelectorAll('.board, .pad, .end, .ticket, .week').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > vw + 1)) bad.push('cut by the edge .' + e.className); });
    return [...new Set(bad)];
  });
  r.forEach(x => note(where, x));
}
const pick = async (p, id) => { if (await p.locator(`[data-game="${id}"]`).isVisible()) await p.click(`[data-game="${id}"]`); else await p.selectOption('#pvPick', id); await p.waitForTimeout(250); }; // buttons on a wide screen, a list on a narrow one
const fresh = p => p.click('#pvReset').then(() => p.waitForTimeout(250));
const peek = p => p.evaluate(() => SS.server._peek());
// set the Mystery Shake pumps to a recipe
async function setShake(p, want) {
  for (let i = 0; i < want.length; i++) {
    let now = Number(await p.locator(`.syrup[data-s="${i}"] .sy-n`).textContent());
    for (; now < want[i]; now++) await p.click(`.syrup[data-s="${i}"] .plus`);
    for (; now > want[i]; now--) await p.click(`.syrup[data-s="${i}"] .minus`);
  }
}
const moves = { // [win, lose]
  code: [async p => { const a = await peek(p); const names = await p.evaluate(() => Object.fromEntries(SS.data.code.sweets.map(s => [s.id, s.name]))); for (const id of a) await p.click(`.sweet[aria-label="Add ${names[id]}"]`); await p.click('.acts .btn:not(.btn-pale)'); await p.waitForTimeout(1500); },
    async p => { const a = await peek(p); const names = await p.evaluate(() => Object.fromEntries(SS.data.code.sweets.map(s => [s.id, s.name]))); const wrong = a.slice(); wrong[0] = Object.keys(names).find(i => i !== a[0]); for (let t = 0; t < 6; t++) { for (const id of wrong) await p.click(`.sweet[aria-label="Add ${names[id]}"]`); await p.click('.acts .btn:not(.btn-pale)'); await p.waitForTimeout(900); } await p.waitForTimeout(700); }],
  word: [async p => { const a = await peek(p); for (const w of ['CANDY' === a ? 'FUDGE' : 'CANDY', a]) { for (const c of w) await p.click(`.key:text-is("${c}")`); await p.keyboard.press('Enter'); await p.waitForTimeout(1000); } /* Enter right after tapping a letter must check the word */ if ((await p.locator('.slot.hit, .slot.near, .slot.miss').count()) !== 10) note('word', 'Enter did not check the word'); await p.waitForTimeout(700); },
    async p => { const a = await peek(p); const w = a === 'TAFFY' ? 'SWIRL' : 'TAFFY'; for (let t = 0; t < 6; t++) { for (const c of w) await p.click(`.key:text-is("${c}")`); await p.click('.acts .btn:not(.btn-pale)'); await p.waitForTimeout(900); } await p.waitForTimeout(700); }],
  hop: [async p => { const a = await peek(p); const far = [(a.x + 3) % 6, (a.y + 2) % 6]; await p.locator('.cell').nth(far[1] * 6 + far[0]).click(); await p.waitForTimeout(700); await p.locator('.cell').nth(a.y * 6 + a.x).click(); await p.waitForTimeout(1500); },
    async p => { const a = await peek(p); let n = 0; for (let i = 0; i < 36 && n < 5; i += 5) { if (i === a.y * 6 + a.x) continue; await p.locator('.cell').nth(i).click(); await p.waitForTimeout(600); n++; } await p.waitForTimeout(900); }],
  melt: [async p => { const a = await peek(p); for (const c of new Set(a.replace(/[^A-Z]/g, ''))) { await p.click(`.key:text-is("${c}")`); await p.waitForTimeout(160); } await p.waitForTimeout(1200); },
    async p => { const a = await peek(p); let n = 0; const max = await p.evaluate(() => SS.data.melt.misses); for (const c of 'QZXJVKWYBFGHPU') { if (a.includes(c) || n >= max) continue; await p.click(`.key:text-is("${c}")`); await p.waitForTimeout(200); n++; } await p.waitForTimeout(1300); }],
  twin: [async p => { const a = await peek(p); const seen = {}; a.forEach((f, i) => { (seen[f] = seen[f] || []).push(i); }); for (const f in seen) for (const i of seen[f]) { await p.locator('.card').nth(i).click(); await p.waitForTimeout(220); } await p.waitForTimeout(1300); },
    async p => { const a = await peek(p); const j = a.findIndex(f => f !== a[0]); for (let t = 0; t < 10; t++) { await p.locator('.card').nth(0).click(); await p.waitForTimeout(200); await p.locator('.card').nth(j).click(); await p.waitForTimeout(1350); } await p.waitForTimeout(900); }],
  alley: [async p => { const plan = await p.evaluate(async () => { const s = await SS.server.today(), o = s.open, rocks = SS.server._peek(), R = (x, y) => rocks.some(r => r.x === x && r.y === y); const key = c => c.x + ',' + c.y, from = {}, todo = [o.start]; from[key(o.start)] = null; while (todo.length) { const c = todo.shift(); if (c.x === o.goal.x && c.y === o.goal.y) break; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = { x: c.x + dx, y: c.y + dy }; if (n.x < 0 || n.y < 0 || n.x >= o.w || n.y >= o.h || key(n) in from || R(n.x, n.y)) continue; from[key(n)] = c; todo.push(n); } } const path = []; for (let c = o.goal; c && from[key(c)]; c = from[key(c)]) path.unshift(c.y * o.w + c.x); return path; }); for (const i of plan) { await p.locator('.cell').nth(i).click(); await p.waitForTimeout(450); } await p.waitForTimeout(1100); },
    async p => { const plan = await p.evaluate(async () => { const s = await SS.server.today(), o = s.open, rocks = SS.server._peek(), R = (x, y) => rocks.some(r => r.x === x && r.y === y), key = c => c.x + ',' + c.y; let pos = o.start; const out = [], hit = {}; while (Object.keys(hit).length < 3) { /* walk to the nearest clear spot that touches an asteroid not yet bumped, then bump it */ const from = {}, todo = [pos]; from[key(pos)] = null; let found = null, rock = null; while (todo.length && !found) { const c = todo.shift(); for (let dy = -1; dy <= 1 && !found; dy++) for (let dx = -1; dx <= 1; dx++) { const n = { x: c.x + dx, y: c.y + dy }; if (n.x < 0 || n.y < 0 || n.x >= o.w || n.y >= o.h) continue; if (R(n.x, n.y)) { if (!hit[key(n)]) { found = c; rock = n; break; } continue; } if (key(n) in from || (n.x === o.goal.x && n.y === o.goal.y)) continue; from[key(n)] = c; todo.push(n); } } if (!found) break; const path = []; for (let c = found; c && from[key(c)]; c = from[key(c)]) path.unshift(c.y * o.w + c.x); out.push(...path, rock.y * o.w + rock.x); hit[key(rock)] = 1; pos = found; } return out; }); for (const i of plan) { await p.locator('.cell').nth(i).click(); await p.waitForTimeout(450); } await p.waitForTimeout(1100); }],
  shake: [async p => { const a = await peek(p); const first = a.map((v, i) => (i === 0 ? (v === 1 ? 2 : 1) : 0)); await setShake(p, first); const before = await p.locator('.cup.mine').evaluate(e => getComputedStyle(e).backgroundColor); await p.click('.syrup[data-s="1"] .plus'); const after = await p.locator('.cup.mine').evaluate(e => getComputedStyle(e).backgroundColor); if (before !== after) note('shake', 'your cup changed colour before mixing'); await setShake(p, first); await p.click('.g-shake .btn.wide'); await p.waitForTimeout(500); if (!(await p.locator('.g-shake .btn.wide').isDisabled())) note('shake', 'the same mix can be made twice'); await setShake(p, a); await p.click('.g-shake .btn.wide'); await p.waitForTimeout(1300); },
    async p => { const a = await peek(p); const tries = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1], [1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 1, 1]].filter(q => q.some((v, i) => v !== a[i])).slice(0, 6); for (const q of tries) { await setShake(p, q); await p.click('.g-shake .btn.wide'); await p.waitForTimeout(350); } await p.waitForTimeout(1200); }]
};

for (const [w, h] of SIZES) {
  const phone = w < 900;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: phone && engine !== 'webkit' ? true : undefined, hasTouch: phone, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.on('pageerror', e => note(w + 'x' + h, 'page error: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') note(w + 'x' + h, 'console: ' + m.text()); });
  await p.goto(url); await p.waitForTimeout(700);
  for (const g of GAMES) {
    const tag = `${engine}-${w}x${h}-${g}`;
    await p.click('[data-phase="open"]'); await pick(p, g); await fresh(p);
    await audit(p, tag + ' start');
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(120);
    await p.screenshot({ path: path.join(out, tag + '-0-start.png') });
    await moves[g][0](p);
    if (!(await p.evaluate(() => !document.getElementById('end').hidden && /draw/.test(document.getElementById('end').textContent)))) note(tag, 'win did not end in a draw entry');
    await audit(p, tag + ' won');
    await p.evaluate(() => document.getElementById('stage').scrollIntoView());
    await p.screenshot({ path: path.join(out, tag + '-1-solved.png') });
    await p.reload(); await p.waitForTimeout(500);
    if (await p.evaluate(() => document.getElementById('end').hidden)) note(tag, 'a finished game came back unfinished after reload');
    await fresh(p);
    await moves[g][1](p);
    if (!(await p.evaluate(() => !document.getElementById('end').hidden && /No draw entry/.test(document.getElementById('end').textContent)))) note(tag, 'loss did not end properly');
    await audit(p, tag + ' lost');
    await p.evaluate(() => document.getElementById('stage').scrollIntoView());
    await p.screenshot({ path: path.join(out, tag + '-2-failed.png') });
  }
  // "New puzzle" in the floating bar: a different puzzle each time, and a clean board
  for (const g of GAMES) {
    await pick(p, g);
    const seen = [JSON.stringify(await peek(p))];
    for (let i = 0; i < 2; i++) { await p.click('#pvNew'); await p.waitForTimeout(300); seen.push(JSON.stringify(await peek(p))); }
    if (seen[0] === seen[1] || seen[1] === seen[2]) note(`${engine}-${w}x${h}-${g}`, 'New puzzle gave the same puzzle again');
    if (!(await p.evaluate(() => document.getElementById('end').hidden))) note(`${engine}-${w}x${h}-${g}`, 'New puzzle left the old game on the page');
  }
  // folding "How to play" away is remembered for that game
  await pick(p, 'code'); await p.click('.howto summary'); await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(500);
  if (await p.evaluate(() => document.getElementById('howto').open)) note(w + 'x' + h, 'How to play opened again after it was folded');
  await p.click('.howto summary');
  // the draw: ticket, and not this time
  await pick(p, 'code'); await fresh(p); await moves.code[0](p);
  for (const ph of ['won', 'lost', 'late']) {
    await p.click(`[data-phase="${ph}"]`); await p.waitForTimeout(500);
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(150);
    await audit(p, `${engine}-${w}x${h} ${ph}`);
    await p.screenshot({ path: path.join(out, `${engine}-${w}x${h}-draw-${ph}.png`) });
  }
  await p.click('#pvWeek'); await p.waitForTimeout(300);
  await p.locator('.passport').scrollIntoViewIfNeeded();
  await p.screenshot({ path: path.join(out, `${engine}-${w}x${h}-passport.png`) });
  await p.click('[data-phase="open"]'); await p.click('#pvWeek'); await fresh(p);
  await ctx.close();
}
await b.close();
console.log(problems.length ? problems.join('\n') : 'no problems');
