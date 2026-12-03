// Exercises the kit pieces the example reel does not use: labels, levels, markers, counter, list card states,
// side-by-side panels. Not a reel to publish; it borrows the example's voice so the word clock has something to read.
export const data = { nq: './nq-daily.json' };

export default (reel) => {
  const { W, T, L, data } = reel;
  const nq = data.nq;
  const last = nq.length - 1;
  const hi = nq.reduce((a, c) => (c.h > a.h ? c : a));
  const augHi = nq.filter((c) => c.t.startsWith('2026-08')).reduce((a, c) => (c.h > a.h ? c : a));
  const tOpen = W.peek('Open the daily');
  const tFrom = W.peek('From January');
  const tNot = W.peek('It will not');

  // 1. one chart: level, marker, chart label, counter with a custom format
  reel.scene({ id: 'levels', from: 0, to: tFrom - 4, title: 'Levels And Labels' }, (s) => {
    s.context('NQ futures · Daily');
    const c = s.chart({ data: nq, draw: { at: 6, to: hi.t }, xTicks: [{ t: '2026-01-02', label: 'Jan 2026' }, { t: '2026-07-01', label: 'Jul' }] });
    c.level(augHi.h, { from: augHi.t, to: last + 6, at: W.peek('Try the opposite') - 4, label: 'August high', labelSide: 'left' });
    c.marker(hi.t, hi.h, { at: tOpen });
    c.label(hi.h.toLocaleString('en-US', { minimumFractionDigits: 2 }), [hi.t, hi.h], { at: tOpen + 4, dx: -16, dy: -30, align: 'right', size: 26, weight: 700, sub: 'Oct 6 high' });
    const pct = ((hi.h - augHi.h) / augHi.h) * 100;
    const p = c.abs(last, augHi.h);
    s.counter({ x: p.x + 130, y: p.y + 40, at: W.peek('in four') - 20, size: 40, color: T.accent, unit: 'above August', align: 'right',
      value: (f) => pct * Math.min(1, Math.max(0, (f - (W.peek('in four') - 20)) / 20)), format: (v) => '+' + v.toFixed(1) + '%' });
  });

  // 2. three panels + a list card with all three row states
  reel.scene({ id: 'panels', from: tFrom - 2, to: tNot - 4, title: 'Panels And A Card' }, (s) => {
    const st = L.stage, gap = 26, pw = (st.x1 - st.x0 - 2 * gap) / 3;
    const slices = [nq.slice(-90), nq.slice(-180, -90), nq.slice(-250, -180)];
    ['Last 90 days', 'Before that', 'Earlier'].forEach((name, i) => {
      const box = { x0: st.x0 + i * (pw + gap), y0: st.y0 + 50, x1: st.x0 + i * (pw + gap) + pw, y1: st.y0 + 330 };
      const at = s.from + 6 + i * 14;
      s.label(name, { x: box.x0 + 10, y: box.y0 - 22, at, size: 20, weight: 700, sub: null });
      const c = s.chart({ data: slices[i], box, leftPad: 10, rightPad: 20, draw: { at } });
      c.band(-1, slices[i].length, { tone: i === 0 ? 'pos' : 'neg', label: i === 0 ? 'New high' : 'Short', at: at + 40 });
    });
    s.listCard({
      x: 180, y: st.y0 + 380, w: 720, eyebrow: 'Before trusting a new high', at: W.peek('In the next quarter') - 6,
      rows: [
        { title: 'Nasdaq', sub: 'NQ · new high', state: 'on', at: W.peek('In the next quarter') },
        { title: 'S&P 500', sub: 'ES · short of its high', state: 'no', at: W.peek('they did the opposite') },
        { title: 'Dow', sub: 'YM · not checked yet', state: 'off', at: W.peek('That flip') },
      ],
      highlight: { row: 1, at: W.peek('A quarterly shift'), badge: 'Missing', tone: 'neg' },
    });
  });

  reel.scene({ id: 'close', kind: 'type', from: tNot - 2, to: W.end + 28 }, (s) => {
    s.type({ rows: [
      { size: 36, weight: 500, color: T.muted, words: s.say('It will not call every turn.') },
      { font: 'serif', size: 96, gap: 6, color: T.accent, words: [...s.say('But it tells you'), ...s.say('which way to lean.')].slice(4) },
    ] });
  });
  reel.endCard({ from: W.end + 40 });
};
