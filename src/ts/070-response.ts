// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The time response of a linear system, and the eigenvalues of A =================
   The input is made by a small linear system of its own (a generator: a constant for a step, a pair of states for a
   sine or a ramp), joined to the plant: the joined system has no input, and its solution at the sample times is exact,
   z(t + h) = e^{Fh} z(t), with the matrix exponential e^{Fh} computed once. An impulse of area a on the input j moves
   the initial state by a times the column j of B (the response from t = 0+). */
import { type Complex, eig, expm, mulVec, scale, zeros } from './030-matrix.ts';
import type { InputKind, System } from './060-state.ts';

export interface Input {
  kind: InputKind;
  /** amplitude (the area of an impulse) */
  amp: number;
  /** angular frequency of a sine (rad/s) */
  freq: number;
  /** the input it is applied to (0, 1, …) */
  ch: number;
}
export interface Response {
  t: number[];
  /** the states, outputs and inputs at each time: x[k][i] */
  x: number[][];
  y: number[][];
  u: number[][];
}
/** The default number of intervals of a response */
export const STEPS = 500;

/** The generator of an input: g states with dg/dt = G g from g0, and the input amp · (first state) — a constant
 *  for a step, (sin ωt, cos ωt) for a sine, (t, 1) for a ramp of slope amp; none for no input or an impulse */
export function generatorOf(input: { kind: string; freq: number }): { G: number[][]; g0: number[] } {
  if (input.kind === 'step') return { G: [[0]], g0: [1] };
  if (input.kind === 'sine')
    return {
      G: [
        [0, input.freq],
        [-input.freq, 0],
      ],
      g0: [0, 1],
    };
  if (input.kind === 'ramp')
    return {
      G: [
        [0, 1],
        [0, 0],
      ],
      g0: [0, 1],
    };
  return { G: [], g0: [] };
}

/** The response from the initial state x0 to the input over 0 ≤ t ≤ tEnd, at N + 1 equally spaced times */
export function simulate(sys: System, x0: number[], input: Input, tEnd: number, N: number = STEPS): Response {
  const { A, B, C, D, n, m } = sys,
    ch = Math.min(Math.max(0, input.ch), m - 1),
    { G, g0 } = generatorOf(input),
    g = g0.length,
    a = input.amp;
  // the joined system dz/dt = F z, z = [x; generator]
  const F = zeros(n + g, n + g);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) F[i][j] = A[i][j];
    if (g) F[i][n] = a * B[i][ch];
  }
  for (let i = 0; i < g; i++) for (let j = 0; j < g; j++) F[n + i][n + j] = G[i][j];
  const h = tEnd / N,
    E = expm(scale(F, h));
  let z = [...x0, ...g0];
  if (input.kind === 'impulse') for (let i = 0; i < n; i++) z[i] += a * B[i][ch];
  const out: Response = { t: [], x: [], y: [], u: [] };
  for (let k = 0; k <= N; k++) {
    const x = z.slice(0, n),
      u = new Array<number>(m).fill(0);
    if (g) u[ch] = a * z[n];
    out.t.push(k * h);
    out.x.push(x);
    out.u.push(u);
    out.y.push(mulVec(C, x).map((v, i) => v + D[i].reduce((s, d, j) => s + d * u[j], 0)));
    z = mulVec(E, z);
  }
  return out;
}

/** The value of the input at the time t (an impulse is not a value: see simulate) */
export function inputAt(input: Input, m: number, t: number): number[] {
  const u = new Array<number>(m).fill(0),
    ch = Math.min(Math.max(0, input.ch), m - 1);
  if (input.kind === 'step') u[ch] = input.amp;
  if (input.kind === 'sine') u[ch] = input.amp * Math.sin(input.freq * t);
  if (input.kind === 'ramp') u[ch] = input.amp * t;
  return u;
}
/** The number of Runge–Kutta steps in each interval of the response of a nonlinear model */
export const SUBSTEPS = 20;

/** The response of the model before linearization dx/dt = f(x, u), y = C x + D u, by the classical Runge–Kutta
 *  method (SUBSTEPS steps in each interval). An impulse of area a on the input j moves the state by
 *  f(x0, a e_j) − f(x0, 0), as for any model in which the input enters linearly. The response is cut where the
 *  state leaves the finite numbers. */
export function simulateNonlinear(
  sys: System,
  f: (x: number[], u: number[]) => number[],
  x0: number[],
  input: Input,
  tEnd: number,
  N: number = STEPS,
): Response {
  const { C, D, m } = sys,
    h = tEnd / N / SUBSTEPS,
    out: Response = { t: [], x: [], y: [], u: [] };
  let x = x0.slice();
  if (input.kind === 'impulse') {
    const e = new Array<number>(m).fill(0);
    e[Math.min(Math.max(0, input.ch), m - 1)] = input.amp;
    const f1 = f(x, e),
      f0 = f(x, new Array<number>(m).fill(0));
    x = x.map((v, i) => v + f1[i] - f0[i]);
  }
  const add = (a: number[], b: number[], k: number) => a.map((v, i) => v + k * b[i]);
  for (let k = 0; k <= N; k++) {
    const t = (k * tEnd) / N,
      u = inputAt(input, m, t);
    if (!x.every(Number.isFinite)) break;
    out.t.push(t);
    out.x.push(x);
    out.u.push(u);
    out.y.push(mulVec(C, x).map((v, i) => v + D[i].reduce((s, d, j) => s + d * u[j], 0)));
    for (let j = 0; j < SUBSTEPS && k < N; j++) {
      const ts = t + j * h,
        k1 = f(x, inputAt(input, m, ts)),
        k2 = f(add(x, k1, h / 2), inputAt(input, m, ts + h / 2)),
        k3 = f(add(x, k2, h / 2), inputAt(input, m, ts + h / 2)),
        k4 = f(add(x, k3, h), inputAt(input, m, ts + h));
      x = x.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    }
  }
  return out;
}

/** The eigenvalues of A and the stability they mean: 'stable' (all in the open left half-plane), 'unstable' (one
 *  in the open right half-plane) or 'boundary' (none to the right, one on the imaginary axis: within a relative
 *  tolerance, so that round-off does not decide) */
export function stabilityOf(eigs: Complex[]): 'stable' | 'boundary' | 'unstable' {
  const size = eigs.reduce((s, e) => Math.max(s, Math.hypot(e.re, e.im)), 0),
    tol = 1e-9 * (1 + size),
    maxRe = eigs.reduce((s, e) => Math.max(s, e.re), -Infinity);
  return maxRe > tol ? 'unstable' : maxRe >= -tol ? 'boundary' : 'stable';
}
export const eigenvalues = (sys: System): Complex[] => eig(sys.A);
