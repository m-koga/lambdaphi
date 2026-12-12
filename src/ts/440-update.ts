// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= update(): from the settings to the views =================
   The system of the settings, its eigenvalues and its response, computed again after every change. The last results
   are kept in lastResult (the tests and the console read them). */
import { InputError } from './040-parser.ts';
import { type Errors, initialState, S, type System, systemOf } from './060-state.ts';
import { eigenvalues, type Response, simulate, simulateNonlinear } from './070-response.ts';
import { type Complex, eig, type Mat } from './030-matrix.ts';
import { closedLoop, feedbackOf, maxInput, simulateLoop } from './095-feedback.ts';
import { T } from './020-i18n.ts';
import { $, esc } from './400-dom.ts';
import { setOnChange, showErrors } from './420-settings.ts';
import { clearViews, drawEigs, drawPhase, drawSystem, drawTime } from './430-views.ts';
import { setMotion } from './435-animation.ts';
import { drawCo, drawFeedback, drawTf } from './438-analysis-views.ts';

/** The results of the last update (null when the settings have an error): the system and the eigenvalues of A; with
 *  a state feedback, its gain K, the closed loop and its poles; the response shown (of the closed loop if any) and
 *  that of the model before linearization; the largest |u| of each input in the response */
export let lastResult: {
  sys: System;
  eigs: Complex[];
  K: Mat | null;
  closed: System | null;
  closedEigs: Complex[] | null;
  response: Response;
  nonlinear: Response | null;
  maxU: number[];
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
  const fb = sys ? feedbackOf(sys, S) : null;
  if (fb) Object.assign(errors, fb.errors);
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
    K = fb?.K ?? null,
    closed = K ? closedLoop(sys, K) : null,
    closedEigs = closed ? eig(closed.A) : null,
    withNl = S.compare && !!sys.nonlinear,
    response = K ? simulateLoop(sys, K, x0, input, S.tEnd) : simulate(sys, x0, input, S.tEnd),
    nonlinear = !withNl
      ? null
      : K
        ? simulateLoop(sys, K, x0, input, S.tEnd, true)
        : simulateNonlinear(sys, sys.nonlinear!, x0, input, S.tEnd),
    maxU = maxInput(response);
  lastResult = { sys, eigs, K, closed, closedEigs, response, nonlinear, maxU };
  drawSystem(sys);
  drawEigs(eigs, closedEigs);
  drawTime(sys, response, S, nonlinear);
  $('phasePanel').hidden = sys.n < 2;
  if (sys.n >= 2) drawPhase(closed ?? sys, closedEigs ?? eigs, response, S, nonlinear);
  if (K && closedEigs) drawFeedback(sys, K, closedEigs, maxU, nonlinear ? maxInput(nonlinear) : null);
  else {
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
