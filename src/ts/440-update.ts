// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= update(): from the settings to the views =================
   The system of the settings, its eigenvalues and its response, computed again after every change. The last results
   are kept in lastResult (the tests and the console read them). */
import { InputError } from './040-parser.ts';
import { type Errors, initialState, S, type System, systemOf } from './060-state.ts';
import { eigenvalues, type Response, simulate } from './070-response.ts';
import type { Complex } from './030-matrix.ts';
import { setOnChange, showErrors } from './420-settings.ts';
import { clearViews, drawEigs, drawSystem, drawTime } from './430-views.ts';

/** The results of the last update (null when the settings have an error) */
export let lastResult: { sys: System; eigs: Complex[]; response: Response } | null = null;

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
    return;
  }
  const eigs = eigenvalues(sys),
    response = simulate(sys, x0, { kind: S.input, amp: S.amp, freq: S.freq, ch: S.ch }, S.tEnd);
  lastResult = { sys, eigs, response };
  drawSystem(sys);
  drawEigs(eigs);
  drawTime(sys, response, S);
}
setOnChange(update);
