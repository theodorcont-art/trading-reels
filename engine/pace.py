"""Speaking pace that counts numbers the way they are spoken.

"31,616." is one token on the page and six words in the mouth. A script full of real prices would read as
too slow if every number counted as one word, and the fix (a faster voice) would be wrong.
spoken_words("31,616.") -> 6      spoken_words("6.5") -> 3      spoken_words("chart.") -> 1
"""
import re

def _int_words(n):
    if n == 0: return 1
    words = 0; group = 0
    while n:
        n, r = divmod(n, 1000)
        if r:
            h, t = divmod(r, 100)
            words += (2 if h else 0)                         # "three hundred"
            words += 0 if t == 0 else 1 if (t < 20 or t % 10 == 0) else 2
            words += 1 if group else 0                       # "thousand", "million"
        group += 1
    return words

def spoken_words(token):
    t = token.strip()
    if not re.search(r"\d", t): return 1 if re.search(r"[A-Za-z]", t) else 0
    n = 0
    if "$" in t: n += 1                                      # "dollars"
    if "%" in t: n += 1                                      # "percent"
    m = re.search(r"(\d[\d,]*)(?:\.(\d+))?", t)
    whole, frac = m.group(1).replace(",", ""), m.group(2)
    n += _int_words(int(whole))
    if frac: n += 1 + len(frac)                              # "point" + one word per digit
    if re.search(r"[A-Za-z]", t.replace(m.group(0), "")): n += 1   # a unit glued on: "81-minute", "5m"
    return n

def pace(words):
    """words = [{"w","t0","t1"}]. Returns (spoken words per minute, tokens per minute)."""
    dur = max(1e-6, words[-1]["t1"] - words[0]["t0"])
    return sum(spoken_words(w["w"]) for w in words) / dur * 60, len(words) / dur * 60
