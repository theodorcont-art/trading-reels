// Worked example. Copy this file's shape for a new reel.
// The voice drives everything: s.say('…') and W.peek('…') read word times from words.json, so no frame
// number below is typed by hand except small offsets (a few frames before or after a word).
export const data = { nq: './nq-daily.json' };

export default (reel) => {
  const { W, T, data } = reel;
  const nq = data.nq;
  const close = (t) => nq.find((c) => c.t >= t).c;

  // 1. Hook — contrarian reframe. The key phrase is pre-laid in ghost grey and inks in as it is spoken.
  const tOpen = W.peek('Open the daily');
  reel.scene({ id: 'hook', kind: 'type', from: 0, to: tOpen - 5, pushIn: 0.012 }, (s) => {
    s.type({
      rows: [
        { size: 36, weight: 500, color: T.dim, words: s.say('Most traders zoom in when') },
        { size: 70, weight: 700, ghost: true, gap: 4, words: s.say('price confuses them.') },
        { font: 'serif', size: 124, gap: 26, color: T.accent, words: s.say('Try the opposite.') },
      ],
    });
  });

  // 2. The idea on a real chart. One overlay per spoken idea, each landing on its word.
  const tNot = W.peek('It will not');
  reel.scene({ id: 'quarters', from: tOpen - 2, to: tNot - 4, title: 'Start on the Daily Chart' }, (s) => {
    s.context('NQ futures · Daily');
    s.title('Each Quarter Starts Over', W.peek('Each quarter') - 10);
    const c = s.chart({
      data: nq, draw: { at: s.from + 6 },
      xTicks: [{ t: '2025-10-01', label: 'Oct 2025' }, { t: '2026-01-02', label: 'Jan 2026' }, { t: '2026-04-01', label: 'Apr' }, { t: '2026-07-01', label: 'Jul' }, { t: '2026-10-01', label: 'Oct' }],
    });
    const q = ['2025-10-01', '2026-01-02', '2026-04-01', '2026-07-01', '2026-10-01'];
    const tQ = W.peek('in four') - 30;
    q.forEach((t, i) => c.divider(t, { at: tQ + i * 4 }));
    c.topLabels(q.map((t, i) => ({ from: t, to: q[i + 1] || nq.length - 1 + 44, label: ['Oct – Dec', 'Jan – Mar', 'Apr – Jun', 'Jul – Sep', 'Oct – Dec'][i] })), { at: W.peek('Each quarter') });
    const tA = W.peek('From January') - 4;
    c.band(q[1], q[2], { tone: 'neutral', label: 'Slid lower', at: tA });
    c.arrow([q[1], close(q[1]) * 0.995], ['2026-03-30', close('2026-03-30') * 1.004], { at: tA + 8, dur: 30 });
    const tB = W.peek('In the next quarter') - 4;
    c.band(q[2], q[3], { tone: 'pos', label: 'Did the opposite', at: tB });
    c.arrow(['2026-03-31', close('2026-03-31')], ['2026-06-29', close('2026-06-29')], { at: tB + 8, dur: 30, color: T.accentDark });
    c.pill('Quarterly shift', [q[2]], { landOn: W.peek('quarterly shift') + 10, top: 43 });
  });

  // 3. Honest limit, then the closing line in serif.
  reel.scene({ id: 'close', kind: 'type', from: tNot - 2, to: W.end + 28, pushIn: 0.01 }, (s) => {
    s.type({
      rows: [
        { size: 36, weight: 500, color: T.muted, words: s.say('It will not call every turn.') },
        { size: 62, weight: 700, gap: 12, words: s.say('But it tells you') },
        { font: 'serif', size: 96, gap: 6, color: T.accent, words: s.say('which way to lean.') },
      ],
    });
  });

  reel.endCard({ from: W.end + 40 });
};
