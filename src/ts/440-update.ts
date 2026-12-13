// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= update(): from the settings to the views =================
   The system of the settings, its eigenvalues and its response, computed again after every change. The last results
   are kept in lastResult (the tests and the console read them). */
import { InputError } from './040-parser.ts';
import { type Errors, initialState, S, type System, systemOf } from './060-state.ts';
import { modelOf } from './050-models.ts';
import { eigenvalues, type Response, simulate, simulateNonlinear, STEPS } from './070-response.ts';
import { type Complex, eig, type Mat } from './030-matrix.ts';
import { lqrCost, returnDifference } from './093-lqr.ts';
import { closedLoop, maxInput, simulateLoop } from './095-feedback.ts';
import { type Digital, type DigitalResponse, digitalOf, digitalPoles, simulateDigital } from './099-digital.ts';
import {
  augmented,
  makeServo,
  type Servo,
  type ServoMeasures,
  servoMeasures,
  servoOf,
  servoPoles,
  type ServoResponse,
  simulateServo,
} from './097-servo.ts';
import {
  initialEstimate,
  loopMatrix,
  type Observer,
  observerOf,
  observerPoles,
  type ObserverResponse,
  simulateObserver,
} from './098-observer.ts';
import { T } from './020-i18n.ts';
import { fmt } from './080-scenario.ts';
import { $, esc } from './400-dom.ts';
import { setOnChange, showErrors } from './420-settings.ts';
import { clearViews, drawEigs, drawPhase, drawSystem, drawTime } from './430-views.ts';
import { setMotion } from './435-animation.ts';
import {
  drawCo,
  drawDigital,
  drawFeedback,
  drawObserver,
  drawServo,
  drawTf,
  type LqrInfo,
} from './438-analysis-views.ts';

/** The results of the last update (null when the settings have an error): the system (the model of the design) and
 *  the plant simulated, the eigenvalues of A; with a control, its gain K, the controller (servo), the closed loop of
 *  a state feedback and the poles of the closed loop (with the integrator: of the augmented system); the response
 *  shown and that of the model before linearization; the largest |u| of each input in the response; the measures
 *  of the output followed by a servo */
export let lastResult: {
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
  measures: ServoMeasures | null;
  obs: Observer | null;
  obsEigs: Complex[] | null;
  loopEigs: Complex[] | null;
  lqr: LqrInfo | null;
  dig: Digital | null;
  dPoles: Complex[] | null;
  dPlant: Complex[] | null;
} | null = null;

/** Computes everything again from S and draws it */
export function update() {
  const { sys, errors } = systemOf();
  let x0: number[] | null = null;
  if (sys)
    try {
      x0 = initialState(sys.n);
    } catch (e) {
      (errors as Errors).x0 = e instanceof InputError ? e : new InputError(String(e));
    }
  const fb = sys ? servoOf(sys, S) : null;
  if (fb) Object.assign(errors, fb.errors);
  // digital control (Chapters 12, 13): its errors replace those of the continuous design when it designs itself
  const dg = sys ? digitalOf(sys, S) : null;
  if (dg && S.sample.design === 'discrete') {
    for (const k of ['poles', 'K', 'Q', 'R'] as const) delete (errors as Errors)[k];
  }
  if (dg) Object.assign(errors, dg.errors);
  // the observer, designed with the model, and its initial estimate
  const ob = sys ? observerOf(sys, S) : null;
  if (ob && !(dg && S.sample.design === 'discrete')) Object.assign(errors, ob.errors);
  let xh0: number[] | null = null;
  if (sys && ob?.obs)
    try {
      xh0 = initialEstimate(sys.n, S);
    } catch (e) {
      (errors as Errors).xhat0 = e instanceof InputError ? e : new InputError(String(e));
    }
  // the plant simulated: the model, or the same model with parameters of its own
  let plant = sys;
  if (sys && S.mismatch && modelOf(S.model)) {
    const p = systemOf({ ...S, params: S.plantParams });
    if (p.sys) plant = p.sys;
    else if (p.errors.param) (errors as Errors).plant = p.errors.param;
  }
  showErrors(errors);
  $('fbPanel').hidden = !fb;
  $('obsPanel').hidden = !ob || !!dg;
  $('dtPanel').hidden = !dg;
  if (!sys || !x0 || (dg && !dg.dig)) {
    lastResult = null;
    clearViews();
    setMotion(S.model, {}, null);
    $('phasePanel').hidden = true;
    $('tfPanel').hidden = true;
    $('coPanel').hidden = true;
    return;
  }
  const input = { kind: S.input, amp: S.amp, freq: S.freq, ch: S.ch },
    eigs = eigenvalues(sys),
    servo = fb?.servo ?? null,
    K = servo?.K ?? null,
    isServo = servo?.mode === 'precomp' || servo?.mode === 'integral',
    closed = K && !isServo ? closedLoop(sys, K) : null,
    closedEigs = servo ? servoPoles(sys, servo) : null,
    withNl = S.compare && !!plant!.nonlinear,
    obs = ob?.obs && xh0 ? ob.obs : null,
    // with an observer or noise: the simulation with the estimate (Chapters 9, 10); for a servo, a disturbance or a
    // plant of its own: the joined simulation (Chapter 8); else that of Chapters 1–7
    withObs = !!obs || S.noise > 0,
    joined = withObs || isServo || S.dist.kind !== 'none' || plant !== sys,
    contResponse: Response = withObs
      ? simulateObserver(plant!, servo, obs, x0, xh0 ?? x0, input, S.dist, S.noise, S.tEnd)
      : joined
        ? simulateServo(plant!, servo, x0, input, S.dist, S.tEnd)
        : K
          ? simulateLoop(sys, K, x0, input, S.tEnd)
          : simulate(sys, x0, input, S.tEnd),
    contNl: Response | null = !withNl
      ? null
      : withObs
        ? simulateObserver(plant!, servo, obs, x0, xh0 ?? x0, input, S.dist, S.noise, S.tEnd, STEPS, true)
        : joined
          ? simulateServo(plant!, servo, x0, input, S.dist, S.tEnd, STEPS, true)
          : K
            ? simulateLoop(sys, K, x0, input, S.tEnd, true)
            : simulateNonlinear(sys, sys.nonlinear!, x0, input, S.tEnd),
    dig = dg?.dig ?? null,
    // digital control: the sampled loop; the response of the continuous-time control drawn beside it
    response: Response = dig
      ? simulateDigital(plant!, dig, x0, xh0 ?? new Array<number>(sys.n).fill(0), input, S.dist, S.noise, S.tEnd)
      : contResponse,
    nonlinear: Response | null =
      dig && withNl
        ? simulateDigital(
            plant!,
            dig,
            x0,
            xh0 ?? new Array<number>(sys.n).fill(0),
            input,
            S.dist,
            S.noise,
            S.tEnd,
            true,
          )
        : dig
          ? null
          : contNl,
    maxU = maxInput(response),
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
    actServo = act?.mode === 'precomp' || act?.mode === 'integral',
    // the measures of a servo: before a disturbance starts, if it does within the time shown
    until = S.dist.kind !== 'none' ? S.dist.t0 : Infinity,
    measures = actServo ? servoMeasures(response as ServoResponse, act!.track, until) : null;
  // the poles of the sampled loop, with the model and with a plant of its own
  const dPoles = dig && (dig.K || dig.L) ? digitalPoles(dig) : null,
    dPlant = dig && dPoles && plant !== sys ? digitalPoles(dig, plant!) : null;
  // the poles of the observer, and those of the whole loop (control and observer, the separation theorem)
  const obsEigs = obs ? observerPoles(obs) : null,
    loopEigs = obs && servo && K ? eig(loopMatrix(sys, servo, obs)) : null;
  // the optimal regulator: its P, the least cost from x(0) (with z(0) = 0 for the integrator), the return difference
  let lqrInfo: LqrInfo | null = null;
  if (dig?.lqr) lqrInfo = { P: dig.lqr.P, J: lqrCost(dig.lqr.P, dig.mode === 'integral' ? [...x0, 0] : x0), rd: null };
  else if (!dig && fb?.lqr && servo) {
    const design = servo.mode === 'integral' ? augmented(sys, servo.tracks) : sys,
      xs = servo.mode === 'integral' ? [...x0, ...servo.tracks.map(() => 0)] : x0;
    lqrInfo = {
      P: fb.lqr.P,
      J: lqrCost(fb.lqr.P, xs),
      rd: sys.m === 1 ? returnDifference(design.A, design.B, fb.lqr.K) : null,
    };
  }
  lastResult = {
    sys,
    lqr: lqrInfo,
    plant: plant!,
    eigs,
    K,
    servo,
    closed,
    closedEigs,
    obs,
    obsEigs,
    loopEigs,
    response,
    nonlinear,
    maxU,
    measures,
    dig,
    dPoles,
    dPlant,
  };
  drawSystem(sys);
  if (dig) drawEigs(eigs);
  else drawEigs(eigs, closedEigs, obsEigs, loopEigs);
  if (dig) drawDigital(sys, dig, dPoles, dPlant, S);
  else if (obs) drawObserver(sys, obs, servo && K ? servo : null, loopEigs, response as ObserverResponse);
  else {
    const e = ob?.errors.obsPoles ?? ob?.errors.xhat0;
    $('obsInfo').innerHTML = e ? `<p class="err">${esc(T(e.message, e.vars))}</p>` : '';
  }
  drawTime(
    sys,
    response,
    S,
    nonlinear,
    joined || dig ? (response as ServoResponse) : null,
    actServo,
    dig ? (response as DigitalResponse).ks : null,
    dig && S.sample.design === 'continuous' && (servo || obs) ? contResponse : null,
  );
  $('phasePanel').hidden = sys.n < 2;
  if (sys.n >= 2)
    drawPhase(dig ? sys : (closed ?? sys), dig ? eigs : (closedEigs ?? eigs), response, S, nonlinear, joined || !!dig);
  if (act?.K && (dig || closedEigs)) {
    drawFeedback(sys, act.K, closedEigs ?? [], maxU, nonlinear ? maxInput(nonlinear) : null, actServo, lqrInfo, !!dig);
    if (actServo)
      drawServo(
        sys,
        act,
        measures!,
        S,
        nonlinear ? servoMeasures(nonlinear as ServoResponse, act.track, until) : null,
        act.tracks.length > 1
          ? act.tracks
              .filter(i => i !== act.track)
              .map(i => ({
                name: sys.outputs[i],
                v: response.y.at(-1)![i],
                nl: nonlinear && nonlinear.y.length ? nonlinear.y.at(-1)![i] : null,
              }))
          : null,
      );
    // the weights of the inputs of a placement for several inputs
    const g = !dig ? fb?.g : null;
    if (g)
      $('fbInfo').insertAdjacentHTML(
        'beforeend',
        `<p class="note">${esc(T('Weights of the inputs'))}: g = [${g.map(v => fmt(v, 4)).join(' ')}]</p>`,
      );
  } else {
    const e = fb?.errors.poles ?? fb?.errors.K;
    $('fbInfo').innerHTML = e ? `<p class="err">${esc(T(e.message, e.vars))}</p>` : '';
  }
  setMotion(S.model, S.params[S.model] ?? {}, response, nonlinear ?? undefined);
  $('tfPanel').hidden = false;
  $('coPanel').hidden = false;
  drawTf(sys, eigs, S);
  drawCo(sys, eigs);
}
setOnChange(update);
