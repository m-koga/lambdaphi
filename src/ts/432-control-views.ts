// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The views of the control: state feedback and servo =================
   The panel of the state feedback and of the servo (the gain, the poles of the closed loop, the optimal regulator,
   the measures of the response against the specifications), or the error of its text. The observer has its own
   panel (439-observer-view.ts). */
import { T } from './020-i18n.ts';
import { type Complex, type Mat, mul, sub } from './030-matrix.ts';
import type { InputError } from './040-parser.ts';
import { fmt, fmtValue } from './045-format.ts';
import { charPoly, fromRoots } from './055-poly.ts';
import { traitsOf } from './059-kinds.ts';
import { type Settings, type System } from './060-state.ts';
import type { Servo, ServoMeasures } from './097-servo.ts';
import type { LqrInfo, Result } from './102-results.ts';
import { $, esc } from './400-dom.ts';
import { addView } from './411-panel-views.ts';
import { complexList, errorHtml, matHtml, polyHtml } from './413-view-html.ts';

/** Shows the state feedback: the gain K, the poles of the closed loop and its characteristic polynomial, and the
 *  largest input of the response (of the model before linearization too, if shown) */
function drawFeedback(
  sys: System,
  K: Mat,
  closedEigs: Complex[],
  maxU: number[],
  maxUnl: number[] | null,
  servo = false,
  lqr: LqrInfo | null = null,
  sampled = false,
) {
  // with the integrator the poles are those of the augmented system, and so is the polynomial
  const p = servo ? fromRoots(closedEigs) : charPoly(sub(sys.A, mul(sys.B, K))),
    big = Math.max(...p.map(Math.abs)),
    clean = p.map(c => (Math.abs(c) < 1e-10 * big ? 0 : c)),
    rowsU = sys.inputs
      .map(
        (u, i) =>
          `<tr><th>max |${esc(u)}|</th><td>${fmt(maxU[i])}</td>${maxUnl ? `<td>${fmt(maxUnl[i])}</td>` : ''}</tr>`,
      )
      .join('');
  const lqrRows = lqr
    ? `<tr><th>${esc(T('Least cost J = x(0)ᵀP x(0)'))}</th><td colspan="2">${fmt(lqr.J)}</td></tr>` +
      (lqr.rd
        ? `<tr><th>${esc(T('Smallest |1 + K(jωI − A)⁻¹B|'))}</th><td colspan="2">${fmt(lqr.rd.min)}${
            Number.isFinite(lqr.rd.w) ? ` (ω = ${fmt(lqr.rd.w)})` : ' (ω → ∞)'
          }</td></tr>`
        : '')
    : '';
  $('fbInfo').innerHTML =
    `<div class="mats">${lqr ? matHtml('P', lqr.P) : ''}${matHtml('K', K)}</div>` +
    `<table class="facts">` +
    lqrRows +
    (sampled
      ? `<tr><th></th><td colspan="2">${esc(T('The poles are in the panel of the digital control.'))}</td></tr>`
      : `<tr><th>${esc(T('Poles of the closed loop'))}</th><td colspan="2">${complexList(closedEigs)}</td></tr>` +
        `<tr><th>${servo ? esc(T('Characteristic polynomial')) : 'det(sI − A + BK)'}</th><td colspan="2">${polyHtml(clean)}</td></tr>`) +
    (maxUnl ? `<tr><th></th><td>${esc(T('linear model'))}</td><td>${esc(T('before linearization'))}</td></tr>` : '') +
    rowsU +
    `</table>`;
}

/** Adds the servo to the panel of the state feedback: N or the gain of the integrator, the output followed, and the
 *  measures of its response with the specifications met (✓) or not (✗) */
function drawServo(
  sys: System,
  s: Servo,
  m: ServoMeasures,
  st: Settings,
  nl: ServoMeasures | null,
  others: { name: string; v: number; nl: number | null }[] | null = null,
) {
  const many = sys.m > 1 || s.tracks.length > 1,
    out = s.tracks.length > 1 ? s.tracks.map(i => sys.outputs[i]).join(', ') : sys.outputs[s.track],
    gain = many
      ? `<tr><th></th><td colspan="2"><div class="mats">${
          traitsOf(s.mode).precomp
            ? matHtml('N', s.Nm!)
            : matHtml(
                'K<sub>I</sub> = −K<sub>z</sub>',
                s.Kz!.map(r => r.map(x => -x)),
                'K_I = -K_z',
              )
        }</div></td></tr>`
      : traitsOf(s.mode).precomp
        ? `<tr><th>N</th><td colspan="2">${fmt(s.N!)}</td></tr>`
        : `<tr><th>k<sub>I</sub> = −k<sub>z</sub></th><td colspan="2">${fmt(-s.kz!)}</td></tr>`,
    cell = (v: number, unit = '') => fmtValue(v, 4, unit),
    check = (v: number, lim: number) =>
      Number.isFinite(lim) ? (Number.isFinite(v) && v <= lim ? ' <b class="ok">✓</b>' : ' <b class="ng">✗</b>') : '',
    row = (name: string, f: (x: ServoMeasures) => number, lim = NaN, unit = '') =>
      `<tr><th>${name}</th><td>${cell(f(m), unit)}${check(f(m), lim)}</td>${
        nl ? `<td>${cell(f(nl), unit)}${check(f(nl), lim)}</td>` : ''
      }</tr>`;
  $('fbInfo').insertAdjacentHTML(
    'beforeend',
    `<table class="facts servo">` +
      gain +
      `<tr><th>${esc(T('Output followed'))}</th><td colspan="2">${esc(out)}${
        s.tracks.length > 1 ? ` (${esc(T('the reference to {name}', { name: sys.outputs[s.track] }))})` : ''
      }</td></tr>` +
      (nl ? `<tr><th></th><td>${esc(T('linear model'))}</td><td>${esc(T('before linearization'))}</td></tr>` : '') +
      row(esc(T('Final value')), x => x.final) +
      (others ?? [])
        .map(
          o =>
            `<tr><th>${esc(T('Final value of {name}', { name: o.name }))}</th><td>${fmt(o.v)}</td>${o.nl !== null ? `<td>${fmt(o.nl)}</td>` : ''}</tr>`,
        )
        .join('') +
      // an error below the accuracy of the response is shown as 0
      row(esc(T('Error r − y at the end')), x =>
        Math.abs(x.error) < 1e-6 * Math.max(1, Math.abs(x.final)) ? 0 : x.error,
      ) +
      row(esc(T('Overshoot (%)')), x => x.overshoot, st.spec.overshoot) +
      row(esc(T('Rise time (s)')), x => x.rise) +
      row(esc(T('Settling time (s)')), x => x.settling, st.spec.settling) +
      sys.inputs.map((u, j) => row(`max |${esc(u)}|`, x => x.maxU[j], st.spec.umax)).join('') +
      `</table>` +
      `<p class="note">${esc(T('Measured over the response shown, before the disturbance starts: the overshoot and the settling time against its value at the end (— : not settled by then).'))}</p>`,
  );
}

/** Shows the panel of the control: the state feedback, the servo (the controller acting, act: the digital one when
 *  sampled) and the weights of the inputs of a placement for several inputs */
function drawControl(r: Result, act: Servo & { K: Mat }, servo: boolean, sampled: boolean, st: Settings) {
  const { sys, closedEigs, maxU, nlMaxU, measures, nlMeasures, others, lqr, g } = r;
  drawFeedback(sys, act.K, closedEigs ?? [], maxU, nlMaxU, servo, lqr, sampled);
  if (servo) drawServo(sys, act, measures!, st, nlMeasures, others);
  if (g)
    $('fbInfo').insertAdjacentHTML(
      'beforeend',
      `<p class="note">${esc(T('Weights of the inputs'))}: g = [${g.map(v => fmt(v, 4)).join(' ')}]</p>`,
    );
}
/** Shows the error of the gain (or nothing) in place of the state feedback */
const feedbackError = (e: InputError | undefined) => void ($('fbInfo').innerHTML = errorHtml(e));

// the state feedback: shown with a control; its gain and closed loop, or the error of its design
addView('fbPanel', {
  draw: (r, run, st) => {
    $('fbPanel').hidden = !run.fb;
    if (!r) return void ($('fbInfo').innerHTML = '');
    const { act, actServo } = run.sim!;
    if (act?.K && (r.dig || r.closedEigs))
      drawControl(r, act as typeof act & { K: NonNullable<typeof act.K> }, actServo, !!r.dig, st);
    else feedbackError(run.fb?.errors.poles ?? run.fb?.errors.K);
  },
});
