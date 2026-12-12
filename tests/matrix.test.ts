// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Matrices: solve, the matrix exponential and the eigenvalues against known results
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eig, expm, inv, mul, solve, eye, type Mat } from '../src/ts/030-matrix.ts';

const close = (a: number, b: number, tol = 1e-12) =>
  assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), `${a} is not ${b}`);
const closeMat = (A: Mat, B: Mat, tol = 1e-12) => A.forEach((r, i) => r.forEach((x, j) => close(x, B[i][j], tol)));

test('solve and inv', () => {
  const A = [
    [2, 1, 0],
    [1, 3, 1],
    [0, 1, 4],
  ];
  closeMat(mul(A, inv(A)), eye(3));
  closeMat(solve(A, [[3], [5], [5]]), [[1], [1], [1]]);
  assert.throws(
    () =>
      solve(
        [
          [1, 2],
          [2, 4],
        ],
        [[1], [1]],
      ),
    /singular/,
  );
});

test('expm: diagonal, rotation, nilpotent and a large norm', () => {
  closeMat(
    expm([
      [1, 0],
      [0, -2],
    ]),
    [
      [Math.E, 0],
      [0, Math.exp(-2)],
    ],
  );
  const w = 3,
    t = 0.7;
  closeMat(
    expm([
      [0, w * t],
      [-w * t, 0],
    ]),
    [
      [Math.cos(w * t), Math.sin(w * t)],
      [-Math.sin(w * t), Math.cos(w * t)],
    ],
  );
  closeMat(
    expm([
      [0, 1, 0],
      [0, 0, 1],
      [0, 0, 0],
    ]),
    [
      [1, 1, 0.5],
      [0, 1, 1],
      [0, 0, 1],
    ],
  );
  // e^{At} of A = [[-1, 1], [0, -2]] at t = 10 (norm 30): e^{-t}, e^{-t} − e^{-2t}, e^{-2t}
  const T = 10;
  closeMat(
    expm([
      [-T, T],
      [0, -2 * T],
    ]),
    [
      [Math.exp(-T), Math.exp(-T) - Math.exp(-2 * T)],
      [0, Math.exp(-2 * T)],
    ],
    1e-9,
  );
});

const sortC = (e: { re: number; im: number }[]) => e.map(z => [z.re, z.im]);
test('eig: real, complex, repeated and the pendulum', () => {
  // companion matrix of (s + 1)(s + 2)(s + 3) = s³ + 6s² + 11s + 6
  const e3 = eig([
    [0, 1, 0],
    [0, 0, 1],
    [-6, -11, -6],
  ]);
  [-1, -2, -3].forEach((r, i) => (close(e3[i].re, r, 1e-10), close(e3[i].im, 0)));
  // −1 ± 2j
  const ec = sortC(
    eig([
      [0, 1],
      [-5, -2],
    ]),
  );
  (close(ec[0][0], -1), close(ec[0][1], 2), close(ec[1][0], -1), close(ec[1][1], -2));
  // a Jordan block
  const ej = eig([
    [1, 1],
    [0, 1],
  ]);
  (close(ej[0].re, 1), close(ej[1].re, 1));
  // the linearized pendulum: ±√((M + m) g / (M l)), 0, 0
  const s = Math.sqrt((1.1 * 9.8) / 0.5),
    ep = eig([
      [0, 0, 1, 0],
      [0, 0, 0, 1],
      [0, -0.98, 0, 0],
      [0, 21.56, 0, 0],
    ]);
  (close(ep[0].re, s, 1e-12), close(ep[3].re, -s, 1e-12), close(ep[1].re, 0), close(ep[2].re, 0));
});

test('eig: the sum and product of the eigenvalues of random matrices are the trace and determinant', () => {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let n = 1; n <= 10; n++)
    for (let k = 0; k < 5; k++) {
      const A = Array.from({ length: n }, () => Array.from({ length: n }, rand)),
        e = eig(A),
        tr = A.reduce((s, r, i) => s + r[i], 0);
      close(
        e.reduce((s, z) => s + z.re, 0),
        tr,
        1e-10,
      );
      close(
        e.reduce((s, z) => s + z.im, 0),
        0,
        1e-10,
      );
      // each eigenvalue makes A − λI singular: its smallest pivot is tiny relative to the norm (checked via det)
      let pr = { re: 1, im: 0 };
      for (const z of e) pr = { re: pr.re * z.re - pr.im * z.im, im: pr.re * z.im + pr.im * z.re };
      close(pr.im, 0, 1e-9);
      close(pr.re, det(A), 1e-9);
    }
});
function det(A: Mat): number {
  const a = A.map(r => r.slice()),
    n = a.length;
  let d = 1;
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(a[i][k]) > Math.abs(a[p][k])) p = i;
    if (p !== k) (([a[p], a[k]] = [a[k], a[p]]), (d = -d));
    d *= a[k][k];
    for (let i = k + 1; i < n; i++) {
      const f = a[i][k] / a[k][k];
      for (let j = k; j < n; j++) a[i][j] -= f * a[k][j];
    }
  }
  return d;
}

test('eigenvectors of real eigenvalues', async () => {
  const { eigenvector, mulVec } = await import('../src/ts/030-matrix.ts');
  const A = [
    [0, 1],
    [-2, -3],
  ];
  for (const lam of [-1, -2]) {
    const v = eigenvector(A, lam),
      Av = mulVec(A, v);
    Av.forEach((x, i) => close(x, lam * v[i], 1e-9));
    close(Math.hypot(...v), 1);
  }
  // the pendulum: the unstable eigenvalue
  const s = Math.sqrt((1.1 * 9.8) / 0.5),
    P = [
      [0, 0, 1, 0],
      [0, 0, 0, 1],
      [0, -0.98, 0, 0],
      [0, 21.56, 0, 0],
    ],
    v = eigenvector(P, s);
  mulVec(P, v).forEach((x, i) => close(x, s * v[i], 1e-9));
});
