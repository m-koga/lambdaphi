// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The results of a run: what the views show =================
   Computed from the run of the settings (100-run.ts) below the page, so that update() (440-update.ts) only draws
   them, and the tests and the console read them (lastResult): the eigenvalues, the poles of the closed loop, of the
   observer, of the whole loop and of the sampled loop, the optimal regulator, the largest inputs, the measures of a
   servo, and the responses the time plot compares. */
import { type Complex, eig, type Mat } from './030-matrix.ts';
import { traitsOf } from './059-kinds.ts';
import type { Settings, System } from './060-state.ts';
import { eigenvalues, type Response } from './070-response.ts';
import { lqrCost, returnDifference } from './093-lqr.ts';
import { maxInput } from './095-feedback.ts';
import { type Observer, observerPoles } from './096-observer.ts';
import {
  servoLoop,
  type Servo,
  type ServoMeasures,
  servoMeasures,
  servoPoles,
  type ServoResponse,
} from './097-servo.ts';
import { loopMatrix } from './098-observer-loop.ts';
import { type Digital, type DigitalResponse, digitalPoles } from './099-digital.ts';
import type { Run } from './100-run.ts';

/** What the panel shows of an optimal regulator: the solution P of the Riccati equation, the least cost for the
 *  initial state, and for one input the smallest return difference with the ω where it is least */
export interface LqrInfo {
  P: Mat;
  J: number;
  rd: { min: number; w: number } | null;
}
/** The results of a run with no error: the system (the model of the design) and the plant simulated, the eigenvalues
 *  of A; with a control, its gain K, the controller (servo), the closed loop of a state feedback and the poles of the
 *  closed loop (with the integrator: of the augmented system); the response shown and that of the model before
 *  linearization; the largest |u| of each input in each; the measures of the output followed by a servo in each, and
 *  the final values of the other outputs followed; the weights of the inputs of a placement for several inputs; the
 *  observer and the poles of the whole loop; the digital control and the poles of its loop (with a plant of its own
 *  too); and what the time plot shows with the response: the reference of a servo, the sampling instants and the
 *  response with the continuous-time controller */
export interface Result {
  sys: System;
  plant: System;
  eigs: Complex[];
  K: Mat | null;
  servo: Servo | null;
  closed: System | null;
  closedEigs: Complex[] | null;
  response: Response;
  nonlinear: Response | null;
  maxU: number[];
  nlMaxU: number[] | null;
  measures: ServoMeasures | null;
  nlMeasures: ServoMeasures | null;
  others: { name: string; v: number; nl: number | null }[] | null;
  g: number[] | null;
  obs: Observer | null;
  obsEigs: Complex[] | null;
  loopEigs: Complex[] | null;
  lqr: LqrInfo | null;
  dig: Digital | null;
  dPoles: Complex[] | null;
  dPlant: Complex[] | null;
  time: { servo: ServoResponse | null; ks: number[] | null; continuous: Response | null };
}

// the optimal regulator: its P, the least cost from x(0) (with z(0) = 0 for the integrator), the return difference
function lqrInfoOf(run: Run, sys: System, x0: number[]): LqrInfo | null {
  const { fb } = run,
    { dig, servo } = run.sim!;
  if (dig?.lqr)
    return { P: dig.lqr.P, J: lqrCost(dig.lqr.P, traitsOf(dig.mode).integrator ? [...x0, 0] : x0), rd: null };
  if (dig || !fb?.lqr || !servo) return null;
  const design = servo.K ? servoLoop(sys, servo as typeof servo & { K: Mat }).design : sys,
    xs = traitsOf(servo.mode).integrator ? [...x0, ...servo.tracks.map(() => 0)] : x0;
  return {
    P: fb.lqr.P,
    J: lqrCost(fb.lqr.P, xs),
    rd: sys.m === 1 ? returnDifference(design.A, design.B, fb.lqr.K) : null,
  };
}
// a servo of several outputs: the final values of the outputs followed but the one the reference goes to
function othersOf(sys: System, act: Servo, response: Response, nonlinear: Response | null) {
  if (act.tracks.length < 2) return null;
  return act.tracks
    .filter(i => i !== act.track)
    .map(i => ({
      name: sys.outputs[i],
      v: response.y.at(-1)![i],
      nl: nonlinear && nonlinear.y.length ? nonlinear.y.at(-1)![i] : null,
    }));
}

/** The results of the run of the settings st, or null when they have an error */
export function resultOf(run: Run, st: Settings): Result | null {
  const { plant, sys, x0, sim } = run;
  if (!sys || !x0 || !sim) return null;
  const { servo, K, closed, obs, dig, response, nonlinear, measures, act, actServo, until, joined } = sim,
    dPoles = dig && (dig.K || dig.L) ? digitalPoles(dig) : null;
  return {
    sys,
    lqr: lqrInfoOf(run, sys, x0),
    plant: plant!,
    eigs: eigenvalues(sys),
    K,
    servo,
    closed,
    closedEigs: servo ? servoPoles(sys, servo) : null,
    obs,
    obsEigs: obs ? observerPoles(obs) : null,
    loopEigs: obs && servo && K ? eig(loopMatrix(sys, servo, obs)) : null,
    response,
    nonlinear,
    maxU: maxInput(response),
    nlMaxU: nonlinear ? maxInput(nonlinear) : null,
    measures,
    nlMeasures: actServo && act && nonlinear ? servoMeasures(nonlinear as ServoResponse, act.track, until) : null,
    others: actServo && act ? othersOf(sys, act, response, nonlinear) : null,
    g: !dig ? (run.fb?.g ?? null) : null,
    dig,
    dPoles,
    dPlant: dig && dPoles && plant !== sys ? digitalPoles(dig, plant!) : null,
    time: {
      servo: joined || dig ? (response as ServoResponse) : null,
      ks: dig ? (response as DigitalResponse).ks : null,
      continuous: dig && st.sample.design === 'continuous' && (servo || obs) ? sim.contResponse : null,
    },
  };
}
