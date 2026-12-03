# Kit API

Source: `PLUGIN/engine/runtime/kit.js` (components) and `core.js` (math, layout, word clock). Read them when this page is not enough; they are short and commented.

## reel

| Call | Does |
|---|---|
| `reel.scene({ id, kind, from, to, title, pushIn, enter, exit, captions }, (s) => {…})` | Adds a scene. `to` defaults to the next scene's `from`. `pushIn: 0.012` = slow 1.2% zoom over the scene (type scenes). `enter`/`exit`: `'fade'` or `'cut'` |
| `reel.endCard({ from })` | "Follow @handle for more" from the brand file. Always the last scene. `from: W.end + 40` |
| `reel.W` | word clock (below) |
| `reel.T` | theme colours: `ink dim muted ghost caption accent accentDark accentPale up down bandPos bandNeutral bandNeg neg negPale negData pill hair card bg` |
| `reel.L` | layout: `W H scale stage{x0,y0,x1,y1} titleY captionY typeCenterY typeX format` |
| `reel.data` | the JSON files named in `export const data` |

## word clock `W`

| Call | Returns | Moves the cursor |
|---|---|---|
| `W.peek(phrase, nth = 1)` | frame the phrase starts | no |
| `W.peekEnd(phrase, nth = 1)` | frame its last word ends | no |
| `W.end` | last frame of the voice | no |
| `s.say(phrase, style?)` | the words with their frames, for type rows | **yes** |
| `W.at(phrase)`, `W.endOf(phrase)` | start / end frame | **yes** |
| `W.rewind()` | puts the cursor back at the start | - |

The cursor only walks forward. `s.say` finds the next occurrence after everything already said, so repeated words ("the Dow" twice) resolve in script order. A phrase that lies behind the cursor throws; it never silently takes an earlier time. For overlays use `W.peek` / `W.peekEnd`: they do not disturb the cursor.

## scene api `s`

| Call | Does |
|---|---|
| `s.say(phrase, style?)` | words of the phrase with spoken frames. `style` is copied onto each word |
| `s.type({ rows, x?, centerY?, width? })` | kinetic type block (below) |
| `s.title(text, frame)` | swap the scene title |
| `s.context(text, { x?, y?, at? })` | small grey label top-left ("NQ futures · Daily") |
| `s.chart({…})` | price chart, returns `c` (below) |
| `s.label(text, { x, y, at, size, weight, color, align, valign, sub, mono, dim })` | free text: a number beside a chart, a panel heading. `align` = which side of the text sits on `x` (`left` `center` `right`). `sub` = smaller grey second line. `mono: true` = small uppercase eyebrow. `dim: { at, to: 0.45 }` dims it later |
| `s.pill(text, { x, y, at \| landOn, tone, size, pop, anchor })` | free-standing pill. tones: `black grey green pale red`. `pop: true` = slight overshoot (at most once per reel) |
| `s.sourceCard({ title, channel, sub, badge, badgeAt, image \| candles })` | returns an element for a type row: mock video card. Pass `image:` (path next to reel.js, served as `/_w/reels/<slug>/file.png`) for a real screenshot the user owns |
| `s.counter({ x, y, value: (f) => number, at, unit, color, size, align, format })` | number locked to a driver. `x`/`y` may be functions of `f`. `format: (v) => string` for signs, decimals, percent |
| `s.listCard({ x, y, w, eyebrow, rows:[{title, sub, at, state}], at, highlight:{row, at, badge, tone} })` | white card with rows that arrive one by one. `state`: `'on'` green tick, `'no'` red cross, `'off'` empty dot. `highlight` tints one row (`tone: 'pos'` or `'neg'`) and dims the rest |
| `s.custom(el, update)` | anything else |
| `s.from`, `s.L`, `s.T`, `s.W`, `s.data`, `s.brand` | context |

`s.label`, `s.pill`, `s.counter`, `s.listCard` return a component `{ el, update }`; `.el` is the DOM element if you need to adjust it.

## type rows

`s.type({ rows: [...] })` stacks rows top to bottom, left-aligned, block centred. When a later row arrives the block glides up to stay centred.

Text row: `{ words, size, weight, color, font: 'sans'|'serif', gap, ghost, tracking, enter }`

- `ghost: true` - the row is visible from the scene start in ghost grey and each word darkens when spoken. Use for the ONE key line of a hook.
- without `ghost` - each word fades in when spoken.
- `font: 'serif'` - bold italic serif; words fade from pale green to `color`.
- `gap` - px above the row (default 10).
- Keep a hook to 3 rows (4 at most). Avoid hyphenated words in a big row: the hyphen sits wide at tight tracking ("all-time" → write "record").

Word style (second argument of `s.say`): `{ color, weight, mode: 'ink'|'fade', pale, strikeAt, dimTo, strikeColor }`

- Negated word: `s.say('daily.', { color: T.neg, pale: '#F3D3D7', strikeAt: W.peek('daily.') + 14, dimTo: T.negPale })` - arrives red, then a black line strikes it and it dims.
- Mixed line: `[...s.say('Most traders', { weight: 700, color: T.ink, mode: 'ink' }), ...s.say('zoom in when', { color: T.dim })]`

Element row: `{ el, at, gap, reserve }` - any element (e.g. `s.sourceCard(...)`). Fades and scales in at `at`. `reserve: 0.36` keeps part of its space from the start so the opening text sits above centre.

## chart

```js
const c = s.chart({
  data,                         // [{t:'2026-10-06', o,h,l,c}] from engine/data.py
  draw: { at: s.from + 6 },     // left-to-right reveal, 74 frames. Options: from, to, dur, then:[{to, at, dur}] to reveal in steps
  xTicks: [{ t: '2026-04-01', label: 'Apr' }],
  box,                          // default = s.L.stage. Pass {x0,y0,x1,y1} for side-by-side panels
  leftPad: 38, rightPad: 150,   // empty space left of the first / right of the last candle (room for labels)
  padTop: 0.24, padBottom: 0.11,
});
```

`t` is an ISO date string or a candle index. An index may lie outside the data (`-2`, `data.length + 3`) to push a band or level past the first or last candle. Prices are data values, not pixels.

| Call | Does |
|---|---|
| `c.divider(t, { at, solid })` | dashed (or solid) vertical line |
| `c.topLabels([{ from, to, label }], { at })` | period labels above the plot, with a hairline |
| `c.band(from, to, { tone: 'pos'\|'neutral'\|'neg', label, at, labelColor })` | shaded time range, label at the bottom |
| `c.arrow([t, price], [t, price], { at, dur, color, width })` | arrow that grows tail to head. Keep it off the candles: start and end beside the move, not through it |
| `c.line([t, price], [t, price], { at, dur, color, width, dash })` | straight line between two points: the line a trader rules across two highs or lows |
| `c.level(price, { from, to, at, label, labelSide, size })` | dashed horizontal level (label 16 px) |
| `c.marker(t, price, { at, label, r, size })` | open circle on a point (label 16 px) |
| `c.label(text, [t, price], { dx, dy, …s.label options })` | free text anchored to a chart point: the exact number beside a high |
| `c.pill(text, [t, price?], { landOn \| at, top, tone, dx, dy })` | pill at a time; `top: 43` = px below the top of the plot |
| `c.abs(t, price)` | `{x, y}` in canvas px, for custom elements and counters |
| `c.x(t)`, `c.y(price)` | px inside the chart svg |
| `c.on((f) => {…})` | run your own update with the chart |
| `c.layers.under`, `c.layers.over` | svg groups to append custom shapes (use `svg()` from core.js) |

Two charts that must be compared: stack them, each with its own full-width `box` (top half and bottom half of `s.L.stage`), on the same dates, and head each with `s.label`. Side-by-side panels and three charts at once fail the audit: a third of the width leaves about 2 px per candle and labels nobody can read.

A difference too small to see (a high that misses a level by a few points) needs its own picture: a second chart of the last 10-15 candles with the level drawn, or a `c.label` stating the gap. Do not rely on a tint to say it.

## What the audit counts

`render.mjs --audit` counts every visible piece of text except: the title, the caption, axis ticks, `s.context`, mono eyebrows, the mock source card, and anything you tag with `el.dataset.decor`. A type row counts as one piece. Limits: 9 pieces per scene, 15.5 px smallest, one chart (two if stacked full width), 2 numbers the voice never says.

## core.js helpers (for custom components)

`h(tag, style, children)`, `svg(tag, attrs, children)`, `prog(f, start, dur, easeFn)` → 0..1, `ease.{out,in,inOut,linear,draw,outQuad,back}`, `lerp(a,b,t)`, `mix(hexA, hexB, t)`, `px(n)`, `clamp01(x)`.

## Default durations (frames at 60 fps)

`D` in kit.js: ink 10 · fade 12 · cardIn 16 · serif 14 · strike 9 · band 12 · divider 22 · arrow 22 · pill 16 · draw 74 · titleIn 15 · sceneIn 15 · sceneOut 12 · caption out 3 / in 6 · end card 15 · underline loop 290.
