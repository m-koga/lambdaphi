// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel of the parameter sweep =================
   The parameter and its values (117-sweep.ts), the responses of every value drawn together in their colours, and a
   table of each value: the poles, the stability, the overshoot and settling time, the largest |u| and the design
   specifications. A row clicked puts its value in the settings. The parameter and the values are of the page, not
   of the settings (they are not saved). */
import { T } from './020-i18n.ts';
import { fmt, fmtValue } from './045-format.ts';
import type { Settings } from './060-state.ts';
import { polesText } from './095-feedback.ts';
import { setChoice, setText } from './110-settings-changes.ts';
import { setParam } from './112-settings-actions.ts';
import { type LocusParam, locusParams } from './114-locus.ts';
import { parseSweep, sweepDefaults, sweepNow, sweepOf, type SweepRow } from './117-sweep.ts';
import { $, esc } from './400-dom.ts';
import { drawPlot } from './410-plot.ts';
import { addView, type ViewContext } from './411-panel-views.ts';

// the colours of the values (as SigmaOmega's sweep)
const SWEEP_COLORS = ['#0f9d8a', '#c99700', '#c2185b', '#558b2f', '#8d6e63', '#0097a7', '#ec7fa9', '#455a64'];
// the parameter swept, its values, the variable drawn ('y:j' an output, 'u:k' an input) and the rows of the last run
let chosen: LocusParam | '' = '',
  values: number[] = [],
  shown = 'y:0',
  rows: SweepRow[] = [];

// the name of the value in the table: k, ρ, or the symbol of the parameter
const valueName = (key: LocusParam) => (key === 'gain' ? 'k' : key === 'rho' ? 'ρ' : key.slice(2));
const val = (x: number) => fmtValue(x, 3);
// T: the stability of the poles in the table
const STABILITY = { stable: 'stable', boundary: 'marginal', unstable: 'unstable' };

// the choices of the parameter and of the variable drawn, and the values written
function fillControls(st: Settings, outputs: string[], inputs: string[]) {
  const params = locusParams(st),
    sel = $<HTMLSelectElement>('sweepParam');
  if (!params.some(p => p.key === chosen)) {
    chosen = params[0]?.key ?? '';
    values = chosen ? sweepDefaults(st, chosen) : [];
  }
  sel.innerHTML = params.map(p => `<option value="${esc(p.key)}">${esc(T(p.name))}</option>`).join('');
  sel.value = chosen;
  const input = $<HTMLInputElement>('sweepVals');
  if (document.activeElement !== input) input.value = values.join(', ');
  const opts = [...outputs.map((s, j) => [`y:${j}`, s]), ...inputs.map((s, k) => [`u:${k}`, s])];
  if (!opts.some(([v]) => v === shown)) shown = 'y:0';
  const v = $<HTMLSelectElement>('sweepVar'),
    html = opts.map(([o, s]) => `<option value="${o}">${esc(s)}</option>`).join('');
  if (v.innerHTML !== html) v.innerHTML = html;
  v.value = shown;
}

// the table of the values
function table(st: Settings, key: LocusParam) {
  const now = sweepNow(st, key),
    head = [
      valueName(key),
      T('Poles'),
      T('Stability'),
      T('Overshoot (%)'),
      T('Settling time (s)'),
      'max |u|',
      T('Specs'),
    ];
  return (
    `<table class="facts sweep"><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>` +
    rows
      .map((w, i) => {
        const specs = w.specs === null ? '—' : w.specs ? '✓' : '✗';
        return (
          `<tr data-row="${i}" class="${w.r ? 'pick' : 'bad'}" title="${esc(T('Click to use this value'))}">` +
          `<th><i class="swatch" style="background:${SWEEP_COLORS[i]}"></i>${esc(fmt(w.value))}${Math.abs(w.value - now) < 1e-9 * (1 + Math.abs(now)) ? ` ${esc(T('(now)'))}` : ''}</th>` +
          (w.r
            ? `<td>${esc(w.poles ? polesText(w.poles, 3) : '—')}</td><td class="${w.stable === 'stable' ? 'yes' : 'no'}">${esc(w.stable ? T(STABILITY[w.stable]) : '—')}</td>` +
              `<td>${val(w.overshoot)}</td><td>${val(w.settling)}</td><td>${val(w.maxU)}</td><td class="${w.specs === false ? 'no' : w.specs ? 'yes' : ''}">${specs}</td>`
            : `<td colspan="6">${esc(T('The settings have an error at this value.'))}</td>`) +
          '</tr>'
        );
      })
      .join('') +
    '</table>'
  );
}

// the panel of the sweep (ok: the settings have no error; nothing while the panel is hidden)
function drawSweep(st: Settings, ok: boolean, outputs: string[] = [], inputs: string[] = []) {
  const panel = $('sweepPanel');
  if (panel.classList.contains('off') || panel.hidden) return;
  const empty = (text: string) => {
    rows = [];
    $('sweepTable').innerHTML = `<p class="note">${esc(text)}</p>`;
    $('sweepLegend').innerHTML = '';
    drawPlot($<HTMLCanvasElement>('sweepPlot'), { xLabel: T('Time t (s)'), yLabel: '' });
  };
  if (!ok) return empty(T('The settings have an error.'));
  fillControls(st, outputs, inputs);
  if (!chosen) return empty(T('No parameter to sweep for these settings.'));
  if (!values.length) return empty(T('Write the values, separated by commas.'));
  const key = chosen;
  rows = sweepOf(st, key, values);
  const [kind, idx] = [shown[0], Number(shown.slice(2))];
  drawPlot($<HTMLCanvasElement>('sweepPlot'), {
    curves: rows.flatMap((w, i) =>
      w.r
        ? [
            {
              x: w.r.response.t,
              y: w.r.response[kind === 'y' ? 'y' : 'u'].map(v => v[idx] ?? NaN),
              color: SWEEP_COLORS[i],
              dash: false,
              name: `${valueName(key)} = ${fmt(w.value)}`,
            },
          ]
        : [],
    ),
    xLabel: T('Time t (s)'),
    yLabel: $<HTMLSelectElement>('sweepVar').selectedOptions[0]?.textContent ?? '',
  });
  $('sweepLegend').innerHTML = rows
    .map(
      (w, i) =>
        `<span><i style="border-color:${SWEEP_COLORS[i]}"></i>${esc(`${valueName(key)} = ${fmt(w.value)}`)}</span>`,
    )
    .join('');
  $('sweepTable').innerHTML = table(st, key);
}

// the choices, the values and the rows
function initSweep({ settings: st, apply, change }: ViewContext) {
  $('sweepParam').addEventListener('change', () => {
    chosen = $<HTMLSelectElement>('sweepParam').value as LocusParam;
    values = sweepDefaults(st, chosen);
    change();
  });
  $('sweepVals').addEventListener('change', () => {
    if (!chosen) return;
    values = parseSweep($<HTMLInputElement>('sweepVals').value, chosen);
    $<HTMLInputElement>('sweepVals').value = values.join(', ');
    change();
  });
  $('sweepVar').addEventListener('change', () => {
    shown = $<HTMLSelectElement>('sweepVar').value;
    change();
  });
  $('sweepTable').addEventListener('click', e => {
    const tr = (e.target as HTMLElement).closest<HTMLElement>('tr[data-row]'),
      c = tr && rows[Number(tr.dataset.row)]?.change;
    if (!c) return;
    if ('K' in c) {
      setChoice('gainBy', 'gain');
      setText('K', c.K);
    } else if ('R' in c) setText('R', c.R);
    else setParam(c.sym, c.value);
    // a factor of the gain or of the weight is of the value now: it starts again from it
    if (chosen === 'gain' || chosen === 'rho') values = sweepDefaults(st, chosen);
    apply();
  });
}

addView('sweepPanel', { draw: (r, _run, st) => drawSweep(st, !!r, r?.sys.outputs, r?.sys.inputs), init: initSweep });
