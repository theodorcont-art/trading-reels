---
name: reel-scenes
description: Write or edit a reel's scene file (reel.js) with the trading-reels kit - kinetic type, charts, bands, arrows, pills, cards, counters - and build new one-off visuals under the style rules. Use when coding scenes, adding a component, fixing sync or layout in a reel, or when another reel skill says "build the scenes".
---

# Reel scenes

A reel is one file, `reels/<slug>/reel.js`. It lists scenes; each scene adds components; every component is a pure function of the frame number. The voice drives time: you write the words, the kit looks up when they are spoken.

`PLUGIN` below = the plugin folder (two levels above this skill's folder; it holds `engine/`, `fonts/`, `docs/`). Run commands from the user's project folder (the one that holds `reels/`).

## Before you write

1. Read `PLUGIN/reels/example-quarterly-shift/reel.js`. It is the shape to copy.
2. Read `kit-api.md` in this folder. It lists every component and option.
3. `words.json` must exist (the reel-voice skill makes it). Without it nothing can be timed.

## The file

```js
export const data = { nq: './nq-daily.json' };          // JSON files next to reel.js, loaded for you
export default (reel) => {
  const { W, T, data } = reel;                          // W = word clock, T = theme colours
  reel.scene({ id: 'hook', kind: 'type', from: 0, to: W.peek('Open the daily') - 5 }, (s) => {
    s.type({ rows: [
      { size: 36, color: T.dim, words: s.say('Most traders zoom in when') },
      { size: 70, weight: 700, ghost: true, words: s.say('price confuses them.') },
      { font: 'serif', size: 124, color: T.accent, words: s.say('Try the opposite.') },
    ] });
  });
  reel.scene({ id: 'idea', from: W.peek('Open the daily') - 2, to: W.peek('It will not') - 4, title: 'Start on the Daily Chart' }, (s) => {
    const c = s.chart({ data: data.nq, draw: { at: s.from + 6 } });
    c.band('2026-01-02', '2026-04-01', { tone: 'neutral', label: 'Slid lower', at: W.peek('From January') - 4 });
  });
  reel.endCard({ from: W.end + 40 });
};
```

## Timing: never type a timestamp

- `s.say('exact words from the script')` returns those words with their spoken frames. Use it for all on-screen type. Call it in script order: it walks forward through the voiceover.
- `W.peek('phrase')` = the frame that phrase starts. Use it for everything else. `W.peek('phrase', 2)` = second occurrence. `W.peekEnd('phrase')` = the frame its last word ends.
- `W.end` = last frame of the voice.
- The phrase must match the script word for word. A mismatch throws "is not in the voiceover" - fix the phrase, do not invent a number.
- `s.say` only walks forward. Asking for a phrase that was spoken earlier throws "was spoken before the point already reached": put the rows in script order.
- Offsets are small and relative: `W.peek('last quarter') - 6`.

Sync rule (measured on the reference):

| Animation | When |
|---|---|
| Short fade (band, label, row, marker) | starts 0-6 frames before its word |
| Long move (pill, counter, draw-on, arrow) | ends on the word: use `landOn:` or `at: W.peekEnd(x) - duration` |
| Scene change | in the pause before the sentence: `from: W.peek(first words) - 2`, previous scene `to: … - 5` |
| Title change | 10 frames before the phrase |

## Scene kinds

| kind | Use for | Captions | Title bar |
|---|---|---|---|
| `'type'` | hook, text beats, closing lines. The on-screen type IS the sentence | off | hidden |
| `'stage'` (default) | chart, card, diagram scenes | on, automatic | `title:` + `s.title(text, frame)` to swap |

Captions, the title bar, the breathing underline and the end card are automatic. Do not build them.

## Clarity rules (the viewer depends on these)

The storyboard skill has the full table. The ones that bind while coding:

- One chart per scene at full stage width. Two only when stacked on the same dates. Never side by side, never three.
- At most 9 pieces of text on screen besides the title and caption. Labels that carry meaning are 16 px or more; the number the scene is about is 60 px or more (`s.label(..., { size: 64 })`), a key phrase 40 px or more.
- A number on screen is the number being spoken, in the same rounding. Put the label's text in the words the voice uses.
- No counter that shows in-between values for a fact that is one number. Fade the final value in with `s.label` / `c.label`.
- A definition or hypothetical is a sketch: plain lines via `s.custom`, a small "sketch" tag, no candles. Give it the layout, marks and label words the real chart will use in the next scene.
- Labels the claim depends on are 22 px or more (`size: 22` on `level` / `marker` / `label`).
- The closing line of a type scene uses `ghost: true`, so it is readable before it is spoken.
- Let the data guard the script: `if (!(nqDay.h > prevHigh)) throw new Error('script: … ; the data does not agree')` for every claim the chart is meant to show.
- A card has its content when its sentence starts.
- Scene titles state the claim. Use `s.title(text, frame)` to move to the next claim while the picture stays and builds.

## Style rules (the look depends on these)

1. One new element per spoken idea. Never two things arriving together.
2. Nothing enters from off-screen. No bounce, spin, shake, flash, glow or gradient.
3. Inside a scene, old elements stay or dim to 45%. They are not removed.
4. Fades 9-16 frames. Draw-ons 22-74 frames. Use the kit defaults; do not pass durations unless a sync needs it.
5. Between events the frame is completely still.
6. Green = positive or "the answer". Red = negated or negative. Black pill = a named concept. Down candles are grey, not red.
7. Serif italic green is for the 1-4 phrases per reel that are the point. Never for a whole sentence of body text.
8. Text sizes on a 1080 canvas: lead-in 30-41, hook line 53-70 weight 700, serif punch 80-154, struck word ~140 weight 800. One line per row; shorten the phrase before shrinking below these.
9. Numbers on screen are real and match the script exactly.

## When the kit has no component for it

First check `s.label` / `c.label`: most "missing" pieces are a number or a heading beside a chart, and that is a label.

Beyond that, the reference style invents 5-15 visuals per reel (a 24-hour clock, a toggle, a mock comment box). Do the same with `s.custom(el, update)`:

```js
import { h, svg, prog, ease, lerp, mix } from '/_p/engine/runtime/core.js';
// inside a scene:
const el = h('div', { position: 'absolute', left: 300, top: 400, fontSize: 64, fontWeight: 700, text: '70%' });
s.custom(el, (f) => { el.style.opacity = prog(f, W.peek('seventy percent') - 4, 12, ease.out); });
```

Rules for custom code:
- `update(f)` only sets styles/attributes from `f`. No `Date`, `Math.random`, timers, CSS transitions, CSS animations, `<video>`, `<canvas>` or network.
- Use `prog(f, start, dur, ease.out)` for arrivals, `ease.inOut` for moves between two poses, `ease.linear` for colour.
- Stay inside the stage box `s.L.stage` and keep clear of the title (y < 110) and caption (y > 960) zones on 1:1.
- Colours from `T` only. Fonts via `var(--sans)`, `var(--serif)`, `var(--mono)`. No meaning-carrying text under 16 px. Tag purely decorative text with `el.dataset.decor = 'note'` so the audit skips it; decorative text is 13 px or more.
- A pattern from `docs/style-spec.md` section 7 is a good starting point: cards are white, radius 18-24, soft shadow, tiny mono uppercase eyebrow.

## Check your work

```
node "PLUGIN/engine/render.mjs" reels/<slug> --audit
node "PLUGIN/engine/render.mjs" reels/<slug> --sheet 30
node "PLUGIN/engine/render.mjs" reels/<slug> --scenes
```

`--audit` reports, per scene, the pieces of text on screen at once, the smallest text, the charts on screen and the numbers the voice never says. Fix every FAIL before looking at the sheet.

`--sheet 30` writes pages `out/sheet-01.jpg`, `-02`, … (9 tiles a page, one tile every 0.5 s, each stamped with frame, time and scene id). Read every page. `--scenes` prints each scene's frames; use it to render 3-5 full-size stills of the busiest moments (`--stills 480,940,1170`) and look at those too. Fix before moving on:

- text cut off or overlapping another element
- an overlay that is visible before its word, or missing after it
- a scene with nothing new for more than ~3 s
- a tile that looks empty because a scene ended early (gap between `to` and the next `from` over 8 frames)
- a scene shorter than 3.5 s, or one where more than 3 things arrive within 5 s
- an arrow or label drawn across candles

Both formats must work if the brand uses both: add `--format 9:16`. Position overlays from the chart (`c.abs`, `top:`) or `s.L`, not with fixed pixel numbers, so the vertical layout holds.
