---
name: reel-voice
description: Make the voiceover, word timings and music mix for a reel - local AI voice, ElevenLabs, or the user's own recording - and re-voice a finished reel with a better voice. Use after a script is approved, when the user supplies a recording, wants a different voice or speed, or asks about music under the voice.
---

# Reel voice and music

`PLUGIN` = the plugin folder (two levels above this skill's folder). Run from the user's project folder.

## Voice

| Source | Command | Cost |
|---|---|---|
| Local AI voice (default) | `python "PLUGIN/engine/voice.py" reels/<slug>` | free |
| User's recording | `python "PLUGIN/engine/voice.py" reels/<slug> --audio path/to/take.wav` | free |
| ElevenLabs | `python "PLUGIN/engine/voice.py" reels/<slug> --provider elevenlabs --voice <voice id>` | paid |

`voice.py` needs the script approved (`python "PLUGIN/engine/review.py" script reels/<slug>`). Never add `--force` unless the user says to.

It reads `script.txt`, writes `audio/voice.wav` and `words.json`, and prints the pace.

- Target pace: 160-220 spoken words/min (the reference reels run 191-216; a script with the pauses the reel-script skill asks for lands lower, which is fine). Numbers count as they are spoken ("31,616" is six words), so a script full of prices is not pushed too fast. Outside the target, change `--speed` (0.05 steps) and run again. For a recording, tell the user their pace and let them decide.
- If it prints `CHECK BY EAR`, those words (usually numbers or names) were not recognised as written. Tell the user which ones to listen to. If one is read wrong, spell it in `script.txt` the way it should sound and run again. With nobody available to listen (an unattended run), carry on, and list those words in the final report as "not checked by ear".
- Each sentence is synthesised separately, so sentence starts are exact. Pauses come from `| 0.4` marks in `script.txt` (default 0.2 s).
- A recording must be the script word for word. If the user improvised, update `script.txt` to what they said, then run again.

**Paid call checkpoint.** Before any ElevenLabs call: count the characters in `script.txt`, tell the user the count and that it uses their credits, and wait for a yes. Every re-run costs again.

**Draft first, pay last.** Scenes are timed from `words.json`, never from typed frame numbers. So build and approve the whole reel on the free local voice, then run the paid voice once at the end: the scenes re-time themselves. Re-render the contact sheet after any re-voice and look at it, because sentence lengths shift.

## Music and final mix

```
python "PLUGIN/engine/music.py" reels/<slug>                 # generated pad (licence-free)
python "PLUGIN/engine/music.py" reels/<slug> --track bed.mp3 # user's own track, looped
python "PLUGIN/engine/music.py" reels/<slug> --none          # voice only
```

Writes `audio/mix.wav`; the renderer picks it up automatically. Defaults follow the reference: a sustained pad 27 dB under the voice, 8 dB lower again after ~50 s, 3 s of tail for the end card. `--under 24` is louder, `--under 32` quieter. `--key G|Bb|D|A` changes the pad's chord.

No sound effects. The reference has none; do not add clicks, whooshes or risers.

A user's own track must be one they have the rights to use. Do not download music for them.

Done when `voice.py` prints a pace inside the target and `mix.wav` exists. You cannot hear the result: say so, and ask the user to listen once.
