// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The layout of the panels: rows of panels, their widths and heights, the width of the settings =================
   As the arrangement "Rows" of SigmaOmega: the panels of the views are in rows, each of 1 to MAX_IN_ROW panels side by
   side; a panel is moved to another row or to a new row (movePanel, or one step with the arrow keys, stepPanel), the
   border between two panels of a row shares their widths (resizeBorder), the bottom edge of a panel sets the height of
   its drawing (setHeight), and the right edge of the settings sets their width (setSide). Every function returns a new
   layout; layoutOf takes a saved one, keeping what is valid (the page keeps it in the browser, 490-panel-layout.ts).
   The first layout is the page as it has always been. */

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
/** The most panels side by side in a row */
export const MAX_IN_ROW = 3;
/** The limits of the height of a drawing, of the width of the settings (px), and of the width of a panel in its row */
export const HEIGHT = { min: 120, max: 1200 },
  SIDE = { min: 260, max: 900, first: 340 };
const WEIGHT = { min: 0.15, max: 6 };

/** A layout: the rows of panels, the share of each panel in the width of its row (relative), the heights of the
 *  drawings set by hand (px), the width of the settings set by hand (0: the first width), and the panels not shown
 *  (the menu Plots to show; a panel shown appears when the settings use it) */
export interface Layout {
  rows: PanelId[][];
  off: PanelId[];
  weights: Partial<Record<PanelId, number>>;
  heights: Partial<Record<PanelId, number>>;
  side: number;
}

/** The first layout: one panel in a row, but the phase plane and the eigenvalues side by side */
export function defaultLayout(): Layout {
  return {
    rows: PANEL_IDS.flatMap(id =>
      id === 'eigPanel' ? [] : [id === 'phasePanel' ? [id, 'eigPanel' as PanelId] : [id]],
    ),
    off: [],
    weights: { phasePanel: 1, eigPanel: 1.4 },
    heights: {},
    side: 0,
  };
}
/** The share of a panel in the width of its row */
export const weightOf = (l: Layout, id: PanelId) => l.weights[id] ?? 1;
const copy = (l: Layout): Layout => ({
  rows: l.rows.map(r => [...r]),
  off: [...l.off],
  weights: { ...l.weights },
  heights: { ...l.heights },
  side: l.side,
});
const isPanel = (x: unknown): x is PanelId => (PANEL_IDS as readonly unknown[]).includes(x);
const within = (x: unknown, lim: { min: number; max: number }) =>
  typeof x === 'number' && Number.isFinite(x) && x >= lim.min && x <= lim.max;

/** A layout from a saved one (or anything): its rows of known panels, each once and at most MAX_IN_ROW in a row, the
 *  panels it lacks in rows of their own at the end, and the widths, heights and width of the settings within their
 *  limits; the rest from the first layout */
export function layoutOf(saved: unknown): Layout {
  const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>,
    l = defaultLayout();
  if (!Array.isArray(o.rows)) return l;
  const seen = new Set<PanelId>(),
    rows: PanelId[][] = [];
  for (const r of o.rows) {
    if (!Array.isArray(r)) continue;
    const row: PanelId[] = [];
    for (const id of r)
      if (isPanel(id) && !seen.has(id) && row.length < MAX_IN_ROW) {
        row.push(id);
        seen.add(id);
      }
    if (row.length) rows.push(row);
  }
  for (const id of PANEL_IDS) if (!seen.has(id)) rows.push([id]);
  l.rows = rows;
  for (const [f, lim] of [
    ['weights', WEIGHT],
    ['heights', HEIGHT],
  ] as const) {
    const v = o[f];
    if (v && typeof v === 'object')
      for (const [id, x] of Object.entries(v)) if (isPanel(id) && within(x, lim)) l[f][id] = x as number;
  }
  if (within(o.side, SIDE)) l.side = o.side as number;
  if (Array.isArray(o.off)) l.off = PANEL_IDS.filter(id => (o.off as unknown[]).includes(id));
  return l;
}

// the row and the place in it of a panel
const placeOf = (l: Layout, id: PanelId) => {
  const row = l.rows.findIndex(r => r.includes(id));
  return { row, at: row < 0 ? -1 : l.rows[row].indexOf(id) };
};
/** Moves a panel into the row `row` before the panel at `at` (at the end when `at` is past it), or, with newRow, into a
 *  new row put before the row `row` (row = the number of rows: at the end); in another row it takes an equal share.
 *  A row that is full refuses the panel (the layout is returned unchanged); a row left empty is removed. */
export function movePanel(l: Layout, id: PanelId, to: { row: number; at?: number; newRow?: boolean }): Layout {
  const from = placeOf(l, id);
  if (from.row < 0 || to.row < 0 || to.row > l.rows.length) return l;
  const target = to.newRow ? null : l.rows[to.row];
  if (!to.newRow && (!target || (to.row !== from.row && target.length >= MAX_IN_ROW))) return l;
  const n = copy(l),
    marker = n.rows[to.row];
  n.rows[from.row].splice(from.at, 1);
  // in another row the panel takes an equal share again
  if (to.newRow || to.row !== from.row) delete n.weights[id];
  if (to.newRow) n.rows.splice(to.row, 0, [id]);
  else {
    // `at` counts the panels of the row before the move: past the panel moved, one less after it is taken out
    const at = to.at === undefined ? marker.length : to.row === from.row && to.at > from.at ? to.at - 1 : to.at;
    marker.splice(Math.min(at, marker.length), 0, id);
  }
  n.rows = n.rows.filter(r => r.length);
  return n;
}
/** Moves a panel one step (the arrow keys): left or right within its row; up or down into the row above or below (at
 *  its end), or into a new row there when that row is full or the panel is alone at the edge of the rows */
export function stepPanel(l: Layout, id: PanelId, dir: 'left' | 'right' | 'up' | 'down'): Layout {
  const { row, at } = placeOf(l, id);
  if (row < 0) return l;
  if (dir === 'left' || dir === 'right') {
    const to = at + (dir === 'left' ? -1 : 2);
    return to < 0 || to > l.rows[row].length ? l : movePanel(l, id, { row, at: to });
  }
  const alone = l.rows[row].length === 1,
    other = row + (dir === 'up' ? -1 : 1);
  if (other < 0 || other >= l.rows.length)
    return alone ? l : movePanel(l, id, { row: dir === 'up' ? row : row + 1, newRow: true });
  if (l.rows[other].length >= MAX_IN_ROW)
    return movePanel(l, id, { row: dir === 'up' ? other : other + 1, newRow: true });
  return movePanel(l, id, { row: other });
}
/** Shares the width of two panels side by side between them: the first gets the fraction f (0–1) of their width
 *  (within the limits of a share) */
export function resizeBorder(l: Layout, a: PanelId, b: PanelId, f: number): Layout {
  const sum = weightOf(l, a) + weightOf(l, b),
    wa = Math.min(Math.max(f * sum, WEIGHT.min), sum - WEIGHT.min),
    n = copy(l);
  n.weights[a] = wa;
  n.weights[b] = sum - wa;
  return n;
}
/** The widths of two panels side by side back to their first shares */
export function resetBorder(l: Layout, a: PanelId, b: PanelId): Layout {
  const first = defaultLayout().weights,
    n = copy(l);
  for (const id of [a, b]) {
    if (first[id]) n.weights[id] = first[id];
    else delete n.weights[id];
  }
  return n;
}
/** Shows a panel or not (the menu Plots to show) */
export function setShown(l: Layout, id: PanelId, on: boolean): Layout {
  const n = copy(l);
  n.off = PANEL_IDS.filter(p => (p === id ? !on : n.off.includes(p)));
  return n;
}
/** Sets the height of the drawing of a panel (null: back to its first height), within HEIGHT */
export function setHeight(l: Layout, id: PanelId, h: number | null): Layout {
  const n = copy(l);
  if (h === null) delete n.heights[id];
  else n.heights[id] = Math.round(Math.min(Math.max(h, HEIGHT.min), HEIGHT.max));
  return n;
}
/** Sets the width of the settings (0: back to the first width), within SIDE and leaving `room` px for the views */
export function setSide(l: Layout, w: number, room = Infinity): Layout {
  const n = copy(l);
  n.side = w === 0 ? 0 : Math.round(Math.max(SIDE.min, Math.min(w, SIDE.max, room)));
  return n;
}
