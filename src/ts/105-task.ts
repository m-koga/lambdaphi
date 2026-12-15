// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Design tasks and their grading =================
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
     digital   the task servo with sampling and a delay of one sample (Chapter 13) */
import { type Settings, defaultSettings, type TaskKind } from './060-state.ts';
import type { Response } from './070-response.ts';
import { type ServoResponse, servoMeasures } from './097-servo.ts';
import { type Run, runSettings } from './100-run.ts';

export type TaskType = Exclude<TaskKind, 'none'>;
/** The names of the kinds of task */
// T: the names
export const TASK_NAMES: Record<TaskType, string> = {
  servo: 'Integral servo of a DC motor',
  observer: 'State feedback with an observer',
  pendulum: 'Cart inverted pendulum (integral servo)',
  digital: 'Digital control of a DC motor',
};
/** The quantities a specification bounds from above */
export type SpecKey = 'overshoot' | 'settling' | 'umax' | 'error' | 'theta' | 'settle5';
// T: the labels
export const SPEC_LABELS: Record<SpecKey, string> = {
  overshoot: 'Overshoot (%)',
  settling: 'Settling time (2 %) (s)',
  umax: 'Largest |u|',
  error: 'Error |r − y| at the end',
  theta: 'Largest |θ| (rad)',
  settle5: 'Time until |x| stays within 5 % of x(0) (s)',
};
/** A requirement of structure: what the settings must be */
export type Requirement = 'integral' | 'statefb' | 'observer' | 'sampled' | 'trackX';
// T: the labels
export const REQUIREMENT_LABELS: Record<Requirement, string> = {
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

/** The goals of the kinds of task, with the values of each task */
// T: the goals
const GOALS: Record<TaskType, string> = {
  servo:
    'Make the angular velocity ω of the DC motor follow the step reference r = {r} rad/s, and reject the step disturbance d = {d} V added to the voltage from t = {t0} s. Overshoot and settling time are measured before the disturbance starts.',
  digital:
    'Make the angular velocity ω of the DC motor follow the step reference r = {r} rad/s by a digital controller with the sampling period T = {T} s and a delay of one sample, and reject the step disturbance d = {d} V added to the voltage from t = {t0} s. Overshoot and settling time are measured before the disturbance starts.',
  observer:
    'Bring the mass of the mass-spring-damper system from x(0) = {x0} m back to 0 by a state feedback. Only the position x is measured, with noise of standard deviation {sd} m: estimate the state by an observer starting from x̂(0) = 0.',
  pendulum:
    'Move the cart of the inverted pendulum to the position x = {r} m by an integral servo system, keeping the pendulum upright. The specifications must also be met by the model before linearization.',
};
/** A pseudo-random sequence in [0, 1) from a seed (mulberry32) */
function random(seed: number): () => number {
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
const vec = (v: number[]) => `[${v.map(x => sig2(x)).join(' ')}]`;
const poles = (v: number[]) => v.map(x => String(sig2(x))).join(', ');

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

function base(model: Settings['model'], params: Record<string, number>): Settings {
  const st = defaultSettings();
  st.model = model;
  st.params[model] = { ...st.params[model], ...params };
  st.plot = { x: false, y: true, u: true };
  return st;
}
const withRef = (st: Settings, ref: Partial<Settings>): Settings => ({ ...structuredClone(st), ...ref });
const runOf = (st: Settings): Run => runSettings(st);
/** The measures of the response of settings (of the nonlinear model with nl) */
function measures(st: Settings, nl = false): Record<SpecKey, number> | null {
  const sim = runOf(st).sim,
    res = nl ? sim?.nonlinear : sim?.response;
  return res ? measure(res, st) : null;
}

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

const cache = new Map<string, TaskDef>();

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
    goal: GOALS[kind],
    vars: { r, d, t0, T },
    require: kind === 'digital' ? ['integral', 'sampled'] : ['integral'],
    specs: [],
    nonlinear: false,
  };
}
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
    goal: GOALS.observer,
    vars: { x0, sd },
    require: ['statefb', 'observer'],
    specs: [],
    nonlinear: false,
  };
}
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
    goal: GOALS.pendulum,
    vars: { r },
    require: ['integral', 'trackX'],
    specs: [],
    nonlinear: true,
  };
}
/** The kinds of task: the seed of their numbers, the quantities their specifications bound, and how a task is made
 *  from its number (a new kind is a new entry here, in TASK_NAMES and GOALS, and in TASK_KINDS of 060-state.ts) */
export const TASKS: Record<
  TaskType,
  { seed: number; specs: SpecKey[]; make: (n: number, rnd: () => number) => TaskDef }
> = {
  servo: { seed: 1, specs: ['overshoot', 'settling', 'umax', 'error'], make: (n, rnd) => motorTask('servo', n, rnd) },
  observer: { seed: 2, specs: ['settle5', 'umax'], make: observerTask },
  pendulum: { seed: 3, specs: ['overshoot', 'settling', 'theta', 'umax', 'error'], make: pendulumTask },
  digital: {
    seed: 4,
    specs: ['overshoot', 'settling', 'umax', 'error'],
    make: (n, rnd) => motorTask('digital', n, rnd),
  },
};
// the specifications of a task: the performance of its reference design with some slack
function specsOf(def: TaskDef): TaskDef['specs'] {
  const m = measures(def.reference)!,
    nl = def.nonlinear ? measures(def.reference, true)! : null,
    worst = (k: SpecKey) => Math.max(m[k], nl ? nl[k] : -Infinity);
  return TASKS[def.kind].specs.map(k => ({
    key: k,
    limit:
      k === 'overshoot'
        ? sig2Up(Math.max(1.2 * worst(k) + 2, 5))
        : k === 'error'
          ? sig2(0.01 * Math.abs(def.setup.amp))
          : sig2Up((k === 'umax' ? 1.25 : 1.3) * worst(k)),
  }));
}
/** The task of a kind and a number (1, 2, …) */
export function taskOf(kind: TaskType, n: number): TaskDef {
  const key = `${kind}:${n}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const def = TASKS[kind].make(n, random(TASKS[kind].seed * 100003 + n * 7919));
  def.specs = specsOf(def);
  cache.set(key, def);
  return def;
}

/** The settings of a task to start from: the plant and the conditions, no control */
export function startTask(kind: TaskType, n: number): Settings {
  const st = structuredClone(taskOf(kind, n).setup);
  st.task = { kind, n };
  return st;
}
/** The settings of the reference design of a task */
export function referenceDesign(kind: TaskType, n: number): Settings {
  const st = structuredClone(taskOf(kind, n).reference);
  st.task = { kind, n };
  return st;
}

export interface Check {
  label: string;
  value: number;
  limit: number;
  ok: boolean;
  /** measured on the model before linearization */
  nl: boolean;
}
export interface Grade {
  def: TaskDef;
  /** whether the plant and the conditions of the task are unchanged */
  fixed: boolean;
  require: { label: string; ok: boolean }[];
  checks: Check[];
  passed: boolean;
}

/** Whether the settings keep the plant and the conditions of a task */
export function keepsTask(st: Settings, def: TaskDef): boolean {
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
    run = runOf(def.nonlinear ? { ...st, compare: true } : st),
    lin = run.sim ? measure(run.sim.response, st) : null,
    nl = def.nonlinear && run.sim?.nonlinear ? measure(run.sim.nonlinear, st) : null,
    check = (m: Record<SpecKey, number> | null, isNl: boolean) =>
      def.specs.map(({ key, limit }) => {
        const value = m ? m[key] : NaN;
        return { label: SPEC_LABELS[key], value, limit, ok: value <= limit, nl: isNl };
      }),
    checks = [...check(lin, false), ...(def.nonlinear ? check(nl, true) : [])];
  return { def, fixed, require, checks, passed: fixed && require.every(r => r.ok) && checks.every(c => c.ok) };
}
