---
name: reel-render
description: Render a reel to its final 60 fps video (1:1 and/or 9:16) with the voice and music mix, or render stills and contact sheets. Use when scenes are approved and the user wants the video, another format, or a re-render after an edit.
---

# Reel render

`PLUGIN` = the plugin folder. Run from the user's project folder.

| Want | Command | Output |
|---|---|---|
| Final video | `node "PLUGIN/engine/render.mjs" reels/<slug>` | `out/reel.mp4` |
| Vertical | add `--format 9:16` | `out/reel-9x16.mp4` |
| Contact sheet | add `--sheet 30` (one tile every 30 frames) | `out/sheet-01.jpg`, `-02`, … (9 tiles a page, frame number on each) |
| Scene list | add `--scenes` | printed: id, frames, seconds, title |
| Picture audit | add `--audit` | printed: text count, smallest text, charts at once, unspoken numbers, per scene |
| Stills | add `--stills 0,480,940` | `out/stills/f00480.png` |
| Part of it | add `--range 600-1500` | same file, shorter |
| No audio | add `--silent` | |

A video (full or `--range`) needs the stills approved (`python "PLUGIN/engine/review.py" stills reels/<slug>`). Stills, sheets, `--scenes` and `--audit` do not. Never add `--force` unless the user says to.

Order: voice → music mix → render. The renderer uses `audio/mix.wav` if it exists, else `audio/voice.wav`. If neither exists the video is silent: run the reel-voice skill first.

The format comes from `brand.json` unless `--format` is given. If the brand uses both, render both and look at a `--format 9:16 --sheet 30` sheet before the vertical render: the 9:16 layout is this plugin's own adaptation, so overlaps are more likely there.

Speed: about 40 frames per second of wall time; a 90 s reel takes 2-3 minutes.

If the build fails it prints the reason, most often `word clock: "…" is not in the voiceover` (a phrase in `reel.js` does not match `script.txt`; fix the phrase), `was spoken before the point already reached` (type rows out of script order) or a missing data file.

After rendering, run the reel-qa skill. Then give the user: the video path, `caption.txt`, and the QA result. Never post or upload anything.
