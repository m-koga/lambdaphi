// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The block diagram of the whole system =================
   Drawn (as SVG text, no page) from the parts the settings use, so that it gets shorter without them. Top row, left
   to right: r -> [N] or [sum -> ∫ -> k_I] -> [sum with −K x] -> u -> [ZOH] -> [+ d] -> plant (ẋ = Ax + Bu,
   y = Cx + Du) -> y -> [+ n]. Below: the state x (or its estimate x̂ from the observer, which takes u and the measured
   output) through K back to the sum; with the integrator the output followed back to its sum. Digital control puts
   the controller in a dashed box with the sampling period, a sampler where the measurements enter it and the
   zero-order hold where u leaves it. Each part names the input of the settings it is set by (data-go: its id), so
   that the page can go there (434-block-view.ts). */
import { T } from './020-i18n.ts';
import { type Control, type ObserverKind, traitsOf } from './059-kinds.ts';
import type { Settings } from './060-state.ts';

/** The parts of the block diagram the settings use */
export interface DiagramParts {
  control: Control;
  observer: ObserverKind;
  /** the saturation of the input, the disturbance d, the measurement noise n, the zero-order hold (digital control)
   *  with its period T */
  sat: boolean;
  d: boolean;
  n: boolean;
  zoh: boolean;
  T: number;
  /** the plant simulated differs from the model of the design */
  mismatch: boolean;
}
/** The parts of the block diagram of the settings st */
export const partsOf = (st: Settings): DiagramParts => ({
  control: st.control,
  observer: st.observer,
  sat: st.sat.on,
  d: st.dist.kind !== 'none',
  n: st.noise > 0,
  zoh: st.sample.on,
  T: st.sample.T,
  mismatch: st.mismatch && st.model !== 'custom' && st.model !== 'tf',
});

const INK = '#1b1d22',
  GRAY = '#666b75',
  IT = ' font-style="italic"',
  MID = ' text-anchor="middle"',
  SMALL = ' font-size="11" fill="#666b75"',
  Y = 70, // the top row
  FB = 160, // the feedback of the state
  FB2 = 210; // the output followed back to the integrator
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// the width of a text of the given size (px), roughly: a wide character (Japanese) as wide as the size
const textW = (t: string, size: number) =>
  [...t].reduce((w, c) => w + (c.charCodeAt(0) > 0x2e80 ? size : 0.6 * size), 0);
// subscripts in the text of the SVG
const sub = (base: string, s: string) => `${base}<tspan font-size="11" dy="4">${s}</tspan><tspan dy="-4"></tspan>`;

// the pen: lines (with an arrow by default), shapes, text, the parts that go to their settings, and the SVG of all
function pen() {
  const L: string[] = [],
    X: string[] = [],
    G: string[] = [],
    D: string[] = [];
  return {
    line: (pts: number[], arrow = true) =>
      L.push(`<polyline points="${pts.join(',')}"${arrow ? ' marker-end="url(#ar)"' : ''}/>`),
    raw: (svg: string) => L.push(svg),
    rect: (x: number, y: number, w: number, h: number) =>
      L.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`),
    dashed: (x: number, y: number, w: number, h: number) =>
      L.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" stroke="${GRAY}" stroke-dasharray="6 4"/>`),
    sum: (cx: number, cy: number) => L.push(`<circle cx="${cx}" cy="${cy}" r="12"/>`),
    dot: (cx: number, cy: number) => D.push(`<circle cx="${cx}" cy="${cy}" r="3" fill="${INK}"/>`),
    text: (x: number, y: number, t: string, attrs = '') => X.push(`<text x="${x}" y="${y}"${attrs}>${t}</text>`),
    // a part that goes to the input `id` of the settings, named `name`
    go: (x: number, y: number, w: number, h: number, id: string, name: string) => {
      const t = esc(T('Show the settings of {c}', { c: T(name) }));
      G.push(
        `<rect class="dg-go" data-go="${id}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="transparent" stroke="none" tabindex="0" role="button" aria-label="${t}"><title>${t}</title></rect>`,
      );
    },
    svg: (w: number, h: number) =>
      `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" font-family="Noto Sans JP, sans-serif">` +
      '<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      `<path d="M0,0 L10,5 L0,10 z" fill="${INK}"/></marker></defs>` +
      `<g stroke="${INK}" stroke-width="1.6" fill="none">${L.join('')}</g>${D.join('')}` +
      `<g font-size="15" fill="${INK}">${X.join('')}</g>${G.join('')}</svg>`,
  };
}
type Pen = ReturnType<typeof pen>;
// a block of width w centred on the row y, from x, with its text
function block(d: Pen, x: number, y: number, w: number, text: string, id: string, name: string, attrs = IT) {
  d.rect(x, y - 20, w, 40);
  d.text(x + w / 2, y + 6, text, MID + attrs);
  d.go(x, y - 20, w, 40, id, name);
  return x + w;
}
// a summing point at cx on the row y, its signs: + from the left, − from below
function sumPoint(d: Pen, cx: number, y: number) {
  d.sum(cx, y);
  d.text(cx - 20, y - 6, '+', ' font-size="12"');
  d.text(cx + 4, y + 28, '−', ' font-size="14"');
}
// a signal added from above at cx (d, n): its arrow, summing point and name
function added(d: Pen, cx: number, name: string, id: string, title: string) {
  d.line([cx, 18, cx, Y - 12]);
  d.sum(cx, Y);
  d.text(cx + 7, 22, name, IT);
  d.go(cx - 8, 6, 28, 50, id, title);
}
// a sampler on a line from the right, at x on the row y: a switch with the period T
function sampler(d: Pen, x: number, y: number) {
  const c = x + 16;
  d.line([c + 6, y, c - 6, y - 9], false);
  d.text(c, y + 18, 'T', MID + IT + ' font-size="12"');
}

// the controller before u: the precompensator N, or the integrator of the error with its gain; the sum with −K x.
// Returns where u starts, the summing point of u (null without a state feedback) and of the error
function controller(d: Pen, p: DiagramParts) {
  let cur = 22;
  // with no control the input of the settings is u itself
  d.text(14, Y - 8, p.control === 'none' ? 'u' : 'r', IT);
  d.go(4, Y - 26, 26, 30, 'inputKind', 'Reference (input)');
  let ex: number | null = null;
  if (traitsOf(p.control).precomp) {
    d.line([cur, Y, cur + 32, Y]);
    cur = block(d, cur + 34, Y, 44, 'N', 'control', 'Control');
  } else if (traitsOf(p.control).integrator) {
    ex = cur + 44;
    d.line([cur, Y, ex - 13, Y]);
    sumPoint(d, ex, Y);
    d.line([ex + 12, Y, ex + 40, Y]);
    d.text(ex + 20, Y - 8, 'e', IT);
    cur = block(d, ex + 42, Y, 40, '∫', 'control', 'Control', '');
    d.line([cur, Y, cur + 24, Y]);
    cur = block(d, cur + 26, Y, 46, sub('k', 'I'), 'control', 'Control');
  }
  if (p.control === 'none') return { cur, sx: null, ex };
  const sx = cur + 40;
  d.line([cur, Y, sx - 13, Y]);
  sumPoint(d, sx, Y);
  return { cur: sx + 12, sx, ex };
}

// where the parts of the controller are: u starts at u0, its sum (sx) and that of the error (ex), K below the sum
// (kx), the observer right of it (obsL) under the branch of u to it (ub)
interface Places {
  u0: number;
  sx: number | null;
  ex: number | null;
  kx: number | null;
  obs: boolean;
  obsL: number;
  ub: number;
}
// the top row after u: [ZOH] -> [+ d] -> plant -> y -> [+ n] -> the measured output. Returns the left edge of the
// plant, the branch of the measured output, the end of the row and the right edge of the digital controller
function forward(d: Pen, p: DiagramParts, c: Places) {
  let cur = c.u0;
  // each part starts past the branch of u to the observer
  const after = () => Math.max(cur, c.ub) + 28;
  if (p.control !== 'none') d.text(c.u0 + 10, Y - 8, 'u', IT);
  if (c.obs) d.dot(c.ub, Y);
  // the zero-order hold, at the edge of the digital controller
  let boxR = 0;
  if (p.zoh) {
    const zl = after() + 2;
    d.line([cur, Y, zl - 2, Y]);
    cur = block(d, zl, Y, Math.max(56, textW(T('ZOH'), 15) + 18), esc(T('ZOH')), 'sampleOn', 'Digital control', '');
    boxR = Math.max(cur, c.obs ? c.obsL + 116 : 0, c.kx === null ? 0 : c.kx + 25) + 10;
  }
  if (p.sat) {
    // the saturation: its block with the curve of a limit, named above it
    const sl = after() + 2;
    d.line([cur, Y, sl - 2, Y]);
    d.rect(sl, Y - 20, 56, 40);
    d.raw(
      `<polyline points="${sl + 9},${Y + 11} ${sl + 20},${Y + 11} ${sl + 36},${Y - 11} ${sl + 47},${Y - 11}" stroke-width="1.4"/>`,
    );
    d.text(sl + 28, Y - 27, esc(T('Saturation')), MID + SMALL);
    d.go(sl, Y - 20, 56, 40, 'satOn', 'Actuator saturation');
    cur = sl + 56;
  }
  if (p.d) {
    const cx = after() + 12;
    d.line([cur, Y, cx - 13, Y]);
    added(d, cx, 'd', 'distKind', 'Disturbance');
    cur = cx + 12;
  }
  const pl = after() + 2;
  d.line([cur, Y, pl - 2, Y]);
  d.rect(pl, Y - 27, 150, 54);
  // ẋ: a dot placed over x (the letter with its dot is not drawn well by every font)
  d.text(
    pl + 75,
    Y - 4,
    'x<tspan dx="-0.4em" dy="-0.6em" font-style="normal">·</tspan><tspan dx="-0.1em" dy="0.6em"> = Ax + Bu</tspan>',
    MID + IT,
  );
  d.text(pl + 75, Y + 17, 'y = Cx + Du', MID + IT);
  d.text(pl + 75, Y - 34, esc(T('Plant')), MID + SMALL);
  if (p.mismatch) d.text(pl + 75, Y + 42, esc(T('(differs from the model)')), MID + SMALL);
  d.go(pl, Y - 27, 150, 54, 'model', 'Plant');
  cur = pl + 150;
  d.text(cur + 10, Y - 8, 'y', IT);
  if (p.n) {
    d.line([cur, Y, cur + 46, Y]);
    added(d, cur + 58, 'n', 'noise', 'Noise');
    cur += 70;
  }
  // the measured output: its branch to the observer and to the integrator, and the end of the top row
  const mb = cur + 34,
    end = mb + 44;
  d.line([cur, Y, end, Y]);
  if (p.n) d.text(end + 6, Y + 5, sub('y', 'm'), IT);
  if (c.obs || c.ex !== null) d.dot(mb, Y);
  return { pl, mb, end, boxR };
}
// the bottom rows: −K times the state (or its estimate from the observer) back to the sum of u, the output followed
// back to the integrator, with a sampler where they enter the digital controller (its right edge boxR)
function feedback(d: Pen, p: DiagramParts, c: Places, f: ReturnType<typeof forward>) {
  const { sx, ex, kx, obs, obsL, ub } = c,
    { pl, mb, boxR } = f;
  if (kx !== null && sx !== null) {
    block(d, kx - 25, FB, 50, 'K', 'control', 'Control');
    d.line([kx - 25, FB, sx, FB, sx, Y + 12]);
    if (!obs) {
      d.line([pl + 75, Y + 27, pl + 75, FB, kx + 25, FB]);
      d.text(pl + 82, p.mismatch ? Y + 62 : Y + 46, 'x', IT);
      if (p.zoh) sampler(d, boxR, FB);
    }
  }
  if (obs) {
    // the observer: u from above, the measured output from the right, x̂ to the left
    d.rect(obsL, FB - 22, 116, 44);
    d.text(obsL + 58, FB + 6, esc(T('Observer')), MID + ' font-size="13"');
    d.go(obsL, FB - 22, 116, 44, 'observer', 'Observer');
    d.line([ub, Y, ub, FB - 23]);
    d.line([mb, Y, mb, FB, obsL + 117, FB]);
    if (p.zoh) sampler(d, boxR, FB);
    if (kx !== null) d.line([obsL, FB, kx + 26, FB]);
    else d.line([obsL, FB, obsL - 50, FB]);
    d.text(obsL - 24, FB - 8, 'x̂', MID + IT);
  }
  if (ex !== null) {
    if (obs) d.dot(mb, FB);
    d.line([mb, obs ? FB : Y, mb, FB2, ex, FB2, ex, Y + 12]);
    if (p.zoh) sampler(d, boxR, FB2);
  }
}

/** The block diagram of the parts: its SVG, width and height */
export function diagramOf(p: DiagramParts): { svg: string; w: number; h: number } {
  const d = pen(),
    { cur: u0, sx, ex } = controller(d, p),
    obs = p.observer !== 'none',
    kx = sx === null ? null : sx + 60,
    obsL = obs ? (kx === null ? u0 + 50 : kx + 55) : 0,
    c: Places = { u0, sx, ex, kx, obs, obsL, ub: obs ? obsL + 28 : u0 },
    f = forward(d, p, c);
  feedback(d, p, c, f);
  const h = ex !== null ? FB2 + 24 : sx !== null || obs ? FB + 40 : Y + 50;
  if (p.zoh && (sx !== null || obs)) {
    // the digital controller and its sampling period
    const left = ex !== null ? ex - 26 : traitsOf(p.control).precomp ? 50 : sx !== null ? sx - 26 : obsL - 60;
    d.dashed(left, 26, f.boxR - left, h - 30);
    d.text(left + 4, 20, esc(T('Digital controller (T = {T} s)', { T: String(p.T) })), SMALL);
  }
  const w = f.end + 40;
  return { svg: d.svg(w, h), w, h };
}
