// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The panel of the pole locus: the poles as a parameter changes =================
   The parameter is chosen among those the settings offer (114-locus.ts); the poles at each factor from 1/100 to 100
   are drawn as dots, pale for the small factors and dark for the large ones, with the poles now as red ×. Pointing at
   the locus reads the factor and its poles; a click puts that factor in the settings. The locus is computed only
   while the panel is shown. */
import { T } from './020-i18n.ts';
import type { Complex } from './030-matrix.ts';
import { fmt } from './045-format.ts';
import type { Settings } from './060-state.ts';
import { polesText } from './095-feedback.ts';
import { setChoice, setText } from './110-settings-changes.ts';
import { setParam } from './112-settings-actions.ts';
import { type Locus, locusChange, locusOf, type LocusParam, locusParams } from './114-locus.ts';
import { $, esc } from './400-dom.ts';
import { drawPlot, frameOf } from './410-plot.ts';
import { addView, type ViewContext } from './411-panel-views.ts';

// the dots from pale (small factors) to dark (large ones), the poles now, and the point pointed at
const SHADES = ['#a9c8f2', '#6f9fe0', '#2f6cc4', '#123f80'];
const NOW = '#c62828',
  PICK = '#2e7d32';
// the parameter chosen, and the locus drawn (null: none)
let chosen: LocusParam | '' = '',
  shown: Locus | null = null;
const canvas = () => $<HTMLCanvasElement>('locusPlot');

// the plot of the locus, with the poles of the factor pointed at (if any)
function plot(l: Locus, pick: Complex[] | null) {
  const n = l.factors.length,
    curves = SHADES.map((color, s) => {
      const part = l.poles.slice(Math.floor((s * n) / SHADES.length), Math.floor(((s + 1) * n) / SHADES.length)).flat();
      return { x: part.map(p => p.re), y: part.map(p => p.im), color, dots: true };
    });
  drawPlot(canvas(), {
    curves,
    marks: [
      ...l.now.map(p => ({ x: p.re, y: p.im, color: NOW })),
      ...(pick ?? []).map(p => ({ x: p.re, y: p.im, color: PICK })),
    ],
    xLabel: T('Real part'),
    yLabel: T('Imaginary part'),
    plane: true,
  });
}
// the factor whose poles are nearest the pointer (within 12 px), or −1
function nearest(l: Locus, e: MouseEvent): number {
  const f = frameOf(canvas());
  if (!f) return -1;
  const r = canvas().getBoundingClientRect(),
    px = e.clientX - r.left,
    py = e.clientY - r.top;
  let best = -1,
    dist = 12;
  l.poles.forEach((ps, i) =>
    ps.forEach(p => {
      const d = Math.hypot(f.X(p.re) - px, f.Y(p.im) - py);
      if (d < dist) [best, dist] = [i, d];
    }),
  );
  return best;
}
const factorText = (f: number) =>
  chosen === 'gain' ? `k = ${fmt(f)}` : chosen === 'rho' ? `ρ = ${fmt(f)}` : `× ${fmt(f)}`;

// the panel of the pole locus (ok: the settings have no error; nothing while the panel is hidden)
function drawLocus(st: Settings, ok: boolean) {
  const panel = $('locusPanel');
  if (panel.classList.contains('off') || panel.hidden) return;
  const params = locusParams(st),
    sel = $<HTMLSelectElement>('locusParam');
  if (!params.some(p => p.key === chosen)) chosen = params[0]?.key ?? '';
  sel.innerHTML = params.map(p => `<option value="${esc(p.key)}">${esc(T(p.name))}</option>`).join('');
  sel.value = chosen;
  shown = ok && chosen ? locusOf(st, chosen) : null;
  if (!shown) {
    $('locusInfo').textContent = ok ? T('No locus for these settings.') : T('The settings have an error.');
    drawPlot(canvas(), { xLabel: T('Real part'), yLabel: T('Imaginary part'), plane: true });
    return;
  }
  plot(shown, null);
  $('locusInfo').textContent = `${T('Now')}${T(': ')}${polesText(shown.now)}`;
}

// the choice of the parameter and the pointer on the locus
function initLocus({ settings: st, apply }: ViewContext) {
  $('locusParam').addEventListener('change', () => {
    chosen = $<HTMLSelectElement>('locusParam').value as LocusParam;
    drawLocus(st, true);
  });
  canvas().addEventListener('mousemove', e => {
    if (!shown) return;
    const i = nearest(shown, e);
    plot(shown, i < 0 ? null : shown.poles[i]);
    $('locusInfo').textContent =
      i < 0
        ? `${T('Now')}${T(': ')}${polesText(shown.now)}`
        : `${factorText(shown.factors[i])}${T(': ')}${polesText(shown.poles[i])}　${T('(click to use)')}`;
  });
  canvas().addEventListener('mouseleave', () => shown && drawLocus(st, true));
  // the factor clicked into the settings
  canvas().addEventListener('click', e => {
    if (!shown || !chosen) return;
    const i = nearest(shown, e),
      c = i < 0 ? null : locusChange(st, chosen, shown.factors[i]);
    if (!c) return;
    if ('K' in c) {
      setChoice('gainBy', 'gain');
      setText('K', c.K);
    } else if ('R' in c) setText('R', c.R);
    else setParam(c.sym, c.value);
    apply();
  });
}

addView('locusPanel', { draw: (r, _run, st) => drawLocus(st, !!r), init: initLocus });
