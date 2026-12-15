// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Design tasks: what a task is, and the parts every kind of task uses =================
   A task is a kind and a number: the number seeds the parameters of the plant and the conditions (reference,
   disturbance, initial state, noise, sampling), so that each student can be given a task of their own and the same
   number always gives the same task. Each task has a reference design (a state feedback by pole placement or LQR,
   possibly with an observer or sampled) whose response, with some slack, sets the specifications: every task can be
   met. Grading runs the settings as the page does (runSettings) and checks
     - that the plant and the conditions of the task are unchanged,
     - the structure the task asks for (an integral servo, an observer, digital control),
     - each specification, on the response shown (and on the model before linearization when the task says so).
   The kinds:
     servo     DC motor, its angular velocity following a step reference, a step disturbance (Chapter 8)
     observer  mass-spring-damper, only the position measured with noise, back to 0 from x(0) (Chapters 9, 10)
     pendulum  cart inverted pendulum, the cart moved to a position, also on the nonlinear model (Chapters 8, 11)
     digital   the task servo with sampling and a delay of one sample (Chapter 13)
   A kind of task is a file of its own (104–106: its name, its goal, the seed of its numbers, the quantities its
   specifications bound, and how a task is made from its number), one entry of TASKS (107-task.ts) and of TASK_KINDS
   (059-kinds.ts); the tasks are graded by 108-task-grade.ts. */
import { type Settings, defaultSettings } from './060-state.ts';
import type { TaskKind } from './059-kinds.ts';
import type { Response } from './070-response.ts';
import { type ServoResponse, servoMeasures } from './097-servo.ts';
import { runSettings } from './100-run.ts';

/** The kinds of task (without 'none') */
export type TaskType = Exclude<TaskKind, 'none'>;
/** The quantities a specification bounds from above */
export type SpecKey = 'overshoot' | 'settling' | 'umax' | 'error' | 'theta' | 'settle5';
/** A requirement of structure: what the settings must be */
export type Requirement = 'integral' | 'statefb' | 'observer' | 'sampled' | 'trackX';

/** A task: its kind and number, the settings it starts from and its reference design, its goal, what it requires */
export interface TaskDef {
  kind: TaskType;
  n: number;
  /** the settings the task starts from (the plant and the conditions); the fields of fixed may not be changed */
  setup: Settings;
  /** the reference design: the settings that meet the task */
  reference: Settings;
  /** the text of the goal (English, translated with T) and its values */
  goal: string;
  vars: Record<string, string | number>;
  require: Requirement[];
  specs: { key: SpecKey; limit: number }[];
  /** whether the specifications are checked on the model before linearization too */
  nonlinear: boolean;
}
/** A kind of task: its name and goal (English, translated with T; the goal with the {values} of each task), the seed
 *  of its numbers, the quantities its specifications bound, and how a task is made from its number and its
 *  pseudo-random sequence (the specifications are set from its reference design, specsOf, 107-task.ts) */
export interface TaskKindDef {
  name: string;
  goal: string;
  seed: number;
  specs: SpecKey[];
  make: (n: number, rnd: () => number) => TaskDef;
}

/** A pseudo-random sequence in [0, 1) from a seed (mulberry32) */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** x with 2 significant digits */
export const sig2 = (x: number): number => Number(x.toPrecision(2));
/** The smallest number of 2 significant digits not below x (x > 0) */
export function sig2Up(x: number): number {
  if (!(x > 0) || !Number.isFinite(x)) return x;
  const e = 10 ** (Math.floor(Math.log10(x)) - 1);
  return Number((Math.ceil(x / e - 1e-9) * e).toPrecision(12));
}
export const vec = (v: number[]) => `[${v.map(x => sig2(x)).join(' ')}]`;
export const poles = (v: number[]) => v.map(x => String(sig2(x))).join(', ');

/** The measures of the response for the specifications (NaN where one cannot be measured) */
export function measure(res: Response, st: Settings): Record<SpecKey, number> {
  const until = st.dist.kind !== 'none' ? st.dist.t0 : Infinity,
    r = (res as Partial<ServoResponse>).r ?? res.t.map(() => st.amp),
    m = res.y.length > 1 ? servoMeasures({ ...res, r } as ServoResponse, 0, until) : null,
    y = res.y.map(v => v[0]),
    x0 = Math.abs(y[0]);
  let last = -1;
  y.forEach((v, k) => (Math.abs(v) > 0.05 * x0 ? (last = k) : 0));
  const ok = (x: number | undefined) => (x !== undefined && Number.isFinite(x) ? x : NaN);
  return {
    overshoot: ok(m?.overshoot),
    settling: ok(m?.settling),
    umax: res.u.length ? Math.max(...res.u.map(u => Math.abs(u[0]))) : NaN,
    error: y.length ? Math.abs(r.at(-1)! - y.at(-1)!) : NaN,
    theta: res.y[0]?.length > 1 ? Math.max(...res.y.map(v => Math.abs(v[1]))) : NaN,
    settle5: last < 0 ? 0 : last >= y.length - 2 ? NaN : res.t[last + 1],
  };
}

/** The settings a task starts from: a model with the parameters of the task, the outputs and inputs plotted */
export function base(model: Settings['model'], params: Record<string, number>): Settings {
  const st = defaultSettings();
  st.model = model;
  st.params[model] = { ...st.params[model], ...params };
  st.plot = { x: false, y: true, u: true };
  return st;
}
/** The settings of a design: the setup of a task with the settings of the design */
export const withRef = (st: Settings, ref: Partial<Settings>): Settings => ({ ...structuredClone(st), ...ref });
/** The measures of the response of settings (of the nonlinear model with nl) */
export function measures(st: Settings, nl = false): Record<SpecKey, number> | null {
  const sim = runSettings(st).sim,
    res = nl ? sim?.nonlinear : sim?.response;
  return res ? measure(res, st) : null;
}
