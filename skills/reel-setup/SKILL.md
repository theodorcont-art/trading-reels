---
name: reel-setup
description: First-time setup for trading-reels - check and install the render engine's requirements and create the user's brand file (handle, format, colours, voice, music). Use when the user says "set up reels", "configure my brand", "change my handle/voice/colours", or when any reel skill finds no brand/brand.json or a failed engine check.
---

# Reel setup

`PLUGIN` = the plugin folder (two levels above this skill's folder). Work in the user's project folder: it will hold `brand/` and `reels/`.

## 1. Engine check

```
node "PLUGIN/engine/setup.mjs"
```

It changes nothing; it prints OK or MISSING per requirement. If anything is missing:

1. Tell the user exactly what will be downloaded: Playwright + Chromium ~180 MB (npm), Python packages ~60 MB (PyPI), local voice model ~350 MB (GitHub release of kokoro-onnx). Skip the voice model (`--no-voice`) if they will record themselves or use ElevenLabs.
2. Wait for a yes. Then run `node "PLUGIN/engine/setup.mjs" --install`.
3. ffmpeg, Node 18+ and Python 3.10+ are not installed for them: give the one-line install command for their system and stop until it is done.

## 2. Brand file

If `brand/brand.json` is missing, copy `PLUGIN/brand/brand.example.json` to `brand/brand.json` and fill it by asking the user. Ask everything in one round, with a recommended answer for each:

| Field | Ask | Default |
|---|---|---|
| `handle` | Handle shown on the end card | none - required |
| `name`, `niche` | Who they are and what they trade/teach, one line | none - required |
| `format` | `1:1` (feed, the reference look) or `9:16` (Shorts, TikTok, full-screen Reels) | `1:1` |
| `theme` | `light` or `dark` | `light` |
| `colors.accent` | Brand colour for emphasis. Must read on white: check contrast, darken if needed | `#52885A` |
| `voice.provider` | `kokoro` (free, local), `elevenlabs` (paid, needs `ELEVENLABS_API_KEY` in their environment), or `recording` (they record each script) | `kokoro` |
| `voice.voice` | Kokoro voice id (`am_michael`, `am_adam`, `af_heart`, `bf_emma`…) or ElevenLabs voice id | `am_michael` |
| `music.mode` | `pad` (generated, licence-free), `track` (their file, set `music.file`), `none` | `pad` |
| `script.person` | `reporter` ("he says…", reports on sources) or `first` ("I trade…") | `reporter` |
| `script.disclaimer` | A line they must say or put in the caption, or null | null |
| `script.words_min` / `words_max` | Script length. `words_max` is a ceiling (330 words is about 100 s). `words_min` is not enforced: a script that proves its one takeaway in fewer words is finished, never padded | 270 / 330 |
| `endBefore` / `endAfter` | End card wording around the handle | `Follow` / `for more` |

Only `accent`, `accentDark`, `accentPale`, `bandPos` belong in `colors` for a normal rebrand. If they give one accent colour, derive: `accentDark` = 20% darker, `accentPale` = accent at 30% over white, `bandPos` = accent at 12% over white. Leave red, greys and candles alone: red and grey carry meaning in every chart.

Fonts: Inter, Source Serif 4 and JetBrains Mono ship with the plugin. A custom font needs a `.ttf` in `PLUGIN/fonts/`, an `@font-face` in `PLUGIN/engine/runtime/index.html`, and `"fonts": {"sans": "\"Their Font\", sans-serif"}` in the brand file.

Never put an API key in `brand.json`, in a reel folder or in any file of the project, and never ask the user to paste one into the chat. Keys live in operating-system environment variables: tell the user to set `ELEVENLABS_API_KEY` themselves (Windows: `setx ELEVENLABS_API_KEY "..."` in their own terminal, then restart the app; macOS/Linux: an `export` line in their shell profile).

## 3. Prove it

Copy `PLUGIN/reels/example-quarterly-shift` (without its `out/` folder) to `reels/example-quarterly-shift` in the project, so nothing is written into the plugin folder. It doubles as a template. The example ships without its price data (downloaded data is not redistributed), so fetch it once, then render two stills and show the user one:

```
python "PLUGIN/engine/data.py" NQ=F 2025-10-01 2026-10-08 1d reels/example-quarterly-shift/nq-daily.json
node "PLUGIN/engine/render.mjs" reels/example-quarterly-shift --stills 900,1400
```

The end-card still must show their handle. Done when the check prints "All set." and that still looks right.
