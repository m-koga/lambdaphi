// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The view of the digital control =================
   The panel of the digital control: the z-plane (the eigenvalues of A_d, the poles of the sampled loop and of the
   observer, the unit circle), the matrices of the discrete-time model, the poles with their largest |z|, and the
   program of the controller with its button to copy it. */
import { T } from './020-i18n.ts';
import { type Complex, eig } from './030-matrix.ts';
import { fmt } from './045-format.ts';
import { type Poly } from './055-poly.ts';
import { type Settings, type System } from './060-state.ts';
import { transferFunction } from './090-analysis.ts';
import { type Digital, radius } from './099-digital.ts';
import { controllerCode } from './101-controller-code.ts';
import { $, esc } from './400-dom.ts';
import { COLORS, drawPlot } from './410-plot.ts';
import { addView } from './411-panel-views.ts';
import { codeLang } from './422-settings-input.ts';
import { complexList, factRow, matHtml, OBS_COLOR, OPEN_COLOR, fracHtml } from './413-view-html.ts';

/** Shows the digital control: the z-plane (the eigenvalues of A_d, the poles of the sampled loop and of the
 *  observer, the unit circle), A_d and B_d, the pulse transfer function, the gains, the poles with their largest |z|
 *  (also with a plant of its own), and the update equations of the controller as a program */
function drawDigital(sys: System, dig: Digital, loop: Complex[] | null, withPlant: Complex[] | null, st: Settings) {
  const open = eig(dig.sysd.A),
    control = !!dig.K,
    marks = [
      ...open.map(e => ({ x: e.re, y: e.im, color: loop ? OPEN_COLOR : COLORS[1] })),
      ...(loop ?? []).map(e => ({ x: e.re, y: e.im, color: COLORS[1] })),
      ...(dig.obsPoles ?? []).map(e => ({ x: e.re, y: e.im, color: OBS_COLOR })),
    ];
  drawPlot($<HTMLCanvasElement>('zPlot'), {
    marks,
    xLabel: T('Real part'),
    yLabel: T('Imaginary part'),
    plane: true,
    unit: true,
  });
  $('zNote').textContent = loop
    ? T(
        'Grey ×: the eigenvalues of A_d (e^(λT) of those of A). Red ×: the poles of the digital control system. Blue ×: the poles of the observer. Stable when every pole is inside the unit circle.',
      )
    : T('Red ×: the eigenvalues of A_d (e^(λT) of those of A). Stable when every one is inside the unit circle.');
  const i = Math.min(st.io.out, sys.p - 1),
    j = Math.min(st.io.in, sys.m - 1),
    g = transferFunction(dig.sysd, i, j),
    name =
      sys.m * sys.p > 1
        ? { html: `G<sub>${i + 1}${j + 1}</sub>(z)`, tex: `G_{${i + 1}${j + 1}}(z)` }
        : { html: 'G(z)', tex: 'G(z)' },
    clean = (p: Poly) => {
      const big = Math.max(...p.map(Math.abs));
      return p.map(c => (Math.abs(c) < 1e-10 * big ? 0 : c));
    },
    radiusRow = (zs: Complex[]) => {
      const rho = radius(zs);
      return `${fmt(rho)} <b class="${rho < 1 ? 'ok' : 'ng'}">${rho < 1 ? '✓' : '✗'}</b>`;
    },
    rowsHtml =
      factRow(T('Sampling period T (s)'), fmt(dig.T)) +
      factRow(T('Eigenvalues of A_d'), complexList(open)) +
      factRow(T('Pulse transfer function'), fracHtml(clean(g.num), clean(g.den), 'z', name)) +
      (control
        ? factRow(
            T('Design'),
            esc(
              T(
                dig.design === 'continuous'
                  ? 'In continuous time, then sampled'
                  : 'For the discrete-time model (poles as z)',
              ),
            ),
          ) + (dig.poles ? factRow(T('Poles of the design (z)'), complexList(dig.poles)) : '')
        : '') +
      (loop
        ? factRow(T('Poles of the digital control system'), complexList(loop)) +
          factRow(T('Largest |z| (stable below 1)'), radiusRow(loop))
        : factRow(T('Largest |z| (stable below 1)'), radiusRow(open))) +
      (withPlant
        ? factRow(T('Poles with the plant simulated'), complexList(withPlant)) +
          factRow(T('Largest |z| with the plant'), radiusRow(withPlant))
        : '');
  $('dtInfo').innerHTML =
    `<div class="mats">${matHtml('<span>A<sub>d</sub></span>', dig.sysd.A, 'A_d')}${matHtml('<span>B<sub>d</sub></span>', dig.sysd.B, 'B_d')}${
      dig.L ? matHtml('L', dig.L) : ''
    }</div>` + `<table class="facts">${rowsHtml}</table>`;
  $('codeBox').hidden = !control;
  if (control) showCode(dig, sys);
}
// the program of the controller, in the language chosen, and its button to copy it
function showCode(dig: Digital, sys: System) {
  const code = controllerCode(dig, codeLang(), sys);
  $('code').textContent = code;
  $('copyCode').onclick = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // the page may not be allowed to write to the clipboard: the text can still be selected
    }
  };
}

// shown with digital control
addView('dtPanel', {
  draw: (r, run, st) => {
    $('dtPanel').hidden = !run.dg;
    if (r?.dig) drawDigital(r.sys, r.dig, r.dPoles, r.dPlant, st);
  },
});
