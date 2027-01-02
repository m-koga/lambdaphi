// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
// Servo systems: the precompensation N against the hand result, the integrator against a constant disturbance and a
// wrong model, the augmented system, the joined simulation against the plain one, and the measures
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, type Settings, type System } from '../src/ts/060-state.ts';
import { systemOf } from '../src/ts/062-system-of.ts';
import { simulate } from '../src/ts/070-response.ts';
import { rank } from '../src/ts/090-analysis.ts';
import { ctrbMatrix } from '../src/ts/090-analysis.ts';
import { simulateLoop } from '../src/ts/095-feedback.ts';
import {
  augmented,
  closedDcGain,
  type Disturbance,
  servoMeasures,
  servoOf,
  servoPoles,
  type ServoResponse,
  simulateServo,
} from '../src/ts/097-servo.ts';
import { runWith, SECOND_ORDER } from './helpers.ts';

const close = (a: number, b: number, tol = 1e-9) =>
  assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), `${a} is not ${b}`);
const settings = (o: Partial<Settings>): Settings => ({ ...defaultSettings(), ...o });
const model = (st: Settings): System => systemOf(st).sys!;
const STEP = { kind: 'step' as const, amp: 1, freq: 1, ch: 0 },
  NONE: Disturbance = { kind: 'none', amp: 0, t0: 0, freq: 1, ch: 0 },
  DSTEP: Disturbance = { kind: 'step', amp: 0.5, t0: 2, freq: 1, ch: 0 };

test('precompensation for the DC motor with poles -4, -5: N = 10 (the hand calculation of Chapter 8)', () => {
  const st = settings({ control: 'precomp', poles: '-4, -5' }),
    sys = model(st),
    s = servoOf(sys, st)!.servo!;
  close(s.N!, 10);
  close(closedDcGain(sys, s.K!, 0), 0.1);
  // the step reference is followed exactly
  const r = simulateServo(sys, s, [0, 0], STEP, NONE, 4);
  close(r.y.at(-1)![0], 1, 1e-6);
  close(servoMeasures(r, 0).error, 0, 1e-6);
});

test('the joined simulation gives the same response as the plain ones without a servo', () => {
  const st = settings({ control: 'statefb', poles: '-4, -5' }),
    sys = model(st),
    s = servoOf(sys, st)!.servo!,
    a = simulateServo(sys, s, [1, 0], STEP, NONE, 3),
    b = simulateLoop(sys, s.K!, [1, 0], STEP, 3);
  a.x.forEach((x, k) => (close(x[0], b.x[k][0], 1e-12), close(a.u[k][0], b.u[k][0], 1e-12)));
  const c = simulateServo(sys, null, [0, 0], { ...STEP, kind: 'ramp', amp: 2 }, NONE, 3),
    e = simulate(sys, [0, 0], { ...STEP, kind: 'ramp', amp: 2 }, 3);
  c.y.forEach((y, k) => close(y[0], e.y[k][0], 1e-12));
  close(c.u.at(-1)![0], 6, 1e-12);
});

test('a step disturbance leaves an error with precompensation and none with the integrator', () => {
  const pre = settings({ control: 'precomp', poles: '-4, -5' }),
    int = settings({ control: 'integral', poles: '-4, -5, -6' }),
    sys = model(pre),
    a = simulateServo(sys, servoOf(sys, pre)!.servo!, [0, 0], STEP, DSTEP, 8),
    b = simulateServo(sys, servoOf(sys, int)!.servo!, [0, 0], STEP, DSTEP, 8);
  // with precompensation: the error is the DC gain of the closed loop times the disturbance, 0.1 · 0.5
  close(servoMeasures(a, 0).error, -0.05, 1e-6);
  close(servoMeasures(b, 0).error, 0, 1e-6);
  // the disturbance starts at t0 (on the time step) and is recorded
  assert.equal(a.d[a.t.findIndex(t => t >= 2) - 1], 0);
  assert.equal(a.d.at(-1), 0.5);
});

test('a plant that differs from the model: an error with precompensation, none with the integrator', () => {
  const pre = settings({ control: 'precomp', poles: '-4, -5' }),
    int = settings({ control: 'integral', poles: '-4, -5, -6' }),
    sys = model(pre),
    plant = model(settings({ params: { ...pre.params, dcmotor: { ...pre.params.dcmotor, R: 3 } } })),
    a = simulateServo(plant, servoOf(sys, pre)!.servo!, [0, 0], STEP, NONE, 10),
    b = simulateServo(plant, servoOf(sys, int)!.servo!, [0, 0], STEP, NONE, 10);
  assert.ok(Math.abs(servoMeasures(a, 0).error) > 0.01);
  close(servoMeasures(b, 0).error, 0, 1e-6);
});

test('the integral servo: the augmented system, its poles, and K of 1 × (n + 1) written', () => {
  const st = settings({ control: 'integral', poles: '-4, -5, -6' }),
    sys = model(st),
    aug = augmented(sys, 0);
  assert.equal(aug.n, 3);
  assert.equal(rank(ctrbMatrix(aug.A, aug.B)), 3);
  const d = servoOf(sys, st)!,
    poles = servoPoles(sys, d.servo!)
      .map(z => Math.round(z.re * 1e8) / 1e8)
      .sort((a, b) => a - b);
  assert.deepEqual(poles, [-6, -5, -4]);
  // the gain of the integrator: u = −K x − kz z
  const Ke = [...d.servo!.K![0], d.servo!.kz!],
    w = servoOf(sys, { ...st, gainBy: 'gain', K: `[${Ke.join(' ')}]` })!;
  assert.deepEqual(w.servo!.K, d.servo!.K);
  assert.ok(servoOf(sys, { ...st, poles: '-4, -5' })!.errors.poles, 'n + 1 poles needed');
  assert.ok(servoOf(sys, { ...st, gainBy: 'gain', K: '[1 2]' })!.errors.K);
});

test('the pendulum: the cart follows a step of its position with the integrator, linear and nonlinear', () => {
  const st = settings({ model: 'pendulum', control: 'integral', poles: '-2, -2.5, -3, -3.5, -4', track: 0 }),
    sys = model(st),
    s = servoOf(sys, st)!.servo!,
    ref = { ...STEP, amp: 0.2 },
    lin = simulateServo(sys, s, [0, 0, 0, 0], ref, NONE, 10),
    nl = simulateServo(sys, s, [0, 0, 0, 0], ref, NONE, 10, 500, true);
  close(lin.y.at(-1)![0], 0.2, 1e-4);
  close(nl.y.at(-1)![0], 0.2, 1e-3);
  // the cart first moves the wrong way (a zero in the right half-plane, Chapter 5)
  assert.ok(Math.min(...lin.y.map(y => y[0])) < -0.001);
  const m = servoMeasures(lin, 0);
  assert.ok(m.settling > 0 && m.settling < 10);
  assert.ok(m.maxU[0] > 0);
});

test('servos refuse what they cannot do yet, and a closed loop with no DC gain', () => {
  const st = settings({
      control: 'precomp',
      poles: '-1, -2',
      model: 'custom',
      A: '[0 1; 0 0]',
      B: '[0; 1]',
      C: '[0 1]',
    }),
    sys = model(st);
  // the output (the velocity) of a double integrator under feedback has DC gain 0: no N
  assert.ok(servoOf(sys, st)!.errors.poles);
  // an integrator for each of two outputs needs two inputs; an observer or digital control: one input, one output
  const one = model(settings({ model: 'custom', A: '[-1 0; 0 -2]', B: '[1; 1]', C: '[1 0; 0 1]' }));
  assert.ok(servoOf(one, settings({ control: 'integral', track: -1, poles: '-1, -2, -3, -4' }))!.errors.poles);
  const two = model(settings({ model: 'custom', A: '[-1 0; 0 -2]', B: '[1 0; 0 1]', C: '[1 0]' }));
  assert.ok(servoOf(two, settings({ control: 'precomp', poles: '-3, -4', observer: 'full' }))!.errors.poles);
});

test('a servo with two inputs following two outputs: no steady-state error and no interaction at the end', () => {
  const st = settings({
      model: 'custom',
      A: '[-1 0.5; 0.3 -2]',
      B: '[1 0.2; 0.1 1]',
      C: '[1 0; 0 1]',
      control: 'integral',
      track: -1,
      ch: 1,
      gainBy: 'poles',
      poles: '-2, -3, -4, -5',
      input: 'step',
      amp: 1,
      tEnd: 10,
    }),
    sys = model(st),
    s = servoOf(sys, st)!.servo!;
  assert.deepEqual(s.tracks, [0, 1]);
  assert.equal(s.ref, 1);
  assert.equal(s.Kz!.length, 2);
  for (const nl of [false]) {
    const r = simulateServo(sys, s, [0, 0], { kind: 'step', amp: 1, freq: 1, ch: 1 }, NONE, 10, 500, nl);
    assert.ok(Math.abs(r.y.at(-1)![1] - 1) < 1e-4 && Math.abs(r.y.at(-1)![0]) < 1e-4);
  }
  // precompensation with Nm = G_cl(0)⁻¹: the same final values with the model right
  const p = servoOf(sys, { ...st, control: 'precomp', poles: '-2, -3' })!.servo!,
    rp = simulateServo(sys, p, [0, 0], { kind: 'step', amp: 1, freq: 1, ch: 1 }, NONE, 10);
  assert.ok(Math.abs(rp.y.at(-1)![1] - 1) < 1e-6 && Math.abs(rp.y.at(-1)![0]) < 1e-6);
  // LQR for the augmented system with q integrators
  const l = servoOf(sys, { ...st, gainBy: 'lqr', Q: '[1 1 10 10]', R: '[1 1]' })!.servo!;
  assert.ok(Math.max(...servoPoles(sys, l).map(z => z.re)) < 0);
});

test('servo measures: exact between the points of the response for a linear loop, as on the points otherwise', () => {
  const c = {
      ...SECOND_ORDER,
      control: 'integral' as const,
      gainBy: 'poles' as const,
      poles: '-2, -2+2j, -2-2j',
      input: 'step' as const,
      tEnd: 6,
    },
    { r } = runWith(c),
    m = r.measures!,
    res = r.response as ServoResponse,
    grid = servoMeasures(res, 0),
    t = res.t,
    y = (x: number) => {
      // the response at any time by a fine simulation: the 2 % level is crossed at the settling time
      const k = t.findIndex(v => v > x);
      return res.y[k - 1][0] + ((x - t[k - 1]) / (t[k] - t[k - 1])) * (res.y[k][0] - res.y[k - 1][0]);
    };
  // the settling time falls between two points, before the one the points alone give
  assert.ok(!t.includes(m.settling) && m.settling < grid.settling && m.settling > grid.settling - (t[1] - t[0]));
  assert.ok(Math.abs(Math.abs(y(m.settling) / m.final - 1) - 0.02) < 2e-3);
  assert.ok(Math.abs(m.rise - grid.rise) < 1e-3 && m.overshoot >= grid.overshoot);
  // with a limit on u the simulation is not that of a linear loop: the measures are read on the points
  const sat = runWith({ ...c, sat: { on: true, max: 1e6 } }).r.measures!;
  assert.ok(res.t.includes(sat.settling), String(sat.settling));
});
