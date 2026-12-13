---
name: reel-storyboard
description: Turn an approved reel script into a scene-by-scene visual plan a viewer can follow on one watch, fetch the real chart data, build the scenes and show the user still frames for approval before the full render. Use after the script and voice exist, or when the user asks "what will the reel look like" or wants to change what a scene shows.
---

# Reel storyboard

Needs: `reels/<slug>/script.txt` (approved, with its `# takeaway:` line) and `words.json` (reel-voice skill; use the free local voice for the draft even if the final voice is paid). `PLUGIN` = the plugin folder (two levels above this skill's folder).

## 1. Beat table

Write `reels/<slug>/storyboard.md`: one row per sentence.

| # | Sentence | Scene / title | The ONE thing that appears | Where the eye goes |
|---|---|---|---|---|

Fill the last column for every row. If you cannot say where the eye goes, the picture is not clear yet.

## 2. Picture rules

The viewer has one pass and a phone screen. These limits come from the reference reels and from a test reel that three viewers could not follow (`PLUGIN/docs/clarity-2026-12-02.md`).

| Rule | Limit |
|---|---|
| Claims per scene | one. A title change inside a scene starts a new claim. 6 s or more per claim |
| Scenes | 10-14 in a 90 s reel, 5-7 in a 35-60 s reel. None under 3.5 s |
| Charts on screen | one, using the full stage width. Two only when stacked one above the other on the same dates, to show that they disagree. Never side by side, never three |
| Pieces of text on screen (title and caption not counted) | at most 9. Reference chart scenes carry 4-9 |
| Text size | labels the claim depends on 22 px or more ("August high", "New high, not confirmed"); other labels 16 px or more; the number the scene is about 60 px or more, a key phrase 40 px or more. Axis ticks and the grey context line may be smaller. If a label does not fit, delete it |
| Sketch, then proof | the sketch and the real chart share one picture and one set of words: same layout, same marks (a dashed "previous high" line), same labels ("New high" / "No new high"). A sketch drawn one way and a chart marked another way makes the viewer learn the idea twice |
| A line a claim refers to | is on screen before the claim ("No new high" needs the August-high line already drawn) |
| The result scene | keeps the mark that ties it to the claim (the high that was not confirmed, with its label). A fall with no link to the claim is just a fall |
| Titles and terms | land with the spoken word, never seconds before it. No pill or badge that repeats the title |
| Big numbers | one per scene, and at most one big red and one big green in the whole reel |
| The close | says what to do. Its last line is on screen in grey from the first frame of the scene (`ghost: true`) and lights up as it is spoken, so it can be read for the whole scene. Action lines 40 px or more |
| Numbers on screen | the number being spoken, in the same rounding ("over 5% below" when the voice says "more than 5 percent below"). At most 2 numbers per scene that the voice never says, and none the claim depends on |
| One fact, one number | the same value in every scene. No counter that shows in-between values unless it is locked to something moving |
| The same chart twice | extend or re-mark the chart that is already there. Do not redraw it at a new scale in a new scene |
| A hypothetical or a definition | draw it as a sketch (plain lines, no candles, no real prices) with a small "sketch" tag. Never dress an example up as data |
| Cards and lists | have their content on screen when their sentence starts. No empty card |
| Where to look | the thing being spoken about is the newest or the brightest thing on screen; older elements dim |
| Scene titles | state the claim and carry the term ("The Dow Did Not", "That Is SMT Divergence"), not a topic label ("Check All Three") |
| Colour | one meaning per colour for the whole reel. Green = the thing that confirmed or rose; red = the thing that failed or was negated. Do not use red for "failed" in one scene and "fell" in the next without a word saying so |
| Small differences | a miss of a few points is invisible on a full chart. Give it a close-up of the last 10-15 candles, or leave it out |
| Type scenes | hook and close only (2-3 per reel) |

Prefer a real chart whenever the sentence is about price. Use a card for a list or a rule. Invent a one-off visual when the idea has a natural picture (two lines that disagree, a 24-hour clock, a toggle).

## 3. Data

For each chart, fetch real candles and save them next to `reel.js`:

```
python "PLUGIN/engine/data.py" NQ=F 2025-10-01 2026-10-08 1d reels/<slug>/nq-daily.json
python "PLUGIN/engine/data.py" --stats reels/<slug>/nq-daily.json 2026-10-06
```

| Series | Ticker | Use for |
|---|---|---|
| Continuous futures | `NQ=F` `ES=F` `YM=F` `MNQ=F` | one move inside one quarter; long context where exact levels are not compared |
| One contract month | `NQZ26.CME` `ESZ26.CME` `YMZ26.CBT` (month letters H M U Z) | comparing levels months apart. Expired contracts return nothing |
| Cash index / stock | `^NDX` `^GSPC` `^DJI` `AAPL` | the second opinion |

Limits: daily unlimited, 1-hour ~2 years, 5-minute ~60 days, 1-minute ~7 days. Outside those, ask the user for a CSV export (`--csv file.csv out.json`).

Checks before any scene is built:
1. Every number in `script.txt` equals the `--stats` output for the file the chart draws. A mismatch is a script error: stop and tell the user.
2. The tool prints `ROLL WARNING` when a continuous series crosses a quarterly roll. Then follow the two-series rule in the reel-script skill. The reel must draw the same series the script's numbers came from.
3. The tool prints `WARNING … flat candle(s)` for thin data. Start the chart after them.

Never draw an invented price series as if it were real.

## 4. Build

Use the reel-scenes skill to write `reels/<slug>/reel.js` from the beat table.

## 5. Check, then stills

```
node "PLUGIN/engine/render.mjs" reels/<slug> --audit
node "PLUGIN/engine/render.mjs" reels/<slug> --sheet 30
node "PLUGIN/engine/render.mjs" reels/<slug> --scenes
```

- `--audit` counts, per scene, the pieces of text on screen at once, the smallest text, the charts on screen and the numbers the voice never says. Fix every FAIL and every WARN you cannot defend.
- `--sheet` writes pages `out/sheet-01.jpg`, `-02`, … of 9 tiles, each stamped with frame, time and scene id. Read every page. Then do the muted pass: cover the captions in your mind and ask, tile by tile, "what does this picture claim?" If the answer is not the sentence being spoken, fix the picture.
- `--scenes` lists each scene's frames: render one full-size still per scene near its end (`--stills f1,f2,…`).

## Checkpoint (always)

Open the review page: `python "PLUGIN/engine/review.py" stills reels/<slug>` (it shows the stills and sheet pages, and waits). Exit 0 is approval; exit 2 prints their notes. `render.mjs` refuses to make a video without this approval, and again after any change to `script.txt` or `reel.js`. Stills take seconds; a full render takes about a minute per 40 s of video.
