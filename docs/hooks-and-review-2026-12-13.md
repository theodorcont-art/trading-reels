# Hook rules and approval locks (0.2.0)

## Hooks

Source: general short-video advice on hooks and delivery (not about trading, not measured here). Adopted:
topic first, then a contrast that leaves a question open; one possible reading; no vague opener; aimed at the viewer.
The limits (12 words, topic heard by 3 s, contrast within 3 sentences) are choices, not measurements.
Left out: speed, accuracy or profit claims (the plugin bans them), and a fixed reading grade.

No evidence yet that reels get better. In the earlier clarity rounds, tighter rules stopped raising scores.
The checks are word lists: they catch obvious faults and can be wrong both ways.

## Approval locks

`engine/review.py` shows the script, the stills or the video and waits for the user.
`voice.py` needs the script approved; `render.mjs` needs the stills approved for the current files.
A pause-only edit (`| 0.45`) changes `script.txt`, so both approvals are asked again.

Not tested: through the director agent, the page opening by itself, 9:16, a real reel.

This stops a skipped step. It does not stop someone who passes `--force` or edits `approvals.json`.
