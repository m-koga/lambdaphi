// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The views of the panels: one table they register in =================
   Every panel of the views has its drawing in a file of its own, which registers it here when the page loads
   (addView): how it draws from the results and the run of the settings (null results: the settings have an error;
   the panel then empties itself, and hides itself when it needs a system), and how it sets up its inputs. update()
   (440-update.ts) draws every panel (drawViews) and the start-up (990-init.ts) sets them up (initViews, with the
   set-ups of addSetup that belong to no one panel), without
   knowing each of them: a new panel is an entry of PANELS (057-panels.ts), its section in src/index.html and a file
   that registers its view. */
import { PANEL_IDS, type PanelId } from './057-panels.ts';
import type { Settings } from './060-state.ts';
import type { Run } from './100-run.ts';
import type { Result } from './102-results.ts';

/** What a view gets to set up its inputs: the settings its inputs read and change (through 110-settings-changes.ts
 *  and 112-settings-actions.ts); change draws the page again after a choice of the panel; apply after a value put in
 *  the settings (the inputs of the settings panel written again first) */
export interface ViewContext {
  settings: Settings;
  change: () => void;
  apply: () => void;
}
/** The view of a panel: its drawing from the results (null when the settings have an error), the run and the settings
 *  they come from (a view reads the settings only from here and from its context, never the shared S:
 *  tests/modules.test.ts), and the set-up of its inputs (once, at start-up) */
interface PanelView {
  draw: (r: Result | null, run: Run, st: Settings) => void;
  init?: (ctx: ViewContext) => void;
}
const VIEWS: Partial<Record<PanelId, PanelView>> = {};
// the set-ups that belong to no one panel (as dragging the poles on the eigenvalues and on the observer)
const SETUPS: ((ctx: ViewContext) => void)[] = [];

/** Registers the view of a panel (once, when its file loads) */
export function addView(id: PanelId, view: PanelView) {
  if (VIEWS[id]) throw new Error(`the view of ${id} is registered twice`);
  VIEWS[id] = view;
}
/** Registers a set-up of the page that belongs to no one view (run at start-up after the views') */
export function addSetup(setup: (ctx: ViewContext) => void) {
  SETUPS.push(setup);
}
/** Draws every panel, in the order of the page, from the run of the settings and its results (null, or a run with no
 *  simulation: the settings have an error) */
export function drawViews(run: Run, r: Result | null, st: Settings) {
  const ok = r && run.sim ? r : null;
  for (const id of PANEL_IDS) VIEWS[id]?.draw(ok, run, st);
}
/** Sets up the inputs of every view, then the other set-ups (once, at start-up) */
export function initViews(ctx: ViewContext) {
  for (const v of Object.values(VIEWS)) v.init?.(ctx);
  for (const f of SETUPS) f(ctx);
}
/** The panels with no view registered (the tests check that there is none) */
export const missingViews = () => PANEL_IDS.filter(id => !VIEWS[id]);
