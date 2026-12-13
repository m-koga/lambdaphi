// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Optimal control (LQR) =================
   - The cost J = ∫₀^∞ (xᵀQx + uᵀRu) dt of u = −Kx is the least with K = R⁻¹BᵀP, P the symmetric solution of the
     Riccati equation AᵀP + PA − PBR⁻¹BᵀP + Q = 0 that makes A − BK stable; the least cost is x(0)ᵀP x(0)
     (Chapter 11).
   - The Riccati equation is solved by the sign function of the Hamiltonian matrix H = [A −BR⁻¹Bᵀ; −Q −Aᵀ]
     (Newton's iteration with scaling by the determinant), whose stable invariant subspace gives P; two steps of
     Kleinman's iteration (each a Lyapunov equation) then refine it to the accuracy of the arithmetic.
   - Q (n × n, symmetric, positive semidefinite) and R (m × m, symmetric, positive definite) are written as
     matrices; a row of n numbers is the diagonal, and one number for R of one input. */
import { cols, eig, eye, type Mat, mul, rows, scale, solve, sub, transpose } from './030-matrix.ts';
import { InputError, parseMatrix } from './040-parser.ts';
import type { System } from './060-state.ts';

const diag = (d: number[]): Mat => d.map((x, i) => d.map((_, j) => (i === j ? x : 0)));
const sym = (M: Mat): Mat => M.map((r, i) => r.map((x, j) => (x + M[j][i]) / 2));
const normF = (M: Mat): number => Math.sqrt(M.reduce((s, r) => s + r.reduce((t, x) => t + x * x, 0), 0));

/** A weight of size k from its text (a matrix, a row of the diagonal, or one number when k = 1), checked to be
 *  symmetric and positive semidefinite (definite with strict) */
export function parseWeight(text: string, k: number, name: 'Q' | 'R', strict: boolean): Mat {
  if (!text.trim()) throw new InputError('Enter the weight {name}', { name });
  let M = parseMatrix(text);
  if (rows(M) === 1 && cols(M) === k && k > 1) M = diag(M[0]);
  if (rows(M) !== k || cols(M) !== k)
    throw new InputError('{name} must be {k} × {k}, or the row of its diagonal', { name, k });
  const big = Math.max(1, ...M.flat().map(Math.abs));
  for (let i = 0; i < k; i++)
    for (let j = 0; j < i; j++)
      if (Math.abs(M[i][j] - M[j][i]) > 1e-12 * big) throw new InputError('{name} must be symmetric', { name });
  const low = Math.min(...eig(M).map(z => z.re));
  if (strict && !(low > 1e-12 * big)) throw new InputError('{name} must be positive definite', { name });
  if (!strict && low < -1e-12 * big)
    throw new InputError('{name} must be positive semidefinite (no negative eigenvalue)', { name });
  return M;
}

/** log |det M|, by Gaussian elimination with partial pivoting */
function logAbsDet(M: Mat): number {
  const a = M.map(r => r.slice()),
    n = rows(a);
  let s = 0;
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(a[i][k]) > Math.abs(a[p][k])) p = i;
    if (a[p][k] === 0) return -Infinity;
    [a[k], a[p]] = [a[p], a[k]];
    s += Math.log(Math.abs(a[k][k]));
    for (let i = k + 1; i < n; i++) {
      const f = a[i][k] / a[k][k];
      for (let j = k; j < n; j++) a[i][j] -= f * a[k][j];
    }
  }
  return s;
}

/** The solution X of the Lyapunov equation FᵀX + XF + M = 0 (by the Kronecker product, for small n) */
export function lyap(F: Mat, M: Mat): Mat {
  const n = rows(F),
    N = n * n,
    big: Mat = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  // the unknown X[i][j] is element i·n + j
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const r = i * n + j;
      for (let k = 0; k < n; k++) {
        big[r][k * n + j] += F[k][i];
        big[r][i * n + k] += F[k][j];
      }
    }
  const x = solve(
    big,
    M.flat().map(v => [-v]),
  );
  return sym(Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => x[i * n + j][0])));
}

/** The stabilizing solution P of AᵀP + PA − PBR⁻¹BᵀP + Q = 0, or an InputError when there is none ((A, B) not
 *  stabilizable or (Q, A) not detectable) */
export function care(A: Mat, B: Mat, Q: Mat, R: Mat): Mat {
  const n = rows(A),
    G = mul(mul(B, solve(R, eye(rows(R)))), transpose(B)),
    none = () =>
      new InputError(
        'The Riccati equation has no stabilizing solution: (A, B) must be stabilizable and every unstable mode seen in Q',
      );
  // the sign function of H
  let Z: Mat = [
    ...A.map((r, i) => [...r, ...G[i].map(x => -x)]),
    ...Q.map((r, i) => [...r.map(x => -x), ...A.map(row => -row[i])]),
  ];
  for (let it = 0; it < 100; it++) {
    let Zi: Mat;
    try {
      Zi = solve(Z, eye(2 * n));
    } catch {
      throw none();
    }
    const ld = logAbsDet(Z),
      c = Number.isFinite(ld) ? Math.exp(-ld / (2 * n)) : 1,
      next = scale(sub(scale(Z, c), scale(Zi, -1 / c)), 0.5);
    const d = normF(sub(next, Z)) / Math.max(1, normF(next));
    Z = next;
    if (!next.flat().every(Number.isFinite)) throw none();
    if (d < 1e-13) break;
  }
  // [W12; W22 + I] P = −[W11 + I; W21], solved in the least-squares sense
  const W = (i0: number, j0: number) => Z.slice(i0, i0 + n).map(r => r.slice(j0, j0 + n)),
    I = eye(n),
    M = [...W(0, n), ...W(n, n).map((r, i) => r.map((x, j) => x + I[i][j]))],
    Nn = [...W(0, 0).map((r, i) => r.map((x, j) => -(x + I[i][j]))), ...W(n, 0).map(r => r.map(x => -x))],
    Mt = transpose(M);
  let P: Mat;
  try {
    P = sym(solve(mul(Mt, M), mul(Mt, Nn)));
  } catch {
    throw none();
  }
  if (!P.flat().every(Number.isFinite)) throw none();
  // Kleinman's refinement: K = R⁻¹BᵀP, (A − BK)ᵀP + P(A − BK) + Q + KᵀRK = 0
  const Rinv = solve(R, eye(rows(R)));
  for (let it = 0; it < 2; it++) {
    const K = mul(mul(Rinv, transpose(B)), P),
      F = sub(A, mul(B, K));
    if (Math.max(...eig(F).map(z => z.re)) >= 0) throw none();
    P = lyap(F, add2(Q, mul(mul(transpose(K), R), K)));
  }
  const K = mul(mul(Rinv, transpose(B)), P);
  if (Math.max(...eig(sub(A, mul(B, K))).map(z => z.re)) >= 0) throw none();
  return P;
}
const add2 = (X: Mat, Y: Mat): Mat => X.map((r, i) => r.map((x, j) => x + Y[i][j]));

/** The optimal regulator of a system for the weights: K = R⁻¹BᵀP, P, Q and R */
export interface Lqr {
  K: Mat;
  P: Mat;
  Q: Mat;
  R: Mat;
}
export function lqrOf(sys: Pick<System, 'A' | 'B'>, Q: Mat, R: Mat): Lqr {
  const P = care(sys.A, sys.B, Q, R);
  return { K: mul(mul(solve(R, eye(rows(R))), transpose(sys.B)), P), P, Q, R };
}

/** The least cost x(0)ᵀ P x(0) */
export const lqrCost = (P: Mat, x0: number[]): number =>
  x0.reduce((s, xi, i) => s + xi * P[i].reduce((t, p, j) => t + p * x0[j], 0), 0);

/** For one input: the smallest |1 + K(jωI − A)⁻¹B| over ω (the return difference; ≥ 1 for every LQR, the circle
 *  condition), from det(jωI − A + BK) / det(jωI − A), and the ω where it is least (Infinity: as ω → ∞) */
export function returnDifference(A: Mat, B: Mat, K: Mat): { min: number; w: number } {
  const open = eig(A),
    closed = eig(sub(A, mul(B, K))),
    at = (w: number) => {
      let r = 0;
      for (const p of closed) r += Math.log(Math.hypot(p.re, w - p.im));
      for (const p of open) r -= Math.log(Math.hypot(p.re, w - p.im));
      return Math.exp(r);
    };
  let best = { min: 1, w: Infinity };
  for (let k = 0; k <= 1200; k++) {
    const w = 10 ** (-4 + (8 * k) / 1200),
      v = at(w);
    if (Number.isFinite(v) && v < best.min) best = { min: v, w };
  }
  if (best.w !== Infinity) {
    // golden-section search around the best point of the grid
    let a = best.w / 10 ** (8 / 1200),
      b = best.w * 10 ** (8 / 1200);
    for (let it = 0; it < 60; it++) {
      const c = b - (b - a) / 1.618033988749895,
        d = a + (b - a) / 1.618033988749895;
      if (at(c) < at(d)) b = d;
      else a = c;
    }
    const w = (a + b) / 2;
    if (at(w) < best.min) best = { min: at(w), w };
  }
  return best;
}

/** The stabilizing solution P of the discrete-time Riccati equation P = AᵀPA − AᵀPB(R + BᵀPB)⁻¹BᵀPA + Q (the cost
 *  Σ xᵀQx + uᵀRu of x[k + 1] = A x[k] + B u[k]), by the structure-preserving doubling algorithm, or an InputError
 *  when there is none */
export function dare(A: Mat, B: Mat, Q: Mat, R: Mat): Mat {
  const n = rows(A),
    I = eye(n),
    none = () =>
      new InputError(
        'The Riccati equation has no stabilizing solution: (A, B) must be stabilizable and every unstable mode seen in Q',
      );
  let Ak = A,
    Gk = mul(mul(B, solve(R, eye(rows(R)))), transpose(B)),
    Hk = Q;
  for (let it = 0; it < 80; it++) {
    let Wi: Mat;
    try {
      Wi = solve(add2(I, mul(Gk, Hk)), I);
    } catch {
      throw none();
    }
    const AW = mul(Ak, Wi),
      nextH = add2(Hk, mul(mul(transpose(Ak), Hk), mul(Wi, Ak))),
      nextG = add2(Gk, mul(mul(AW, Gk), transpose(Ak))),
      nextA = mul(AW, Ak),
      d = normF(sub(nextH, Hk)) / Math.max(1, normF(nextH));
    Ak = nextA;
    Gk = sym(nextG);
    Hk = sym(nextH);
    if (!Hk.flat().every(Number.isFinite)) throw none();
    if (d < 1e-14) break;
  }
  const P = Hk,
    K = dlqrGain(A, B, R, P);
  if (Math.max(...eig(sub(A, mul(B, K))).map(z => Math.hypot(z.re, z.im))) >= 1) throw none();
  return P;
}
/** K = (R + BᵀPB)⁻¹BᵀPA */
const dlqrGain = (A: Mat, B: Mat, R: Mat, P: Mat): Mat => {
  const BtP = mul(transpose(B), P);
  return solve(add2(R, mul(BtP, B)), mul(BtP, A));
};
/** The optimal regulator of a discrete-time system x[k + 1] = A x[k] + B u[k] for the weights */
export function dlqrOf(sys: Pick<System, 'A' | 'B'>, Q: Mat, R: Mat): Lqr {
  const P = dare(sys.A, sys.B, Q, R);
  return { K: dlqrGain(sys.A, sys.B, R, P), P, Q, R };
}
