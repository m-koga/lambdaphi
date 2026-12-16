// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eigenvector, expm, type Mat, mulVec, scale } from '../src/ts/030-matrix.ts';
import { applySettings, defaultSettings, type Settings } from '../src/ts/060-state.ts';
import { runSettings } from '../src/ts/100-run.ts';
import { resultOf } from '../src/ts/102-results.ts';
import { modeMotion, modesOf, modeSystemOf } from '../src/ts/116-modes.ts';

// the sum of the modes at the time t against e^{Ft} x(0)
function checkSum(F: Mat, x0: number[], times = [0, 0.3, 1, 2.5]) {
  const d = modesOf(F, x0);
  assert.ok(d.ok);
  for (const t of times) {
    const want = mulVec(expm(scale(F, t)), x0),
      got = want.map((_, i) => d.modes.reduce((s, m) => s + modeMotion(m, [t])[0][i], 0));
    got.forEach((g, i) =>
      assert.ok(Math.abs(g - want[i]) < 1e-8 * (1 + Math.abs(want[i])), `t = ${t}: ${g} ≠ ${want[i]}`),
    );
  }
  return d.modes;
}

test('the modes of distinct real eigenvalues: eigenvectors, coefficients and the sum of the motions', () => {
  const F = [
      [0, 1],
      [-2, -3],
    ],
    modes = checkSum(F, [1, 0]);
  assert.deepEqual(
    modes.map(m => [m.lam.re, m.pair]),
    [
      [-1, false],
      [-2, false],
    ],
  );
  // the eigenvector of −1 is along [1, −1], and c = V⁻¹ x(0)
  const v = modes[0].v.re;
  assert.ok(Math.abs(v[0] + v[1]) < 1e-9 && v[0] > 0);
  assert.ok(Math.abs(modes[0].c.re * v[0] - 2) < 1e-9);
});

test('a complex pair is one real mode 2 Re(c e^{λt} v), and a mixed system of order 4 sums to e^{Ft} x(0)', () => {
  const pair = checkSum(
    [
      [0, 1],
      [-5, -2],
    ],
    [1, 1],
  );
  assert.equal(pair.length, 1);
  assert.ok(pair[0].pair && Math.abs(pair[0].lam.re + 1) < 1e-9 && Math.abs(pair[0].lam.im - 2) < 1e-9);
  const four = checkSum(
    [
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
      [-24, -26, -9, -1.5],
    ],
    [1, -0.5, 0.2, 0],
  );
  assert.ok(four.length >= 2 && four.length <= 4);
});

test('a starting state on an eigenvector moves in that mode alone', () => {
  const F = [
      [-1, 1],
      [0, -3],
    ],
    d = modesOf(F, [0, 0]);
  assert.ok(d.ok);
  const v = d.modes[1].v.re,
    on = modesOf(F, v);
  assert.ok(on.ok);
  assert.ok(Math.abs(on.modes[0].c.re) < 1e-9 && Math.abs(on.modes[1].c.re - 1) < 1e-9);
});

test('a repeated eigenvalue: its independent eigenvectors used, a Jordan block refused', () => {
  checkSum(
    [
      [-2, 0, 0],
      [0, -2, 0],
      [1, 0, -1],
    ],
    [1, 2, 3],
  );
  const jordan = modesOf(
    [
      [0, 1],
      [-4, -4],
    ],
    [1, 0],
  );
  assert.equal(jordan.ok, false);
});

// settings from the defaults with these changes, and their results
function run(c: Partial<Settings>) {
  const st = defaultSettings();
  applySettings({ ...st, ...c }, st);
  return { st, r: resultOf(runSettings(st), st)! };
}

test('the matrix of the free motion: A, A − BK, or the loop with the integrator (z(0) = 0)', () => {
  const plain = { model: 'custom' as const, A: '[0 1; -2 -3]', B: '[0; 1]', C: '[1 0]', D: '[0]', x0: '[1 0]' };
  const a = run(plain),
    s0 = modeSystemOf(a.r, a.st);
  assert.deepEqual([s0.closed, s0.plain, s0.x0], [false, true, [1, 0]]);
  const b = run({ ...plain, control: 'statefb', gainBy: 'poles', poles: '-4, -5' }),
    s1 = modeSystemOf(b.r, b.st);
  assert.ok(s1.closed && s1.plain);
  const lams = (modesOf(s1.F, s1.x0) as { ok: true; modes: { lam: { re: number } }[] }).modes.map(m => m.lam.re);
  assert.ok(Math.abs(lams[0] + 4) < 1e-8 && Math.abs(lams[1] + 5) < 1e-8);
  const c = run({ ...plain, control: 'integral', gainBy: 'poles', poles: '-2, -3, -4' }),
    s2 = modeSystemOf(c.r, c.st);
  assert.deepEqual([s2.closed, s2.plain, s2.x0.length, s2.C[0].length], [true, false, 3, 3]);
});

test('a double pole placed with one input is a Jordan block: no decomposition, the eigenvalues given', () => {
  const { st, r } = run({
    model: 'custom',
    A: '[0 1; -2 -3]',
    B: '[0; 1]',
    C: '[1 0]',
    D: '[0]',
    x0: '[1 0]',
    control: 'statefb',
    gainBy: 'poles',
    poles: '-2, -2',
  });
  const s = modeSystemOf(r, st),
    d = modesOf(s.F, s.x0);
  assert.equal(d.ok, false);
  if (!d.ok) assert.ok(d.eigs.every(z => Math.abs(z.re + 2) < 1e-6));
});

test('the eigenvector of a repeated eigenvalue of a Jordan block (the phase plane drew none before 1.6.0)', () => {
  const v = eigenvector(
    [
      [0, 1],
      [-4, -4],
    ],
    -2,
  );
  assert.ok(Math.abs(v[1] + 2 * v[0]) < 1e-6 && Math.abs(Math.hypot(...v) - 1) < 1e-9);
});
