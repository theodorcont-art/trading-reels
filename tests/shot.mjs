// usage: node tests/shot.mjs <html file> <out.png> [width] [height]
import { chromium } from 'playwright'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [file, out, w = 1500, hgt = 1250] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +hgt } });
await p.goto(pathToFileURL(path.resolve(file)).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
const widths = await p.evaluate(() => [...document.querySelectorAll('.t')].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return Math.round(r.getBoundingClientRect().width); }));
console.log('widths:', widths.join(' ')); await p.screenshot({ path: out }); await b.close();
