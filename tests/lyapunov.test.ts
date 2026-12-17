// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Lyapunov's method (129-lyapunov.ts): P solves FᵀP + PF = −Q, is positive definite exactly for a stable F, and
// V = xᵀPx decreases along the free motion at the rate −xᵀQx; the level curves are ellipses V = c
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { add, eye, mul, transpose } from '../src/ts/030-matrix.ts';
import { freeMotion, levelCurve, lyapunovOf, quadForm } from '../src/ts/129-lyapunov.ts';

test('P of a stable and of an unstable matrix', () => {
  const F = [
      [0, 1],
      [-2, -3],
    ],
    { P, eigP, definite } = lyapunovOf(F, eye(2)),
    res = add(mul(transpose(F), P), mul(P, F));
  assert.ok(
    res.flat().every((x, k) => Math.abs(x - (k === 0 || k === 3 ? -1 : 0)) < 1e-12),
    'FᵀP + PF = −I',
  );
  // the known solution for this F: P = [5/4 1/4; 1/4 1/4]
  assert.ok(Math.abs(P[0][0] - 1.25) < 1e-12 && Math.abs(P[0][1] - 0.25) < 1e-12 && Math.abs(P[1][1] - 0.25) < 1e-12);
  assert.ok(definite && eigP[0] > 0);
  assert.ok(
    !lyapunovOf(
      [
        [0, 1],
        [2, -1],
      ],
      eye(2),
    ).definite,
  );
  // eigenvalues ±j: λ1 + λ2 = 0, no unique solution
  assert.throws(
    () =>
      lyapunovOf(
        [
          [0, 1],
          [-1, 0],
        ],
        eye(2),
      ),
    /no unique solution/,
  );
});

test('V decreases along the free motion as dV/dt = −xᵀQx, and the level curve is V = c', () => {
  const F = [
      [0, 1],
      [-2, -3],
    ],
    Q = [
      [2, 0],
      [0, 1],
    ],
    { P } = lyapunovOf(F, Q),
    m = freeMotion(F, [1, 0.5], 4, 400),
    V = m.x.map(x => quadForm(P, x)),
    h = m.t[1];
  for (let k = 1; k < V.length - 1; k++) {
    assert.ok(V[k] < V[k - 1]);
    const dV = (V[k + 1] - V[k - 1]) / (2 * h);
    assert.ok(Math.abs(dV + quadForm(Q, m.x[k])) < 1e-3 * (1 + quadForm(Q, m.x[k])));
  }
  const c = levelCurve(P, 0.7);
  c.x.forEach((x, i) => assert.ok(Math.abs(quadForm(P, [x, c.y[i]]) - 0.7) < 1e-12));
});
