# trading-reels

A Claude Code plugin that makes trading explainer reels entirely from code: kinetic type, real animated charts and overlays that land on the spoken word. White canvas, one calm voice, nothing flashy.

The style was measured frame by frame (60 fps) from six reference reels. The measurements are in [docs/style-spec.md](docs/style-spec.md). The plugin ships none of the reference creator's footage, audio, scripts or branding: only the grammar (layout zones, palette roles, motion timings, script structure), rebuilt as an open kit. Wording examples in the style spec are paraphrased patterns, not quotes.

## What is inside

| Part | Path | Does |
|---|---|---|
| Director agent | [agents/reel-director.md](agents/reel-director.md) | Runs the whole pipeline, stops for approval at script, stills and paid calls |
| Skills | [skills/](skills/) | `reel` (the `/reel` entry point), `reel-setup`, `reel-script`, `reel-voice`, `reel-storyboard`, `reel-scenes`, `reel-render`, `reel-qa` |
| Render engine | [engine/render.mjs](engine/render.mjs) | HTML/SVG scenes → headless Chromium → 60 fps mp4 via ffmpeg. Stills and contact sheets too |
| Component kit | [engine/runtime/kit.js](engine/runtime/kit.js) | type blocks, charts, bands, arrows, levels, labels, pills, cards, counter, captions, title bar, end card |
| Voice | [engine/voice.py](engine/voice.py) | local AI voice (Kokoro), ElevenLabs, or your recording → word timings |
| Music | [engine/music.py](engine/music.py) | generated licence-free pad or your track, mixed under the voice |
| Chart data | [engine/data.py](engine/data.py) | real candles from Yahoo Finance or your CSV; prints monthly highs and lows, warns on contract rolls |
| Checks | [engine/qa.py](engine/qa.py), [engine/clarity.py](engine/clarity.py), `render.mjs --audit` | style (pace, stillness, levels), clarity (point first, numbers, pauses) and picture load (text count, text size, charts at once) |
| Why the clarity rules | [docs/clarity-2026-12-02.md](docs/clarity-2026-12-02.md) | a test reel that lost its viewer, measured against the reference |
| Known gaps | [docs/known-gaps-2026-12-02.md](docs/known-gaps-2026-12-02.md) | what is untested or rough |
| Example | [reels/example-quarterly-shift/](reels/example-quarterly-shift/) | a 23 s reel: script, scenes, word timings. Its price data is fetched with one command (below) |

## Requirements

Node 18+, Python 3.10+, ffmpeg. Everything else is checked and installed by:

```
node engine/setup.mjs            # report only
node engine/setup.mjs --install  # Chromium ~180 MB, Python packages ~60 MB, local voice model ~350 MB
```

## Use

Install it inside Claude Code (2.1.275 or later):

```
/plugin install trading-reels --marketplace theodorcont-art/trading-reels
```

Or clone it and start Claude Code with the folder, from your own project folder:

```
git clone https://github.com/theodorcont-art/trading-reels
claude --plugin-dir trading-reels
```

Then ask:

> Set up reels for my page.

> Make a reel about the opening range gap, from these notes: …

The director stops for you at the script, the still frames, any paid voice call and the finished video. The script, stills and video open on a local page where you leave notes and press Approve. The voice and the video are locked until you do (`--force` skips it). You give the topic; it never picks one for you.

By hand, a reel is a folder:

```
reels/my-reel/
  script.txt     "# takeaway:" line, then one sentence per line
  words.json     made by engine/voice.py
  reel.js        the scenes (see the example)
  audio/         voice.wav, mix.wav
  out/           reel.mp4, sheet-01.jpg …, stills/
```

```
python engine/review.py script reels/my-reel       # approve, or send notes
python engine/voice.py reels/my-reel
python engine/music.py reels/my-reel
node engine/render.mjs reels/my-reel --audit        # can a viewer read each scene?
node engine/render.mjs reels/my-reel --sheet 30     # out/sheet-01.jpg, -02, …
python engine/review.py stills reels/my-reel
node engine/render.mjs reels/my-reel
python engine/review.py video reels/my-reel
python engine/qa.py reels/my-reel
```

## Try the example

The example reel ships without its price file: downloaded market data is not redistributed here. Fetch it once (free, no key), then render:

```
python engine/data.py NQ=F 2025-10-01 2026-10-08 1d reels/example-quarterly-shift/nq-daily.json
node engine/render.mjs reels/example-quarterly-shift --stills 225,1015
node engine/render.mjs reels/example-quarterly-shift --force   # the example skips the approval lock
```

The example has word timings but no audio, so the video is silent until you run `engine/voice.py --force` and `engine/music.py` on it.

## How it stays in sync

Scenes never contain timestamps. `s.say('Try the opposite.')` and `W.peek('quarterly shift')` read the spoken time of those words from `words.json`. Change the voice and every animation moves with it.

## Formats

`1:1` (1080×1080) is the measured reference layout. `9:16` (1080×1920) is this plugin's own adaptation; no reference exists for it.

## What it downloads, and what leaves your machine

| What | When | Cost |
|---|---|---|
| npm and pip packages, headless Chromium | `setup.mjs --install` only. Versions are pinned in `package-lock.json` and `requirements.txt` | free |
| Local voice model, ~350 MB | same command (skip with `--no-voice`). One fixed GitHub release, checked against a SHA-256. Saved to `.trading-reels/models` in your home folder | free |
| Price candles from Yahoo Finance | each `engine/data.py <ticker> …` call. Sends the ticker and dates only | free, no key |
| Your script text to ElevenLabs | only if you pick that voice and set `ELEVENLABS_API_KEY` | **paid** |

Nothing else is sent anywhere. No telemetry. Rendering runs a web server on 127.0.0.1 only, for the length of the render.

**Keys.** `ELEVENLABS_API_KEY` is read from the environment and nowhere else. Never put a key in `brand.json`, a reel folder, a chat or a commit.

**A reel is code.** `reel.js` runs in a headless browser on your machine. Render only reels you wrote or have read.

**Chart data.** `engine/data.py` uses the `yfinance` package. Yahoo's terms allow personal use and do not allow redistributing the data, so fetched files are in `.gitignore`: do not commit them to a public repository. Your own broker export works too (`--csv`).

More in [SECURITY.md](SECURITY.md).

## Your own content

- You bring the topic and the facts. Every number a reel says should be checked against the data file its chart draws.
- Do not put another creator's footage, audio, logo, handle or sentences in a reel. Keep reference material in `research/` (ignored by git).
- A reel explains an idea. It should not promise profit or quote a win rate.

## Contributing

Issues and pull requests are welcome. Before a pull request: `node engine/render.mjs tests/kit-check --stills 430,1030` still renders, no key, price file, voice recording or third-party material is in the diff, and new behaviour is described in the skill that uses it.

## Licence

Code: GNU General Public License v3.0 (GPL-3.0-only), see [LICENSE](LICENSE). You may use, change and share it. If you share a changed version, you must share its source under the same licence. Copyright (C) 2026 trading-reels contributors. The reels you make with it are yours: the licence covers the tool, not your videos. Fonts in `fonts/` (Inter, Source Serif 4, JetBrains Mono, Newsreader): SIL Open Font License, texts included. The local voice model (Kokoro, Apache-2.0) is downloaded at setup, not bundled.

Nothing here is financial advice, and the plugin is not affiliated with any trader or educator whose concepts a reel may explain.

Third-party pieces: Playwright (Apache-2.0) is installed from npm; numpy, opencv-python, faster-whisper, yfinance, pandas, kokoro-onnx and soundfile are installed from PyPI under their own licences. None of them is bundled in this repository.
