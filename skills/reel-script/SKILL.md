---
name: reel-script
description: Write the voiceover script and post caption for a trading explainer reel from a topic, link, transcript or notes - one usable takeaway, stated first, proven on real data, no filler. Use when the user gives a reel topic, asks for a script, hook options, or a rewrite of a reel script.
---

# Reel script

The user always supplies the topic (a lecture, a market event, a concept, their notes). Never pick the topic for them. If the source is a link or file, read all of it first. Write in your own words: never lift sentences from the source or from another creator's reel.

`PLUGIN` = the plugin folder (two levels above this skill's folder).

## The viewer watches once, at speed

They cannot rewind, and they know the vocabulary but not your point. A reel that states its point at the end loses them at the start: a test reel that did this scored 3/10 with three independent viewers, and the person it was made for "got lost". The reference reels state their point in 3-10 s and spend the rest proving it.

**Write the takeaway before anything else.** One sentence, shaped as a decision rule the viewer can use on their next chart: *when X, check / wait for / do not Y* ("Before you trust a new high on one index, check whether the other index made one too"). "Watch…", "be aware of…", "notice…" are not rules: a viewer cannot do them. If you cannot write the rule, the topic is not ready: ask the user what the viewer should walk away with. Then every sentence either states it, proves it, or is cut.

**No fluff.** There is no minimum length. When the takeaway is stated, proven once and repeated, the script is finished, even if it is shorter than the brand's range: say so at the checkpoint instead of padding. A cold-written script that padded to reach its word count scored 5/10 with a listener while passing every automatic check.

| Rule | Limit | Why (measured) |
|---|---|---|
| The takeaway is spoken in plain words | by 10 s | reference: 3, 7, 7.5, 9.8 s |
| The closing line is the takeaway again, as an instruction | last sentence | nothing new in the last 9 s: no new case, date or term |
| The takeaway's key word ("confirm", "sweep") | introduced in the first 10 s, then reused with the same meaning | a key word that first appears at 20 s reads as a second idea |
| Terms the audience already knows | use them, do not define them | defining "liquidity" for ICT traders is filler; teach only the one `# term:` |
| A term comes after its plain description | name it 5-18 s in, never in the first sentence | reference: describe first, name second |
| Then the term is reused | 3+ times in a short reel, 4+ in a long one, once in the last 14 s | reference repeats its term 7-14 times |
| One name per thing | pick "record high" or "all-time high", not both | the test reel used six names for one high |
| New things per sentence (term, number, name, date, claim) | 1 | 13 of 22 sentences in the test reel carried 2+ |
| Things compared | 2 (three only in a 90 s reel) | Nasdaq vs Dow, not Nasdaq vs S&P vs Dow |
| Long numbers spoken (4+ digits) | at most 1 per reel, given a name and called by it afterwards | reference: 0-2 in 90 s; the test reel: 4 in 56 s |
| Numbers spoken, of any size, digits or words ("twelve days" counts) | at most 2 in a short reel, 4 in a long one; one unit for the whole reel (percent or points, not both); each in the same sentence as the thing it measures | a remake that spoke "October 6, 5 percent, six weeks, 20 percent" in 40 s still blurred; one number survived a single watch |
| Statistics you computed yourself ("12 of 12 days") | none. One real example, called one example | a self-counted hit rate is a win-rate claim with no source, and the viewer cannot check it. If the user supplies a sourced statistic, it may be spoken once |
| A term used against its usual meaning | stop and ask the user | a cold-written script used "sweep" for a move that keeps going; to this audience a sweep reverses. If the data contradicts what the term normally implies, that is the user's call, not a script choice |
| Dates spoken | the month, once ("This October"). The exact day goes on the chart. Never a sentence that only states a date | "It was October 6." gives the viewer nothing to see |
| Comparing two levels | say the result: "more than 5 percent below" | never two levels in consecutive sentences; the viewer cannot subtract |
| One fact, one number | the same value in the voice, on screen and in every scene | the test reel gave one gap as 3,000, 3,315 and 3,318 |
| Sentences that only announce the next one | cut ("Here is what came next.", "The rule is plain.") | they took the pauses the facts needed |
| Sentences starting with it / that / he / they | under 20%; never when the thing was not the subject of the sentence before | name the thing again |
| Claims | one per scene, 6 s or more each: about 8 in 60 s, 12 in 90 s | the test reel made 15 claims in 56 s |

## Hard limits

| Thing | Value |
|---|---|
| Length | at most `brand.script.words_max` (default 330 words, about 100 s). A one-takeaway reel with one example usually lands at 100-170 words, 35-60 s: that is a full reel, not a short one. Go longer only when the takeaway needs a second example or a narrowing |
| Sentences | 7-9 words on average, none over 16, at most 24 per minute. Fewer, fuller sentences beat many short ones |
| First sentence | The hook. Spoken on frame 0. No greeting, no "in this video" |
| Numbers | Real and checked. Speak short round results ("21 percent", "six weeks"); exact levels go on screen only if the voice says them |
| Voice | `brand.script.person`: `reporter` attributes claims ("ICT calls that…", "as far as I can find"). `first` speaks from own practice. Neither promises results |
| Disclaimer | If `brand.script.disclaimer` is set, it is the last spoken sentence or goes in `caption.txt`: ask the user which, once |
| Banned | hype ("insane", "secret", "guaranteed"), selling, "link in bio", "smash follow", rhetorical filler, emojis, win-rate claims without a source |

## Structure

| # | Beat | What it does |
|---|---|---|
| 1 | **Hook** (≤ 5 s) | Opens the takeaway, or is the takeaway: a contradiction of a common belief, a short imperative, or one plain fact. Give the user 3 options |
| 2 | **The point** (by 10 s) | The takeaway in plain words, with its key word. No new term yet |
| 3 | **Name it** | "ICT calls that …". The term, once the idea exists |
| 4 | **Proof** | ONE real example, in time order, in the same words as the point ("made a new high", "did not confirm it"). One sentence per thing the chart will show. Say what happened, not the levels |
| 5 | **Name it again** | Point at the example and use the term: "That is …" |
| 6 | **The result** | What followed, as the one number of the reel, tied to the example ("From that high, …") |
| 7 | **Honest limit** | One sentence that keeps the rule usable: what it is and is not ("a warning, not a timer"), or the condition that separates the cases. Never a bare "sometimes it does not work" with nothing after it |
| 8 | **Close** | What to do, then the takeaway again as an instruction. Its last words are the large closing line on screen (the "serif line"). Then nothing: the end card is silent |

A 90 s reel may add, between 3 and 4, a narrowing ("it is not X, it is Y") and, between 6 and 7, a second short example or a bridge to something the viewer knows. Each addition is its own scene with its own claim. Never add a second example to a short reel.

## The hook

The first two or three sentences decide whether the viewer stays. A hook has two jobs: say what this is about, and leave a question open.

| Line | Job | Rule |
|---|---|---|
| 1 (0-3 s) | Topic | Names the thing in plain words. At most 12 words. Active voice. No build-up before it |
| 2-3 | Open question | Contrast: what the viewer does or believes now, against what to do instead. Say both sides, or only the second one when everyone knows the first |

- **Stakes** are the cost of the mistake or the decision at hand. Never a speed, accuracy or profit claim.
- **Point it at the viewer** ("you", their chart) when `brand.script.person` allows it. A story about "me" makes them ask whether it applies to them.
- **Make it a problem they have now**, not an interesting fact.
- **Misread test.** Read lines 1-2 alone, with no chart. If they can be understood two ways, rewrite until only one reading is left.
- **Simple** means sentence shape: one clause, one reading. Keep the audience's own terms.
- **No vague openers**: "this is…", "you won't believe…", or a sentence that starts with it / this / that.

Give the user 3 hooks that differ in kind: a contradicted belief, an A-against-B, a plain fact with its cost. `clarity.py` checks the measurable parts (lines starting `hook:`); it cannot tell whether a hook is interesting.

## Write for the screen

Each sentence must be showable. Before keeping a sentence, name the one thing that appears when it is spoken (a line on a chart, a label, a word struck out). If you cannot, cut or rewrite it. Two or three type-only moments are right (hook, close); more and the reel becomes a slideshow of text.

## Facts

For every number, date, name and quote, record where it came from. Chart numbers must come from data the engine can fetch or from a CSV the user supplies:

```
python "PLUGIN/engine/data.py" NQ=F 2026-06-01 2026-12-01 1d reels/<slug>/nq-daily.json
python "PLUGIN/engine/data.py" --stats reels/<slug>/nq-daily.json 2026-10-06
```

It prints the range, the high and low of every month with dates, and the candle of any day you name. Take script numbers from that output, not from memory.

**Two-series rule.** Continuous futures (`NQ=F`) are stitched at each quarterly roll and not adjusted, so a level before a roll and a level after it are not comparable there. Whenever the script says one high or low is above or below another that is more than a few weeks away, check the claim on a second series: one contract month (`NQZ26.CME`) or the cash index (`^NDX`). Prefer wording that is true on every series ("more than 5 percent below" when the three say 5.3, 5.6 and 6.0). If the series disagree on the claim itself, do not pick one quietly: put both results in front of the user at the checkpoint and let them choose.

`ROLL WARNING` only matters for levels compared across a roll date. A claim about one day, or about days inside one quarter, is safe on the continuous series: note that in `facts.md` and go on.

**Intraday topics** (session highs and lows, the previous day's range, kill zones):

```
python "PLUGIN/engine/data.py" NQ=F 2026-11-20 2026-12-02 5m reels/<slug>/nq-5m.json
```

- 5-minute data reaches back about 60 days, 1-minute about 7. Older than that: ask the user for a CSV.
- Timestamps are in the time zone Yahoo reports for that market, normally New York for these tickers. Check it before quoting any time: the big-volume candle of the cash open should read 09:30. Say which session you mean in `facts.md`.
- Define "day" once and keep it: for futures the trading day runs 18:00 to 17:00 New York; "previous day's high" on a cash-hours chart is 09:30 to 16:00. State the choice at the checkpoint.

If the user's brief states a fact and the data contradicts it, say so at the checkpoint with the numbers. If a claim cannot be checked (what a teacher "says", a quote), mark it "user must confirm". Do not soften it into the script.

## Output

Write three files in `reels/<slug>/` (slug = 2-4 words, kebab-case):

`script.txt` - two header lines, then one sentence per line:

```
# takeaway: Before you trust a new high on one index, check whether the other index made one too.
# term: SMT divergence
A new high on the Nasdaq proves little on its own. | 0.45
```

- `# takeaway:` is required. `# term:` names the one term the reel teaches, if it has one. The checks read both. A reel that only uses terms the audience already knows has no `# term:` line and skips beats 3 and 5.
- The key word and the term are different things: the key word is plain ("new high", "takes") and comes in the first 10 s; the term is the name ("SMT divergence") and comes after it.
- `| 0.45` sets the pause after a line (default 0.2 s). Use 0.45 after any sentence with a number or a new term, 0.6 after the takeaway and before the result. Aim for 17-20 pauses a minute and no stretch of speech over 8 s without one.

`facts.md` - table: claim · value · source (file and series) · checked (yes / user must confirm).

`caption.txt` - the post caption: ONE question to the viewer (or a save prompt), a blank line, 5 hashtags.

## Before the checkpoint

Run the load table yourself. For each sentence write: the new things it introduces, and what the viewer must still remember from earlier to follow it. Rewrite any sentence with two new things, and any sentence that needs something said more than two sentences back.

Once the draft voice exists, the automatic check runs on it (`python "PLUGIN/engine/clarity.py" reels/<slug>`; run it straight after the voice, and the reel-qa skill reports it again). It passing is the floor, not the proof: it cannot tell a useful rule from a vague one.

Then the retell test: read the script once, top to bottom, close it, and write the takeaway and the two facts a viewer would repeat to a friend. If they are not the header takeaway and the proof, the script is carrying something else: cut it.

## Checkpoint (always)

Show the user, in this order: the takeaway ("The viewer leaves with: …"), the script as numbered sentences, the word count and estimated length, any place the data disagrees with their brief or between series, and every row of `facts.md` marked "user must confirm". Ask which of the 3 hooks with a question card and put it in `script.txt`. Then open the review page: `python "PLUGIN/engine/review.py" script reels/<slug>` (run it in the background or with a 10-minute timeout; it waits for the user). Exit 0 is approval; exit 2 prints their notes: fix and open it again. `voice.py` refuses to run without this approval. Edits to the script after the voice is made mean running the voice again.
