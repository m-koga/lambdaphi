// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eig, expm } from '../src/ts/030-matrix.ts';
import { QUIZ_KINDS, QUIZ_NAMES } from '../src/ts/056-quiz-kinds.ts';
import { defaultSettings } from '../src/ts/060-state.ts';
import { systemOf } from '../src/ts/062-system-of.ts';
import { ctrbMatrix, obsvMatrix, rank, stepMeasures, transferFunction } from '../src/ts/090-analysis.ts';
import { runSettings } from '../src/ts/100-run.ts';
import { parseEntry, quizAnswers, quizAsk, quizOk, quizProblem, quizSettings } from '../src/ts/125-quiz.ts';
import { loopPoles, withEigenvalues } from '../src/ts/124-quiz-formulas.ts';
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
      } else if (k === 'servo') {
        const sv = run.fb!.servo!;
        assert.ok(near(sv.K![0][0], ans[0].v as number, 1e-4) && near(-sv.kz!, ans[1].v as number, 1e-4), `servo ${n}`);
      } else if (k === 'deadbeat') {
        const K = run.dg!.dig!.K!.flat();
        ans.forEach((a, i) => assert.ok(near(K[i], a.v as number, 1e-4), `deadbeat ${n}`));
      } else if (k === 'dstab') {
        assert.ok(quizOk(ans[0], eigsOf(run.dg!.dig!.sysd.A)), `dstab ${n}`);
      } else if (k === 'lin') {
        assert.ok(near(sys.A[1][0], ans[0].v as number) && near(sys.A[1][1], ans[1].v as number), `lin ${n}`);
        assert.ok(near(sys.B[1][0], ans[2].v as number), `lin ${n}`);
      } else if (k === 'sep') {
        // the observer of the simulator, made from the poles of A − LC, has the gain L of the problem
        const p = quizProblem(k, n);
        assert.deepEqual(run.fb!.servo!.K, p.K);
        run.ob!.obs!.L.flat().forEach((l, i) => assert.ok(near(l, p.L![i][0], 1e-6), `sep ${n} L`));
      } else if (k === 'rga') {
        const p = quizProblem(k, n);
        [0, 1].forEach(i => [0, 1].forEach(j => assert.ok(near(transferFunction(sys, i, j).dcGain, p.G0![i][j]))));
      } else assert.equal(sys.n, 2);
    }
});

test('the answers of the kinds of chapters 2, 3, 5, 8, 10, 12, 13 and 14 agree with the computing layers', () => {
  for (let n = 1; n <= 40; n++) {
    // the matrix exponential
    let p = quizProblem('expm', n);
    const E = expm(p.A.map(r => r.map(x => x * p.t!))),
      x = E.map(r => r[0] * p.x0![0] + r[1] * p.x0![1]);
    quizAnswers('expm', p).forEach((a, i) => assert.ok(near(a.v as number, x[i], 1e-9), `expm ${n}`));
    // the second-order system: the overshoot and the peak time are exact, the settling time a guide
    p = quizProblem('spec2', n);
    const sys = { A: p.A, B: p.B!, C: p.C!, D: [[0]], n: 2, m: 1, p: 1 } as Parameters<typeof stepMeasures>[0],
      m = stepMeasures(sys, eig(p.A), 0, 0)!,
      a = quizAnswers('spec2', p);
    assert.ok(Math.abs((a[0].v as number) - m.overshoot) < 0.05, `spec2 ${n} overshoot`);
    assert.ok(Math.abs((a[2].v as number) / m.settling - 1) < 0.3, `spec2 ${n} settling`);
    // the loop with an observer: the eigenvalues of the joined system
    p = quizProblem('sep', n);
    const A = p.A,
      K = p.K![0],
      L = p.L!.map(r => r[0]),
      // (x, x̂): ẋ = Ax − BKx̂, x̂' = Ax̂ − BKx̂ + LC(x − x̂), with B = (0, 1)ᵀ and C = (1, 0)
      joined = [
        [A[0][0], A[0][1], 0, 0],
        [A[1][0], A[1][1], -K[0], -K[1]],
        [L[0], 0, A[0][0] - L[0], A[0][1]],
        [L[1], 0, A[1][0] - L[1] - K[0], A[1][1] - K[1]],
      ];
    assert.ok(quizOk({ label: '', v: loopPoles(p.A, K, L), abs: 1e-6 }, eigsOf(joined)), `sep ${n}`);
    // the relative gain: a row of Λ sums to 1, the pairing follows λ₁₁
    p = quizProblem('rga', n);
    const g = quizAnswers('rga', p);
    assert.ok(near((g[0].v as number) + (g[1].v as number), 1));
    assert.equal(g[2].v, (g[0].v as number) > 0.5 ? 1 : 2);
  }
  // the linearization gives both stable and unstable equilibria; some sampled systems are not stable
  const lin = Array.from({ length: 40 }, (_, i) => quizProblem('lin', i + 1).A[1][0]);
  assert.ok(lin.some(v => v > 0) && lin.some(v => v < 0));
  const st = Array.from({ length: 40 }, (_, i) => quizAnswers('dstab', quizProblem('dstab', i + 1))[1].v);
  assert.ok(st.includes(0) && st.includes(1));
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
