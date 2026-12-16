// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eig } from '../src/ts/030-matrix.ts';
import { QUIZ_KINDS, QUIZ_NAMES } from '../src/ts/056-quiz-kinds.ts';
import { defaultSettings, systemOf } from '../src/ts/060-state.ts';
import { ctrbMatrix, obsvMatrix, rank, transferFunction } from '../src/ts/090-analysis.ts';
import { runSettings } from '../src/ts/100-run.ts';
import {
  parseEntry,
  quizAnswers,
  quizAsk,
  quizOk,
  quizProblem,
  quizSettings,
  withEigenvalues,
} from '../src/ts/125-quiz.ts';
import { quizSteps } from '../src/ts/126-quiz-steps.ts';

const KINDS = QUIZ_KINDS.filter(k => k !== 'none');
const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
// the eigenvalues of a matrix, sorted by their real parts
const eigsOf = (A: number[][]) =>
  eig(A)
    .map(z => z.re)
    .sort((a, b) => a - b);

test('every kind of exercise has a name, a question, answers and steps, the same for the same number', () => {
  for (const k of KINDS) {
    assert.ok(QUIZ_NAMES[k], k);
    assert.ok(quizAsk(k), k);
    for (let n = 1; n <= 40; n++) {
      const p = quizProblem(k, n);
      assert.deepEqual(quizProblem(k, n), p, `${k} ${n}`);
      const ans = quizAnswers(k, p);
      assert.ok(ans.length > 0);
      for (const a of ans) for (const v of [a.v].flat()) assert.ok(Number.isFinite(v), `${k} ${n} ${a.label}`);
      assert.ok(quizSteps(k, p).length >= 2, `${k} ${n}`);
    }
  }
  assert.notDeepEqual(quizProblem('eig', 1), quizProblem('eig', 2));
});

test('a matrix of whole numbers with the eigenvalues asked for', () => {
  let i = 0;
  const r = () => [0.1, 0.9, 0.5, 0.3][i++ % 4];
  const { A } = withEigenvalues(r, -3, 2);
  assert.ok(A.flat().every(Number.isInteger));
  assert.deepEqual(eigsOf(A).map(Math.round), [-3, 2]);
});

test('the answers agree with the computing layers of the simulator', () => {
  for (let n = 1; n <= 60; n++) {
    // eigenvalues and stability
    let p = quizProblem('eig', n),
      a = quizAnswers('eig', p);
    const ls = eigsOf(p.A);
    assert.ok(quizOk(a[0], ls), `eig ${n}`);
    assert.equal(a[1].v, ls.every(l => l < 0) ? 1 : 0);
    // the transfer function: num = b1 s + b0, den = s² + a1 s + a0
    p = quizProblem('tf', n);
    a = quizAnswers('tf', p);
    const sys = { A: p.A, B: p.B!, C: p.C!, D: [[0]], n: 2, m: 1, p: 1 } as Parameters<typeof transferFunction>[0],
      g = transferFunction(sys, 0, 0),
      num = [0, 0, ...g.num].slice(-2);
    assert.ok(near(a[0].v as number, num[0]) && near(a[1].v as number, num[1]), `tf ${n} num`);
    assert.ok(near(a[2].v as number, g.den[1]) && near(a[3].v as number, g.den[2]), `tf ${n} den`);
    // ranks
    p = quizProblem('co', n);
    a = quizAnswers('co', p);
    assert.equal(a[0].v, rank(ctrbMatrix(p.A, p.B!)), `co ${n}`);
    assert.equal(a[1].v, rank(obsvMatrix(p.A, p.C!)), `co ${n}`);
    // pole placement and the observer: the poles of A − BK and of A − LC
    p = quizProblem('place', n);
    const [k1, k2] = quizAnswers('place', p).map(x => x.v as number),
      ABK = [p.A[0], [p.A[1][0] - k1, p.A[1][1] - k2]];
    assert.deepEqual(
      eigsOf(ABK).map(x => Math.round(x * 1e6) / 1e6),
      p.poles!,
      `place ${n}`,
    );
    p = quizProblem('observer', n);
    const [l1, l2] = quizAnswers('observer', p).map(x => x.v as number),
      ALC = [
        [p.A[0][0] - l1, p.A[0][1]],
        [p.A[1][0] - l2, p.A[1][1]],
      ];
    assert.deepEqual(
      eigsOf(ALC).map(x => Math.round(x * 1e6) / 1e6),
      p.poles!,
      `observer ${n}`,
    );
  }
  // some problems are not controllable or not observable
  const ranks = Array.from({ length: 60 }, (_, i) => quizAnswers('co', quizProblem('co', i + 1)).map(x => x.v));
  assert.ok(ranks.some(r => r[0] === 1) && ranks.some(r => r[1] === 1) && ranks.some(r => r[0] === 2 && r[1] === 2));
});

test('the system to try gives the same answer in the simulator', () => {
  for (let n = 1; n <= 12; n++)
    for (const k of KINDS) {
      const { st, panel } = quizSettings(k, n, defaultSettings()),
        run = runSettings(st),
        ans = quizAnswers(k, quizProblem(k, n));
      assert.deepEqual(Object.keys(run.errors), [], `${k} ${n}`);
      assert.ok(panel, k);
      assert.equal(st.task.kind, 'none');
      const sys = systemOf(st).sys!;
      if (k === 'place' || k === 'lqr') {
        const K = run.fb!.servo!.K!.flat();
        const want = ans.filter(a => /^[kK]/.test(a.label)).map(a => a.v as number);
        want.forEach((v, i) => assert.ok(near(K[i], v, 1e-4), `${k} ${n} K`));
      } else if (k === 'observer') {
        const L = run.ob!.obs!.L.flat();
        ans.forEach((a, i) => assert.ok(near(L[i], a.v as number, 1e-4), `${k} ${n} L`));
      } else if (k === 'c2d') {
        const d = run.dg!.dig!.sysd;
        assert.ok(near(d.A[0][0], ans[0].v as number, 1e-6) && near(d.B[0][0], ans[1].v as number, 1e-6), `c2d ${n}`);
      } else assert.equal(sys.n, 2);
    }
});

test('an entry: numbers in any order, within the tolerance; empty or not a number is wrong', () => {
  assert.deepEqual(parseEntry(' −2, 3 '), [-2, 3]);
  assert.deepEqual(parseEntry('-2 3'), [-2, 3]);
  assert.deepEqual(parseEntry(''), []);
  assert.equal(parseEntry('a'), null);
  const list = { label: 'λ', v: [-2, 3], abs: 0.01 };
  assert.ok(quizOk(list, [3, -2]));
  assert.ok(!quizOk(list, [3]));
  assert.ok(!quizOk(list, [3, -2.1]));
  const one = { label: 'K', v: 10, rel: 0.01 };
  assert.ok(quizOk(one, [10.05]));
  assert.ok(!quizOk(one, [10.2]));
  assert.ok(!quizOk(one, []));
});
