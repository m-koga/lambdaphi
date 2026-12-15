// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels of the views and their names =================
   The panels of the page (their ids, in the order of the page), the names the menu Plots to show gives them (as their
   headings), and those shown at first (S.panels, 060-state.ts). A new panel is an entry of PANEL_IDS and of
   PANEL_NAMES, with its section in src/index.html. */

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
/** The panels shown at first */
export const FIRST_PANELS: PanelId[] = ['timePanel', 'blockPanel', 'sysPanel'];
