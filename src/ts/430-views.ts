// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The views: the time response, the eigenvalues and the state equation ================= */
import { T } from './020-i18n.ts';
import { type Complex, eigenvector, type Mat } from './030-matrix.ts';
import type { InputError } from './040-parser.ts';
import { fmt, fmtComplex } from './045-format.ts';
import type { Poly } from './055-poly.ts';
import { S, type Settings, type System } from './060-state.ts';
import { heldCurves, stabilityOf, type Response } from './070-response.ts';
import { specLimits } from './109-specs.ts';
import { $, esc } from './400-dom.ts';
import { texFrac, texMatrix, texPoly } from './046-tex.ts';
import { texSpan } from './407-tex.ts';
import { COLORS, type Curve, drawPlot } from './410-plot.ts';
import type { Result } from './102-results.ts';
import { addView } from './411-panel-views.ts';

// the held responses (Compare & reset), put first so that the current response is drawn over them: the kinds of
// series shown (states, outputs, inputs), with the label of the response in their names, and one entry each in the
// legend
function addHeld(curves: Curve[], legend: string[], st: Settings) {
  const held = heldCurves(st.plot, n => T('Held {n}', { n }));
  curves.push(...held.curves);
  for (const h of held.legend) legend.push(`<span><i style="border-color:${h.color}"></i>${esc(h.label)}</span>`);
}
/** Draws the time response: the curves chosen in the settings, each with its entry in the legend; nl, the response
 *  of the model before linearization, dotted in the same colours; under them, the held responses (Compare & reset),
 *  each in its grey with one entry in the legend */
function drawTime(
  sys: System,
  r: Response,
  st: Settings,
  nl: Response | null,
  joined: { r: number[]; d: number[] } | null = null,
  servo = false,
  ks: number[] | null = null,
  cont: Response | null = null,
  guides: { x?: number; y?: number }[] = [],
) {
  const curves: Curve[] = [],
    legend: string[] = [];
  let c = 0;
  addHeld(curves, legend, st);
  // with digital control: the values at the samples as dots (when they are not too many), and the same series
  // under the continuous-time control, pale
  const dots = ks && ks.length <= 200 ? ks : null;
  const add = (vals: number[][], other: number[][] | null, names: string[], dash: boolean, ctn?: number[][]) =>
    names.forEach((name, i) => {
      const color = COLORS[c++ % COLORS.length];
      curves.push({ x: r.t, y: vals.map(v => v[i]), color, dash, name });
      legend.push(`<span><i class="${dash ? 'dash' : ''}" style="border-color:${color}"></i>${esc(name)}</span>`);
      if (dots && !(vals === r.u))
        curves.push({ x: dots.map(k => r.t[k]), y: dots.map(k => vals[k][i]), color, dots: true, name });
      if (cont && ctn) {
        curves.push({
          x: cont.t,
          y: ctn.map(v => v[i]),
          color,
          faint: true,
          name: T('{name} (continuous-time control)', { name }),
        });
        legend.push(
          `<span><i class="faint" style="border-color:${color}"></i>${esc(T('{name} (continuous-time control)', { name }))}</span>`,
        );
      }
      if (nl && other) {
        curves.push({
          x: nl.t,
          y: other.map(v => v[i]),
          color,
          dot: true,
          name: T('{name} (before linearization)', { name }),
        });
        legend.push(
          `<span><i class="dot" style="border-color:${color}"></i>${esc(T('{name} (before linearization)', { name }))}</span>`,
        );
      }
    });
  if (st.plot.x) add(r.x, nl && nl.x, sys.states, false, cont?.x);
  // the estimates of an observer: the colours of the states, dash-dot
  const xhat = (r as { xhat?: number[][] }).xhat;
  if (st.plot.x && xhat && st.observer !== 'none')
    sys.states.forEach((name, i) => {
      const color = COLORS[i % COLORS.length];
      curves.push({ x: r.t, y: xhat.map(v => v[i]), color, dashdot: true, name: T('{name} (estimate)', { name }) });
      legend.push(
        `<span><i class="dashdot" style="border-color:${color}"></i>${esc(T('{name} (estimate)', { name }))}</span>`,
      );
    });
  if (st.plot.y) add(r.y, nl && nl.y, sys.outputs, true, cont?.y);
  if (st.plot.u) add(r.u, null, sys.inputs, true, cont?.u);
  // the reference of a servo with the outputs, and the disturbance with the inputs (grey)
  const grey = (vals: number[], name: string, dot: boolean) => {
    curves.push({ x: r.t, y: vals, color: OPEN_COLOR, dash: !dot, dot, name });
    legend.push(`<span><i class="${dot ? 'dot' : 'dash'}" style="border-color:${OPEN_COLOR}"></i>${esc(name)}</span>`);
  };
  if (joined && servo && st.plot.y) grey(joined.r, T('r (reference)'), false);
  if (joined && st.dist.kind !== 'none' && st.plot.u) grey(joined.d, T('d (disturbance)'), true);
  drawPlot($<HTMLCanvasElement>('timePlot'), {
    curves,
    xLabel: T('Time t (s)'),
    yLabel: '',
    guides: st.plot.y ? guides : [],
  });
  $('timeLegend').innerHTML = legend.join('');
}

/** The colour of the eigenvalues of A when the closed loop is shown too, and of the poles of the observer */
export const OPEN_COLOR = '#9a9ea6';
export const OBS_COLOR = '#1565c0';
/** Draws the eigenvalues in the complex plane and lists them with the stability they mean; with a state feedback,
 *  the eigenvalues of A pale and those of the closed loop (closed) in red, listed instead; the zeros of the transfer
 *  function chosen as ○ in the same plane (listed by 438-analysis-views.ts) */
function drawEigs(
  open: Complex[],
  closed: Complex[] | null = null,
  observer: Complex[] | null = null,
  loop: Complex[] | null = null,
  region: { zeta: number; sigma: number } | undefined = undefined,
  zeros: Complex[] = [],
) {
  // the table: the poles of the whole loop with an observer, else those of the closed loop, else of A
  const eigs = loop ?? closed ?? open;
  drawPlot($<HTMLCanvasElement>('eigPlot'), {
    marks: [
      ...(closed || observer ? open.map(e => ({ x: e.re, y: e.im, color: OPEN_COLOR })) : []),
      ...(closed ?? (observer ? [] : open)).map(e => ({ x: e.re, y: e.im, color: COLORS[1] })),
      ...(observer ?? []).map(e => ({ x: e.re, y: e.im, color: OBS_COLOR })),
      ...zeros.map(z => ({ x: z.re, y: z.im, color: COLORS[0], ring: true })),
    ],
    xLabel: T('Real part'),
    yLabel: T('Imaginary part'),
    plane: true,
    region,
  });
  $('eigNote').textContent = [
    observer
      ? closed
        ? T('Grey ×: the eigenvalues of A. Red ×: the poles of the control. Blue ×: the poles of the observer.')
        : T('Grey ×: the eigenvalues of A. Blue ×: the poles of the observer.')
      : closed
        ? T('Grey ×: the eigenvalues of A (without feedback). Red ×: the poles of the closed loop.')
        : '',
    zeros.length ? T('○: the zeros of the transfer function chosen in the panel Transfer function.') : '',
  ]
    .filter(Boolean)
    .join(' ');
  const st = stabilityOf(eigs),
    // T: the verdicts (translated below)
    verdict = {
      stable: 'Asymptotically stable: every eigenvalue has a negative real part',
      boundary: 'Not asymptotically stable: an eigenvalue is on the imaginary axis',
      unstable: 'Unstable: an eigenvalue has a positive real part',
    }[st];
  $('eigInfo').innerHTML =
    `<table class="eig"><caption>${esc(T('Poles (×)'))}</caption><tr><th>${esc(T('Real part'))}</th><th>${esc(T('Imaginary part'))}</th></tr>` +
    eigs.map(e => `<tr><td>${fmt(e.re)}</td><td>${fmt(e.im)}</td></tr>`).join('') +
    `</table><p class="verdict ${st}">${esc(T(verdict))}</p>`;
}

/** Draws the trajectory of two states in the phase plane; for a system of two states, also the vector field of the
 *  system without input and the directions of the eigenvectors of its real eigenvalues */
function drawPhase(sys: System, eigs: Complex[], r: Response, st: Settings, nl: Response | null, plain = false) {
  const i = Math.min(st.phase.x, sys.n - 1),
    j = Math.min(st.phase.y, sys.n - 1),
    // the arrows and eigenvectors only for a system with no input of its own (not with a reference or disturbance)
    two = sys.n === 2 && i !== j && !plain,
    curves: Curve[] = [{ x: r.x.map(v => v[i]), y: r.x.map(v => v[j]), color: COLORS[0] }];
  if (nl) curves.push({ x: nl.x.map(v => v[i]), y: nl.x.map(v => v[j]), color: COLORS[0], dot: true });
  const lines = two
    ? eigs
        .filter((e, k) => Math.abs(e.im) < 1e-12 && eigs.findIndex(f => Math.abs(f.re - e.re) < 1e-9) === k)
        .map(e => {
          const v = eigenvector(sys.A, e.re);
          return { dx: v[i], dy: v[j], color: COLORS[1] };
        })
    : [];
  drawPlot($<HTMLCanvasElement>('phasePlot'), {
    curves,
    marks: [{ x: r.x[0][i], y: r.x[0][j], color: COLORS[0] }],
    xLabel: sys.states[i],
    yLabel: sys.states[j],
    origin: true,
    lines,
    ...(two
      ? {
          field: (x: number, y: number) =>
            [sys.A[i][i] * x + sys.A[i][j] * y, sys.A[j][i] * x + sys.A[j][j] * y] as [number, number],
        }
      : {}),
  });
  $('phaseNote').textContent = two
    ? T(
        '× is the initial state. The arrows show dx/dt without input; the dotted lines are the directions of the eigenvectors of the real eigenvalues.',
      )
    : T('× is the initial state.');
}

/** The HTML of a polynomial in v, of a list of complex numbers (or "none") and of a row of a table of facts */
function polyPlain(p: Poly, v = 's'): string {
  const n = p.length - 1,
    terms = p
      .map((c, k) => ({ c, e: n - k }))
      .filter(t => t.c !== 0)
      .map((t, i) => {
        const a = Math.abs(t.c),
          sign = t.c < 0 ? (i ? ' − ' : '−') : i ? ' + ' : '',
          coef = a === 1 && t.e > 0 ? '' : fmt(a),
          pow = t.e === 0 ? '' : t.e === 1 ? v : `${v}<sup>${t.e}</sup>`;
        return sign + coef + pow;
      });
  return terms.length ? terms.join('') : '0';
}
/** A polynomial in v: its HTML, typeset in TeX when MathJax has loaded (407-tex.ts) */
export const polyHtml = (p: Poly, v = 's'): string => texSpan(texPoly(p, v), polyPlain(p, v));
/** A fraction of two polynomials in v; name: the HTML and the TeX of what it is (G(s) = …), if any */
export const fracHtml = (num: Poly, den: Poly, v = 's', name?: { html: string; tex: string }): string =>
  texSpan(
    (name ? `${name.tex} = ` : '') + texFrac(num, den, v),
    (name ? `${name.html} = ` : '') +
      `<span class="frac"><span>${polyPlain(num, v)}</span><span>${polyPlain(den, v)}</span></span>`,
  );
/** An error of a text, in place of what its panel shows (nothing when there is none) */
export const errorHtml = (e: InputError | undefined) => (e ? `<p class="err">${esc(T(e.message, e.vars))}</p>` : '');
export const complexList = (zs: Complex[]) =>
  zs.length ? zs.map(z => esc(fmtComplex(z.re, z.im))).join(', ') : esc(T('none'));
export const factRow = (name: string, value: string) => `<tr><th>${esc(name)}</th><td>${value}</td></tr>`;

/** A matrix with its name: name is the HTML of the name, tex its TeX; a name of one letter (A, G(0), …) is its own
 *  TeX, and a name in words (Controllability matrix) stays text before the typeset matrix */
export function matHtml(name: string, M: Mat, tex?: string): string {
  const table = `<table>${M.map(r => `<tr>${r.map(x => `<td>${fmt(x)}</td>`).join('')}</tr>`).join('')}</table>`;
  tex ??= /^(?:[A-Za-z]|Λ)(?:\(\d\))?$/.test(name) ? name.replace('Λ', '\\Lambda') : undefined;
  return tex === undefined
    ? `<span class="matv">${name} ${texSpan(`= ${texMatrix(M)}`, `=${table}`)}</span>`
    : `<span class="matv">${texSpan(`${tex} = ${texMatrix(M)}`, `${name} =${table}`)}</span>`;
}
/** Shows the matrices of the system and its sizes */
function drawSystem(sys: System) {
  $('sysInfo').innerHTML =
    `<div class="mats">${matHtml('A', sys.A)}${matHtml('B', sys.B)}${matHtml('C', sys.C)}${matHtml('D', sys.D)}</div>` +
    `<p class="dims">${esc(
      T('States ({n}): {states} · Inputs ({m}): {inputs} · Outputs ({p}): {outputs}', {
        n: sys.n,
        m: sys.m,
        p: sys.p,
        states: sys.states.join(', '),
        inputs: sys.inputs.join(', '),
        outputs: sys.outputs.join(', '),
      }),
    )}</p>`;
}
// a panel emptied (the settings have an error): its canvas cleared and its texts removed
function clear(canvas: 'timePlot' | 'eigPlot' | 'phasePlot', ...texts: string[]) {
  const c = $<HTMLCanvasElement>(canvas);
  c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
  for (const id of texts) $(id).innerHTML = '';
}

addView('timePanel', {
  draw: (r, run) =>
    r
      ? drawTime(
          r.sys,
          r.response,
          S,
          r.nonlinear,
          r.time.servo,
          run.sim!.actServo,
          r.time.ks,
          r.time.continuous,
          specLimits(r, S).guides,
        )
      : clear('timePlot', 'timeLegend'),
});
// the phase plane: for two states or more (hidden when the settings have an error)
addView('phasePanel', {
  draw: (r, run) => {
    $('phasePanel').hidden = !r || r.sys.n < 2;
    if (!r) return clear('phasePlot', 'phaseNote');
    const { sys, dig, closed, closedEigs, eigs } = r;
    if (sys.n >= 2)
      drawPhase(
        dig ? sys : (closed ?? sys),
        dig ? eigs : (closedEigs ?? eigs),
        r.response,
        S,
        r.nonlinear,
        run.sim!.joined || !!dig,
      );
  },
});
/** Draws the panel Poles and zeros but the list of the zeros: the eigenvalues of A, or the poles of the closed loop,
 *  and the zeros given in the same plane (its view, with the list of the zeros, is registered in
 *  438-analysis-views.ts) */
export function drawEigPart(r: Result | null, zeros: Complex[] = []) {
  if (!r) return clear('eigPlot', 'eigInfo', 'eigNote');
  const region = specLimits(r, S).region;
  if (r.dig) drawEigs(r.eigs, null, null, null, region, zeros);
  else drawEigs(r.eigs, r.closedEigs, r.obsEigs, r.loopEigs, region, zeros);
}
addView('sysPanel', { draw: r => (r ? drawSystem(r.sys) : void ($('sysInfo').innerHTML = '')) });
