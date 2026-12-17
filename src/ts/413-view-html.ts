// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= What the views share: formulas and tables as HTML, the transfer function chosen =================
   The HTML of a polynomial, a fraction, a matrix (typeset in TeX when MathJax has loaded, 407-tex.ts), a list of
   complex numbers, a row of a table of facts and an error of a text; the colours of the eigenvalues of A and of the
   poles of an observer; the emptying of a panel; and the transfer function chosen in the panel Transfer function with
   the matrix G(s), its DC gains and relative gains (shown by the panels Transfer function and Poles and zeros). */
import type { InputError } from './040-parser.ts';
import { $, esc } from './400-dom.ts';
import type { Settings, System } from './060-state.ts';
import { T } from './020-i18n.ts';
import { type TransferFunction, transferFunction } from './090-analysis.ts';
import { fmt, fmtComplex } from './045-format.ts';
import { fromRoots, type Poly } from './055-poly.ts';
import { texFrac, texMatrix, texPoly } from './046-tex.ts';
import { texSpan } from './407-tex.ts';
import { type Complex, inv, type Mat } from './030-matrix.ts';

/** The colour of the eigenvalues of A when the closed loop is shown too, and of the poles of the observer */
export const OPEN_COLOR = '#9a9ea6';
export const OBS_COLOR = '#1565c0';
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
/** A panel emptied (the settings have an error): its canvas cleared and its texts removed */
export function clearPanel(canvas: 'timePlot' | 'eigPlot' | 'phasePlot', ...texts: string[]) {
  const c = $<HTMLCanvasElement>(canvas);
  c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
  for (const id of texts) $(id).innerHTML = '';
}
/** The transfer function chosen in the settings (the output and input of the panel Transfer function) and its name */
export function chosenTf(sys: System, st: Settings) {
  const i = Math.min(st.io.out, sys.p - 1),
    j = Math.min(st.io.in, sys.m - 1);
  return {
    i,
    j,
    g: transferFunction(sys, i, j),
    name:
      sys.m * sys.p > 1
        ? { html: `G<sub>${i + 1}${j + 1}</sub>(s)`, tex: `G_{${i + 1}${j + 1}}(s)` }
        : { html: 'G(s)', tex: 'G(s)' },
  };
}
/** The transfer function matrix of a system of several inputs or outputs (table: each G_ij(s) with its common factors
 *  left), and (gains, when they are finite) its DC gains G(0) and, for as many inputs as outputs, the relative gain
 *  array Λ = G(0) ∘ (G(0)⁻¹)ᵀ */
export function tfMatrixHtml(sys: System): { table: string; gains: string } {
  const gs = sys.outputs.map((_, i) => sys.inputs.map((_, j) => transferFunction(sys, i, j))),
    clean = (p: Poly) => {
      const big = Math.max(...p.map(Math.abs));
      return p.map(c => (Math.abs(c) < 1e-10 * big ? 0 : c));
    },
    // each element with the poles and zeros it shares cancelled (a common factor of the realization)
    near = (a: Complex, b: Complex) => Math.hypot(a.re - b.re, a.im - b.im) < 1e-6 * (1 + Math.hypot(b.re, b.im)),
    frac = (g: TransferFunction) => {
      const k = g.num.findIndex(c => Math.abs(c) > 1e-12 * Math.max(1, ...g.num.map(Math.abs)));
      if (k < 0) return '0';
      const zs = [...g.zeros],
        ps = g.poles.filter(p => {
          const i = zs.findIndex(z => near(z, p));
          if (i < 0) return true;
          zs.splice(i, 1);
          return false;
        }),
        lead = g.num[k] / g.den[0],
        num = fromRoots(zs).map(c => c * lead),
        den = fromRoots(ps);
      return fracHtml(clean(num), clean(den));
    },
    G0 = gs.map(r => r.map(g => g.dcGain)),
    head = `<tr><th></th>${sys.inputs.map(u => `<th>${esc(u)}</th>`).join('')}</tr>`,
    table = `<table class="facts tfm">${head}${gs
      .map((r, i) => `<tr><th>${esc(sys.outputs[i])}</th>${r.map(g => `<td>${frac(g)}</td>`).join('')}</tr>`)
      .join('')}</table>`;
  let rga = '';
  if (sys.m === sys.p && G0.flat().every(Number.isFinite))
    try {
      const Gi = inv(G0);
      if (Gi.flat().every(Number.isFinite))
        rga = matHtml(
          'Λ',
          G0.map((r, i) => r.map((x, j) => x * Gi[j][i])),
        );
    } catch {
      rga = '';
    }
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
