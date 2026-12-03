# Style spec — measured from six reference reels

Six recent reels by one trading-education creator (not named here; nothing of theirs ships with this plugin). Examples of wording below are paraphrased patterns, not quotes.
The per-reel evidence, frame dumps and measuring tools are research notes and are not part of the plugin; paths like `analysis/…` and `tools/…` below refer to them.
Every number below was measured at 60 fps from pixels unless marked *(seen)* or *(unverified)*.
"n/6" = how many of the six reels show it.

## 0. The one-paragraph answer

It is not one template. It is a small design system (canvas, two typefaces, a 10-colour palette, a caption strip, a title bar, strict motion rules) plus **bespoke scenes written in code for each reel**. Every reel invents 5–15 new components that fit its topic (a 24-hour donut clock, a fake trading terminal, a mock comment box). What stays fixed is the grammar: one voice, one new thing at a time, each thing appearing on the word that names it, nothing flashy.

## 1. Fixed in every reel (6/6)

| Thing | Value |
|---|---|
| Canvas | 1080×1080, 60 fps, VP9 ~250–530 kbps. 52–83% of frames are fully still |
| Source | Code-rendered vector graphics. No camera footage. 1 reel embeds a screen recording inside a card |
| Voice | One calm male voice. Starts at t = 0.00 s, no intro. 191–216 words/min. −17 dBFS RMS |
| Length | 78–102 s, 271–328 words, 11–18 scenes, average scene 5–8 s |
| Sound effects | None found. All audio onsets sit on speech *(unverified by ear)* |
| Music | Soft sustained pad under the voice in all 6 (owner confirmed by ear; `tools/bed2.py` measured it in the quietest 12% of frames). Level −40 to −46 dBFS, about 25–30 dB under the voice. Drops a further 8–10 dB after ~50 s. No beat visible. Different chords per reel (G/B/A/F#/E in 2 reels, B♭/C/E♭/F in 2). 3 reels cut to digital silence for the end card; 3 let the pad run ~3 s past the voice |
| Captions | Bottom-centre, one line, y 1002–1026, 24–28 px regular sans. Phrase by phrase, 2–9 words |
| Caption swap | Sequential, not a cross-fade: old out 3–4 frames, 1–2 blank frames, new in 6–7 frames. No movement (1 reel adds a 2.5 px rise) |
| Caption rule | Hidden whenever on-screen text already carries the sentence (hooks, text beats, outro) |
| End card | "Follow @handle for more", centred, ~40 px semibold, underline under the handle only. Last ~3 s, voice silent |
| Sans typeface | Inter-like grotesque, tight tracking at large sizes *(font name unverified)* |
| Mono typeface | Tiny uppercase letter-spaced labels (~0.2 em) as card eyebrows and source lines |
| Emphasis colours | Green = positive / the answer. Red = negated / negative. Black pill = a named concept |

## 2. Fixed in most reels

| Thing | n/6 | Value |
|---|---|---|
| White background | 5 | #FFFFFF. The psychology reel is dark: radial #141825 → #030409 |
| Scene title | 5 | Top-centre, y centre ~77, bold ~30–32 px, Title Case, #0B0B0B |
| Breathing underline | 5 | Bar under the title, centred x 540, y 103–104, 2 px tall. Width oscillates 48 ↔ 72 px as a sine, period ~290 frames, never resets between scenes |
| Kinetic-type hook | 5 | Words appear with the voice. The key phrase is pre-laid in ghost grey (#DFDFDF–#E6E2EA) and inks in; other words fade in from nothing |
| Green serif-italic punch | 5 | Bold italic text serif, green #52885A, 64–170 px. Used for the 1–4 phrases per reel that are the point *(font name unverified; Source Serif 4 / Newsreader-like)* |
| Verbatim captions | 5 | 1 reel shortens and spells numbers out |
| Honest caveat near the end | 5 | One sentence that says the idea does not work every time |
| Text block left-aligned, block centred on canvas | 5 | |
| Content-growth re-pose | 5 | When a line or card is added, the existing block glides up 14–133 px in 11–18 frames, ease-in-out, no overshoot |

## 3. Varies per reel

| Thing | Seen |
|---|---|
| Scene changes | Fade out → fade in (2 reels). 1-frame hard cut then 12–30 frame fade-in (3 reels). Hard cuts only, via 3–10 blank frames (dark reel) |
| Title change | Plain cross-dissolve 14–24 frames (3). Blur-dissolve with 4 px drift, 20–25 frames (1) |
| Overshoot | Almost never. Exceptions: black pill pop to ×1.12 then back (1 reel), card re-centre with 3 px (4%) overshoot (1 reel), 1.8% emphasis pulse (1 reel) |
| Slow push-in | Text scenes and cards scale +1–6% over the scene (3 reels) |
| Strike-through | Black 6 px line on a red word (2), red 10 px bar on a green serif phrase (1), pale-red line across whole sentences (dark reel) |
| Hook visual | Source screenshot card (2), screen recording card (1), pure type (3) |
| CTA | Always the end card. Once also a mock comment box with a keyword pre-typed |

## 4. Palette

| Role | Light theme | Dark theme (1 reel) |
|---|---|---|
| Background | #FFFFFF | radial #141825 → #030409 |
| Ink | #0B0B0B – #121212 | #F9FBFF |
| Caption | #262626 – #393939 | #F2F3F7 |
| Secondary text | #626061 – #8E8E92 | #8E9397 |
| Ghost text | #DFDFDF – #E6E2EA | #272935 |
| Accent green (serif, checks) | #52885A | #6DCE87 |
| Dark green (text on pale) | #29693E – #4D7850 | – |
| Candle up | #82C08A | #6BCF87 |
| Candle down | #8E8D92 (grey, not red) | #E2505D |
| Positive band / card | #E3EFE6 – #E8F3E8 | – |
| Neutral band / card | #F0EDF3 – #F2F2F2 | card #14191F |
| Negative band / panel | #F6EAEA – #FAF2EE | – |
| Red (negated word) | #CB4452 – #CE4A56 | #DD555F |
| Red dimmed after strike | #DFA1AA – #E2A2A8 | – |
| Data red (numbers, arrows, X) | #AD484A – #BD3845 | – |
| Black pill | #121212 – #1B181B, white text | active row #21242B |

Down candles are grey on the light theme. Red is reserved for meaning, not for ordinary price movement.

## 5. Layout grid (1080 canvas)

| Zone | y range | Content |
|---|---|---|
| Title | 60–100 | title text; underline at 103–104 |
| Context | 160–180 | small grey label, left x 71 (2 reels) — otherwise mono eyebrow inside the card |
| Stage | 215–905 | chart / card / diagram. Side margins 40–55 px |
| Axis / footnote | 890–910 | 13–19 px grey |
| Caption | 1002–1026 | one line, centred x 540 |

Type scenes ignore the grid: a left-aligned text block, centred as a whole, with x start 150–260.
Type sizes: lead-in 30–38 px regular grey · hook line 58–117 px weight 800 · serif punch 64–170 px · struck word ~125 px · card row title ~26 px · card eyebrow 11–15 px mono.
Cards: white, radius ~18–24 px, soft shadow ~60 px spread at very low opacity, 1 px hairline border *(seen)*.

## 6. Motion rules

Defaults that cover ~90% of what happens:

| Move | Frames @60 | What | Easing |
|---|---|---|---|
| Word ink-in | 8–21 | colour ghost → final, or opacity 0 → 1 (+ ~4 px blur → 0 in 1 reel) | near-linear |
| Element fade-in | 9–16 | opacity, optional scale 0.94–0.96 → 1, optional 3–8 px rise | ease-out |
| Pill | 12–17 | opacity + blur-in; fill arrives ~3 frames before the text | ease-out (1 reel: ×1.12 pop) |
| Band / panel tint | 10–16 | full-rect opacity fade, never a wipe | ease-out |
| Strike / level line / arrow | 9–27 | stroke grows from start to end; arrowhead rides the tip | ease-out cubic |
| Chart draw-on | 50–72 | left → right reveal, or candle-by-candle replay | ease-out |
| Counter | 60–120 | number steps in lock with the thing it measures (arrow length, candles, markers) | follows its driver |
| Block re-pose | 11–18 | translateY when content is added | ease-in-out |
| Title swap | 14–24 | cross-dissolve in place | linear |
| Caption swap | ~10 | 3 out, 1–2 blank, 6 in | linear |
| Chart camera | 31–38 | rescale / pan / zoom between two framings | ease-in-out |
| Card zoom step | 11 | +8–9% scale, optional pan, tied to a word | ease-out |
| Scene exit | 10–20 | fade (optional 12 px drift up) or hard cut | ease-in |
| Underline breathe | 290 loop | width 48 ↔ 72 px | sine |

Hard rules:
1. Nothing enters from off-screen. Nothing spins, bounces repeatedly, shakes or flashes.
2. One new element at a time. Inside a scene, old elements stay or dim to ~45%; they are not removed.
3. Sync: a short animation lands on its word, ±6 frames. A long one (pill, counter, draw-on) is timed to END on the word. The ±6 is the limit of the measurement, not of his precision: word times came from free transcription, which is off by ~4 frames. The plugin must not sync from free transcription — it knows the script, so it uses forced alignment against the script or the voice provider's own word timestamps.
4. The named thing is the only thing moving. Everything else is still.
5. Between events the frame is completely static (52–83% of all frames).

## 7. Component catalogue (union of 6 reels)

**Type:** ghost/ink hook line · grey lead-in · green serif punch · red negated word · strike-through · bold statement · numbered question rows · closing serif line · end card.

**Chart:** line chart · candlestick (draw-on or live replay with intra-bar formation) · dashed vertical dividers · dashed level line with white-box label · open-circle marker (single, or 20-marker sweep with 2-frame stagger) · shaded band with bottom label · arrow (solid, dashed, rubber-band with end ticks) · bracket with centred label · rounded selection box around a candle · triangle + text tag · price pill · side-by-side mini charts with tinted panels · zoom inset · chart camera move · volume bars.

**Data:** stepped counter beside an arrow · donut gauge with % counter · 24-hour donut clock with segment draw-on · meter bars · big numeral readout with unit.

**Cards:** source screenshot card (with zoom/pan steps) · screen-recording card · list card (rows stagger in, active row highlight, others dim) · checklist card (check / cross rows) · numbered-step card · two-up comparison cards · news headline card · stacked info cards · mock comment box with caret · segmented toggle with sliding thumb.

**Chrome:** scene title + breathing underline · caption strip · context label · mono eyebrow · black / grey / green pills · source line.

**Dark-theme only (1 reel):** pseudo-3D tilted UI cards, fake trading terminal, ambient red/green tint, depth-of-field blur, hard-cut camera.

## 8. Script grammar

- Voice starts on frame 0. First sentence is the hook. No greeting, no "in this video".
- Hook formulas seen: authority + novelty + a number (a source just published something, and how long it is) · contradiction (the thing is **not** what people assume) · two-word imperative · stakes (the one thing worth learning) · contrarian opinion · a surprising fact with a time and a number.
- Second beat narrows it by negation or reframe (not this kind of thing, that kind of thing).
- Body: titled explainer scenes, one claim per scene, one visual per claim. Real dated examples with exact numbers.
- A turn around the middle that names what most people miss.
- A plain rule, then its consequence shown as a number.
- An honest limit near the end. Then one short closing line in serif.
- Sentences average 7–9 words. 32–40 pauses over 0.3 s per reel, longest ~0.6 s.
- Attribution verbs throughout (the source says, the source calls it, as far as can be found). No promises, no selling.
- Post caption: one question to the viewer (or an invitation to comment a keyword or save the post) + 5 hashtags.

## 9. Unverified

- **9:16 has no reference.** All six reels are 1:1. Any vertical layout is our adaptation of the zones in section 5, not something the reference does.
- Font identities (Inter, Source Serif 4, a mono) — look-alike guesses, not matched glyph by glyph.
- Whether the voice is human or synthetic.
- What the music pad sounds like (instrument, mood). Its presence, level and notes are measured; its timbre is not. Gemini listen failed (API key out of quota).
- Blur amounts on ink-ins and pills — seen, not measured.
- Dissections of 5 reels were done by Sonnet agents; their "measured" rows come from pixel tracking, their "eyeballed" rows do not. Spot-checked on one reel: breathing underline (confirmed, 47 ↔ 71 px, ~300-frame period), caption swap (confirmed).
