// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Analysis: transfer functions, step-response measures, controllability and observability =================
   - The transfer function from input j to output i is N(s)/D(s) with D(s) = det(sI − A) and, since B_j C_i has rank 1,
     C_i (sI − A)⁻¹ B_j = (det(sI − A + B_j C_i) − det(sI − A)) / det(sI − A); D_ij adds D_ij D(s). Its poles are the
     eigenvalues of A; nothing is cancelled (a pole and a zero at the same place show a part of the system that the
     input does not reach or the output does not see, Chapter 6).
   - Ranks come from the singular values (one-sided Jacobi), with the tolerance max(rows, cols) · 1e-10 · σ_max.
   - The controllability and observability of each eigenvalue λ (the PBH test): rank [A − λI, B] = n and
     rank [A − λI; C] = n. A complex λ is tested through the real matrix [[Re M, −Im M], [Im M, Re M]], whose rank is
     twice the rank of M.
   - The measures of a step response: final value, rise time (10–90 % of the final value), overshoot and settling
     time (2 %), both relative to the final value (as in the textbook), and the time of the peak. They are found on
     4000 points of the response, then exactly between two of them (085-root.ts): the step response at any time t
     and its derivative come from one matrix exponential of [[A, B_j], [0, 0]] t, which holds e^{At} and
     ∫₀ᵗ e^{Aτ} dτ B_j; the rise and settling times are the times the response reaches its levels, the peak the time its
     derivative is zero. */
import { type Complex, eig, expm, type Mat, cols, mul, rows, solve, zeros } from './030-matrix.ts';
import { charPoly, type Poly, polyAdd, polyEval, roots, trim } from './055-poly.ts';
import type { System } from './060-state.ts';
import { simulate } from './070-response.ts';
import { rootIn } from './085-root.ts';

/** The singular values of a matrix, in decreasing order */
export function singularValues(M: Mat): number[] {
  // work on the orientation with fewer columns
  const A = cols(M) > rows(M) ? M[0].map((_, j) => M.map(r => r[j])) : M.map(r => r.slice()),
    m = rows(A),
    n = cols(A);
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n - 1; p++)
      for (let q = p + 1; q < n; q++) {
        let a = 0,
          b = 0,
          c = 0;
        for (let i = 0; i < m; i++) {
          a += A[i][p] * A[i][p];
          b += A[i][q] * A[i][q];
          c += A[i][p] * A[i][q];
        }
        if (Math.abs(c) <= 1e-15 * Math.sqrt(a * b)) continue;
        off = Math.max(off, Math.abs(c) / Math.sqrt(a * b));
        const z = (b - a) / (2 * c),
          t = Math.sign(z || 1) / (Math.abs(z) + Math.sqrt(1 + z * z)),
          cs = 1 / Math.sqrt(1 + t * t),
          sn = cs * t;
        for (let i = 0; i < m; i++) {
          const x = A[i][p],
            y = A[i][q];
          A[i][p] = cs * x - sn * y;
          A[i][q] = sn * x + cs * y;
        }
      }
    if (off < 1e-15) break;
  }
  return Array.from({ length: n }, (_, j) => Math.hypot(...A.map(r => r[j]))).sort((x, y) => y - x);
}
/** The numerical rank of a matrix */
export function rank(M: Mat): number {
  if (!rows(M) || !cols(M)) return 0;
  const s = singularValues(M),
    tol = Math.max(rows(M), cols(M)) * 1e-10 * s[0];
  return s.filter(x => x > tol).length;
}

/** The controllability matrix [B AB … A^(n−1)B] */
export function ctrbMatrix(A: Mat, B: Mat): Mat {
  const blocks: Mat[] = [B];
  for (let k = 1; k < rows(A); k++) blocks.push(mul(A, blocks[k - 1]));
  return A.map((_, i) => blocks.flatMap(Bk => Bk[i]));
}
/** The observability matrix [C; CA; …; CA^(n−1)] */
export function obsvMatrix(A: Mat, C: Mat): Mat {
  const blocks: Mat[] = [C];
  for (let k = 1; k < rows(A); k++) blocks.push(mul(blocks[k - 1], A));
  return blocks.flat();
}
// the rank of a complex matrix Re + j Im, through its real form of twice the size
function complexRank(Re: Mat, Im: Mat): number {
  const top = Re.map((r, i) => [...r, ...Im[i].map(x => -x)]),
    bottom = Re.map((r, i) => [...Im[i], ...r]);
  return rank([...top, ...bottom]) / 2;
}
/** For each eigenvalue (once for a complex pair), whether its mode can be moved by the inputs and seen in the outputs */
export function modes(sys: System, eigs: Complex[]): { lam: Complex; controllable: boolean; observable: boolean }[] {
  const { A, B, C, n } = sys,
    out: { lam: Complex; controllable: boolean; observable: boolean }[] = [];
  for (const lam of eigs) {
    if (lam.im < -1e-14 * (1 + Math.abs(lam.re))) continue;
    if (
      out.some(
        o =>
          Math.abs(o.lam.re - lam.re) < 1e-9 * (1 + Math.abs(lam.re)) &&
          Math.abs(o.lam.im - lam.im) < 1e-9 * (1 + Math.abs(lam.im)),
      )
    )
      continue;
    const re = A.map((r, i) => r.map((x, j) => x - (i === j ? lam.re : 0))),
      im = A.map((_, i) => A.map((__, j) => (i === j ? -lam.im : 0))),
      ctrl = complexRank(
        re.map((r, i) => [...r, ...B[i]]),
        im.map((r, i) => [...r, ...B[i].map(() => 0)]),
      ),
      obs = complexRank([...re, ...C], [...im, ...C.map(r => r.map(() => 0))]);
    out.push({ lam, controllable: ctrl === n, observable: obs === n });
  }
  return out;
}

export interface TransferFunction {
  num: Poly;
  den: Poly;
  poles: Complex[];
  zeros: Complex[];
  /** G(0), or ±Infinity / NaN when D(0) = 0 */
  dcGain: number;
}
/** The transfer function from input j to output i */
export function transferFunction(sys: System, i: number, j: number): TransferFunction {
  const { A, B, C, D } = sys,
    den = charPoly(A),
    BC = B.map(r => C[i].map(c => r[j] * c)),
    shifted = charPoly(A.map((r, a) => r.map((x, b) => x - BC[a][b]))),
    // det(sI − A + B_j C_i) is the characteristic polynomial of A − B_j C_i
    strict = polyAdd(shifted, den, -1),
    raw = polyAdd(
      strict,
      den.map(c => c * D[i][j]),
    ),
    scale = den.reduce((s, c) => Math.max(s, Math.abs(c)), 0),
    // round-off of the subtraction: coefficients far below those of the denominator are zero
    num = raw.map(c => (Math.abs(c) < 1e-10 * scale ? 0 : c)),
    n0 = polyEval(den, 0),
    nn = polyEval(num, 0);
  return {
    num: trim(num),
    den,
    // the poles are the eigenvalues of A (more accurate than the roots of its characteristic polynomial)
    poles: eig(A),
    zeros: roots(trim(num)),
    dcGain: Math.abs(n0) > 1e-12 * scale ? nn / n0 : nn === 0 ? NaN : nn * Math.sign(n0 || 1) * Infinity,
  };
}

interface StepMeasures {
  final: number;
  /** 10–90 % rise time, time of the peak, overshoot (%) and 2 % settling time, all relative to the final value */
  rise: number;
  peakTime: number;
  overshoot: number;
  settling: number;
  /** the response these were read from */
  t: number[];
  y: number[];
}
/** The measures of the unit step response from input j to output i of a stable system (null if it is not stable or
 *  its final value is 0) */
export function stepMeasures(sys: System, eigs: Complex[], i: number, j: number): StepMeasures | null {
  const slowest = Math.max(...eigs.map(e => e.re));
  if (!(slowest < 0)) return null;
  // the final value −C A⁻¹ B + D
  const x = solve(
      sys.A,
      sys.B.map(r => [-r[j]]),
    ),
    final = sys.C[i].reduce((s, c, k) => s + c * x[k][0], 0) + sys.D[i][j];
  if (Math.abs(final) < 1e-12) return null;
  const T = Math.min(1e5, 12 / -slowest),
    N = 4000,
    r = simulate(sys, new Array<number>(sys.n).fill(0), { kind: 'step', amp: 1, freq: 1, ch: j }, T, N),
    y = r.y.map(v => v[i] / final),
    step = stepAt(sys, i, j),
    at = (t: number) => {
      const v = step(t);
      return { y: v.y / final, dy: v.dy / final };
    },
    // the time at which y/final first reaches the level v: between the two points around it, exactly
    reach = (v: number) => {
      const k = y.findIndex(z => z >= v);
      return k <= 0 ? 0 : rootIn(t => at(t).y - v, r.t[k - 1], r.t[k]);
    };
  let peak = 0;
  y.forEach((v, k) => (v > y[peak] ? (peak = k) : 0));
  let last = -1;
  y.forEach((v, k) => (Math.abs(v - 1) > 0.02 ? (last = k) : 0));
  // the peak: where the derivative is zero between the points around the largest one (else that point)
  const tp = peak > 0 && peak < N ? rootIn(t => at(t).dy, r.t[peak - 1], r.t[peak + 1]) : NaN,
    peakTime = Number.isNaN(tp) ? r.t[peak] : tp,
    yp = Number.isNaN(tp) ? y[peak] : Math.max(y[peak], at(tp).y),
    // the settling time: where |y − 1| falls to 2 % for the last time, between the last point outside and the next
    settling = last < 0 ? 0 : last >= N ? r.t[N] : rootIn(t => Math.abs(at(t).y - 1) - 0.02, r.t[last], r.t[last + 1]);
  return {
    final,
    rise: reach(0.9) - reach(0.1),
    peakTime,
    overshoot: Math.max(0, (yp - 1) * 100),
    settling,
    t: r.t,
    y: r.y.map(v => v[i]),
  };
}

/** The unit step response from input j to output i at any time t, and its derivative (from a zero state):
 *  e^{Mt} with M = [[A, B_j], [0, 0]] is [[e^{At}, ∫₀ᵗ e^{Aτ} dτ B_j], [0, 1]], and dy/dt = C_i e^{At} B_j */
export function stepAt(sys: Pick<System, 'A' | 'B' | 'C' | 'D'>, i: number, j: number) {
  const n = sys.A.length,
    M = zeros(n + 1, n + 1);
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < n; b++) M[a][b] = sys.A[a][b];
    M[a][n] = sys.B[a][j];
  }
  return (t: number) => {
    const E = expm(M.map(r => r.map(x => x * t)));
    let y = sys.D[i][j],
      dy = 0;
    for (let a = 0; a < n; a++) {
      y += sys.C[i][a] * E[a][n];
      for (let b = 0; b < n; b++) dy += sys.C[i][a] * E[a][b] * sys.B[b][j];
    }
    return { y, dy };
  };
}
