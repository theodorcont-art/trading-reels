"""Voiceover + word timings for a reel.

  python engine/voice.py reels/<slug>                     synthesise script.txt with the brand's voice provider
  python engine/voice.py reels/<slug> --audio my-take.wav use a recording instead (any format ffmpeg reads)
  Needs the script approved (engine/review.py); --force skips that.
  options: --voice am_michael  --speed 1.2  --provider kokoro|elevenlabs  --pause 0.2

Reads   reels/<slug>/script.txt   one sentence per line. A line may end with "| 0.5" to set the pause after it (seconds).
Writes  reels/<slug>/audio/voice.wav  (44.1 kHz mono)
        reels/<slug>/words.json       [{"w","t0","t1"}] — every script word, in order, with its spoken time

Why timings are trustworthy: with a TTS provider each sentence is synthesised on its own, so every sentence
start is exact by construction. Words inside a sentence are placed by forced alignment against the known
script text (never by free transcription). With a user recording the whole file is aligned the same way.
"""
import sys, os, re, json, subprocess, wave, difflib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100

def arg(name, default=None):
    return sys.argv[sys.argv.index("--" + name) + 1] if "--" + name in sys.argv else default

def norm(w):
    return re.sub(r"[^a-z0-9%$]+", "", w.lower())

def read_script(path):
    out = []
    for line in open(path, encoding="utf-8"):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        pause = None
        if "|" in line:
            line, p = line.rsplit("|", 1)
            try: pause = float(p)
            except ValueError: line = line + "|" + p
        out.append({"text": line.strip(), "pause": pause})
    return out

def resample(x, sr_in, sr_out=SR):
    if sr_in == sr_out: return x.astype(np.float32)
    n = int(round(len(x) * sr_out / sr_in))
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)

def trim(x, sr, thr=0.006, keep=0.012):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx): return x
    a = max(0, idx[0] - int(keep * sr)); b = min(len(x), idx[-1] + int(keep * 2 * sr))
    return x[a:b]

UNHEARD = []
_whisper = None
def whisper_words(x, sr):
    """word timestamps from faster-whisper for one clip (used only to place known words, never to decide the text)"""
    global _whisper
    from faster_whisper import WhisperModel
    if _whisper is None:
        _whisper = WhisperModel(os.environ.get("REELS_WHISPER", "small.en"), device="cpu", compute_type="int8")
    x16 = resample(x, sr, 16000)
    segs, _ = _whisper.transcribe(x16, word_timestamps=True, vad_filter=False, beam_size=5)
    return [(w.word.strip(), float(w.start), float(w.end)) for s in segs for w in (s.words or [])]

def align(script_words, heard, t_start, t_end):
    """Place every script word in [t_start, t_end] using the heard words as anchors; interpolate the rest."""
    a = [norm(w) for w in script_words]; b = [norm(h[0]) for h in heard]
    times = [None] * len(a)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            if a[blk.a + k]:
                times[blk.a + k] = (heard[blk.b + k][1], heard[blk.b + k][2])
    # script words the listener did not hear as written: numbers and names are the ones to check by ear
    UNHEARD.extend(w for w, t in zip(script_words, times) if t is None and norm(w))
    # fill gaps by sharing the time between known neighbours in proportion to word length
    i = 0
    while i < len(a):
        if times[i] is not None: i += 1; continue
        j = i
        while j < len(a) and times[j] is None: j += 1
        left = times[i - 1][1] if i > 0 else t_start
        right = times[j][0] if j < len(a) else t_end
        lens = [max(1, len(script_words[k])) for k in range(i, j)]
        tot = float(sum(lens)); acc = left
        for k, ln in zip(range(i, j), lens):
            d = (right - left) * ln / tot
            times[k] = (acc, acc + d); acc += d
        i = j
    out = []
    for w, (t0, t1) in zip(script_words, times):
        t0 = min(max(t0, t_start), t_end); t1 = min(max(t1, t0 + 0.02), t_end + 0.05)
        out.append({"w": w, "t0": round(t0, 3), "t1": round(t1, 3)})
    for k in range(1, len(out)):  # keep order strictly increasing
        if out[k]["t0"] < out[k - 1]["t0"]: out[k]["t0"] = out[k - 1]["t0"] + 0.01
    return out

def synth_kokoro(text, voice, speed):
    from kokoro_onnx import Kokoro
    global _k
    if "_k" not in globals():
        dirs = [os.environ.get("REELS_MODELS"), os.path.join(os.getcwd(), ".models"), os.path.join(ROOT, ".models"), os.path.join(os.path.expanduser("~"), ".trading-reels", "models")]
        d = next((x for x in dirs if x and os.path.exists(os.path.join(x, "kokoro-v1.0.onnx"))), None)
        m = os.path.join(d or "", "kokoro-v1.0.onnx"); v = os.path.join(d or "", "voices-v1.0.bin")
        if not (d and os.path.exists(v)):
            sys.exit("Kokoro model files are missing. Run the setup skill (it downloads them to .models/), or use --audio with your own recording.")
        _k = Kokoro(m, v)
    x, sr = _k.create(text, voice=voice, speed=speed, lang="en-us")
    return np.asarray(x, dtype=np.float32), sr

def synth_elevenlabs(text, voice, speed):
    import urllib.request
    key = os.environ.get("ELEVENLABS_API_KEY")
    if not key: sys.exit("ELEVENLABS_API_KEY is not set")
    body = json.dumps({"text": text, "model_id": "eleven_multilingual_v2", "voice_settings": {"speed": max(0.7, min(1.2, speed))}}).encode()
    import urllib.parse
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{urllib.parse.quote(str(voice), safe='')}?output_format=pcm_44100", data=body,
                                 headers={"xi-api-key": key, "Content-Type": "application/json"})
    pcm = urllib.request.urlopen(req, timeout=120).read()
    return np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0, 44100

def write_wav(path, x):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    w = wave.open(path, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()

def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    reel = os.path.abspath(sys.argv[1])
    brand = {}
    for p in (os.path.join(reel, "brand.json"), os.path.join(os.getcwd(), "brand", "brand.json"), os.path.join(ROOT, "brand", "brand.json"), os.path.join(ROOT, "brand", "brand.example.json")):
        if os.path.exists(p): brand = json.load(open(p, encoding="utf-8")); break
    v = brand.get("voice", {})
    provider = arg("provider", v.get("provider", "kokoro")); voice = arg("voice", v.get("voice", "am_michael"))
    speed = float(arg("speed", v.get("speed", 1.2))); pause_default = float(arg("pause", 0.2))
    import review
    if "--force" not in sys.argv and not review.approved(reel, "script"):
        sys.exit('script not approved. Show it to the user first:\n  python engine/review.py script <reel folder>\n(--force skips this; only when the user says to)')
    lines = read_script(os.path.join(reel, "script.txt"))
    words_all, t = [], 0.0
    user_audio = arg("audio")
    if user_audio:
        tmp = os.path.join(reel, "audio", "_in.wav"); os.makedirs(os.path.dirname(tmp), exist_ok=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", user_audio, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", tmp], check=True)
        w = wave.open(tmp); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0; w.close(); os.remove(tmp)
        script_words = [wd for ln in lines for wd in ln["text"].split()]
        words_all = align(script_words, whisper_words(x, SR), 0.0, len(x) / SR)
        audio = x
    else:
        synth = {"kokoro": synth_kokoro, "elevenlabs": synth_elevenlabs}.get(provider)
        if not synth: sys.exit(f"unknown voice provider: {provider}")
        chunks = []
        for i, ln in enumerate(lines):
            x, sr = synth(ln["text"], voice, speed)
            x = trim(resample(x, sr), SR)
            dur = len(x) / SR
            heard = whisper_words(x, SR)
            placed = align(ln["text"].split(), heard, 0.0, dur)
            # the sentence was trimmed to its last sound, so its last word ends there (the listener's guess runs early)
            if placed: placed[-1]["t1"] = round(max(placed[-1]["t1"], dur - 0.03), 3)
            for wd in placed:
                words_all.append({"w": wd["w"], "t0": round(t + wd["t0"], 3), "t1": round(t + wd["t1"], 3)})
            chunks.append(x); t += dur
            if i < len(lines) - 1:
                p = ln["pause"] if ln["pause"] is not None else pause_default
                chunks.append(np.zeros(int(p * SR), np.float32)); t += p
        audio = np.concatenate(chunks)
    peak = float(np.abs(audio).max()) or 1.0
    audio = audio / peak * 0.89  # about -1 dBFS
    write_wav(os.path.join(reel, "audio", "voice.wav"), audio)
    json.dump(words_all, open(os.path.join(reel, "words.json"), "w", encoding="utf-8"), ensure_ascii=False)
    from pace import pace
    dur = len(audio) / SR; n = len(words_all); spoken, tokens = pace(words_all)
    print(f"voice.wav {dur:.1f} s | {n} words | {spoken:.0f} spoken words/min ({tokens:.0f} counting each number as one word) | {len(lines)} sentences | provider {'recording' if user_audio else provider + ':' + voice + ' x' + str(speed)}")
    print("target is 160-220 spoken words/min (reference reels 191-216); change --speed and run again if outside it" if not user_audio else "aligned to your recording")
    if UNHEARD:
        print(f"CHECK BY EAR: {len(UNHEARD)} word(s) were not heard as written and were placed by estimate: {' '.join(UNHEARD[:20])}")
        print("              Usually a number or a name read another way. Listen to those moments, or spell the word as it should be said.")

if __name__ == "__main__":
    main()
