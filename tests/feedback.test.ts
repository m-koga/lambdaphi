// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// State feedback and pole placement: the poles as text, Ackermann's formula against hand results, the closed loop
// and its response, and the errors
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eig, mul, sub } from '../src/ts/030-matrix.ts';
import { InputError } from '../src/ts/040-parser.ts';
import { defaultSettings, type System } from '../src/ts/060-state.ts';
import { systemOf } from '../src/ts/062-system-of.ts';
import { simulate, simulateNonlinear } from '../src/ts/070-response.ts';
import {
  closedLoop,
  feedbackOf,
  maxInput,
  parsePoles,
  lqrOfSettings,
  placeGain,
  placeMany,
  placePoles,
  weightsOf,
  polesText,
  simulateLoop,
} from '../src/ts/095-feedback.ts';

const close = (a: number, b: number, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), `${a} is not ${b}`);
const model = (k: 'dcmotor' | 'pendulum' | 'msd'): System => systemOf({ ...defaultSettings(), model: k }).sys!;
const sorted = (zs: { re: number; im: number }[]) => [...zs].sort((a, b) => a.re - b.re || a.im - b.im);

test('the poles are read from text: commas or spaces, ± for a pair, expressions', () => {
  assert.deepEqual(parsePoles('-2, -3'), [
    { re: -2, im: 0 },
    { re: -3, im: 0 },
  ]);
  assert.deepEqual(parsePoles('[-2 -3]'), parsePoles('-2, -3'));
  assert.deepEqual(parsePoles('-1±2j'), [
    { re: -1, im: 2 },
    { re: -1, im: -2 },
  ]);
  assert.deepEqual(parsePoles('-1 + 2j, -1 - 2j'), parsePoles('-1±2j'));
  assert.deepEqual(parsePoles('-2, ±j'), [
    { re: -2, im: 0 },
    { re: 0, im: 1 },
    { re: 0, im: -1 },
  ]);
  const p = parsePoles('-sqrt(2)±sqrt(2)j, -1e-1');
  close(p[0].re, -Math.SQRT2);
  close(p[0].im, Math.SQRT2);
  close(p[2].re, -0.1);
  for (const bad of ['', '-1+2j', '-1+2j, -1+2j', 'abc', '-1±']) assert.throws(() => parsePoles(bad), InputError, bad);
  // the text written back reads as the same poles
  const q = parsePoles('-2, -1.5±0.5j, -4');
  assert.equal(polesText(q), '-2, -1.5±0.5j, -4');
  assert.deepEqual(parsePoles(polesText(q)), q);
});

test('Ackermann: the DC motor with poles -4, -5 gives K = [5 2] (the hand calculation of Chapter 7)', () => {
  const K = placePoles(model('dcmotor'), parsePoles('-4, -5'));
  close(K[0][0], 5);
  close(K[0][1], 2);
});

test('the placed poles are the eigenvalues of A − BK, for every example and for complex poles', () => {
  for (const [k, poles] of [
    ['dcmotor', '-3±3j'],
    ['msd', '-5, -6'],
    ['pendulum', '-2, -3, -4, -5'],
    ['pendulum', '-2±2j, -3±1j'],
  ] as const) {
    const sys = model(k),
      want = sorted(parsePoles(poles)),
      got = sorted(eig(sub(sys.A, mul(sys.B, placePoles(sys, want)))));
    got.forEach((g, i) => (close(g.re, want[i].re, 1e-7), close(g.im, want[i].im, 1e-7)));
  }
});

test('pole placement refuses a wrong number of poles, several inputs and a system that is not controllable', () => {
  const motor = model('dcmotor');
  assert.throws(() => placePoles(motor, parsePoles('-1')), /Write \{n\} poles/);
  const twin: System = {
    A: [
      [-1, 0],
      [0, -2],
    ],
    B: [[1], [0]],
    C: [[1, 1]],
    D: [[0]],
    n: 2,
    m: 1,
    p: 1,
    states: ['x1', 'x2'],
    inputs: ['u'],
    outputs: ['y'],
  };
  assert.throws(
    () => placePoles(twin, parsePoles('-3, -4')),
    (e: InputError) => /not controllable/.test(e.message) && e.vars.list === '-2',
  );
  const two = {
    ...twin,
    B: [
      [1, 0],
      [0, 1],
    ],
    m: 2,
    inputs: ['u1', 'u2'],
  };
  // several inputs: the poles placed (the smallest gain found), or by the weights g of the inputs (K = g k)
  const sorted = (M: number[][]) =>
    eig(sub(two.A, mul(two.B, M)))
      .map(z => Math.round(z.re * 1e8) / 1e8)
      .sort((x, y) => x - y);
  assert.deepEqual(sorted(placePoles(two, parsePoles('-3, -4'))), [-4, -3]);
  const w = placeGain(two, parsePoles('-3, -4'), [1, 1]);
  assert.deepEqual(sorted(w.K), [-4, -3]);
  assert.ok(Math.abs(w.K[0][0] - w.K[1][0]) < 1e-12 && Math.abs(w.K[0][1] - w.K[1][1]) < 1e-12);
  // the weights [1 0] use the first input only, which cannot move the mode −2
  assert.throws(() => placeGain(two, parsePoles('-3, -4'), [1, 0]), /joined input cannot move/);
  assert.throws(() => placeGain(two, parsePoles('-3, -4'), [1]), /weights of the inputs/);
});

test('feedbackOf reads the poles or the gain of the settings, with their errors', () => {
  const sys = model('dcmotor'),
    st = { ...defaultSettings(), control: 'statefb' as const, poles: '-4, -5' };
  assert.equal(feedbackOf(sys, { ...st, control: 'none' }), null);
  assert.deepEqual(
    feedbackOf(sys, st)!.K!.map(r => r.map(x => Math.round(x * 1e9) / 1e9)),
    [[5, 2]],
  );
  assert.ok(feedbackOf(sys, { ...st, poles: '-4' })!.errors.poles);
  const g = feedbackOf(sys, { ...st, gainBy: 'gain', K: '[1 2]' })!;
  assert.deepEqual(g.K, [[1, 2]]);
  assert.ok(feedbackOf(sys, { ...st, gainBy: 'gain', K: '[1 2 3]' })!.errors.K);
});

test('the response of the closed loop: u = v − Kx, the same as the plant driven by that u', () => {
  const sys = model('dcmotor'),
    K = [[5, 2]],
    v = { kind: 'step' as const, amp: 1, freq: 1, ch: 0 },
    r = simulateLoop(sys, K, [1, 0], v, 3);
  r.u.forEach((u, k) => close(u[0], 1 - 5 * r.x[k][0] - 2 * r.x[k][1], 1e-12));
  // the closed loop as a system: its eigenvalues are the poles, and its outputs are C x + D u
  const cl = closedLoop(sys, K);
  assert.deepEqual(
    sorted(eig(cl.A)).map(z => Math.round(z.re * 1e9) / 1e9),
    [-5, -4],
  );
  const plain = simulate(cl, [1, 0], v, 3);
  r.x.forEach((x, k) => close(x[0], plain.x[k][0], 1e-12));
  // the step response settles, so the last u is constant
  close(r.u.at(-1)![0], r.u.at(-2)![0], 1e-6);
  assert.equal(maxInput(r).length, 1);
  close(maxInput(r)[0], Math.max(...r.u.map(u => Math.abs(u[0]))));
});

test('the pendulum with feedback: the linear and nonlinear responses from a small angle agree and come back to 0', () => {
  const sys = model('pendulum'),
    K = placePoles(sys, parsePoles('-2, -3, -4, -5')),
    none = { kind: 'none' as const, amp: 1, freq: 1, ch: 0 },
    lin = simulateLoop(sys, K, [0, 0.05, 0, 0], none, 6),
    nl = simulateLoop(sys, K, [0, 0.05, 0, 0], none, 6, true);
  close(lin.x.at(-1)![1], 0, 1e-3);
  lin.x.forEach((x, k) => assert.ok(Math.abs(x[1] - nl.x[k][1]) < 2e-3, `angle at ${lin.t[k]}`));
  // the nonlinear model receives u = −Kx: the same as simulating it with that feedback by hand
  const f = sys.nonlinear!,
    byHand = simulateNonlinear(
      sys,
      (x, vv) => f(x, [vv[0] - K[0].reduce((s, k, j) => s + k * x[j], 0)]),
      [0, 0.05, 0, 0],
      none,
      6,
    );
  nl.x.forEach((x, k) => close(x[1], byHand.x[k][1], 1e-12));
});

test('the poles refuse a part that is not a number; the LQR of the settings reports a Riccati equation with no solution', () => {
  assert.throws(() => parsePoles('-1±xj'), InputError);
  assert.throws(() => parsePoles('-1, 1/0'), InputError);
  // the pendulum with Q = 0: its unstable mode is not seen by the cost
  const pend = model('pendulum'),
    st = {
      ...defaultSettings(),
      model: 'pendulum' as const,
      control: 'statefb' as const,
      gainBy: 'lqr' as const,
      R: '1',
    };
  assert.ok(lqrOfSettings(pend, { ...st, Q: '[0 0 0 0]' }).errors.Q);
  assert.ok(lqrOfSettings(pend, { ...st, Q: '[1 1]' }).errors.Q);
  assert.ok(lqrOfSettings(pend, { ...st, Q: '[1 1 1 1]', R: '[1 1]' }).errors.R);
  assert.equal(lqrOfSettings(pend, { ...st, Q: '[1 1 1 1]' }).lqr!.K[0].length, 4);
});

test('the weights of the inputs: read from a row or a column, refused when they are not m numbers', () => {
  const two = { m: 2 },
    st = { ...defaultSettings(), placeBy: 'weights' as const };
  assert.deepEqual(weightsOf(two, { ...st, weights: '[1 2]' }), [1, 2]);
  assert.deepEqual(weightsOf(two, { ...st, weights: '[1; 2]' }), [1, 2]);
  assert.equal(weightsOf({ m: 1 }, { ...st, weights: '[1]' }), null);
  assert.throws(() => weightsOf(two, { ...st, weights: '[1 2' }), /weights of the inputs/);
  assert.throws(() => weightsOf(two, { ...st, weights: '[1 2 3]' }), /weights of the inputs/);
});

test('several inputs: complex poles placed with two inputs, and real poles with three', () => {
  const placed = (A: number[][], B: number[][], text: string) => {
    const poles = parsePoles(text),
      { K } = placeMany(A, B, poles, () => new InputError('none')),
      got = sorted(eig(sub(A, mul(B, K))));
    sorted(poles).forEach((z, i) => {
      close(got[i].re, z.re, 1e-6);
      close(got[i].im, z.im, 1e-6);
    });
  };
  const A3 = [
    [0, 1, 0],
    [0, 0, 1],
    [1, -2, 3],
  ];
  placed(
    A3,
    [
      [1, 0],
      [0, 0],
      [0, 1],
    ],
    '-1±2j, -3',
  );
  placed(
    A3,
    [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
    '-1, -2, -3',
  );
});

// not controllable: the eigenvalues no K moves must be among the poles; the controllable part gets the others
test('pole placement of a system that is not controllable places its controllable part and keeps the rest', () => {
  const twin: System = {
    A: [
      [-1, 1],
      [0, -2],
    ],
    B: [[1], [0]],
    C: [[1, 1]],
    D: [[0]],
    n: 2,
    m: 1,
    p: 1,
    states: ['x1', 'x2'],
    inputs: ['u'],
    outputs: ['y'],
  };
  const K = placePoles(twin, parsePoles('-5, -2'));
  const cl = eig(sub(twin.A, mul(twin.B, K)))
    .map(z => z.re)
    .sort((a, b) => a - b);
  assert.ok(Math.abs(cl[0] + 5) < 1e-9 && Math.abs(cl[1] + 2) < 1e-9);
  // the order and the rounding of the poles written do not matter; the fixed one is needed
  assert.ok(placePoles(twin, parsePoles('-2.0004, -6')));
  // three states, two of them controllable from two inputs (the smallest gain)
  const three: System = {
    ...twin,
    A: [
      [0, 1, 0],
      [-2, -3, 0],
      [0, 0, -4],
    ],
    B: [
      [0, 0],
      [1, 1],
      [0, 0],
    ],
    C: [[1, 0, 1]],
    D: [[0, 0]],
    n: 3,
    m: 2,
    states: ['x1', 'x2', 'x3'],
    inputs: ['u1', 'u2'],
  };
  const K3 = placePoles(three, parsePoles('-4, -1±1j'));
  const e3 = eig(sub(three.A, mul(three.B, K3))).sort((a, b) => a.re - b.re || a.im - b.im);
  assert.ok(Math.abs(e3[0].re + 4) < 1e-8 && Math.abs(e3[1].re + 1) < 1e-8 && Math.abs(Math.abs(e3[1].im) - 1) < 1e-8);
});

test('placeGain: a controllability matrix too badly scaled for rank still places the poles (no endless split)', () => {
  // singular values of [B AB A²B] from 10⁹ to 10⁻²: rank counts 2, the columns still span the three states
  const A = [
      [-1, 1, 0],
      [0, -100, 1],
      [0, 0, -1000],
    ],
    B = [[0], [0], [1000]],
    sys = { A, B, C: [[1, 0, 0]], D: [[0]], n: 3, m: 1, p: 1 } as unknown as System,
    poles = [-5, -100, -1000].map(re => ({ re, im: 0 })),
    { K } = placeGain(sys, poles),
    got = eig(sub(A, mul(B, K)))
      .map(z => z.re)
      .sort((a, b) => a - b);
  [-1000, -100, -5].forEach((p, i) => assert.ok(Math.abs(got[i] - p) < 1e-6 * Math.abs(p), String(got)));
});
