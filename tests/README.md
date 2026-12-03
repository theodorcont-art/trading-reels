# Tests

## What is tested, and what is not in the repository

Two test sets were run while building the kit and are kept out of the repository:

- **Fidelity against the reference.** A short stretch of one reference reel was rebuilt with the kit and measured with the same pixel tools used to study the original (`bands.py`, `compare.py`). It needs the reference's frames and voice timings, which are someone else's material and are never published. Results on 2026-12-02: title underline width matched within 1 px over 480 frames, text rows within 3-4 px, scene exits ended on the same frame, caption swap matched (3 frames out, 1 blank, 6 in).
- **Cold test and clarity remake.** A fresh agent made a reel from the plugin files alone, a viewer got lost in it, and it was rebuilt under the clarity rules. What changed in the plugin is in `docs/clarity-2026-12-02.md` and `docs/known-gaps-2026-12-02.md`. The reels themselves depend on downloaded price data and stay local.

`bands.py`, `compare.py`, `shot.mjs` and `fonttest.html` are the measuring tools. They take your own frame dumps as arguments and contain no third-party material.

## kit-check

Exercises what the example reel does not use: `s.label`, `c.label`, `c.level`, `c.marker`, `s.counter` with `format`, three panels with `leftPad`, `s.listCard` with all three row states and a negative highlight. Rendered as stills in 1:1, 9:16 and the dark theme (`--brand tests/kit-check/dark.json`) and looked at: nothing overlaps or clips.

It uses the example reel's script, word timings and price file. Copy the price file first (see the README, "Try the example"):

```
cp reels/example-quarterly-shift/nq-daily.json tests/kit-check/nq-daily.json
node engine/render.mjs tests/kit-check --stills 430,1030
node engine/render.mjs tests/kit-check --stills 430,1030 --format 9:16
node engine/render.mjs tests/kit-check --stills 430,1030 --brand tests/kit-check/dark.json
```

## Plugin manifest

`claude plugin validate .` (Claude Code 2.1.332): valid, provides 7 skills and 1 agent. Warnings: no author, no icon.
