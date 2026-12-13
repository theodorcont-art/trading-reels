#!/usr/bin/env node
// Renders a reel folder to video (or to still frames for a storyboard).
//
//   node engine/render.mjs reels/<slug>                       full 60 fps render -> reels/<slug>/out/reel.mp4
//   node engine/render.mjs reels/<slug> --stills 0,120,480    PNG stills -> reels/<slug>/out/stills/
//   node engine/render.mjs reels/<slug> --sheet 30            contact sheet pages, one tile every 30 frames, frame number on each tile
//   node engine/render.mjs reels/<slug> --scenes              list the scenes with their frames (to pick stills)
//   node engine/render.mjs reels/<slug> --audit               what the viewer must read: text count, smallest text, charts at once
//   node engine/render.mjs reels/<slug> --range 0-1200        part of the timeline
//   A video (full or --range) needs the stills approved: python engine/review.py stills reels/<slug>. --force skips that.
//   options: --format 1:1|9:16  --words <file>  --brand <file>  --audio <file>  --out <file>  --workers 4
//
// A reel folder holds reel.js (the scenes), words.json (voice timings) and optionally audio/mix.wav.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); // the plugin: engine, fonts, brand example
const WORK = process.cwd(); // the user's project: reels/, brand/brand.json
const argv = process.argv.slice(2);
const flag = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const has = (n) => argv.includes('--' + n);
if (!argv[0] || argv[0].startsWith('--')) { console.error('usage: node engine/render.mjs <reel folder> [--stills a,b,c | --sheet N | --range a-b] [--format 1:1|9:16]'); process.exit(1); }
const reelDir = path.resolve(argv[0]);
const inside = (root, p) => !path.relative(root, p).startsWith('..') && !path.isAbsolute(path.relative(root, p));
const rel = (p) => (inside(WORK, p) ? '/_w/' + path.relative(WORK, p) : '/_p/' + path.relative(ROOT, p)).split(path.sep).join('/');
if (!inside(WORK, reelDir) && !inside(ROOT, reelDir)) { console.error('run this from the project folder that contains the reel folder'); process.exit(1); }
const pick = (...c) => c.find((p) => p && fs.existsSync(p));
const wordsFile = pick(flag('words') && path.resolve(flag('words')), path.join(reelDir, 'words.json'));
const brandFile = pick(flag('brand') && path.resolve(flag('brand')), path.join(reelDir, 'brand.json'), path.join(WORK, 'brand', 'brand.json'), path.join(ROOT, 'brand', 'brand.json'), path.join(ROOT, 'brand', 'brand.example.json'));
const audioFile = pick(flag('audio') && path.resolve(flag('audio')), path.join(reelDir, 'audio', 'mix.wav'), path.join(reelDir, 'audio', 'voice.wav'));
const outDir = path.join(reelDir, 'out');

// approval lock: a video is made only from the script and scenes the user saw (same hash as engine/review.py)
if (!['stills', 'sheet', 'scenes', 'audit', 'force'].some(has)) {
  let ok = false;
  try {
    const h = createHash('sha256');
    for (const n of ['script.txt', 'reel.js']) h.update(fs.readFileSync(path.join(reelDir, n)));
    const a = JSON.parse(fs.readFileSync(path.join(reelDir, 'approvals.json'), 'utf8')).stills;
    ok = a.approved === true && a.sha === h.digest('hex');
  } catch { /* no file, or unreadable: not approved */ }
  if (!ok) {
    console.error('stills not approved (or script.txt / reel.js changed since). Show them to the user first:\n  python engine/review.py stills <reel folder>\n(--force skips this; only when the user says to)');
    process.exit(1);
  }
}
fs.mkdirSync(outDir, { recursive: true });
// a failed build must not leave an older sheet behind to be mistaken for the new one
if (has('sheet')) for (const n of fs.readdirSync(outDir)) if (/^sheet(-9x16)?(-\d+)?\.jpg$/.test(n) || /^sheet-frames/.test(n)) fs.rmSync(path.join(outDir, n), { recursive: true, force: true });

// ---- tiny static server (ES modules cannot load from file://) ----
// Safety: listens on 127.0.0.1 only; answers only requests addressed to that exact host and port (a web page on
// another site cannot reach it through DNS rebinding); serves only the file types below; never serves dotfiles
// (.env, .git) or anything outside the project folder and the plugin folder.
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.csv': 'text/csv' };
const server = http.createServer((req, res) => {
  const deny = () => { res.writeHead(404); res.end('not found'); };
  if (req.headers.host !== `127.0.0.1:${server.address().port}`) return deny();
  let u; try { u = decodeURIComponent(req.url.split('?')[0]); } catch { return deny(); }
  const base = u.startsWith('/_w/') ? WORK : u.startsWith('/_p/') ? ROOT : null;
  const p = base && path.normalize(path.join(base, u.slice(4)));
  const mime = p && MIME[path.extname(p).toLowerCase()];
  if (!p || !mime || !inside(base, p) || path.relative(base, p).split(path.sep).some((part) => part.startsWith('.')) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return deny();
  res.writeHead(200, { 'content-type': mime, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const qs = new URLSearchParams({ reel: rel(path.join(reelDir, 'reel.js')) });
if (wordsFile) qs.set('words', rel(wordsFile));
if (brandFile) qs.set('brand', rel(brandFile));
if (flag('format')) qs.set('format', flag('format'));
const url = `http://127.0.0.1:${port}/_p/engine/runtime/index.html?${qs}`;

// grayscale text only: LCD sub-pixel antialiasing would bake colour fringes into every letter
const browser = await chromium.launch({ args: ['--disable-lcd-text', '--font-render-hinting=none', '--force-color-profile=srgb'] });
async function openPage() {
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1080 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('[page error]', e.message));
  await page.goto(url);
  await page.waitForFunction(() => window.READY, null, { timeout: 60000 });
  const info = await page.evaluate(() => window.READY);
  if (info.error) throw new Error('reel failed to build:\n' + info.error);
  await page.setViewportSize({ width: info.width, height: info.height });
  return { page, info };
}
const done = async (code = 0) => { await browser.close(); server.close(); process.exit(code); };

try {
  const first = await openPage();
  const { info } = first;
  const tag = info.width === info.height ? '' : '-9x16';
  const shot = async (page, f) => { await page.evaluate((n) => window.renderAt(n), f); return page.screenshot({ type: 'png' }); };
  const sceneOf = (f) => info.scenes.find((s) => f >= s.from && f < s.to);

  if (has('scenes')) {
    console.log(`${info.frames} frames, ${(info.frames / 60).toFixed(1)} s, voice ends at frame ${info.voiceEnd}`);
    console.log('');
    console.log('id'.padEnd(14) + 'kind'.padEnd(7) + 'from'.padStart(6) + 'to'.padStart(7) + 'sec'.padStart(7) + '  title');
    for (const s of info.scenes) console.log(String(s.id).padEnd(14) + s.kind.padEnd(7) + String(s.from).padStart(6) + String(s.to).padStart(7) + ((s.to - s.from) / 60).toFixed(1).padStart(7) + '  ' + (s.title || ''));
    console.log('');
    console.log('fullest moment of a scene is usually ~15 frames before its "to": use those for --stills');
    await done();
  }

  if (has('stills')) {
    const dir = path.join(outDir, 'stills' + tag); fs.mkdirSync(dir, { recursive: true });
    for (const f of flag('stills').split(',').map(Number)) {
      fs.writeFileSync(path.join(dir, `f${String(f).padStart(5, '0')}.png`), await shot(first.page, f));
    }
    console.log(`stills -> ${dir}  (reel is ${info.frames} frames, ${(info.frames / 60).toFixed(1)} s)`);
    await done();
  }

  if (has('audit')) { // what the viewer has to read: text count, smallest text, charts at once, numbers never spoken
    const words = wordsFile ? JSON.parse(fs.readFileSync(wordsFile, 'utf8')) : [];
    const NUMW = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12' };
    const numsIn = (t) => (String(t).match(/\d[\d,]*(?:\.\d+)?/g) || []).map((x) => x.replace(/,/g, '').replace(/\.$/, ''));
    const spoken = new Set(words.flatMap((w) => { const k = w.w.toLowerCase().replace(/[^a-z]/g, ''); return [...numsIn(w.w), ...(NUMW[k] ? [NUMW[k]] : [])]; }));
    const per = new Map();
    for (let f = 0; f < info.frames; f += 10) {
      const sc = sceneOf(f); if (!sc || sc.id === 'end') continue;
      const r = await first.page.evaluate((n) => window.auditAt(n), f);
      const infoT = r.texts.filter((t) => !t.decor);
      const s = per.get(sc.id) || { sc, maxText: 0, atText: 0, minSize: 1e9, minText: '', atSize: 0, maxCharts: 0, minChartW: 1e9, unspoken: new Set() };
      if (infoT.length > s.maxText) { s.maxText = infoT.length; s.atText = f; }
      for (const t of infoT) {
        if (t.size < s.minSize) { s.minSize = t.size; s.minText = t.text.slice(0, 28); s.atSize = f; }
        if (sc.kind !== 'type') for (const n of numsIn(t.text)) if (!spoken.has(n)) s.unspoken.add(n);
      }
      if (r.charts.length >= s.maxCharts && r.charts.length) { s.maxCharts = r.charts.length; s.minChartW = Math.min(s.minChartW, ...r.charts); }
      per.set(sc.id, s);
    }
    const res = [];
    const say = (lv, msg) => { res.push(lv); console.log(lv.padEnd(5) + ' ' + msg); };
    const minW = info.width * 0.8;
    for (const s of per.values()) {
      const id = `scene "${s.sc.id}"`, dur = (s.sc.to - s.sc.from) / 60;
      say(s.maxText <= 9 ? 'PASS' : s.maxText <= 14 ? 'WARN' : 'FAIL', `${id}: ${s.maxText} pieces of text on screen at once (frame ${s.atText}; limit 9, reference charts carry 4-9)`);
      if (s.minSize < 1e9) say(s.minSize >= 15.4 ? 'PASS' : s.minSize >= 13.5 ? 'WARN' : 'FAIL', `${id}: smallest text ${s.minSize.toFixed(1)} px ("${s.minText}", frame ${s.atSize}; limit 15.5, the smallest label in the reference)`);
      if (s.maxCharts >= 3) say('FAIL', `${id}: ${s.maxCharts} charts at once. One chart per scene; two only when stacked full width`);
      else if (s.maxCharts === 2 && s.minChartW < minW) say('WARN', `${id}: 2 charts side by side (${s.minChartW} px wide). Stack them full width or show one at a time`);
      else if (s.maxCharts === 1 && s.minChartW < info.width * 0.6) say('WARN', `${id}: the chart is ${s.minChartW} px wide (reference charts use ~89% of the width)`);
      if (s.unspoken.size > 2) say('WARN', `${id}: ${s.unspoken.size} numbers on screen that the voice never says: ${[...s.unspoken].slice(0, 8).join(', ')}. Show what is spoken, in the same rounding`);
      if (s.sc.kind !== 'type' && dur < 3.5) say('WARN', `${id}: ${dur.toFixed(1)} s long. Too short to read; merge it`);
    }
    console.log(`\naudit: ${res.filter((x) => x === 'FAIL').length} fail, ${res.filter((x) => x === 'WARN').length} warn, ${res.filter((x) => x === 'PASS').length} pass`);
    await done(res.includes('FAIL') ? 1 : 0);
  }

  let [a, b] = (flag('range') || `0-${info.frames}`).split('-').map(Number);
  b = Math.min(b, info.frames);

  if (has('sheet')) { // contact sheet in pages small enough to read; every tile carries its frame number and scene id
    const stepN = Number(flag('sheet')) || 30;
    const dir = path.join(outDir, 'sheet-frames' + tag); fs.mkdirSync(dir, { recursive: true });
    await first.page.evaluate(() => {
      const d = document.createElement('div'); d.id = '__stamp';
      d.style.cssText = 'position:fixed;left:0;top:0;z-index:99;background:#111;color:#fff;font:600 34px/1.2 Inter,sans-serif;padding:6px 14px;border-bottom-right-radius:10px';
      document.body.append(d);
    });
    let n = 0;
    for (let f = a; f < b; f += stepN) {
      await first.page.evaluate(([txt]) => { document.getElementById('__stamp').textContent = txt; }, [`f${f} · ${(f / 60).toFixed(1)}s · ${sceneOf(f)?.id ?? '-'}`]);
      fs.writeFileSync(path.join(dir, `s${String(n++).padStart(4, '0')}.png`), await shot(first.page, f));
    }
    const [cols, rows, tw] = info.width === info.height ? [3, 3, 512] : [4, 2, 384];
    const per = cols * rows, pages = Math.ceil(n / per);
    for (let p = 0; p < pages; p++) {
      const out = path.join(outDir, `sheet${tag}-${String(p + 1).padStart(2, '0')}.jpg`);
      await run('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-start_number', String(p * per), '-i', path.join(dir, 's%04d.png'), '-vf', `scale=${tw}:-1,tile=${cols}x${rows}:color=0x9a9a9a`, '-frames:v', '1', '-q:v', '3', out]);
    }
    console.log(`sheet -> ${path.join(outDir, `sheet${tag}-01.jpg`)} … -${String(pages).padStart(2, '0')}.jpg  (${pages} pages, ${n} tiles, every ${stepN} frames from ${a}; read every page; grey squares on the last page are empty slots)`);
    await done();
  }

  // ---- full render: N pages render N slices in parallel, each into its own ffmpeg ----
  const workers = Math.max(1, Math.min(Number(flag('workers') || 4), Math.ceil((b - a) / 120)));
  const out = flag('out') ? path.resolve(flag('out')) : path.join(outDir, `reel${tag}.mp4`);
  const per = Math.ceil((b - a) / workers);
  const t0 = Date.now();
  let rendered = 0, reused = 0;
  const parts = await Promise.all(Array.from({ length: workers }, async (_, w) => {
    const from = a + w * per, to = Math.min(b, from + per);
    const part = path.join(outDir, `.part${w}.mp4`);
    const { page } = w === 0 ? first : await openPage();
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-r', '60', part], { stdio: ['pipe', 'inherit', 'inherit'] });
    let buf = null;
    for (let f = from; f < to; f++) {
      const changed = await page.evaluate((n) => window.renderAt(n), f);
      if (changed || !buf) { buf = await page.screenshot({ type: 'png' }); rendered++; } else reused++;
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await new Promise((r, j) => ff.on('close', (c) => (c ? j(new Error('ffmpeg exit ' + c)) : r())));
    return part;
  }));
  const list = path.join(outDir, '.parts.txt');
  fs.writeFileSync(list, parts.map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  const mux = ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list];
  if (audioFile && !has('silent')) mux.push('-ss', String(a / 60), '-i', audioFile, '-c:a', 'aac', '-b:a', '192k', '-shortest');
  mux.push('-c:v', 'copy', '-movflags', '+faststart', out);
  await run('ffmpeg', mux);
  for (const p of [...parts, list]) fs.rmSync(p, { force: true });
  console.log(`video -> ${out}\n${b - a} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s (${rendered} drawn, ${reused} reused still frames, ${workers} workers)${audioFile && !has('silent') ? '\naudio: ' + path.relative(WORK, audioFile) : '\nno audio'}`);
  await done();
} catch (e) {
  console.error(e.message || e);
  await done(1);
}

function run(cmd, args) {
  return new Promise((res, rej) => { const p = spawn(cmd, args, { stdio: 'inherit' }); p.on('close', (c) => (c ? rej(new Error(`${cmd} exit ${c}`)) : res())); });
}
