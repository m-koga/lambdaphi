// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels of the views and their names =================
   The panels of the page (their ids, in the order of the page), the names the menu Plots to show gives them (as their
   headings), the panels of analysis and design chosen in the menu Analysis and design instead (with the names it
   gives them), and those shown at first (S.panels, 060-state.ts). A new panel is an entry of PANEL_IDS and of
   PANEL_NAMES (and of ANALYSIS_NAMES for one of analysis or design), with its section in src/index.html. */

/** The panels of the views, in the order of the page */
export const PANEL_IDS = [
  'taskPanel',
  'timePanel',
  'motionPanel',
  'blockPanel',
  'phasePanel',
  'eigPanel',
  'fbPanel',
  'obsPanel',
  'dtPanel',
  'tfPanel',
  'coPanel',
  'sysPanel',
] as const;
export type PanelId = (typeof PANEL_IDS)[number];
// T: the names of the panels in the menu Plots to show (as their headings)
export const PANEL_NAMES: Record<PanelId, string> = {
  taskPanel: 'Design task',
  timePanel: 'Time response',
  motionPanel: 'Motion',
  blockPanel: 'Block diagram',
  phasePanel: 'Phase plane',
  eigPanel: 'Eigenvalues of A',
  fbPanel: 'State feedback',
  obsPanel: 'Observer',
  dtPanel: 'Digital control',
  tfPanel: 'Transfer function',
  coPanel: 'Controllability and observability',
  sysPanel: 'State equation',
};
// T: the panels of analysis and design, in the order of the menu Analysis and design, with the names it gives them
export const ANALYSIS_NAMES: Partial<Record<PanelId, string>> = {
  eigPanel: 'Stability (eigenvalues of A)',
  coPanel: 'Controllability and observability',
  fbPanel: 'State feedback',
  obsPanel: 'Observer',
  dtPanel: 'Digital control',
};
/** The panels chosen in the menu Analysis and design (the others in Plots to show) */
export const ANALYSIS_PANELS = Object.keys(ANALYSIS_NAMES) as PanelId[];
/** The smallest width of each panel (px): its drawing, its table or its controls still readable. A panel is never
 *  narrower than its content either (a word, a matrix, a row of controls), whichever is wider */
export const PANEL_MIN_WIDTH: Record<PanelId, number> = {
  taskPanel: 200,
  timePanel: 220,
  motionPanel: 180,
  blockPanel: 260,
  phasePanel: 180,
  eigPanel: 160,
  fbPanel: 140,
  obsPanel: 140,
  dtPanel: 160,
  tfPanel: 140,
  coPanel: 140,
  sysPanel: 140,
};
/** The panels shown at first */
export const FIRST_PANELS: PanelId[] = ['timePanel', 'blockPanel', 'sysPanel'];
