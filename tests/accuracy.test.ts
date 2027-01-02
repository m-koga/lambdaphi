// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Numerical accuracy (ACCURACY.md): the results stay within the bounds stated there, against exact solutions or
// independent references (scripts/accuracy-cases.ts; scripts/accuracy.ts prints the full tables)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../scripts/accuracy-cases.ts';

const below = (name: string, x: number, bound: number) => assert.ok(x <= bound, `${name}: ${x} > ${bound}`);

test('the matrix exponential and the time response: errors of the order of the rounding (≤ 1e-12)', () => {
  for (const k of A.EXPM_CASES) below(k.name, A.expmError(k), 1e-12);
  for (const k of A.TIME_CASES) below(k.name, A.timeError(k), 1e-12);
});

test('the eigenvalues: ≤ 1e-12 when distinct, ≤ 1e-7 for a double and ≤ 1e-4 for a triple eigenvalue of a Jordan block', () => {
  const bound = (name: string) => (name.startsWith('double') ? 1e-7 : name.startsWith('triple') ? 1e-4 : 1e-12);
  for (const k of A.EIG_CASES) below(k.name, A.eigError(k), bound(k.name));
  below('eigenvector', A.eigenvectorError(), 1e-12);
});

test('the transfer function, the designs and the discretization: ≤ 1e-12', () => {
  const tf = A.tfError();
  for (const [k, v] of Object.entries(tf)) below(`transfer function ${k}`, v, 1e-12);
  for (const k of A.PLACE_CASES) below(k.name, A.placeError(k), 1e-12);
  below('observer', A.observerError(), 1e-12);
  for (const [k, v] of Object.entries(A.lqrErrors())) below(`LQR ${k}`, v, 1e-12);
  below('zero-order hold', A.c2dError(), 1e-12);
  below('modes', A.modesError(), 1e-12);
  below('model before linearization', A.nonlinearError(), 1e-10);
});

test('the measures of a step response: to the rounding (found exactly between the points of the response)', () => {
  for (const k of A.MEASURE_CASES) {
    const m = A.measureError(k);
    below(`${k.name} overshoot`, m.overshoot, 1e-11);
    for (const q of ['peak', 'rise', 'settling'] as const) below(`${k.name} ${q}`, m[q], 1e-12);
  }
});

test('the frequency response: the plot to the rounding, the margins to the rounding (found exactly between its points)', () => {
  const b = A.bodeError();
  below('gain', b.mag, 1e-10);
  below('phase', b.phase, 1e-10);
  const m = A.marginError();
  below('gain margin', m.gm, 1e-12);
  below('phase margin', m.pm, 1e-11);
  below('crossovers', Math.max(m.wpc, m.wgc), 1e-12);
});
