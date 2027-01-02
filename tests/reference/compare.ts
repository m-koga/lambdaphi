// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= LambdaPhi against python-control =================
   The values of the computing layer for the cases of cases.ts, against those of python-control and slycot in
   values.json (make.py): the errors of each quantity, relative to the size of the reference (the largest entry of a
   matrix, |z| of a complex number, the value itself; an absolute error in percentage points for the overshoot and in
   dB and degrees for the margins). Used by tests/reference.test.ts and npm run accuracy. */
import { readFileSync } from 'node:fs';
import { type Complex, eig, expm, type Mat, mul, sub } from '../../src/ts/030-matrix.ts';
import type { Settings, System } from '../../src/ts/060-state.ts';
import { ctrbMatrix, obsvMatrix, rank, stepMeasures, transferFunction } from '../../src/ts/090-analysis.ts';
import { lqrOf } from '../../src/ts/093-lqr.ts';
import { placeGain } from '../../src/ts/095-feedback.ts';
import { c2d } from '../../src/ts/099-digital.ts';
import { bodeOf } from '../../src/ts/119-frequency.ts';
import { runWith } from '../helpers.ts';
import { REF_CASES, type RefCase } from './cases.ts';

type Pair = [number, number];
interface RefValues {
  versions: Record<string, string>;
  cases: {
    name: string;
    eig: Pair[];
    expm: Mat;
    ctrb: number;
    obsv: number;
    freq: { w: number; re: Mat; im: Mat }[];
    dcgain: Mat | null;
    lqr: { K: Mat; P: Mat; poles: Pair[] };
    c2d: { T: number; Ad: Mat; Bd: Mat };
    place?: { K: Mat };
    step?: { final: number; overshoot: number; peakTime: number; rise: number; settling: number; dt: number };
    margins?: { gm: number | null; wpc: number | null; pm: number | null; wgc: number | null };
  }[];
}
export const REF: RefValues = JSON.parse(readFileSync(new URL('./values.json', import.meta.url), 'utf8'));

const big = (M: Mat) => Math.max(1e-300, ...M.flat().map(Math.abs));
/** The largest difference of two matrices relative to the largest entry of the reference */
const relMat = (X: Mat, R: Mat) => Math.max(...R.flatMap((r, i) => r.map((x, j) => Math.abs(X[i][j] - x)))) / big(R);
const rel = (x: number, r: number) => Math.abs(x - r) / Math.max(Math.abs(r), 1e-300);
/** Two sets of complex numbers: each of the reference matched with the nearest one left, the largest distance
 *  relative to |z| (or 1 for z = 0) */
function relSet(xs: Complex[], rs: Pair[]): number {
  const left = xs.slice();
  let worst = 0;
  for (const [re, im] of rs) {
    let k = 0;
    left.forEach((z, i) =>
      Math.hypot(z.re - re, z.im - im) < Math.hypot(left[k].re - re, left[k].im - im) ? (k = i) : 0,
    );
    worst = Math.max(worst, Math.hypot(left[k].re - re, left[k].im - im) / Math.max(1, Math.hypot(re, im)));
    left.splice(k, 1);
  }
  return worst;
}
const full = (k: RefCase): System =>
  ({ ...k.sys, n: k.sys.A.length, m: k.sys.B[0].length, p: k.sys.C.length }) as unknown as System;
const eye = (n: number) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => +(i === j)));
const text = (M: Mat) => `[${M.map(r => r.map(String).join(' ')).join('; ')}]`;

// G(jω) of the pair (i, j) from the transfer function of the app, N(jω)/D(jω)
function tfAt(sys: System, i: number, j: number, w: number): Complex {
  const tf = transferFunction(sys, i, j),
    at = (c: number[]) =>
      c.reduce((z, a) => ({ re: z.re * 0 - z.im * w + a, im: z.re * w + z.im * 0 }), { re: 0, im: 0 }),
    n = at(tf.num),
    d = at(tf.den),
    q = d.re * d.re + d.im * d.im;
  return { re: (n.re * d.re + n.im * d.im) / q, im: (n.im * d.re - n.re * d.im) / q };
}

/** The errors of one case (undefined: not compared) */
export function caseErrors(k: RefCase) {
  const ref = REF.cases.find(c => c.name === k.name)!,
    sys = full(k),
    { A, B, C } = sys,
    n = A.length,
    m = B[0].length,
    lqr = lqrOf(sys, eye(n), eye(m)),
    d = c2d(A, B, ref.c2d.T);
  let freq = 0;
  for (const f of ref.freq)
    for (let i = 0; i < C.length; i++)
      for (let j = 0; j < m; j++) {
        const z = tfAt(sys, i, j, f.w),
          r = { re: f.re[i][j], im: f.im[i][j] };
        freq = Math.max(freq, Math.hypot(z.re - r.re, z.im - r.im) / Math.max(Math.hypot(r.re, r.im), 1e-300));
      }
  const place = ref.place && k.poles ? placeGain(sys, k.poles).K : null,
    out = {
      eig: relSet(eig(A), ref.eig),
      expm: relMat(expm(A), ref.expm),
      freq,
      dcgain: ref.dcgain
        ? Math.max(...ref.dcgain.flatMap((r, i) => r.map((x, j) => rel(transferFunction(sys, i, j).dcGain, x))))
        : undefined,
      ranks: rank(ctrbMatrix(A, B)) === ref.ctrb && rank(obsvMatrix(A, C)) === ref.obsv,
      lqrK: relMat(lqr.K, ref.lqr.K),
      lqrP: relMat(lqr.P, ref.lqr.P),
      lqrPoles: relSet(eig(sub(A, mul(B, lqr.K))), ref.lqr.poles),
      c2d: Math.max(relMat(d.Ad, ref.c2d.Ad), relMat(d.Bd, ref.c2d.Bd)),
      place: place && ref.place ? relMat(place, ref.place.K) : undefined,
      ...stepErrors(sys, place, ref.step),
      ...marginErrors(k, place, ref.margins),
    };
  return out;
}

// the measures of the step response (of the loop of the poles placed, or of the system), against python-control on
// 2 000 001 points (its own error about the spacing dt of its points)
function stepErrors(sys: System, K: Mat | null, r: RefValues['cases'][number]['step']) {
  if (!r) return {};
  const loop: System = K ? { ...sys, A: sub(sys.A, mul(sys.B, K)) } : sys,
    s = stepMeasures(loop, eig(loop.A), 0, 0)!;
  return {
    overshoot: Math.abs(s.overshoot - r.overshoot),
    peakTime: r.overshoot > 0 ? rel(s.peakTime, r.peakTime) : undefined,
    rise: rel(s.rise, r.rise),
    settling: rel(s.settling, r.settling),
    stepGrid: r.dt / r.settling,
  };
}

// the margins of the loop broken at the input, L(s) = K (sI − A)⁻¹ B, as the panel Frequency response gives them
function marginErrors(k: RefCase, K: Mat | null, r: RefValues['cases'][number]['margins']) {
  if (!K || !r) return {};
  const c: Partial<Settings> = {
      model: 'custom',
      A: text(k.sys.A),
      B: text(k.sys.B),
      C: text(k.sys.C),
      D: text(k.sys.D),
      control: 'statefb',
      gainBy: 'gain',
      K: text(K),
    },
    { st, r: res } = runWith(c),
    m = bodeOf(res, st, 'loop')!.margins!,
    // no crossing in either (undefined: nothing to compare), or in only one (an infinite error)
    both = (x: number, y: number | null) => (y === null ? (Number.isNaN(x) ? undefined : Infinity) : Math.abs(x - y));
  return {
    gm: both(m.gm, r.gm),
    pm: both(m.pm, r.pm),
    crossovers: Math.max(r.wpc === null ? 0 : rel(m.wpc, r.wpc), r.wgc === null ? 0 : rel(m.wgc, r.wgc)),
  };
}

/** The errors of every case */
export const referenceErrors = () => REF_CASES.map(k => ({ name: k.name, ...caseErrors(k) }));
