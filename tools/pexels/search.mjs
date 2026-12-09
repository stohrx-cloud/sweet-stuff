import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire('C:/Users/zacbe/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/');
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const qs = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-position=-3000,-3000'] });
const p = await b.newPage();
const out = {};
for (const q of qs) {
  await p.goto('https://www.pexels.com/search/' + encodeURIComponent(q) + '/?orientation=all', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(3500);
  for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, 2500); await p.waitForTimeout(900); }
  const html = await p.content();
  const ids = [...new Set([...html.matchAll(/\/photo\/([a-z0-9-]+?)-(\d+)\//g)].map(m => m[2] + ' ' + m[1]))].slice(0, 30);
  out[q] = ids; console.log(q, ids.length);
}
fs.writeFileSync(path.join(here, 'ids.json'), JSON.stringify(out, null, 1));
await b.close();
