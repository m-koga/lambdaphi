// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The decomposition of the free motion into modes =================
   The free motion ẋ = F x from x(0) (F = A without control, A − BK with a state feedback, the augmented loop with the
   integrator, z(0) = 0) written as a sum of modes, x(t) = Σ cᵢ e^{λᵢ t} vᵢ: the eigenvalues λᵢ of F, their
   eigenvectors vᵢ (the columns of V) and the coefficients c = V⁻¹ x(0). A complex pair is one real mode
   2 Re(c e^{λt} v). A repeated eigenvalue with fewer independent eigenvectors than its multiplicity (a Jordan block)
   has terms t e^{λt}: no decomposition is given then. With an observer, the modes of the state feedback (the
   separation principle: the error e = x − x̂ has the modes of A − LC); with digital control, those of the
   continuous-time design. */
import { type Complex, eig, eigenvector, type Mat, solve } from './030-matrix.ts';
import { type Settings } from './060-state.ts';
import { initialState } from './062-system-of.ts';
import { servoLoop } from './097-servo.ts';
import type { Result } from './102-results.ts';

/** A mode: its eigenvalue (of a pair, the one with the positive imaginary part), whether it stands for a pair, its
 *  eigenvector (real and imaginary parts, unit length, the largest element real and positive) and its coefficient */
export interface Mode {
  lam: Complex;
  pair: boolean;
  v: { re: number[]; im: number[] };
  c: Complex;
}
/** The decomposition: the modes, or the eigenvalues of F when it has a Jordan block */
export type Modes = { ok: true; modes: Mode[] } | { ok: false; eigs: Complex[] };
/** The matrix of the free motion, its initial state, the names of its states, the rows of the outputs (y = C x with
 *  zeros for the integrators), whether it is the closed loop and whether its states are those of the plant alone */
interface ModeSystem {
  F: Mat;
  x0: number[];
  states: string[];
  C: Mat;
  closed: boolean;
  plain: boolean;
}

/** The matrix of the free motion of the results and its initial state (of the settings st) */
export function modeSystemOf(r: Result, st: Settings): ModeSystem {
  const { sys, servo } = r,
    x0 = initialState(sys.n, st);
  if (!servo?.K) return { F: sys.A, x0, states: sys.states, C: sys.C, closed: false, plain: true };
  const l = servoLoop(sys, servo as typeof servo & { K: Mat });
  return {
    F: l.A,
    x0: [...x0, ...new Array<number>(l.A.length - sys.n).fill(0)],
    states: l.design.states,
    C: l.C,
    closed: true,
    plain: l.plain,
  };
}

// a complex linear system (Mr + j Mi) x = (br + j bi) solved as a real one of twice the size
function csolve(Mr: Mat, Mi: Mat, br: number[], bi: number[]): { re: number[]; im: number[] } {
  const n = Mr.length,
    big = [...Mr.map((row, i) => [...row, ...Mi[i].map(x => -x)]), ...Mi.map((row, i) => [...row, ...Mr[i]])],
    x = solve(
      big,
      [...br, ...bi].map(v => [v]),
    ).map(row => row[0]);
  return { re: x.slice(0, n), im: x.slice(n) };
}
// a complex vector of unit length with its largest element real and positive
function normalized(v: { re: number[]; im: number[] }) {
  let k = 0;
  v.re.forEach((_, i) => {
    if (Math.hypot(v.re[i], v.im[i]) > Math.hypot(v.re[k], v.im[k])) k = i;
  });
  const len = Math.hypot(...v.re, ...v.im),
    a = Math.hypot(v.re[k], v.im[k]),
    cr = v.re[k] / a / len,
    ci = -v.im[k] / a / len;
  return {
    re: v.re.map((x, i) => x * cr - v.im[i] * ci + 0),
    im: v.re.map((x, i) => x * ci + v.im[i] * cr + 0),
  };
}
// a scale of the matrix for the tolerances
const scaleOf = (F: Mat) => Math.max(1, ...F.map(row => row.reduce((s, x) => s + Math.abs(x), 0)));

// the eigenvector of a simple eigenvalue lam, by inverse iteration with a small shift
function simpleVector(F: Mat, lam: Complex) {
  const n = F.length,
    d = 1e-9 * (scaleOf(F) + Math.hypot(lam.re, lam.im)),
    Mr = F.map((row, i) => row.map((x, j) => x - (i === j ? lam.re + d : 0))),
    Mi = F.map((row, i) => row.map((_, j) => (i === j ? -lam.im : 0)));
  let v = { re: Array.from({ length: n }, (_, i) => 1 + i / n), im: new Array<number>(n).fill(0) };
  for (let k = 0; k < 4; k++) v = normalized(csolve(Mr, Mi, v.re, v.im));
  return v;
}

// a basis of the null space of the complex matrix F − lam I (row reduction with a tolerance)
function nullBasis(F: Mat, lam: Complex): { re: number[]; im: number[] }[] {
  const n = F.length,
    tol = 1e-6 * (scaleOf(F) + Math.hypot(lam.re, lam.im)),
    R = F.map((row, i) => row.map((x, j) => ({ re: x - (i === j ? lam.re : 0), im: i === j ? -lam.im : 0 }))),
    pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < n && r < n; c++) {
    let p = r;
    for (let i = r; i < n; i++) if (Math.hypot(R[i][c].re, R[i][c].im) > Math.hypot(R[p][c].re, R[p][c].im)) p = i;
    const piv = R[p][c],
      a = piv.re * piv.re + piv.im * piv.im;
    if (Math.sqrt(a) <= tol) continue;
    [R[p], R[r]] = [R[r], R[p]];
    // the pivot row divided by the pivot, then the column cleared in the other rows
    const inv = { re: piv.re / a, im: -piv.im / a };
    R[r] = R[r].map(z => ({ re: z.re * inv.re - z.im * inv.im, im: z.re * inv.im + z.im * inv.re }));
    for (let i = 0; i < n; i++) {
      if (i === r) continue;
      const f = R[i][c];
      R[i] = R[i].map((z, j) => ({
        re: z.re - (f.re * R[r][j].re - f.im * R[r][j].im),
        im: z.im - (f.re * R[r][j].im + f.im * R[r][j].re),
      }));
    }
    pivots.push(c);
    r++;
  }
  const free = Array.from({ length: n }, (_, j) => j).filter(j => !pivots.includes(j));
  return free.map(f => {
    const v = { re: new Array<number>(n).fill(0), im: new Array<number>(n).fill(0) };
    v.re[f] = 1;
    pivots.forEach((c, i) => {
      v.re[c] = -R[i][f].re;
      v.im[c] = -R[i][f].im;
    });
    return normalized(v);
  });
}

// the eigenvalues of F in groups of equal ones (the mean of each group), those with a negative imaginary part left out
function groups(F: Mat): { lam: Complex; m: number }[] {
  const out: { lam: Complex; m: number; all: Complex[] }[] = [],
    tol = 1e-5 * scaleOf(F);
  for (const e of eig(F)) {
    // the second of a pair left out; one with an imaginary part as small as the error is real
    if (e.im < 0 && -e.im >= tol) continue;
    const z = { re: e.re, im: Math.abs(e.im) < tol ? 0 : e.im };
    const g = out.find(g => Math.hypot(g.lam.re - z.re, g.lam.im - z.im) < tol);
    if (!g) {
      out.push({ lam: { ...z }, m: 1, all: [z] });
      continue;
    }
    g.all.push(z);
    g.m++;
    g.lam = {
      re: g.all.reduce((s, w) => s + w.re, 0) / g.m,
      im: g.all.reduce((s, w) => s + w.im, 0) / g.m,
    };
  }
  return out.map(({ lam, m }) => ({ lam: Math.abs(lam.im) < tol ? { re: lam.re, im: 0 } : lam, m }));
}

/** The modes of the free motion ẋ = F x from x0 (sorted as the eigenvalues: decreasing real part) */
export function modesOf(F: Mat, x0: number[]): Modes {
  const cols: { lam: Complex; pair: boolean; v: { re: number[]; im: number[] } }[] = [];
  for (const g of groups(F)) {
    let vs: { re: number[]; im: number[] }[];
    try {
      vs = g.m === 1 ? [simpleVector(F, g.lam)] : nullBasis(F, g.lam);
    } catch {
      vs = nullBasis(F, g.lam);
    }
    if (vs.length < g.m) return { ok: false, eigs: eig(F) };
    const pair = g.lam.im !== 0;
    for (const v of vs.slice(0, g.m))
      cols.push({ lam: g.lam, pair, v: pair ? v : { re: v.re, im: v.im.map(() => 0) } });
  }
  // V with the conjugate columns of the pairs; the coefficients c = V⁻¹ x(0)
  const all = cols.flatMap(c => (c.pair ? [c.v, { re: c.v.re, im: c.v.im.map(x => -x) }] : [c.v])),
    n = F.length,
    Vr = Array.from({ length: n }, (_, i) => all.map(v => v.re[i])),
    Vi = Array.from({ length: n }, (_, i) => all.map(v => v.im[i]));
  let c: { re: number[]; im: number[] };
  try {
    c = csolve(Vr, Vi, x0, new Array<number>(n).fill(0));
  } catch {
    return { ok: false, eigs: eig(F) };
  }
  let k = 0;
  const modes = cols.map(col => {
    const m = { ...col, c: { re: c.re[k] + 0, im: col.pair ? c.im[k] + 0 : 0 } };
    k += col.pair ? 2 : 1;
    return m;
  });
  return { ok: true, modes };
}

/** The motion of one mode at the times t: x(t) (one row a time) */
export function modeMotion(m: Mode, t: number[]): number[][] {
  const { lam, v, c } = m,
    // c v = a + j b
    a = v.re.map((x, i) => c.re * x - c.im * v.im[i]),
    b = v.re.map((x, i) => c.re * v.im[i] + c.im * x);
  return t.map(s => {
    const e = Math.exp(lam.re * s);
    if (!m.pair) return a.map(x => e * x + 0);
    const co = Math.cos(lam.im * s),
      si = Math.sin(lam.im * s);
    return a.map((x, i) => 2 * e * (x * co - b[i] * si) + 0);
  });
}

/** The directions of the real eigenvalues of A (each once): the lines a motion follows in the phase plane when it
 *  starts on them */
export const realDirections = (A: Mat, eigs: Complex[]): number[][] =>
  eigs
    .filter((e, k) => Math.abs(e.im) < 1e-12 && eigs.findIndex(f => Math.abs(f.re - e.re) < 1e-9) === k)
    .map(e => eigenvector(A, e.re));
