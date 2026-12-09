import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire('C:/Users/zacbe/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/');
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch({ channel: 'chrome' });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('file:///' + path.resolve(here, '..', 'index.html').split(path.sep).join('/'));
await p.waitForTimeout(600);
const r = await p.evaluate(async () => {
  const fl = [...document.querySelectorAll('.fl')]; const st = document.getElementById('stage');
  for (const i of [0, 1, 2, 3]) { fl[i].click(); await new Promise(r => setTimeout(r, 700)); }
  const w = []; for (let k = 0; k < 8; k++) { w.push(Math.round(st.getBoundingClientRect().width)); await new Promise(r => setTimeout(r, 40)); }
  return { say: document.getElementById('say').textContent, scoops: document.querySelectorAll('.scoop').length, widths: w };
});
console.log(JSON.stringify(r), errs);
await b.close();
