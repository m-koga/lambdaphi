// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel of the modes: the free motion as a sum of modes =================
   The modes of the free motion (116-modes.ts): a table of each eigenvalue (with ζ and ωn, or τ), its eigenvector and
   its coefficient; the motion of a state or an output in each mode drawn with their sum, e^{Ft} x(0). A button in a
   row puts that eigenvector in x(0), so that the free motion is that mode alone. */
import { T } from './020-i18n.ts';
import type { Complex } from './030-matrix.ts';
import { matrixText } from './040-parser.ts';
import { fmt, fmtComplex } from './045-format.ts';
import type { Settings } from './060-state.ts';
import { polesText } from './095-feedback.ts';
import type { Result } from './102-results.ts';
import { setText } from './110-settings-changes.ts';
import { type Mode, modeMotion, modesOf, modeSystemOf } from './116-modes.ts';
import { $, esc } from './400-dom.ts';
import { COLORS, drawPlot } from './410-plot.ts';
import { addView, type ViewContext } from './411-panel-views.ts';
import type { Run } from './100-run.ts';

// the variable drawn ('x:i' a state, 'y:j' an output) and the eigenvectors of the rows (for the buttons)
let shown = 'x:0';
let vectors: number[][] = [];

// the colour of the k-th mode (the first colour is the sum's)
const colorOf = (k: number) => COLORS[1 + (k % (COLORS.length - 1))];
// ζ and ωn of a pair, τ of a stable real eigenvalue
function character(lam: Complex) {
  if (lam.im) {
    const wn = Math.hypot(lam.re, lam.im);
    return `ζ = ${fmt(-lam.re / wn, 3)}, ωn = ${fmt(wn, 3)}`;
  }
  return lam.re < 0 ? `τ = ${fmt(-1 / lam.re, 3)} s` : lam.re > 0 ? T('grows') : T('stays');
}
// a complex vector as text
const vectorText = (v: { re: number[]; im: number[] }) =>
  `[${v.re.map((x, i) => fmtComplex(x, v.im[i], 3)).join(', ')}]`;

// the table of the modes (plain: the states are those of the plant, so that x(0) can be set to an eigenvector)
function table(modes: Mode[], plain: boolean, x0: number[]) {
  const tiny = 1e-5 * Math.max(1e-300, ...x0.map(Math.abs)),
    cText = (c: Complex) => (Math.hypot(c.re, c.im) < tiny ? '0' : fmtComplex(c.re, c.im, 3));
  const head = [T('Mode'), 'λ', '', T('Eigenvector v'), T('Coefficient c'), ''];
  return (
    `<table class="facts modes"><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>` +
    modes
      .map(
        (m, k) =>
          `<tr><th><i class="swatch" style="background:${colorOf(k)}"></i>${k + 1}</th><td>${esc(polesText([m.lam]))}</td>` +
          `<td>${esc(character(m.lam))}</td><td>${esc(vectorText(m.v))}</td><td>${esc(cText(m.c))}</td>` +
          `<td>${plain ? `<button type="button" data-mode="${k}">${esc(T('x(0) = v'))}</button>` : ''}</td></tr>`,
      )
      .join('') +
    '</table>'
  );
}

// the choices of the variable drawn: the states, then the outputs
function fillChoices(states: string[], outputs: string[]) {
  const sel = $<HTMLSelectElement>('modeVar'),
    opts = [...states.map((s, i) => [`x:${i}`, s]), ...outputs.map((s, j) => [`y:${j}`, `${T('Output')} ${s}`])];
  if (!opts.some(([v]) => v === shown)) shown = 'x:0';
  const html = opts.map(([v, s]) => `<option value="${v}">${esc(s)}</option>`).join('');
  if (sel.innerHTML !== html) sel.innerHTML = html;
  sel.value = shown;
}

// the heading of the free motion drawn
function motionText(r: Result, closed: boolean, plain: boolean) {
  const what = !closed
    ? T('The free motion ẋ = A x from x(0).')
    : plain
      ? T('The free motion of the closed loop ẋ = (A − BK) x from x(0) (the reference zero).')
      : T('The free motion of the loop with the integrator from x(0) and z(0) = 0 (the reference zero).');
  const extra = r.dig
    ? ` ${T('With digital control: the modes of the continuous-time design.')}`
    : r.obs
      ? ` ${T('With an observer: the modes of the state feedback (the error x − x̂ has the modes of A − LC).')}`
      : '';
  return `<p>${esc(what + extra)}</p>`;
}

// the panel of the modes (r: null when the settings have an error)
function drawModes(r: Result | null, _run: Run, st: Settings) {
  const empty = () => drawPlot($<HTMLCanvasElement>('modePlot'), { xLabel: T('Time t (s)'), yLabel: '' });
  $('modeLegend').innerHTML = '';
  vectors = [];
  if (!r) {
    $('modeInfo').innerHTML = `<p class="note">${esc(T('The settings have an error.'))}</p>`;
    return empty();
  }
  const ms = modeSystemOf(r, st),
    d = modesOf(ms.F, ms.x0),
    outputs = r.sys.outputs;
  fillChoices(ms.states, outputs);
  if (!d.ok) {
    $('modeInfo').innerHTML =
      motionText(r, ms.closed, ms.plain) +
      `<p class="dom-verdict no">${esc(T('A repeated eigenvalue has fewer independent eigenvectors than its multiplicity (a Jordan block): the motion has terms t e^(λt) and is not a sum of modes.'))}</p>` +
      `<p>${esc(T('Eigenvalues'))}${esc(T(': '))}${esc(polesText(d.eigs))}</p>`;
    return empty();
  }
  vectors = d.modes.map(m => {
    const big = Math.max(...m.v.re.map(Math.abs));
    return m.v.re.map(x => Number((x / big).toPrecision(6)) + 0);
  });
  const still = ms.x0.every(x => x === 0);
  $('modeInfo').innerHTML =
    motionText(r, ms.closed, ms.plain) +
    table(d.modes, ms.plain, ms.x0) +
    (still
      ? `<p class="note">${esc(T('x(0) = 0: there is no free motion. Write x(0), or press x(0) = v in a row.'))}</p>`
      : '');
  // the motion of the variable in each mode, and their sum
  const t = r.response.t,
    [kind, idx] = [shown[0], Number(shown.slice(2))],
    pick = (x: number[]) => (kind === 'x' ? x[idx] : ms.C[idx].reduce((s, c, l) => s + c * x[l], 0)),
    parts = d.modes.map(m => modeMotion(m, t).map(pick)),
    sum = t.map((_, i) => parts.reduce((s, p) => s + p[i], 0));
  drawPlot($<HTMLCanvasElement>('modePlot'), {
    curves: [
      { x: t, y: sum, color: COLORS[0], dash: false, name: T('Sum: e^(Ft) x(0)') },
      ...parts.map((y, k) => ({ x: t, y, color: colorOf(k), dash: true, name: T('Mode {k}', { k: k + 1 }) })),
    ],
    xLabel: T('Time t (s)'),
    yLabel: $<HTMLSelectElement>('modeVar').selectedOptions[0]?.textContent ?? '',
  });
  $('modeLegend').innerHTML =
    `<span><i style="border-color:${COLORS[0]}"></i>${esc(T('Sum: e^(Ft) x(0)'))}</span>` +
    d.modes
      .map(
        (_, k) =>
          `<span><i class="dash" style="border-color:${colorOf(k)}"></i>${esc(T('Mode {k}', { k: k + 1 }))}</span>`,
      )
      .join('');
}

// the choice of the variable and the buttons x(0) = v
function initModes({ change, apply }: ViewContext) {
  $('modeVar').addEventListener('change', () => {
    shown = $<HTMLSelectElement>('modeVar').value;
    change();
  });
  $('modeInfo').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-mode]'),
      v = b && vectors[Number(b.dataset.mode)];
    if (!v) return;
    setText('x0', matrixText([v]));
    apply();
  });
}

addView('modePanel', { draw: drawModes, init: initModes });
