// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= Moving the poles of the closed loop by dragging them in the plot of the poles =================
   With the gain K placed from the poles, a red × can be dragged: a real pole moves along the real axis, a complex
   pair moves together (the conjugate follows). The poles are rounded to a step that suits the scale of the plot and
   written back into the text of the poles, so that the response follows as they move. An eigenvalue no gain moves
   (not controllable for K, not observable for L: framed in the plot, 091-kalman.ts) stays: pressed, it says why. */
import { type Complex, transpose } from './030-matrix.ts';
import { S } from './060-state.ts';
import { systemOf } from './062-system-of.ts';
import { among, fixedEigs } from './091-kalman.ts';
import { parsePoles, polesText } from './095-feedback.ts';
import { setText } from './110-settings-changes.ts';
import { T } from './020-i18n.ts';
import { $, toast } from './400-dom.ts';
import { frameOf } from './410-plot.ts';
import { addSetup } from './411-panel-views.ts';

/** The pixels within which a press picks a pole */
const PICK = 10;
// a round step of about 1/100 of the width of the plot, as a value
function stepOf(px: number): number {
  const raw = Math.abs(px),
    p = 10 ** Math.floor(Math.log10(raw || 1));
  return [1, 2, 5, 10].map(k => k * p).find(s => s >= raw)!;
}
// the lists of poles that can be dragged: those of the control (red) and of the observer (blue)
type Field = 'poles' | 'obsPoles';
const fields = (): Field[] =>
  S.sample.on
    ? []
    : [
        ...(S.control !== 'none' && S.gainBy === 'poles' ? (['poles'] as const) : []),
        ...(S.observer !== 'none' ? (['obsPoles'] as const) : []),
      ];

// the eigenvalues no gain of the list moves: not controllable (the poles of the control), not observable (of the
// observer)
function fixedOf(field: Field): Complex[] {
  const sys = systemOf(S).sys;
  if (!sys) return [];
  return field === 'poles' ? fixedEigs(sys.A, sys.B) : fixedEigs(transpose(sys.A), transpose(sys.C));
}

// the plot of the poles connected to the dragging (once, at start-up); update: what draws the page again
function initPoleDrag(update: () => void) {
  const canvas = $<HTMLCanvasElement>('eigPlot');
  let drag: { field: Field; poles: Complex[]; k: number; pair: number } | null = null;
  const at = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { px: e.clientX - r.left, py: e.clientY - r.top };
  };
  const polesNow = (field: Field): Complex[] | null => {
    try {
      return parsePoles(S[field]);
    } catch {
      return null;
    }
  };
  // the nearest pole within PICK pixels, of any list
  const pick = (f: NonNullable<ReturnType<typeof frameOf>>, px: number, py: number) => {
    let best: { field: Field; poles: Complex[]; k: number } | null = null,
      dist = PICK;
    for (const field of fields()) {
      const poles = polesNow(field);
      poles?.forEach((p, i) => {
        const d = Math.hypot(f.X(p.re) - px, f.Y(p.im) - py);
        if (d <= dist) [best, dist] = [{ field, poles, k: i }, d];
      });
    }
    return best as { field: Field; poles: Complex[]; k: number } | null;
  };
  canvas.addEventListener('pointerdown', e => {
    const f = frameOf(canvas);
    if (!f) return;
    const { px, py } = at(e),
      hit = pick(f, px, py);
    if (!hit) return;
    const { field, poles, k } = hit,
      p = poles[k];
    if (among(p, fixedOf(field))) {
      toast(
        field === 'poles'
          ? T('This pole cannot be moved: its mode is not controllable, and no K moves it.')
          : T('This pole cannot be moved: its mode is not observable, and no L moves it.'),
      );
      return;
    }
    const pair = p.im === 0 ? -1 : poles.findIndex((q, i) => i !== k && q.re === p.re && q.im === -p.im);
    drag = { field, poles, k, pair };
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    const f = frameOf(canvas);
    if (!f) return;
    const { px, py } = at(e);
    if (!drag) {
      // the cursor shows where a pole can be picked
      const h = pick(f, px, py);
      canvas.style.cursor = !h ? '' : among(h.poles[h.k], fixedOf(h.field)) ? 'not-allowed' : 'grab';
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
    setText(drag.field, polesText(drag.poles, 6));
    $<HTMLInputElement>(drag.field).value = S[drag.field];
    update();
  });
  const end = () => {
    drag = null;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

addSetup(({ change }) => initPoleDrag(change));
