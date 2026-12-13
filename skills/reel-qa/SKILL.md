---
name: reel-qa
description: Check a rendered reel before the user sees it - measured style checks, sync, facts and a frame-by-frame look. Use after every full render, when the user says a reel "feels off", or to review a reel made earlier.
---

# Reel QA

`PLUGIN` = the plugin folder.

## 1. Measured checks

```
python "PLUGIN/engine/qa.py" reels/<slug>            # add --format 9:16 for the vertical file
```

| Line | FAIL / WARN means | Fix |
|---|---|---|
| voice pace | outside 160-220 spoken words/min (numbers counted as spoken) | re-run voice with another `--speed` |
| voice starts at 0.0 s | lead-in silence | re-run voice; the hook must hit frame 0 |
| words.json vs script.txt | script edited after voicing | re-run voice |
| banned phrase | hype or selling in the script | rewrite the sentence, re-voice |
| fully still frames | under 45% = too much motion; over 88% = scenes that do not build | remove movement / add the missing overlays |
| music level | louder than 22 dB under the voice | `music.py --under 27` |
| length | outside 60-105 s (30-60 s for a short reel) | cut or add beats in the script |

The second block of lines is the clarity check (`engine/clarity.py`):

| Line | FAIL / WARN means | Fix |
|---|---|---|
| `hook:` lines | long or vague first sentence, topic heard after 3 s, no contrast, a performance claim | rewrite the first three sentences; script, then re-voice |
| takeaway spoken by 10 s | the point comes after the proof | move the takeaway sentence to the top; script, then re-voice |
| closing lines repeat the takeaway | the reel ends on something new | make the last sentence the takeaway as an instruction |
| the term | named before it is described, said too rarely, or missing at the end | plain words first; reuse the term in the proof and the close |
| long numbers spoken | more than one exact level read aloud | speak the result ("over 5 percent below"), show the level only if needed |
| pauses | under 17 a minute, or a number with no pause after it | add `\| 0.45` after those lines, re-voice |
| announcing sentences, pronoun starts, sentences per minute | filler or a chain of "it" | cut or name the thing |

Then the picture audit:

```
node "PLUGIN/engine/render.mjs" reels/<slug> --audit
```

| Line | Limit |
|---|---|
| pieces of text on screen at once | 9 per scene |
| smallest text | 15.5 px |
| charts at once | one; two only stacked full width |
| numbers the voice never says | 2 per scene |

Fix every FAIL. Explain every WARN you leave.

## 2. Look at it

Render `--sheet 30` and read every page (`out/sheet-01.jpg`, `-02`, …; each tile shows its frame and scene), then 5 full-size stills. Also pull 3 frames from the finished `out/reel.mp4` itself (`ffmpeg -ss 12 -i out/reel.mp4 -frames:v 1 check.png`) to confirm the file matches the stills. Check, in this order:

1. **Sync** - for 6 overlays, compare the tile where it first shows with the caption under it. The overlay must be on screen by the time its word is in the caption, not a phrase earlier or later.
2. **One thing at a time** - no tile where two new elements appear versus the tile before.
3. **Legibility** - no text over candles, no label cut by the canvas edge, nothing in the title or caption zone, labels 16 px or more.
   **Muted pass** - ignore the captions: each tile's picture must make the claim of its sentence, and nothing on screen may suggest the opposite.
4. **Colour meaning** - green only for positive / the answer, red only for negated / negative, at most one black pill visible per idea.
5. **Numbers** - every number on screen equals `facts.md` and the data file. Read them digit by digit. The chart on screen is the same series (`facts.md` source column) the numbers came from.
6. **End** - closing line, then the end card with the right handle, about 3 s, silent.

## 3. The user watches it

`python "PLUGIN/engine/review.py" video reels/<slug>` opens the video with a button per sentence (add `--format 9:16` for the vertical file). Exit 2 prints the user's notes with their times: fix those, render, open it again.

## 4. Report

Tell the user: the takeaway line, PASS/WARN/FAIL counts, what you fixed, what is unverified. You cannot hear: say the audio levels are measured but the voice quality and music mood need their ears. Ask them to listen once before posting.
