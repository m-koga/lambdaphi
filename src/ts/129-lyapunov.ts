// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Lyapunov's method: V(x) = xᵀPx from FᵀP + PF = −Q =================
   The panel Lyapunov function (444-lyapunov-view.ts): for the matrix F of the free motion (A, or the closed loop)
   and a positive definite Q, the solution P of the Lyapunov equation FᵀP + PF = −Q. P is positive definite exactly
   when every eigenvalue of F has a negative real part; then V(x) = xᵀPx is positive and decreases along every motion,
   V̇ = −xᵀQx. The free motion x(t) = e^{Ft}x(0), V along it, and for two states the level curves V(x) = c (ellipses)
   that the motion crosses inwards. */
import { eig, expm, eye, type Mat, scale } from './030-matrix.ts';
import { InputError } from './040-parser.ts';
import { lyap } from './093-lqr.ts';

/** The solution P (symmetrized; Q = I when not given), its eigenvalues (real, in increasing order) and whether it is
 *  positive definite; an InputError when the equation has no unique solution (two eigenvalues of F add up to zero) */
export function lyapunovOf(F: Mat, Q: Mat = eye(F.length)): { P: Mat; eigP: number[]; definite: boolean } {
  let X: Mat;
  try {
    X = lyap(F, Q);
  } catch {
    throw new InputError('FᵀP + PF = −Q has no unique solution: two eigenvalues of F add up to zero');
  }
  const P = X.map((r, i) => r.map((x, j) => (x + X[j][i]) / 2)),
    big = Math.max(1, ...P.flat().map(Math.abs));
  if (!P.flat().every(Number.isFinite) || big > 1e12)
    throw new InputError('FᵀP + PF = −Q has no unique solution: two eigenvalues of F add up to zero');
  const eigP = eig(P)
    .map(z => z.re)
    .sort((a, b) => a - b);
  return { P, eigP, definite: eigP[0] > 1e-10 * big };
}
/** V(x) = xᵀPx */
export const quadForm = (P: Mat, x: number[]): number =>
  P.reduce((s, row, i) => s + x[i] * row.reduce((t, p, j) => t + p * x[j], 0), 0);
/** The free motion x(t) = e^{Ft}x(0) at N + 1 equally spaced times up to tEnd */
export function freeMotion(F: Mat, x0: number[], tEnd: number, N = 300): { t: number[]; x: number[][] } {
  const E = expm(scale(F, tEnd / N)),
    t = [0],
    x = [x0.slice()];
  for (let k = 1; k <= N; k++) {
    const p = x[k - 1];
    x.push(E.map(row => row.reduce((s, a, j) => s + a * p[j], 0)));
    t.push((k * tEnd) / N);
  }
  return { t, x };
}
/** The level curve xᵀPx = c of a positive definite 2 × 2 matrix P (an ellipse, N + 1 points) */
export function levelCurve(P: Mat, c: number, N = 120): { x: number[]; y: number[] } {
  const x: number[] = [],
    y: number[] = [];
  for (let k = 0; k <= N; k++) {
    const th = (2 * Math.PI * k) / N,
      d = [Math.cos(th), Math.sin(th)],
      // the point r d on the curve: r² dᵀPd = c
      r = Math.sqrt(c / quadForm(P, d));
    x.push(r * d[0]);
    y.push(r * d[1]);
  }
  return { x, y };
}
