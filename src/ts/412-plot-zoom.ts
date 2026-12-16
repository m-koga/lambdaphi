// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The zoom of the plots and their tooltips =================
   On every plot (canvas.plot): the wheel zooms about the pointer (Shift: the horizontal axis alone, Alt: the vertical
   one; a plane both), a drag moves the plot, a double-click shows the whole plot again, and the pointer near a point
   of a curve or a mark shows its values in a tooltip. A drag that a panel takes for itself (a pole dragged on the
   eigenvalues: its pointerdown is marked defaultPrevented) does not move the plot, and the click that ends a drag
   is not passed on (a click on the pole locus puts a value in the settings). The buttons of the plots (＋, −, the
   whole plot, PNG) are in 448-export.ts. */
import { T } from './020-i18n.ts';
import { fmt } from './080-scenario.ts';
import { $ } from './400-dom.ts';
import { fitPlot, panPlot, pointNear, zoomPlot } from './410-plot.ts';

// the drag that moves a plot: its canvas, the last place of the pointer, and whether it moved
let drag: { canvas: HTMLCanvasElement; x: number; y: number; moved: boolean } | null = null;
// the click that ends a drag that moved, not passed on
let swallow = false;

/** The plot under a pointer event (null: none) */
export const plotAt = (e: Event) => ((e.target as HTMLElement)?.closest?.('canvas.plot') as HTMLCanvasElement) ?? null;
// the place of a pointer on a canvas (CSS pixels)
function at(canvas: HTMLCanvasElement, e: MouseEvent) {
  const r = canvas.getBoundingClientRect();
  return { px: e.clientX - r.left, py: e.clientY - r.top };
}

// the tooltip of the point near the pointer, beside it
function showTip(canvas: HTMLCanvasElement, e: PointerEvent) {
  const tip = $('plotTip'),
    { px, py } = at(canvas, e),
    p = pointNear(canvas, px, py);
  if (!p) {
    tip.hidden = true;
    return;
  }
  const xl = p.plane ? T('Re') : p.xLabel || 'x',
    yl = p.plane ? T('Im') : p.name || p.yLabel || 'y';
  tip.textContent = `${xl}: ${fmt(p.x)}\n${yl}: ${fmt(p.y)}`;
  tip.style.borderColor = p.color;
  tip.hidden = false;
  // beside the pointer, kept in the window
  const w = tip.offsetWidth,
    h = tip.offsetHeight,
    x = e.clientX + 14 + w > innerWidth ? e.clientX - 14 - w : e.clientX + 14,
    y = Math.max(4, e.clientY - h - 10);
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
}

function onWheel(e: WheelEvent) {
  const c = plotAt(e);
  if (!c) return;
  e.preventDefault();
  const { px, py } = at(c, e),
    f = Math.exp(Math.max(-0.5, Math.min(0.5, -e.deltaY * 0.0015)));
  zoomPlot(c, f, px, py, { x: !e.altKey, y: !e.shiftKey });
  $('plotTip').hidden = true;
}
function onDown(e: PointerEvent) {
  const c = plotAt(e);
  if (!c || e.button !== 0 || e.defaultPrevented) return;
  drag = { canvas: c, x: e.clientX, y: e.clientY, moved: false };
}
function onMove(e: PointerEvent) {
  if (drag && e.buttons & 1) {
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    drag.canvas.style.cursor = 'grabbing';
    panPlot(drag.canvas, dx, dy);
    drag.x = e.clientX;
    drag.y = e.clientY;
    $('plotTip').hidden = true;
    return;
  }
  const c = plotAt(e);
  if (c) showTip(c, e);
  else $('plotTip').hidden = true;
}
function onUp() {
  if (!drag) return;
  if (drag.moved) {
    swallow = true;
    drag.canvas.style.cursor = '';
    // a click comes at once after the pointerup, if it comes at all
    setTimeout(() => (swallow = false), 0);
  }
  drag = null;
}

/** Sets up the zoom and the tooltips of every plot (once, at start-up) */
export function initPlotZoom() {
  document.addEventListener('wheel', onWheel, { passive: false });
  document.addEventListener('pointerdown', onDown);
  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', onUp);
  document.addEventListener('pointercancel', onUp);
  document.addEventListener(
    'click',
    e => {
      if (!swallow) return;
      swallow = false;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );
  document.addEventListener('dblclick', e => {
    const c = plotAt(e);
    if (c) fitPlot(c);
  });
}
