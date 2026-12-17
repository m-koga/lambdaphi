// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The TeX and HTML of numbers, matrices and polynomials =================
   The formulas of the panels in TeX, typeset by MathJax in the page (407-tex.ts), and as HTML, shown until then or
   without it; in the computing layer, so that the textbook's Web edition can write the same formulas. A number is written as fmt writes it on the page. */
import type { Mat } from './030-matrix.ts';
import { fmt } from './045-format.ts';

/** A number in TeX: as fmt writes it, with 1.2 × 10^{-5} for an exponent */
export function texNum(x: number, sig = 4): string {
  if (Number.isNaN(x)) return '\\text{NaN}';
  if (!Number.isFinite(x)) return x < 0 ? '-\\infty' : '\\infty';
  const s = fmt(x, sig),
    m = s.match(/^(-?[\d.]+)e([+-]?\d+)$/);
  return m ? `${m[1]}\\times 10^{${Number(m[2])}}` : s;
}
/** A matrix in TeX (brackets) */
export const texMatrix = (M: Mat): string =>
  M.length && M[0].length
    ? `\\begin{bmatrix}${M.map(r => r.map(x => texNum(x)).join(' & ')).join(' \\\\ ')}\\end{bmatrix}`
    : '[\\;]';
/** A polynomial in v in TeX, highest power first: 2s^{2} - 3s + 1 */
export function texPoly(p: number[], v = 's'): string {
  const n = p.length - 1,
    terms = p
      .map((c, k) => ({ c, e: n - k }))
      .filter(t => t.c !== 0)
      .map((t, i) => {
        const a = Math.abs(t.c),
          sign = t.c < 0 ? (i ? ' - ' : '-') : i ? ' + ' : '',
          coef = a === 1 && t.e > 0 ? '' : texNum(a),
          pow = t.e === 0 ? '' : t.e === 1 ? v : `${v}^{${t.e}}`;
        return sign + coef + pow;
      });
  return terms.length ? terms.join('') : '0';
}
/** A fraction of two polynomials in TeX */
export const texFrac = (num: number[], den: number[], v = 's'): string =>
  `\\dfrac{${texPoly(num, v)}}{${texPoly(den, v)}}`;
/** A polynomial in v as HTML, highest power first: 2s<sup>2</sup> − 3s + 1 */
export function htmlPoly(p: number[], v = 's'): string {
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
/** A matrix as an HTML table of its numbers */
export const htmlMatrix = (M: Mat): string =>
  `<table>${M.map(r => `<tr>${r.map(x => `<td>${fmt(x)}</td>`).join('')}</tr>`).join('')}</table>`;
