// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel of the frequency response: the Bode plot =================
   The gain (dB) and the phase (degrees) against the angular frequency on a log axis (119-frequency.ts), of the plant,
   the closed loop or the loop broken at the input; for the loop, the gain and phase margins and their crossovers,
   marked on the plots. The input and the output are those of the panel Transfer function (io of the settings), chosen
   here too. */
import { T } from './020-i18n.ts';
import { fmt } from './045-format.ts';
import { traitsOf } from './059-kinds.ts';
import type { Settings } from './060-state.ts';
import type { Result } from './102-results.ts';
import { type Bode, BODE_NAMES, type BodeKind, bodeKinds, bodeOf } from './119-frequency.ts';
import { $, esc } from './400-dom.ts';
import { COLORS, drawPlot } from './410-plot.ts';
import { addView, type ViewContext } from './411-panel-views.ts';
import type { Run } from './100-run.ts';

// what the plot is of (kept while the settings offer it)
let chosen: BodeKind = 'plant';
const GREY = '#9a9ea6';
const canvas = (id: 'bodeMag' | 'bodePhase') => $<HTMLCanvasElement>(id);

// the two plots: the gain and the phase, with 0 dB and −180°, and the crossovers of a loop
function plots(b: Bode | null) {
  const xLabel = T('Angular frequency ω (rad/s)');
  if (!b) {
    drawPlot(canvas('bodeMag'), { xLabel, yLabel: T('Gain (dB)'), xLog: true });
    drawPlot(canvas('bodePhase'), { xLabel, yLabel: T('Phase (°)'), xLog: true });
    return;
  }
  const x = b.w.map(Math.log10),
    ends = [x[0], x.at(-1)!],
    m = b.margins,
    // a vertical dashed line at a crossover, over the range of the values
    vline = (w: number, vals: number[]) =>
      Number.isFinite(w)
        ? [{ x: [Math.log10(w), Math.log10(w)], y: [Math.min(...vals), Math.max(...vals)], color: GREY, dash: true }]
        : [];
  drawPlot(canvas('bodeMag'), {
    curves: [
      ...(m ? [{ x: ends, y: [0, 0], color: GREY, dash: true }, ...vline(m.wgc, b.mag), ...vline(m.wpc, b.mag)] : []),
      { x, y: b.mag, color: COLORS[0], name: T('Gain (dB)') },
    ],
    xLabel,
    yLabel: T('Gain (dB)'),
    xLog: true,
  });
  drawPlot(canvas('bodePhase'), {
    curves: [
      ...(m
        ? [{ x: ends, y: [-180, -180], color: GREY, dash: true }, ...vline(m.wgc, b.phase), ...vline(m.wpc, b.phase)]
        : []),
      { x, y: b.phase, color: COLORS[1], name: T('Phase (°)') },
    ],
    xLabel,
    yLabel: T('Phase (°)'),
    xLog: true,
  });
}

// the margins of a loop, or what the plot is of
function info(b: Bode | null, r: Result) {
  if (!b)
    return `<p class="note">${esc(T('No frequency response for these settings (a pole on the imaginary axis).'))}</p>`;
  const notes: string[] = [];
  if (chosen === 'closed' && r.servo && traitsOf(r.servo.mode).servo)
    notes.push(T('From the reference r to the output (the input chosen is not used).'));
  if (r.dig) notes.push(T('With digital control: the plant only (the loops are those of the continuous-time design).'));
  const m = b.margins,
    val = (v: number, unit: string) => (Number.isFinite(v) ? `${fmt(v, 3)} ${unit}` : '∞'),
    at = (w: number) => (Number.isFinite(w) ? ` (ω = ${fmt(w, 3)} rad/s)` : ''),
    table = m
      ? `<table class="facts"><tr><th>${esc(T('Gain margin'))}</th><td>${val(m.gm, 'dB')}${at(m.wpc)}</td></tr>` +
        `<tr><th>${esc(T('Phase margin'))}</th><td>${val(m.pm, '°')}${at(m.wgc)}</td></tr></table>`
      : '';
  return table + notes.map(n => `<p class="note">${esc(n)}</p>`).join('');
}

// the panel of the frequency response (r: null when the settings have an error; nothing while it is hidden)
function drawBode(r: Result | null, _run: Run, st: Settings) {
  const panel = $('bodePanel');
  if (panel.classList.contains('off') || panel.hidden) return;
  if (!r) {
    plots(null);
    $('bodeInfo').innerHTML = `<p class="note">${esc(T('The settings have an error.'))}</p>`;
    return;
  }
  const kinds = bodeKinds(r, st),
    sel = $<HTMLSelectElement>('bodeKind');
  if (!kinds.includes(chosen)) chosen = 'plant';
  const html = kinds.map(k => `<option value="${k}">${esc(T(BODE_NAMES[k]))}</option>`).join('');
  if (sel.innerHTML !== html) sel.innerHTML = html;
  sel.value = chosen;
  // the output and the input of the plant and the closed loop (the loop has one input and one output)
  $('bodeIo').hidden = chosen === 'loop';
  const b = bodeOf(r, st, chosen);
  plots(b);
  $('bodeInfo').innerHTML = info(b, r);
}

/** What the Bode plot is of: the kind chosen in its panel, when the results have it (else the plant) */
export const bodeKindShown = (r: Result, st: Settings): BodeKind =>
  bodeKinds(r, st).includes(chosen) ? chosen : 'plant';

// the choice of what the plot is of
function initBode({ change }: ViewContext) {
  $('bodeKind').addEventListener('change', () => {
    chosen = $<HTMLSelectElement>('bodeKind').value as BodeKind;
    change();
  });
}

addView('bodePanel', { draw: drawBode, init: initBode });
