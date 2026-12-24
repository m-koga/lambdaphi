// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Plots on a canvas: axes with round ticks, curves and marks; zoom and the point near =================
   Each canvas keeps the last plot drawn on it, so that it can be drawn again with the ranges the user chose by the
   zoom (412-plot-zoom.ts: the wheel, a drag, a double-click; kept until the whole plot is shown again), and the
   point of a curve or the mark near the pointer can be found for the tooltip. */
import { LANGUAGES } from './015-languages.ts';
import { LANG } from './020-i18n.ts';

export interface Curve {
  x: number[];
  y: number[];
  color: string;
  dash?: boolean;
  /** dotted and thinner (the model before linearization) */
  dot?: boolean;
  /** dash-dot (the estimate of an observer) */
  dashdot?: boolean;
  /** pale and thinner (the continuous-time control beside the digital one) */
  faint?: boolean;
  /** only a dot at each point, no line (the values at the samples) */
  dots?: boolean;
  /** its name in the tooltip (none: the label of the vertical axis) */
  name?: string;
}
interface Mark {
  x: number;
  y: number;
  color: string;
  /** a circle (a zero) instead of a cross */
  ring?: boolean;
  /** a dashed square around it (an eigenvalue no gain K moves), a dashed diamond (one no observer gain L moves) */
  square?: boolean;
  diamond?: boolean;
}
interface PlotSpec {
  curves?: Curve[];
  /** marks drawn as × (the eigenvalues) */
  marks?: Mark[];
  xLabel: string;
  yLabel: string;
  /** the x values are log10 of the quantity (a frequency): ticks at its powers of ten, the tooltip in the quantity */
  xLog?: boolean;
  /** the same scale on both axes, the origin in view, and the left half-plane shaded */
  plane?: boolean;
  /** with plane: the unit circle drawn and its inside shaded instead (the z-plane) */
  unit?: boolean;
  /** the origin in view */
  origin?: boolean;
  /** a vector field drawn as arrows on a grid: the direction at (x, y) */
  field?: (x: number, y: number) => [number, number];
  /** straight lines through the origin in the direction (dx, dy) (the eigenvectors) */
  lines?: { dx: number; dy: number; color: string }[];
  /** the limits of the design specifications: a horizontal line at y or a vertical one at x, dashed */
  guides?: { x?: number; y?: number }[];
  /** with plane: the region of the poles the specifications allow, its edges dashed: a damping ratio of at least
   *  zeta (the rays from the origin) and real parts of at most −sigma (NaN: not asked) */
  region?: { zeta: number; sigma: number };
}
/** The colour of the limits of the design specifications */
const SPEC_COLOR = '#2e7d32';
/** The place of the last plot drawn on each canvas: from the values to the pixels (CSS) and back */
interface Frame {
  X: (x: number) => number;
  Y: (y: number) => number;
  x: (px: number) => number;
  y: (py: number) => number;
}
const frames = new WeakMap<HTMLCanvasElement, Frame>();
// the last plot drawn on each canvas, and the ranges the user chose (none: from the data)
const specs = new WeakMap<HTMLCanvasElement, PlotSpec>();
const views = new WeakMap<HTMLCanvasElement, { x: [number, number]; y: [number, number] }>();
// the ranges and the area of the curves of the last plot of each canvas (for the zoom)
const boxes = new WeakMap<
  HTMLCanvasElement,
  { x0: number; x1: number; y0: number; y1: number; pw: number; ph: number }
>();
export const frameOf = (canvas: HTMLCanvasElement): Frame | undefined => frames.get(canvas);
/** The colours of the curves, in order */
export const COLORS = ['#1f5fbf', '#c62828', '#2e7d32', '#d9822b', '#7b3fa0', '#00838f', '#6d4c41', '#455a64'];

// round tick values covering [lo, hi]
function ticks(lo: number, hi: number, count = 6): number[] {
  const span = hi - lo || 1,
    raw = span / count,
    p = 10 ** Math.floor(Math.log10(raw)),
    step = [1, 2, 5, 10].map(k => k * p).find(s => s >= raw)!,
    out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step)
    out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}
// a range with a margin, never empty
function range(vals: number[], pad = 0.05): [number, number] {
  const fin = vals.filter(Number.isFinite);
  let lo = Math.min(...fin),
    hi = Math.max(...fin);
  if (!fin.length) [lo, hi] = [-1, 1];
  if (hi - lo < 1e-12 * (1 + Math.abs(hi))) [lo, hi] = [lo - 1, hi + 1];
  const m = (hi - lo) * pad;
  return [lo - m, hi + m];
}
// the text of a tick: round numbers, and powers of ten for large or small ones
const label = (v: number) =>
  v !== 0 && (Math.abs(v) >= 1e5 || Math.abs(v) < 1e-3)
    ? v
        .toExponential(2)
        .replace(/\.?0+e/, 'e')
        .replace('e+', 'e')
    : String(Number(v.toPrecision(6)));

// the place of a plot on its canvas: the context, the frame (left, top, width, height of the area of the curves),
// the ranges of the axes, and the pixel of a value
interface Box {
  g: CanvasRenderingContext2D;
  W: number;
  H: number;
  L: number;
  Tp: number;
  pw: number;
  ph: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  X: (x: number) => number;
  Y: (y: number) => number;
  font: string;
}
/** Sizes a canvas to its box at the resolution of the screen and clears it: its context, drawn in CSS pixels, and
 *  its width and height (H when it has no height yet, as before it is laid out) */
export function sizeCanvas(canvas: HTMLCanvasElement, H0 = 300) {
  const dpr = window.devicePixelRatio || 1,
    W = canvas.clientWidth || 600,
    H = canvas.clientHeight || H0;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const g = canvas.getContext('2d')!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  return { g, W, H };
}
// sizes the canvas to its box, clears it, and finds the ranges of the axes (the same scale on both in a plane)
function plotBox(canvas: HTMLCanvasElement, spec: PlotSpec): Box {
  const { g, W, H } = sizeCanvas(canvas);
  const font = LANGUAGES[LANG].font,
    L = 56,
    R = 14,
    Tp = 12,
    B = 40,
    pw = W - L - R,
    ph = H - Tp - B;
  const xs = [
      ...(spec.curves ?? []).flatMap(c => c.x),
      ...(spec.marks ?? []).map(m => m.x),
      ...(spec.unit ? [-1, 1] : []),
      ...(spec.region && spec.region.sigma > 0 ? [-spec.region.sigma] : []),
    ],
    ys = [
      ...(spec.curves ?? []).flatMap(c => c.y),
      ...(spec.marks ?? []).map(m => m.y),
      ...(spec.unit ? [-1, 1] : []),
      ...(spec.guides ?? []).flatMap(l => (l.y === undefined ? [] : [l.y])),
    ];
  const zero = spec.plane || spec.origin ? [0] : [],
    view = views.get(canvas);
  let [x0, x1] = view ? view.x : range([...xs, ...zero], spec.plane ? 0.15 : spec.origin ? 0.08 : 0),
    [y0, y1] = view ? view.y : range([...ys, ...zero], spec.plane ? 0.15 : 0.05);
  if (spec.plane) {
    // the same scale on both axes
    const k = Math.max((x1 - x0) / pw, (y1 - y0) / ph),
      cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2;
    [x0, x1] = [cx - (k * pw) / 2, cx + (k * pw) / 2];
    [y0, y1] = [cy - (k * ph) / 2, cy + (k * ph) / 2];
  }
  const X = (x: number) => L + ((x - x0) / (x1 - x0)) * pw,
    Y = (y: number) => Tp + ((y1 - y) / (y1 - y0)) * ph;
  frames.set(canvas, { X, Y, x: px => x0 + ((px - L) / pw) * (x1 - x0), y: py => y1 - ((py - Tp) / ph) * (y1 - y0) });
  boxes.set(canvas, { x0, x1, y0, y1, pw, ph });
  return { g, W, H, L, Tp, pw, ph, x0, x1, y0, y1, X, Y, font };
}
// the shaded region of stability: the unit disc (z-plane) or the left half-plane (s-plane)
function drawStableRegion({ g, L, Tp, pw, ph, x0, X, Y }: Box, spec: PlotSpec) {
  if (spec.plane && spec.unit) {
    g.fillStyle = 'rgba(46,125,50,0.07)';
    g.beginPath();
    g.arc(X(0), Y(0), X(1) - X(0), 0, 2 * Math.PI);
    g.fill();
  } else if (spec.plane && x0 < 0) {
    g.fillStyle = 'rgba(46,125,50,0.07)';
    g.fillRect(L, Tp, Math.min(X(0), L + pw) - L, ph);
  }
}
// the grid and its ticks, the axes through the origin, the frame and the labels of the axes
// the ticks of a log axis (values in log10): its decades, every other one when there are many; within one decade,
// round values of the logarithm
function logTicks(lo: number, hi: number): number[] {
  if (hi - lo < 1.5) return ticks(lo, hi, 4);
  const out: number[] = [],
    step = hi - lo > 8 ? 2 : 1;
  for (let k = Math.ceil(lo / step) * step; k <= hi + 1e-9; k += step) out.push(k);
  return out;
}
// the faint lines of 2, 3, …, 9 times each decade of a log axis
function drawLogGrid({ g, Tp, ph, x0, x1, X }: Box) {
  if (x1 - x0 > 8) return;
  g.save();
  g.strokeStyle = '#f4f3ef';
  for (let k = Math.floor(x0); k < x1; k++)
    for (let d = 2; d <= 9; d++) {
      const v = k + Math.log10(d);
      if (v < x0 || v > x1) continue;
      g.beginPath();
      g.moveTo(X(v), Tp);
      g.lineTo(X(v), Tp + ph);
      g.stroke();
    }
  g.restore();
}
function drawFrame(b: Box, spec: PlotSpec) {
  const { g, H, L, Tp, pw, ph, x0, x1, y0, y1, X, Y, font } = b;
  // grid and ticks
  g.font = `11px ${font}`;
  g.fillStyle = '#666b75';
  g.strokeStyle = '#ecebe6';
  g.lineWidth = 1;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  if (spec.xLog) drawLogGrid(b);
  for (const v of spec.xLog ? logTicks(x0, x1) : ticks(x0, x1)) {
    g.beginPath();
    g.moveTo(X(v), Tp);
    g.lineTo(X(v), Tp + ph);
    g.stroke();
    g.fillText(label(spec.xLog ? 10 ** v : v), X(v), Tp + ph + 4);
  }
  g.textAlign = 'right';
  g.textBaseline = 'middle';
  for (const v of ticks(y0, y1, 5)) {
    g.beginPath();
    g.moveTo(L, Y(v));
    g.lineTo(L + pw, Y(v));
    g.stroke();
    g.fillText(label(v), L - 5, Y(v));
  }
  // the axes through the origin, and the frame
  g.strokeStyle = '#9a9ea6';
  if (y0 < 0 && y1 > 0) {
    g.beginPath();
    g.moveTo(L, Y(0));
    g.lineTo(L + pw, Y(0));
    g.stroke();
  }
  if ((spec.plane || spec.origin) && x0 < 0 && x1 > 0) {
    g.beginPath();
    g.moveTo(X(0), Tp);
    g.lineTo(X(0), Tp + ph);
    g.stroke();
  }
  g.strokeStyle = '#c9c6bf';
  g.strokeRect(L, Tp, pw, ph);
  // labels of the axes
  g.fillStyle = '#1b1d22';
  g.font = `12px ${font}`;
  g.textAlign = 'center';
  g.textBaseline = 'bottom';
  g.fillText(spec.xLabel, L + pw / 2, H - 2);
  g.save();
  g.translate(13, Tp + ph / 2);
  g.rotate(-Math.PI / 2);
  g.textBaseline = 'middle';
  g.fillText(spec.yLabel, 0, 0);
  g.restore();
}
// a field of directions: arrows of the same length on a grid, pale, under the curves
function drawField({ g, L, Tp, pw, ph, x0, x1, y0, y1 }: Box, field: NonNullable<PlotSpec['field']>) {
  g.strokeStyle = '#b8bcc4';
  g.lineWidth = 1;
  const nx = 17,
    ny = Math.max(5, Math.round((nx * ph) / pw)),
    len = Math.min(pw / nx, ph / ny) * 0.38;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const px = L + ((i + 0.5) / nx) * pw,
        py = Tp + ((j + 0.5) / ny) * ph,
        [dx, dy] = field(x0 + ((px - L) / pw) * (x1 - x0), y1 - ((py - Tp) / ph) * (y1 - y0)),
        // the direction on the screen (y grows downwards)
        sx = (dx / (x1 - x0)) * pw,
        sy = (-dy / (y1 - y0)) * ph,
        n = Math.hypot(sx, sy);
      if (!(n > 0)) continue;
      const ux = (sx / n) * len,
        uy = (sy / n) * len;
      g.beginPath();
      g.moveTo(px - ux, py - uy);
      g.lineTo(px + ux, py + uy);
      g.moveTo(px + ux, py + uy);
      g.lineTo(px + ux - 0.45 * ux + 0.3 * uy, py + uy - 0.45 * uy - 0.3 * ux);
      g.moveTo(px + ux, py + uy);
      g.lineTo(px + ux - 0.45 * ux - 0.3 * uy, py + uy - 0.45 * uy + 0.3 * ux);
      g.stroke();
    }
}
// straight lines through the origin (eigenvectors), and the unit circle of the z-plane
function drawLines({ g, x0, x1, y0, y1, X, Y }: Box, spec: PlotSpec) {
  for (const l of spec.lines ?? []) {
    const far = (1e3 * (Math.abs(x1 - x0) + Math.abs(y1 - y0))) / (Math.hypot(l.dx, l.dy) || 1);
    g.strokeStyle = l.color;
    g.lineWidth = 1.5;
    g.setLineDash([2, 3]);
    g.beginPath();
    g.moveTo(X(-far * l.dx), Y(-far * l.dy));
    g.lineTo(X(far * l.dx), Y(far * l.dy));
    g.stroke();
  }
  if (spec.plane && spec.unit) {
    g.strokeStyle = '#2e7d32';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(X(0), Y(0), X(1) - X(0), 0, 2 * Math.PI);
    g.stroke();
  }
}
// the limits of the specifications: the guides, and the edges of the region of the poles allowed
function drawSpecs({ g, L, Tp, pw, ph, x0, x1, y0, y1, X, Y }: Box, spec: PlotSpec) {
  g.strokeStyle = SPEC_COLOR;
  g.lineWidth = 1.3;
  g.setLineDash([6, 4]);
  g.beginPath();
  for (const l of spec.guides ?? []) {
    if (l.y !== undefined) {
      g.moveTo(L, Y(l.y));
      g.lineTo(L + pw, Y(l.y));
    }
    if (l.x !== undefined) {
      g.moveTo(X(l.x), Tp);
      g.lineTo(X(l.x), Tp + ph);
    }
  }
  const z = spec.region?.zeta ?? NaN,
    s = spec.region?.sigma ?? NaN,
    far = 2 * (Math.abs(x1 - x0) + Math.abs(y1 - y0));
  if (z > 0 && z <= 1) {
    const w = Math.sqrt(1 - z * z);
    for (const sign of [1, -1]) {
      g.moveTo(X(0), Y(0));
      g.lineTo(X(-far * z), Y(sign * far * w));
    }
  }
  if (s > 0) {
    g.moveTo(X(-s), Y(y1));
    g.lineTo(X(-s), Y(y0));
  }
  g.stroke();
  g.setLineDash([]);
}
// the curves: lines (solid, dashed, dotted, faint) or dots
function drawCurves({ g, X, Y }: Box, curves: NonNullable<PlotSpec['curves']>) {
  for (const c of curves) {
    if (c.dots) {
      g.fillStyle = c.color;
      c.x.forEach((x, i) => {
        g.beginPath();
        g.arc(X(x), Y(c.y[i]), 2.6, 0, 2 * Math.PI);
        g.fill();
      });
      continue;
    }
    g.globalAlpha = c.faint ? 0.45 : 1;
    g.strokeStyle = c.color;
    g.lineWidth = c.faint ? 1.5 : c.dot ? 2.5 : 2;
    g.setLineDash(c.dot ? [1.5, 3] : c.dashdot ? [8, 3, 2, 3] : c.dash ? [6, 4] : []);
    g.beginPath();
    c.x.forEach((x, i) => (i ? g.lineTo(X(x), Y(c.y[i])) : g.moveTo(X(x), Y(c.y[i]))));
    g.stroke();
    g.globalAlpha = 1;
  }
  g.setLineDash([]);
}
// the marks: crosses or rings; marks at the same place (repeated eigenvalues) are drawn once, with their number
function drawMarks({ g, X, Y, font }: Box, marks: NonNullable<PlotSpec['marks']>) {
  const seen = new Map<string, number>();
  for (const m of marks) {
    const key = `${m.ring ? 'o' : 'x'}${m.color}${Math.round(X(m.x))},${Math.round(Y(m.y))}`,
      count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    if (count > 1) {
      g.fillStyle = m.color;
      g.font = `bold 12px ${font}`;
      g.textAlign = 'left';
      g.textBaseline = 'bottom';
      g.clearRect(X(m.x) + 7, Y(m.y) - 21, 14, 14);
      g.fillText(String(count), X(m.x) + 8, Y(m.y) - 7);
      continue;
    }
    const px = X(m.x),
      py = Y(m.y),
      r = 6;
    g.strokeStyle = m.color;
    g.lineWidth = 2.5;
    g.beginPath();
    if (m.ring) {
      g.arc(px, py, r, 0, 2 * Math.PI);
      g.stroke();
      continue;
    }
    g.moveTo(px - r, py - r);
    g.lineTo(px + r, py + r);
    g.moveTo(px - r, py + r);
    g.lineTo(px + r, py - r);
    g.stroke();
    markFrames(g, m, px, py);
  }
}
// the dashed frames of an eigenvalue that a gain cannot move
function markFrames(g: CanvasRenderingContext2D, m: Mark, px: number, py: number) {
  if (!m.square && !m.diamond) return;
  g.lineWidth = 1.5;
  g.setLineDash([3, 2]);
  if (m.square) g.strokeRect(px - 10, py - 10, 20, 20);
  if (m.diamond) {
    g.beginPath();
    g.moveTo(px, py - 15);
    g.lineTo(px + 15, py);
    g.lineTo(px, py + 15);
    g.lineTo(px - 15, py);
    g.closePath();
    g.stroke();
  }
  g.setLineDash([]);
}

/** Draws a plot on a canvas (sized to its box on the page) */
export function drawPlot(canvas: HTMLCanvasElement, spec: PlotSpec) {
  specs.set(canvas, spec);
  const b = plotBox(canvas, spec),
    { g, L, Tp, pw, ph } = b;
  drawStableRegion(b, spec);
  drawFrame(b, spec);
  // curves and marks, clipped to the frame
  g.save();
  g.beginPath();
  g.rect(L, Tp, pw, ph);
  g.clip();
  if (spec.field) drawField(b, spec.field);
  drawLines(b, spec);
  drawSpecs(b, spec);
  drawCurves(b, spec.curves ?? []);
  drawMarks(b, spec.marks ?? []);
  g.restore();
}

// the plot of a canvas drawn again (with the ranges chosen)
const redraw = (canvas: HTMLCanvasElement) => {
  const spec = specs.get(canvas);
  if (spec) drawPlot(canvas, spec);
};
// the ranges of a canvas set and drawn (a plane keeps the same scale on both axes: both change together)
function setView(canvas: HTMLCanvasElement, x: [number, number], y: [number, number]) {
  if (![...x, ...y].every(Number.isFinite) || x[1] - x[0] < 1e-12 || y[1] - y[0] < 1e-12) return;
  views.set(canvas, { x, y });
  redraw(canvas);
}
/** Zooms the plot of a canvas by the factor f (> 1: in) about the point (px, py) (CSS pixels on the canvas), on the
 *  axes asked (a plane: always both) */
export function zoomPlot(canvas: HTMLCanvasElement, f: number, px: number, py: number, ax = { x: true, y: true }) {
  const b = boxes.get(canvas),
    fr = frames.get(canvas);
  if (!b || !fr) return;
  const both = specs.get(canvas)?.plane,
    cx = fr.x(px),
    cy = fr.y(py),
    fx = both || ax.x ? f : 1,
    fy = both || ax.y ? f : 1;
  setView(canvas, [cx - (cx - b.x0) / fx, cx + (b.x1 - cx) / fx], [cy - (cy - b.y0) / fy, cy + (b.y1 - cy) / fy]);
}
/** Moves the plot of a canvas by (dx, dy) CSS pixels (the curves follow the pointer) */
export function panPlot(canvas: HTMLCanvasElement, dx: number, dy: number) {
  const b = boxes.get(canvas);
  if (!b) return;
  const vx = (-dx / b.pw) * (b.x1 - b.x0),
    vy = (dy / b.ph) * (b.y1 - b.y0);
  setView(canvas, [b.x0 + vx, b.x1 + vx], [b.y0 + vy, b.y1 + vy]);
}
/** Shows the whole plot of a canvas again (the ranges from the data) */
export function fitPlot(canvas: HTMLCanvasElement) {
  if (!views.delete(canvas)) return;
  redraw(canvas);
}
/** Whether the user chose the ranges of the plot of a canvas */
export const zoomed = (canvas: HTMLCanvasElement) => views.has(canvas);
/** The point of a curve or the mark nearest (px, py) within reach pixels, with the labels of the axes (null: none) */
export function pointNear(canvas: HTMLCanvasElement, px: number, py: number, reach = 10) {
  const spec = specs.get(canvas),
    fr = frames.get(canvas),
    b = boxes.get(canvas);
  if (!spec || !fr || !b) return null;
  let best: { x: number; y: number; color: string; name?: string } | null = null,
    dist = reach;
  const near = (x: number, y: number, color: string, name?: string) => {
    if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) return;
    const d = Math.hypot(fr.X(x) - px, fr.Y(y) - py);
    if (d < dist) [best, dist] = [{ x, y, color, name }, d];
  };
  for (const c of spec.curves ?? []) c.x.forEach((x, i) => near(x, c.y[i], c.color, c.name));
  for (const m of spec.marks ?? []) near(m.x, m.y, m.color);
  const found = best as { x: number; y: number; color: string; name?: string } | null;
  return (
    found && {
      ...found,
      x: spec.xLog ? 10 ** found.x : found.x,
      xLabel: spec.xLabel,
      yLabel: spec.yLabel,
      plane: !!spec.plane,
    }
  );
}
