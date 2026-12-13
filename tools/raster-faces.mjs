// Rasterise the scoop characters in faces.html to transparent PNGs in tools/png, plus a contact sheet.
// Then: python -P tools/faces_webp.py  (PNG -> assets/d/s-<id>.webp)
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const require = createRequire('C:/Users/zacbe/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/');
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'png');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1920, height: 1000 }, deviceScaleFactor: 1 });
await page.goto('file:///' + path.join(here, 'faces.html').replace(/\\/g, '/'));
await page.waitForTimeout(400);
await page.evaluate(() => { document.body.style.background = '#ffe6ec'; });
await page.screenshot({ path: path.join(here, '_faces.png'), fullPage: true });
await page.evaluate(() => { document.body.style.background = 'transparent'; });
for (const el of await page.$$('svg.f')) {
  const id = await el.getAttribute('id');
  await el.screenshot({ path: path.join(out, id + '.png'), omitBackground: true });
}
console.log('done');
await browser.close();
