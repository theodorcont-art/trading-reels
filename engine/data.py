"""Fetch real OHLC candles for a chart scene, and print the levels a script may quote.

usage: python engine/data.py <symbol> <start YYYY-MM-DD> <end YYYY-MM-DD> <interval 1d|1h|5m|1m> <out.json>
       python engine/data.py --csv <file.csv> <out.json>     (columns: date/time, open, high, low, close)
       python engine/data.py --stats <file.json> [YYYY-MM-DD ...]   levels of a saved file; candles of the named days

Symbols are Yahoo Finance tickers.
  Continuous futures   NQ=F  ES=F  YM=F  MNQ=F  CL=F  GC=F     front month, stitched at each roll, NOT back-adjusted
  One contract month   NQZ26.CME  ESZ26.CME  YMZ26.CBT          root + month letter (H M U Z) + year + exchange
  Cash index / stock   ^NDX  ^GSPC  ^DJI  AAPL
Limits of the free source: 1m data only for the last ~7 days, 5m/15m ~60 days, 1h ~2 years, 1d unlimited.
Expired contracts return nothing; a contract far from expiry trades thinly (flat candles, levels to confirm).

ROLL WARNING. A continuous series jumps at every quarterly roll (around the third Friday of Mar/Jun/Sep/Dec)
by the price gap between the two contracts. Comparing a high before a roll with a high after it can flip the
answer. For any "higher than / lower than" claim across a roll, fetch a second series (the single contract, or
the cash index) and compare. If they disagree, the user decides which chart the reel shows.

Output: [{"t": "2026-10-06", "o":..,"h":..,"l":..,"c":..}, ...] with t as ISO date (1d) or ISO datetime (intraday).
"""
import sys, json, csv, re

def from_csv(path):
    rows = []
    with open(path, newline="", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            k = {a.lower().strip(): b for a, b in r.items()}
            t = k.get("date") or k.get("time") or k.get("datetime") or k.get("timestamp")
            rows.append({"t": t.strip(), "o": float(k["open"]), "h": float(k["high"]), "l": float(k["low"]), "c": float(k["close"])})
    return rows

def from_yahoo(sym, start, end, interval):
    import yfinance as yf
    df = yf.download(sym, start=start, end=end, interval=interval, auto_adjust=False, progress=False)
    if df is None or len(df) == 0:
        sys.exit(f"no data for {sym} {start}..{end} at {interval} (see the limits in this file's header)")
    if hasattr(df.columns, "levels"):
        df.columns = [c[0] for c in df.columns]
    out = []
    for ts, r in df.iterrows():
        t = ts.strftime("%Y-%m-%d") if interval.endswith("d") or interval.endswith("wk") else ts.strftime("%Y-%m-%dT%H:%M")
        out.append({"t": t, "o": round(float(r["Open"]), 2), "h": round(float(r["High"]), 2), "l": round(float(r["Low"]), 2), "c": round(float(r["Close"]), 2)})
    return out

def stats(rows, days=()):
    """Everything a script is likely to quote: range, per-period highs and lows with dates, named days."""
    hi = max(rows, key=lambda r: r["h"]); lo = min(rows, key=lambda r: r["l"])
    print(f"high {hi['h']} on {hi['t']} | low {lo['l']} on {lo['t']} | last close {rows[-1]['c']} on {rows[-1]['t']}")
    daily = len(rows[0]["t"]) == 10
    key = (lambda r: r["t"][:7]) if daily else (lambda r: r["t"][:10])
    groups = {}
    for r in rows: groups.setdefault(key(r), []).append(r)
    if 1 < len(groups) <= 40:
        print(f"\n{'month' if daily else 'day':<11}{'high':>12}  on          {'low':>12}  on")
        for g, rs in groups.items():
            h = max(rs, key=lambda r: r["h"]); l = min(rs, key=lambda r: r["l"])
            print(f"{g:<11}{h['h']:>12}  {h['t'][-5:] if daily else h['t'][11:]:<10}  {l['l']:>12}  {l['t'][-5:] if daily else l['t'][11:]}")
    for d in days:
        hit = [r for r in rows if r["t"].startswith(d)]
        if not hit: print(f"\n{d}: no candle (weekend, holiday or outside the file)"); continue
        h = max(hit, key=lambda r: r["h"]); l = min(hit, key=lambda r: r["l"])
        print(f"\n{d}: open {hit[0]['o']} high {h['h']} low {l['l']} close {hit[-1]['c']}")
    flat = [r["t"] for r in rows if r["h"] == r["l"]]
    if flat:
        print(f"\nWARNING {len(flat)} flat candle(s) (no range: thin trading or missing data): {', '.join(flat[:6])}{' …' if len(flat) > 6 else ''}")
        print("        They draw as dashes. Start the chart after them, or use a more liquid series.")

if __name__ == "__main__":
    a = sys.argv[1:]
    sym = None
    if a and a[0] == "--stats" and len(a) >= 2:
        stats(json.load(open(a[1], encoding="utf-8")), a[2:]); sys.exit(0)
    if a and a[0] == "--csv" and len(a) == 3:
        rows, out = from_csv(a[1]), a[2]
    elif len(a) == 5:
        sym = a[0]; rows, out = from_yahoo(a[0], a[1], a[2], a[3]), a[4]
    else:
        sys.exit(__doc__)
    json.dump(rows, open(out, "w"), separators=(",", ":"))
    print(f"{len(rows)} candles {rows[0]['t']} .. {rows[-1]['t']} -> {out}")
    stats(rows)
    if sym and sym.upper().endswith("=F"):
        months = {r["t"][:7] for r in rows}
        if any(m[5:7] in ("03", "06", "09", "12") for m in months) and len(months) > 1:
            print(f"\nROLL WARNING {sym} is a stitched front-month series and this range crosses a quarterly roll.")
            print("        Highs and lows on opposite sides of a roll are not comparable on this series.")
            print("        Before the script says one level is above or below another, check a second series")
            print("        (one contract month such as NQZ26.CME, or the cash index such as ^NDX). See this file's header.")
