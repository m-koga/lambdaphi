// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The view of the time response =================
   The curves chosen in the settings (states, outputs, inputs; the response of the model before linearization dotted;
   with digital control the values at the samples; the reference and the disturbance of a servo system; the guides
   of the specifications), under them the held responses (Compare & reset). */
import { $, esc } from './400-dom.ts';
import { COLORS, type Curve, drawPlot } from './410-plot.ts';
import { type Settings, type System } from './060-state.ts';
import { T } from './020-i18n.ts';
import { addView } from './411-panel-views.ts';
import { heldCurves, type Response } from './070-response.ts';
import { specLimits } from './109-specs.ts';
import { clearPanel, OPEN_COLOR } from './413-view-html.ts';

// the held responses (Compare & reset), put first so that the current response is drawn over them: the kinds of
// series shown (states, outputs, inputs), with the label of the response in their names, and one entry each in the
// legend
function addHeld(curves: Curve[], legend: string[], st: Settings) {
  const held = heldCurves(st.plot, n => T('Held {n}', { n }));
  curves.push(...held.curves);
  for (const h of held.legend) legend.push(`<span><i style="border-color:${h.color}"></i>${esc(h.label)}</span>`);
}
/** Draws the time response: the curves chosen in the settings, each with its entry in the legend; nl, the response
 *  of the model before linearization, dotted in the same colours; under them, the held responses (Compare & reset),
 *  each in its grey with one entry in the legend */
function drawTime(
  sys: System,
  r: Response,
  st: Settings,
  nl: Response | null,
  joined: { r: number[]; d: number[] } | null = null,
  servo = false,
  ks: number[] | null = null,
  cont: Response | null = null,
  guides: { x?: number; y?: number }[] = [],
) {
  const curves: Curve[] = [],
    legend: string[] = [];
  let c = 0;
  addHeld(curves, legend, st);
  // with digital control: the values at the samples as dots (when they are not too many), and the same series
  // under the continuous-time control, pale
  const dots = ks && ks.length <= 200 ? ks : null;
  const add = (vals: number[][], other: number[][] | null, names: string[], dash: boolean, ctn?: number[][]) =>
    names.forEach((name, i) => {
      const color = COLORS[c++ % COLORS.length];
      curves.push({ x: r.t, y: vals.map(v => v[i]), color, dash, name });
      legend.push(`<span><i class="${dash ? 'dash' : ''}" style="border-color:${color}"></i>${esc(name)}</span>`);
      if (dots && !(vals === r.u))
        curves.push({ x: dots.map(k => r.t[k]), y: dots.map(k => vals[k][i]), color, dots: true, name });
      if (cont && ctn) {
        curves.push({
          x: cont.t,
          y: ctn.map(v => v[i]),
          color,
          faint: true,
          name: T('{name} (continuous-time control)', { name }),
        });
        legend.push(
          `<span><i class="faint" style="border-color:${color}"></i>${esc(T('{name} (continuous-time control)', { name }))}</span>`,
        );
      }
      if (nl && other) {
        curves.push({
          x: nl.t,
          y: other.map(v => v[i]),
          color,
          dot: true,
          name: T('{name} (before linearization)', { name }),
        });
        legend.push(
          `<span><i class="dot" style="border-color:${color}"></i>${esc(T('{name} (before linearization)', { name }))}</span>`,
        );
      }
    });
  if (st.plot.x) add(r.x, nl && nl.x, sys.states, false, cont?.x);
  // the estimates of an observer: the colours of the states, dash-dot
  const xhat = (r as { xhat?: number[][] }).xhat;
  if (st.plot.x && xhat && st.observer !== 'none')
    sys.states.forEach((name, i) => {
      const color = COLORS[i % COLORS.length];
      curves.push({ x: r.t, y: xhat.map(v => v[i]), color, dashdot: true, name: T('{name} (estimate)', { name }) });
      legend.push(
        `<span><i class="dashdot" style="border-color:${color}"></i>${esc(T('{name} (estimate)', { name }))}</span>`,
      );
    });
  if (st.plot.y) add(r.y, nl && nl.y, sys.outputs, true, cont?.y);
  if (st.plot.u) add(r.u, null, sys.inputs, true, cont?.u);
  // the reference of a servo with the outputs, and the disturbance with the inputs (grey)
  const grey = (vals: number[], name: string, dot: boolean) => {
    curves.push({ x: r.t, y: vals, color: OPEN_COLOR, dash: !dot, dot, name });
    legend.push(`<span><i class="${dot ? 'dot' : 'dash'}" style="border-color:${OPEN_COLOR}"></i>${esc(name)}</span>`);
  };
  if (joined && servo && st.plot.y) grey(joined.r, T('r (reference)'), false);
  if (joined && st.dist.kind !== 'none' && st.plot.u) grey(joined.d, T('d (disturbance)'), true);
  drawPlot($<HTMLCanvasElement>('timePlot'), {
    curves,
    xLabel: T('Time t (s)'),
    yLabel: '',
    guides: st.plot.y ? guides : [],
  });
  $('timeLegend').innerHTML = legend.join('');
}
addView('timePanel', {
  draw: (r, run, st) =>
    r
      ? drawTime(
          r.sys,
          r.response,
          st,
          r.nonlinear,
          r.time.servo,
          run.sim!.actServo,
          r.time.ks,
          r.time.continuous,
          specLimits(r, st).guides,
        )
      : clearPanel('timePlot', 'timeLegend'),
});
