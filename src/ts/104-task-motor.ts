// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Design tasks on the DC motor: the integral servo, and its digital control =================
   servo    the angular velocity following a step reference, a step disturbance (Chapter 8)
   digital  the same with sampling and a delay of one sample (Chapter 13) */
import { base, measures, poles, sig2, sig2Up, type TaskDef, type TaskKindDef, withRef } from './103-task-base.ts';
import type { Settings } from './060-state.ts';

// T: the name and the goal of the kind
const TEXT_SERVO = {
  name: 'Integral servo of a DC motor',
  goal: 'Make the angular velocity ω of the DC motor follow the step reference r = {r} rad/s, and reject the step disturbance d = {d} V added to the voltage from t = {t0} s. Overshoot and settling time are measured before the disturbance starts.',
};
// T: the name and the goal of the kind
const TEXT_DIGITAL = {
  name: 'Digital control of a DC motor',
  goal: 'Make the angular velocity ω of the DC motor follow the step reference r = {r} rad/s by a digital controller with the sampling period T = {T} s and a delay of one sample, and reject the step disturbance d = {d} V added to the voltage from t = {t0} s. Overshoot and settling time are measured before the disturbance starts.',
};

/** The DC motor of a task: its parameters, the speed r followed and the steady voltage u = r (b R + K²)/K */
function motor(rnd: () => number) {
  const p = {
      J: sig2(0.5 + 1.5 * rnd()),
      b: sig2(0.2 + 0.8 * rnd()),
      K: sig2(0.5 + rnd()),
      R: sig2(1 + 2 * rnd()),
      L: sig2(0.2 + 0.8 * rnd()),
    },
    r = [1, 2, 5, 10][Math.floor(4 * rnd())],
    uss = (r * (p.b * p.R + p.K * p.K)) / p.K,
    d = -sig2((0.2 + 0.3 * rnd()) * uss),
    s = sig2(1 + 2 * rnd());
  return { p, r, d, s };
}

// a task on the DC motor: an integral servo against a step disturbance (servo), or the same with sampling and a
// delay of one sample (digital)
function motorTask(kind: 'servo' | 'digital', n: number, rnd: () => number): TaskDef {
  const { p, r, d, s } = motor(rnd),
    setup = base('dcmotor', p);
  setup.input = 'step';
  setup.amp = r;
  setup.tEnd = sig2Up(30 / s);
  const ref: Partial<Settings> = {
    control: 'integral',
    gainBy: 'poles',
    poles: poles([-s, -1.5 * s, -2 * s]),
  };
  // the time to settle, without the disturbance, sets when it starts and the end time
  const ts = measures(withRef(setup, ref))!.settling;
  let T = 0;
  // digital control: the sampling period, shorter until the reference design settles well with the delay
  for (let div = 20; kind === 'digital' && div <= 320; div *= 2) {
    T = sig2(ts / div);
    setup.sample = { on: true, T, design: 'continuous', delay: true, quant: 0 };
    const md = measures(withRef(setup, ref))!;
    if (md.settling < 1.3 * ts && md.overshoot < 5) break;
  }
  const t0 = sig2Up(2 * ts);
  setup.dist = { kind: 'step', amp: d, t0, freq: 1, ch: 0 };
  setup.tEnd = 2 * t0;
  return {
    kind,
    n,
    setup,
    reference: withRef(setup, ref),
    goal: (kind === 'digital' ? TEXT_DIGITAL : TEXT_SERVO).goal,
    vars: { r, d, t0, T },
    require: kind === 'digital' ? ['integral', 'sampled'] : ['integral'],
    specs: [],
    nonlinear: false,
  };
}

/** The integral servo of the DC motor */
export const SERVO_TASK: TaskKindDef = {
  ...TEXT_SERVO,
  seed: 1,
  specs: ['overshoot', 'settling', 'umax', 'error'],
  make: (n, rnd) => motorTask('servo', n, rnd),
};
/** The digital control of the DC motor */
export const DIGITAL_TASK: TaskKindDef = {
  ...TEXT_DIGITAL,
  seed: 4,
  specs: ['overshoot', 'settling', 'umax', 'error'],
  make: (n, rnd) => motorTask('digital', n, rnd),
};
