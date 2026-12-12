// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The time response against the analytic solutions, and the stability of the eigenvalues
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulate, simulateNonlinear, stabilityOf } from '../src/ts/070-response.ts';
import type { System } from '../src/ts/060-state.ts';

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
const close = (a: number, b: number, tol = 1e-12) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);
const first = sys([[-2]], [[2]], [[1]], [[0]]); // 1/(0.5 s + 1)

test('step, impulse and zero-input responses of a first-order system', () => {
  const s = simulate(first, [0], { kind: 'step', amp: 3, freq: 1, ch: 0 }, 2, 200);
  s.t.forEach((t, k) => close(s.y[k][0], 3 * (1 - Math.exp(-2 * t))));
  assert.equal(s.u[5][0], 3);
  const i = simulate(first, [0], { kind: 'impulse', amp: 1, freq: 1, ch: 0 }, 2, 200);
  i.t.forEach((t, k) => close(i.y[k][0], 2 * Math.exp(-2 * t)));
  const z = simulate(first, [1.5], { kind: 'none', amp: 1, freq: 1, ch: 0 }, 2, 200);
  z.t.forEach((t, k) => close(z.y[k][0], 1.5 * Math.exp(-2 * t)));
});

test('sine response of a first-order system (exact at the sample times)', () => {
  const w = 3,
    r = simulate(first, [0], { kind: 'sine', amp: 1, freq: w, ch: 0 }, 4, 100);
  // dx/dt = −2x + 2 sin wt, x(0) = 0
  const exact = (t: number) => (2 / (4 + w * w)) * (2 * Math.sin(w * t) - w * Math.cos(w * t) + w * Math.exp(-2 * t));
  r.t.forEach((t, k) => close(r.y[k][0], exact(t), 1e-12));
  r.t.forEach((t, k) => close(r.u[k][0], Math.sin(w * t), 1e-12));
});

test('the input goes to the chosen input, and D passes it to the output', () => {
  const s2 = sys([[-1]], [[1, 10]], [[1]], [[0, 1]]),
    r = simulate(s2, [0], { kind: 'step', amp: 1, freq: 1, ch: 1 }, 1, 10);
  r.t.forEach((t, k) => close(r.y[k][0], 10 * (1 - Math.exp(-t)) + 1));
  assert.deepEqual(r.u[3], [0, 1]);
});

test('stability of eigenvalues', () => {
  assert.equal(
    stabilityOf([
      { re: -1, im: 0 },
      { re: -0.1, im: 3 },
    ]),
    'stable',
  );
  assert.equal(
    stabilityOf([
      { re: -1, im: 0 },
      { re: 1e-15, im: 2 },
    ]),
    'boundary',
  );
  assert.equal(stabilityOf([{ re: 0.01, im: 0 }]), 'unstable');
});

test('the nonlinear pendulum: close to the linear model for small angles, apart for large ones', async () => {
  const { MODELS } = await import('../src/ts/050-models.ts'),
    p = { M: 1, m: 0.1, l: 0.5, g: 9.8 },
    { A, B, C, D } = MODELS.pendulum.matrices(p),
    s = sys(A, B, C, D),
    f = MODELS.pendulum.nonlinear(p),
    none = { kind: 'none' as const, amp: 1, freq: 1, ch: 0 };
  // the linearization of f at the origin is A, B (central differences)
  const e = 1e-6;
  for (let j = 0; j < 4; j++) {
    const dx = [0, 0, 0, 0];
    dx[j] = e;
    const col = f(dx, [0]).map(
      (v, i) =>
        (v -
          f(
            dx.map(x => -x),
            [0],
          )[i]) /
        (2 * e),
    );
    col.forEach((v, i) => close(v, A[i][j], 1e-6));
  }
  f([0, 0, 0, 0], [e]).forEach((v, i) => close(v / e, B[i][0], 1e-6));
  // a small angle: the two responses agree; a large one: they differ
  const lin = (th: number) => simulate(s, [0, th, 0, 0], none, 0.5, 50),
    non = (th: number) => simulateNonlinear(s, f, [0, th, 0, 0], none, 0.5, 50);
  close(non(1e-4).x[50][1], lin(1e-4).x[50][1], 1e-8);
  assert.ok(Math.abs(non(0.5).x[50][1] - lin(0.5).x[50][1]) > 0.05);
});

test('Runge–Kutta of a linear model is the exact response', () => {
  const s = sys(
      [
        [0, 1],
        [-2, -3],
      ],
      [[0], [1]],
      [[1, 0]],
      [[0]],
    ),
    f = (x: number[], u: number[]) => [x[1], -2 * x[0] - 3 * x[1] + u[0]];
  for (const kind of ['step', 'sine', 'impulse'] as const) {
    const input = { kind, amp: 1, freq: 2, ch: 0 },
      a = simulate(s, [1, 0], input, 3, 60),
      b = simulateNonlinear(s, f, [1, 0], input, 3, 60);
    a.y.forEach((y, k) => close(b.y[k][0], y[0], 1e-8));
  }
});
