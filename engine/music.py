"""Background bed + final mix.

  python engine/music.py reels/<slug>                      generate a soft pad and mix it under the voice
  python engine/music.py reels/<slug> --track my-music.mp3 use your own track instead of the generated pad
  python engine/music.py reels/<slug> --none               voice only
  options: --under 27 (dB below the voice)  --tail 3.0 (seconds the video runs after the voice)  --key G|Bb|D|A

Reads  reels/<slug>/audio/voice.wav      Writes  reels/<slug>/audio/mix.wav (44.1 kHz mono)
The pad is synthesised here from sine partials, so it carries no licence. Levels follow the reference reels:
a sustained pad about 25-30 dB under the voice that drops a further 8 dB after ~50 s and has no beat.
"""
import sys, os, json, wave, subprocess
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100
arg = lambda n, d=None: sys.argv[sys.argv.index("--" + n) + 1] if "--" + n in sys.argv else d
NOTE = {"C": 0, "C#": 1, "Db": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "Ab": 8, "A": 9, "Bb": 10, "B": 11}

def rd(path):
    w = wave.open(path); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    if w.getnchannels() > 1: x = x.reshape(-1, w.getnchannels()).mean(axis=1)
    assert w.getframerate() == SR, "expected 44.1 kHz"; w.close(); return x

def wr(path, x):
    w = wave.open(path, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()

def pad(seconds, key="G", seed=7):
    """Slow major add9 pad: root, fifth, octave, third, ninth. Each note = 3 slightly detuned sines + soft 2nd harmonic."""
    n = int(seconds * SR); t = np.arange(n) / SR
    root = 110.0 * 2 ** ((NOTE.get(key, 7) - 9) / 12)  # around A2..G#3 -> use the octave below for warmth
    if root > 150: root /= 2
    rng = np.random.default_rng(seed)
    out = np.zeros(n, np.float64)
    for semis, gain in ((0, 1.0), (7, 0.7), (12, 0.6), (16, 0.42), (26, 0.3), (19, 0.25)):
        f = root * 2 ** (semis / 12)
        lfo = 0.72 + 0.28 * np.sin(2 * np.pi * (0.03 + 0.05 * rng.random()) * t + rng.random() * 6.28)  # each note breathes on its own
        for det in (-0.35, 0.0, 0.4):
            ph = rng.random() * 6.28
            out += gain * lfo * (np.sin(2 * np.pi * f * (1 + det / 100) * t + ph) + 0.18 * np.sin(4 * np.pi * f * (1 + det / 100) * t + ph))
    out /= np.abs(out).max()
    return out.astype(np.float32)

def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)

def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    reel = os.path.abspath(sys.argv[1])
    brand = {}
    for p in (os.path.join(reel, "brand.json"), os.path.join(os.getcwd(), "brand", "brand.json"), os.path.join(ROOT, "brand", "brand.json"), os.path.join(ROOT, "brand", "brand.example.json")):
        if os.path.exists(p): brand = json.load(open(p, encoding="utf-8")); break
    m = brand.get("music", {})
    under = float(arg("under", m.get("level_db_under_voice", 27))); tail = float(arg("tail", 3.0))
    voice = rd(os.path.join(reel, "audio", "voice.wav"))
    total = len(voice) + int(tail * SR)
    mix = np.zeros(total, np.float32); mix[:len(voice)] = voice
    track = arg("track", m.get("file"))
    mode = "none" if "--none" in sys.argv or m.get("mode") == "none" else ("track" if track else "pad")
    if mode != "none":
        if mode == "track":
            tmp = os.path.join(reel, "audio", "_bed.wav")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-stream_loop", "-1", "-i", track, "-t", str(total / SR), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", tmp], check=True)
            bed = rd(tmp)[:total]; os.remove(tmp)
            bed = np.pad(bed, (0, total - len(bed)))
        else:
            bed = pad(total / SR, key=arg("key", m.get("key", "G")))
        speech = voice[np.abs(voice) > 0.02]
        gain_db = (rms_db(speech) - under) - rms_db(bed)
        t = np.arange(total) / SR
        env = np.ones(total, np.float32)
        env *= np.clip(t / 0.6, 0, 1)                                       # fade in
        env *= 10 ** (-8 / 20 * np.clip((t - 48) / 6, 0, 1))                # settle 8 dB lower after ~50 s
        env *= np.clip((total / SR - t) / 1.6, 0, 1)                        # fade out with the end card
        mix += bed * env * 10 ** (gain_db / 20)
    peak = float(np.abs(mix).max())
    if peak > 0.94: mix *= 0.94 / peak
    wr(os.path.join(reel, "audio", "mix.wav"), mix)
    print(f"mix.wav {total / SR:.1f} s | bed: {mode}{'' if mode == 'none' else f' at {under:.0f} dB under the voice'} | voice ends {len(voice) / SR:.1f} s, video should end {total / SR:.1f} s ({round(total / SR * 60)} frames)")

if __name__ == "__main__":
    main()
