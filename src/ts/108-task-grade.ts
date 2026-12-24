// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Grading a design task =================
   Grading runs the settings as the page does (runSettings) and checks
     - that the plant and the conditions of the task are unchanged,
     - the structure the task asks for (an integral servo, an observer, digital control),
     - each specification, on the response shown (and on the model before linearization when the task says so). */
import type { Settings } from './060-state.ts';
import { runSettings } from './100-run.ts';
import { measure, type Requirement, type TaskSpecKey, type TaskDef } from './103-task-base.ts';
import { taskOf } from './107-task.ts';

// T: the labels
const SPEC_LABELS: Record<TaskSpecKey, string> = {
  overshoot: 'Overshoot (%)',
  settling: 'Settling time (2 %) (s)',
  umax: 'Largest |u|',
  error: 'Error |r − y| at the end',
  theta: 'Largest |θ| (rad)',
  settle5: 'Time until |x| stays within 5 % of x(0) (s)',
};
// T: the labels
const REQUIREMENT_LABELS: Record<Requirement, string> = {
  integral: 'An integral servo system (Control: “Servo: integrator”)',
  statefb: 'A state feedback (Control: “State feedback u = −Kx + v”)',
  observer: 'An observer (of full or reduced order)',
  sampled: 'Digital control (sampled)',
  trackX: 'The output followed is the position x of the cart',
};
const REQUIRED: Record<Requirement, (st: Settings) => boolean> = {
  integral: st => st.control === 'integral',
  statefb: st => st.control === 'statefb',
  observer: st => st.observer !== 'none',
  sampled: st => st.sample.on,
  trackX: st => st.track === 0,
};

/** A specification checked: its label, the value measured, its limit */
export interface Check {
  label: string;
  value: number;
  limit: number;
  ok: boolean;
  /** measured on the model before linearization */
  nl: boolean;
}
interface Grade {
  def: TaskDef;
  /** whether the plant and the conditions of the task are unchanged */
  fixed: boolean;
  require: { label: string; ok: boolean }[];
  checks: Check[];
  passed: boolean;
}

/** Whether the settings keep the plant and the conditions of a task */
function keepsTask(st: Settings, def: TaskDef): boolean {
  const s = def.setup,
    same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b),
    p = st.params[s.model] ?? {};
  return (
    st.model === s.model &&
    Object.entries(s.params[s.model]).every(([k, v]) => p[k] === v) &&
    st.x0 === s.x0 &&
    st.input === s.input &&
    (s.input === 'none' || st.amp === s.amp) &&
    st.ch === s.ch &&
    st.tEnd === s.tEnd &&
    same(st.dist, s.dist) &&
    !st.mismatch &&
    st.noise === s.noise &&
    (def.kind !== 'observer' || !st.xhat0.trim() || /^[\s[\]0,;.]*$/.test(st.xhat0)) &&
    (def.kind === 'digital'
      ? st.sample.on && st.sample.T === s.sample.T && st.sample.delay && st.sample.quant === 0
      : !st.sample.on)
  );
}

/** Grades the settings against their task (null without a task) */
export function gradeTask(st: Settings): Grade | null {
  if (st.task.kind === 'none') return null;
  const def = taskOf(st.task.kind, st.task.n),
    fixed = keepsTask(st, def),
    require = def.require.map(r => ({ label: REQUIREMENT_LABELS[r], ok: REQUIRED[r](st) })),
    // the model before linearization is simulated as well when the task checks it
    run = runSettings(def.nonlinear ? { ...st, compare: true } : st),
    lin = run.sim ? measure(run.sim.response, st) : null,
    nl = def.nonlinear && run.sim?.nonlinear ? measure(run.sim.nonlinear, st) : null,
    check = (m: Record<TaskSpecKey, number> | null, isNl: boolean) =>
      def.specs.map(({ key, limit }) => {
        const value = m ? m[key] : NaN;
        return { label: SPEC_LABELS[key], value, limit, ok: value <= limit, nl: isNl };
      }),
    checks = [...check(lin, false), ...(def.nonlinear ? check(nl, true) : [])];
  return { def, fixed, require, checks, passed: fixed && require.every(r => r.ok) && checks.every(c => c.ok) };
}
