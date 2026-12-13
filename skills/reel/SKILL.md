---
name: reel
description: Start a trading explainer reel from one idea - hands the idea to the reel-director agent, which runs script, voice, storyboard, scenes, render and checks. Use when the user types /reel, or says "make a reel about X", "turn this into a reel" or "change the reel".
---

# Reel

The user's idea is whatever follows `/reel`. If nothing follows it, ask for the topic in one question; never pick a topic for them.

## Hand off

Start the `reel-director` agent (subagent type `trading-reels:reel-director`, or `reel-director` if that name is not found) and pass it:

- the idea, in the user's own words
- any link, file or notes they gave
- whether this is a new reel or a change to one in `reels/<slug>/`

The director stops for the user: script, stills, paid calls, finished video. Script, stills and video are approved on a local review page that opens by itself; paid calls with a question card. Relay what the director asks and pass the answer back. Do not approve on the user's behalf, and do not click the page's buttons.

## If no agent can be started

Some surfaces cannot start an agent. Then read `agents/reel-director.md` in the plugin folder (two levels above this skill's folder) and follow it yourself, stage by stage, loading each reel skill it names.

## Finish

Relay the director's report: takeaway, video path, length, format, QA counts, caption, anything unverified. Never post or upload.
