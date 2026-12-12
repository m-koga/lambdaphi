// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Polynomials, realizations, transfer functions, step measures, ranks, controllability and observability, against
// known results
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { charPoly, fromRoots, polyDiv, polyMul, realize, roots } from '../src/ts/055-poly.ts';
import {
  ctrbMatrix,
  modes,
  obsvMatrix,
  rank,
  singularValues,
  stepMeasures,
  transferFunction,
} from '../src/ts/090-analysis.ts';
import { eig } from '../src/ts/030-matrix.ts';
import { MODELS } from '../src/ts/050-models.ts';
import type { System } from '../src/ts/060-state.ts';

const close = (a: number, b: number, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), `${a} is not ${b}`);
const closeArr = (a: number[], b: number[], tol = 1e-9) => (
  assert.equal(a.length, b.length),
  a.forEach((x, i) => close(x, b[i], tol))
);
const sys = (A: number[][], B: number[][], C: number[][], D: number[][]): System => ({
  A,
  B,
  C,
  D,
  n: A.length,
  m: B[0].length,
  p: C.length,
  states: A.map((_, i) => `x${i + 1}`),
  inputs: B[0].map((_, i) => `u${i + 1}`),
  outputs: C.map((_, i) => `y${i + 1}`),
});
const model = (k: keyof typeof MODELS, C?: number[][]) => {
  const m = MODELS[k],
    p = Object.fromEntries(m.params.map(q => [q.sym, q.def])),
    s = m.matrices(p);
  return sys(s.A, s.B, C ?? s.C, C ? C.map(() => [0]) : s.D);
};

test('polynomials: roots, products, division, characteristic polynomial', () => {
  closeArr(polyMul([1, 1], [1, 2]), [1, 3, 2]);
  const r = roots([1, 2, 5]);
  (close(r[0].re, -1), close(r[0].im, 2), close(r[1].im, -2));
  closeArr(fromRoots(r), [1, 2, 5]);
  const { q, r: rem } = polyDiv([1, 3, 3, 1], [1, 1]);
  closeArr(q, [1, 2, 1]);
  closeArr(rem, [0]);
  closeArr(
    charPoly([
      [0, 1],
      [-2, -3],
    ]),
    [1, 3, 2],
  );
});

test('transfer functions of the examples', () => {
  // the DC motor: 2/(s² + 5s + 6), poles −2, −3, no zero, DC gain 1/3
  const g = transferFunction(model('dcmotor'), 0, 0);
  closeArr(g.den, [1, 5, 6]);
  closeArr(g.num, [2]);
  assert.equal(g.zeros.length, 0);
  close(g.dcGain, 1 / 3);
  // the pendulum: angle/force −2 s² / (s⁴ − 21.56 s²) (B4 = −1/(Ml) = −2), zeros at 0 (twice)
  const p = transferFunction(model('pendulum'), 1, 0);
  closeArr(p.den, [1, 0, -21.56, 0, 0], 1e-9);
  closeArr(p.num, [-2, 0, 0], 1e-9);
  // a feedthrough: (s + 3)/(s + 1) = 1 + 2/(s + 1)
  const f = transferFunction(sys([[-1]], [[1]], [[2]], [[1]]), 0, 0);
  closeArr(f.num, [1, 3]);
  closeArr(f.den, [1, 1]);
  close(f.zeros[0].re, -3);
});

test('realizations in the canonical forms give back the transfer function', () => {
  const num = [2, 1, 3],
    den = [2, 4, 6, 8];
  for (const form of ['controllable', 'observable'] as const) {
    const r = realize(num, den, form),
      g = transferFunction(sys(r.A, r.B, r.C, r.D), 0, 0);
    closeArr(g.den, [1, 2, 3, 4]);
    closeArr(g.num, [1, 0.5, 1.5]);
  }
  // a proper one: (s + 3)/(s + 1)
  const r = realize([1, 3], [1, 1]);
  assert.deepEqual(r.D, [[1]]);
  closeArr(transferFunction(sys(r.A, r.B, r.C, r.D), 0, 0).num, [1, 3]);
  assert.throws(() => realize([1, 0, 0], [1, 1]), /higher degree/);
});

test('step measures against the formulas of a second-order system', () => {
  // ωn = 2, ζ = 0.5: overshoot exp(−πζ/√(1 − ζ²)), peak time π/(ωn√(1 − ζ²))
  const wn = 2,
    z = 0.5,
    s = sys(
      [
        [0, 1],
        [-wn * wn, -2 * z * wn],
      ],
      [[0], [wn * wn]],
      [[1, 0]],
      [[0]],
    ),
    m = stepMeasures(s, eig(s.A), 0, 0)!;
  close(m.final, 1);
  close(m.overshoot, 100 * Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)), 1e-3);
  close(m.peakTime, Math.PI / (wn * Math.sqrt(1 - z * z)), 2e-3);
  // a first-order system 3/(s + 1): rise time ln 9, settling time ln 50, no overshoot
  const f = stepMeasures(sys([[-1]], [[1]], [[3]], [[0]]), [{ re: -1, im: 0 }], 0, 0)!;
  close(f.final, 3);
  close(f.rise, Math.log(9), 2e-3);
  close(f.settling, Math.log(50), 5e-3);
  assert.equal(f.overshoot, 0);
  assert.equal(stepMeasures(model('pendulum'), eig(model('pendulum').A), 1, 0), null);
});

test('ranks, controllability and observability', () => {
  closeArr(
    singularValues([
      [3, 0],
      [0, 4],
    ]),
    [4, 3],
  );
  assert.equal(
    rank([
      [1, 2],
      [2, 4],
    ]),
    1,
  );
  assert.equal(
    rank([
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 10],
    ]),
    3,
  );
  // the pendulum is controllable; with the angle alone measured the position of the cart is not observable
  const p = model('pendulum'),
    a = model('pendulum', [[0, 1, 0, 0]]);
  assert.equal(rank(ctrbMatrix(p.A, p.B)), 4);
  assert.equal(rank(obsvMatrix(p.A, p.C)), 4);
  assert.equal(rank(obsvMatrix(a.A, a.C)), 2);
  const ma = modes(a, eig(a.A));
  assert.ok(ma.find(x => Math.abs(x.lam.re) < 1e-9)!.observable === false);
  assert.ok(ma.filter(x => Math.abs(x.lam.re) > 1).every(x => x.observable));
  // two identical first-order parts driven by one input: not controllable (the mode of their difference)
  const t = sys(
    [
      [-1, 0],
      [0, -1],
    ],
    [[1], [1]],
    [[1, 0]],
    [[0]],
  );
  assert.equal(rank(ctrbMatrix(t.A, t.B)), 1);
  assert.equal(modes(t, eig(t.A))[0].controllable, false);
  // a complex pair: x'' + x = u is controllable and observable from the position
  const o = sys(
      [
        [0, 1],
        [-1, 0],
      ],
      [[0], [1]],
      [[1, 0]],
      [[0]],
    ),
    mo = modes(o, eig(o.A));
  assert.equal(mo.length, 1);
  assert.ok(mo[0].controllable && mo[0].observable);
  // seen from the velocity alone, x'' = u loses the position
  const v = sys(
    [
      [0, 1],
      [0, 0],
    ],
    [[0], [1]],
    [[0, 1]],
    [[0]],
  );
  assert.equal(modes(v, eig(v.A))[0].observable, false);
});

test('repeated poles and zeros are clean numbers', () => {
  const p = transferFunction(model('pendulum'), 1, 0);
  assert.deepEqual(
    p.poles.map(z => z.im),
    [0, 0, 0, 0],
  );
  assert.deepEqual(
    p.zeros.map(z => [z.re, z.im]),
    [
      [0, 0],
      [0, 0],
    ],
  );
});
