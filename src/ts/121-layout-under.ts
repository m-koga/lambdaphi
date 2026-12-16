// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Panels under the settings panel (as in SigmaOmega) =================
   A panel can be placed under the settings panel, at its width (the button ⇤ of its title, or dragging its handle ⠿
   onto the settings panel), and goes back to its place in the views (⇥, or dragging it there: movePanel of
   115-layout.ts). The views always keep one panel. The page shows them, and hides them while the settings panel is
   folded (490-panel-layout.ts). */
import type { PanelId } from './057-panels.ts';
import type { Layout } from './115-layout.ts';

/** Whether a panel may be placed under the settings panel: one of the panels shown (`shown`) stays in the views */
export const canLeaveViews = (l: Layout, id: PanelId, shown: readonly PanelId[]) =>
  l.under.includes(id) || shown.some(p => p !== id && !l.under.includes(p));
/** Places a panel under the settings panel before the index-th one shown there (at the end when index is past them),
 *  or (index null) back into the views; refused (the layout returned unchanged) when it would leave the views empty */
export function moveUnder(l: Layout, id: PanelId, index: number | null, shown: readonly PanelId[]): Layout {
  const under = l.under.filter(p => p !== id);
  if (index !== null) {
    if (!canLeaveViews(l, id, shown)) return l;
    const on = under.filter(p => shown.includes(p));
    under.splice(index >= on.length ? under.length : under.indexOf(on[index]), 0, id);
  } else if (under.length === l.under.length) return l;
  return { ...l, under };
}
/** Moves a panel under the settings panel one step up or down among those shown there (the arrow keys) */
export function stepUnder(l: Layout, id: PanelId, dir: 'up' | 'down', shown: readonly PanelId[]): Layout {
  const on = l.under.filter(p => p === id || shown.includes(p)),
    at = on.indexOf(id) + (dir === 'up' ? -1 : 1);
  return at < 0 || at >= on.length ? l : moveUnder(l, id, at, shown);
}
