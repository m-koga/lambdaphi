// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Observers: the gain L against hand results, the estimate against the exact error e^{(A−LC)t} e0, the reduced
// order, several outputs, the separation theorem, the controller as a transfer function, noise and the errors
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eig, expm, mul, mulVec, scale, sub } from '../src/ts/030-matrix.ts';
import { defaultSettings, type Settings, type System } from '../src/ts/060-state.ts';
import { systemOf } from '../src/ts/062-system-of.ts';
import { transferFunction } from '../src/ts/090-analysis.ts';
import { servoOf, simulateServo } from '../src/ts/097-servo.ts';
import { observerOf, placeDual } from '../src/ts/096-observer.ts';
import { controllerSystem, loopMatrix, simulateObserver } from '../src/ts/098-observer-loop.ts';
import { parsePoles } from '../src/ts/095-feedback.ts';
import { noiseSequence } from '../src/ts/058-signals.ts';

const close = (a: number, b: number, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), `${a} is not ${b}`);
const settings = (o: Partial<Settings>): Settings => ({ ...defaultSettings(), ...o });
const model = (st: Settings): System => systemOf(st).sys!;
const re = (zs: { re: number; im: number }[]) => zs.map(z => Math.round(z.re * 1e7) / 1e7).sort((a, b) => a - b);
const NONE = { kind: 'none' as const, amp: 0, t0: 0, freq: 1, ch: 0 },
  STEP = { kind: 'step' as const, amp: 1, freq: 1, ch: 0 };

test('the full observer of the DC motor with poles -8, -10: L = [13; 22] (the hand calculation of Chapter 9)', () => {
  const st = settings({ observer: 'full', obsPoles: '-8, -10' }),
    sys = model(st),
    o = observerOf(sys, st)!.obs!;
  close(o.L[0][0], 13);
  close(o.L[1][0], 22);
  assert.deepEqual(re(eig(sub(sys.A, mul(o.L, sys.C)))), [-10, -8]);
});

test('the estimation error is e^{(A − LC) t} e(0), whatever the input', () => {
  const st = settings({ observer: 'full', obsPoles: '-8, -10' }),
    sys = model(st),
    o = observerOf(sys, st)!.obs!,
    r = simulateObserver(sys, null, o, [1, 0], [0, 0.5], STEP, NONE, 0, 2),
    Ae = sub(sys.A, mul(o.L, sys.C));
  for (const k of [0, 50, 250, 500]) {
    const e = mulVec(expm(scale(Ae, r.t[k])), [1, -0.5]);
    close(r.x[k][0] - r.xhat[k][0], e[0], 1e-9);
    close(r.x[k][1] - r.xhat[k][1], e[1], 1e-9);
  }
  // with no observer the plain response is the same as the one of Chapter 8
  const a = simulateObserver(sys, null, null, [1, 0], [0, 0], STEP, NONE, 0, 2),
    b = simulateServo(sys, null, [1, 0], STEP, NONE, 2);
  a.y.forEach((y, k) => close(y[0], b.y[k][0], 1e-12));
});

test('the reduced observer of the DC motor: the angular velocity is measured, the current estimated', () => {
  const st = settings({ observer: 'reduced', obsPoles: '-10' }),
    sys = model(st),
    o = observerOf(sys, st)!.obs!;
  assert.equal(o.no, 1);
  assert.deepEqual(re(eig(o.Ao)), [-10]);
  const r = simulateObserver(sys, null, o, [1, 0.5], [0, 0], STEP, NONE, 0, 2);
  r.x.forEach((x, k) => close(r.xhat[k][0], x[0], 1e-9));
  // the error of the current decays as e^{−10 t}
  const e0 = r.x[0][1] - r.xhat[0][1];
  close(r.x[100][1] - r.xhat[100][1], e0 * Math.exp(-10 * r.t[100]), 1e-8);
});

test('several outputs: the inverted pendulum measuring x and θ, full and reduced', () => {
  const full = settings({ model: 'pendulum', observer: 'full', obsPoles: '-4, -5, -6, -7' }),
    sys = model(full),
    o = observerOf(sys, full)!.obs!;
  assert.equal(o.L.length, 4);
  assert.equal(o.L[0].length, 2);
  assert.deepEqual(re(eig(sub(sys.A, mul(o.L, sys.C)))), [-7, -6, -5, -4]);
  const red = settings({ model: 'pendulum', observer: 'reduced', obsPoles: '-5, -6' }),
    r = observerOf(sys, red)!.obs!;
  assert.equal(r.no, 2);
  assert.deepEqual(re(eig(r.Ao)), [-6, -5]);
});

test('the errors: the angle alone is not observable, wrong numbers of poles, the reduced order with D', () => {
  const st = settings({
    model: 'custom',
    A: '[0 0 1 0; 0 0 0 1; 0 -0.98 0 0; 0 21.56 0 0]',
    B: '[0; 0; 1; -2]',
    C: '[0 1 0 0]',
    D: '',
  });
  const sys = model(st);
  assert.throws(
    () => placeDual(sys.A, sys.C, parsePoles('-4, -5, -6, -7')),
    (e: { message: string; vars: { list: string } }) => /not observable/.test(e.message) && e.vars.list === '0, 0',
  );
  const motor = model(settings({}));
  assert.ok(observerOf(motor, settings({ observer: 'full', obsPoles: '-8' }))!.errors.obsPoles);
  assert.ok(observerOf(motor, settings({ observer: 'reduced', obsPoles: '-8, -9' }))!.errors.obsPoles);
  const withD = model(settings({ model: 'custom', A: '[-1 0; 0 -2]', B: '[1; 1]', C: '[1 1]', D: '[1]' }));
  assert.ok(observerOf(withD, settings({ observer: 'reduced', obsPoles: '-5' }))!.errors.obsPoles);
});

test('separation: the poles of the closed loop are those of the control and of the observer', () => {
  for (const [kind, op, all] of [
    ['full', '-8, -10', [-10, -8, -5, -4]],
    ['reduced', '-10', [-10, -5, -4]],
  ] as const) {
    const st = settings({ control: 'statefb', poles: '-4, -5', observer: kind, obsPoles: op }),
      sys = model(st),
      s = servoOf(sys, st)!.servo!,
      o = observerOf(sys, st)!.obs!;
    assert.deepEqual(re(eig(loopMatrix(sys, s, o))), all);
  }
  // with the integrator too: n + 1 + n poles
  const st = settings({ control: 'integral', poles: '-4, -5, -6', observer: 'full', obsPoles: '-8, -10' }),
    sys = model(st);
  assert.deepEqual(
    re(eig(loopMatrix(sys, servoOf(sys, st)!.servo!, observerOf(sys, st)!.obs!))),
    [-10, -8, -6, -5, -4],
  );
});

test('the controller from y to u as a transfer function: −K (sI − A + BK + LC)⁻¹ L at s = 0', () => {
  const st = settings({ control: 'statefb', poles: '-4, -5', observer: 'full', obsPoles: '-8, -10' }),
    sys = model(st),
    s = servoOf(sys, st)!.servo!,
    o = observerOf(sys, st)!.obs!,
    c = controllerSystem(sys, s, o),
    tf = transferFunction(c, 0, 0),
    Acl = sub(sub(sys.A, mul(sys.B, s.K!)), mul(o.L, sys.C)),
    // −K (−Acl)⁻¹ L = K Acl⁻¹ L
    x = (() => {
      const det = Acl[0][0] * Acl[1][1] - Acl[0][1] * Acl[1][0],
        Ai = [
          [Acl[1][1] / det, -Acl[0][1] / det],
          [-Acl[1][0] / det, Acl[0][0] / det],
        ];
      return mul(mul(s.K!, Ai), o.L)[0][0];
    })();
  close(tf.dcGain, x, 1e-9);
  assert.equal(tf.den.length, 3);
});

test('noise: the same settings give the same noise, of the standard deviation asked for', () => {
  const a = noiseSequence(20000, 2, 0.01),
    b = noiseSequence(20000, 2, 0.01);
  assert.deepEqual(a, b);
  const v = a.map(r => r[0]),
    mean = v.reduce((s, x) => s + x, 0) / v.length,
    sd = Math.sqrt(v.reduce((s, x) => s + (x - mean) ** 2, 0) / v.length);
  assert.ok(Math.abs(mean) < 5e-4);
  assert.ok(Math.abs(sd - 0.01) < 5e-4);
  assert.ok(noiseSequence(10, 1, 0).every(r => r[0] === 0));
});

test('the pendulum stood up from the estimate of x and θ, linear and nonlinear', () => {
  const st = settings({
      model: 'pendulum',
      control: 'statefb',
      poles: '-2, -3, -4, -5',
      observer: 'full',
      obsPoles: '-6, -7, -8, -9',
    }),
    sys = model(st),
    s = servoOf(sys, st)!.servo!,
    o = observerOf(sys, st)!.obs!,
    none = { kind: 'none' as const, amp: 0, freq: 1, ch: 0 },
    lin = simulateObserver(sys, s, o, [0, 0.1, 0, 0], [0, 0, 0, 0], none, NONE, 0, 8),
    nl = simulateObserver(sys, s, o, [0, 0.1, 0, 0], [0, 0, 0, 0], none, NONE, 0, 8, 500, true);
  close(lin.x.at(-1)![1], 0, 1e-3);
  lin.x.forEach((x, k) => assert.ok(Math.abs(x[1] - nl.x[k][1]) < 5e-3, `t = ${lin.t[k]}`));
});

// not observable: the eigenvalues no L moves must be among the poles; the observable part gets the others
test('an observer of a system that is not observable places its observable part and keeps the rest', () => {
  const A = [
      [-1, 0],
      [1, -2],
    ],
    C = [[1, 0]];
  assert.throws(() => placeDual(A, C, parsePoles('-5, -6')), /not observable/);
  const { L } = placeDual(A, C, parsePoles('-5, -2')),
    e = eig(sub(A, mul(L, C)))
      .map(z => z.re)
      .sort((a, b) => a - b);
  assert.ok(Math.abs(e[0] + 5) < 1e-9 && Math.abs(e[1] + 2) < 1e-9);
});
