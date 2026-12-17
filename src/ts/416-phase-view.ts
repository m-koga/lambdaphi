// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The view of the phase plane =================
   The trajectory of two states chosen; for a system of two states, the vector field and the directions of the
   eigenvectors too (hidden when the system has fewer than two states). */
import { $ } from './400-dom.ts';
import { COLORS, type Curve, drawPlot } from './410-plot.ts';
import { type Settings, type System } from './060-state.ts';
import { T } from './020-i18n.ts';
import { addView } from './411-panel-views.ts';
import type { Response } from './070-response.ts';
import { type Complex, eigenvector } from './030-matrix.ts';
import { clearPanel } from './413-view-html.ts';

/** Draws the trajectory of two states in the phase plane; for a system of two states, also the vector field of the
 *  system without input and the directions of the eigenvectors of its real eigenvalues */
function drawPhase(sys: System, eigs: Complex[], r: Response, st: Settings, nl: Response | null, plain = false) {
  const i = Math.min(st.phase.x, sys.n - 1),
    j = Math.min(st.phase.y, sys.n - 1),
    // the arrows and eigenvectors only for a system with no input of its own (not with a reference or disturbance)
    two = sys.n === 2 && i !== j && !plain,
    curves: Curve[] = [{ x: r.x.map(v => v[i]), y: r.x.map(v => v[j]), color: COLORS[0] }];
  if (nl) curves.push({ x: nl.x.map(v => v[i]), y: nl.x.map(v => v[j]), color: COLORS[0], dot: true });
  const lines = two
    ? eigs
        .filter((e, k) => Math.abs(e.im) < 1e-12 && eigs.findIndex(f => Math.abs(f.re - e.re) < 1e-9) === k)
        .map(e => {
          const v = eigenvector(sys.A, e.re);
          return { dx: v[i], dy: v[j], color: COLORS[1] };
        })
    : [];
  drawPlot($<HTMLCanvasElement>('phasePlot'), {
    curves,
    marks: [{ x: r.x[0][i], y: r.x[0][j], color: COLORS[0] }],
    xLabel: sys.states[i],
    yLabel: sys.states[j],
    origin: true,
    lines,
    ...(two
      ? {
          field: (x: number, y: number) =>
            [sys.A[i][i] * x + sys.A[i][j] * y, sys.A[j][i] * x + sys.A[j][j] * y] as [number, number],
        }
      : {}),
  });
  $('phaseNote').textContent = two
    ? T(
        '× is the initial state. The arrows show dx/dt without input; the dotted lines are the directions of the eigenvectors of the real eigenvalues.',
      )
    : T('× is the initial state.');
}
// the phase plane: for two states or more (hidden when the settings have an error)
addView('phasePanel', {
  draw: (r, run, st) => {
    $('phasePanel').hidden = !r || r.sys.n < 2;
    if (!r) return clearPanel('phasePlot', 'phaseNote');
    const { sys, dig, closed, closedEigs, eigs } = r;
    if (sys.n >= 2)
      drawPhase(
        dig ? sys : (closed ?? sys),
        dig ? eigs : (closedEigs ?? eigs),
        r.response,
        st,
        r.nonlinear,
        run.sim!.joined || !!dig,
      );
  },
});
