// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= update(): from the settings to the views =================
   The settings run (100-run.ts) and their results (102-results.ts), computed again after every change and drawn in
   the panels. The last results are kept in lastResult (the tests and the console read them). */
import { S } from './060-state.ts';
import { runSettings } from './100-run.ts';
import { type Result, resultOf } from './102-results.ts';
import { $ } from './400-dom.ts';
import { setOnChange, showErrors } from './420-settings.ts';
import { drawControl, drawObserver, feedbackError, observerError } from './432-control-views.ts';
import { drawDigital } from './433-digital-view.ts';
import { clearViews, drawEigs, drawPhase, drawSystem, drawTime } from './430-views.ts';
import { setMotion } from './435-animation.ts';
import { syncTask } from './436-task-settings.ts';
import { drawTask } from './437-task-view.ts';
import { drawBlock } from './434-block-view.ts';
import { showChosen } from './426-shown-panels.ts';
import { drawCo, drawTf } from './438-analysis-views.ts';

/** The results of the last update (null when the settings have an error) */
export let lastResult: Result | null = null;

// the views when the settings have an error: emptied, and the panels that need a system hidden
function showNothing() {
  clearViews();
  setMotion(S.model, {}, null);
  $('phasePanel').hidden = true;
  $('tfPanel').hidden = true;
  $('coPanel').hidden = true;
  syncTask();
  drawTask();
}

/** Computes everything again from S and draws it */
export function update() {
  const run = runSettings(S),
    { errors, fb, dg, ob } = run;
  showErrors(errors);
  drawBlock();
  showChosen();
  $('fbPanel').hidden = !fb;
  $('obsPanel').hidden = !ob || !!dg;
  $('dtPanel').hidden = !dg;
  const r = (lastResult = resultOf(run, S));
  if (!r || !run.sim) return showNothing();
  const { sys, eigs, closed, closedEigs, obs, obsEigs, loopEigs, servo, K, dig, dPoles, dPlant, response, nonlinear } =
      r,
    { act, actServo, joined } = run.sim;
  drawSystem(sys);
  if (dig) drawEigs(eigs);
  else drawEigs(eigs, closedEigs, obsEigs, loopEigs);
  if (dig) drawDigital(sys, dig, dPoles, dPlant, S);
  else if (obs) drawObserver(sys, obs, servo && K ? servo : null, loopEigs, response);
  else observerError(ob?.errors.obsPoles ?? ob?.errors.xhat0);
  drawTime(sys, response, S, nonlinear, r.time.servo, actServo, r.time.ks, r.time.continuous);
  $('phasePanel').hidden = sys.n < 2;
  if (sys.n >= 2)
    drawPhase(dig ? sys : (closed ?? sys), dig ? eigs : (closedEigs ?? eigs), response, S, nonlinear, joined || !!dig);
  if (act?.K && (dig || closedEigs))
    drawControl(r, act as typeof act & { K: NonNullable<typeof act.K> }, actServo, !!dig, S);
  else feedbackError(fb?.errors.poles ?? fb?.errors.K);
  setMotion(S.model, S.params[S.model] ?? {}, response, nonlinear ?? undefined);
  syncTask();
  drawTask();
  $('tfPanel').hidden = false;
  $('coPanel').hidden = false;
  drawTf(sys, eigs, S);
  drawCo(sys, eigs);
}
setOnChange(update);
