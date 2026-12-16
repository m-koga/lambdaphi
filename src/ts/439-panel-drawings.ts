// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The drawing of each panel from the run of the settings and its results =================
   A table (DRAW) of what each panel draws; a panel the settings do not use hides itself, and when the settings have
   an error the views are emptied and the panels that need a system hidden. A new panel (an entry of PANELS,
   057-panels.ts) adds its drawing here. update() (440-update.ts) calls drawPanels after every change; the block
   diagram is drawn before, whatever the errors. */
import { PANEL_IDS, type PanelId } from './057-panels.ts';
import { S } from './060-state.ts';
import type { Run } from './100-run.ts';
import type { Result } from './102-results.ts';
import { $ } from './400-dom.ts';
import { drawControl, drawObserver, feedbackError, observerError } from './432-control-views.ts';
import { drawDigital } from './433-digital-view.ts';
import { clearViews, drawEigs, drawPhase, drawSystem, drawTime } from './430-views.ts';
import { setMotion } from './435-animation.ts';
import { drawTask } from './437-task-view.ts';
import { drawQuiz } from './431-quiz-view.ts';
import { DESIGN_DRAW, specLimits } from './429-spec-view.ts';
import { drawCo, drawTf } from './438-analysis-views.ts';

// the views when the settings have an error: emptied, and the panels that need a system hidden
function showNothing() {
  clearViews();
  setMotion(S.model, {}, null);
  $('phasePanel').hidden = true;
  $('tfPanel').hidden = true;
  $('coPanel').hidden = true;
  drawTask();
  drawQuiz();
  for (const f of Object.values(DESIGN_DRAW)) f(null);
}

// what each panel draws from the run of the settings and its results (when the settings have no error)
type Drawing = (run: Run, r: Result) => void;
const DRAW: Partial<Record<PanelId, Drawing>> = {
  taskPanel: () => drawTask(),
  quizPanel: () => drawQuiz(),
  timePanel: (run, r) =>
    drawTime(
      r.sys,
      r.response,
      S,
      r.nonlinear,
      r.time.servo,
      run.sim!.actServo,
      r.time.ks,
      r.time.continuous,
      specLimits(r).guides,
    ),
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
  eigPanel: (_run, r) =>
    r.dig
      ? drawEigs(r.eigs, null, null, null, specLimits(r).region)
      : drawEigs(r.eigs, r.closedEigs, r.obsEigs, r.loopEigs, specLimits(r).region),
  specPanel: (_run, r) => DESIGN_DRAW.specPanel!(r),
  dominantPanel: (_run, r) => DESIGN_DRAW.dominantPanel!(r),
  locusPanel: (_run, r) => DESIGN_DRAW.locusPanel!(r),
  modePanel: (_run, r) => DESIGN_DRAW.modePanel!(r),
  bodePanel: (_run, r) => DESIGN_DRAW.bodePanel!(r),
  sweepPanel: (_run, r) => DESIGN_DRAW.sweepPanel!(r),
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

/** Draws every panel from the run of the settings and its results (null: the settings have an error) */
export function drawPanels(run: Run, r: Result | null) {
  const { fb, dg, ob } = run;
  $('fbPanel').hidden = !fb;
  $('obsPanel').hidden = !ob || !!dg;
  $('dtPanel').hidden = !dg;
  if (!r || !run.sim) return showNothing();
  for (const id of PANEL_IDS) DRAW[id]?.(run, r);
}
