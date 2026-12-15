// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= update(): from the settings to the views =================
   The settings run (100-run.ts) and their results (102-results.ts), computed again after every change and drawn in
   the panels. The last results are kept in lastResult (the tests and the console read them). */
import { PANEL_IDS, type PanelId } from './057-panels.ts';
import { S } from './060-state.ts';
import { type Run, runSettings } from './100-run.ts';
import { type Result, resultOf } from './102-results.ts';
import { $ } from './400-dom.ts';
import { setOnChange, showErrors } from './420-settings.ts';
import { drawControl, drawObserver, feedbackError, observerError } from './432-control-views.ts';
import { drawDigital } from './433-digital-view.ts';
import { clearViews, drawEigs, drawPhase, drawSystem, drawTime } from './430-views.ts';
import { setMotion } from './435-animation.ts';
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
  drawTask();
}

/* What each panel draws from the run of the settings and its results (when the settings have no error; else
   showNothing). A panel the settings do not use hides itself. A new panel (an entry of PANELS, 057-panels.ts) adds
   its drawing here. The block diagram is drawn before, whatever the errors. */
type Drawing = (run: Run, r: Result) => void;
const DRAW: Partial<Record<PanelId, Drawing>> = {
  taskPanel: () => drawTask(),
  timePanel: (run, r) =>
    drawTime(r.sys, r.response, S, r.nonlinear, r.time.servo, run.sim!.actServo, r.time.ks, r.time.continuous),
  motionPanel: (_run, r) => setMotion(S.model, S.params[S.model] ?? {}, r.response, r.nonlinear ?? undefined),
  phasePanel: (run, r) => {
    const { sys, dig, closed, closedEigs, eigs } = r;
    $('phasePanel').hidden = sys.n < 2;
    if (sys.n >= 2)
      drawPhase(
        dig ? sys : (closed ?? sys),
        dig ? eigs : (closedEigs ?? eigs),
        r.response,
        S,
        r.nonlinear,
        run.sim!.joined || !!dig,
      );
  },
  eigPanel: (_run, r) => (r.dig ? drawEigs(r.eigs) : drawEigs(r.eigs, r.closedEigs, r.obsEigs, r.loopEigs)),
  coPanel: (_run, r) => {
    $('coPanel').hidden = false;
    drawCo(r.sys, r.eigs);
  },
  fbPanel: (run, r) => {
    const { act, actServo } = run.sim!;
    if (act?.K && (r.dig || r.closedEigs))
      drawControl(r, act as typeof act & { K: NonNullable<typeof act.K> }, actServo, !!r.dig, S);
    else feedbackError(run.fb?.errors.poles ?? run.fb?.errors.K);
  },
  obsPanel: (run, r) => {
    if (r.dig) return;
    if (r.obs) drawObserver(r.sys, r.obs, r.servo && r.K ? r.servo : null, r.loopEigs, r.response);
    else observerError(run.ob?.errors.obsPoles ?? run.ob?.errors.xhat0);
  },
  dtPanel: (_run, r) => {
    if (r.dig) drawDigital(r.sys, r.dig, r.dPoles, r.dPlant, S);
  },
  tfPanel: (_run, r) => {
    $('tfPanel').hidden = false;
    drawTf(r.sys, r.eigs, S);
  },
  sysPanel: (_run, r) => drawSystem(r.sys),
};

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
  for (const id of PANEL_IDS) DRAW[id]?.(run, r);
}
setOnChange(update);
