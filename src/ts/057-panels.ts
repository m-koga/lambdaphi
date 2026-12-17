// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels of the views: one table =================
   Every panel of the page is one entry of PANELS, in the order of the page: its heading (the name the menus give it),
   the menu that shows it (Plots to show or Analysis and design, in the order of the table, under the name of its
   item there; the panels of the exercises are shown by the menu Exercises instead), its smallest width, whether it is shown at first, and its place in the first layout (at the top, or beside
   another panel with a share of their row). A new panel is an entry here, with its section in src/index.html and
   its drawing in update() (440-update.ts); the menus, the layout, the settings (S.panels) and the tests follow from
   the table (tests/kinds.test.ts checks it). */

/** What the page knows of a panel */
interface PanelDef {
  /** its heading, and the name of its item in its menu */
  name: string;
  /** the name of its item in its menu, when it is not its heading */
  item?: string;
  /** in the menu Analysis and design (else in Plots to show) */
  analysis?: true;
  /** a panel of an exercise: in neither menu, shown when an exercise is chosen in the menu Exercises (hidden at
   *  first) */
  exercise?: true;
  /** the id of its heading when a script writes it (the name of the exercise chosen) instead of its name */
  titleId?: string;
  /** the smallest width (px): its drawing, its table or its controls still readable (a panel is never narrower than
   *  its content either, whichever is wider) */
  min: number;
  /** its place in the menu Plots to show (lower first) */
  plot?: number;
  /** shown at first */
  first?: true;
  /** at the top of the first layout */
  top?: true;
  /** in the first layout, beside this panel (after it), with this share of their row (1 for the other) */
  beside?: string;
  share?: number;
}
// T: the panels: their headings and the names of their items in their menus
export const PANELS = {
  taskPanel: { name: 'Design task', min: 200, exercise: true, titleId: 'taskTitle' },
  quizPanel: { name: 'Self-check exercise', min: 240, exercise: true, titleId: 'quizTitle' },
  timePanel: { plot: 4, name: 'Time response', min: 220, first: true },
  motionPanel: { plot: 7, name: 'Animation', min: 180 },
  blockPanel: { plot: 1, name: 'Block diagram', min: 260, first: true, top: true },
  phasePanel: { plot: 6, name: 'Phase plane', min: 180 },
  eigPanel: { name: 'Poles and zeros', analysis: true, min: 160, beside: 'phasePanel', share: 1.4 },
  modePanel: { name: 'Modes', item: 'Modes (eigenmodes)', analysis: true, min: 240 },
  bodePanel: { plot: 5, name: 'Frequency response (Bode plot)', min: 260 },
  coPanel: { name: 'Controllability and observability', analysis: true, min: 140 },
  fbPanel: { name: 'State feedback', analysis: true, min: 140 },
  obsPanel: { name: 'Observer', analysis: true, min: 140 },
  dtPanel: { name: 'Digital control', analysis: true, min: 160 },
  specPanel: { name: 'Design specifications', analysis: true, min: 200 },
  locusPanel: { plot: 8, name: 'Pole locus', item: 'Pole locus as a parameter changes', min: 240 },
  dominantPanel: { name: 'Dominant poles (second-order approximation)', analysis: true, min: 240 },
  sweepPanel: { name: 'Parameter sweep', analysis: true, min: 260 },
  tfPanel: { plot: 3, name: 'Transfer function', min: 140 },
  coordPanel: { name: 'Change of coordinates', item: 'Change of coordinates x = Tz', analysis: true, min: 320 },
  lyapPanel: { name: 'Lyapunov function', item: 'Lyapunov function V(x) = xᵀPx', analysis: true, min: 300 },
  stepsPanel: { name: 'Calculation steps', item: 'Calculation steps (by hand)', analysis: true, min: 300 },
  sysPanel: { plot: 2, name: 'State equation', min: 140, first: true },
} satisfies Record<string, PanelDef>;
export type PanelId = keyof typeof PANELS;
/** The definition of a panel (also read by the build, scripts/panels.ts) */
export const def = (id: PanelId): PanelDef => PANELS[id];

/** The panels of the views, in the order of the page */
export const PANEL_IDS = Object.keys(PANELS) as PanelId[];
/** The panels shown at first */
export const FIRST_PANELS = PANEL_IDS.filter(id => def(id).first);
/** The panels of the menu Analysis and design, in its order */
export const ANALYSIS_PANELS = PANEL_IDS.filter(id => def(id).analysis);
/** The panels of the menu Plots to show (neither analysis nor an exercise), in its order (plot) */
export const PLOT_PANELS = PANEL_IDS.filter(id => !def(id).analysis && !def(id).exercise).sort(
  (a, b) => (def(a).plot ?? Infinity) - (def(b).plot ?? Infinity),
);
/** The name of a panel in its menu */
export const menuName = (id: PanelId) => def(id).item ?? def(id).name;
/** The smallest width of a panel (px) */
export const minWidth = (id: PanelId) => def(id).min;
/** The rows of the first layout (the panels at the top first, then one panel a row in the order of the page, a panel
 *  beside another in its row) and the shares of the panels side by side */
export function firstRows(): { rows: PanelId[][]; shares: Partial<Record<PanelId, number>> } {
  const rows: PanelId[][] = [],
    shares: Partial<Record<PanelId, number>> = {},
    alone = PANEL_IDS.filter(id => !def(id).beside);
  for (const id of [...alone.filter(id => def(id).top), ...alone.filter(id => !def(id).top)]) rows.push([id]);
  for (const id of PANEL_IDS) {
    const d = def(id),
      row = rows.find(r => r[0] === d.beside);
    if (!d.beside || !row) continue;
    row.push(id);
    shares[row[0]] = 1;
    shares[id] = d.share ?? 1;
  }
  return { rows, shares };
}
