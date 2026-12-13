"""Can a viewer follow this reel on one watch? Checks of the script and voice timing.

usage: python engine/clarity.py reels/<slug>          (also run by qa.py)

script.txt may start with two header comments. They are what the checks hang on:
  # takeaway: Before you trust a new high on one index, check whether the other index made one too.
  # term: SMT divergence

Limits come from six reference reels measured word by word and from a three-viewer panel on a reel that
lost its audience (docs/clarity-2026-12-02.md). Each line prints PASS / WARN / FAIL.
"""
import sys, os, re, json

STOP = set("a an the and or but if so to of in on at for with by from as is are was were be been it its this that these those you your we i they he she do does did not no can will just than then too also before after when whether".split())
PRONOUNS = {"it", "its", "he", "she", "they", "that", "this", "these", "those", "his", "their", "it's", "that's", "he's", "they're"}
VAGUE = ("watch", "be aware", "pay attention", "keep an eye", "look at", "notice", "remember that", "understand", "know that", "think about")
MONTHS = "january february march april may june july august september october november december".split()
NUMWORDS = set("two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion".split())
ANNOUNCERS = ("here is what", "here's what", "here is the", "here's the", "the rule is", "let me", "let's look", "now look", "so what does", "what does that mean", "in other words", "as you can see", "the point is", "here is why", "here's why")

def read_script(path):
    head, sents = {}, []
    for line in open(path, encoding="utf-8"):
        line = line.strip()
        if not line: continue
        if line.startswith("#"):
            m = re.match(r"#\s*(takeaway|term)\s*:\s*(.+)", line, re.I)
            if m: head[m.group(1).lower()] = m.group(2).strip()
            continue
        sents.append(line.rsplit("|", 1)[0].strip() if re.search(r"\|\s*[\d.]+\s*$", line) else line)
    return head, sents

def stem(w):
    return re.sub(r"(ation|ing|ed|es|s)$", "", w) if len(w) > 5 else w

def content(text):
    return [stem(w) for w in re.findall(r"[a-z0-9']+", text.lower()) if w not in STOP and len(w) > 1]

VAGUE_OPENERS = ("this is", "here is", "here's", "you won't believe", "you will not believe", "the craziest", "what if i told", "something ", "let me", "in this video", "have you ever")
CONTRAST = r"\b(but|instead|not|never|stop|opposite|wrong|until|without|versus|vs|before|proves little|don't|isn't|won't)\b"

def hook_lines(reel, spans=None):
    """The first seconds. Text checks need only script.txt; with timings, also when the topic is heard."""
    out = []
    def say(level, msg): out.append((level, msg))
    head, sents = read_script(os.path.join(reel, "script.txt"))
    if not sents: return [("FAIL", "script.txt has no sentences")]
    first = sents[0]
    n = len(first.split())
    say("PASS" if n <= 12 else "WARN", f"hook: first sentence is {n} words" + ("" if n <= 12 else " (limit 12): one idea, said once"))
    low = first.lower()
    vague = next((v for v in VAGUE_OPENERS if low.startswith(v)), None)
    if not vague and re.sub(r"[^a-z']", "", low.split()[0]) in PRONOUNS: vague = low.split()[0]
    say("PASS" if not vague else "WARN", "hook: opens on the thing itself" if not vague else f'hook: opens with "{vague.strip()}", which names nothing. Say what the reel is about in the first words')
    key = set(content(head.get("takeaway", "") + " " + head.get("term", "")))
    if key:
        hit = key & set(content(first))
        say("PASS" if hit else "WARN", "hook: the first sentence names the topic" if hit else "hook: the first sentence shares no word with the takeaway: the viewer cannot tell what this is about")
    say("PASS" if re.search(CONTRAST, " ".join(sents[:3]).lower()) else "WARN", "hook: the first 3 sentences set one thing against another" if re.search(CONTRAST, " ".join(sents[:3]).lower()) else "hook: no contrast in the first 3 sentences. Set what the viewer does now against what to do instead")
    claim = re.search(r"\b\d+(\.\d+)?\s*(x|times)\s+(faster|more|better|bigger)\b", " ".join(sents).lower())
    if claim: say("WARN", f'"{claim.group(0)}" is a performance claim. Cut it unless the user gives a source')
    return out

def check(reel):
    out = []
    def say(level, msg): out.append((level, msg))
    head, sents = read_script(os.path.join(reel, "script.txt"))
    words = json.load(open(os.path.join(reel, "words.json"), encoding="utf-8"))
    dur = words[-1]["t1"] - words[0]["t0"]
    short = dur < 62
    # sentence timings: script sentences map onto words.json in order
    spans, k = [], 0
    for s in sents:
        n = len(s.split())
        if k + n > len(words): break
        spans.append({"text": s, "t0": words[k]["t0"], "t1": words[k + n - 1]["t1"]}); k += n
    if len(spans) != len(sents):
        say("FAIL", "words.json does not match script.txt - run voice.py again"); return out

    # 0. the hook
    out.extend(hook_lines(reel))
    key0 = set(content(head.get("takeaway", "") + " " + head.get("term", "")))
    t_topic = next((w["t1"] for w in words if key0 & set(content(w["w"]))), None)
    if key0 and t_topic is not None:
        say("PASS" if t_topic <= 3.0 else "WARN", f"hook: the first topic word is heard at {t_topic:.1f} s" + ("" if t_topic <= 3.0 else " (limit 3 s): cut what comes before it"))

    # 1. the point, early and again at the end
    tk = head.get("takeaway")
    if not tk:
        say("FAIL", 'script.txt has no "# takeaway:" line. Write the one thing the viewer can use on their next chart, in one sentence, before writing anything else')
    else:
        vague = [v for v in VAGUE if re.search(r"\b" + v + r"\b", tk.lower())]
        if vague: say("WARN", f'the takeaway says "{vague[0]}": that is not something a viewer can do. Write it as a rule: when X, check / wait for / do not Y')
        key = set(content(tk))
        def cover(a, b):
            said = set(content(" ".join(s["text"] for s in spans if a <= s["t1"] and s["t0"] <= b)))
            return len(key & said) / max(1, len(key))
        early = max((cover(0, t) for t in (10.0,)), default=0)
        t_point = next((s["t1"] for i, s in enumerate(spans) if len(key & set(content(" ".join(x["text"] for x in spans[: i + 1])))) / max(1, len(key)) >= 0.6), None)
        if early >= 0.6: say("PASS", f"the takeaway is spoken by {t_point:.0f} s (limit 10 s; reference reels 3-10 s)")
        elif t_point is None: say("FAIL", "the takeaway in the header is never spoken in plain words")
        else: say("FAIL", f"the takeaway is only complete at {t_point:.0f} s (limit 10 s). State the point first, then prove it")
        late = cover(dur - 9.0, dur)
        say("PASS" if late >= 0.5 else "WARN", "the closing lines repeat the takeaway" if late >= 0.5 else "the last 9 s do not repeat the takeaway: end on it, with nothing new")

    # 2. the term: plain words first, then the name, then reuse
    term = head.get("term")
    if term:
        tw = term.lower().split()
        low = [re.sub(r"[^a-z0-9']", "", w["w"].lower()) for w in words]
        hits = [words[i]["t0"] for i in range(len(low) - len(tw) + 1) if low[i:i + len(tw)] == tw]
        need = 3 if short else 4
        if not hits: say("FAIL", f'the term "{term}" is never spoken')
        else:
            say("PASS" if hits[0] >= 4.0 else "WARN", f'"{term}" is first said at {hits[0]:.0f} s' + ("" if hits[0] >= 4.0 else ": describe it in plain words first, name it after"))
            say("PASS" if len(hits) >= need else "WARN", f'"{term}" is said {len(hits)} time(s) (reference reels repeat their term 7-14 times; need {need}+)')
            say("PASS" if hits[-1] >= dur - 14 else "WARN", f'"{term}" is last said at {hits[-1]:.0f} s of {dur:.0f}' + ("" if hits[-1] >= dur - 14 else ": bring it back near the end"))

    # 3. numbers
    # spelled-out numbers count too ("twelve days" is a number the viewer must hold); "one" is left out: it is mostly a pronoun
    nums = [(w["w"], w["t0"]) for w in words if re.search(r"\d", w["w"]) or re.sub(r"[^a-z]", "", w["w"].lower()) in NUMWORDS]
    big = [n for n, _ in nums if len(re.sub(r"\D", "", n.split(".")[0])) >= 4]
    lvl = "PASS" if len(big) <= 1 else "WARN" if len(big) == 2 else "FAIL"
    say(lvl, f"{len(big)} long number(s) spoken aloud{': ' + ' '.join(big) if big else ''} (limit 1; reference reels 0-2 in 90 s)" + ("" if lvl == "PASS" else '. Show exact levels on screen, speak the result ("over 5 percent below")'))
    cap = 2 if short else 4
    plain = [n for n, _ in nums]
    say("PASS" if len(plain) <= cap else "WARN", f"{len(plain)} number(s) spoken{': ' + ' '.join(plain) if plain else ''} (limit {cap} in a reel this long)" + ("" if len(plain) <= cap else ". Keep the one result that proves the point; put the rest on screen or cut them"))
    dated = [s["text"] for s in spans if any(re.search(r"\b" + m + r"\s+\d", s["text"].lower()) for m in MONTHS)]
    if len(dated) > 1: say("WARN", f"{len(dated)} sentences speak an exact date. Say the month once; put the day on the chart")
    only = [s["text"] for s in spans if len(s["text"].split()) <= 7 and any(m in s["text"].lower() for m in MONTHS) and re.search(r"\b(is|was)\b", s["text"].lower())]
    if only: say("WARN", f'a sentence that only states a date: "{only[0]}". Fold the date into the sentence that says what happened')
    for i in range(len(spans) - 1):
        a, b = spans[i], spans[i + 1]
        na = [w for w in a["text"].split() if re.search(r"\d", w)]; nb = [w for w in b["text"].split() if re.search(r"\d", w)]
        if any(len(re.sub(r"\D", "", x.split(".")[0])) >= 3 for x in na) and any(len(re.sub(r"\D", "", x.split(".")[0])) >= 3 for x in nb):
            say("WARN", f'two sentences in a row carry a level ("{a["text"][:40]}…" / "{b["text"][:40]}…"): the viewer has to compare them. Say the difference instead')

    # 4. breathing room
    gaps = [b["t0"] - a["t1"] for a, b in zip(words, words[1:])]
    per_min = sum(g >= 0.35 for g in gaps) / dur * 60
    say("PASS" if per_min >= 16.5 else "WARN", f"{per_min:.0f} pauses of 0.35 s+ per minute (reference 17-20)" + ("" if per_min >= 16.5 else '. Add "| 0.45" after sentences that carry a number or a new term'))
    run0, best, where = words[0]["t0"], 0.0, 0.0
    for a, b in zip(words, words[1:]):
        if b["t0"] - a["t1"] >= 0.35:
            if a["t1"] - run0 > best: best, where = a["t1"] - run0, run0
            run0 = b["t0"]
    if words[-1]["t1"] - run0 > best: best, where = words[-1]["t1"] - run0, run0
    say("PASS" if best <= 8.0 else "WARN", f"longest stretch without a pause: {best:.1f} s, from {where:.0f} s (limit 8; reference median 7)")
    tight = [a["text"] for a, b in zip(spans, spans[1:]) if re.search(r"\d", a["text"]) and b["t0"] - a["t1"] < 0.38]
    if tight: say("WARN", f'{len(tight)} sentence(s) with a number have no pause after them, e.g. "{tight[0][:50]}"')
    if tk:
        long_p = sum(g >= 0.55 for g in gaps)
        say("PASS" if long_p >= 2 else "WARN", f"{long_p} long pause(s) of 0.55 s+ (want 2+: one after the takeaway, one before the result)")

    # 5. words that make a listener work
    pro = [s["text"] for s in spans if re.sub(r"[^a-z']", "", s["text"].split()[0].lower()) in PRONOUNS]
    share = len(pro) / len(spans)
    say("PASS" if share <= 0.2 else "WARN", f"{len(pro)} of {len(spans)} sentences start with it / that / he / they ({share * 100:.0f}%; limit 20%)" + ("" if share <= 0.2 else ". Name the thing again"))
    ann = [s["text"] for s in spans if any(s["text"].lower().startswith(a) for a in ANNOUNCERS)]
    if ann: say("WARN", f'sentence(s) that only announce the next one: "{ann[0]}". Cut them; give the pause to the sentence that carries the fact')
    rate = len(spans) / dur * 60
    say("PASS" if rate <= 24 else "WARN", f"{rate:.0f} sentences per minute (reference 20-24)" + ("" if rate <= 24 else ". Each sentence costs a thought: merge two, or cut one"))
    return out

if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(__doc__)
    res = check(os.path.abspath(sys.argv[1]))
    for level, msg in res: print(f"{level:5} {msg}")
    lv = [r[0] for r in res]
    print(f"\nclarity: {lv.count('FAIL')} fail, {lv.count('WARN')} warn, {lv.count('PASS')} pass")
    sys.exit(1 if "FAIL" in lv else 0)
