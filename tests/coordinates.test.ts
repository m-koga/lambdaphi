// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// A change of coordinates (128-coordinates.ts): the forms it makes, and what it keeps (the eigenvalues, the transfer
// function, the ranks, the output)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eig, mul } from '../src/ts/030-matrix.ts';
import { ctrbMatrix, obsvMatrix, rank, transferFunction } from '../src/ts/090-analysis.ts';
import { changeOf, coordKinds, statesIn, systemIn } from '../src/ts/128-coordinates.ts';
import { runWith, SECOND_ORDER } from './helpers.ts';

const close = (a: number[], b: number[], tol = 1e-8) =>
  a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= tol * (1 + Math.abs(b[i])));
const sortedEigs = (A: number[][]) =>
  eig(A)
    .map(z => [z.re, z.im])
    .sort((p, q) => p[0] - q[0] || p[1] - q[1])
    .flat();
// an invertible T as text: ones on and above the diagonal
const upper = (n: number) =>
  `[${Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => (j >= i ? 1 : 0)).join(' ')).join('; ')}]`;
const monic = (p: number[]) => {
  const q = p.slice(p.findIndex(c => Math.abs(c) > 1e-10));
  return q.map(c => c / q[0]);
};

test('the forms: modal (diagonal, or a block for a pair), controllable and observable canonical, a T written', () => {
  const { r } = runWith(SECOND_ORDER);
  assert.deepEqual(coordKinds(r.sys), ['modal', 'controllable', 'observable', 'custom']);
  const modal = changeOf('modal', r.sys);
  assert.ok(Math.abs(modal.A[0][1]) < 1e-12 && Math.abs(modal.A[1][0]) < 1e-12);
  assert.ok(
    close(
      [modal.A[0][0], modal.A[1][1]].sort((a, b) => a - b),
      [-2, -1],
    ),
  );
  const ctrl = changeOf('controllable', r.sys);
  assert.ok(close(ctrl.A.flat(), [0, 1, -2, -3]) && close(ctrl.B.flat(), [0, 1]));
  const obs = changeOf('observable', r.sys);
  assert.ok(close(obs.C.flat(), [0, 1]) || close(obs.C.flat(), [1, 0]));
  const custom = changeOf('custom', r.sys, '[1 0; 1 1]');
  assert.ok(close(mul(custom.T, custom.A).flat(), mul(r.sys.A, custom.T).flat()));
  assert.throws(() => changeOf('custom', r.sys, '[1 1; 1 1]'), /invertible/);
  assert.throws(() => changeOf('custom', r.sys, '[1 0 0]'), /\{n\} × \{n\}/);
  // a complex pair: the block [σ ω; −ω σ]
  const osc = runWith({ ...SECOND_ORDER, A: '[0 1; -5 -2]' }).r.sys,
    m = changeOf('modal', osc).A;
  assert.ok(Math.abs(m[0][0] + 1) < 1e-9 && Math.abs(m[1][1] + 1) < 1e-9 && Math.abs(Math.abs(m[0][1]) - 2) < 1e-9);
  // a Jordan block has no modal form; a system that is not controllable no controllable form
  assert.throws(() => changeOf('modal', runWith({ ...SECOND_ORDER, A: '[-1 1; 0 -1]' }).r.sys), /modal form/);
  assert.throws(
    () => changeOf('controllable', runWith({ ...SECOND_ORDER, A: '[-1 0; 0 -2]', B: '[1; 0]' }).r.sys),
    /not controllable/,
  );
});

test('a change of coordinates keeps the eigenvalues, the transfer functions, the ranks and the output', () => {
  for (const model of ['dcmotor', 'msd', 'pendulum', 'fourtank'] as const) {
    const { r } = runWith({ model, x0: '' });
    for (const kind of coordKinds(r.sys)) {
      // the pendulum: the position of the cart, a double eigenvalue 0 with one eigenvector (no modal form)
      if (kind === 'modal' && model === 'pendulum') {
        assert.throws(() => changeOf(kind, r.sys), /modal form/);
        continue;
      }
      const m = changeOf(kind, r.sys, kind === 'custom' ? upper(r.sys.n) : ''),
        z = systemIn(r.sys, m);
      assert.ok(close(sortedEigs(m.A), sortedEigs(r.sys.A), 1e-6), `${model} ${kind}: eigenvalues`);
      for (let i = 0; i < r.sys.p; i++)
        for (let j = 0; j < r.sys.m; j++) {
          const g1 = transferFunction(r.sys, i, j),
            g2 = transferFunction(z, i, j);
          assert.ok(close(monic(g1.den), monic(g2.den), 1e-6), `${model} ${kind}: denominator`);
          assert.ok(
            close(
              g1.num.map(c => c / g1.den[0]),
              g2.num.map(c => c / g2.den[0]),
              1e-5,
            ) || g1.num.every(c => Math.abs(c) < 1e-9),
            `${model} ${kind}: numerator`,
          );
        }
      assert.equal(rank(ctrbMatrix(m.A, m.B)), rank(ctrbMatrix(r.sys.A, r.sys.B)));
      assert.equal(rank(obsvMatrix(m.A, m.C)), rank(obsvMatrix(r.sys.A, r.sys.C)));
      // the output C x = C T z of the states of the response
      const zs = statesIn(m.T, r.response.x);
      r.response.x.forEach((x, k) => {
        const y1 = r.sys.C.map(row => row.reduce((s, c, a) => s + c * x[a], 0)),
          y2 = m.C.map(row => row.reduce((s, c, a) => s + c * zs[k][a], 0));
        assert.ok(close(y2, y1, 1e-6), `${model} ${kind}: output`);
      });
    }
  }
});
