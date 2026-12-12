// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= update(): from the settings to the views =================
   The system of the settings, its eigenvalues and its response, computed again after every change. The last results
   are kept in lastResult (the tests and the console read them). */
import { InputError } from './040-parser.ts';
import { type Errors, initialState, S, type System, systemOf } from './060-state.ts';
import { modelOf } from './050-models.ts';
import { eigenvalues, type Response, simulate, simulateNonlinear, STEPS } from './070-response.ts';
import type { Complex, Mat } from './030-matrix.ts';
import { closedLoop, maxInput, simulateLoop } from './095-feedback.ts';
import {
  type Servo,
  type ServoMeasures,
  servoMeasures,
  servoOf,
  servoPoles,
  type ServoResponse,
  simulateServo,
} from './097-servo.ts';
import { T } from './020-i18n.ts';
import { $, esc } from './400-dom.ts';
import { setOnChange, showErrors } from './420-settings.ts';
import { clearViews, drawEigs, drawPhase, drawSystem, drawTime } from './430-views.ts';
import { setMotion } from './435-animation.ts';
import { drawCo, drawFeedback, drawServo, drawTf } from './438-analysis-views.ts';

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
  // the plant simulated: the model, or the same model with parameters of its own
  let plant = sys;
  if (sys && S.mismatch && modelOf(S.model)) {
    const p = systemOf({ ...S, params: S.plantParams });
    if (p.sys) plant = p.sys;
    else if (p.errors.param) (errors as Errors).plant = p.errors.param;
  }
  showErrors(errors);
  $('fbPanel').hidden = !fb;
  if (!sys || !x0) {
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
    // the joined simulation for a servo, a disturbance or a plant of its own; else that of Chapters 1–7
    joined = isServo || S.dist.kind !== 'none' || plant !== sys,
    response: Response = joined
      ? simulateServo(plant!, servo, x0, input, S.dist, S.tEnd)
      : K
        ? simulateLoop(sys, K, x0, input, S.tEnd)
        : simulate(sys, x0, input, S.tEnd),
    nonlinear: Response | null = !withNl
      ? null
      : joined
        ? simulateServo(plant!, servo, x0, input, S.dist, S.tEnd, STEPS, true)
        : K
          ? simulateLoop(sys, K, x0, input, S.tEnd, true)
          : simulateNonlinear(sys, sys.nonlinear!, x0, input, S.tEnd),
    maxU = maxInput(response),
    // the measures of a servo: before a disturbance starts, if it does within the time shown
    until = S.dist.kind !== 'none' ? S.dist.t0 : Infinity,
    measures = isServo ? servoMeasures(response as ServoResponse, servo!.track, until) : null;
  lastResult = { sys, plant: plant!, eigs, K, servo, closed, closedEigs, response, nonlinear, maxU, measures };
  drawSystem(sys);
  drawEigs(eigs, closedEigs);
  drawTime(sys, response, S, nonlinear, joined ? (response as ServoResponse) : null, isServo);
  $('phasePanel').hidden = sys.n < 2;
  if (sys.n >= 2) drawPhase(closed ?? sys, closedEigs ?? eigs, response, S, nonlinear, joined);
  if (K && closedEigs) {
    drawFeedback(sys, K, closedEigs, maxU, nonlinear ? maxInput(nonlinear) : null, isServo);
    if (isServo)
      drawServo(
        sys,
        servo!,
        measures!,
        S,
        nonlinear ? servoMeasures(nonlinear as ServoResponse, servo!.track, until) : null,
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
