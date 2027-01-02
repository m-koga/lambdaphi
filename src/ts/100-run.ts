// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The settings run: the system, its controller and its response =================
   What update() draws, computed from the settings alone (no page): the system of the design and the plant simulated,
   the controller (continuous or digital) and the observer with the errors of their texts, and the response with the
   path that fits the settings:
     digital control           the sampled loop (Chapters 12, 13)
     an observer or noise      the simulation with the estimate (Chapters 9, 10)
     a servo, a disturbance or a plant of its own   the joined simulation (Chapter 8)
     otherwise                 the response of Chapters 1–7
   The design tasks grade with it, so that a task is graded by the very response the page shows. */
import type { Mat } from './030-matrix.ts';
import { asError } from './040-parser.ts';
import { modelOf } from './050-models.ts';
import { traitsOf } from './059-kinds.ts';
import { type Errors, type Settings, type System } from './060-state.ts';
import { initialState, systemOf } from './062-system-of.ts';
import { type Response, simulate, simulateNonlinear, STEPS } from './070-response.ts';
import { stepAt } from './090-analysis.ts';
import { closedLoop, simulateLoop } from './095-feedback.ts';
import { initialEstimate, type Observer, observerOf } from './096-observer.ts';
import {
  makeServo,
  type Servo,
  type ServoMeasures,
  servoLoop,
  servoMeasures,
  servoOf,
  type ServoResponse,
  simulateServo,
} from './097-servo.ts';
import { simulateObserver } from './098-observer-loop.ts';
import { type Digital, digitalOf, simulateDigital } from './099-digital.ts';

/** The run of the settings: always the errors and what could be computed; the response when nothing is in error */
export interface Run {
  errors: Errors;
  sys: System | null;
  x0: number[] | null;
  fb: ReturnType<typeof servoOf>;
  dg: ReturnType<typeof digitalOf>;
  ob: ReturnType<typeof observerOf>;
  xh0: number[] | null;
  plant: System | null;
  sim: {
    servo: Servo | null;
    K: Servo['K'];
    isServo: boolean;
    closed: System | null;
    obs: Observer | null;
    withObs: boolean;
    joined: boolean;
    /** the response with the continuous-time controller (the one shown, without digital control) */
    contResponse: Response;
    contNl: Response | null;
    dig: Digital | null;
    response: Response;
    nonlinear: Response | null;
    /** the controller acting (the digital one when sampled), whether it is a servo, and its measures before a
     *  disturbance (until: its start) */
    act: Servo | null;
    actServo: boolean;
    until: number;
    measures: ServoMeasures | null;
  } | null;
}

// the parts of the run: the system, the initial state, the controller, the digital controller, the observer and its
// initial estimate, and the plant simulated, with the errors of their texts (no response yet)
function partsOf(st: Settings): Run {
  const { sys, errors } = systemOf(st);
  let x0: number[] | null = null;
  if (sys)
    try {
      x0 = initialState(sys.n, st);
    } catch (e) {
      (errors as Errors).x0 = asError(e);
    }
  const fb = sys ? servoOf(sys, st) : null;
  if (fb) Object.assign(errors, fb.errors);
  // digital control (Chapters 12, 13): its errors replace those of the continuous design when it designs itself
  const dg = sys ? digitalOf(sys, st) : null;
  if (dg && st.sample.design === 'discrete') {
    for (const k of ['poles', 'K', 'Q', 'R'] as const) delete (errors as Errors)[k];
  }
  if (dg) Object.assign(errors, dg.errors);
  // the observer, designed with the model, and its initial estimate
  const ob = sys ? observerOf(sys, st) : null;
  if (ob && !(dg && st.sample.design === 'discrete')) Object.assign(errors, ob.errors);
  let xh0: number[] | null = null;
  if (sys && ob?.obs)
    try {
      xh0 = initialEstimate(sys.n, st);
    } catch (e) {
      (errors as Errors).xhat0 = asError(e);
    }
  // the plant simulated: the model, or the same model with parameters of its own
  let plant = sys;
  if (sys && st.mismatch && modelOf(st.model)) {
    const p = systemOf({ ...st, params: st.plantParams });
    if (p.sys) plant = p.sys;
    else if (p.errors.param) (errors as Errors).plant = p.errors.param;
  }
  return { errors, sys, x0, fb, dg, ob, xh0, plant, sim: null };
}
// the response of the output followed at any time (stepAt), when the loop is linear and starts at rest with a step of
// the reference (linear: no sampling, noise, observer or limit of u): that of servoLoop with the plant simulated, used
// only where it agrees with the points of the response before the time until (so that no path of the simulation is
// taken for another)
function exactAt(
  plant: System,
  act: Servo | null,
  res: Response,
  st: Settings,
  x0: number[],
  until: number,
  linear: boolean,
) {
  if (!linear || st.input !== 'step' || x0.some(v => v !== 0) || !act?.K || !traitsOf(act.mode).servo) return undefined;
  const loop = servoLoop(plant, act as Servo & { K: Mat }),
    i = act.track,
    j = Math.max(0, act.tracks.indexOf(act.track));
  if (i >= loop.C.length || j >= (loop.B[0]?.length ?? 0)) return undefined;
  const step = stepAt(loop, i, j),
    at = (t: number) => {
      const v = step(t);
      return { y: st.amp * v.y, dy: st.amp * v.dy };
    },
    before = res.t.filter(t => t < until - 1e-12),
    scale = Math.max(1e-300, ...res.y.slice(0, before.length).map(v => Math.abs(v[i])));
  for (let k = 0; k < before.length; k += 25)
    if (!(Math.abs(at(res.t[k]).y - res.y[k][i]) <= 1e-8 * scale)) return undefined;
  return at;
}

// the response of the parts, with the path that fits the settings, and the controller acting with its measures
function simulationOf(run: Run, st: Settings): NonNullable<Run['sim']> {
  const { sys, x0, fb, dg, ob, xh0, plant } = run as Run & { sys: System; x0: number[]; plant: System };
  const input = { kind: st.input, amp: st.amp, freq: st.freq, ch: st.ch },
    servo = fb?.servo ?? null,
    K = servo?.K ?? null,
    isServo = !!servo && traitsOf(servo.mode).servo,
    closed = K && !isServo ? closedLoop(sys, K) : null,
    withNl = st.compare && !!plant.nonlinear,
    obs = ob?.obs && xh0 ? ob.obs : null,
    // with an observer or noise: the simulation with the estimate (Chapters 9, 10); for a servo, a disturbance or a
    // plant of its own: the joined simulation (Chapter 8); else that of Chapters 1–7
    withObs = !!obs || st.noise > 0,
    // the saturation of the input (each |u_i| at most sat), simulated step by step (the joined simulation)
    sat = st.sat.on ? st.sat.max : Infinity,
    joined = withObs || isServo || st.dist.kind !== 'none' || plant !== sys || Number.isFinite(sat),
    contResponse: Response = withObs
      ? simulateObserver(plant, servo, obs, x0, xh0 ?? x0, input, st.dist, st.noise, st.tEnd, STEPS, false, sat)
      : joined
        ? simulateServo(plant, servo, x0, input, st.dist, st.tEnd, STEPS, false, sat)
        : K
          ? simulateLoop(sys, K, x0, input, st.tEnd)
          : simulate(sys, x0, input, st.tEnd),
    contNl: Response | null = !withNl
      ? null
      : withObs
        ? simulateObserver(plant, servo, obs, x0, xh0 ?? x0, input, st.dist, st.noise, st.tEnd, STEPS, true, sat)
        : joined
          ? simulateServo(plant, servo, x0, input, st.dist, st.tEnd, STEPS, true, sat)
          : K
            ? simulateLoop(sys, K, x0, input, st.tEnd, true)
            : simulateNonlinear(sys, sys.nonlinear!, x0, input, st.tEnd),
    dig = dg?.dig ?? null,
    zeros = new Array<number>(sys.n).fill(0),
    // digital control: the sampled loop; the response of the continuous-time control drawn beside it
    response: Response = dig
      ? simulateDigital(plant, dig, x0, xh0 ?? zeros, input, st.dist, st.noise, st.tEnd, false, sat)
      : contResponse,
    nonlinear: Response | null =
      dig && withNl
        ? simulateDigital(plant, dig, x0, xh0 ?? zeros, input, st.dist, st.noise, st.tEnd, true, sat)
        : dig
          ? null
          : contNl,
    // the controller acting: the digital one when sampled
    act: Servo | null = dig
      ? dig.K
        ? makeServo(
            dig.mode,
            dig.K,
            [dig.track],
            0,
            dig.N !== null ? [[dig.N]] : null,
            dig.kz !== null ? [[dig.kz]] : null,
          )
        : null
      : servo,
    actServo = !!act && traitsOf(act.mode).servo,
    // the measures of a servo: before a disturbance starts, if it does within the time shown
    until = st.dist.kind !== 'none' ? st.dist.t0 : Infinity,
    exact = exactAt(plant, act, response, st, x0, until, !dig && !withObs && !Number.isFinite(sat)),
    measures = actServo ? servoMeasures(response as ServoResponse, act!.track, until, exact) : null;
  return {
    servo,
    K,
    isServo,
    closed,
    obs,
    withObs,
    joined,
    contResponse,
    contNl,
    dig,
    response,
    nonlinear,
    act,
    actServo,
    until,
    measures,
  };
}

export function runSettings(st: Settings): Run {
  const run = partsOf(st),
    { sys, x0, plant, dg } = run;
  if (!sys || !x0 || !plant || (dg && !dg.dig)) return run;
  run.sim = simulationOf(run, st);
  return run;
}
