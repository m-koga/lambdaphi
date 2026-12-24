// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Polynomials, and the realizations of a transfer function =================
   A polynomial is the array of its coefficients in descending powers of s: [1, 3, 2] is s² + 3s + 2.
   The roots are the eigenvalues of the companion matrix; a polynomial is made from its roots by multiplying the
   factors (s − λ) of real roots and (s² − 2 Re λ s + |λ|²) of complex pairs, so that its coefficients are real.
   A transfer function N(s)/D(s) (deg N ≤ deg D) is realized in the controllable canonical form or in the observable
   canonical form (its transpose); the strictly proper part goes to A, B, C and the rest to D. */
import { type Complex, eig, type Mat, zeros } from './030-matrix.ts';

export type Poly = number[];

/** The polynomial without its leading zeros (coefficients smaller than tol times the largest one) */
export function trim(p: Poly, tol = 0): Poly {
  const big = p.reduce((m, c) => Math.max(m, Math.abs(c)), 0),
    k = p.findIndex(c => Math.abs(c) > tol * big);
  return k < 0 ? [0] : p.slice(k);
}
export const degree = (p: Poly): number => trim(p).length - 1;
export function polyMul(a: Poly, b: Poly): Poly {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
  return out;
}
export function polyAdd(a: Poly, b: Poly, kb = 1): Poly {
  const n = Math.max(a.length, b.length),
    pa = [...new Array<number>(n - a.length).fill(0), ...a],
    pb = [...new Array<number>(n - b.length).fill(0), ...b];
  return pa.map((x, i) => x + kb * pb[i]);
}
export const polyEval = (p: Poly, s: number): number => p.reduce((v, c) => v * s + c, 0);

/** The roots of a polynomial (the eigenvalues of its companion matrix). A repeated root is found only to about the
 *  square root of the precision, as a close pair or a pair with a tiny imaginary part: parts below 1e-7 of the size
 *  of the roots are set to 0. */
export function roots(p: Poly): Complex[] {
  const q = trim(p),
    n = q.length - 1;
  if (n < 1) return [];
  const C = zeros(n, n);
  for (let j = 0; j < n; j++) C[0][j] = -q[j + 1] / q[0];
  for (let i = 1; i < n; i++) C[i][i - 1] = 1;
  const rs = eig(C),
    size = rs.reduce((m, r) => Math.max(m, Math.hypot(r.re, r.im)), 0),
    tol = 1e-7 * (1 + size);
  return rs.map(r => ({ re: Math.abs(r.re) < tol ? 0 : r.re, im: Math.abs(r.im) < tol ? 0 : r.im }));
}
/** The monic polynomial with these roots (a complex root needs its conjugate in the list) */
export function fromRoots(rs: Complex[]): Poly {
  let p: Poly = [1];
  for (const r of rs) {
    if (Math.abs(r.im) <= 1e-14 * (1 + Math.abs(r.re))) p = polyMul(p, [1, -r.re]);
    else if (r.im > 0) p = polyMul(p, [1, -2 * r.re, r.re * r.re + r.im * r.im]);
  }
  return p;
}
/** The characteristic polynomial det(sI − A) */
export const charPoly = (A: Mat): Poly => fromRoots(eig(A));
/** A polynomial with its coefficients near zero (round-off, far below the largest) set to zero, as shown */
export function cleanPoly(p: Poly): Poly {
  const big = Math.max(...p.map(Math.abs), 1e-300);
  return p.map(c => (Math.abs(c) < 1e-10 * big ? 0 : c));
}

/** The quotient and remainder of a / b */
export function polyDiv(a: Poly, b: Poly): { q: Poly; r: Poly } {
  const B = trim(b);
  let r = trim(a).slice();
  const q: number[] = [];
  while (r.length >= B.length) {
    const c = r[0] / B[0];
    q.push(c);
    r = polyAdd(r, [...B, ...new Array<number>(r.length - B.length).fill(0)], -c).slice(1);
  }
  return { q: q.length ? q : [0], r: r.length ? r : [0] };
}

export type Realization = 'controllable' | 'observable';
/** A state-space realization of N(s)/D(s), deg N ≤ deg D, in a canonical form of order deg D */
export function realize(num: Poly, den: Poly, form: Realization = 'controllable'): { A: Mat; B: Mat; C: Mat; D: Mat } {
  const d = trim(den),
    n = d.length - 1;
  if (n < 1) throw new Error('the denominator must be of degree 1 or more');
  if (degree(num) > n) throw new Error('the numerator must not be of higher degree than the denominator');
  // the monic denominator s^n + a1 s^(n−1) + … + an, and N = d0 D + (strictly proper part)
  const a = d.map(c => c / d[0]),
    N = [...new Array<number>(n + 1 - trim(num).length).fill(0), ...trim(num)].map(c => c / d[0]),
    d0 = N[0],
    b = N.slice(1).map((c, i) => c - d0 * a[i + 1]);
  // controllable canonical form: the last row of A holds −an … −a1, B = e_n, C = [bn … b1]
  const A = zeros(n, n);
  for (let i = 0; i < n - 1; i++) A[i][i + 1] = 1;
  for (let j = 0; j < n; j++) A[n - 1][j] = -a[n - j];
  const B = zeros(n, 1);
  B[n - 1][0] = 1;
  const C = [b.slice().reverse()],
    D = [[d0]];
  if (form === 'controllable') return { A, B, C, D };
  // observable canonical form: the transpose (dual) of the controllable one
  return { A: A[0].map((_, j) => A.map(r => r[j])), B: C[0].map(c => [c]), C: [B.map(r => r[0])], D };
}
