// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Design tasks: the kinds, and a task made from its kind and number =================
   A task is a kind and a number: the number seeds the parameters of the plant and the conditions (the kind's own
   file, 104–106), so that the same number always gives the same task; its specifications are the performance of its
   reference design with some slack, so that every task can be met. A new kind is a new entry of TASKS (and of
   TASK_KINDS, 059-kinds.ts). */
import { uniformOf } from './058-signals.ts';
import type { Settings } from './060-state.ts';
import {
  measures,
  sig2,
  sig2Up,
  type TaskSpecKey,
  type TaskDef,
  type TaskKindDef,
  type TaskType,
} from './103-task-base.ts';
import { DIGITAL_TASK, SERVO_TASK } from './104-task-motor.ts';
import { OBSERVER_TASK } from './105-task-observer.ts';
import { PENDULUM_TASK } from './106-task-pendulum.ts';

/** The kinds of task */
export const TASKS: Record<TaskType, TaskKindDef> = {
  servo: SERVO_TASK,
  observer: OBSERVER_TASK,
  pendulum: PENDULUM_TASK,
  digital: DIGITAL_TASK,
};
/** The names of the kinds of task (English, translated with T) */
export const TASK_NAMES = Object.fromEntries(Object.entries(TASKS).map(([k, t]) => [k, t.name])) as Record<
  TaskType,
  string
>;
const cache = new Map<string, TaskDef>();

// the specifications of a task: the performance of its reference design with some slack
function specsOf(def: TaskDef): TaskDef['specs'] {
  const m = measures(def.reference)!,
    nl = def.nonlinear ? measures(def.reference, true)! : null,
    worst = (k: TaskSpecKey) => Math.max(m[k], nl ? nl[k] : -Infinity);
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
  const def = TASKS[kind].make(n, uniformOf(TASKS[kind].seed * 100003 + n * 7919));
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
