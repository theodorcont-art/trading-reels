"""Checks a finished reel against the style rules that can be measured.
usage: python engine/qa.py reels/<slug> [--format 9:16]
Prints PASS / WARN / FAIL lines. FAIL = fix before showing the user. Reads script.txt, words.json, audio/, out/."""
import sys, os, json, re, subprocess, wave
import numpy as np
reel = os.path.abspath(sys.argv[1]); tag = "-9x16" if "9:16" in sys.argv else ""
res = []
def say(level, msg): res.append(level); print(f"{level:5} {msg}")
def rng(v, lo, hi, name, unit="", hard=None):
    if lo <= v <= hi: say("PASS", f"{name}: {v:.0f}{unit} (target {lo}-{hi})")
    elif hard and not (hard[0] <= v <= hard[1]): say("FAIL", f"{name}: {v:.0f}{unit} (target {lo}-{hi})")
    else: say("WARN", f"{name}: {v:.0f}{unit} (target {lo}-{hi})")
words = json.load(open(os.path.join(reel, "words.json"), encoding="utf-8"))
from pace import pace
spoken, _ = pace(words)  # numbers counted as spoken ("31,616" = six words)
rng(spoken, 160, 220, "voice pace", " spoken words/min", hard=(140, 235))  # reference 191-216; the slower end is allowed when the script pauses more
if words[0]["t0"] > 0.15: say("FAIL", f"voice starts at {words[0]['t0']:.2f} s - it must start on frame 0, no lead-in")
else: say("PASS", "voice starts at 0.0 s")
sp = os.path.join(reel, "script.txt")
if os.path.exists(sp):
    sents = [l.split("|")[0].strip() for l in open(sp, encoding="utf-8") if l.strip() and not l.startswith("#")]
    avg = np.mean([len(s.split()) for s in sents]); long = [s for s in sents if len(s.split()) > 16]
    rng(avg, 5, 10, "average sentence length", " words")
    if long: say("WARN", f"{len(long)} sentence(s) over 16 words, e.g. \"{long[0][:60]}...\"")
    txt = " ".join(sents).lower()
    for bad in ("in this video", "hey guys", "welcome back", "guaranteed", "100% win", "financial advice", "link in bio", "smash", "don't forget to"):
        if bad in txt: say("FAIL", f"script contains \"{bad}\" - off-style")
    script_words = [w for s in sents for w in s.split()]
    if len(script_words) != len(words): say("FAIL", f"words.json has {len(words)} words but script.txt has {len(script_words)} - run voice.py again after editing the script")
pauses = [b["t0"] - a["t1"] for a, b in zip(words, words[1:])]
if max(pauses) > 0.9: say("WARN", f"longest pause is {max(pauses):.2f} s (reference never exceeds ~0.6 s)")
mp4 = os.path.join(reel, "out", f"reel{tag}.mp4")
if not os.path.exists(mp4): say("FAIL", f"no render at {mp4}"); sys.exit(1)
info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", mp4], capture_output=True, text=True).stdout)
v = next(s for s in info["streams"] if s["codec_type"] == "video"); a = [s for s in info["streams"] if s["codec_type"] == "audio"]
say("PASS" if v["r_frame_rate"] == "60/1" else "FAIL", f"frame rate {v['r_frame_rate']}")
say("PASS" if (v["width"], v["height"]) in ((1080, 1080), (1080, 1920)) else "FAIL", f"size {v['width']}x{v['height']}")
say("PASS" if a else "FAIL", "audio track present" if a else "no audio track - run music.py, then render again")
total = float(info["format"]["duration"]); tail = total - words[-1]["t1"]
lo, hi = (30, 60) if total < 60 else (60, 105)  # a short reel is a choice, not a fault
rng(total, lo, hi, "length", " s", hard=(15, 140))
rng(tail * 10, 20, 40, "end card after the voice (tenths of a second)", "")
import cv2
cap = cv2.VideoCapture(mp4); prev = None; still = n = 0; busiest = 0
while True:
    ok, fr = cap.read()
    if not ok: break
    g = cv2.cvtColor(cv2.resize(fr, (270, 270 * fr.shape[0] // fr.shape[1])), cv2.COLOR_BGR2GRAY).astype(np.int16)
    if prev is not None:
        ch = float((np.abs(g - prev) > 12).mean()); still += ch <= 0.0015; busiest = max(busiest, ch)
    prev = g; n += 1
rng(100 * still / max(1, n - 1), 45, 88, "fully still frames", " %")
mix = os.path.join(reel, "audio", "mix.wav"); vo = os.path.join(reel, "audio", "voice.wav")
if os.path.exists(mix) and os.path.exists(vo):
    rd = lambda p: np.frombuffer(wave.open(p).readframes(10 ** 9), dtype=np.int16).astype(np.float32) / 32768
    m, x = rd(mix), rd(vo); k = min(len(m), len(x)); bed = m[:k] - x[:k] * (np.dot(m[:k], x[:k]) / (np.dot(x[:k], x[:k]) + 1e-9))
    db = lambda s: 20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-9)
    under = db(x[np.abs(x) > 0.02]) - db(bed)
    if db(bed) < -80: say("WARN", "no music bed in the mix (fine if the brand is voice-only)")
    else: rng(under, 22, 36, "music level under the voice", " dB")
print()
from clarity import check as clarity_check
for level, msg in clarity_check(reel): say(level, msg)
print(f"\n{res.count('FAIL')} fail, {res.count('WARN')} warn, {res.count('PASS')} pass")
sys.exit(1 if "FAIL" in res else 0)
