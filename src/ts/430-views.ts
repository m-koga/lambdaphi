// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The views: the time response, the eigenvalues and the state equation ================= */
import { T } from './020-i18n.ts';
import type { Complex, Mat } from './030-matrix.ts';
import type { System, Settings } from './060-state.ts';
import { stabilityOf, type Response } from './070-response.ts';
import { fmt, fmtComplex } from './080-scenario.ts';
import { $, esc } from './400-dom.ts';
import { COLORS, type Curve, drawPlot } from './410-plot.ts';

/** Draws the time response: the curves chosen in the settings, each with its entry in the legend */
export function drawTime(sys: System, r: Response, st: Settings) {
  const curves: Curve[] = [],
    legend: string[] = [];
  let c = 0;
  const add = (vals: number[][], names: string[], dash: boolean) =>
    names.forEach((name, i) => {
      const color = COLORS[c++ % COLORS.length];
      curves.push({ x: r.t, y: vals.map(v => v[i]), color, dash });
      legend.push(`<span><i class="${dash ? 'dash' : ''}" style="border-color:${color}"></i>${esc(name)}</span>`);
    });
  if (st.plot.x) add(r.x, sys.states, false);
  if (st.plot.y) add(r.y, sys.outputs, true);
  if (st.plot.u) add(r.u, sys.inputs, true);
  drawPlot($<HTMLCanvasElement>('timePlot'), { curves, xLabel: T('Time t (s)'), yLabel: '' });
  $('timeLegend').innerHTML = legend.join('');
}

/** Draws the eigenvalues in the complex plane and lists them with the stability they mean */
export function drawEigs(eigs: Complex[]) {
  drawPlot($<HTMLCanvasElement>('eigPlot'), {
    marks: eigs.map(e => ({ x: e.re, y: e.im, color: COLORS[1] })),
    xLabel: T('Real part'),
    yLabel: T('Imaginary part'),
    plane: true,
  });
  const st = stabilityOf(eigs),
    // T: the verdicts (translated below)
    verdict = {
      stable: 'Asymptotically stable: every eigenvalue has a negative real part',
      boundary: 'Not asymptotically stable: an eigenvalue is on the imaginary axis',
      unstable: 'Unstable: an eigenvalue has a positive real part',
    }[st];
  $('eigInfo').innerHTML =
    `<table class="eig"><tr><th>λ</th><th>${esc(T('Real part'))}</th><th>${esc(T('Imaginary part'))}</th></tr>` +
    eigs
      .map(e => `<tr><td>${esc(fmtComplex(e.re, e.im))}</td><td>${fmt(e.re)}</td><td>${fmt(e.im)}</td></tr>`)
      .join('') +
    `</table><p class="verdict ${st}">${esc(T(verdict))}</p>`;
}

const matHtml = (name: string, M: Mat) =>
  `<span class="matv">${name} =<table>${M.map(r => `<tr>${r.map(x => `<td>${fmt(x)}</td>`).join('')}</tr>`).join('')}</table></span>`;
/** Shows the matrices of the system and its sizes */
export function drawSystem(sys: System) {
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
/** Empties the views (the settings have an error) */
export function clearViews() {
  for (const id of ['timePlot', 'eigPlot'] as const) {
    const c = $<HTMLCanvasElement>(id);
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
  }
  for (const id of ['timeLegend', 'eigInfo', 'sysInfo']) $(id).innerHTML = '';
}
