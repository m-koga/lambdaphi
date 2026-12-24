// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The view of the observer =================
   The panel of the observer of the continuous-time control (that of digital control is in its own panel,
   433-digital-view.ts): its gain and poles, the error of the estimate at the end, and with a control the poles of the
   whole loop and the controller it makes as a transfer function; the error of the estimate e = x − x̂ against time,
   which follows ė = (A − LC)e whatever the control is, and the separation of the poles of the whole loop into those of
   the control and those of the observer; or the error of its text. */
import { T } from './020-i18n.ts';
import type { Complex } from './030-matrix.ts';
import type { InputError } from './040-parser.ts';
import { fmt } from './045-format.ts';
import type { System } from './060-state.ts';
import { type Observer } from './096-observer.ts';
import type { Servo } from './097-servo.ts';
import { observerFacts, type ObserverResponse } from './098-observer-loop.ts';
import { $, esc } from './400-dom.ts';
import { addView } from './411-panel-views.ts';
import { fracHtml, complexList, errorHtml, matHtml, polyHtml } from './413-view-html.ts';
import { drawError, separationRow } from './419-observer-error.ts';

/** Shows the error of the observer (or nothing) in place of the observer */
const observerError = (e: InputError | undefined) => void ($('obsInfo').innerHTML = errorHtml(e));

/** Shows the observer: its gain L (and the weights of the outputs used), its poles and characteristic polynomial,
 *  the largest estimation error at the end; with a control, the poles of the whole loop and the controller from
 *  each measured output to the input as a transfer function */
function drawObserver(
  sys: System,
  o: Observer,
  s: Servo | null,
  poles: { loop: Complex[] | null; closed: Complex[] | null },
  response: ObserverResponse,
) {
  const loop = poles.loop,
    { poles: obsPoles, poly: clean, err, controllers } = observerFacts(sys, o, s, response),
    rowsTf = controllers
      .map(
        ({ y, num, den }) =>
          `<tr><th>${esc(T('Controller from {y} to {u}', { y, u: sys.inputs[0] }))}</th><td colspan="2">${fracHtml(num, den)}</td></tr>`,
      )
      .join('');
  $('obsInfo').innerHTML =
    `<div class="mats">${matHtml('L', o.L)}</div>` +
    `<table class="facts">` +
    `<tr><th>${esc(T('Kind'))}</th><td colspan="2">${esc(o.kind === 'full' ? T('Full-order observer') : T('Reduced-order observer'))} (${esc(T('{n} states', { n: o.no }))})</td></tr>` +
    (o.g.length > 1
      ? `<tr><th>${esc(T('Weights of the outputs'))}</th><td colspan="2">[${o.g.map(v => fmt(v)).join(', ')}]</td></tr>`
      : '') +
    `<tr><th>${esc(T('Poles of the observer'))}</th><td colspan="2">${complexList(obsPoles)}</td></tr>` +
    `<tr><th>${esc(T('Characteristic polynomial'))}</th><td colspan="2">${polyHtml(clean)}</td></tr>` +
    `<tr><th>${esc(T('|x − x̂| at the end'))}</th><td colspan="2">${err.map((e, i) => `${esc(sys.states[i])}: ${fmt(e)}`).join(', ')}</td></tr>` +
    (loop ? `<tr><th>${esc(T('Poles of the whole loop'))}</th><td colspan="2">${complexList(loop)}</td></tr>` : '') +
    (loop && poles.closed ? separationRow(loop, poles.closed, obsPoles) : '') +
    rowsTf +
    `</table>`;
}

// the observer: shown with an observer of the continuous-time control (that of digital control is in its own panel)
addView('obsPanel', {
  draw: (r, run, st) => {
    $('obsPanel').hidden = !run.ob || !!run.dg;
    if (!r || r.dig) return;
    if (r.obs) {
      drawObserver(
        r.sys,
        r.obs,
        r.servo && r.K ? r.servo : null,
        { loop: r.loopEigs, closed: r.closedEigs },
        r.response as ObserverResponse,
      );
    } else observerError(run.ob?.errors.obsPoles ?? run.ob?.errors.xhat0);
    drawError(r.sys, r.obs, r.response, st);
  },
});
