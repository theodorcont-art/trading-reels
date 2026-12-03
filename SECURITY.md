# Security

## Reporting a problem

Use GitHub's private reporting: the **Security** tab of this repository, then **Report a vulnerability**. Please do not open a public issue for something that could put other users at risk.

## What this tool does on your machine

| Action | When | Goes where |
|---|---|---|
| Installs npm and pip packages, headless Chromium | `node engine/setup.mjs --install` only | npm registry, PyPI, Playwright's download host |
| Downloads the local voice model (~350 MB) | same command, unless `--no-voice` | one fixed GitHub release; both files are checked against a SHA-256 written in `engine/setup.mjs` |
| Fetches price candles | `python engine/data.py <ticker> …` | Yahoo Finance, through the `yfinance` package. Sends the ticker and dates, nothing else |
| Sends the script text to a paid voice service | only if you choose ElevenLabs and set `ELEVENLABS_API_KEY` | api.elevenlabs.io |
| Starts a web server | every render | 127.0.0.1 only, random port, closed when the render ends. It refuses dotfiles and any request whose Host is not that address |

Nothing else leaves your machine. There is no telemetry.

## Keys

- The only key the tool reads is `ELEVENLABS_API_KEY`, and only from the environment.
- Set it as an operating-system environment variable. Do not put it in `brand.json`, in a reel folder, in a chat, or in any file inside a project.
- `.gitignore` blocks `.env` files and common key files. Treat that as a safety net, not as permission to keep keys in the folder.

## A reel is code

`reel.js` is JavaScript and runs in a headless browser on your machine when you render. Render only reels you wrote or have read. The same goes for a `brand.json` or data file from someone else: read it first.

## Other people's material

Do not commit someone else's video, audio, transcript, logo or handle. `research/` is ignored for that reason: keep reference material there.
