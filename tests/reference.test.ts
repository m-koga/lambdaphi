// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The computing layer against python-control and slycot (tests/reference/values.json, npm run reference), with bounds
// far above the errors measured there (ACCURACY.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { referenceErrors } from './reference/compare.ts';

const below = (what: string, x: number | undefined, bound: number) =>
  assert.ok(x === undefined || x <= bound, `${what}: ${x} > ${bound}`);

test('against python-control: eigenvalues, e^A, the frequency response and the gain at s = 0, to the rounding', () => {
  for (const e of referenceErrors()) {
    below(`${e.name} eigenvalues`, e.eig, 1e-12);
    below(`${e.name} e^A`, e.expm, 1e-12);
    below(`${e.name} G(jω)`, e.freq, 1e-12);
    below(`${e.name} G(0)`, e.dcgain, 1e-12);
  }
});

test('against python-control: LQR, the zero-order hold and the gain of Ackermann, to the rounding', () => {
  for (const e of referenceErrors()) {
    below(`${e.name} LQR K`, e.lqrK, 1e-10);
    below(`${e.name} LQR P`, e.lqrP, 1e-10);
    below(`${e.name} LQR poles`, e.lqrPoles, 1e-11);
    below(`${e.name} zero-order hold`, e.c2d, 1e-13);
    below(`${e.name} Ackermann`, e.place, 1e-12);
  }
});

test('against python-control: the measures of the step response (to its grid) and the margins (to the rounding)', () => {
  for (const e of referenceErrors()) {
    // python-control reads them on 2 000 001 points: their error is about the spacing of those points
    below(`${e.name} overshoot (points)`, e.overshoot, 1e-6);
    for (const q of ['peakTime', 'rise', 'settling'] as const) below(`${e.name} ${q}`, e[q], 20 * (e.stepGrid ?? 0));
    below(`${e.name} gain margin (dB)`, e.gm, 1e-9);
    below(`${e.name} phase margin (degrees)`, e.pm, 1e-8);
    below(`${e.name} crossovers`, e.crossovers, 1e-9);
  }
});

test('against python-control: the ranks of the controllability and observability matrices', () => {
  // the stiff system: its controllability matrix has singular values 10⁹ … 10⁻²; with the tolerance of rank
  // (10⁻¹⁰ of the largest) LambdaPhi counts 2, numpy (the rounding, 10⁻¹⁶) 3
  for (const e of referenceErrors()) assert.equal(e.ranks, e.name !== 'stiff', e.name);
});
