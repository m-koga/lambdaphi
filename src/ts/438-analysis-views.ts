// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Masanobu Koga
/* ================= The views of the analysis: the transfer functions, controllability and observability =================
   The panels of the transfer function (one of its elements and the matrix G(s)), of the poles and zeros (after the
   eigenvalues of 430-views.ts: the poles and zeros of that element, its gain and step response, G(0) and the
   relative gains) and of controllability and observability (the ranks, the modes, the canonical forms); the HTML of a
   polynomial, a list of complex numbers and a row of a table, which the panels of the control use too
   (432-control-views.ts). */
import { T } from './020-i18n.ts';
import { type Complex, inv } from './030-matrix.ts';
import { fmt, fmtComplex } from './045-format.ts';
import { fromRoots, type Poly, realize } from './055-poly.ts';
import { S, type Settings, type System } from './060-state.ts';
import {
  ctrbMatrix,
  modes,
  obsvMatrix,
  rank,
  stepMeasures,
  type TransferFunction,
  transferFunction,
} from './090-analysis.ts';
import { $, esc } from './400-dom.ts';
import { COLORS, drawPlot } from './410-plot.ts';
import { addView } from './411-panel-views.ts';
import { editMatrices } from './422-settings-input.ts';
import { complexList, drawEigPart, factRow, matHtml, fracHtml } from './430-views.ts';

// the transfer function chosen in the settings (the output and input of the panel Transfer function) and its name
function chosen(sys: System, st: Settings) {
  const i = Math.min(st.io.out, sys.p - 1),
    j = Math.min(st.io.in, sys.m - 1);
  return {
    i,
    j,
    g: transferFunction(sys, i, j),
    name:
      sys.m * sys.p > 1
        ? { html: `G<sub>${i + 1}${j + 1}</sub>(s)`, tex: `G_{${i + 1}${j + 1}}(s)` }
        : { html: 'G(s)', tex: 'G(s)' },
  };
}

/** The panel Transfer function: the transfer function chosen, and the matrix G(s) of a system of several inputs or
 *  outputs (their poles, zeros and gains are in the panel Poles and zeros) */
function drawTf(sys: System, st: Settings) {
  const { g, name } = chosen(sys, st);
  $('tfInfo').innerHTML =
    `<div class="tf">${fracHtml(g.num, g.den, 's', name)}</div>` + (sys.m * sys.p > 1 ? tfMatrixHtml(sys).table : '');
}

/** The second part of the panel Poles and zeros: the poles and zeros of the transfer function chosen (also in the
 *  complex plane), its gain at s = 0, the measures of its step response, and for several inputs or outputs the gains
 *  G(0) and the relative gain array */
function drawPz(sys: System, eigs: Complex[], st: Settings) {
  const { i, j, g, name } = chosen(sys, st),
    near = (a: Complex, b: Complex) => Math.hypot(a.re - b.re, a.im - b.im) < 1e-6 * (1 + Math.hypot(b.re, b.im)),
    cancel = g.zeros.some(z => g.poles.some(p => near(z, p))),
    m = stepMeasures(sys, eigs, i, j);
  $('pzTitle').innerHTML = `${esc(T('Transfer function'))} ${name.html}`;
  drawPlot($<HTMLCanvasElement>('pzPlot'), {
    marks: [
      ...g.poles.map(p => ({ x: p.re, y: p.im, color: COLORS[1] })),
      ...g.zeros.map(z => ({ x: z.re, y: z.im, color: COLORS[0], ring: true })),
    ],
    xLabel: T('Real part'),
    yLabel: T('Imaginary part'),
    plane: true,
  });
  const gain = Number.isFinite(g.dcGain) ? fmt(g.dcGain) : Number.isNaN(g.dcGain) ? '—' : '∞';
  $('pzInfo').innerHTML =
    `<table class="facts">${factRow(T('Poles (×)'), complexList(g.poles))}${factRow(T('Zeros (○)'), complexList(g.zeros))}${factRow(T('Gain at s = 0'), gain)}` +
    (m
      ? factRow(T('Final value of the step response'), fmt(m.final)) +
        factRow(T('Rise time (10–90 %)'), `${fmt(m.rise, 3)} s`) +
        factRow(T('Overshoot (relative to the final value)'), `${fmt(m.overshoot, 3)} %`) +
        factRow(T('Peak time'), m.overshoot > 0 ? `${fmt(m.peakTime, 3)} s` : '—') +
        factRow(T('Settling time (2 %)'), `${fmt(m.settling, 3)} s`)
      : '') +
    `</table>` +
    (m
      ? ''
      : `<p class="note">${esc(T('The measures of the step response are shown for a stable system with a nonzero final value.'))}</p>`) +
    (cancel
      ? `<p class="note">${esc(T('A pole and a zero are at the same place: a part of the system is not moved by this input or not seen in this output (Chapter 6).'))}</p>`
      : '') +
    (sys.m * sys.p > 1 ? tfMatrixHtml(sys).gains : '');
}

/** The transfer function matrix of a system of several inputs or outputs (table: each G_ij(s) with its common factors
 *  left), and (gains) its DC gains G(0) and, for as many inputs as outputs, the relative gain array
 *  Λ = G(0) ∘ (G(0)⁻¹)ᵀ */
function tfMatrixHtml(sys: System): { table: string; gains: string } {
  const gs = sys.outputs.map((_, i) => sys.inputs.map((_, j) => transferFunction(sys, i, j))),
    clean = (p: Poly) => {
      const big = Math.max(...p.map(Math.abs));
      return p.map(c => (Math.abs(c) < 1e-10 * big ? 0 : c));
    },
    // each element with the poles and zeros it shares cancelled (a common factor of the realization)
    near = (a: Complex, b: Complex) => Math.hypot(a.re - b.re, a.im - b.im) < 1e-6 * (1 + Math.hypot(b.re, b.im)),
    frac = (g: TransferFunction) => {
      const k = g.num.findIndex(c => Math.abs(c) > 1e-12 * Math.max(1, ...g.num.map(Math.abs)));
      if (k < 0) return '0';
      const zs = [...g.zeros],
        ps = g.poles.filter(p => {
          const i = zs.findIndex(z => near(z, p));
          if (i < 0) return true;
          zs.splice(i, 1);
          return false;
        }),
        lead = g.num[k] / g.den[0],
        num = fromRoots(zs).map(c => c * lead),
        den = fromRoots(ps);
      return fracHtml(clean(num), clean(den));
    },
    G0 = gs.map(r => r.map(g => g.dcGain)),
    head = `<tr><th></th>${sys.inputs.map(u => `<th>${esc(u)}</th>`).join('')}</tr>`,
    table = `<table class="facts tfm">${head}${gs
      .map((r, i) => `<tr><th>${esc(sys.outputs[i])}</th>${r.map(g => `<td>${frac(g)}</td>`).join('')}</tr>`)
      .join('')}</table>`;
  let rga = '';
  if (sys.m === sys.p && G0.flat().every(Number.isFinite))
    try {
      const Gi = inv(G0);
      if (Gi.flat().every(Number.isFinite))
        rga = matHtml(
          'Λ',
          G0.map((r, i) => r.map((x, j) => x * Gi[j][i])),
        );
    } catch {
      rga = '';
    }
  return {
    table: `<h3 class="sub">${esc(T('Transfer function matrix G(s)'))}</h3>${table}`,
    gains:
      `<div class="mats">${matHtml('G(0)', G0)}${rga}</div>` +
      (rga
        ? `<p class="note">${esc(T('Λ: the relative gain array. A diagonal of 1 means little interaction; elements far from 0 and 1 off the diagonal mean strong interaction.'))}</p>`
        : ''),
  };
}

/** The controllability and observability of the system: the ranks of its matrices, each eigenvalue, and, for one
 *  input and one output, its canonical forms */
function drawCo(sys: System, eigs: Complex[]) {
  const Co = ctrbMatrix(sys.A, sys.B),
    Ob = obsvMatrix(sys.A, sys.C),
    rc = rank(Co),
    ro = rank(Ob),
    n = sys.n,
    yes = (ok: boolean) => `<span class="${ok ? 'yes' : 'no'}">${ok ? '○' : '×'}</span>`,
    verdict = (ok: boolean, good: string, bad: string, r: number) =>
      `<span class="${ok ? 'yes' : 'no'}">${esc(ok ? good : bad)}</span> (${esc(T('rank {r} of {n}', { r, n }))})`;
  let html =
    `<table class="facts">${factRow(T('Controllability'), verdict(rc === n, T('Controllable'), T('Not controllable'), rc))}` +
    `${factRow(T('Observability'), verdict(ro === n, T('Observable'), T('Not observable'), ro))}</table>` +
    `<table class="eig"><tr><th>λ</th><th>${esc(T('Controllable'))}</th><th>${esc(T('Observable'))}</th></tr>` +
    modes(sys, eigs)
      .map(
        o =>
          `<tr><td>${esc(fmtComplex(o.lam.re, o.lam.im).replace(/ \+ /, ' ± '))}</td><td>${yes(o.controllable)}</td><td>${yes(o.observable)}</td></tr>`,
      )
      .join('') +
    `</table><div class="mats" style="margin-top:10px">${matHtml(T('Controllability matrix'), Co)}${matHtml(T('Observability matrix'), Ob)}</div>`;
  const forms: { key: 'controllable' | 'observable'; title: string; note: string; not: string; ok: boolean }[] = [
    {
      key: 'controllable',
      title: T('Controllable canonical form'),
      note: T('Equivalent to this system when it is controllable.'),
      not: T('This system is not controllable: this form only has the same transfer function.'),
      ok: rc === n,
    },
    {
      key: 'observable',
      title: T('Observable canonical form'),
      note: T('Equivalent to this system when it is observable.'),
      not: T('This system is not observable: this form only has the same transfer function.'),
      ok: ro === n,
    },
  ];
  if (sys.m === 1 && sys.p === 1) {
    const g = transferFunction(sys, 0, 0),
      made = forms.map(f => ({ ...f, r: realize(g.num, g.den, f.key) }));
    html +=
      `<div class="forms">` +
      made
        .map(
          f =>
            `<div><h3>${esc(f.title)}</h3><div class="mats">${matHtml('A', f.r.A)}${matHtml('B', f.r.B)}${matHtml('C', f.r.C)}${matHtml('D', f.r.D)}</div>` +
            `<p class="note">${esc(f.ok ? f.note : f.not)}</p>` +
            `<button type="button" data-form="${f.key}">${esc(T('Use these matrices'))}</button></div>`,
        )
        .join('') +
      `</div>`;
    $('coInfo').innerHTML = html;
    $('coInfo')
      .querySelectorAll<HTMLButtonElement>('button[data-form]')
      .forEach(b => b.addEventListener('click', () => editMatrices(made.find(f => f.key === b.dataset.form)!.r)));
  } else
    $('coInfo').innerHTML =
      html + `<p class="note">${esc(T('The canonical forms are shown for a system of one input and one output.'))}</p>`;
}

// the transfer function and the controllability and observability need a system: hidden when the settings have an error
addView('coPanel', {
  draw: r => {
    $('coPanel').hidden = !r;
    if (r) drawCo(r.sys, r.eigs);
  },
});
addView('tfPanel', {
  draw: r => {
    $('tfPanel').hidden = !r;
    if (r) drawTf(r.sys, S);
  },
});
// the panel Poles and zeros: the eigenvalues (or the poles of the closed loop, 430-views.ts), then the poles and zeros
// of the transfer function chosen
addView('eigPanel', {
  draw: r => {
    drawEigPart(r);
    if (!r) {
      for (const id of ['pzTitle', 'pzInfo']) $(id).innerHTML = '';
      return;
    }
    drawPz(r.sys, r.eigs, S);
  },
});
