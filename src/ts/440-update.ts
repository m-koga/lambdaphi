// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= update(): from the settings to the views =================
   The settings run (100-run.ts) and their results (102-results.ts), computed again after every change and drawn in
   the panels (each panel registers its drawing: 411-panel-views.ts). The last results are kept in lastResult (the tests and
   the console read them). */
import { S } from './060-state.ts';
import { runSettings } from './100-run.ts';
import { type Result, resultOf } from './102-results.ts';
import { drawViews } from './411-panel-views.ts';
import { on } from './401-hooks.ts';
import { showErrors } from './420-settings.ts';
import { showChosen } from './426-shown-panels.ts';

/** The results of the last update (null when the settings have an error) */
export let lastResult: Result | null = null;

/** Computes everything again from S and draws it */
export function update() {
  const run = runSettings(S);
  showErrors(run.errors);
  showChosen();
  drawViews(run, (lastResult = resultOf(run, S)), S);
}

// after a change of the settings, and after the panels are shown, hidden, moved or resized
on('settingsChanged', update);
on('viewsChanged', update);
