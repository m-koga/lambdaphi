// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Design task on the cart inverted pendulum: an integral servo =================
   The cart moved to a position, the pendulum kept upright, also on the model before linearization (Chapters 8, 11). */
import { base, measures, sig2, sig2Up, type TaskDef, type TaskKindDef, withRef } from './103-task-base.ts';
import type { Settings } from './060-state.ts';

// T: the name and the goal of the kind
const TEXT_PENDULUM = {
  name: 'Cart inverted pendulum (integral servo)',
  goal: 'Move the cart of the inverted pendulum to the position x = {r} m by an integral servo system, keeping the pendulum upright. The specifications must also be met by the model before linearization.',
};

// a task on the cart inverted pendulum: the cart moved to a position by an integral servo (also before linearization)
function pendulumTask(n: number, rnd: () => number): TaskDef {
  const kind = 'pendulum';
  const p = { M: sig2(0.5 + 1.5 * rnd()), m: sig2(0.05 + 0.25 * rnd()), l: sig2(0.3 + 0.7 * rnd()) },
    r = [0.2, 0.5, 1][Math.floor(3 * rnd())],
    setup = base('pendulum', p);
  setup.input = 'step';
  setup.amp = r;
  setup.track = 0;
  setup.compare = true;
  setup.tEnd = 20;
  const ref: Partial<Settings> = { control: 'integral', gainBy: 'lqr', Q: '[1 10 0 0 10]', R: '[0.1]' };
  setup.tEnd = sig2Up(2.5 * measures(withRef(setup, ref))!.settling);
  return {
    kind,
    n,
    setup,
    reference: withRef(setup, ref),
    goal: TEXT_PENDULUM.goal,
    vars: { r },
    require: ['integral', 'trackX'],
    specs: [],
    nonlinear: true,
  };
}

/** The integral servo of the cart inverted pendulum */
export const PENDULUM_TASK: TaskKindDef = {
  ...TEXT_PENDULUM,
  seed: 3,
  specs: ['overshoot', 'settling', 'theta', 'umax', 'error'],
  make: pendulumTask,
};
