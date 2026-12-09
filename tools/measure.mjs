import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire('C:/Users/zacbe/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/');
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const w = +(process.argv[2] || 390);
const b = await chromium.launch({ channel: 'chrome' });
const p = await (await b.newContext({ viewport: { width: w, height: 844 }, isMobile: w < 700, hasTouch: w < 700 })).newPage();
await p.goto('file:///' + path.resolve(here, '..', 'index.html').split(path.sep).join('/'));
await p.waitForTimeout(800);
console.log(await p.evaluate(() => {
  const r = s => { const e = document.querySelector(s).getBoundingClientRect(); return [Math.round(e.top + scrollY), Math.round(e.bottom + scrollY)]; };
  const cs = getComputedStyle(document.querySelector('.scoops'));
  return JSON.stringify({ gap: cs.rowGap, h2: r('.scoops h2'), sub: r('.scoops .sub'), col: r('.cone-col'), stage: r('#stage'), menu: r('#menu') });
}));
await b.close();
