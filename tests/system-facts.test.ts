// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The facts of a system that the panels show, worked out below the page: transfer function matrices, ranks,
// controllability and observability, the unobservable eigenvalues, the loop polynomial, the coordinates, the eigen
// directions of the phase plane and Lyapunov's equation with its default weight
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanPoly } from '../src/ts/055-poly.ts';
import type { System } from '../src/ts/060-state.ts';
import { unobservableEigs } from '../src/ts/091-kalman.ts';
import { coFacts, coRanks, tfMatrixFacts } from '../src/ts/094-system-facts.ts';
import { loopPoly } from '../src/ts/095-feedback.ts';
import { realDirections } from '../src/ts/116-modes.ts';
import { coordFacts } from '../src/ts/128-coordinates.ts';
import { lyapunovOf } from '../src/ts/129-lyapunov.ts';

const close = (a: number, b: number, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), `${a} is not ${b}`);
const closeArr = (a: number[], b: number[], tol = 1e-9) => (
  assert.equal(a.length, b.length),
  a.forEach((x, i) => close(x, b[i], tol))
);
const sys = (A: number[][], B: number[][], C: number[][], D = C.map(() => B[0].map(() => 0))): System => ({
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
const reals = (zs: { re: number; im: number }[]) => zs.map(z => z.re).sort((a, b) => a - b);

test('cleanPoly sets the coefficients far below the largest to zero and keeps the others', () => {
  assert.deepEqual(cleanPoly([1, 1e-13, 2]), [1, 0, 2]);
  assert.deepEqual(cleanPoly([1e-5, 3e-5]), [1e-5, 3e-5]);
  assert.deepEqual(cleanPoly([0, 0]), [0, 0]);
});

test('tfMatrixFacts cancels a common pole and zero and gives the DC gains and the relative gain array', () => {
  // x1 is uncontrollable: G(s) = 1/(s+2) though A has the eigenvalues -1 and -2
  const f = tfMatrixFacts(
    sys(
      [
        [-1, 0],
        [0, -2],
      ],
      [[0], [1]],
      [[1, 1]],
    ),
  );
  closeArr(f.G[0][0]!.num, [1]);
  closeArr(f.G[0][0]!.den, [1, 2]);
  close(f.G0[0][0], 0.5);
  closeArr(f.rga!.flat(), [1]);
  // two decoupled channels: Λ = I; a zero channel is null
  const d = tfMatrixFacts(
    sys(
      [
        [-1, 0],
        [0, -3],
      ],
      [
        [1, 0],
        [0, 1],
      ],
      [
        [1, 0],
        [0, 2],
      ],
    ),
  );
  assert.equal(d.G[0][1], null);
  closeArr(d.G0.flat(), [1, 0, 0, 2 / 3]);
  closeArr(d.rga!.flat(), [1, 0, 0, 1]);
  // more outputs than inputs: no relative gain array
  assert.equal(tfMatrixFacts(sys([[-1]], [[1]], [[1], [2]])).rga, null);
});

test('coRanks and coFacts give the ranks, the eigenvalues each reaches and the canonical forms', () => {
  const s = sys(
    [
      [-1, 0],
      [0, -2],
    ],
    [[0], [1]],
    [[1, 1]],
  );
  assert.deepEqual(coRanks(s), { c: 1, o: 2 });
  const f = coFacts(s, [
    { re: -1, im: 0 },
    { re: -2, im: 0 },
  ]);
  assert.equal(f.rc, 1);
  assert.equal(f.ro, 2);
  assert.equal(f.modes.length, 2);
  assert.ok(f.forms);
  // the canonical forms realize G(s) of the reachable part: of order 2 with the common factor kept by realize
  assert.equal(f.forms.controllable.A.length, f.forms.observable.A.length);
  assert.equal(coFacts(sys([[-1]], [[1, 1]], [[1]]), [{ re: -1, im: 0 }]).forms, null);
});

test('unobservableEigs gives the eigenvalues no output sees', () => {
  closeArr(
    reals(
      unobservableEigs(
        [
          [-1, 0],
          [0, -2],
        ],
        [[1, 0]],
      ),
    ),
    [-2],
  );
  assert.deepEqual(
    unobservableEigs(
      [
        [-1, 0],
        [0, -2],
      ],
      [[1, 1]],
    ),
    [],
  );
});

test('loopPoly is det(sI − A + BK), or the polynomial of the given poles for a servo loop', () => {
  // double integrator with K = [2 3]: s² + 3s + 2
  const s = sys(
    [
      [0, 1],
      [0, 0],
    ],
    [[0], [1]],
    [[1, 0]],
  );
  closeArr(loopPoly(s, [[2, 3]], [], false), [1, 3, 2]);
  closeArr(
    loopPoly(
      s,
      [[0, 0]],
      [
        { re: -1, im: 0 },
        { re: -4, im: 0 },
      ],
      true,
    ),
    [1, 5, 4],
  );
});

test('coordFacts keeps the eigenvalues and the ranks in the new coordinates', () => {
  const s = sys(
      [
        [0, 1],
        [-2, -3],
      ],
      [[0], [1]],
      [[1, 0]],
    ),
    // z = Tx with T = [[1, 1], [0, 1]]: A' = TAT⁻¹, B' = TB, C' = CT⁻¹
    z = sys(
      [
        [-2, 0],
        [-2, -1],
      ],
      [[1], [1]],
      [[1, -1]],
    ),
    f = coordFacts(s, z);
  closeArr(reals(f.eigs[0]), [-2, -1]);
  closeArr(reals(f.eigs[1]), [-2, -1]);
  assert.deepEqual(f.ranks, ['2, 2', '2, 2']);
});

test('realDirections gives one eigenvector for each distinct real eigenvalue', () => {
  const A = [
      [0, 1],
      [-2, -3],
    ],
    v = realDirections(A, [
      { re: -1, im: 0 },
      { re: -2, im: 0 },
      { re: -2, im: 0 },
    ]);
  assert.equal(v.length, 2);
  // A v = λ v
  for (const [k, l] of [-1, -2].entries())
    closeArr(
      A.map(r => r[0] * v[k][0] + r[1] * v[k][1]),
      v[k].map(x => l * x),
    );
  assert.deepEqual(realDirections(A, [{ re: -1, im: 2 }]), []);
});

test('lyapunovOf takes Q = I when no weight is given', () => {
  const F = [
      [-1, 0],
      [0, -2],
    ],
    a = lyapunovOf(F),
    b = lyapunovOf(F, [
      [1, 0],
      [0, 1],
    ]);
  closeArr(a.P.flat(), b.P.flat());
  closeArr(a.P.flat(), [0.5, 0, 0, 0.25]);
  assert.ok(a.definite);
});
