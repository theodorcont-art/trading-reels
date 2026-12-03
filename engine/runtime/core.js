// Core of the reel runtime. Everything on screen is a pure function of the frame number:
// no CSS transitions, no timers, no randomness. renderAt(f) can be called in any order.

export const FPS = 60;

// ---------- math ----------
export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  linear: (t) => t,
  out: (t) => 1 - Math.pow(1 - t, 3), // default for things arriving
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  draw: (t) => 1 - Math.pow(1 - t, 2.4), // chart draw-on, fitted to the reference curve
  in: (t) => t * t * t, // things leaving
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), // re-pose, camera
  back: (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2), // rare pill pop only
};
/** 0..1 progress of an animation that starts at `start` and lasts `dur` frames. */
export const prog = (f, start, dur, e = ease.out) => e(clamp01((f - start) / Math.max(1, dur)));

const hex = (h) => {
  const s = h.replace('#', '');
  const n = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
};
export const mix = (a, b, t) => {
  const A = hex(a), B = hex(b);
  return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`;
};
const r2 = (x) => Math.round(x * 100) / 100;
export const px = (x) => r2(x) + 'px';

// ---------- dom ----------
export function h(tag, style = {}, children = []) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(style)) {
    if (k === 'text') el.textContent = v;
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else el.style[k] = typeof v === 'number' && !['opacity', 'zIndex', 'fontWeight', 'lineHeight', 'flex'].includes(k) ? v + 'px' : v;
  }
  for (const c of [].concat(children)) if (c) el.append(c);
  return el;
}
const SVGNS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, children = []) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) el.append(c);
  return el;
}

// ---------- layout zones ----------
// 1:1 is measured from the reference reels. 9:16 is our own adaptation (no reference exists).
export function layoutFor(format) {
  if (format === '9:16') {
    const s = 1.22; // type scale so text reads the same on a taller canvas
    return {
      format, W: 1080, H: 1920, scale: s,
      titleY: 338, titleSize: 34 * s, underlineY: 374,
      contextY: 452, stage: { x0: 50, y0: 500, x1: 1030, y1: 1420 },
      captionY: 1512, captionSize: 28 * s, typeCenterY: 880, typeX: 110,
    };
  }
  return {
    format: '1:1', W: 1080, H: 1080, scale: 1,
    titleY: 78, titleSize: 34, underlineY: 103,
    contextY: 170, stage: { x0: 50, y0: 215, x1: 1030, y1: 905 },
    captionY: 1012, captionSize: 28, typeCenterY: 540, typeX: 190,
  };
}

// ---------- theme ----------
export const LIGHT = {
  bg: '#FFFFFF', ink: '#0F0F10', caption: '#2D2D2D', dim: '#6B6A6D', muted: '#8E8E92', ghost: '#E4E1E8',
  accent: '#52885A', accentDark: '#3E6F47', accentPale: '#C9DCCB',
  up: '#82C08A', down: '#8E8D92',
  bandPos: '#E6F0E4', bandNeutral: '#F1F0F3', bandNeg: '#F8ECEC',
  neg: '#CD4A56', negPale: '#E2A2A8', negData: '#A9343F',
  pill: '#151415', pillText: '#FFFFFF', card: '#FFFFFF', hair: '#E9E7EC',
};
export const DARK = {
  ...LIGHT,
  bg: '#0A0C13', ink: '#F9FBFF', caption: '#F2F3F7', dim: '#A3A8AD', muted: '#8E9397', ghost: '#272935',
  accent: '#6DCE87', accentDark: '#6DCE87', accentPale: '#2C4A36', up: '#6BCF87', down: '#E2505D',
  bandPos: '#15261C', bandNeutral: '#181B22', bandNeg: '#2A1519', neg: '#DD555F', negPale: '#7A3A40', negData: '#DD555F',
  pill: '#F9FBFF', pillText: '#0A0C13', card: '#14191F', hair: '#262B33',
};

// ---------- word timing ----------
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9%$]+/g, '');
/**
 * Word clock. `words` = [{w, t0, t1}] in seconds, from forced alignment of the script.
 * seq(phrase) walks forward through the voiceover, so writing the script in order gives each
 * on-screen word its spoken frame without anyone typing a timestamp.
 */
export function wordClock(words) {
  const toks = words.map((x) => ({ n: norm(x.w), f0: Math.round(x.t0 * FPS), f1: Math.round(x.t1 * FPS) })).filter((x) => x.n);
  let cursor = 0;
  const find = (phrase, from) => {
    const want = phrase.split(/\s+/).map(norm).filter(Boolean);
    for (let i = from; i <= toks.length - want.length; i++) {
      let ok = true;
      for (let j = 0; j < want.length; j++) if (toks[i + j].n !== want[j]) { ok = false; break; }
      if (ok) return i;
    }
    return -1;
  };
  // at() and seq() walk forward only. A phrase that exists but lies behind the cursor is an error, never a
  // silent jump back: that would give a row the timing of an earlier sentence.
  const locate = (phrase, shown = phrase) => {
    const i = find(phrase, cursor);
    if (i >= 0) return i;
    if (find(phrase, 0) < 0) throw new Error(`word clock: "${shown}" is not in the voiceover`);
    const here = toks.slice(Math.max(0, cursor - 3), cursor).map((x) => x.n).join(' ');
    throw new Error(`word clock: "${shown}" was spoken before the point already reached ("… ${here}"). s.say() walks forward: call phrases in script order, or call W.rewind() first if the repeat is intended`);
  };
  const findNth = (phrase, nth) => {
    let i = -1, from = 0;
    for (let n = 0; n < nth; n++) { i = find(phrase, from); if (i < 0) break; from = i + 1; }
    if (i < 0) throw new Error(`word clock: "${phrase}" (#${nth}) is not in the voiceover`);
    return i;
  };
  const api = {
    tokens: toks,
    end: toks.length ? toks[toks.length - 1].f1 : 0,
    /** start frame of the next occurrence of `phrase` at or after the cursor; moves the cursor past it */
    at(phrase) {
      const i = locate(phrase);
      cursor = i + phrase.split(/\s+/).filter((x) => norm(x)).length;
      return toks[i].f0;
    },
    /** like at() but returns one {t, at, end} per visible word of the phrase */
    seq(phrase) {
      const vis = phrase.split(/\s+/).filter(Boolean);
      const spoken = vis.filter((x) => norm(x));
      const i = locate(spoken.join(' '), phrase);
      cursor = i + spoken.length;
      let k = i, last = toks[i].f0;
      return vis.map((t) => {
        if (!norm(t)) return { t, at: last, end: last };
        const tk = toks[k++];
        last = tk.f0;
        return { t, at: tk.f0, end: tk.f1 };
      });
    },
    /** end frame of the phrase (use to make long animations LAND on a word) */
    endOf(phrase) {
      const s = api.seq(phrase);
      return s[s.length - 1].end;
    },
    /** frame of a phrase without moving the cursor */
    peek(phrase, nth = 1) { return toks[findNth(phrase, nth)].f0; },
    /** frame the LAST word of a phrase ends, without moving the cursor (to land a long animation on a word) */
    peekEnd(phrase, nth = 1) {
      const n = phrase.split(/\s+/).map(norm).filter(Boolean).length;
      return toks[findNth(phrase, nth) + n - 1].f1;
    },
    rewind(to = 0) { cursor = to; },
  };
  return api;
}

// ---------- captions ----------
/** Split the voiceover into one-line caption chunks: sentence by sentence, balanced, max ~29 chars. */
export function captionChunks(words, maxChars = 31) {
  const out = [];
  let sent = [];
  const flush = () => {
    if (!sent.length) return;
    const text = sent.map((x) => x.w).join(' ');
    const n = Math.max(1, Math.ceil(text.length / maxChars));
    const target = text.length / n;
    let cur = [], len = 0, made = 0;
    const push = () => {
      out.push({ text: cur.map((x) => x.w).join(' '), t0: cur[0].t0, t1: cur[cur.length - 1].t1 });
      cur = []; len = 0; made++;
    };
    for (const w of sent) {
      const add = (cur.length ? 1 : 0) + w.w.length;
      // cut when the line is full, or when stopping here leaves it closer to the balanced length
      const closerWithout = Math.abs(len - target) <= Math.abs(len + add - target);
      if (cur.length && (len + add > maxChars || (made < n - 1 && closerWithout))) push();
      len += (cur.length ? 1 : 0) + w.w.length;
      cur.push(w);
    }
    if (cur.length) push();
    sent = [];
  };
  for (const w of words) {
    sent.push(w);
    if (/[.!?]["')]?$/.test(w.w)) flush();
  }
  flush();
  return out.map(({ text, t0, t1 }) => ({ text, f0: Math.round(t0 * FPS), f1: Math.round(t1 * FPS) }));
}
