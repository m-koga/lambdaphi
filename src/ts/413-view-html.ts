// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= What the views share: formulas and tables as HTML, the transfer function chosen =================
   The HTML of a polynomial, a fraction, a matrix (typeset in TeX when MathJax has loaded, 407-tex.ts), a list of
   complex numbers, a row of a table of facts and an error of a text; the colours of the eigenvalues of A and of the
   poles of an observer; the emptying of a panel; and the transfer function chosen in the panel Transfer function with
   the matrix G(s), its DC gains and relative gains (shown by the panels Transfer function and Poles and zeros). */
import type { InputError } from './040-parser.ts';
import { $, byId, esc } from './400-dom.ts';
import type { Settings, System } from './060-state.ts';
import { T } from './020-i18n.ts';
import { chosenTransfer, tfMatrixFacts } from './094-system-facts.ts';
import { fmtComplex } from './045-format.ts';
import type { Poly } from './055-poly.ts';
import { htmlMatrix, htmlPoly, texFrac, texMatrix, texPoly } from './046-tex.ts';
import { texSpan } from './407-tex.ts';
import type { Complex, Mat } from './030-matrix.ts';

/** The colour of the eigenvalues of A when the closed loop is shown too, and of the poles of the observer */
export const OPEN_COLOR = '#9a9ea6';
export const OBS_COLOR = '#1565c0';
/** The HTML of a list of complex numbers (or "none") and of a row of a table of facts */
/** A polynomial in v: its HTML, typeset in TeX when MathJax has loaded (407-tex.ts) */
export const polyHtml = (p: Poly, v = 's'): string => texSpan(texPoly(p, v), htmlPoly(p, v));
/** A fraction of two polynomials in v; name: the HTML and the TeX of what it is (G(s) = …), if any */
export const fracHtml = (num: Poly, den: Poly, v = 's', name?: { html: string; tex: string }): string =>
  texSpan(
    (name ? `${name.tex} = ` : '') + texFrac(num, den, v),
    (name ? `${name.html} = ` : '') +
      `<span class="frac"><span>${htmlPoly(num, v)}</span><span>${htmlPoly(den, v)}</span></span>`,
  );
/** An error of a text, in place of what its panel shows (nothing when there is none) */
export const errorHtml = (e: InputError | undefined) => (e ? `<p class="err">${esc(T(e.message, e.vars))}</p>` : '');
export const complexList = (zs: Complex[]) =>
  zs.length ? zs.map(z => esc(fmtComplex(z.re, z.im))).join(', ') : esc(T('none'));
export const factRow = (name: string, value: string) => `<tr><th>${esc(name)}</th><td>${value}</td></tr>`;
/** A matrix with its name: name is the HTML of the name, tex its TeX; a name of one letter (A, G(0), …) is its own
 *  TeX, and a name in words (Controllability matrix) stays text before the typeset matrix */
export function matHtml(name: string, M: Mat, tex?: string): string {
  const table = htmlMatrix(M);
  tex ??= /^(?:[A-Za-z]|Λ)(?:\(\d\))?$/.test(name) ? name.replace('Λ', '\\Lambda') : undefined;
  return tex === undefined
    ? `<span class="matv">${name} ${texSpan(`= ${texMatrix(M)}`, `=${table}`)}</span>`
    : `<span class="matv">${texSpan(`${tex} = ${texMatrix(M)}`, `${name} =${table}`)}</span>`;
}
/** A panel emptied (the settings have an error): its canvas cleared and its texts removed */
export function clearPanel(canvas: 'timePlot' | 'eigPlot' | 'phasePlot', ...texts: string[]) {
  const c = byId<HTMLCanvasElement>(canvas);
  c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
  for (const id of texts) $(id).innerHTML = '';
}
/** The transfer function chosen in the settings (the output and input of the panel Transfer function) and its name */
export function chosenTf(sys: System, st: Settings) {
  const c = chosenTransfer(sys, st);
  return {
    ...c,
    name:
      sys.m * sys.p > 1
        ? { html: `G<sub>${c.i + 1}${c.j + 1}</sub>(s)`, tex: `G_{${c.i + 1}${c.j + 1}}(s)` }
        : { html: 'G(s)', tex: 'G(s)' },
  };
}
/** The transfer function matrix of a system of several inputs or outputs (table: each G_ij(s) with its common factors
 *  left), and (gains, when they are finite) its DC gains G(0) and, for as many inputs as outputs, the relative gain
 *  array Λ = G(0) ∘ (G(0)⁻¹)ᵀ (tfMatrixFacts of 094-system-facts.ts) */
export function tfMatrixHtml(sys: System): { table: string; gains: string } {
  const { G, G0, rga: L } = tfMatrixFacts(sys),
    head = `<tr><th></th>${sys.inputs.map(u => `<th>${esc(u)}</th>`).join('')}</tr>`,
    table = `<table class="facts tfm">${head}${G.map(
      (r, i) =>
        `<tr><th>${esc(sys.outputs[i])}</th>${r.map(g => `<td>${g ? fracHtml(g.num, g.den) : '0'}</td>`).join('')}</tr>`,
    ).join('')}</table>`,
    rga = L ? matHtml('Λ', L) : '';
  return {
    table: `<h3 class="sub">${esc(T('Transfer function matrix G(s)'))}</h3>${table}`,
    // (none when a gain is infinite: an integrator, as the cart of the pendulum)
    gains: !G0.flat().every(Number.isFinite)
      ? ''
      : `<div class="mats">${matHtml('G(0)', G0)}${rga}</div>` +
        (rga
          ? `<p class="note">${esc(T('Λ: the relative gain array. A diagonal of 1 means little interaction; elements far from 0 and 1 off the diagonal mean strong interaction.'))}</p>`
          : ''),
  };
}
