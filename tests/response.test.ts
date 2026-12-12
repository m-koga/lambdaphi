// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The time response against the analytic solutions, and the stability of the eigenvalues
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulate, stabilityOf } from '../src/ts/070-response.ts';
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
