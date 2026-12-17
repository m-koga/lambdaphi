// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The view of a change of coordinates x = T z =================
   The change chosen (128-coordinates.ts) for the system of the settings: T and the matrices in z, a table that puts
   side by side what does not change (the eigenvalues, the transfer function chosen in the panel Transfer function,
   the ranks of controllability and observability), the states z(t) = T⁻¹x(t) of the time response, and
   "Use these matrices". The choice and the T written are kept while the page is open. */
import { T } from './020-i18n.ts';
import { eig } from './030-matrix.ts';
import type { InputError } from './040-parser.ts';
import type { Settings } from './060-state.ts';
import { ctrbMatrix, obsvMatrix, rank } from './090-analysis.ts';
import { withoutFixed } from './091-kalman.ts';
import type { Result } from './102-results.ts';
import { changeOf, COORD_NAMES, type CoordKind, coordKinds, statesIn, systemIn } from './128-coordinates.ts';
import { $, esc } from './400-dom.ts';
import { COLORS, drawPlot } from './410-plot.ts';
import { addView } from './411-panel-views.ts';
import { chosenTf, complexList, errorHtml, fracHtml, matHtml } from './413-view-html.ts';
import { editMatrices } from './422-settings-input.ts';

// the change chosen and the T written
let chosen: CoordKind = 'modal',
  written = '';

// ✓ when the two agree
const same = (ok: boolean) => `<span class="${ok ? 'yes' : 'no'}">${ok ? '✓' : '✗'}</span>`;

/** Shows the change chosen, what it keeps, and the states in z */
function drawCoord(r: Result | null, st: Settings) {
  const sel = $<HTMLSelectElement>('coordKind'),
    info = $('coordInfo'),
    plot = $<HTMLCanvasElement>('coordPlot');
  if (!r) {
    info.innerHTML = '';
    return;
  }
  const kinds = coordKinds(r.sys),
    kind = kinds.includes(chosen) ? chosen : 'modal';
  sel.innerHTML = kinds.map(k => `<option value="${k}">${esc(T(COORD_NAMES[k]))}</option>`).join('');
  sel.value = kind;
  $('coordTRow').hidden = kind !== 'custom';
  let m: ReturnType<typeof changeOf>;
  try {
    m = changeOf(kind, r.sys, written);
  } catch (e) {
    info.innerHTML = errorHtml(e as InputError);
    plot.hidden = true;
    $('coordLegend').innerHTML = '';
    return;
  }
  plot.hidden = false;
  const z = systemIn(r.sys, m),
    e1 = eig(r.sys.A),
    e2 = eig(m.A),
    g1 = chosenTf(r.sys, st),
    g2 = chosenTf(z, st),
    near = (a: number[], b: number[]) => {
      const n = Math.max(a.length, b.length),
        pa = [...new Array<number>(n - a.length).fill(0), ...a],
        pb = [...new Array<number>(n - b.length).fill(0), ...b],
        big = Math.max(1, ...pa.map(Math.abs));
      return pa.every((x, i) => Math.abs(x - pb[i]) <= 1e-6 * big);
    },
    ranks = (s: typeof z) => `${rank(ctrbMatrix(s.A, s.B))}, ${rank(obsvMatrix(s.A, s.C))}`,
    row = (name: string, a: string, b: string, ok: boolean) =>
      `<tr><th>${esc(name)}</th><td>${a}</td><td>${b}</td><td>${same(ok)}</td></tr>`;
  info.innerHTML =
    `<div class="mats">${matHtml('T', m.T)}${matHtml('T⁻¹AT', m.A, 'T^{-1}AT')}${matHtml('T⁻¹B', m.B, 'T^{-1}B')}${matHtml('CT', m.C, 'CT')}${matHtml('D', m.D)}</div>` +
    `<table class="facts coord"><tr><th></th><th>x</th><th>z = T⁻¹x</th><th></th></tr>` +
    row(T('Eigenvalues'), complexList(e1), complexList(e2), withoutFixed(e1, e2)?.length === 0) +
    row(
      T('Transfer function'),
      fracHtml(g1.g.num, g1.g.den),
      fracHtml(g2.g.num, g2.g.den),
      near(g1.g.num, g2.g.num) && near(g1.g.den, g2.g.den),
    ) +
    row(
      T('Ranks of the controllability and observability matrices'),
      ranks(r.sys),
      ranks(z),
      ranks(r.sys) === ranks(z),
    ) +
    `</table>` +
    `<button type="button" id="coordUse">${esc(T('Use these matrices'))}</button>`;
  $('coordUse').addEventListener('click', () => editMatrices(m));
  // the states z(t) = T⁻¹x(t) of the time response
  const zs = statesIn(m.T, r.response.x),
    curves = z.states.map((name, i) => ({
      x: r.response.t,
      y: zs.map(v => v[i]),
      color: COLORS[i % COLORS.length],
      name,
    }));
  drawPlot(plot, { curves, xLabel: T('Time t (s)'), yLabel: 'z' });
  $('coordLegend').innerHTML = curves
    .map(c => `<span><i style="border-color:${c.color}"></i>${esc(c.name)}</span>`)
    .join('');
}

addView('coordPanel', {
  draw: (r, _run, st) => drawCoord(r, st),
  init: ({ change }) => {
    $('coordKind').addEventListener('change', () => {
      chosen = $<HTMLSelectElement>('coordKind').value as CoordKind;
      change();
    });
    // drawn again only when T changed (a click on a button of the panel after the input keeps the button)
    $('coordT').addEventListener('change', () => {
      if ($<HTMLInputElement>('coordT').value === written) return;
      written = $<HTMLInputElement>('coordT').value;
      change();
    });
  },
});
