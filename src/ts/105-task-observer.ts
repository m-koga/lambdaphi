// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Design task on the mass-spring-damper: state feedback with an observer =================
   Only the position measured, with noise; the mass brought back to 0 from x(0) (Chapters 9, 10). */
import type { Settings } from './060-state.ts';
import { base, measures, poles, sig2, sig2Up, type TaskDef, type TaskKindDef, vec, withRef } from './103-task-base.ts';

// T: the name and the goal of the kind
const TEXT_OBSERVER = {
  name: 'State feedback with an observer',
  goal: 'Bring the mass of the mass-spring-damper system from x(0) = {x0} m back to 0 by a state feedback. Only the position x is measured, with noise of standard deviation {sd} m: estimate the state by an observer starting from x̂(0) = 0.',
};

// a task on the mass-spring-damper: a state feedback with a full observer, only the position measured, with noise
function observerTask(n: number, rnd: () => number): TaskDef {
  const kind = 'observer';
  const p = { m: sig2(0.5 + 1.5 * rnd()), c: sig2(0.1 + 0.5 * rnd()), k: sig2(1 + 3 * rnd()) },
    x0 = [0.5, 1, 2][Math.floor(3 * rnd())],
    s = sig2(1 + 2 * rnd()),
    sd = sig2(0.005 * x0),
    setup = base('msd', p);
  setup.input = 'none';
  setup.x0 = vec([x0, 0]);
  setup.noise = sd;
  setup.tEnd = sig2Up(20 / s);
  const ref: Partial<Settings> = {
    control: 'statefb',
    gainBy: 'poles',
    poles: poles([-s, -1.5 * s]),
    observer: 'full',
    obsPoles: poles([-3 * s, -4 * s]),
  };
  setup.tEnd = sig2Up(3 * measures(withRef(setup, ref))!.settle5);
  return {
    kind,
    n,
    setup,
    reference: withRef(setup, ref),
    goal: TEXT_OBSERVER.goal,
    vars: { x0, sd },
    require: ['statefb', 'observer'],
    specs: [],
    nonlinear: false,
  };
}

/** The state feedback with an observer of the mass-spring-damper */
export const OBSERVER_TASK: TaskKindDef = {
  ...TEXT_OBSERVER,
  seed: 2,
  specs: ['settle5', 'umax'],
  make: observerTask,
};
