// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Self-check exercises: the formulas of the hand solutions =================
   The formulas the problems of 125-quiz.ts are solved with by hand (second-order systems, B = (0, 1)ᵀ, C = (1, 0), a
   first-order plant), used for their answers and their steps (126-quiz-steps.ts); the tests compare them with the
   computing layers of the simulator. */
import type { Mat } from './030-matrix.ts';

// a whole number from lo to hi, at random
const int = (r: () => number, lo: number, hi: number) => lo + Math.floor((hi - lo + 1) * r());
/** A 2 × 2 matrix of whole numbers with the eigenvalues l1, l2, and its eigenvectors (the columns of V, whole
 *  numbers, det V = 1): A = V diag(l1, l2) V⁻¹ */
export function withEigenvalues(r: () => number, l1: number, l2: number): { A: Mat; V: Mat } {
  const a = int(r, -2, 2),
    c = int(r, -1, 1),
    V = [
      [1, a],
      [c, 1 + a * c],
    ],
    W = [
      [1 + a * c, -a],
      [-c, 1],
    ];
  const A = [0, 1].map(i => [0, 1].map(j => V[i][0] * l1 * W[0][j] + V[i][1] * l2 * W[1][j]));
  return { A, V };
}
// the gains of pole placement for A, B = (0, 1)ᵀ (or of an observer for Aᵀ, C = (1, 0) by duality), with the
// characteristic polynomial s² + d1 s + d0 of the poles wanted
const charOf = (ps: number[]) => ({ d1: -(ps[0] + ps[1]), d0: ps[0] * ps[1] });
/** The gain K = (k1, k2) that places the poles of A − BK with B = (0, 1)ᵀ (a12 ≠ 0) */
export function placeTwo(A: Mat, ps: number[]): [number, number] {
  const { d1, d0 } = charOf(ps),
    k2 = A[0][0] + A[1][1] + d1,
    k1 = A[1][0] + (d0 - A[0][0] * (A[1][1] - k2)) / A[0][1];
  return [k1, k2];
}
/** The gain L = (l1, l2)ᵀ that places the poles of A − LC with C = (1, 0) (a12 ≠ 0) */
export function observerTwo(A: Mat, ps: number[]): [number, number] {
  const { d1, d0 } = charOf(ps),
    l1 = A[0][0] + A[1][1] + d1,
    l2 = A[1][0] + (d0 - (A[0][0] - l1) * A[1][1]) / A[0][1];
  return [l1, l2];
}
/** The LQR of ẋ = ax + bu with J = ∫(q x² + r u²) dt: the solution P of the Riccati equation, the gain K, the pole */
export function lqrOne(a: number, b: number, q: number, r: number) {
  const root = Math.sqrt(a * a + (b * b * q) / r),
    P = (r * (a + root)) / (b * b);
  return { P, K: (b * P) / r, pole: -root };
}
// the transfer function of ẋ = Ax + Bu, y = Cx (2 × 2): (b1 s + b0)/(s² + a1 s + a0)
export function tfTwo(A: Mat, B: Mat, C: Mat) {
  const c = C[0],
    b = [B[0][0], B[1][0]],
    adj0 = [
      [-A[1][1], A[0][1]],
      [A[1][0], -A[0][0]],
    ];
  return {
    b1: c[0] * b[0] + c[1] * b[1],
    b0: c[0] * (adj0[0][0] * b[0] + adj0[0][1] * b[1]) + c[1] * (adj0[1][0] * b[0] + adj0[1][1] * b[1]),
    a1: -(A[0][0] + A[1][1]),
    a0: A[0][0] * A[1][1] - A[0][1] * A[1][0],
  };
}
/** x(t) = e^{At}x(0) for A = V diag(l1, l2) V⁻¹ (det V = 1) */
export function expmTwo(V: Mat, ls: number[], x0: number[], t: number): number[] {
  const W = [
      [V[1][1], -V[0][1]],
      [-V[1][0], V[0][0]],
    ],
    c = W.map(r => r[0] * x0[0] + r[1] * x0[1]),
    e = ls.map(l => Math.exp(l * t));
  return [0, 1].map(i => V[i][0] * c[0] * e[0] + V[i][1] * c[1] * e[1]);
}
/** The measures of the step response of ωn²/(s² + 2ζωn s + ωn²) by the formulas of the book: the overshoot M_p (a
 *  fraction), the peak time and the settling time 4/(ζωn) */
export function secondOrder(z: number, wn: number) {
  const wd = wn * Math.sqrt(1 - z * z);
  return { wd, Mp: Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)), tp: Math.PI / wd, ts: 4 / (z * wn) };
}
/** The gains k, k_I of the integral servo of ẋ = ax + bu, y = x (u = −kx + k_I z, ż = r − y) for the poles ps */
export function servoOne(a: number, b: number, ps: number[]): [number, number] {
  const { d1, d0 } = charOf(ps);
  return [(d1 + a) / b, d0 / b];
}
/** The deadbeat gain of the double integrator ẋ₁ = x₂, ẋ₂ = bu sampled with the period T */
export const deadbeatTwo = (b: number, T: number): [number, number] => [1 / (b * T * T), 3 / (2 * b * T)];
/** The relative gain λ₁₁ of a 2 × 2 DC gain matrix */
export const rga11 = (G: Mat) => (G[0][0] * G[1][1]) / (G[0][0] * G[1][1] - G[0][1] * G[1][0]);
/** The real eigenvalues of a 2 × 2 matrix, the smaller first (NaN for a complex pair) */
export function eigsTwo(A: Mat): number[] {
  const tr = A[0][0] + A[1][1],
    det = A[0][0] * A[1][1] - A[0][1] * A[1][0],
    d = Math.sqrt(tr * tr - 4 * det);
  return [(tr - d) / 2, (tr + d) / 2];
}
/** The poles of the loop with an observer: those of A − BK and of A − LC (B = (0, 1)ᵀ, C = (1, 0)) */
export function loopPoles(A: Mat, K: number[], L: number[]): number[] {
  return [
    ...eigsTwo([A[0], [A[1][0] - K[0], A[1][1] - K[1]]]),
    ...eigsTwo([
      [A[0][0] - L[0], A[0][1]],
      [A[1][0] - L[1], A[1][1]],
    ]),
  ];
}
// the rank of a 2 × 2 matrix
export const rank2 = (M: Mat) =>
  Math.abs(M[0][0] * M[1][1] - M[0][1] * M[1][0]) > 1e-9 ? 2 : M.flat().some(x => Math.abs(x) > 1e-9) ? 1 : 0;
/** The controllability and observability matrices of a 2 × 2 system: [B AB] and [C; CA] */
export const ctrbTwo = (A: Mat, B: Mat): Mat => [
  [B[0][0], A[0][0] * B[0][0] + A[0][1] * B[1][0]],
  [B[1][0], A[1][0] * B[0][0] + A[1][1] * B[1][0]],
];
export const obsvTwo = (A: Mat, C: Mat): Mat => [
  [C[0][0], C[0][1]],
  [C[0][0] * A[0][0] + C[0][1] * A[1][0], C[0][0] * A[0][1] + C[0][1] * A[1][1]],
];
