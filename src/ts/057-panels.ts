// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panels of the views: one table =================
   Every panel of the page is one entry of PANELS, in the order of the page: its heading (the name the menus give it),
   the menu that shows it (Plots to show, or Analysis and design with the name of its item there, in the order of the
   table), its smallest width, whether it is shown at first, and its place in the first layout (at the top, or beside
   another panel with a share of their row). A new panel is an entry here, with its section in src/index.html and
   its drawing in update() (440-update.ts); the menus, the layout, the settings (S.panels) and the tests follow from
   the table (tests/kinds.test.ts checks it). */

/** What the page knows of a panel */
interface PanelDef {
  /** its heading, and its name in the menu Plots to show */
  name: string;
  /** in the menu Analysis and design instead, with the name of its item there */
  analysis?: string;
  /** the smallest width (px): its drawing, its table or its controls still readable (a panel is never narrower than
   *  its content either, whichever is wider) */
  min: number;
  /** shown at first */
  first?: true;
  /** at the top of the first layout */
  top?: true;
  /** in the first layout, beside this panel (after it), with this share of their row (1 for the other) */
  beside?: string;
  share?: number;
}
// T: the panels: their headings and the names of their items in the menu Analysis and design
export const PANELS = {
  taskPanel: { name: 'Design task', min: 200 },
  quizPanel: { name: 'Self-check exercise', min: 240 },
  timePanel: { name: 'Time response', min: 220, first: true },
  motionPanel: { name: 'Animation', min: 180 },
  blockPanel: { name: 'Block diagram', min: 260, first: true, top: true },
  phasePanel: { name: 'Phase plane', min: 180 },
  eigPanel: { name: 'Eigenvalues of A', analysis: 'Stability (poles)', min: 160, beside: 'phasePanel', share: 1.4 },
  modePanel: { name: 'Modes', analysis: 'Modes (eigenmodes)', min: 240 },
  bodePanel: {
    name: 'Frequency response (Bode plot)',
    analysis: 'Frequency response (Bode plot)',
    min: 260,
  },
  coPanel: { name: 'Controllability and observability', analysis: 'Controllability and observability', min: 140 },
  fbPanel: { name: 'State feedback', analysis: 'State feedback', min: 140 },
  obsPanel: { name: 'Observer', analysis: 'Observer', min: 140 },
  dtPanel: { name: 'Digital control', analysis: 'Digital control', min: 160 },
  specPanel: { name: 'Design specifications', analysis: 'Design specifications', min: 200 },
  locusPanel: {
    name: 'Pole locus',
    analysis: 'Pole locus as a parameter changes',
    min: 240,
  },
  dominantPanel: {
    name: 'Dominant poles (second-order approximation)',
    analysis: 'Dominant poles (second-order approximation)',
    min: 240,
  },
  sweepPanel: { name: 'Parameter sweep', analysis: 'Parameter sweep', min: 260 },
  tfPanel: { name: 'Transfer function', min: 140 },
  sysPanel: { name: 'State equation', min: 140, first: true },
} satisfies Record<string, PanelDef>;
export type PanelId = keyof typeof PANELS;
const def = (id: PanelId): PanelDef => PANELS[id];

/** The panels of the views, in the order of the page */
export const PANEL_IDS = Object.keys(PANELS) as PanelId[];
/** The panels shown at first */
export const FIRST_PANELS = PANEL_IDS.filter(id => def(id).first);
/** The panels of the menu Analysis and design, in its order (the others are in Plots to show) */
export const ANALYSIS_PANELS = PANEL_IDS.filter(id => def(id).analysis);
/** The name of a panel in its menu */
export const menuName = (id: PanelId) => def(id).analysis ?? def(id).name;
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
