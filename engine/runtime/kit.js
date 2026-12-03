// The component kit. A reel file calls createReel(), adds scenes, and each scene adds components.
// A component is { el, update(f) } — update() sets inline styles from the frame number and nothing else.
// Timings below are the measured defaults from docs/style-spec.md section 6. Change them there first.
import { h, svg, px, prog, ease, lerp, mix, clamp01, layoutFor, LIGHT, DARK, wordClock, captionChunks, FPS } from './core.js';

export const D = { // default durations in frames @60
  ink: 10, fade: 12, cardIn: 16, repose: 16, serif: 14, strike: 9, exitDrift: 12, exitFade: 6,
  titleIn: 15, titleSwap: 24, draw: 74, divider: 22, band: 12, arrow: 22, pill: 16,
  capOut: 3, capBlank: 0, capIn: 6, sceneIn: 15, sceneOut: 12, endCard: 15, underlinePeriod: 290,
};

export function createReel({ format, words = [], brand = {}, data = {} } = {}) {
  const L = layoutFor(format || brand.format || '1:1');
  const T = { ...(brand.theme === 'dark' ? DARK : LIGHT), ...(brand.colors || {}) };
  const W = wordClock(words);
  const root = h('div', { position: 'relative', width: L.W, height: L.H, background: T.bg, overflow: 'hidden', fontFamily: 'var(--sans)', color: T.ink });
  root.id = 'stage';
  const scenes = [];
  let total = 0, clipSeq = 0;

  // ---------- scene ----------
  function scene(opts, build) {
    const sc = {
      id: opts.id || 'scene' + scenes.length, kind: opts.kind || 'stage', from: opts.from, to: opts.to,
      enter: opts.enter || (opts.kind === 'type' ? 'cut' : 'fade'), exit: opts.exit || 'fade',
      captions: opts.captions ?? (opts.kind !== 'type'), titles: [], comps: [], finals: [], pushIn: opts.pushIn ?? 0,
    };
    sc.el = h('div', { position: 'absolute', left: 0, top: 0, width: L.W, height: L.H, transformOrigin: '50% 50%' });
    root.append(sc.el);
    if (opts.title) sc.titles.push({ text: opts.title, at: opts.from });
    const s = makeSceneApi(sc);
    build(s);
    scenes.push(sc);
    return sc;
  }

  function makeSceneApi(sc) {
    const add = (c) => { if (c.el && !c.el.parentNode) sc.el.append(c.el); sc.comps.push(c); return c; };
    const s = {
      L, T, W, data, brand, from: sc.from, scene: sc, add,
      /** escape hatch for bespoke visuals: any element + a pure update(f) */
      custom: (el, update) => add({ el, update }),
      /** change the scene title at a frame (cross-dissolves in place) */
      title: (text, at) => sc.titles.push({ text, at }),
      /** words for a type row, timed from the voiceover. style applies to every word of the phrase */
      say: (phrase, style = {}) => W.seq(phrase).map((w) => ({ ...w, ...style })),
      context: (text, o = {}) => add(contextLabel(text, o)),
      type: (o) => add(typeBlock(sc, o)),
      chart: (o) => chart(sc, add, o),
      pill: (text, o) => add(pill(text, o)),
      sourceCard: (o) => sourceCard(o),
      counter: (o) => add(counter(o)),
      listCard: (o) => add(listCard(sc, o)),
      label: (text, o) => add(label(text, o)),
    };
    return s;
  }

  // ---------- chrome: title + breathing underline ----------
  const titleA = h('div', { position: 'absolute', left: 0, width: L.W, textAlign: 'center', fontWeight: 700, fontSize: L.titleSize, letterSpacing: '-0.012em', lineHeight: 1, color: T.ink, opacity: 0 });
  const titleB = titleA.cloneNode();
  const underline = h('div', { position: 'absolute', height: 2, background: T.ink, opacity: 0, top: L.underlineY });
  for (const t of [titleA, titleB]) { t.style.top = px(L.titleY - L.titleSize * 0.52); t.dataset.decor = 'title'; }
  let titleEvents = [];

  function updateTitle(f) {
    let i = -1;
    for (let k = 0; k < titleEvents.length; k++) if (titleEvents[k].at <= f) i = k;
    const cur = i >= 0 ? titleEvents[i] : { text: null, at: 0 };
    const prev = i > 0 ? titleEvents[i - 1] : { text: null };
    let t;
    let tOut;
    if (cur.text && prev.text) { tOut = prog(f, cur.at, 16, ease.linear); t = prog(f, cur.at + 4, 18, ease.linear); }
    else if (cur.text) { t = prog(f, cur.at, D.titleIn, ease.out); tOut = 1; }
    else { t = prog(f, cur.at, cur.dur ?? D.sceneOut, ease.linear); tOut = t; }
    titleA.textContent = prev.text || '';
    titleB.textContent = cur.text || '';
    titleA.style.opacity = prev.text ? 1 - tOut : 0;
    titleB.style.opacity = cur.text ? t : 0;
    const vis = cur.text && prev.text ? 1 : cur.text ? t : prev.text ? 1 - t : 0;
    const w = Math.round(60 + 12 * Math.sin((2 * Math.PI * f) / D.underlinePeriod));
    underline.style.opacity = vis;
    underline.style.width = px(w);
    underline.style.left = px((L.W - w) / 2);
  }

  // ---------- chrome: captions ----------
  const cap = h('div', { position: 'absolute', left: 0, width: L.W, textAlign: 'center', fontSize: L.captionSize, fontWeight: 400, color: T.caption, lineHeight: 1, opacity: 0, letterSpacing: '-0.005em' });
  cap.style.top = px(L.captionY - L.captionSize * 0.5);
  cap.dataset.decor = 'caption';
  let chunks = [];
  function updateCaption(f) {
    let i = -1;
    for (let k = 0; k < chunks.length; k++) if (chunks[k].in <= f) i = k;
    if (i < 0) { cap.style.opacity = 0; cap.textContent = ''; return; }
    const c = chunks[i];
    let o = prog(f, c.in, D.capIn, ease.linear);
    if (c.out != null) o *= 1 - prog(f, c.out, c.outDur, ease.linear);
    cap.textContent = o > 0 ? c.text : '';
    cap.style.opacity = o;
  }

  // ---------- finalize ----------
  function finalize(opts = {}) {
    scenes.sort((a, b) => a.from - b.from);
    total = opts.frames ?? Math.max(W.end + 180, ...scenes.map((s) => s.to ?? 0)); // 3 s end card after the voice
    scenes.forEach((s, i) => { if (s.to == null) s.to = scenes[i + 1] ? scenes[i + 1].from : total; });
    total = Math.max(total, ...scenes.map((s) => s.to));
    root.append(titleA, titleB, underline, cap);
    // titles: a scene without a title clears the bar
    titleEvents = [];
    for (const s of scenes) {
      if (!s.titles.length) titleEvents.push({ text: null, at: s.from - (s.kind === 'type' ? D.sceneOut : 0), dur: D.sceneOut });
      for (const t of s.titles) titleEvents.push(t);
    }
    titleEvents.sort((a, b) => a.at - b.at);
    // captions: only in scenes that want them
    const sceneAt = (f) => scenes.find((s) => f >= s.from && f < s.to);
    const raw = captionChunks(words, brand.captionMaxChars || 31).filter((c) => sceneAt(c.f0)?.captions);
    chunks = raw.map((c, i) => {
      const sc = sceneAt(c.f0);
      const cin = Math.max(c.f0 - 2, sc.from);
      const next = raw[i + 1];
      let out = null, outDur = D.capOut;
      if (next && sceneAt(next.f0) === sc) out = Math.max(next.f0 - 2, sc.from) - D.capBlank - D.capOut;
      else { out = sc.to - D.sceneOut; outDur = D.capIn; }
      return { text: c.text, in: cin, out, outDur };
    });
    for (const s of scenes) for (const fn of s.finals) fn();
    return api;
  }

  function renderAt(f) {
    for (const s of scenes) {
      const on = f >= s.from && f < s.to;
      s.el.style.display = on ? 'block' : 'none';
      if (!on) continue;
      let o = 1, ty = 0;
      if (s.enter === 'fade') o *= prog(f, s.from, D.sceneIn, ease.out);
      if (s.exit === 'fade') {
        if (s.kind === 'type') {
          ty = -12 * prog(f, s.to - D.exitDrift, D.exitDrift, ease.in);
          o *= 1 - prog(f, s.to - D.exitFade, D.exitFade, ease.linear);
        } else o *= 1 - prog(f, s.to - D.sceneOut, D.sceneOut, ease.in);
      }
      const sc = 1 + s.pushIn * clamp01((f - s.from) / Math.max(1, s.to - s.from));
      s.el.style.opacity = o;
      s.el.style.transform = `translateY(${px(ty)}) scale(${Math.round(sc * 10000) / 10000})`;
      for (const c of s.comps) c.update(f);
    }
    updateTitle(f);
    updateCaption(f);
  }

  // ---------- components ----------
  function contextLabel(text, { x = 71, y = L.contextY, at = null } = {}) {
    const el = h('div', { position: 'absolute', left: x, fontSize: 16.5 * L.scale, color: T.muted, fontWeight: 400, lineHeight: 1, text });
    el.style.top = px(y - 8);
    el.dataset.decor = 'context';
    return { el, update(f) { el.style.opacity = at == null ? 1 : prog(f, at, D.fade); } };
  }

  /**
   * Kinetic type block. Rows stack top to bottom, left-aligned; the block is centred as a whole and
   * glides up when a later row arrives (re-pose). Row = { words:[{t, at, ...style}], size, ... } or { el, at }.
   * Word style: color, weight, mode ('ink' = pre-laid ghost that darkens, 'fade' = appears from nothing),
   * strikeAt (frame) + dimTo (colour). Row: font 'sans'|'serif', size, weight, color, gap, tracking, enter.
   */
  function typeBlock(sc, { rows, x = L.typeX, centerY = L.typeCenterY, width = L.W - 2 * 150 }) {
    const el = h('div', { position: 'absolute', left: x, top: 0, width });
    const R = rows.map((r) => {
      const row = { ...r, gap: (r.gap ?? 10) * L.scale };
      if (r.el) {
        row.box = h('div', { position: 'absolute', left: 0, transformOrigin: '50% 50%' }, [r.el]);
        row.enter = r.at;
      } else {
        const serif = r.font === 'serif';
        const size = (r.size || 36) * L.scale;
        row.box = h('div', {
          position: 'absolute', left: 0, whiteSpace: 'nowrap', fontSize: size, lineHeight: 1.12,
          fontFamily: serif ? 'var(--serif)' : 'var(--sans)', fontStyle: serif ? 'italic' : 'normal',
          fontWeight: r.weight || (serif ? 700 : 500), fontVariationSettings: serif ? "'opsz' 32" : 'normal', letterSpacing: r.tracking || (serif ? '-0.01em' : size > 48 ? '-0.035em' : '-0.012em'),
        });
        row.box.dataset.unit = 'row';
        row.spans = r.words.map((w, i) => {
          const sp = h('span', { position: 'relative', display: 'inline-block', whiteSpace: 'pre', text: w.t + (i < r.words.length - 1 ? ' ' : '') });
          if (w.weight) sp.style.fontWeight = w.weight;
          row.box.append(sp);
          return sp;
        });
        row.enter = r.enter ?? Math.min(...r.words.map((w) => (w.mode === 'ink' || r.ghost ? sc.from : w.at)));
      }
      el.append(row.box);
      return row;
    });
    let strikes = [];
    sc.finals.push(() => { // measure once fonts are loaded and everything is laid out
      let y = 0;
      R.forEach((row, i) => {
        if (i) y += row.gap;
        row.y = y; row.h = row.box.offsetHeight; row.box.style.top = px(y); y += row.h;
        row.present = row.enter <= sc.from;
        (row.words || []).forEach((w, k) => {
          if (w.strikeAt == null) return;
          const sp = row.spans[k];
          const txt = sp.textContent.trimEnd();
          const probe = h('span', { visibility: 'hidden', position: 'absolute', whiteSpace: 'pre', text: txt });
          sp.append(probe); const ww = probe.offsetWidth; probe.remove();
          const line = h('div', { position: 'absolute', left: -12, height: Math.max(4, Math.round(row.h * 0.052)), background: w.strikeColor || T.ink, borderRadius: 1 });
          line.style.top = px(row.h * 0.55);
          sp.append(line);
          strikes.push({ line, at: w.strikeAt, full: ww + 24 });
        });
      });
    });
    return {
      el,
      update(f) {
        let E = 0;
        R.forEach((row, i) => {
          const r = row.present ? 1 : row.el ? prog(f, row.enter - 10, 18, ease.inOut) : prog(f, row.enter - 21, 12, ease.inOut);
          const res = row.reserve || 0;
          E += (res + (1 - res) * r) * (row.h + (i ? row.gap : 0));
          if (row.el) {
            const p = prog(f, row.enter, D.cardIn, ease.out);
            row.box.style.opacity = p;
            row.box.style.transform = `scale(${Math.round(lerp(0.94, 1, p) * 10000) / 10000})`;
            if (row.el.__update) row.el.__update(f);
            return;
          }
          row.words.forEach((w, k) => {
            const sp = row.spans[k];
            const final = w.color || row.color || T.ink;
            const mode = w.mode || (row.ghost ? 'ink' : 'fade');
            let col = final, op = 1;
            if (mode === 'ink') col = mix(T.ghost, final, prog(f, w.at, D.ink, ease.linear));
            else if (row.font === 'serif') { const p = prog(f, w.at - 4, D.serif, ease.out); op = p; col = mix(w.pale || T.accentPale, final, p); }
            else if (w.pale) { const p = prog(f, w.at - 4, 15, ease.linear); op = clamp01(p * 3); col = mix(w.pale, final, p); }
            else op = prog(f, w.at - 1, D.ink, ease.out);
            if (w.strikeAt != null && w.dimTo) col = mix(final, w.dimTo, prog(f, w.strikeAt, D.strike, ease.out));
            sp.style.color = col;
            sp.style.opacity = Math.round(op * 1000) / 1000;
          });
        });
        for (const st of strikes) st.line.style.width = px(st.full * prog(f, st.at, D.strike, ease.out));
        el.style.transform = `translateY(${px(centerY - E / 2)})`;
      },
    };
  }

  /** Mock "source" card for hooks: a framed chart with a dark player footer. Pass your own image via `image`. */
  function sourceCard({ w = 587, title = '', channel = '', sub = '', badge = null, badgeAt = null, image = null, candles = null }) {
    const vh = Math.round(w * 0.615), fh = Math.round(w * 0.15);
    const el = h('div', { width: w, height: vh + fh, borderRadius: 18, overflow: 'hidden', background: '#1E1D20', boxShadow: '0 30px 70px rgba(40,30,60,0.10), 0 6px 18px rgba(40,30,60,0.06)', position: 'relative' });
    const screen = h('div', { position: 'absolute', left: 10, top: 12, width: w - 20, height: vh - 14, background: '#FFFFFF', borderRadius: 3, overflow: 'hidden' });
    if (image) screen.append(h('img', { width: w - 20, height: vh - 14, objectFit: 'cover' })), (screen.firstChild.src = image);
    else if (candles) screen.append(miniChart(candles, w - 20, vh - 14));
    const foot = h('div', { position: 'absolute', left: 0, top: vh, width: w, height: fh, color: '#FFFFFF' }, [
      h('div', { position: 'absolute', left: 12, top: 8, fontSize: 15, fontWeight: 700, text: title }),
      h('div', { position: 'absolute', left: 12, top: 36, width: 30, height: 30, borderRadius: 15, background: '#55525A' }),
      h('div', { position: 'absolute', left: 52, top: 36, fontSize: 12.5, fontWeight: 600, text: channel }),
      h('div', { position: 'absolute', left: 52, top: 53, fontSize: 10.5, color: '#A9A6AE', text: sub }),
    ]);
    let b = null;
    if (badge) {
      b = h('div', { position: 'absolute', right: 26, bottom: 22, padding: '6px 10px', borderRadius: 6, background: '#0B0B0C', color: '#FFFFFF', fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 15, text: badge, opacity: 0 });
      screen.append(b);
    }
    el.append(screen, foot);
    el.dataset.decor = 'mock';
    el.__update = (f) => { if (b) b.style.opacity = prog(f, badgeAt ?? 0, D.fade, ease.out); };
    return el;
  }
  function miniChart(candles, w, hgt) {
    const lo = Math.min(...candles.map((c) => c.l)), hi = Math.max(...candles.map((c) => c.h));
    const X = (i) => 14 + (i / (candles.length - 1)) * (w - 70), Y = (p) => 16 + (1 - (p - lo) / (hi - lo)) * (hgt - 44);
    const g = svg('svg', { width: w, height: hgt, viewBox: `0 0 ${w} ${hgt}` });
    for (let i = 1; i < 5; i++) g.append(svg('line', { x1: (w - 56) * (i / 5) + 14, x2: (w - 56) * (i / 5) + 14, y1: 0, y2: hgt, stroke: '#2a2a2a', 'stroke-width': 1 }));
    let d = '';
    candles.forEach((c, i) => { d += `M${X(i).toFixed(1)} ${Y(c.h).toFixed(1)}V${Y(c.l).toFixed(1)}`; });
    g.append(svg('path', { d, stroke: '#111', 'stroke-width': 1.1, fill: 'none' }));
    g.append(svg('rect', { x: w - 50, y: 0, width: 50, height: hgt, fill: '#fff' }), svg('line', { x1: w - 50, x2: w - 50, y1: 0, y2: hgt, stroke: '#ddd' }));
    return g;
  }

  /** Black / grey / green rounded label. Give `landOn` to make it finish exactly on a word. */
  function pill(text, { x, y, at, landOn, tone = 'black', size = 19, pop = false, anchor = 'center' } = {}) {
    const tones = { black: [T.pill, T.pillText], grey: [T.bandNeutral, T.ink], green: [T.accent, '#FFFFFF'], pale: [T.bandPos, T.accentDark], red: [T.negData, '#FFFFFF'] };
    const [bg, fg] = tones[tone] || tones.black;
    const start = landOn != null ? landOn - D.pill : at;
    const el = h('div', { position: 'absolute', left: x, top: y, whiteSpace: 'nowrap', padding: `${Math.round(size * 0.6)}px ${Math.round(size * 1.1)}px`, borderRadius: 999, background: bg, color: fg, fontSize: size * L.scale, fontWeight: 600, lineHeight: 1, letterSpacing: '-0.005em', text });
    const tx = anchor === 'center' ? '-50%' : anchor === 'right' ? '-100%' : '0';
    return {
      el, update(f) {
        const p = prog(f, start, D.pill, ease.out);
        const sc = pop ? lerp(0.9, 1, prog(f, start, D.pill, ease.back)) : lerp(0.96, 1, p);
        el.style.opacity = Math.round(p * 1000) / 1000;
        el.style.filter = p < 1 ? `blur(${px(6 * (1 - p))})` : 'none';
        el.style.transform = `translate(${tx},-50%) scale(${Math.round(sc * 10000) / 10000})`;
      },
    };
  }

  /**
   * Price chart on the stage. data = [{t:'YYYY-MM-DD', o,h,l,c}]. Returns helpers that place overlays in
   * data coordinates, each with its own `at` frame. One overlay per spoken idea.
   */
  function chart(sc, add, { data, box = L.stage, draw = {}, xTicks = [], padTop = 0.24, padBottom = 0.11, plotTop = 23, plotBottom = 50, leftPad = 38, rightPad = 150, up = T.up, down = T.down }) {
    const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
    const el = svg('svg', { width: bw, height: bh, viewBox: `0 0 ${bw} ${bh}` });
    el.style.position = 'absolute'; el.style.left = px(box.x0); el.style.top = px(box.y0); el.style.overflow = 'visible';
    const wrap = h('div', { position: 'absolute', left: 0, top: 0, width: L.W, height: L.H });
    wrap.append(el);
    wrap.dataset.chart = String(Math.round(bw));
    const lo = Math.min(...data.map((c) => c.l)), hi = Math.max(...data.map((c) => c.h));
    const span = hi - lo, ymin = lo - span * padBottom, ymax = hi + span * padTop;
    const px0 = leftPad, px1 = bw - rightPad, py0 = plotTop, py1 = bh - plotBottom;
    const idx = (t) => { if (typeof t === 'number') return t; const i = data.findIndex((c) => c.t >= t); return i < 0 ? data.length - 1 : i; };
    const X = (t) => px0 + (idx(t) / (data.length - 1)) * (px1 - px0);
    const Y = (p) => py0 + (1 - (p - ymin) / (ymax - ymin)) * (py1 - py0);
    const layerUnder = svg('g'), layerCandles = svg('g'), layerOver = svg('g');
    // candles as two paths (wicks + bodies) per colour: light DOM even for a year of daily bars
    const step = (px1 - px0) / (data.length - 1), body = Math.max(1.2, Math.min(9, step * 0.62));
    const mk = (col) => ({ wick: '', bodyD: '', col });
    const U = mk(up), Dn = mk(down);
    data.forEach((c, i) => {
      const g = c.c >= c.o ? U : Dn, x = X(i);
      g.wick += `M${x.toFixed(2)} ${Y(c.h).toFixed(2)}V${Y(c.l).toFixed(2)}`;
      const y0 = Y(Math.max(c.o, c.c)), y1 = Math.max(Y(Math.min(c.o, c.c)), y0 + 1);
      g.bodyD += `M${(x - body / 2).toFixed(2)} ${y0.toFixed(2)}H${(x + body / 2).toFixed(2)}V${y1.toFixed(2)}H${(x - body / 2).toFixed(2)}Z`;
    });
    const clipId = 'clip' + ++clipSeq;
    const clipRect = svg('rect', { x: 0, y: 0, width: 0, height: bh });
    el.append(svg('defs', {}, [svg('clipPath', { id: clipId }, [clipRect])]));
    layerCandles.setAttribute('clip-path', `url(#${clipId})`);
    for (const g of [U, Dn]) {
      layerCandles.append(svg('path', { d: g.wick, stroke: g.col, 'stroke-width': Math.max(0.9, Math.min(1.6, body * 0.4)), fill: 'none' }));
      layerCandles.append(svg('path', { d: g.bodyD, fill: g.col }));
    }
    el.append(layerUnder, layerCandles, layerOver);
    const ticks = xTicks.map((tk) => {
      const t = svg('text', { x: X(tk.t), y: bh - 4, 'text-anchor': 'middle', 'font-size': 15 * L.scale, fill: T.muted, 'font-weight': tk.bold ? 700 : 400, text: tk.label });
      t.setAttribute('data-decor', 'tick'); el.append(t); return t;
    });
    const dAt = draw.at ?? sc.from, dDur = draw.dur ?? D.draw, dTo = draw.to != null ? X(draw.to) + body : px1 + body;
    const dFrom = draw.from != null ? X(draw.from) : px0 - body;
    const segs = draw.then || []; // [{to, at, dur}] later reveal steps (chart keeps drawing as the voice goes on)
    const ups = [(f) => {
      let x = lerp(dFrom, dTo, prog(f, dAt, dDur, ease.draw));
      let prevTo = dTo;
      for (const sg of segs) { const tx = X(sg.to) + body; x = Math.max(x, lerp(prevTo, tx, prog(f, sg.at, sg.dur ?? 40, ease.out)) * (f >= sg.at ? 1 : 0)); prevTo = tx; }
      clipRect.setAttribute('width', Math.max(0, x).toFixed(2));
      const tp = prog(f, dAt + dDur * 0.42, D.fade, ease.out);
      for (const t of ticks) t.setAttribute('opacity', tp.toFixed(3));
    }];
    add({ el: wrap, update(f) { for (const u of ups) u(f); } });
    const col = (tone) => ({ pos: T.bandPos, neutral: T.bandNeutral, neg: T.bandNeg }[tone] || tone);
    const c = {
      x: X, y: Y, box, plot: { x0: px0, x1: px1, y0: py0, y1: py1 }, el, wrap,
      /** px on the full canvas (for pills and custom elements) */
      abs: (t, p) => ({ x: box.x0 + X(t), y: box.y0 + Y(p) }),
      /** row of period labels above the plot with a hairline under it */
      topLabels(items, { at, stagger = 3 } = {}) {
        const g = svg('g'); layerOver.append(g);
        const line = svg('line', { x1: px0 - 20, x2: bw - 4, y1: 0, y2: 0, stroke: T.hair, 'stroke-width': 1 });
        g.append(line);
        const ts = items.map((it) => { const t = svg('text', { x: (X(it.from) + X(it.to)) / 2, y: -12, 'text-anchor': 'middle', 'font-size': 15.5 * L.scale, 'font-weight': 600, fill: T.ink, text: it.label }); g.append(t); return t; });
        ups.push((f) => { line.setAttribute('opacity', prog(f, at, D.fade).toFixed(3)); ts.forEach((t, i) => t.setAttribute('opacity', prog(f, at + i * stagger, D.fade).toFixed(3))); });
        return c;
      },
      divider(t, { at, dur = D.divider, solid = false, color = null } = {}) {
        const x = X(t);
        const ln = svg('line', { x1: x, x2: x, y1: 0, y2: py1 + 10, stroke: color || (solid ? T.ink : '#55525A'), 'stroke-width': solid ? 1.6 : 1.1, 'stroke-dasharray': solid ? 'none' : '3 3' });
        layerOver.append(ln);
        ups.push((f) => ln.setAttribute('opacity', prog(f, at, dur, ease.out).toFixed(3)));
        return c;
      },
      /** shaded time band with a label at its bottom. Fades in as one rectangle (never a wipe). */
      band(from, to, { tone = 'pos', label = '', at, labelColor = null } = {}) {
        const x0 = X(from), x1 = X(to);
        const r = svg('rect', { x: x0, y: py0, width: x1 - x0, height: py1 - py0, fill: col(tone) });
        layerUnder.append(r);
        const t = svg('text', { x: (x0 + x1) / 2, y: py1 - 15, 'text-anchor': 'middle', 'font-size': 16 * L.scale, 'font-weight': 700, fill: labelColor || (tone === 'pos' ? T.accent : tone === 'neg' ? T.negData : T.ink), text: label });
        layerOver.append(t);
        ups.push((f) => { const p = prog(f, at, D.band, ease.out).toFixed(3); r.setAttribute('opacity', p); t.setAttribute('opacity', p); });
        return c;
      },
      /** arrow that grows from a to b ([t, price] each); the head rides the tip */
      arrow(a, b, { at, dur = D.arrow, color = T.ink, width = 2.4 } = {}) {
        const ax = X(a[0]), ay = Y(a[1]), bx = X(b[0]), by = Y(b[1]);
        const ln = svg('line', { x1: ax, y1: ay, x2: ax, y2: ay, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' });
        const hd = svg('path', { d: 'M0 0L-11 -4.6L-11 4.6Z', fill: color });
        const ang = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
        layerOver.append(ln, hd);
        ups.push((f) => {
          const p = prog(f, at, dur, ease.out), tx = lerp(ax, bx, p), ty = lerp(ay, by, p);
          ln.setAttribute('x2', tx.toFixed(2)); ln.setAttribute('y2', ty.toFixed(2));
          hd.setAttribute('transform', `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) rotate(${ang.toFixed(2)})`);
          const o = clamp01((f - at) / 3).toFixed(3); ln.setAttribute('opacity', o); hd.setAttribute('opacity', o);
        });
        return c;
      },
      /** straight line between two points, drawn from a to b: the line a trader rules across two highs or lows */
      line(a, b, { at, dur = D.arrow, color = T.ink, width = 2.2, dash = null } = {}) {
        const ax = X(a[0]), ay = Y(a[1]), bx = X(b[0]), by = Y(b[1]);
        const ln = svg('line', { x1: ax, y1: ay, x2: ax, y2: ay, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-dasharray': dash || 'none' });
        layerOver.append(ln);
        ups.push((f) => { const p = prog(f, at, dur, ease.out); ln.setAttribute('x2', lerp(ax, bx, p).toFixed(2)); ln.setAttribute('y2', lerp(ay, by, p).toFixed(2)); ln.setAttribute('opacity', clamp01((f - at) / 3).toFixed(3)); });
        return c;
      },
      /** dashed horizontal level between two times with a small bold label */
      level(p, { from = 0, to = data.length - 1, at, label = '', labelSide = 'left', size = 20 } = {}) {
        const y = Y(p), x0 = X(from), x1 = X(to);
        const ln = svg('line', { x1: x0, x2: x0, y1: y, y2: y, stroke: T.ink, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' });
        const t = svg('text', { x: labelSide === 'left' ? x0 : x1, y: y - 8, 'text-anchor': labelSide === 'left' ? 'start' : 'end', 'font-size': size * L.scale, 'font-weight': 700, fill: T.ink, text: label });
        layerOver.append(ln, t);
        ups.push((f) => { const pr = prog(f, at, D.arrow, ease.out); ln.setAttribute('x2', lerp(x0, x1, pr).toFixed(2)); ln.setAttribute('opacity', clamp01((f - at) / 3)); t.setAttribute('opacity', prog(f, at + 6, D.fade).toFixed(3)); });
        return c;
      },
      /** open circle on a point, optional label above */
      marker(t, p, { at, label = '', r = 7, size = 20 } = {}) {
        const cx = X(t), cy = Y(p);
        const ci = svg('circle', { cx, cy, r, fill: T.bg, stroke: T.ink, 'stroke-width': 1.8 });
        const tx = svg('text', { x: cx - 12, y: cy - 14, 'text-anchor': 'end', 'font-size': size * L.scale, 'font-weight': 700, fill: T.ink, text: label });
        layerOver.append(ci, tx);
        ups.push((f) => { const pr = prog(f, at, D.fade, ease.out).toFixed(3); ci.setAttribute('opacity', pr); tx.setAttribute('opacity', pr); });
        return c;
      },
      /** pill at a time on the x axis; y is a price, or pass {top} = px below the top of the plot */
      pill(text, at2, o = {}) { const p = c.abs(at2[0], at2[1] ?? ymax); add(pill(text, { ...o, x: p.x + (o.dx || 0), y: o.top != null ? box.y0 + py0 + o.top : o.yAbs ?? p.y + (o.dy || 0) })); return c; },
      /** free text at a point of the chart: c.label('31,616.50', [t, price], { dx, dy, ...label options }) */
      label(text, at2, o = {}) { const p = c.abs(at2[0], at2[1] ?? ymax); return add(label(text, { ...o, x: p.x + (o.dx || 0), y: p.y + (o.dy || 0) })); },
      /** anything else that should follow the chart's clock */
      on(fn) { ups.push(fn); return c; },
      layers: { under: layerUnder, over: layerOver },
    };
    return c;
  }

  /**
   * Free text: a number beside a chart, a panel heading, a small caption. x/y = the anchor point on the canvas.
   * align 'left'|'center'|'right' (which side of the text sits on x), valign 'top'|'middle'|'bottom'.
   * sub = a second, smaller grey line under it. mono = small uppercase eyebrow style.
   */
  function label(text, { x, y, at = null, size = 22, weight = 600, color = T.ink, align = 'left', valign = 'middle', mono = false, sub = null, subColor = T.muted, subSize = null, dim = null } = {}) {
    const main = h('div', mono
      ? { fontFamily: 'var(--mono)', fontSize: Math.max(13, size) * L.scale, fontWeight: weight, letterSpacing: '0.18em', textTransform: 'uppercase', lineHeight: 1, color, text }
      : { fontSize: size * L.scale, fontWeight: weight, letterSpacing: size > 30 ? '-0.03em' : '-0.012em', lineHeight: 1, color, text });
    const kids = [main];
    if (sub) kids.push(h('div', { fontSize: Math.max(16, subSize ?? size * 0.55) * L.scale, fontWeight: 500, color: subColor, lineHeight: 1, marginTop: Math.round(size * 0.28), text: sub }));
    const el = h('div', { position: 'absolute', left: x, top: y, whiteSpace: 'nowrap', textAlign: align }, kids);
    if (mono) el.dataset.decor = 'eyebrow';
    const tx = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0', ty = valign === 'middle' ? '-50%' : valign === 'bottom' ? '-100%' : '0';
    el.style.transform = `translate(${tx},${ty})`;
    return {
      el, main,
      update(f) {
        let o = at == null ? 1 : prog(f, at, D.fade, ease.out);
        if (dim) o *= lerp(1, dim.to ?? 0.45, prog(f, dim.at, D.fade, ease.out)); // older elements dim, they do not leave
        el.style.opacity = Math.round(o * 1000) / 1000;
      },
    };
  }

  /** Number that follows a driver. value(f) returns the number to show; keep it locked to what it measures. */
  function counter({ x, y, value, at = 0, size = 44, color = T.negData, unit = '', format = (v) => Math.round(v).toLocaleString('en-US'), align = 'right' }) {
    const num = h('div', { fontSize: size * L.scale, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1, color });
    const un = h('div', { fontSize: 16 * L.scale, fontWeight: 600, color, marginTop: 4, text: unit, textAlign: align });
    const el = h('div', { position: 'absolute', textAlign: align }, [num, un]);
    return {
      el, update(f) {
        const p = typeof x === 'function' ? { x: x(f), y: y(f) } : { x, y };
        el.style.left = px(p.x); el.style.top = px(p.y);
        el.style.transform = `translate(${align === 'right' ? '-100%' : align === 'center' ? '-50%' : '0'},-50%)`;
        el.style.opacity = prog(f, at, D.fade, ease.out);
        num.textContent = format(value(f));
      },
    };
  }

  /** White list card. rows: [{title, sub, at, state:'on'|'off'|'no'}] (green tick / empty dot / red cross); highlight: {row, at, badge, tone:'pos'|'neg'} dims the others. */
  function listCard(sc, { x = 180, y = 380, w = 720, eyebrow = '', rows = [], at = sc.from, highlight = null }) {
    const el = h('div', { position: 'absolute', left: x, top: y, width: w, background: T.card, borderRadius: 22, padding: '22px 14px 14px', boxSizing: 'border-box', boxShadow: '0 30px 80px rgba(40,30,60,0.09), 0 4px 14px rgba(40,30,60,0.05)', transformOrigin: '50% 50%' });
    const eb = h('div', { fontFamily: 'var(--mono)', fontSize: 13, letterSpacing: '0.2em', color: T.muted, margin: '0 0 14px 14px', text: eyebrow.toUpperCase() });
    eb.dataset.decor = 'eyebrow';
    el.append(eb);
    const hiNeg = highlight && highlight.tone === 'neg';
    const R = rows.map((r, i) => {
      const dot = h('div', { width: 26, height: 26, borderRadius: 13, flex: '0 0 26px', background: r.state === 'on' ? T.accent : r.state === 'no' ? T.negData : T.hair, color: '#fff', fontSize: 15, fontWeight: 800, textAlign: 'center', lineHeight: '26px', text: r.state === 'on' ? '✓' : r.state === 'no' ? '✕' : '' });
      dot.dataset.decor = 'icon';
      const badge = h('div', { marginLeft: 'auto', padding: '6px 11px', borderRadius: 999, background: hiNeg ? T.negData : T.accent, color: '#fff', fontSize: 16, fontWeight: 700, opacity: 0, text: highlight && highlight.row === i ? highlight.badge || '' : '' });
      const box = h('div', { display: 'flex', alignItems: 'center', gap: 16, padding: '14px 16px', marginTop: i ? 10 : 0, borderRadius: 12, background: T.bandNeutral, border: '2px solid transparent' }, [
        dot, h('div', {}, [h('div', { fontSize: 25, fontWeight: 600, letterSpacing: '-0.015em', text: r.title }), h('div', { fontSize: 16, fontWeight: 500, color: T.muted, marginTop: 5, text: r.sub || '' })]), badge,
      ]);
      el.append(box);
      return { ...r, box, badge };
    });
    return {
      el, update(f) {
        const p = prog(f, at, D.cardIn, ease.out);
        el.style.opacity = p;
        el.style.transform = `scale(${Math.round(lerp(0.95, 1, p) * 10000) / 10000})`;
        R.forEach((r, i) => {
          let o = prog(f, r.at, D.fade, ease.out);
          if (highlight) {
            const hp = prog(f, highlight.at, 24, ease.out);
            if (i === highlight.row) { r.box.style.background = mix(T.bandNeutral, hiNeg ? T.bandNeg : T.bandPos, hp); r.box.style.borderColor = mix(T.bandNeutral, hiNeg ? T.negData : T.accent, hp); r.badge.style.opacity = hp; }
            else o *= lerp(1, 0.45, hp);
          }
          r.box.style.opacity = Math.round(o * 1000) / 1000;
        });
      },
    };
  }

  /** Closing card: "Follow @handle for more" with an underline under the handle only. */
  function endCard({ from, handle = brand.handle || '@yourhandle', before = brand.endBefore ?? 'Follow', after = brand.endAfter ?? 'for more' } = {}) {
    return scene({ id: 'end', kind: 'type', from, captions: false, exit: 'cut' }, (s) => {
      const hs = h('span', { position: 'relative', text: handle });
      const bar = h('div', { position: 'absolute', left: '50%', bottom: -11, height: 3, background: T.ink, borderRadius: 2 });
      hs.append(bar);
      const el = h('div', { position: 'absolute', left: 0, width: L.W, textAlign: 'center', fontSize: 40 * L.scale, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1 }, [document.createTextNode(before + ' '), hs, document.createTextNode(' ' + after)]);
      el.style.top = px(L.typeCenterY - 4);
      let w = 0;
      s.scene.finals.push(() => { w = hs.offsetWidth; });
      s.custom(el, (f) => {
        const p = prog(f, from, D.endCard, ease.out);
        el.style.opacity = p; el.style.color = mix(T.muted, T.ink, p);
        const bw = w * prog(f, from + 6, 18, ease.out);
        bar.style.width = px(bw); bar.style.marginLeft = px(-bw / 2);
      });
    });
  }

  const api = { L, T, W, D, root, scene, endCard, finalize, renderAt, data, brand, get frames() { return total; }, get sceneList() { return scenes.map((s) => ({ id: s.id, kind: s.kind, from: s.from, to: s.to, title: s.titles.map((t) => t.text).join(' → ') })); }, h, svg };
  return api;
}

export { h, svg, px, prog, ease, lerp, mix, clamp01, FPS };
