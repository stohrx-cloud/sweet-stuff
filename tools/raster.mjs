// Rasterise the SVG doodles in doodles.html to transparent PNGs (400px wide), plus a contact sheet.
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
const page = await browser.newPage({ viewport: { width: 1920, height: 1200 }, deviceScaleFactor: 1 });
await page.goto('file:///' + path.join(here, 'doodles.html').replace(/\\/g, '/'));
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(here, '_sheet.png'), fullPage: true, omitBackground: false });
for (const el of await page.$$('svg.d, svg.b')) {
  const id = await el.getAttribute('id');
  await el.screenshot({ path: path.join(out, id + '.png'), omitBackground: true });
}
console.log('done');
await browser.close();
