// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= update(): from the settings to the views =================
   The system of the settings, its eigenvalues and its response, computed again after every change. The last results
   are kept in lastResult (the tests and the console read them). */
import { S, type System } from './060-state.ts';
import { eigenvalues, type Response } from './070-response.ts';
import { type Complex, eig, type Mat } from './030-matrix.ts';
import { lqrCost, returnDifference } from './093-lqr.ts';
import { maxInput } from './095-feedback.ts';
import { type Digital, type DigitalResponse, digitalPoles } from './099-digital.ts';
import {
  augmented,
  type Servo,
  type ServoMeasures,
  servoMeasures,
  servoPoles,
  type ServoResponse,
} from './097-servo.ts';
import { loopMatrix, type Observer, observerPoles, type ObserverResponse } from './098-observer.ts';
import { T } from './020-i18n.ts';
import { fmt } from './080-scenario.ts';
import { $, esc } from './400-dom.ts';
import { setOnChange, showErrors } from './420-settings.ts';
import { clearViews, drawEigs, drawPhase, drawSystem, drawTime } from './430-views.ts';
import { setMotion } from './435-animation.ts';
import { drawTask } from './437-task-view.ts';
import { runSettings } from './100-run.ts';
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
  const run = runSettings(S),
    { errors, sys, x0, fb, dg, ob, plant } = run;
  showErrors(errors);
  $('fbPanel').hidden = !fb;
  $('obsPanel').hidden = !ob || !!dg;
  $('dtPanel').hidden = !dg;
  if (!sys || !x0 || !run.sim) {
    lastResult = null;
    clearViews();
    setMotion(S.model, {}, null);
    $('phasePanel').hidden = true;
    $('tfPanel').hidden = true;
    $('coPanel').hidden = true;
    drawTask();
    return;
  }
  const eigs = eigenvalues(sys),
    { servo, K, closed, obs, joined, contResponse, dig, response, nonlinear, act, actServo, until, measures } = run.sim,
    closedEigs = servo ? servoPoles(sys, servo) : null,
    maxU = maxInput(response);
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
  drawTask();
  $('tfPanel').hidden = false;
  $('coPanel').hidden = false;
  drawTf(sys, eigs, S);
  drawCo(sys, eigs);
}
setOnChange(update);
