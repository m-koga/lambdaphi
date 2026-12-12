// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Moving the poles of the closed loop by dragging them in the plot of the poles =================
   With the gain K placed from the poles, a red × can be dragged: a real pole moves along the real axis, a complex
   pair moves together (the conjugate follows). The poles are rounded to a step that suits the scale of the plot and
   written back into the text of the poles, so that the response follows as they move. */
import type { Complex } from './030-matrix.ts';
import { S } from './060-state.ts';
import { parsePoles, polesText } from './095-feedback.ts';
import { $ } from './400-dom.ts';
import { frameOf } from './410-plot.ts';
import { update } from './440-update.ts';

/** The pixels within which a press picks a pole */
const PICK = 10;
// a round step of about 1/100 of the width of the plot, as a value
function stepOf(px: number): number {
  const raw = Math.abs(px),
    p = 10 ** Math.floor(Math.log10(raw || 1));
  return [1, 2, 5, 10].map(k => k * p).find(s => s >= raw)!;
}
const draggable = () => S.control === 'statefb' && S.gainBy === 'poles';

/** Connects the plot of the poles to the dragging (once, at start-up) */
export function initPoleDrag() {
  const canvas = $<HTMLCanvasElement>('eigPlot');
  let drag: { poles: Complex[]; k: number; pair: number } | null = null;
  const at = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { px: e.clientX - r.left, py: e.clientY - r.top };
  };
  const polesNow = (): Complex[] | null => {
    try {
      return parsePoles(S.poles);
    } catch {
      return null;
    }
  };
  canvas.addEventListener('pointerdown', e => {
    const f = frameOf(canvas),
      poles = draggable() ? polesNow() : null;
    if (!f || !poles) return;
    const { px, py } = at(e);
    let best = -1,
      dist = PICK;
    poles.forEach((p, i) => {
      const d = Math.hypot(f.X(p.re) - px, f.Y(p.im) - py);
      if (d <= dist) [best, dist] = [i, d];
    });
    if (best < 0) return;
    const p = poles[best],
      pair = p.im === 0 ? -1 : poles.findIndex((q, i) => i !== best && q.re === p.re && q.im === -p.im);
    drag = { poles, k: best, pair };
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    const f = frameOf(canvas);
    if (!f) return;
    const { px, py } = at(e);
    if (!drag) {
      // the cursor shows where a pole can be picked
      const poles = draggable() ? polesNow() : null;
      canvas.style.cursor = poles && poles.some(p => Math.hypot(f.X(p.re) - px, f.Y(p.im) - py) <= PICK) ? 'grab' : '';
      return;
    }
    const step = stepOf(f.x(px + 1) - f.x(px)),
      round = (v: number) => Math.round(v / step) * step,
      re = round(f.x(px)),
      p = drag.poles[drag.k];
    if (p.im === 0) p.re = re;
    else {
      // a complex pole stays off the real axis, on its own side
      const im = round(f.y(py));
      p.re = re;
      p.im = Math.sign(p.im) * Math.max(step, Math.abs(im));
      if (drag.pair >= 0) drag.poles[drag.pair] = { re: p.re, im: -p.im };
    }
    S.poles = polesText(drag.poles, 6);
    $<HTMLInputElement>('poles').value = S.poles;
    update();
  });
  const end = () => {
    drag = null;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}
