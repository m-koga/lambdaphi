// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The error of the estimate of an observer, and the separation of the poles =================
   Drawn in the panel of the observer (439-observer-view.ts): the error e = x − x̂ of each state against time, with
   what it follows (ė = (A − LC)e for a full-order observer, whatever the control and the input are), and whether the
   poles of the whole loop are those of the control and those of the observer (the separation principle). */
import { T } from './020-i18n.ts';
import { type Complex, eig } from './030-matrix.ts';
import type { Settings, System } from './060-state.ts';
import type { Response } from './070-response.ts';
import { withoutFixed } from './091-kalman.ts';
import type { Observer } from './096-observer.ts';
import type { ObserverResponse } from './098-observer-loop.ts';
import { $, esc } from './400-dom.ts';
import { COLORS, drawPlot } from './410-plot.ts';
import { complexList } from './413-view-html.ts';

// the separation: the poles of the whole loop are those of the control and those of the observer (each once)
export function separationRow(loop: Complex[], closed: Complex[], observer: Complex[]): string {
  const left = withoutFixed(loop, [...closed, ...observer]),
    ok = !!left && left.length === 0;
  return `<tr><th>${esc(T('Separation'))}</th><td colspan="2"><span class="${ok ? 'yes' : 'no'}">${ok ? '✓' : '✗'}</span> ${esc(
    ok
      ? T(
          'The poles of the whole loop are the poles of the control and the poles of the observer: they are designed apart.',
        )
      : T('The poles of the whole loop are not those of the control and of the observer.'),
  )}</td></tr>`;
}
/** Draws the error of the estimate e = x − x̂ of each state against time, and says what it follows (hidden without
 *  an observer, its poles in error) */
export function drawError(sys: System, o: Observer | null, response: Response, st: Settings) {
  $('obsErr').hidden = !o;
  if (!o) return;
  const r = response as ObserverResponse,
    curves = sys.states.map((name, i) => ({
      x: r.t,
      y: r.x.map((x, k) => x[i] - r.xhat[k][i]),
      color: COLORS[i % COLORS.length],
      // the estimate: the hat on the letter of the name (x̂1, ω̂)
      name: `${name} − ${[...name][0]}\u0302${[...name].slice(1).join('')}`,
    }));
  drawPlot($<HTMLCanvasElement>('obsErrPlot'), { curves, xLabel: T('Time t (s)'), yLabel: 'e' });
  $('obsErrLegend').innerHTML = curves
    .map(c => `<span><i style="border-color:${c.color}"></i>${esc(c.name)}</span>`)
    .join('');
  const list = { list: complexList(eig(o.Ao)).replace(/<[^>]*>/g, '') },
    why =
      o.kind === 'full'
        ? T(
            'The error follows ė = (A − LC)e: it goes to zero with the poles of the observer {list}, whatever the control and the input are.',
            list,
          )
        : T(
            'The error of the states not measured follows the reduced-order observer: it goes to zero with its poles {list}, whatever the control and the input are.',
            list,
          );
  $('obsErrNote').textContent =
    why + (st.noise > 0 || st.mismatch ? ` ${T('With noise or a model error it does not go to zero.')}` : '');
}
