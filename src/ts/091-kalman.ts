// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The controllable part of a system (Kalman's decomposition) =================
   An orthonormal change of the states x = T x̄ that splits (A, B) into its controllable part and the rest,
   Ā = TᵀAT = [A11 A12; 0 A22], B̄ = TᵀB = [B1; 0]. The eigenvalues of A22 are those no gain K moves (A − BK has them
   whatever K is); pole placement places the poles of (A11, B1) and leaves them where they are (095-feedback.ts), and
   the same split of (Aᵀ, Cᵀ) gives the eigenvalues no observer gain L moves (096-observer.ts). The plot of the poles
   marks them (418-poles-view.ts) and they cannot be dragged (445-pole-drag.ts). */
import { type Complex, eig, type Mat, mul, rows, transpose, zeros } from './030-matrix.ts';
import { ctrbMatrix } from './090-analysis.ts';

/** The split of (A, B): T, the size r of the controllable part, and the blocks A11 (r × r), B1 (r × m), A22 */
interface Split {
  T: Mat;
  r: number;
  A11: Mat;
  B1: Mat;
  A22: Mat;
}

// an orthonormal basis of the space of the columns of M (Gram–Schmidt, twice), then completed by the unit vectors to
// a basis of all the states; r: how many come from M
function basis(M: Mat): { T: Mat; r: number } {
  const n = rows(M),
    big = Math.max(1, ...M.flat().map(Math.abs)),
    qs: number[][] = [],
    add = (v: number[], tol: number) => {
      const w = v.slice();
      for (let pass = 0; pass < 2; pass++)
        for (const q of qs) {
          const d = q.reduce((s, qi, i) => s + qi * w[i], 0);
          for (let i = 0; i < n; i++) w[i] -= d * q[i];
        }
      const len = Math.hypot(...w);
      if (len > tol) qs.push(w.map(x => x / len));
    };
  for (let j = 0; j < (M[0]?.length ?? 0); j++)
    add(
      M.map(r => r[j]),
      1e-9 * big * n,
    );
  const r = qs.length;
  for (let i = 0; i < n && qs.length < n; i++)
    add(
      Array.from({ length: n }, (_, k) => (k === i ? 1 : 0)),
      1e-6,
    );
  return { T: Array.from({ length: n }, (_, i) => qs.map(q => q[i])), r };
}

/** Kalman's decomposition of (A, B) by controllability */
export function controllablePart(A: Mat, B: Mat): Split {
  const n = rows(A),
    { T, r } = basis(ctrbMatrix(A, B)),
    Ab = mul(mul(transpose(T), A), T),
    Bb = mul(transpose(T), B);
  return {
    T,
    r,
    A11: Ab.slice(0, r).map(row => row.slice(0, r)),
    B1: Bb.slice(0, r),
    A22: r < n ? Ab.slice(r).map(row => row.slice(r)) : zeros(0, 0),
  };
}
/** The eigenvalues of A no gain K moves in A − BK (none when (A, B) is controllable); for an observer, of (Aᵀ, Cᵀ) */
export const fixedEigs = (A: Mat, B: Mat): Complex[] => {
  const { A22 } = controllablePart(A, B);
  return A22.length ? eig(A22) : [];
};
/** Whether z is one of the eigenvalues zs (to the accuracy of the numbers shown) */
/** The eigenvalues that are not observable from y = Cx (fixed whatever the observer gain L is): those of the dual */
export const unobservableEigs = (A: Mat, C: Mat): Complex[] => fixedEigs(transpose(A), transpose(C));
export const among = (z: Complex, zs: Complex[]): boolean =>
  zs.some(f => Math.hypot(f.re - z.re, f.im - z.im) <= 1e-3 * (1 + Math.hypot(f.re, f.im)));
/** The poles written without the eigenvalues that cannot move (each once), or null when one of those is missing */
export function withoutFixed(poles: Complex[], fixed: Complex[]): Complex[] | null {
  const left = poles.slice();
  for (const f of fixed) {
    const k = left.findIndex(p => among(p, [f]));
    if (k < 0) return null;
    left.splice(k, 1);
  }
  return left;
}
/** The gain K = [K1 0] Tᵀ of all the states from the gain K1 (m × r) of the controllable part */
export const liftGain = (K1: Mat, s: Split, m: number): Mat => {
  const n = s.T.length,
    Kb = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (__, j) => (j < s.r ? K1[i][j] : 0)));
  return mul(Kb, transpose(s.T));
};
