// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// The calculation steps (127-calc-steps.ts): which calculations the settings allow, and that the numbers of the steps
// are those the other panels show (the transfer function, the ranks, the gains of pole placement and of the observer)
import fs from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ackermann, calcKinds, calcSteps } from '../src/ts/127-calc-steps.ts';
import { transferFunction } from '../src/ts/090-analysis.ts';
import { parsePoles } from '../src/ts/095-feedback.ts';
import { texPoly } from '../src/ts/046-tex.ts';
import { runWith, SECOND_ORDER } from './helpers.ts';

const near = (a: number[], b: number[], tol = 1e-8) =>
  a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= tol * (1 + Math.abs(b[i])));

test('the calculations the settings allow: placement with its poles and one input, the observer of one output', () => {
  const plain = runWith(SECOND_ORDER);
  assert.deepEqual(calcKinds(plain.r.sys, plain.st), ['charpoly', 'tf', 'ctrb', 'obsv']);
  const fb = runWith({ ...SECOND_ORDER, control: 'statefb', gainBy: 'poles', poles: '-4, -5' });
  assert.ok(calcKinds(fb.r.sys, fb.st).includes('place'));
  const lqr = runWith({ ...SECOND_ORDER, control: 'statefb', gainBy: 'lqr', Q: '1 1', R: '1' });
  assert.ok(!calcKinds(lqr.r.sys, lqr.st).includes('place'));
  const ob = runWith({ ...SECOND_ORDER, observer: 'full', obsPoles: '-8, -9' });
  assert.ok(calcKinds(ob.r.sys, ob.st).includes('observer'));
});

test('the characteristic polynomial and the eigenvalues, with the verdict of stability', () => {
  const { r, st } = runWith(SECOND_ORDER),
    steps = calcSteps('charpoly', r.sys, st);
  assert.ok(steps.some(s => s.eq?.tex.endsWith('s^{2} + 3s + 2')));
  assert.ok(steps.some(s => s.v?.tr === '-3' && s.v.det === '2'));
  assert.equal(steps.find(s => s.v?.ls)?.v?.ls, '−2, −1');
  assert.match(steps.at(-1)!.t, /asymptotically stable/);
  const un = runWith({ ...SECOND_ORDER, A: '[0 1; 2 -1]' });
  assert.match(calcSteps('charpoly', un.r.sys, un.st).at(-1)!.t, /unstable/);
});

test('the transfer function through the adjugate is the one of the panel Transfer function, for every model', () => {
  for (const model of ['dcmotor', 'msd', 'pendulum', 'fourtank'] as const) {
    const { r, st } = runWith({ model });
    for (let i = 0; i < r.sys.p; i++)
      for (let j = 0; j < r.sys.m; j++) {
        const g = transferFunction(r.sys, i, j),
          last = calcSteps('tf', r.sys, { ...st, io: { in: j, out: i } }).find(s => s.t.startsWith('With D'))!;
        // the same polynomials as the panel (written to 4 digits)
        assert.ok(last.eq!.tex.endsWith(`\\dfrac{${texPoly(g.num)}}{${texPoly(g.den)}}`), `${model} ${i} ${j}`);
      }
  }
});

test('an uncontrollable system: rank less than n, a cancellation in G(s), no inverse for Ackermann', () => {
  // the second state is not reached by the input (eigenvalue −2 uncontrollable) but seen at the output
  const c = { model: 'custom' as const, A: '[-1 0; 0 -2]', B: '[1; 0]', C: '[1 1]', D: '[0]' },
    { r, st } = runWith(c);
  const ctrb = calcSteps('ctrb', r.sys, st);
  assert.ok(ctrb.some(s => s.v?.r === '1'));
  assert.match(ctrb.at(-1)!.t, /not controllable/);
  assert.ok(ctrb.some(s => s.v?.det === '0'));
  assert.match(calcSteps('obsv', r.sys, st).at(-1)!.t, /is observable/);
  const tf = calcSteps('tf', r.sys, st);
  assert.equal(tf.find(s => /share the roots/.test(s.t))?.v?.ls, '−2');
  const place = calcSteps('place', r.sys, { ...st, control: 'statefb', gainBy: 'poles', poles: '-3, -4' });
  assert.match(place.at(-2)!.t, /no inverse/);
  assert.equal(place.at(-1)!.v?.ls, '-2');
});

test('Ackermann’s formula gives the K of pole placement and the L of the observer the panels use', () => {
  for (const model of ['dcmotor', 'msd', 'pendulum'] as const) {
    const n = runWith({ model }).r.sys.n,
      poles = Array.from({ length: n }, (_, k) => `-${k + 2}`).join(', '),
      obsPoles = Array.from({ length: n }, (_, k) => `-${2 * k + 8}`).join(', '),
      { r, st } = runWith({ model, control: 'statefb', gainBy: 'poles', poles, observer: 'full', obsPoles });
    if (r.sys.m === 1) {
      const K = ackermann('place', r.sys, parsePoles(poles));
      assert.ok(near(K[0], r.K![0], 1e-6), `${model}: K`);
      const steps = calcSteps('place', r.sys, st);
      assert.match(steps.at(-1)!.t, /A − BK is α\(s\)/);
      assert.equal(steps.at(-1)!.eq!.tex, steps[0].eq!.tex.replace('\\alpha(s)', '\\det(sI - A + BK)'));
    }
    if (r.sys.p === 1) {
      const L = ackermann('observer', r.sys, parsePoles(obsPoles));
      assert.ok(
        near(
          L.map(x => x[0]),
          r.obs!.L.map(x => x[0]),
          1e-6,
        ),
        `${model}: L`,
      );
      const steps = calcSteps('observer', r.sys, st);
      assert.equal(steps.at(-1)!.eq!.tex, steps[0].eq!.tex.replace('\\alpha(s)', '\\det(sI - A + LC)'));
    }
  }
});

test('a wrong number of poles is said in the steps; poles that cannot be read are thrown as an input error', () => {
  const { r, st } = runWith({ ...SECOND_ORDER, control: 'statefb', gainBy: 'poles', poles: '-4, -5' });
  assert.match(calcSteps('place', r.sys, { ...st, poles: '-4' }).at(-1)!.t, /Write \{n\} poles/);
  assert.throws(() => calcSteps('place', r.sys, { ...st, poles: '' }), /Write the poles/);
});

test('every sentence of the steps is in the dictionary (written as a literal the dictionary test finds)', () => {
  const dict = JSON.parse(fs.readFileSync(new URL('../src/i18n.json', import.meta.url), 'utf8')) as Record<
      string,
      unknown
    >,
    cases = [
      {
        ...SECOND_ORDER,
        control: 'statefb' as const,
        gainBy: 'poles' as const,
        poles: '-4, -5',
        observer: 'full' as const,
        obsPoles: '-8, -9',
      },
      {
        model: 'custom' as const,
        A: '[-1 0; 0 -2]',
        B: '[1; 0]',
        C: '[1 1]',
        D: '[0]',
        control: 'statefb' as const,
        gainBy: 'poles' as const,
        poles: '-3, -4',
      },
      { model: 'fourtank' as const },
    ];
  for (const c of cases) {
    const { r, st } = runWith(c);
    for (const k of calcKinds(r.sys, st)) for (const s of calcSteps(k, r.sys, st)) assert.ok(s.t in dict, s.t);
  }
});
