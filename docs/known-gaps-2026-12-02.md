# Known gaps — 2026-12-02

What is untested, rough or deliberately left for later. Nothing here blocks making a reel.

## Not verified

| Thing | State |
|---|---|
| How the voice and the music sound | Levels are measured (voice peak, music 27-28 dB under it). Nobody has listened with a critical ear. The local voice (Kokoro `am_michael`) is a stand-in for a draft |
| Fonts | Inter, Source Serif 4 and JetBrains Mono are look-alike matches to the reference, chosen by measuring glyph widths. The reference's real fonts are unknown |
| 9:16 layout | The plugin's own adaptation. Stills render and nothing overlaps in the kit test, but no full vertical reel has been reviewed. The stage sits in the middle with empty bands above and below |
| Dark theme | Renders (kit test). Colours come from one dark reference reel; no full dark reel has been made |
| ElevenLabs voice | Code path written, never run (no key used) |
| Running as an installed plugin | The cold test ran as a plain agent reading the files. `claude plugin validate` result is in tests/README.md. Skill auto-triggering and the agent's `skills:` preload inside a live Claude Code session are untested |
| The three approval stops | The director's question cards (script, stills, paid call) have not been clicked through by a person |
| The cold-test reel (local test history, not in the repository) | A test output, not a reel to post. Its S&P claim holds only on the December 2026 contract; cash and continuous futures show a new high |

## Rough edges

| Thing | Detail |
|---|---|
| Side-by-side panels | Three daily panels give ~2 px per candle. Use 3-4 months, or two panels |
| Small differences on a chart | A miss of a few points is invisible at full scale. Needs a close-up chart; the kit has no zoom-inset component yet |
| Thin back-month contracts | Yahoo data for a contract far from expiry has flat candles. `data.py` warns; it does not filter |
| Still-frame reuse | The renderer redraws more frames than it must (type scenes with `pushIn`, and the breathing title underline, change every frame). Costs render time only |
| Length mismatch | `music.py` and the renderer can differ by a few frames at the end. The mux cuts at the shorter one |
| Hyphenated words in big type | The hyphen sits wide at tight tracking. Avoid them in hook rows |
| Title change between scenes | Old and new titles cross-dissolve in place for ~20 frames, as in the reference. Two long titles overlap muddily mid-fade |
| `CHECK BY EAR` list | Lists words the listener model did not recognise as written. Catches most numbers and names, plus a few false alarms. It cannot prove a number was read right |
| Pace target | 185-220 spoken words/min. The reference was measured in transcript words; counting numbers as spoken shifts that by about 3 wpm |
| Captions | Split by sentence and balanced by length. No manual line-break control yet |
| Chart data | Yahoo Finance only (plus CSV). 1-minute data reaches back ~7 days |

## Not built

- Agent research mode (the user always gives the topic, by decision).
- Sound effects (the reference has none).
- Posting or scheduling (by decision: the plugin hands over a file).
