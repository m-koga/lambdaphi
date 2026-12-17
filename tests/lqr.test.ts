// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Optimal control (LQR): the Riccati equation against hand results (scalar and second-order systems), its residual
// for the examples, the cost against the integral of the response, the return difference and the errors
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eig, mul, sub, transpose, add } from '../src/ts/030-matrix.ts';
import { InputError } from '../src/ts/040-parser.ts';
import { defaultSettings } from '../src/ts/060-state.ts';
import { systemOf } from '../src/ts/062-system-of.ts';
import { care, lqrCost, lqrOf, lyap, parseWeight, returnDifference } from '../src/ts/093-lqr.ts';
import { feedbackOf, simulateLoop } from '../src/ts/095-feedback.ts';
import { servoOf, servoPoles } from '../src/ts/097-servo.ts';

const close = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol * (1 + Math.abs(b));
const sysOf = (model: string) => systemOf({ ...defaultSettings(), model } as never).sys!;

test('scalar Riccati equation: P = (a + sqrt(a² + b²q/r)) r / b²', () => {
  for (const [a, b, q, r] of [
    [1, 1, 1, 1],
    [-2, 3, 5, 0.5],
    [0, 1, 4, 1],
  ]) {
    const P = care([[a]], [[b]], [[q]], [[r]]);
    assert.ok(close(P[0][0], ((a + Math.sqrt(a * a + (b * b * q) / r)) * r) / (b * b)));
  }
});

test('double integrator with Q = I, R = 1: K = [1 sqrt(3)]', () => {
  const { K, P } = lqrOf(
    {
      A: [
        [0, 1],
        [0, 0],
      ],
      B: [[0], [1]],
    },
    [
      [1, 0],
      [0, 1],
    ],
    [[1]],
  );
  assert.ok(close(K[0][0], 1) && close(K[0][1], Math.sqrt(3)));
  assert.ok(close(P[0][0], Math.sqrt(3)) && close(P[0][1], 1) && close(P[1][1], Math.sqrt(3)));
});

test('Riccati residual is tiny for the examples, and the closed loop is stable', () => {
  for (const model of ['dcmotor', 'pendulum', 'msd']) {
    const sys = sysOf(model),
      n = sys.n,
      Q = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 + i : 0))),
      R = Array.from({ length: sys.m }, (_, i) => Array.from({ length: sys.m }, (_, j) => (i === j ? 0.5 : 0))),
      { K, P } = lqrOf(sys, Q, R),
      Res = add(sub(add(mul(transpose(sys.A), P), mul(P, sys.A)), mul(mul(P, sys.B), K)), Q),
      big = Math.max(...P.flat().map(Math.abs));
    // PBR⁻¹BᵀP = P B K
    assert.ok(Math.max(...Res.flat().map(Math.abs)) < 1e-9 * big, model);
    assert.ok(Math.max(...eig(sub(sys.A, mul(sys.B, K))).map(z => z.re)) < 0, model);
  }
});

test('the cost x0ᵀPx0 equals the integral of xᵀQx + uᵀRu over the response', () => {
  const sys = sysOf('dcmotor'),
    Q = [
      [1, 0],
      [0, 0.1],
    ],
    R = [[0.2]],
    { K, P } = lqrOf(sys, Q, R),
    x0 = [1, -0.5],
    r = simulateLoop(sys, K, x0, { kind: 'none', amp: 0, freq: 1, ch: 0 }, 6);
  let J = 0;
  for (let k = 1; k < r.t.length; k++) {
    const f = (i: number) =>
      r.x[i].reduce((s, xi, a) => s + xi * Q[a].reduce((t, q, b) => t + q * r.x[i][b], 0), 0) +
      R[0][0] * r.u[i][0] ** 2;
    J += ((f(k) + f(k - 1)) / 2) * (r.t[k] - r.t[k - 1]);
  }
  assert.ok(close(J, lqrCost(P, x0), 1e-4), `${J} vs ${lqrCost(P, x0)}`);
});

test('Lyapunov equation', () => {
  const F = [
      [-1, 2],
      [0, -3],
    ],
    M = [
      [2, 1],
      [1, 4],
    ],
    X = lyap(F, M),
    Res = add(add(mul(transpose(F), X), mul(X, F)), M);
  assert.ok(Math.max(...Res.flat().map(Math.abs)) < 1e-12);
});

test('return difference of an LQR is at least 1 (circle condition); a pole placement can go below', () => {
  const sys = sysOf('pendulum'),
    { K } = lqrOf(
      sys,
      [1, 1, 1, 1].map((x, i) => [0, 0, 0, 0].map((_, j) => (i === j ? x : 0))),
      [[1]],
    ),
    rd = returnDifference(sys.A, sys.B, K);
  assert.ok(rd.min >= 1 - 1e-9, String(rd.min));
  const fb = feedbackOf(sys, { ...defaultSettings(), control: 'statefb', gainBy: 'poles', poles: '-1, -2, -3, -4' })!;
  assert.ok(returnDifference(sys.A, sys.B, fb.K!).min < 1);
});

test('weights: diagonal rows, symmetry, definiteness', () => {
  assert.deepEqual(parseWeight('[1 2]', 2, 'Q', false), [
    [1, 0],
    [0, 2],
  ]);
  assert.deepEqual(parseWeight('3', 1, 'R', true), [[3]]);
  for (const [t, k, name, strict] of [
    ['[1 2; 3 4]', 2, 'Q', false],
    ['[1 0; 0 -1]', 2, 'Q', false],
    ['0', 1, 'R', true],
    ['[1 2 3]', 2, 'Q', false],
    ['', 1, 'R', true],
  ] as const)
    assert.throws(() => parseWeight(t, k, name, strict), InputError, t);
});

test('no stabilizing solution: an unstable mode the input cannot move', () => {
  assert.throws(
    () =>
      care(
        [
          [1, 0],
          [0, -1],
        ],
        [[0], [1]],
        [
          [1, 0],
          [0, 1],
        ],
        [[1]],
      ),
    InputError,
  );
});

test('settings: LQR as the way of the gain, for state feedback and the integral servo; several inputs', () => {
  const st = { ...defaultSettings(), control: 'statefb', gainBy: 'lqr', Q: '[1 1]', R: '1' } as never,
    sys = sysOf('dcmotor'),
    fb = feedbackOf(sys, st)!;
  assert.ok(fb.K && fb.lqr);
  const w = servoOf(sys, { ...(st as object), control: 'integral', Q: '[1 1 10]' } as never)!;
  assert.ok(w.servo && w.lqr);
  assert.ok(Math.max(...servoPoles(sys, w.servo!).map(z => z.re)) < 0);
  assert.ok(servoOf(sys, { ...(st as object), control: 'integral' } as never)!.errors.Q);
  // two inputs
  const two = {
      A: [
        [-1, 0],
        [0, -2],
      ],
      B: [
        [1, 0],
        [0, 1],
      ],
      C: [[1, 0]],
      D: [[0, 0]],
      n: 2,
      m: 2,
      p: 1,
    } as never,
    g = feedbackOf(two, { ...(st as object), R: '[1 2]' } as never)!;
  assert.ok(g.K && g.K.length === 2);
});

test('discrete-time Riccati equation: scalar against the formula, and the residual for the pendulum', async () => {
  const { dare, dlqrOf } = await import('../src/ts/093-lqr.ts');
  // p = a²p − a²b²p²/(r + b²p) + q, solved as a quadratic: b²p² + (r − a²r − b²q)p − qr = 0
  for (const [a, b, q, r] of [
    [1.2, 0.5, 1, 1],
    [0.5, 1, 2, 0.1],
  ]) {
    const B2 = b * b,
      c1 = r - a * a * r - B2 * q,
      p = (-c1 + Math.sqrt(c1 * c1 + 4 * B2 * q * r)) / (2 * B2);
    assert.ok(close(dare([[a]], [[b]], [[q]], [[r]])[0][0], p, 1e-9));
  }
  const { expm } = await import('../src/ts/030-matrix.ts');
  const sys = sysOf('pendulum'),
    T = 0.05,
    F = expm([...sys.A.map((r, i) => [...r, sys.B[i][0]]), [0, 0, 0, 0, 0]].map(r => r.map(x => x * T))),
    Ad = F.slice(0, 4).map(r => r.slice(0, 4)),
    Bd = F.slice(0, 4).map(r => [r[4]]),
    Q = [1, 1, 1, 1].map((x, i) => [0, 0, 0, 0].map((_, j) => (i === j ? x : 0))),
    { K, P } = dlqrOf({ A: Ad, B: Bd }, Q, [[1]]),
    AK = sub(Ad, mul(Bd, K)),
    Res = sub(add(mul(mul(transpose(AK), P), AK), add(Q, mul(transpose(K), K))), P);
  assert.ok(Math.max(...Res.flat().map(Math.abs)) < 1e-8 * Math.max(...P.flat().map(Math.abs)));
  assert.ok(Math.max(...eig(AK).map(z => Math.hypot(z.re, z.im))) < 1);
});
