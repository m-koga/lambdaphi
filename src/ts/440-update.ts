// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= update(): from the settings to the views =================
   The system of the settings, its eigenvalues and its response, computed again after every change. The last results
   are kept in lastResult (the tests and the console read them). */
import { InputError } from './040-parser.ts';
import { type Errors, initialState, S, type System, systemOf } from './060-state.ts';
import { eigenvalues, type Response, simulate, simulateNonlinear } from './070-response.ts';
import type { Complex } from './030-matrix.ts';
import { $ } from './400-dom.ts';
import { setOnChange, showErrors } from './420-settings.ts';
import { clearViews, drawEigs, drawPhase, drawSystem, drawTime } from './430-views.ts';
import { setMotion } from './435-animation.ts';
import { drawCo, drawTf } from './438-analysis-views.ts';

/** The results of the last update (null when the settings have an error) */
export let lastResult: { sys: System; eigs: Complex[]; response: Response; nonlinear: Response | null } | null = null;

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
  showErrors(errors);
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
    response = simulate(sys, x0, input, S.tEnd),
    nonlinear = S.compare && sys.nonlinear ? simulateNonlinear(sys, sys.nonlinear, x0, input, S.tEnd) : null;
  lastResult = { sys, eigs, response, nonlinear };
  drawSystem(sys);
  drawEigs(eigs);
  drawTime(sys, response, S, nonlinear);
  $('phasePanel').hidden = sys.n < 2;
  if (sys.n >= 2) drawPhase(sys, eigs, response, S, nonlinear);
  setMotion(S.model, S.params[S.model] ?? {}, response, nonlinear ?? undefined);
  $('tfPanel').hidden = false;
  $('coPanel').hidden = false;
  drawTf(sys, eigs, S);
  drawCo(sys, eigs);
}
setOnChange(update);
