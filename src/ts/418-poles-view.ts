// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The view of the poles and zeros =================
   One complex plane: the eigenvalues of A (or the poles of the closed loop, of the observer and of the whole loop,
   with the region the specifications allow) and the zeros of the transfer function chosen; the table of the poles
   with the stability, the table of the zeros, a note when a pole and a zero cancel, and the gains G(0) and relative
   gains of several inputs and outputs. */
import type { Result } from './102-results.ts';
import { $, esc } from './400-dom.ts';
import { COLORS, drawPlot } from './410-plot.ts';
import { type Settings, type System } from './060-state.ts';
import { T } from './020-i18n.ts';
import { addView } from './411-panel-views.ts';
import { fmt } from './045-format.ts';
import { stabilityOf } from './070-response.ts';
import { specLimits } from './109-specs.ts';
import { type Complex, transpose } from './030-matrix.ts';
import { among, fixedEigs } from './091-kalman.ts';
import { chosenTf, clearPanel, OBS_COLOR, OPEN_COLOR, tfMatrixHtml } from './413-view-html.ts';

/** Draws the eigenvalues in the complex plane and lists them with the stability they mean; with a state feedback,
 *  the eigenvalues of A pale and those of the closed loop (closed) in red, listed instead; the zeros of the transfer
 *  function chosen as ○ in the same plane (listed by drawZeros) */
function drawEigs(
  sys: System,
  open: Complex[],
  closed: Complex[] | null = null,
  observer: Complex[] | null = null,
  loop: Complex[] | null = null,
  region: { zeta: number; sigma: number } | undefined = undefined,
  zeros: Complex[] = [],
) {
  // the table: the poles of the whole loop with an observer, else those of the closed loop, else of A
  const eigs = loop ?? closed ?? open,
    // the eigenvalues no K moves (not controllable) and no L moves (not observable), framed where they are
    noK = fixedEigs(sys.A, sys.B),
    noL = fixedEigs(transpose(sys.A), transpose(sys.C)),
    mark = (e: Complex, color: string, k: boolean, l: boolean) => ({
      x: e.re,
      y: e.im,
      color,
      square: k && among(e, noK),
      diamond: l && among(e, noL),
    });
  drawPlot($<HTMLCanvasElement>('eigPlot'), {
    marks: [
      ...(closed || observer ? open.map(e => mark(e, OPEN_COLOR, true, true)) : []),
      ...(closed ?? (observer ? [] : open)).map(e => mark(e, COLORS[1], true, !closed)),
      ...(observer ?? []).map(e => mark(e, OBS_COLOR, false, true)),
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
    noK.length ? T('Dashed □: not controllable, no K moves this eigenvalue (Chapter 5).') : '',
    noL.length ? T('Dashed ◇: not observable, no observer gain L moves this eigenvalue (Chapter 6).') : '',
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
// the panel Poles and zeros but the list of the zeros: the eigenvalues of A, or the poles of the closed loop, and the
// zeros given in the same plane
function drawEigPart(r: Result | null, st: Settings, zeros: Complex[] = []) {
  if (!r) return clearPanel('eigPlot', 'eigInfo', 'eigNote');
  const region = specLimits(r, st).region;
  if (r.dig) drawEigs(r.sys, r.eigs, null, null, null, region, zeros);
  else drawEigs(r.sys, r.eigs, r.closedEigs, r.obsEigs, r.loopEigs, region, zeros);
}
/** The zeros of the transfer function chosen in the panel Poles and zeros, listed as its eigenvalues are (they are
 *  drawn as ○ with them by drawEigs), a note when a pole and a zero cancel, and for several inputs or outputs the
 *  gains G(0) and the relative gain array */
function drawZeros(sys: System, st: Settings) {
  const { g } = chosenTf(sys, st),
    near = (a: Complex, b: Complex) => Math.hypot(a.re - b.re, a.im - b.im) < 1e-6 * (1 + Math.hypot(b.re, b.im)),
    cancel = g.zeros.some(z => g.poles.some(p => near(z, p)));
  $('pzInfo').innerHTML =
    `<table class="eig"><caption>${esc(T('Zeros (○)'))}</caption><tr><th>${esc(T('Real part'))}</th><th>${esc(T('Imaginary part'))}</th></tr>` +
    (g.zeros.length
      ? g.zeros.map(z => `<tr><td>${fmt(z.re)}</td><td>${fmt(z.im)}</td></tr>`).join('')
      : `<tr><td class="none" colspan="2">${esc(T('none'))}</td></tr>`) +
    `</table>` +
    (cancel
      ? `<p class="note">${esc(T('A pole and a zero are at the same place: a part of the system is not moved by this input or not seen in this output (Chapter 6).'))}</p>`
      : '') +
    (sys.m * sys.p > 1 ? tfMatrixHtml(sys).gains : '');
}
// the panel Poles and zeros: the eigenvalues (or the poles of the closed loop) and the zeros of the transfer function
// chosen in one plane (drawEigPart), then the list of the zeros
addView('eigPanel', {
  draw: (r, _run, st) => {
    drawEigPart(r, st, r ? chosenTf(r.sys, st).g.zeros : []);
    if (r) drawZeros(r.sys, st);
    else $('pzInfo').innerHTML = '';
  },
});
