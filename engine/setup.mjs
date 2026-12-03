#!/usr/bin/env node
// Checks (and with --install, installs) what the engine needs.
//   node engine/setup.mjs            report only, changes nothing
//   node engine/setup.mjs --install  npm + Chromium (~180 MB), pip packages (~60 MB), local voice model (~350 MB)
//   add --no-voice to skip the local voice model (use your own recording or ElevenLabs instead)
// Network use: npm registry and PyPI (pinned by package-lock.json and requirements.txt), Playwright's Chromium
// download, and two model files from one fixed GitHub release, each checked against the SHA-256 below.
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const install = process.argv.includes('--install'), noVoice = process.argv.includes('--no-voice');
// Programs are started with an argument list, never through a shell, so a path with spaces or quotes cannot
// become part of a command. npm and npx are .cmd files on Windows and need a shell: they only ever get the
// fixed strings written in this file.
const exec = (cmd, args, stdio) => { try { return spawnSync(cmd, args, { cwd: ROOT, stdio, shell: false }).status === 0; } catch { return false; } };
const ok = (cmd, args) => exec(cmd, args, 'ignore');
const run = (cmd, args) => { console.log('> ' + [cmd, ...args].join(' ')); return exec(cmd, args, 'inherit'); };
const npmRun = (fixed) => { console.log('> ' + fixed); return spawnSync(fixed, { cwd: ROOT, stdio: 'inherit', shell: true }).status === 0; };
const py = ok('python', ['--version']) ? 'python' : 'python3';
const pyOk = (code) => ok(py, ['-c', code]);

// pinned Python packages: everything above the "# local voice" line is always needed, the rest only for the local voice
const reqLines = fs.readFileSync(path.join(ROOT, 'requirements.txt'), 'utf8').split(/\r?\n/);
const cut = reqLines.findIndex((l) => /^#\s*local voice/i.test(l));
const pins = (lines) => lines.map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const corePins = pins(reqLines.slice(0, cut < 0 ? undefined : cut)), voicePins = cut < 0 ? [] : pins(reqLines.slice(cut));
const pip = (specs) => run(py, ['-m', 'pip', 'install', ...specs]);

// local voice model: fixed source, fixed content
const MODEL_BASE = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/';
const MODEL_SHA256 = {
  'kokoro-v1.0.onnx': '7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5',
  'voices-v1.0.bin': 'bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d',
};
const sha256 = (file) => {
  const h = crypto.createHash('sha256'), fd = fs.openSync(file, 'r'), buf = Buffer.alloc(1 << 20);
  for (let n; (n = fs.readSync(fd, buf, 0, buf.length, null)) > 0;) h.update(buf.subarray(0, n));
  fs.closeSync(fd);
  return h.digest('hex');
};
const fetchModel = (dir, name) => {
  const out = path.join(dir, name);
  if (!run('curl', ['-L', '--fail', '--proto', '=https', '--tlsv1.2', '-o', out, MODEL_BASE + name])) return false;
  if (sha256(out) === MODEL_SHA256[name]) return true;
  fs.rmSync(out, { force: true });
  console.error(`${name}: the downloaded file does not match the expected SHA-256. It was deleted. Do not use a copy from another source.`);
  return false;
};
const models = [process.env.REELS_MODELS, path.join(ROOT, '.models'), path.join(os.homedir(), '.trading-reels', 'models')].filter(Boolean);
const findModels = () => models.find((d) => Object.keys(MODEL_SHA256).every((n) => fs.existsSync(path.join(d, n))));

const checks = [
  ['ffmpeg', () => ok('ffmpeg', ['-version']), null, 'install ffmpeg yourself (winget install Gyan.FFmpeg / brew install ffmpeg / apt install ffmpeg)'],
  ['node 18+', () => Number(process.versions.node.split('.')[0]) >= 18, null, 'install Node.js 18 or newer'],
  ['python 3.10+', () => pyOk('import sys; assert sys.version_info >= (3, 10)'), null, 'install Python 3.10 or newer'],
  ['playwright (npm)', () => fs.existsSync(path.join(ROOT, 'node_modules', 'playwright')), () => npmRun('npm ci'), null],
  ['headless Chromium', () => ok(process.execPath, ['-e', "import('playwright').then(async m=>{const b=await m.chromium.launch();await b.close()}).catch(()=>process.exit(1))"]), () => npmRun('npx playwright install chromium'), null],
  ['python: numpy opencv faster-whisper', () => pyOk('import numpy, cv2, faster_whisper'), () => pip(corePins.filter((p) => /^(numpy|opencv-python|faster-whisper)\b/i.test(p))), null],
  ['python: yfinance pandas (chart data)', () => pyOk('import yfinance, pandas'), () => pip(corePins.filter((p) => /^(yfinance|pandas)\b/i.test(p))), null],
  ...(noVoice ? [] : [
    ['python: kokoro-onnx soundfile (local voice)', () => pyOk('import kokoro_onnx, soundfile'), () => pip(voicePins), null],
    ['local voice model (~350 MB)', () => !!findModels(), () => {
      const d = path.join(os.homedir(), '.trading-reels', 'models'); fs.mkdirSync(d, { recursive: true });
      return Object.keys(MODEL_SHA256).every((n) => fetchModel(d, n));
    }, null],
  ]),
];
let missing = 0;
for (const [name, test, fix, manual] of checks) {
  let good = test();
  if (!good && install && fix) { fix(); good = test(); }
  console.log(`${good ? 'OK     ' : 'MISSING'} ${name}${!good && manual ? '  -> ' + manual : ''}`);
  if (!good) missing++;
}
console.log(missing ? `\n${missing} missing. ${install ? 'Fix the lines above by hand.' : 'Run again with --install (downloads ~600 MB) after the user agrees.'}` : '\nAll set.');
process.exit(missing ? 1 : 0);
