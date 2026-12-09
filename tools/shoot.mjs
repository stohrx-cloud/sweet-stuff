// Usage: node shoot.mjs <width> <height> <outdir> [reduced]
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const require = createRequire('C:/Users/zacbe/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/');
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const [w = 1440, h = 900, outdir = 'shots', reduced = ''] = process.argv.slice(2);
const out = path.resolve(here, '..', 'screenshots', outdir);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const mobile = +w < 700;
const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: mobile ? 2 : 1, reducedMotion: reduced ? 'reduce' : 'no-preference', isMobile: mobile, hasTouch: mobile });
const page = await ctx.newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.goto('file:///' + path.resolve(here, '..', 'index.html').split(path.sep).join('/'), { waitUntil: 'load' });
await page.waitForTimeout(1200);
// build a cone so the hero shows the live thing
await page.evaluate(async () => { for (const i of [0, 1, 5]) { document.querySelectorAll('#menu .row')[i].click(); await new Promise(r => setTimeout(r, 450)); } document.getElementById('sprBtn').click(); document.getElementById('cherryBtn').click(); });
await page.waitForTimeout(1800);
await page.evaluate(() => { document.documentElement.classList.remove('smooth'); });
const total = await page.evaluate(() => document.documentElement.scrollHeight);
const step = Math.round(+h * 0.92);
let i = 0;
for (let y = 0; y < total; y += step) {
  await page.evaluate(v => window.scrollTo(0, v), y);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(out, String(i).padStart(2, '0') + '.jpg'), type: 'jpeg', quality: 80 });
  i++;
}
const info = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, h: document.documentElement.scrollHeight, say: document.getElementById('say').textContent }));
console.log(JSON.stringify(info), 'shots:', i);
if (errors.length) console.log('console:', errors.join('\n'));
await browser.close();
