// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel of the dominant poles: the second-order approximation =================
   The dominant poles of the loop (113-dominant.ts) with ζ, ωn and whether the approximation holds; the measures the
   formulas predict beside those of the response (the one the design specifications are measured on, 109-specs.ts);
   that response and the approximation drawn together. Below, the poles for ζ and ωn (written, or found from the
   design specifications), and a button that places them. */
import { T } from './020-i18n.ts';
import { fmtValue } from './045-format.ts';
import type { Settings } from './060-state.ts';
import { polesText } from './095-feedback.ts';
import type { Result } from './102-results.ts';
import { polesOf, responseOf } from './109-specs.ts';
import { setChoice, setText } from './110-settings-changes.ts';
import { approxStep, designPoles, dominantOf, fromSpecs, holds, predicted } from './113-dominant.ts';
import { $, esc } from './400-dom.ts';
import { COLORS, drawPlot } from './410-plot.ts';
import { addView, type ViewContext } from './411-panel-views.ts';
import type { Run } from './100-run.ts';

// a value, or — when there is none
const val = (x: number) => fmtValue(x);
const num = (id: 'domZeta' | 'domWn') => Number($<HTMLInputElement>(id).value);

// the table of the measures: the formulas beside the response
function table(
  p: ReturnType<typeof predicted>,
  m: { overshoot: number; rise: number; settling: number } | null,
  peak: number,
) {
  const rows: [string, number, number][] = [
    [T('Overshoot (%)'), p.overshoot, m?.overshoot ?? NaN],
    [T('Peak time (s)'), p.peak, peak],
    [T('Settling time (s)'), p.settling, m?.settling ?? NaN],
    [T('Rise time (s)'), p.rise, m?.rise ?? NaN],
  ];
  return (
    `<table class="facts dom"><tr><th></th><th>${esc(T('Formula'))}</th><th>${esc(T('Response'))}</th></tr>` +
    rows.map(([n, a, b]) => `<tr><th>${esc(n)}</th><td>${val(a)}</td><td>${val(b)}</td></tr>`).join('') +
    '</table>'
  );
}

// the panel of the dominant poles (r: null when the settings have an error)
function drawDominant(r: Result | null, _run: Run, st: Settings) {
  drawDesign(st);
  const ps = r && polesOf(r),
    d = ps && dominantOf(ps);
  if (!r || !d) {
    $('domInfo').innerHTML =
      `<p class="note">${esc(r ? T('The poles are not all stable: no dominant poles.') : T('The settings have an error.'))}</p>`;
    $('domLegend').innerHTML = '';
    drawPlot($<HTMLCanvasElement>('domPlot'), { xLabel: T('Time t (s)'), yLabel: '' });
    return;
  }
  const p = predicted(d),
    resp = responseOf(r, st),
    h = holds(d.ratio),
    verdict =
      h === 'good'
        ? T('The other poles are {k} times farther: the approximation holds.', { k: val(d.ratio) })
        : h === 'rough'
          ? T('The other poles are only {k} times farther: the approximation is rough.', { k: val(d.ratio) })
          : T('The other poles are near ({k} times): the approximation does not hold.', { k: val(d.ratio) });
  $('domInfo').innerHTML =
    `<p>${esc(T('Dominant poles'))}${esc(T(': '))}${esc(polesText(d.poles))}` +
    (d.pair ? `　ζ = ${val(d.zeta)}，ωn = ${val(d.wn)} rad/s` : `　τ = ${val(1 / d.sigma)} s`) +
    `</p><p class="dom-verdict ${h}">${esc(d.ratio === Infinity ? T('No other pole: the system is of this order.') : verdict)}</p>` +
    table(p, resp && resp.m, resp ? resp.peak : NaN) +
    `<p class="note">${esc(d.pair ? T('Formulas of ωn²/(s² + 2ζωn s + ωn²): Mp = e^(−πζ/√(1−ζ²)), tp = π/ωd, ts ≈ 4/(ζωn) (2 %), tr ≈ (1 + 1.039ζ − 0.417ζ² + 1.768ζ³)/ωn (10–90 %). The zeros are not taken into account.') : T('Formulas of 1/(τs + 1): ts ≈ 4τ (2 %), tr = τ ln 9 (10–90 %), no overshoot. The zeros are not taken into account.'))}</p>`;
  // the response and the approximation, both with the final value 1
  const t = resp ? resp.t : Array.from({ length: 401 }, (_, k) => (k * 8) / d.sigma / 400),
    curves = [{ x: t, y: approxStep(d, t), color: COLORS[1], dash: true, name: T('Second-order approximation') }];
  if (resp)
    curves.unshift({
      x: resp.t,
      y: resp.y,
      color: COLORS[0],
      dash: false,
      name: resp.servo ? T('Output followed / final value') : T('Step response / final value'),
    });
  drawPlot($<HTMLCanvasElement>('domPlot'), { curves, xLabel: T('Time t (s)'), yLabel: '' });
  $('domLegend').innerHTML =
    (resp
      ? `<span><i style="border-color:${COLORS[0]}"></i>${esc(resp.servo ? T('Output followed / final value') : T('Step response / final value'))}</span>`
      : '') +
    `<span><i class="dash" style="border-color:${COLORS[1]}"></i>${esc(T('Second-order approximation'))}</span>`;
}

// the poles for the ζ and ωn written
function drawDesign(st: Settings) {
  const ps = designPoles(num('domZeta'), num('domWn'), st);
  $('domPoles').textContent = ps ? `${T('Poles')}: ${polesText(ps)}` : T('Write 0 < ζ < 1 and ωn > 0.');
  ($('domUse') as HTMLButtonElement).disabled = !ps;
}

// the inputs and the buttons of the panel
function initDominant({ settings: st, apply }: ViewContext) {
  for (const id of ['domZeta', 'domWn'] as const) $(id).addEventListener('input', () => drawDesign(st));
  $('domFromSpec').addEventListener('click', () => {
    const z = fromSpecs(st.spec.overshoot, st.spec.settling);
    if (!z) {
      $('domPoles').textContent = T('Write the overshoot and the settling time in the design specifications first.');
      return;
    }
    $<HTMLInputElement>('domZeta').value = String(Number(z.zeta.toPrecision(4)));
    $<HTMLInputElement>('domWn').value = String(Number(z.wn.toPrecision(4)));
    drawDesign(st);
  });
  // the poles into the settings (with state feedback by pole placement when there is no control yet)
  $('domUse').addEventListener('click', () => {
    const ps = designPoles(num('domZeta'), num('domWn'), st);
    if (!ps) return;
    if (st.control === 'none') setChoice('control', 'statefb');
    setChoice('gainBy', 'poles');
    setText('poles', polesText(ps));
    apply();
  });
}

addView('dominantPanel', { draw: drawDominant, init: initDominant });
