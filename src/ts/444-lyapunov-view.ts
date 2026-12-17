// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The view of Lyapunov's method =================
   For the matrix F of the free motion (A, or the closed loop with a state feedback or a servo system: that of the
   panel Modes, 116-modes.ts) and the Q written (empty: I), the solution P of FᵀP + PF = −Q (129-lyapunov.ts), its
   eigenvalues and what they say; V(x(t)) along the free motion from x(0); and for two states the level curves of V
   with the motion crossing them inwards. Q is kept while the page is open. */
import { T } from './020-i18n.ts';
import { eye } from './030-matrix.ts';
import type { InputError } from './040-parser.ts';
import { fmt } from './045-format.ts';
import type { Settings } from './060-state.ts';
import { parseWeight } from './093-lqr.ts';
import type { Result } from './102-results.ts';
import { modeSystemOf } from './116-modes.ts';
import { freeMotion, levelCurve, lyapunovOf, quadForm } from './129-lyapunov.ts';
import { $, esc } from './400-dom.ts';
import { COLORS, type Curve, drawPlot } from './410-plot.ts';
import { addView } from './411-panel-views.ts';
import { errorHtml, factRow, matHtml } from './413-view-html.ts';

// the Q written (empty: the identity)
let written = '';

/** Shows P and what it says, V along the free motion, and for two states its level curves */
function drawLyapunov(r: Result | null, st: Settings) {
  const info = $('lyapInfo'),
    vPlot = $<HTMLCanvasElement>('lyapPlot'),
    plane = $<HTMLCanvasElement>('lyapPlane');
  vPlot.hidden = plane.hidden = true;
  if (!r) {
    info.innerHTML = '';
    return;
  }
  const ms = modeSystemOf(r, st),
    n = ms.F.length;
  let res: ReturnType<typeof lyapunovOf>;
  try {
    res = lyapunovOf(ms.F, written.trim() ? parseWeight(written, n, 'Q', true) : eye(n));
  } catch (e) {
    info.innerHTML = errorHtml(e as InputError);
    return;
  }
  const { P, eigP, definite } = res;
  info.innerHTML =
    `<table class="facts">` +
    factRow(T('Of'), esc(ms.closed ? T('the closed loop (F of the panel Modes)') : T('A (no control)'))) +
    factRow(T('Eigenvalues of P'), esc(eigP.map(x => fmt(x)).join(', '))) +
    `</table><div class="mats">${matHtml('P', P)}</div>` +
    `<p class="verdict ${definite ? 'stable' : 'unstable'}">${esc(
      definite
        ? T(
            'P is positive definite: V(x) = xᵀPx is positive and decreases along every motion (dV/dt = −xᵀQx), so the system is asymptotically stable.',
          )
        : T('P is not positive definite: the system is not asymptotically stable.'),
    )}</p>`;
  // V along the free motion from x(0)
  const m = freeMotion(ms.F, ms.x0, st.tEnd),
    V = m.x.map(x => quadForm(P, x));
  if (!ms.x0.some(x => x !== 0)) {
    info.innerHTML += `<p class="note">${esc(T('Write x(0) to see V(x(t)) along the free motion.'))}</p>`;
    return;
  }
  vPlot.hidden = false;
  drawPlot(vPlot, {
    curves: [{ x: m.t, y: V, color: COLORS[1], name: 'V(x(t))' }],
    xLabel: T('Time t (s)'),
    yLabel: 'V(x(t))',
    origin: true,
  });
  if (n !== 2 || !definite) return;
  // two states: the level curves V = c through the motion, and the motion
  plane.hidden = false;
  const levels: Curve[] = [1, 0.5, 0.25, 0.1].map(k => ({
    ...levelCurve(P, k * V[0]),
    color: '#9a9ea6',
    dash: true,
    name: `V = ${fmt(k * V[0])}`,
  }));
  drawPlot(plane, {
    curves: [...levels, { x: m.x.map(x => x[0]), y: m.x.map(x => x[1]), color: COLORS[1], name: T('Free motion') }],
    xLabel: ms.states[0],
    yLabel: ms.states[1],
    origin: true,
  });
}

addView('lyapPanel', {
  draw: (r, _run, st) => drawLyapunov(r, st),
  init: ({ change }) =>
    $('lyapQ').addEventListener('change', () => {
      if ($<HTMLInputElement>('lyapQ').value === written) return;
      written = $<HTMLInputElement>('lyapQ').value;
      change();
    }),
});
