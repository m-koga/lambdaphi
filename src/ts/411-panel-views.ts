// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The views of the panels of analysis and design: one table they register in =================
   A panel whose drawing needs only the results (the design specifications, the dominant poles, the pole locus, the
   modes, the frequency response, the parameter sweep) has a file of its own that registers its view here when the
   page loads (addView): how it draws from the results (null: the settings have an error) and how it sets up its
   inputs. drawPanels (439-panel-drawings.ts) draws them with the other panels, and the start-up (990-init.ts) sets
   them up, without knowing each of them: a new panel of this kind is a new file and an entry of PANELS. */
import type { PanelId } from './057-panels.ts';
import type { Result } from './102-results.ts';

/** What a view gets to set up its inputs: change draws the page again after a choice of the panel; apply after a
 *  value put in the settings (the inputs of the settings panel written again first) */
export interface ViewContext {
  change: () => void;
  apply: () => void;
}
/** The view of a panel: its drawing from the results, and the set-up of its inputs (once, at start-up) */
interface PanelView {
  draw: (r: Result | null) => void;
  init?: (ctx: ViewContext) => void;
}
const VIEWS: Partial<Record<PanelId, PanelView>> = {};

/** Registers the view of a panel (once, when its file loads) */
export function addView(id: PanelId, view: PanelView) {
  if (VIEWS[id]) throw new Error(`the view of ${id} is registered twice`);
  VIEWS[id] = view;
}
/** Draws the view of a panel from the results (false: the panel has no view registered here) */
export function drawView(id: PanelId, r: Result | null): boolean {
  const v = VIEWS[id];
  v?.draw(r);
  return !!v;
}
/** Every view drawn with no results (the settings have an error) */
export function emptyViews() {
  for (const v of Object.values(VIEWS)) v.draw(null);
}
/** Sets up the inputs of every view (once, at start-up) */
export function initViews(ctx: ViewContext) {
  for (const v of Object.values(VIEWS)) v.init?.(ctx);
}
